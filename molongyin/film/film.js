// The camera flies through successive planes. The near tower passes before the
// gate, then the arch frames the next valley until we cross the threshold.
function flyingTower(c,t,pass,x,y,size,flip=1){
  let z=pass-t;
  if(z<=.08||z>4.2)return;
  const s=size/z,w=s*626,h=2*w,px=960+x/z,py=510+y/z;
  if(px+w<0||px-w>1920)return;
  c.save();c.translate(px,py);c.scale(flip,1);
  put(c,art.tower,-w/2,-h*.22,w,h,.96*step(4.2,1.18,z));
  c.restore();
}
function travelClouds(c,t,start,duration){
  const r=rand(321);
  for(let i=0;i<18;i++){
    let pass=start+r()*duration,dist=pass-t;
    let x=(r()-.5)*2130,y=(r()-.34)*846,w=650+r()*895,h=270+r()*540;
    if(dist<.05||dist>2.7)continue;
    const z=1.06/dist;
    mist(c,i,960+x*z,564+y*z,w*z,h*z,.85*step(2.7,1.42,dist)*step(.05,.5,dist));
  }
}
function opening(c,t,idle){
  const motion=t+idle,fly=range(2,8,t),s=1+.035*range(0,4,t)+.41*fly*fly;
  const tilt=-.027*step(3,5,t)+.043*step(5,6.5,t)-.016*step(6.5,7.8,t);
  const valley=step(4.96,6.08,t);
  c.save();c.translate(960,540);c.rotate(tilt);c.translate(-960,-540);
  if(valley<1) {
    put(c,art.world,960-960*s-(s-1)*175,540-540*s-(s-1)*208,W*s,H*s);
    sun(c,995-39*fly,209-40*fly,241+21*fly,.94);
    mist(c,2,953+sin(motion*.19)*189,330,667,112,.61);
    mist(c,1,1100+sin(motion*.35)*110,565,1541,182,.61);
    flock(c,motion,1006-102*t-42*sin(motion*.41),526+29*sin(motion*.33),.69,step(4.75,3,t),9);
    mist(c,1,550+cos(motion*.29)*190,733,1364,221,.74);
    mist(c,0,1669+sin(motion*.5)*112,861,1345,318,.66);
    const vanish=step(1.63,3.86,t);
    const p={x:1402+7*sin(motion*.77)+vanish*294,y:289+11*sin(motion*.9)-vanish*153,sc:.615+.021*sin(motion*.57)+vanish*.073,angle:-.212+.024*sin(motion*.87)};
    beast(c,p,motion,(1-vanish)*.97,true);
    mist(c,2,1780+65*sin(motion*.55),449-68*vanish,888,218,.51);
    if(vanish>0&&vanish<1){
      const r=rand(762);
      for(let i=0;i<1680;i++){
        let [x,y]=facePoint(p,...inks.face[i]);
        let d=r()*vanish,sz=1+r()**3*16;
        put(c,inks.stain,x+d*875,y+sin(i+vanish*5)*d*208-279*d,sz,sz,sin(PI*vanish)*.85);
      }
    }
    const z=1/(1-.11*range(0,3,t)-.86*pow(range(2.7,4.72,t),1.6));
    if(z<3.5)put(c,art.cliff,960-1102*z,540-87*z,959*z,640*z);
    title(c,588,291,719+7*t,1-step(2.18,3.62,t));
    petals(c,motion,step(5.33,3.52,t));
  }
  if(valley>0){
    const u=range(5,12.4,t),zoom=1.05+.12*u+.9*pow(u,4);
    put(c,art.valley,960-zoom*960-zoom*45*u,540-540*zoom+(zoom-1)*194,W*zoom,H*zoom,valley);
    mist(c,2,723+155*sin(t),330,1693,293,.77*valley);
    mist(c,1,1536-106*(t-8),632,1190,197,.79*valley);
    flock(c,t,1205-(t-8)*225,373+44*sin(t),1.08,step(7.3,8.1,t),13);
    flyingTower(c,t,9.26,-710,251,1.05);
    flyingTower(c,t,10.8,775,72,1.74,-1);
  }
  if(t>3.84 && t<8.05) {
    const z=8.05-t;
    const w=2030/z,h=w*941/1672;
    const x=960-92*sin((t-4)*1.48)*step(8,6,t),y=546+370*step(7.83,5.31,t);
    const opacity=step(3.84,6.1,t);
    if(z>.19){
      const edge=y+h*.183;
      if(edge<H+35){
        c.save();c.globalAlpha=opacity;
        c.drawImage(art.gate,0,866,1672,75,x-w/2,edge-2,w,H-edge+50);
        c.restore();
      }
      put(c,art.gate,x-w/2,y-h*.817,w,h,opacity);
      if(z>1.02){
        const fade=step(.98,2.15,z);
        mist(c,0,x-w*.5,y-12,w*.88,h*.8,.93*fade);
        mist(c,1,x+w*.5,y+22,w*.94,h*.87,.96*fade);
        mist(c,2,944,1066,2622,628,fade);
      }
    }
  }
  flyingTower(c,t,6.85,667,-63,1.54);
  flyingTower(c,t,6.32,-608,-110,1.37,-1);
  travelClouds(c,t,4.41,2.49);
  travelClouds(c,t,10.8,2.7);
  c.restore();
  if(t>3.2&&t<8) {
    const fog=step(3.2,5.25,t)*step(7.5,5.34,t);
    mist(c,2,240,840-155*fog,1558,624,.75*fog);
    mist(c,0,1581,825-292*fog,1695,604,.85*fog);
    wash(c,'#fcf9ee',fog*.31);
  }
  if(t>7.9)petals(c,t,.72*step(7.9,8.74,t),4.6);
}
function sky(c,t){
  const push=step(17,21.3,t),reveal=step(20.88,22.55,t);
  const z=1.05+push*.214-.22*reveal;
  const y=104+110*push-202*reveal;
  c.fillStyle='#fcf4e7';c.fillRect(-100,-100,W+200,H+200);
  put(c,art.world,960-z*961+13*sin(t*.6),y,W*z,H*z);
  c.save();
  c.translate(0,2*y+1);
  c.scale(1,-1);
  put(c,art.world,960-z*961+13*sin(t*.6),y,W*z,H*z);
  c.restore();
  wash(c,'#fcf7eb',.26-.19*reveal);
  const storm=step(11.55,16.65,t)*step(30,26,t);
  let g=c.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#263d43');g.addColorStop(.58,'#a6adab00');g.addColorStop(.99,'#899b9800');
  c.save();c.globalAlpha=.52*storm;c.fillStyle=g;c.fillRect(0,0,W,H);c.restore();
  sun(c,429+68*sin(t*.55),274,275-64*push,.85-.55*push+.53*reveal);
  mist(c,2,510+212*cos(t*.65),373,1140,155,.82);
  mist(c,0,1105+268*sin(t*.46),681,1792,275,.89);
  mist(c,1,276+201*sin(t*.83),819,1534,408,.66);
  mist(c,0,1572+112*sin(t*.56),975,1795,353,.55);
}
function fight(c,t){
  sky(c,t);
  const p=dragon(c,t);
  if(t>20.91) {
    const f=step(20.91,22.62,t);
    put(c,art.cliff,-815+561*f,1147-f*629,957,638);
    petals(c,t,f*.95,2.2);
  }
  if(t>22.35)blades(c,t,p);
  if(t>17.75&&t<18.7)wash(c,'#fffaec',.26*step(17.77,18,t)*step(18.42,18,t));
}
function aftermath(c,t){
  const z=1.04+.017*(t-28.5);
  put(c,art.world,(1-z)*960,(1-z)*540,W*z,H*z);
  wash(c,'#fffaf1',.68);
  mist(c,0,403+100*(t-30),900,1910,375,.97);
  sun(c,960,363,307,.8*step(30.5,33.3,t));
  flock(c,t,1523-(t-29)*64,434,.74,.79,8);
}
const fracture=createFracture();
let still;
function render(c,t,idle=0){
  const scale=c.canvas.width/W;
  c.setTransform(scale,0,0,scale,0,0);
  c.fillStyle='#fff9ed';c.fillRect(0,0,W,H);
  if(t<28.5) {
    let shake=step(17.92,18,t)*step(19,18,t)*5+step(27.7,28.5,t)*3.4;
    c.save();
    if(shake>0){
      c.translate(960+shake*sin(t*96),540+shake*cos(t*115));c.scale(1.012,1.012);c.translate(-960,-540);
    }
    if(t<11.68)opening(c,t,idle);
    else fight(c,t);
    if(t>10.25&&t<13.25){
      const f=step(10.25,11.67,t)*step(13.25,11.68,t);
      wash(c,'#f9f6ec',f*.83);
      mist(c,1,780,502,2611,1391,f);
      mist(c,2,1457,739,1932,1130,f);
    }
    c.restore();
  } else {
    const elapsed=t-28.5;
    aftermath(c,t);
    if(elapsed<4.26){
      if(!still || still.width!==c.canvas.width) {
        still=buffer(c.canvas.width,c.canvas.height);
        const ctx=still.getContext('2d');ctx.scale(scale,scale);fight(ctx,28.5);
      }
      fracture(c,still,elapsed);impact(c,elapsed);
    }
    if(t>32) {
      const a=step(32.15,33.28,t);
      title(c,960,504,803+76*(1-a),a,step(33,33.44,t));
      petals(c,t,a*.78);
    }
  }
  if(!inks.grainPattern)inks.grainPattern=c.createPattern(inks.grain,'repeat');
  c.fillStyle=inks.grainPattern;c.fillRect(0,0,W,H);
}
window.renderFilm=(t=0,idle=0)=>render(document.getElementById('frame').getContext('2d'),t,idle);
