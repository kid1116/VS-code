"""An original sixty-second score for a journey through the Solar System.

Run with Python 3, NumPy, SciPy and an ffmpeg build with libmp3lame.
All instruments, atmospheric effects and impulse responses are synthesized here.
"""
from pathlib import Path
import subprocess
import numpy as np
from scipy import signal
from scipy.ndimage import maximum_filter1d, uniform_filter1d

RATE = 44100
DURATION = 60
FRAMES = DURATION * RATE
R = np.random.default_rng(220717)
TAU = 2 * np.pi
dry, tail, delay = np.zeros((3, 2, FRAMES), dtype='f')

def clock(length):
    return np.arange(round(length*RATE), dtype='f') / RATE

def rand(n):
    return R.standard_normal(n, dtype='f')

def envelope(t, *knots):
    return np.interp(t,knots[::2],knots[1::2]).astype('f')

def wander(t, rate):
    keys = np.arange(int(rate*t[-1])+2)
    return np.interp(t*rate, keys, rand(len(keys))).astype('f')

def pitch(k):
    return 440 * 2**((k-69)/12)

def filter_band(x, low, high, order=2):
    sos = signal.butter(order,[low,high],btype='bandpass',fs=RATE,output='sos')
    return signal.sosfilt(sos, x).astype('f')

def rms(x):
    return np.sqrt((x*x).mean()+1e-14)

def norm(x):
    return x / rms(x)

