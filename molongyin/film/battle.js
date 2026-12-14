// A flight of individual brush-like rays. Coordinates are relative to the tip.
function swordSprite(){
  const a=buffer(920,104),c=a.getContext('2d');c.translate(908,52);
  let g=c.createLinearGradient(-879,0,0,0);
  g.addColorStop(0,'#ea2d0800');g.addColorStop(.61,'#ce331979');g.addColorStop(.88,'#ffb2409c');g.addColorStop(1,'#ffffdd00');
  c.fillStyle=g;c.beginPath();c.moveTo(-881,0);c.lineTo(-167,-17);c.lineTo(-1,0);c.lineTo(-167,19);c.fill();
  for(let i=0;i<6;i++){
    c.beginPath();c.moveTo(-795+i*24,(i-3)*11);c.quadraticCurveTo(-506,(3-i)*13,-90,(i-3)*3);
    c.lineTo(-144,(i-3)*3+5);c.fill();
  }
  c.fillStyle='#ffc749';c.shadowColor='#ec3008';c.shadowBlur=16;c.strokeStyle='#932619';c.lineWidth=1.8;
  c.beginPath();c.moveTo(-252,0);c.lineTo(-180,-9);c.lineTo(-42,-5);c.lineTo(0,0);c.lineTo(-42,5);c.lineTo(-180,9);c.closePath();c.fill();c.stroke();
  c.shadowBlur=0;
  c.fillStyle='#161c1e';c.fillRect(-230,-4,56,8);
  c.fillStyle='#fffde9';c.beginPath();c.moveTo(-186,-6);c.lineTo(-8,0);c.lineTo(-186,6);c.fill();
  c.fillStyle='#ee7727';c.beginPath();c.moveTo(-180,0);c.lineTo(-19,0);c.lineTo(-179,5);c.fill();
  c.fillStyle='#261c19';c.beginPath();c.moveTo(-180,-7);c.lineTo(-164,-23);c.lineTo(-182,-18);c.lineTo(-196,0);c.lineTo(-182,18);c.lineTo(-164,23);c.closePath();c.fill();c.strokeStyle='#ffcf61';c.stroke();
  c.fillStyle='#ffdd8d';c.fillRect(-227,-6,10,12);c.fillRect(-188,-4,8,8);
  return a;
}
function blade(c,x,y,angle,s,a){
  if(!inks.sword)inks.sword=swordSprite();
  c.save();c.globalAlpha*=a;c.translate(x,y);c.rotate(angle);c.scale(s,s);
  c.drawImage(inks.sword,-908,-52);c.restore();
}
function blades(c,t,p){
  const f=step(22.35,24.91,t),charge=step(27.26,28.5,t);
  glow(c,376,787,510*f,377*f,'#ffd692',.64);
  const r=rand(173);
  for(let i=0;i<167;i++){
    const k=r(),v=r(),phase=r(),sp=r();
    const start=22.42+(i%11)*.158+sp*1.64;
    if(start>=t)continue;
    const rising=step(start,start+1.05+v*.76,t),far=pow(v,.77);
    // The swarm rises off the cliff, hovers, then accelerates to a single point.
    const a=(k-.48)*1.98;let length=447+far*932;
    let q=clamp((t-27.38-.38*phase)/(1.12-.38*phase)),hit=q*q*q;
    let angle=a+.042*sin(i+t*3.45);
    const dx=cos(angle),dy=sin(angle);
    const u=1-rising;
    let x=mix(960-(length-182*sin(t*.89+v*1.7))*dx,350+(sp-.5)*90,u);
    let y=mix(550-(length-150)*dy,831+50*k,u)-sin(rising*PI)*(522+v*295);
    const gap=(1-charge*.58)*247*phase+160*sp**3;
    x=mix(x,960-gap*dx,hit);
    y=mix(y,550-gap*dy,hit);
    const size=(.135+.47*pow(1-far,2))*(.94+.5*charge)*(1-u*.66);
    blade(c,x,y,angle-u*1.79,size,(1-far*.5)*step(start,start+.22,t));
  }
  for(let i=0;i<38;i++){
    let v=r(),q=range(23.5+v*2.65,24.48+v*2.65,t);
    if(q<=0||q>=1)continue;
    let aim=r()*950+54;
    const a=Math.atan2(550-aim,1190);
    blade(c,-30+1222*q,aim+(550-aim)*q,a,.45+r()*.98,step(.0,.23,q)*step(1,.62,q));
  }
  const big=step(26.23,27.15,t);
  let X=622+78*big+260*charge**3;
  if(big>0) {
    glow(c,X-245,550,650,83,'#ff9425',.84*big);
    glow(c,X-148,550,700,34,'#fff9e5',.79*big);
    blade(c,X,550,0,(1.48+charge*.47)*big,big);
  }
  // The answering breath is a turbulent red ink plume.
  if(t>26.64) {
    const [mx,my]=facePoint(p,240,711);
    const hot=step(26.64,27.9,t);
    const x=mix(mx,960,step(27.61,28.5,t)),y=mix(my,550,step(27.61,28.5,t));
    glow(c,mx,my,244*hot,181*hot,'#ec3914',.74);
    for(let i=0;i<86;i++){
      const v=sin(i+t*6),k=r(),d=(v*143)*hot;
      c.beginPath();c.moveTo(mx+25*k,my+d*.23);
      c.bezierCurveTo(mx-126*charge,my+d,mix(mx,x,.69),y-d*.33,x,y);
      c.quadraticCurveTo(mx-88*charge,my-d*.31,mx,my);
      c.fillStyle=i%2?'#fb4b0e20':'#ffbc3e27';c.fill();
    }
    for(let i=0;i<269;i++){
      let k=(r()+t*.83)%1,a=r()*TAU,d=(r()*308+46)*(1-k),s=1+3*r();
      c.fillStyle=i%2?'#ffffdf':'#f55610';
      c.fillRect(mx+cos(a)*d,my+sin(a)*d,s*hot,s*hot);
    }
    glow(c,mx,my,123*hot,94*hot,'#ff5e0f',1);
    glow(c,mx,my,86*hot,66*hot,'#fffbe5',1);
    glow(c,x,y,149*charge,93*charge,'#ffbd1e',1);
    glow(c,x,y,60*charge,52*charge,'#ffffdf',1);
  }
}
function impact(c,t){
  const r=rand(197);
  if(t>2.34)return;
  const q=1-Math.exp(-t*3.9);
  c.save();c.translate(960,550);
  if(t<.94){
    c.save();c.scale(1,.87);
    c.beginPath();c.arc(0,0,q*1420,0,TAU);c.strokeStyle='#fffee9';c.lineWidth=21*(1-q)+1;c.stroke();
    c.restore();
  }
  for(let i=0;i<426;i++){
    const angle=TAU*r(),v=r(),w=r(),life=t/(.33+1.86*r());
    if(life>1)continue;
    const dist=(1-(1-life)**3)*(125+v*1457),sz=.5+w**3*7;
    c.save();c.globalAlpha=1-life;c.translate(cos(angle)*dist,sin(angle)*dist+160*life**2);c.rotate(angle+life*.5);
    c.fillStyle=['#f35918','#ffba23','#fff8c9','#fff8e3'][i%4];
    c.beginPath();c.moveTo(-sz*(27-26*q),0);c.lineTo(0,-sz/2);c.lineTo(sz,0);c.lineTo(0,sz/2);c.fill();c.restore();
  }
  c.restore();
  let fire=step(1.25,.04,t);
  glow(c,960,550,690*fire,490*fire,'#ffa120',.76);
  glow(c,960,550,368*fire,302*fire,'#fffce8');
  glow(c,960,550,1619,84*fire,'#ffedab',.91);
  wash(c,'#fffef8',step(.4,.038,t));
}
