"""Compose and render the short's original 36-second score and effects.
Run with Python 3, NumPy, SciPy, and ffmpeg (libmp3lame).
"""
from pathlib import Path
import subprocess
import numpy as np
from scipy import signal as s
from scipy.ndimage import maximum_filter1d

sr = 44100
length = 36
N = length*sr
tau = 2*np.pi
r = np.random.default_rng(825)
mix, hall, room = np.zeros((3, 2, N), np.float32)

def time(d):
    return np.arange(int(sr*d), dtype=np.float64)/sr

def noise(n):
    return r.standard_normal(n).astype('f')

def unit(x):
    return x / max(1e-9, np.sqrt(np.mean(x*x)))

def band(x, lo, hi, order=2):
    return s.sosfilt(s.butter(order, [lo,hi], btype='bandpass', fs=sr,output='sos'), x)

def hz(key):
    return 440*2**((key-69)/12)

def env(t, *pts):
    return np.interp(t, pts[::2], pts[1::2])

def drift(t, rate):
    anchors = np.arange(int(t[-1]*rate)+2)
    return np.interp(t*rate, anchors, noise(len(anchors)))

def play(start, x, level, pan=0., far=.22, near=.14):
    # Levels describe the loudest 50 ms, preserving attacks and natural decays.
    a = round(sr*start)
    y = x[:len(x)//2205*2205]
    energy = np.sqrt(np.max(np.mean(y.reshape(-1,2205)**2, axis=1)) if len(y) else np.mean(x*x))
    x = x * 10**(level/20) / max(energy, 1e-8)
    if a < 0:
        x = x[-a:]
        a = 0
    x = x[:N-a]
    p = (pan+1)*np.pi/4
    for ch, scale in enumerate([np.cos(p),np.sin(p)]):
        m = (x*scale).astype('f')
        span = (ch,slice(a,a+len(m)))
        mix[span] += m
        hall[span] += far*m
        room[span] += near*m

def zither(start, key, level=-19, pan=0, bend=0, sustain=1, harmonic=False):
    # Dispersive partials, double decay, a second coupled string and fret noise.
    f = hz(key)
    decay = sustain*(1.25*(146/f)**.47 + .2)
    t = time(min(6, decay*4))
    cents = .088*np.exp(-t/.011) + .026*np.exp(-t/.09)
    cents += bend*env(t,0,0,.17,0,.32,1,.42,.89,.7,1) + .043*np.sin(t*tau*5.3)*np.minimum(1,t*2)
    phase = tau*f/sr*np.cumsum(2**(cents/12))
    x = 0.
    point = r.uniform(.096,.185)
    B = r.uniform(1.7e-5,5e-5)
    for n in range(1,min(24,int(11700/f))):
        body = .48 + .67*np.exp(-((f*n-400)/310)**2) + .38*np.exp(-((f*n-1350)/620)**2)
        amp = body*np.sin(point*np.pi*n)*n**(-1.06 if not harmonic else -1.7)
        fall = np.exp(-t*(1+.09*n+.017*n*n)/decay)
        under = n*phase*np.sqrt(1+B*n*n)
        x += amp*fall*(np.sin(under)+.27*np.sin(under+tau*r.uniform(.35,.9)*t*n))
    x *= (1-np.exp(-t/.0018))*(.65+.35*np.exp(-t/.06))
    brush = unit(band(noise(len(t)),1100,7100))*np.exp(-t/.009)
    x += (.01 if harmonic else .047)*brush
    x *= np.minimum(1,(t[-1]-t)/.06)
    play(start,x,level,pan,.53 if harmonic else .39,.27)

def dizi(start, key, duration, level=-22, pitch_curve=None, pan=.16):
    d = duration
    t = time(d+.16)
    ornament = env(t,0,-.6,.043,.08,.12,0) if pitch_curve is None else env(t,*pitch_curve)
    vibrato = np.sin(t*5.45*tau+.47*np.sin(11*t)) * np.minimum(1, t*2.2)
    cents = ornament + vibrato*.138 + .027*drift(t,34)
    phase = tau/sr*np.cumsum(hz(key+cents))
    air = unit(band(noise(len(t)),1000,6200))
    reed = unit(band(air,2400,4100))
    pressure = env(t,0,0,.024,.4,.086,1,d*.8,.91,d,.50,d+.16,0)
    pressure *= 1+.032*drift(t,29)+.063*vibrato
    x = np.sin(phase) + pressure*(.35*np.sin(phase*2-.65)+.215*np.sin(phase*3+1.2))
    x += pressure**2*(.125*np.sin(phase*4)+.075*np.sin(phase*5)+.04*np.sin(phase*6))
    x += (.055*reed+.047*air)*(.91+.88*np.sin(phase)+.3*np.sin(3*phase))
    x *= pressure
    x += .13*air*env(t,0,0,.022,1,.094,.18,d,.25,d+.09,0)
    play(start,x,level,pan,.58,.21)

def strings(start, duration, keys, level, rise=.6, tail=.6, forte=False):
    d = duration
    t = time(d+tail)
    envelope = env(t,0,0,rise,.7,d*.77,1,d,.84,d+tail,0)**1.5
    for i,k in enumerate(keys):
        for side in [-1,1]:
            x = np.zeros_like(t)
            for _ in range(4):
                cents = r.uniform(-.075,.075) + drift(t,4)*.029
                cents += (.049+r.random()*.048)*np.sin(t*r.uniform(4.2,6.2)*tau+r.random()*tau)
                phase = np.cumsum(hz(k+cents)/sr)+r.random()
                x += (phase%1-.5)*(1+.087*drift(t,7))
            core = band(x,70,2000 if forte else 850)
            x = core + .37*band(x,400,1200)+.48*band(x,1700,3450)
            x *= envelope*(1+.036*drift(t,6))
            play(start,x,level-10*np.log10(2*len(keys))+(.8 if not i else 0),side*r.uniform(.3,.85),.56,.22)

def horn(start, key, d, level=-24):
    t = time(d+.4)
    attack = env(t,0,0,.046,.84,.15,1,.76*d,.88,d,.6,d+.4,0)
    for side in (-1,1):
        phase = tau/sr*np.cumsum(hz(key+side*.038+drift(t,7)*.03-.62*np.exp(-t/.056)))
        x = np.tanh((1+attack**2*2)*np.sin(phase)+.49*np.sin(phase*2+.5))
        x += .18*np.sin(phase*2)+.37*np.sin(phase*3-.6)
        play(start,x*attack,level-3,side*.3,.47,.18)

def drum(at, level=-16, key=33, pan=0):
    t = time(1.92)
    f = hz(key)
    phase = tau*f*(t+.012*(1-np.exp(-t/.018))+.008*(1-np.exp(-t/.17)))
    x = np.zeros(len(t))
    for n,a,dec in [(1,1,.39),(1.59,.49,.31),(2.13,.48,.21),(2.33,.31,.17),(3.19,.23,.14),(4.42,.195,.11),(6.08,.16,.13)]:
        x += a*np.sin(phase*n+r.random()*tau)*np.exp(-t/dec)
    x += unit(band(noise(len(t)),145,850))*.37*np.exp(-t/.14)
    x += unit(band(noise(len(t)),750,4700))*.45*np.exp(-t/.026)
    x *= 1-np.exp(-t/.001)
    play(at,np.tanh(x*.84),level,pan,.37,.38)

def gong(at, key, level, pan=0, scale=1):
    t = time(5.5*scale)
    x = np.zeros(len(t))
    f = hz(key)
    for i,(n,a) in enumerate([(1,1),(2.017,.51),(2.66,.28),(3.93,.27),(4.15,.21),(5.39,.16),(6.32,.12),(8.82,.09)]):
        phase = tau*f*n*(t+.0018*np.exp(-t/.07))
        x += a*(np.sin(phase)+.51*np.sin(phase+tau*t*r.uniform(.42,1.28)))*np.exp(-t*(.68+.16*i)/scale)
    x *= np.minimum(1,t/.006)*np.minimum(1,(t[-1]-t)/.09)
    play(at,x,level,pan,.6,.18)

def rush(center, before, after, level, side=1, dark=0):
    # A passing gust, with a pitch fall and independent high-frequency edges.
    t = time(before+after)
    for layer,(lo,hi,offset) in enumerate([(68,450,0),(430,2100,-4),(1700,9200,-9)]):
        z = unit(band(noise(len(t)),lo,hi))
        v = np.where(t<before, t/before,1-(t-before)/after)
        z *= np.clip(v,0,1)**(1.48+.76*layer)
        z *= 1+.068*drift(t,28)
        if layer == 1:
            z += np.sin(tau*(t*415.-128.*t*t/(before+after))) * v**4*.28
        for p in (-1,1):
            y = z*np.sqrt(np.clip((1+p*side*np.tanh((t-before)*7))/2,0,1))
            play(center-before,y,level+offset-layer*dark,p*.75,.25,.1)

def roar():
    # Layered resonances driven by a descending pulse train and turbulent air.
    t = time(4.8)
    f = env(t,0,43,.27,69,.6,87,1.6,74,2.82,51,4.8,34)
    phase = tau/sr*np.cumsum(f*(1+.076*drift(t,39)+.043*np.sin(t*30)))
    amp = env(t,0,0,.17,.8,.52,1,1.32,.73,2.61,.6,4.8,0)**1.4
    x = np.tanh(np.sin(phase)*3+.72*np.sin(.5*phase)+.38*np.sin(3*phase))
    x += (.3+.17*np.sin(phase))*noise(len(t))
    y = .55*x
    for lo,hi,a,b in [(128,235,.44,0),(270,420,.64,0),(495,690,.53,1),(860,1060,.34,1),(1620,2060,.135,0)]:
        y += unit(band(x,lo,hi,3))*a*(.72+.4*np.sin(phase*.051+b))
    y = np.tanh(y*1.12)
    play(17.98,y*amp,-17.5,.03,.47,.31)

def blade(at, side, level):
    rush(at,r.uniform(.22,.59),r.uniform(.16,.49),level,side,-1)
    t = time(1.8)
    f = r.uniform(960,1930)
    x = np.sin(tau*f*(t-.01*np.exp(-t/.04)))
    x += .47*np.sin(tau*2.53*f*t)+.28*np.sin(tau*3.68*f*t)
    x *= (1-np.exp(-t/.002))*np.exp(-t*5)
    play(at,x,level-7,side*.57,.49,.11)

def fracture(at,level,scale=1):
    t = time(.5*scale)
    x = unit(band(noise(len(t)),435,8200))*.79*np.exp(-t/(.014*scale))
    x += unit(band(noise(len(t)),106,540))*np.exp(-t/(.063*scale))
    play(at,x,level,r.uniform(-.8,.8),.16,.16)
    for _ in range(11):
        d = r.uniform(.02,.26)*scale
        u = time(d)
        y = band(noise(len(u)),1500,10500)*np.exp(-u/d*6)
        play(at+r.uniform(.003,.27)*scale,y,level-r.uniform(7,18),r.uniform(-.94,.94),.22,.21)

def score():
    for side in (-1,1):
        t = time(length)
        x = band(noise(len(t)),105,520)
        x *= 1+.25*drift(t,3)
        x *= env(t,0,0,.86,.61,4,.42,6,.92,11,.72,12,.25,16,.5,18,.27,26,.3,27.2,0,31.5,0,32.5,.34,36,0)
        play(0,x,-34,side*.87,.17,.02)
    gong(.08,38,-28,scale=1.6)
    strings(-1.,6.6,[38,45,57,65],-35,rise=2.9,tail=1.5)
    for at,k,lv,p,bend in [
        (.24,50,-22,-.19,0),(.66,57,-21,-.26,0),(1.06,62,-22,-.13,0),(1.79,65,-23,.08,2),
        (2.62,69,-25,-.08,0),(2.81,67,-27,-.1,0),(3.0,62,-21,-.25,0),
        (4.51,38,-17,-.18,0),(4.87,45,-21,-.33,0),(5.24,50,-20,-.23,0),(5.62,57,-24,-.16,0),(5.76,62,-25,-.14,0),
        (6.01,65,-20,-.22,0),(6.36,67,-24,-.17,0),(6.75,69,-21,-.1,-2),
        (7.49,41,-18,-.21,0),(7.86,48,-21,-.16,0),(8.24,57,-21,-.12,0),(8.63,65,-21,-.07,0),
        (9.,43,-18,-.14,0),(9.37,50,-23,-.3,0),(9.56,55,-24,-.21,0),(9.75,60,-21,-.24,2),
        (10.5,45,-20,-.21,0),(10.88,52,-22,-.29,0),(11.25,57,-20,-.24,0),(11.47,60,-22,-.1,0)]:
        zither(at,k,lv,p,bend)
    dizi(3.42,69,.47,-26)
    dizi(3.94,72,.51,-25,[-1,0,.2,0,.26,1.74,.3,0])
    dizi(4.47,74,1.47,-20.5,[0,-1.8,.064,.17,.14,0,1.26,0,1.5,-.55])
    dizi(6.,72,.35,-22)
    dizi(6.36,69,.89,-21)
    dizi(7.41,65,.72,-21,[0,-1,.066,0,.45,0,.51,1.9,.562,0])
    dizi(8.21,69,.68,-21)
    dizi(8.96,67,1.23,-21,[0,-2,.135,0,.91,0,1.28,-.5])
    dizi(10.39,64,1.12,-23)
    strings(3.77,3.7,[38,45,53,62],-27,1.1,1.1)
    strings(7.24,1.76,[41,48,57,65],-26)
    strings(8.92,1.58,[43,50,60,67],-26)
    strings(10.24,1.82,[45,52,60,64],-26)
    for at,lv,key in [(4.5,-19,33),(5.62,-26,40),(6,-21,35),(6.76,-24,38),(7.5,-19,33),(9,-21,34),(10.5,-20,34),(11.25,-25,40)]:
        drum(at,lv,key)
    rush(4.41,1.23,1.14,-25,-1,1.5)
    rush(7.49,.79,.68,-27,1,1.5)
    rush(11.46,1.48,.52,-24,-1,1)
    gong(12.02,74,-28,-.18,.67)
    strings(11.86,6.14,[38,45,50,60],-29,2.75,1.23)
    for i in range(87):
        at = 12.02 + 5.92*(i/87)**.54
        t = time(.13)
        f = r.uniform(405,1600)
        z = np.sin(tau*f*(t-.016*(1-np.exp(-t/.022))))
        z += unit(band(noise(len(t)),1100,5150))*.43
        z *= (1-np.exp(-t/.0015))*np.exp(-t/.017)
        play(at,z,-27-r.uniform(0,8),r.uniform(-.91,.91),.51,.24)
    for i,k in enumerate([62,69,72,74,77,74,72,69,67,65,62,60,57,55,53,50]):
        zither(12+i*.375,k,-23 if i%4==0 else -28,.39*np.sin(i*.63),0,.68,True)
    for at,lv in [(13.49,-23),(14.99,-21),(15.77,-24),(16.48,-20),(16.88,-23),(17.21,-21),(17.44,-24)]:
        drum(at,lv,34)
    rush(17.98,3.64,.7,-21,-1,.27)
    drum(18,-12,30)
    gong(18,45,-24,-.28,1.03)
    roar()
    for start,keys,h in [(18,[38,45,53,62,69],38),(19.5,[41,48,57,65,72],41),(21,[43,50,55,62,67],43),
        (22.5,[38,45,53,62,74],38),(24,[41,48,57,65,72],41),(25.5,[45,52,60,64,69],45)]:
        strings(start-.14,1.59,keys,-22.7,.36,.58,True)
        horn(start,h,1.31,-22)
        horn(start,h+12,1.28,-24)
        if start>18:
            drum(start,-15.5,32)
        drum(start+.754,-19,39,.24)
        drum(start+1.11,-20,36,-.23)
        if start>=21:
            drum(start+1.295,-23,43,.4)
    rush(20.93,.87,.92,-23,1,2)
    for i,at in enumerate([22.56,23.25,23.63,24.04,24.75,25.12,25.47,25.9,26.26,26.45,26.74]):
        blade(at,(-1)**i, -22 if i%3==0 else -26)
    # Let reverb hang in the gap before impact.
    gong(27.05,81,-32,.34,.53)
    rush(28.46,.95,.099,-18,-1,-.44)
    # Impact, descending sub, bass wash, shattering paper and metallic tails.
    t = time(3.64)
    sub = np.sin(tau*(35*t+2.1*(1-np.exp(-t/.044))+2.9*(1-np.exp(-t/.46))))
    sub = np.tanh(sub*1.29)*(1-np.exp(-t/.003))*np.exp(-t/.84)
    play(28.5,sub,-13.8,0,.16,.09)
    drum(28.50,-13,37)
    fracture(28.5,-15,1.56)
    for side in (-1,1):
        t = time(3.3)
        x = unit(band(noise(len(t)),62,535))*np.exp(-t/.88)
        x += unit(band(noise(len(t)),750,6600))*.46*np.exp(-t/.29)
        play(28.5,x,-19,side*.78,.48,.31)
    gong(28.53,57,-24,.31,1.13)
    gong(28.55,93,-33,-.1,.94)
    for at,lv,size in [(29.43,-20,1.35),(29.69,-22,1.1),(29.93,-20,1.06),(30.05,-23,1.),(30.31,-22,.96),
        (30.53,-24,.87),(30.8,-27,.77),(31.23,-26,.71),(31.68,-29,.6),(32.23,-34,.59)]:
        fracture(at,lv,size)
    for i in range(17):
        gong(29.72+i*.14+r.uniform(-.08,.08),int(r.choice([81,84,86,89,91,93,96])),r.uniform(-42,-34),r.uniform(-.93,.93),r.uniform(.12,.29))
    rush(30.58,.69,1.37,-29,-1,1)
    zither(32.48,50,-24,-.16,0,.98)
    zither(32.69,57,-26,-.14,0,.91)
    zither(32.94,62,-23,.07,0,1.18,True)
    gong(32.99,74,-33,.08,.7)
    strings(31.66,2.4,[38,45,53,62],-37,1.32,1.59)

def space(send, rt, pre, high):
    # Cross-fed stereo early reflections and a dense frequency-dependent tail.
    t = time(rt*1.15)
    for side in range(2):
        for cross in range(2):
            ir = band(noise(len(t)),106,high)
            ir *= np.exp(-np.maximum(0,t-pre)*7.1/rt)
            ir += .5*band(noise(len(t)),162,1500)*np.exp(-t*5.78/rt)
            ir *= np.clip((t-pre)/.028,0,1)
            ir /= np.linalg.norm(ir)
            for j in range(7):
                idx = int(sr*(pre+.009*j+r.uniform(.0,.008)))
                ir[idx] += r.uniform(-.23,.23)
            wet = s.oaconvolve(send[side^cross],ir.astype('f'))[:N]
            mix[side] += wet*(.58 if cross else .83)

def master():
    space(hall,3.27,.038,6040)
    space(room,1.06,.013,8260)
    mix[:] = s.sosfilt(s.butter(2,27,'highpass',fs=sr,output='sos'),mix,axis=1)
    t = time(length)
    mix[:] *= env(t,0,0,.093,1,34,1,35.35,.52,35.91,.01,35.976,0)
    # Linked stereo look-ahead limiter followed by a gentle saturation curve.
    strength = 1.55
    peaks = maximum_filter1d(abs(mix).max(axis=0),size=int(.073*sr))
    peaks = s.lfilter([.0019],[1,-.9981],peaks)
    mix[:] *= strength/np.maximum(1,peaks*strength/.93)
    mix[:] = .95*np.tanh(mix)
    for sec in range(length):
        x = mix[:,sec*sr:(sec+1)*sr]
        print('%2d   RMS %5.1f    peak %5.1f'%(sec,10*np.log10(np.mean(x**2)),20*np.log10(abs(x).max())))
    path = Path(__file__).resolve().parent.parent/'film/assets/score.mp3'
    path.parent.mkdir(parents=True,exist_ok=True)
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y',
                    '-f','f32le','-ar',str(sr),'-ac','2','-i','pipe:0','-codec:a','libmp3lame',
                    '-b:a','224k','-write_xing','1',str(path)], input=mix.T.astype('<f4').tobytes(),check=True)

if __name__ == '__main__':
    score()
    master()