def voice(start, x, level, pan=0, room=.32, repeat=0, balance='attack'):
    # Levels refer to the loudest 50 ms, or mean energy for sustained voices.
    if balance == 'mean':
        scale = rms(x)
    else:
        y = x[:2205*(len(x)//2205)]
        scale = np.sqrt((y*y).reshape(-1,2205).mean(axis=1).max()+1e-14) if len(y) else rms(x)
    pos = round(start*RATE)
    if pos < 0:
        x, pos = x[-pos:], 0
    x = x[:FRAMES-pos] * (10**(level/20)/scale)
    p = (1+pan)*np.pi/4
    for side, gain in enumerate((np.cos(p), np.sin(p))):
        region = (side, slice(pos,pos+len(x)))
        y = (x*gain).astype('f')
        dry[region] += y
        tail[region] += room*y
        if repeat:
            delay[region] += repeat*y

def ribbon(t, key, side, vibrato=.03):
    # Saw-like wave with progressively softer overtones and ensemble drift.
    cents = wander(t,4)*.027 + side*.021 + R.uniform(-.042,.042)
    cents += vibrato*np.sin(t*R.uniform(4.6,5.65)*TAU+R.uniform(0,TAU))
    phase = np.cumsum(pitch(key+cents)/RATE,dtype='d')+R.random()
    phase = (phase-np.floor(phase)).astype('f')
    return 2*np.minimum(phase/.945, (1-phase)/.055)-1

def strings(at, duration, notes, db, brilliance):
    fade = min(.85,duration*.37)
    t = clock(duration+fade*1.25)
    swell = envelope(t,0,0,fade,1,duration,.86,duration+fade*1.25,0)
    swell = np.sin(swell*1.53)
    for side in (-1,1):
        for i,n in enumerate(notes):
            x = ribbon(t,n,side,.051) + ribbon(t,n,side,.079)
            x = .8*x + .26*np.sin(x*2)
            warm = filter_band(x,100,805)
            upper = filter_band(x,730,4100)
            bow = filter_band(x,2200,4800)
            amplitude = swell*(1+.062*wander(t,3))
            y = warm + brilliance*swell*(.98*upper+.71*bow)
            voice(at-fade*.54,y*amplitude,db-10*np.log10(2*len(notes))-.43*i,
                  side*R.uniform(.42,.95),.53,0,'mean')

def choir(at, duration, notes, db):
    t = clock(duration+1.42)
    gate = envelope(t,0,0,.65,.59,duration*.77+.41,1,duration+.2,.78,duration+1.42,0)
    for side in (-1,1):
        for k in notes:
            x = ribbon(t,k,side,.104)+ribbon(t,k+.032,side,.091)
            # Shift from a closed vowel to an open one through the swell.
            dark = filter_band(x,269,525)+.48*filter_band(x,637,840)
            light = filter_band(x,465,840)+.53*filter_band(x,910,1350)
            air = filter_band(x+.065*rand(len(t)),2100,3450)
            y = (dark*(1-.69*gate)+light*gate*.79+.17*air)*gate**1.5
            voice(at-.59,y,db-10*np.log10(len(notes)*2),side*.63,.95,0,'mean')

def brass(at,duration,key,db):
    t = clock(duration+.62)
    gate = envelope(t,0,0,.19,.65,duration*.58,1,duration,.73,duration+.62,0)
    for side in (-1,1):
        freq = pitch(key+side*.048+.022*wander(t,4)-.115*np.exp(-t/.17))
        a = (TAU/RATE*np.cumsum(freq,dtype='d')).astype('f')
        air = .96*np.sin(a)+.57*np.sin(2*a+.29)+.21*np.sin(3*a)+.11*np.sin(4*a)
        x = np.tanh((.96+gate*gate)*air)
        x += gate**2*(.155*np.sin(5*a)+.094*np.sin(6*a))
        voice(at-.09,x*gate,db-3,side*.29,.46,0,'mean')

def foundation(at,duration,key,db):
    t = clock(duration+.48)
    a = TAU*pitch(key)*t
    gate = envelope(t,0,0,.195,1,duration,.88,duration+.48,0)
    motion = (.5+.5*np.cos(2*TAU*(t-.076)))**2
    x = np.sin(a)+.72*np.sin(2*a+.32)+.18*np.sin(3*a)
    x += .21*np.sin(a*2.009)+(.12+.11*motion)*np.sin(4*a)
    x = np.tanh(x*.85)*(.91+.1*motion)*gate
    voice(at-.078,x,db,0,.094,0,'mean')

def piano(at,key,db=-21,pan=0,sustain=1):
    t = clock(3.54*sustain)
    f = pitch(key)
    B = 4.1e-5*(f/262)**1.28
    x = np.zeros_like(t)
    # Three slightly mismatched strings. The bridge couples their beats.
    for n in range(1,min(int(11400/f),18)):
        phase = TAU*f*n*np.sqrt(1+B*n*n)*t
        strength = np.sin(n*np.pi*.139)/n**1.53
        strength *= .87+.45*np.exp(-((f*n-1260)/430)**2)
        rate = (.85+.143*n+.024*n*n)*(f/293)**.36/sustain
        decay = np.exp(-t*rate)
        x += strength*decay*(np.sin(phase)+.57*np.sin(phase*1.00113)+.49*np.sin(phase*.9987))
    strike = norm(filter_band(rand(len(t)),540,4400))
    x += .046*strike*np.exp(-t/.014)
    x *= (1-np.exp(-t/.003))*(.65+.35*np.exp(-t/.14))*np.minimum(1,(t[-1]-t)/.24)
    voice(at,x,db,pan,.53,.14)

def pulse(at,k,db,pan):
    t = clock(.77)
    a = TAU*pitch(k)*t
    x = np.sin(a)+.31*np.sin(2*a)+.26*np.sin(1.003*a)
    x += (.24*np.sin(3*a)+.18*np.sin(4*a)+.08*np.sin(5*a))*np.exp(-t/.068)
    x *= np.exp(-t/.12)*(1-np.exp(-t/.009))
    voice(at,x,db,pan,.28,.29)

def shimmer(at,k,db,pan):
    t = clock(3.8)
    a = TAU*pitch(k)*t
    x = np.sin(a)+.55*np.sin(a*.9986)+.36*np.sin(a*2.004)*np.exp(-t/.93)
    x += .17*np.sin(a*3.01)*np.exp(-t/.42)
    x *= (1-np.exp(-t/.041))*np.exp(-t/.68)*np.minimum(1,(t[-1]-t)/.3)
    voice(at,x,db,pan,.85,.31)

def impact(at,db,weight=1):
    t = clock(2.75*weight)
    a = TAU*43*(t+.031*(1-np.exp(-t/.042))+.041*(1-np.exp(-t/.415)))
    core = .83*np.sin(a)+.58*np.sin(1.52*a)*np.exp(-t/.33)
    core += .36*np.sin(2.04*a)+.25*np.sin(2.57*a)*np.exp(-t/.15)
    core += .22*norm(filter_band(rand(len(t)),105,445))*np.exp(-t/.19)
    core += .13*norm(filter_band(rand(len(t)),580,2500))*np.exp(-t/.049)
    core = np.tanh(core)*(1-np.exp(-t/.006))*np.exp(-t/(.365*weight))
    voice(at,core,db,0,.24)

def passby(at,db,approach=1.5,release=1.3,direction=1.):
    # Different Doppler motion for the low roar and the airy edge of the pass.
    t = clock(approach+release)
    u = (t-approach)
    swell = np.clip(np.where(u<0,t/approach,1-u/release),0,1)
    angle = direction*np.tanh(u*3.7)
    for layer, (lo, hi, level) in enumerate(((48,195,0),(128,690,-5),(435,2300,-11),(2200,8700,-17))):
        x = norm(filter_band(rand(len(t)),lo,hi))
        a = TAU*(lo*1.47)*(t-.21*np.sqrt(.056+u*u))
        x += .27*np.sin(a)*(1-.21*layer)
        x *= swell**(1.9+.38*layer)*(1+.086*wander(t,11))
        for side in (-1,1):
            voice(at-approach,x*np.sqrt((1+side*angle)*.5),db+level-3,side*.78,.49)

# Bass, divisi string voicing, five arpeggio tones, upper choir.
HARMONY = {
    'Bm': (35,[47,54,59,62,66],[47,54,59,62,73],[54,62,66]),
    'G':  (31,[43,50,59,62,66],[50,57,59,62,66],[50,59,66]),
    'D':  (38,[45,54,57,62,64],[50,57,62,66,76],[54,62,69]),
    'Ac': (37,[45,52,57,61,64],[49,52,57,61,71],[52,61,64]),
    'Fm': (30,[49,52,57,61,68],[49,52,57,61,68],[52,57,68]),
    'Ae': (40,[45,52,57,61,66],[45,52,57,61,66],[52,61,66]),
    'As': (33,[45,52,57,62,64],[45,52,57,62,71],[52,62,64]),
    'A':  (33,[45,52,57,61,64],[45,52,57,61,71],[52,61,64]),
    'Em': (40,[47,55,59,62,66],[47,52,55,62,66],[55,62,66]),
    'C':  (36,[43,52,55,59,62],[48,52,55,62,71],[52,59,67]),
    'Df': (30,[45,50,57,62,66],[50,57,62,66,69],[54,62,69]),
}
# Cut times are in seconds. A quarter note is half a second.
CUES = [
    # time, chord, strings, bass, arpeggio, choir, horn
    (0,    'Bm',-25,-25,None,-32,None),
    (2.5,  'G', -24,-24,-33,-33,None),
    (5,    'D', -21,-21,-27,-29,-28),
    (7.5,  'Ac',-23,-22,-27,-32,None),
    (9.5,  'Fm',-26,-24,-25,None,None),
    (12,   'Ae',-25,-23,-26,None,None),
    (14,   'G', -24,-24,-28,-31,None),
    (16.5, 'As',-23,-24,-27,-31,None),
    (18,   'A', -25,-24,-28,None,None),
    (19,   'D', -20,-21,-26,-27,-29),
    (22,   'G', -22,-23,-28,-28,None),
    (24.5, 'Bm',-30,-29,None,-35,None),
    (27,   'Fm',-28,-28,-34,None,None),
    (29,   'Em',-24,-22,-25,-32,None),
    (31.5, 'C', -23,-22,-25,-32,-31),
    (34,   'D', -24,-23,-24,None,None),
    (35.5, 'G', -20,-19,-24,-26,-25),
    (38.5, 'As',-21,-20,-24,-26,-26),
    (40,   'A', -22,-21,-25,None,-28),
    (41,   'D', -19,-19,-24,-25,-24),
    (44,   'Bm',-20,-20,-25,-26,-26),
    (47,   'G', -24,-23,-27,-30,None),
    (49.5, 'Df',-25,-24,-29,-30,None),
    (52,   'Em',-25,-24,-29,-31,None),
    (54.5, 'A', -24,-25,-32,-30,None),
    (57,   'D', -28,-27,None,-35,None),
]

def orchestra():
    for i,(at,name,pad,low,arp,vocal,horns) in enumerate(CUES):
        duration = (CUES[i+1][0] if i+1<len(CUES) else DURATION)-at
        bass,notes,pitches,singers = HARMONY[name]
        strings(at,duration,notes,pad,np.interp(pad,[-30,-19],[.27,1.15]))
        foundation(at,duration,bass,low)
        if vocal:
            choir(at,duration,singers,vocal)
        if horns:
            brass(at,duration,bass+12,horns)
            brass(at,duration,notes[1],horns-4)
        if arp:
            for step in range(round(duration*4)):
                j = step%16
                note = pitches[(0,2,1,3,2,4,3,1,0,2,3,4,2,3,1,2)[j]]
                accent = (1,-3,-5,-1,-3,-4,-1,-4)[j%8]
                pan = .37*np.sin((j+1.55)*1.84)
                pulse(at+.25*step+R.normal(0,.004),note,arp+accent+R.normal(0,.54),pan)

def melody():
    # Recurring five-note piano phrase, expanding in register on the long flybys.
    theme = [
        (.27,66,-21),(1.,69,-23),(1.74,76,-24),(2.54,74,-21),(3.48,71,-23),
        (4.01,69,-25),(5.02,62,-20),(5.08,78,-21),(6.24,76,-23),(6.74,74,-23),
        (7.49,73,-21),(8.01,69,-25),(8.74,71,-24),(9.52,68,-23),
        (10.48,69,-25),(11.24,73,-25),(12.03,76,-23),(12.75,73,-25),(13.5,69,-26),
        (14.03,71,-21),(15.26,69,-23),(15.98,66,-23),(16.53,64,-22),
        (17.51,69,-24),(18.01,73,-23),(18.74,76,-26),
        (19.01,62,-20),(19.06,78,-19),(20.49,81,-22),(21.26,76,-23),
        (22.01,74,-21),(22.75,71,-22),(23.24,69,-25),(23.99,66,-24),
        (24.79,74,-24),(25.76,69,-26),(26.49,66,-24),(27.54,61,-26),
        (28.48,64,-26),(29.02,67,-22),(29.75,71,-24),(30.49,78,-24),
        (31.58,76,-22),(32.52,74,-23),(33.24,71,-25),(34.01,69,-23),
        (34.52,74,-25),(34.99,76,-26),
        (35.51,59,-19),(35.54,78,-19),(36.48,74,-21),(37.21,71,-23),
        (37.99,69,-24),(38.51,76,-20),(39.26,74,-22),(39.99,73,-23),(40.49,76,-24),
        (41.01,62,-19),(41.08,78,-18),(42.01,81,-21),(42.76,88,-24),
        (43.51,86,-22),(44.26,83,-23),(45.01,78,-22),(46.01,76,-23),(46.50,74,-25),
        (47.02,71,-23),(48.01,69,-24),(48.75,66,-23),(49.56,64,-23),(50.75,62,-24),
        (52.02,67,-23),(52.76,71,-25),(53.52,78,-25),(54.51,76,-23),(55.49,73,-24),
        (56.25,69,-24),(57.,50,-23),(57.12,62,-22),(57.26,66,-25),(57.42,74,-25),
    ]
    for at,k,db in theme:
        piano(at,k,db,(k-68)*.012+R.uniform(-.075,.075),1.26 if at<5 or at>47 else 1.)
    for at,k in [(.84,78),(2.55,86),(5.09,81),(7.74,88),(12.27,85),(14.26,83),
                 (17.25,81),(19.07,90),(22.03,86),(25.01,78),(27.73,85),(29.05,83),
                 (32.51,86),(35.55,90),(38.55,88),(41.08,90),(42.79,88),
                 (44.3,83),(47.04,83),(49.76,81),(52.24,78),(54.78,76),(57.41,86)]:
        shimmer(at,k,-32 if at<35 or at>47 else -29,R.uniform(-.68,.68))

def motion():
    for at,db,weight in [(.12,-21,1.45),(5,-16,1.36),(9.5,-22,.8),(14,-21,.85),
                         (19,-16,1.36),(22,-20,.77),(29,-18,1.11),(31.5,-19,.95),(34,-20,.71),
                         (35.5,-14,1.48),(38.5,-17,1.02),(41,-14,1.52),(44,-17,1.28),
                         (47,-19,1.06),(52,-22,1.1),(57,-25,1.22)]:
        impact(at,db,weight)
    for at in [6.5,7.5,8.25,10.5,11.5,12.25,13,15.5,16.5,17.75,20.5,21.25,23,
               30,30.5,31,32.5,33,33.5,34.5,35,36.5,37,37.75,39.5,40,40.5,
               42,42.5,43.25,45,45.5,46.25,48.5,49.5,50.5]:
        impact(at,-22 if 29<=at<47 else -26,.43)
    passes = [(4.91,-22,2.,1.66),(9.43,-23,1.13,1.05),(13.92,-24,1.52,1.68),
              (18.92,-21,2.05,1.85),(24.46,-28,1.16,.98),(28.96,-23,1.8,1.4),
              (33.94,-24,1.39,.74),(35.42,-19,1.5,2.53),(40.91,-20,2.2,2.2),
              (43.69,-25,.92,1.33),(46.97,-24,1.62,1.85),(51.92,-25,1.5,1.85),
              (56.93,-29,1.61,1.8)]
    for i,(at,db,pre,post) in enumerate(passes):
        passby(at,db,pre,post,(-1)**i)
    for i in range(8):
        passby(34.035+i*.168+R.uniform(-.049,.049),R.uniform(-27,-21),.17,.24,(-1)**i)

def ambience():
    # Alternating dotted eighth echoes and a stereo hall with a dark tail.
    for i in range(1,5):
        offset = round(.375*i*RATE)
        for side in (0,1):
            x = filter_band(delay[(side+i)%2,:-offset],195,4050/i**.46)
            dry[side,offset:] += .485**(i-1)*x
            tail[side,offset:] += .46*.485**(i-1)*x
    t = clock(5.72)
    for side in (0,1):
        for cross in (0,1):
            ir = np.zeros_like(t)
            for lo,hi,rt60,weight in [(88,445,3.35,.61),(420,2240,4.85,1.),(2100,7600,3.22,.59)]:
                x = filter_band(rand(len(t)),lo,hi)
                ir += weight*norm(x)*np.exp(-6.9078*t/rt60)
            ir *= np.clip((t-.044)/.058,0,1)
            ir /= np.linalg.norm(ir)
            for j in range(11):
                ir[round(RATE*(.036+.0074*j+R.uniform(0,.006)))] += R.uniform(-.15,.15)
            wet = signal.oaconvolve(tail[side^cross],ir)[:FRAMES]
            dry[side] += (.19 if cross else .28)*wet

def write_master():
    t = clock(DURATION)
    dry[:] = signal.sosfilt(signal.butter(2,25,'highpass',fs=RATE,output='sos'),dry,axis=1)
    dry[:] *= envelope(t,0,0,.32,1,57.45,1,58.51,.63,59.37,.18,59.94,0)
    # Accentuate the attack of the arpeggios and lift the top octave.
    dry[:] += .36*filter_band(dry,2250,15800)
    # Stereo-linked bus compression and look-ahead peak control.
    gain = 1.43
    energy = uniform_filter1d(np.mean(dry**2,axis=0),round(.54*RATE))
    dry[:] *= gain/(1+(gain*gain*energy/.037)**1.85)**.124
    peak = maximum_filter1d(abs(dry).max(axis=0),round(.093*RATE))
    peak = uniform_filter1d(peak,round(.081*RATE))
    dry[:] /= np.maximum(1,peak/.97)
    dry[:] = 1.05*np.tanh(dry)
    assert np.isfinite(dry).all()
    path = Path(__file__).resolve().parents[1]/'site/assets/score.mp3'
    path.parent.mkdir(parents=True,exist_ok=True)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(RATE),'-ac','2',
                    '-i','pipe:0','-codec:a','libmp3lame','-b:a','256k','-write_xing','1',
                    '-metadata','title=Orbits',str(path)],input=dry.T.astype('<f4').tobytes(),check=True)
    decoded = subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-f','f32le','pipe:1'])
    audio = np.frombuffer(decoded,'<f4').reshape(-1,2)
    assert len(audio) == FRAMES
    print(f'{path} | {len(audio)} stereo frames | {len(audio)/RATE:.3f} seconds')
    for i in range(0,DURATION,2):
        chunk = audio[i*RATE:(i+2)*RATE]
        print(f'{i:02d}s   RMS {20*np.log10(rms(chunk)):5.1f}   peak {20*np.log10(abs(chunk).max()):5.1f} dBFS')

if __name__ == '__main__':
    orchestra()
    melody()
    motion()
    ambience()
    write_master()
