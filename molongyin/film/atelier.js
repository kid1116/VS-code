// All scene coordinates are in a 1920 × 1080 film gate. Textures are prepared once.
const W=1920, H=1080, PI=Math.PI, TAU=2*PI, {cos,sin,pow,sqrt,abs}=Math;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const mix=(a,b,u)=>a+(b-a)*u;
const smooth=u=>u*u*(3-2*u);
const step=(a,b,t)=>smooth(clamp((t-a)/(b-a)));
const range=(a,b,t)=>clamp((t-a)/(b-a));
const key=(t,...p)=>{for(let i=2;i<p.length;i+=2)if(t<=p[i])return mix(p[i-1],p[i+1],step(p[i-2],p[i],t));return p.at(-1)};
const rand=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function buffer(w=W,h=H){
  const a=document.createElement('canvas');a.width=Math.ceil(w);a.height=Math.ceil(h);return a;
}
const art={}, inks={}, white='#fffaf0', black='#101518';
function put(c,img,x,y,w,h=w*img.height/img.width,a=1) {
  if(a<=.002||w<=.001||h<=.001)return;
  const old=c.globalAlpha;
  c.globalAlpha=old*clamp(a);
  c.drawImage(img,x,y,w,h);c.globalAlpha=old;
}
function wash(c,col,a=1) {
  if(a<=0)return;
  c.save();c.globalAlpha*=clamp(a);c.fillStyle=col;c.fillRect(-200,-200,2320,1480);c.restore();
}
function glow(c,x,y,w,h,color,alpha=1){
  if(w<=0||h<=0||alpha<=0)return;
  c.save();c.globalAlpha*=clamp(alpha);c.translate(x,y);c.scale(w,h);
  const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
// Small repeatable value-noise field for wet edges, paper fibres and vapor.
const lattice=Float32Array.from({length:65536},rand(23401));
function noise(x,y){
  let X=Math.floor(x),Y=Math.floor(y),s=smooth(x-X),t=smooth(y-Y);
  let i=X&255,j=(X+1)&255,k=(Y&255)<<8,l=((Y+1)&255)<<8;
  return mix(mix(lattice[k+i],lattice[k+j],s),mix(lattice[l+i],lattice[l+j],s),t);
}
function fbm(x,y,n=5){
  let sum=0,g=.5;
  for(let i=0;i<n;i++){sum+=noise(x,y)*g;[x,y]=[x*1.71-y*1.1+24.26,x*1.1+y*1.71];g*=.51;}
  return sum;
}
function texture(w,h,pixel){
  const a=buffer(w,h),c=a.getContext('2d'),d=c.createImageData(w,h),data=d.data;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4)pixel(x,y,data,i);
  c.putImageData(d,0,0);return a;
}
function makeInk(){
  const r=rand(406);
  inks.sun=texture(420,420,(x,y,d,i)=>{
    let a=fbm(x*.018,y*.02),b=noise(x*.3,y*.4)*.3+r()*.7;
    let m=Math.hypot(x-210,y-210)+5*(a-.5)+1.9*b;
    d[i]=180+34*a+30*b;d[i+1]=32+55*a+22*b;d[i+2]=18+38*a+12*b;
    d[i+3]=255*clamp((204-m)/2)*clamp(1.24-y/640+.34*(b-.5)-.32*noise(x*.009,y*.28)*step(260,400,y));
  });
  inks.grain=texture(512,512,(x,y,d,i)=>{
    d[i]=d[i+1]=d[i+2]=r()>.5?250:18;d[i+3]=r()*11;
  });
  inks.clouds=[];
  for(let j=0;j<3;j++)inks.clouds.push(texture(550,238,(x,y,d,i)=>{
    const u=(x-275)/274,v=(y-119)/118;
    const f=fbm(x/119+j*34,y/78)+.2*fbm(x/95,y/13+32);
    const b=fbm(9*f+x/67,y/52+f*5,6);
    const den=1-u*u-v*v+(f-.61)*1.3+(b-.5)*.66;
    d[i]=245+16*b;d[i+1]=241+15*b;d[i+2]=230+18*b;
    d[i+3]=255*step(-.1,.94,den)*step(1,.67,abs(u))*step(1,.69,abs(v))*(.64+b*.68);
  }));
  inks.stain=texture(128,128,(x,y,d,i)=>{
    let f=fbm(x/21,y/21),a=Math.hypot(x-64,y-64)/57;
    d[i]=8+9*f;d[i+1]=12+12*f;d[i+2]=14+11*f;
    d[i+3]=255*clamp((.86-a+f*.29)*9)*(.96+.14*r());
  });
  inks.seal=makeSeal();
}
function makeSeal(){
  const a=buffer(116,186),c=a.getContext('2d');
  c.fillStyle='#b52b19';c.beginPath();c.roundRect(7,6,102,174,14);c.fill();
  c.strokeStyle='#ffead4';c.lineWidth=4;c.beginPath();c.roundRect(14,13,88,160,10);c.stroke();
  c.font='bold 76px "Noto Serif CJK SC", "Songti SC",serif';c.textAlign='center';c.fillStyle='#fff1dd';
  c.fillText('水',58,82);c.fillText('墨',58,160);
  const r=rand(456);c.globalCompositeOperation='destination-out';
  for(let i=0;i<1300;i++){
    const x=r()*116,y=r()*186;c.globalAlpha=r();
    c.fillRect(x,y,r()*(x<20||x>96?9:3),r()*(y<20||y>166?11:3));
  }
  return a;
}
function artwork(name,img) {
  const {width:w,height:h}=img,a=buffer(w,h),c=a.getContext('2d');
  c.drawImage(img,0,0);let pixels;
  try {pixels=c.getImageData(0,0,w,h)}catch(e){throw new Error('请通过本地服务或单文件版播放。')}
  const d=pixels.data;
  const scenery=name==='world'||name==='valley',head=name==='head',text=name==='title';
  // A paper key preserves thin brush filaments and gives the ink a cool undertone.
  for(let i=0;i<d.length;i+=4){
    let R=d[i],G=d[i+1],B=d[i+2],grey=G,shadow=1-grey/255;
    if(!scenery){
      const k=255-Math.min(R,G,B);
      let alpha=clamp((k-6)/(text?160:head?53:44));
      if(R-G>30)alpha=1;
      d[i+3]=255*alpha;
      if(text){R=G=B=13+grey*.57;}
      else if(alpha<1) {R*=.86;G*=.86;B*=.86;}
    }
    const sat=scenery?.4:.55, red=R-G>31;
    d[i]=red?R:mix(G,R,sat)-shadow*10;
    d[i+1]=red?G:G+shadow*6+2;
    d[i+2]=red?B:mix(G,B,sat)+shadow*11+1;
  }
  if(head){
    const r=rand(9482);inks.face=[];
    while(inks.face.length<4200) {
      const x=Math.floor(r()*w),y=Math.floor(r()*h),i=(x+y*w)*4;
      if(d[i+3]>100&&r()*260>d[i+1])inks.face.push([x,y]);
    }
  }
  c.putImageData(pixels,0,0);return a;
}
async function prepare() {
  await Promise.all(['world','valley','gate','tower','cliff','head','title','claw'].map(async name=>{
    const image=new Image();
    image.src=window.embedded?.[name]||'assets/'+name+'.webp';
    await image.decode();art[name]=artwork(name,image);
  }));
  makeInk();
}
function mist(c,id,x,y,w,h,a=1){
  put(c,inks.clouds[id%3],x-w/2,y-h/2,w,h,a);
}
function sun(c,x,y,d,a=1) {
  glow(c,x,y,d*1.05,d*.96,'#ffad69',.12*a);
  put(c,inks.sun,x-d/2,y-d/2,d,d,a);
}
function title(c,x,y,w,opacity,seal=1){
  c.save();c.translate(x,y);c.globalAlpha*=opacity;
  put(c,art.title,-w*.50,-w*.25,w,w*.5);
  c.translate(w*.466,w*.084);c.rotate(-.042);
  put(c,inks.seal,-w*.03,-w*.048,w*.058,w*.093,seal);
  c.restore();
}
// A flock with independent wing beats and bank angles.
function flock(c,t,x,y,s,a=1,n=11){
  if(a<=0)return;
  const r=rand(759);
  c.save();c.fillStyle='#141c20';c.globalAlpha*=a;
  for(let j=0;j<n;j++){
    let k=t*(4.2+r()*1.1)+r()*7,v=j%2?1:-1;
    c.save();c.translate(x+(j*29+47*r()+6*sin(k*.3))*s,y+((j*8+36*r())*v+5*sin(k*.4))*s);
    const size=s*(.25+r()*.45);
    c.scale(size,size);c.rotate(-.28+.28*sin(k*.25)+v*.23);
    c.beginPath();c.moveTo(-11,2);c.lineTo(-5,-1);
    c.quadraticCurveTo(-17,-10-16*cos(k),-27,2-25*cos(k-.7));
    c.quadraticCurveTo(-9,-5-10*cos(k),0,-1);
    c.quadraticCurveTo(9,-9-10*cos(k),28,-26*cos(k-.5));
    c.quadraticCurveTo(15,-2-11*cos(k),5,2);
    c.lineTo(10,5);c.lineTo(-2,3);c.fill();c.restore();
  }
  c.restore();
}
function petals(c,t,a=1,wind=1) {
  if(a<=0)return;
  let r=rand(7234);
  for(let i=0;i<67;i++){
    const z=pow(r(),2),k=r()*TAU+t*(1.1+z*.7),d=1.4+z*z*10;
    const x=((r()*2300+2300-(t*wind*(36+z*95)+12*cos(k))%2300)%2300)-100;
    const y=((r()*1350+t*(39+z*24)+sin(k*.75)*41)%1350)-125;
    c.save();c.translate(x,y);c.rotate(k*.85);
    c.scale(d,d*(.12+.64*abs(sin(k*1.44))));c.globalAlpha*=a*(.38+.57*r());
    c.fillStyle=['#bb2815','#d5482c','#8f170f','#b93720'][i%4];
    c.beginPath();c.moveTo(-1,0);c.bezierCurveTo(.05,-1.15,.95,-.65,1,.02);c.quadraticCurveTo(.75,.92,-1,0);c.fill();c.restore();
  }
}
