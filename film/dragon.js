// Swept, tapering spine. Radius and projected position follow the same depth
// curve, so the back coils recede into atmospheric haze.
function pose(t){
  let x=key(t,12,947,16,861,18,641,19.3,542,20.1,677,21.2,306,22.55,1385,24,1490,25.8,1380,27.46,1610,28.5,1234);
  let y=key(t,12,420,15,298,17,407,18.4,519,19.9,287,21.2,461,22.64,346,24,293,26,410,27.65,250,28.5,398);
  let sc=key(t,12,.21,16,.33,17.7,.405,18.4,.49,19.95,.72,21.2,1.49,22.65,.485,24.1,.443,25.6,.52,27.5,.50,28.5,.69);
  let angle=key(t,13,-.2,16.8,.07,18.2,-.27,19.8,.32,21.1,-.075,22.8,-.30,24.8,-.23,26,-.04,27.58,.12,28.5,-.12);
  x+=15*sin(t*3.2);y+=10*sin(4*t);angle+=.035*sin(t*4.1);
  return {x,y,sc,angle};
}
function facePoint(p,x,y){
  x=(x-476)*p.sc;y=(y-463)*p.sc;
  return [p.x+x*cos(p.angle)-y*sin(p.angle),p.y+y*cos(p.angle)+x*sin(p.angle)];
}
function spine(t,p){
  const {sc}=p,f=step(20.3,22.75,t),q=t-17.9;
  const [u,v]=facePoint(p,799,608),[nx,ny]=facePoint(p,1040,633);
  const control=[[u,v,0],[nx,ny,0],
    [mix(1130+105*sin(q*1.6),2050,f),mix(441-106*sin(q*1.8),448+150*cos(q*2),f),100],
    [mix(1377+155*sin(q*1.57),2287,f),mix(228+83*sin(q*2.18),263+95*cos(q*1.77),f),235],
    [mix(1654+90*cos(q*2),2414,f),mix(256+132*sin(q*1.61),517+88*cos(q*2),f),400],
    [mix(1761+86*cos(q*1.7),2175,f),mix(641-155*cos(q*2),693+94*sin(q*1.92),f),520],
    [mix(1426+162*cos(q*1.8),1669+146*sin(q*2),f),mix(896+116*sin(q*1.83),681+124*sin(q*2),f),620],
    [mix(782+147*cos(q*1.8),1210,f),mix(940-133*sin(q*2.4),882+117*cos(q*1.4),f),1050],
    [mix(176+54*sin(2*q),1300,f),mix(951-49*sin(q*2.22),1160-151*sin(q*2),f),1190],
    [mix(-135+124*sin(q*1.5),1770,f),mix(594+98*cos(q*2.18),1207+95*cos(q*2),f),1340],
    [mix(218+162*cos(q*2),2021,f),mix(325-124*cos(q*2.14),970-132*sin(q*2),f),1490],
    [mix(815+166*cos(q*2.08),1795,f),mix(115-99*cos(q*2.32),821+129*cos(q*2),f),1640],
    [mix(962+231*sin(q*2),1135,f),mix(-164,947,f),2010],
    [mix(619,1038,f),mix(-414,1310,f),2120]];
  const points=[];
  for(let i=0;i<control.length-1;i++){
    const b=control[i],d=control[i+1],a=control[Math.max(0,i-1)],e=control[Math.min(control.length-1,i+2)];
    for(let k=0;k<14;k++){
      const s=k/14,h=(i+s)/(control.length-1);
      const spline=j=>((1-s)**3*a[j]+(4-6*s*s+3*s**3)*b[j]+(1+3*s+3*s*s-3*s**3)*d[j]+s**3*e[j])/6;
      const z=spline(2),scale=1450/(1450+z),twist=sin(35*h-q*3)*step(0,.25,h);
      const x=960+(spline(0)-960)*pow(scale,.26),y=540+(spline(1)-540)*pow(scale,.26);
      const radius=mix(sc*186,113,step(0,.32,h))*scale*(1-.98*pow(h,1.5))*(1+.057*twist);
      points.push({x,y,radius,scale,h});
    }
  }
  for(let i=0;i<points.length;i++){
    let a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
    points[i].a=Math.atan2(b.y-a.y,b.x-a.x);
  }
  return points;
}
function scaleBrush(j){
  const a=buffer(304,400),c=a.getContext('2d'),r=rand(535+j);
  c.translate(83,227);
  const g=c.createLinearGradient(0,-118,0,117);
  for(const [s,col] of [[0,'#0f1617'],[.26,'#171c1e'],[.57,'#0a1011'],[.87,'#242526'],[.96,'#74716b'],[1,'#151819']])g.addColorStop(s,col);
  c.fillStyle=g;c.beginPath();c.ellipse(0,0,78,119,0,0,TAU);c.fill();
  for(let k=0;k<19;k++){
    const x=r()*57,h=20+83*r(),d=50+100*r(),y=-80-r()*32;
    c.fillStyle=['#13191a','#0b1012','#2b3030','#1e2225'][k%4];
    c.globalAlpha=.3+r()*.7;
    c.beginPath();c.moveTo(x-14,y+25);
    c.bezierCurveTo(x+10,y-19,x+d*.42,y-h*.28,x+d,y-h);
    c.quadraticCurveTo(x+d*.5,y-5,x+20,y+26);c.fill();
  }
  c.globalAlpha=1;
  for(let n=-5;n<=5;n++){
    const y=103*sin(n*.268),size=18*cos(n*.238)+2;
    c.save();c.translate((n%2===0?13:-5)+r()*6,y);
    c.rotate(y*.001-.11);c.scale(1,size/19);
    let f=c.createLinearGradient(-14,0,33,12);
    f.addColorStop(0,'#0d1214');f.addColorStop(.64,'#25292a');
    f.addColorStop(1,n<0?'#878582':'#51524f');
    c.fillStyle=f;
    c.beginPath();c.moveTo(-28,-17);c.bezierCurveTo(1,-24,30,-13,34,0);
    c.bezierCurveTo(22,25,-5,19,-28,12);c.fill();
    c.beginPath();c.moveTo(22,-12);c.quadraticCurveTo(32,-4,34,0);
    c.quadraticCurveTo(26,16,-3,17);
    c.strokeStyle='#f8f3df';c.lineWidth=.55+1.2*r();c.globalAlpha=.26+.6*r();c.stroke();c.restore();
  }
  for(let n=0;n<630;n++){
    const x=-45+103*r(),y=r()*212-106;
    c.globalAlpha=r()*.22;c.fillStyle=r()<.4?'#eeeee1':'#050801';
    c.fillRect(x,y,1+r()*6,.4+2*r());
  }
  return a;
}
function body(main,path,t) {
  if(t<15.45)return;
  if(!inks.scales)inks.scales=Array.from({length:11},(_,i)=>scaleBrush(i));
  const r=rand(632),turn=step(20.3,22.64,t);
  // Composite the receding coil as one wash, including the overlapping scales.
  if(!inks.back)inks.back=buffer(1280,720);
  let c=inks.back.getContext('2d');
  c.setTransform(2/3,0,0,2/3,0,0);c.clearRect(0,0,W,H);
  for(let i=path.length-1;i>0;i--){
    const p=path[i],{x,y,radius:R,a,h}=p;
    const d=path[i-1],length=Math.hypot(x-d.x,y-d.y);
    const op=step(15.58+1.87*(1-h),16.71+1.18*(1-h),t);
    if(i===48) {
      c=main;
      put(c,inks.back,0,0,W,H,.88-.28*turn);
      mist(c,0,350,553,1514,1000,.49*(1-turn));
      mist(c,1,1402,820,1504,520,.48*turn);
    }
    
    if(op<.001)continue;
    c.save();
    c.translate(x,y);c.rotate(a);
    c.globalAlpha*=op*(.36+.63*p.scale);
    c.scale(Math.max(R/119,length/57),R/119);
    c.drawImage(inks.scales[i%11],-83,-227);
    if(i%2===0){
      c.beginPath();c.moveTo(-20,-85);
      const m=66+117*r(),u=-135-76*r()+39*sin(48*h-t*4);
      c.bezierCurveTo(59,-140,70,-99,m,u);c.quadraticCurveTo(m*.74,u+24,28,-76);
      c.fillStyle=black;c.globalAlpha*=.68;c.fill();
    }
    c.restore();
  }
}
function claws(c,t,path){
  let a=step(17.17,17.96,t);
  if(a<.001)return;
  for(let i=0;i<2;i++){
    let p=path[22+i*9];
    const k=(i?.235:.343)*p.radius/98;
    c.save();
    c.translate(p.x,p.y);
    c.rotate(-.18-.2*sin(t*3.25+i*2.2)-i*.47);
    c.scale(k,k);
    put(c,art.claw,-1152,-152,1536,1024,a*(i?.81:1));
    c.restore();
  }
}
function beast(c,p,t,a=1,cover=false) {
  if(a<=0)return;
  const {x,y,sc,angle}=p;
  c.save();c.globalAlpha*=a;c.translate(x,y);c.rotate(angle);c.scale(sc,sc);
  const r=rand(417);
  // Streaks from the blowing mane and little satellite drops of ink.
  for(let i=0;i<155;i++){
    const u=(r()+t*.245)%1,d=140+1190*u,v=-170+r()*380+sin(5*u+2*t)*90;
    let X=d-40,Y=v+(r()-.59)*(d+500)*.75;
    let b=1.25+15*pow(r(),4);
    c.save();c.translate(X,Y);c.rotate(-.33+.23*sin(t+i));c.globalAlpha*=(1-u)*r();
    put(c,inks.stain,-1.5*b,-b,4*b,2*b);c.restore();
  }
  for(let i=0;i<30;i++){
    const y=(r()-.43)*575,d=572+r()*643,k=sin(t*2.5+i*5.7)*121;
    c.beginPath();c.moveTo(239,y*.55);c.bezierCurveTo(605,y-99,703,y+k,d,y+k-199);
    c.bezierCurveTo(702,y+k+8,570,y-60,239,y*.55);c.fillStyle=i%3?'#10191baf':'#151b1b52';c.fill();
  }
  put(c,art.head,-476,-463,1536,1024);
  // Two trailing filaments follow the dragon's turn with a phase lag.
  for(let i=0;i<2;i++){
    c.beginPath();c.moveTo(-290,113);let s=1-i*2,off=sin(t*2+i)*104;
    c.bezierCurveTo(-10,60,25,s*320,319+off,s*331);
    c.bezierCurveTo(481+off,s*350,443,s*(562+off),681+off,s*426);
    c.bezierCurveTo(438,s*(542+off),500+off,s*345,314+off,s*322);
    c.bezierCurveTo(30,s*306,3,50,-290,113);c.fillStyle='#171814';c.fill();
  }
  const light=cover?.67:step(17.4,18.2,t)*(.86+.13*sin(t*9));
  c.globalCompositeOperation='lighter';
  glow(c,0,0,122,67,'#f42908',light*.62);
  c.rotate(-.39);glow(c,0,0,54,16,'#ff7210',light);
  if(!cover)glow(c,0,0,361,6,'#fd2d07',light*.73);
  c.restore();
}
function droplets(c,t,p,path){
  if(t<11.65||t>18.7)return;
  const r=rand(40871),f=step(11.65,14,t);
  // Each point is bound to the face or to a coordinate on the moving spine.
  for(let i=0;i<11400;i++){
    const u=r(),g=r(),k=r(),z=r(),off=r()*TAU,sz=r(),id=r();
    const head=i<4200,idx=~~(u*(path.length-1)),node=path[idx];
    const end=head?17.35+g*.79:15.2+1.68*(1-u)+g*1.25;
    let life=step(end-3.3-g*2,end,t);
    if(t>end+.54||k>f*1.12)continue;
    let tx,ty;
    if(head)[tx,ty]=facePoint(p,...inks.face[i]);
    else {
      const d=(z-.5)*2.07*node.radius;
      tx=node.x-d*sin(node.a);ty=node.y+d*cos(node.a);
    }
    const swirl=step(12.3,14.1,t);
    // Turbulent streams tighten before breaking apart along the dragon's spine.
    const spin=(i%3)*TAU/3 + id*5.3 + (t-12)*(1.33+.74*id);
    const a=spin+(off-PI)*(.023+.51*(1-swirl)+.26*z**4+.04*sin(id*21+2*t));
    const dist=(1-life)**.86*(102+id*1208)*(1+.24*sin(3*spin+t));
    const settle=life**2;
    let x=mix(940,tx,settle)+cos(a)*dist+(1-life)*cos(4*a+t)*46;
    let y=mix(536,ty,settle)+sin(a)*dist*(.49+.2*z)+(1-life)*72*sin(3*a+t*2);
    let j=step(11.72,14.13+.91*g,t);
    x=mix(u*W+240*sin(a),x,j);
    y=mix(1159+id*279-(t-11.8)*(215+k*296),y,j);
    if(x< -30||y< -30||x>1950||y>1110)continue;
    let b=(.58+pow(sz,5)*6.7+pow(sz,109)*(24-16*swirl))*(1-.47*life);
    c.globalAlpha=clamp((.25+.77*k)*step(end+.51,end,t)*step(k*.81,k*.81+.2,f));
    if(b>3.65)put(c,inks.stain,x-b,y-b,b*2,b*2);
    else {
      c.fillStyle=i%93===0?'#ca3421':black;
      c.beginPath();c.arc(x,y,b,0,TAU);c.fill();
    }
  }
  c.globalAlpha=1;
}
function dragon(c,t) {
  let p=pose(t),path=spine(t,p);
  body(c,path,t);
  mist(c,1,894+136*sin(t),763,1870,288,.66);
  mist(c,2,1411+110*sin(t*2),175,930,188,.44);
  claws(c,t,path);
  beast(c,p,t,step(16.66,17.87,t));
  droplets(c,t,p,path);
  const r=rand(564);
  for(let i=0;i<750;i++){
    const f=(t*.55+r())%1,j=path[~~(r()*105)],scale=j.radius*(.014+r()**7*.16);
    const x=j.x+(r()-.47)*(200+f*611),y=j.y+(r()-.53)*(180+f*725);
    put(c,inks.stain,x,y,scale*(1+f),scale,step(16,18.25,t)*(1-f)*.92);
  }
  return p;
}
