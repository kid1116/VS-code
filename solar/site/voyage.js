// Time in seconds, focal plane in 1920 × 1080 design pixels.
const Voyage=(()=>{
  const route=[
    [5,'太阳','SUN','太阳系约 99.86% 的质量集中在这里。'],
    [9.5,'水星','MERCURY','绕太阳一周只需 88 个地球日。'],
    [14,'金星','VENUS','浓厚的大气使地表温度高达约 465 °C。'],
    [19,'地球','EARTH','海洋覆盖了约 71% 的地球表面。'],
    [24.5,'月球','MOON','地球唯一的天然卫星，距地球约 38 万千米。'],
    [29,'火星','MARS','尘埃中的氧化铁染红了这颗岩石行星。'],
    [35.5,'木星','JUPITER','大红斑是一场持续了数百年的巨型风暴。'],
    [41,'土星','SATURN','无数大小不一的冰块汇成明亮的光环。'],
    [47,'天王星','URANUS','自转轴倾斜约 98°，几乎躺着绕太阳公转。'],
    [52,'海王星','NEPTUNE','阳光抵达这里需要约 4 小时 10 分钟。']
  ];
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
  const mix=(a,b,t)=>a+(b-a)*t,frac=x=>x-Math.floor(x);
  function s(a,b,x){const q=clamp((x-a)/(b-a));return q*q*(3-2*q)}
  const {sin,cos,pow,PI,exp}=Math, TAU=2*PI;
  let images={},spark=[],stars=[],grain,glints,flareSprite;
  let rng=378221;
  function rand(){rng=(1664525*rng+1013904223)>>>0;return rng/4294967296}
  function canvas(w,h){
    let cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv;
  }
  function glow(c,x,y,w,h,rgb,a=1){
    if(a<.002||w<.1||h<.1)return;
    c.save();c.globalAlpha*=clamp(a);c.translate(x,y);c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    for(let [d,v] of [[0,1],[.18,.68],[.54,.19],[1,0]])g.addColorStop(d,'rgba('+rgb+','+v+')');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function glint(c,x,y,r,a,shade='184,213,255'){
    c.save();c.globalCompositeOperation='lighter';
    glow(c,x,y,r,r,shade,a*.28);
    glow(c,x,y,r*.78,r*.027,shade,a*.81);
    glow(c,x,y,r*.035,r*.52,shade,a*.6);
    glow(c,x,y,r*.13,r*.13,'255,250,236',a);
    c.restore();
  }
  function flare(c,x,y,r,a){
    if(a<.01)return;
    c.save();c.globalAlpha*=a;c.globalCompositeOperation='lighter';
    glow(c,x,y,r*4.5,r*1.8,'243,89,26',.19);
    glow(c,x,y,r*1.7,r,'247,122,52',.37);
    glow(c,x,y,r*.7,r*.42,'255,157,59',.54);
    glow(c,x,y,r*.27,r*.25,'255,191,89',.94);
    glow(c,x,y,r*.17,r*.16,'255,248,216',1);
    glow(c,x,y,r*4.9,r*.011,'255,168,115',.88);
    glow(c,x,y,r*2.5,r*.031,'255,185,109',.44);
    const vx=960-x,vy=540-y;
    for(let [d,k] of [[.61,.13],[.64,.045],[1.23,.16],[1.64,.22],[2.09,.27]])glow(c,x+vx*d,y+vy*d,r*k,r*k,'172,162,239',.094);
    c.restore();
  }
  async function init(){
    let keys=[...Worlds.names,'clouds','night','ring','sky'];
    await Promise.all(keys.map(async k=>{
      const img=new Image();
      img.src=window.inlineAssets?.[k]||'assets/'+k+(k==='ring'?'.png':'.jpg');
      await img.decode();images[k]=img;
    }));
    Worlds.start(images);
    for(let i=0;i<1630;i++)stars.push([rand(),rand(),rand(),rand(),rand()]);
    for(let i=0;i<20;i++)spark.push([rand(),rand(),rand(),rand()]);
    grain=canvas(340,340);let g=grain.getContext('2d'),im=g.createImageData(340,340);
    for(let i=0;i<im.data.length;i+=4){
      im.data[i]=im.data[i+1]=im.data[i+2]=rand()>.5?244:0;
      im.data[i+3]=rand()*5.5;
    }g.putImageData(im,0,0);glints=g.createPattern(grain,'repeat');
  }
  function phase(t){
    const i=route.filter(d=>d[0]<=t).length-1;
    return i<0?-1:i;
  }
  function backdrop(c,t,velocity=0,cover=false){
    c.fillStyle='#030714';c.fillRect(0,0,1920,1080);
    c.save();
    const drift=cover?sin(t*.083):sin((t-4)*.138);
    c.translate(960,540);c.rotate(cover?.015*drift:.092*drift-.054);
    const z=cover?1.092:1.34+.093*cos(t*.345);
    c.scale(z,z);c.globalAlpha=cover?.88:.56+.09*sin(t*.72);
    c.drawImage(images.sky,-960+(cover?19:110)*drift,-540+(cover?19:41)*cos(t*.25),1920,1080);
    c.restore();
    glow(c,190,480,1100,839,'8,29,59',cover?.48:.32);
    glow(c,1771,743,893,968,'46,58,120',cover?.2:.115);
    // Parallax stars move along the camera axis and stretch only during a pass.
    const speed=cover?.072*t:.135*t;
    const x0=960+85*sin(t*.33),y0=540+80*cos(t*.31);
    c.save();
    c.fillStyle='#dbeaff';c.strokeStyle='#a9cefb';
    for(let i=0;i<stars.length;i++){
      const [a,b,d,k,f]=stars[i],u=frac(f+speed*(.045+k*.24));
      const z=(1.2-u)*.98,X=(a-.5)*2480/z,Y=(b-.5)*1510/z,xx=x0+X,yy=y0+Y;
      if(xx<0||xx>1920||yy<0||yy>1080)continue;
      let size=.49+pow(d,8)*1.77;
      c.globalAlpha=(.18+.61*b)*(.77+.23*sin(d*35+t*1.54))*s(0,.18,u);
      if(velocity>.14&&i%3===1){
        c.lineWidth=size*.75;
        const p=velocity*(.012+k*.057);
        c.beginPath();c.moveTo(xx,yy);c.lineTo(xx-X*p,yy-Y*p);c.stroke();
      }else c.fillRect(xx,yy,size,size);
    }
    c.restore();
    for(const [a,b,k,f] of spark){
      const x=a*2070-62-23*drift,y=b*1140-82+31*drift;
      glint(c,x,y,10+k**3*42,.38+.35*sin(t*(.6+k)+f*9),f>.7?'255,202,153':'150,205,255');
    }
  }
  function arc(c,x,y,w,h,angle,start,finish,alpha){
    c.beginPath();c.ellipse(x,y,w,h,angle,start,finish);c.strokeStyle='rgba(184,213,251,'+alpha+')';c.lineWidth=1.15;c.stroke();
  }
  function coverScene(c,t){
    backdrop(c,t,0,true);
    const travel=sin(t*.31);
    arc(c,1260,446,1380,382,-.36,-3.1,2.87,.18);
    arc(c,1264,450,1252,335,-.36,-2.8,2.85,.11);
    arc(c,1250,420,836,318,-.41,-1.22,2.84,.26);
    glow(c,1300,430,840,710,'66,100,164',.19);
    const r=257+3*travel;
    const sat={id:7,x:1340+6*travel,y:419-7*travel,r,tilt:.355+.015*sin(t*.2),open:.345+.028*travel,spin:t*.006,light:[-.94,.18,.34],t};
    const small={id:5,x:871+12*sin(t*.36),y:212-6*sin(t*.31),r:62,tilt:.19,open:-.12,light:[-.77,.34,.17],spin:t*.008+.11,t};
    const moon={id:4,x:1776-11*sin(t*.26),y:644+11*cos(t*.28),r:43,tilt:-.16,light:[-.86,.45,-.01],spin:.05+t*.004,t};
    const earth={id:3,x:679,y:3631-12*travel,r:2891,tilt:.11,open:-.29,light:[-.055,.37,-.96],spin:.103+t*.0012,t};
    const x=521+27*sin(t*.33),y=earth.y-Math.sqrt(earth.r**2-(x-earth.x)**2);
    glow(c,x,y,1070,506,'239,115,56',.28);
    glow(c,x,y,454,246,'255,195,103',.45);
    glow(c,1210,813,919,252,'26,104,247',.55);
    Worlds.begin(c);Worlds.add(moon);Worlds.add(small);Worlds.add(sat);Worlds.add(earth);Worlds.end();
    flare(c,x,y,255+9*sin(t*1.05),1);
    const grad=c.createLinearGradient(0,770,0,1080);
    grad.addColorStop(0,'#02071800');grad.addColorStop(.78,'#0207149e');grad.addColorStop(1,'#02050dbf');
    c.fillStyle=grad;c.fillRect(0,750,1920,330);
  }
  function canvasText(c,txt,x,y,font,color,spacing=0){
    c.fillStyle=color;c.font=font;c.letterSpacing=spacing+'px';c.fillText(txt,x,y);c.letterSpacing='0px';
  }
  function title(c,t,compact=false){
    c.save();
    c.translate(compact?645:143,compact?379:368);
    if(compact)c.scale(.96,.96);
    const gold='#fad09b';
    c.fillStyle=gold;c.fillRect(0,2,69,2);
    canvasText(c,'SOLAR ODYSSEY',97,11,'500 24px Arial, sans-serif',gold,8);
    canvasText(c,'穿越太阳系',-7,151,'700 115px "Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif','#f9fbff',8);
    c.restore();
  }
  const shots=[
    // radius at broadside, projected side, altitude, axial angle, latitude, rotation
    [337, 1,-11,-.15,.002,.05],[239,-1,-24,.04,.12,.11],
    [295,1,16,-.29,-.06,.17],[348,-1,21,.32,.21,.013],
    [244,1,-64,.09,.03,.006],[312,-1,37,.39,-.03,-.048],
    [409,1,9,.099,-.064,-.121],[248,-1,-13,.34,.31,.09],
    [321,1,12,1.42,.30,.084],[345,-1,20,-.44,-.066,.021]
  ];
  function framePlanet(id,t){
    const [radius,side,dy,tilt,open,base]=shots[id];
    const start=route[id][0],end=id===9?57:id===5?34:route[id+1][0];
    const u=(t-start)/(end-start);
    if(u<(id===4?-.61:-.26)||u>1.114)return null;
    // Axial dolly velocity drops on approach, then rises steeply at periapsis.
    // Screen-space position is the pinhole projection of each camera-relative centre.
    const a=s(-.24,.39,u),pass=clamp((u-.60)/.51);
    const acceleration=pass**3;
    const near=(.012+.988*a)*(1+.29*(u-.46))*(1+acceleration*12);
    const f=1410,D=f/(radius*near);
    const sweep=side*(id===7?390:364)/radius;
    const bearing=sweep*(.8+.216*s(.05,.56,u)+(id===7?.55:id===6?.51:.37)*pass);
    const altitude=(dy-69*sin(u*4.1+id*.83)+[114,-91,142,-125,138,69,-162,98,110,-140][id]*pass)/radius;
    let x=960+f*bearing/D,y=540+f*altitude/D,r=f/D,alpha=s(-.25,-.06,u);
    if(id===4&&u<.2){
      // Track the moon just beyond Earth's limb before the lunar close-up.
      const approach=s(-.39,.2,u);
      x=mix(1016+79*sin(5*u+1.8),x,approach);
      y=mix(274-96*u,y,approach);
      r=mix(20+86*s(-.62,.06,u),r,approach);alpha=s(-.59,-.32,u);
    }
    const lx=-.86,ly=(id===7?.26:.49)+sin(id*2+t*.68)*.16,lz=.39+.28*cos(3.3*u+.7*id);
    return {id,r,x,y,t,tilt:tilt+.084*sin(3.4*u+.35*id),open:open+(id===7?.16:.083)*sin(u*3.8-.39),
      light:[lx,ly,lz],spin:base+(u-.49)*(id===2||id===8?-.135:.159),alpha,u};
  }
  function atmosphere(c,p){
    let {id,x,y,r,alpha}=p;
    const rgb=Worlds.tint[id].map(n=>Math.round(n*252)).join(',');
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=alpha;
    if(id===0){
      glow(c,x,y,r*2.73,r*2.73,'255,98,13',.43);
      glow(c,x,y,r*1.54,r*1.54,'255,114,20',.57);
      const start=r*.863, end=r*1.45;
      c.translate(x,y);
      for(let i=0;i<370;i++){
        const v=frac(sin(612*i)*91),amp=(.028+.183*v**6)*(.87+.15*sin(p.t*2+i));
        c.rotate(2.4);
        c.beginPath();c.moveTo(start,0);c.quadraticCurveTo(r*(1.03+amp),r*.052,r*(1.02+amp),.072*r);
        c.quadraticCurveTo(r*1.01,.04*r,start,.13*r);
        c.strokeStyle='rgba(255,109,17,'+(.06+v*.12)+')';c.lineWidth=clamp(.004*r,.7,4);c.stroke();
      }
    }else{
      glow(c,x-r*.22,y-r*.20,r*1.68,r*1.68,rgb,id===3?.31:.184);
    }
    c.restore();
  }
  function label(c,t,i,opacity){
    if(opacity<.01)return;
    const [start,name,en,info]=route[i], side=shots[i][1];
    c.save();
    c.translate(side>0?157:1180,573-34*opacity);c.globalAlpha*=opacity;
    glow(c,247,18,583,321,'0,5,16',.69);
    const num=i===0?'00':i===4?'03 A':String(i>4?i-1:i).padStart(2,'0');
    canvasText(c,num,0,-93,'500 24px Arial, sans-serif','#efbe86',3);
    const wide=i===4?79:51;
    c.fillStyle='#f5d3a1aa';c.fillRect(wide,-103,46,1.5);
    canvasText(c,en,wide+65,-93,'500 23px Arial, sans-serif','#ffdda7',5);
    canvasText(c,name,-6,23,'700 91px "Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif','#fafcff',8);
    canvasText(c,info,0,97,'400 28px "Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif','#e3edfa',.25);
    c.restore();
  }
  function flight(c,t){
    const i=Math.max(0,phase(t));
    const pulses=[5,9.5,14,19,24.5,29,34,35.5,41,47,52,57];
    let v=0;for(let x of pulses)v+=exp(-((t-x+.03)**2)*3);
    backdrop(c,t,v);
    glow(c,75,243,774,792,'245,133,77',.132*(1-.06*i));
    const bodies=[];
    for(let j=9;j>=0;j--){
      const p=framePlanet(j,t);
      if(!p)continue;
      if(p.r>21&&p.x-p.r*(j===7?2.4:1.4)<1920&&p.x+p.r*(j===7?2.4:1.4)>0){
        atmosphere(c,p);
        if(j!==0)arc(c,1100,1650,2370,1108,-.135,3,6,.136*s(.03,.2,p.u)*s(.95,.72,p.u));
      }
      bodies.push(p);
    }
    Worlds.begin(c);for(const b of bodies)Worlds.add(b);Worlds.end();
    if(t<9.45){
      const p=bodies.find(b=>b.id===0);
      if(p)flare(c,p.x-p.r*.958,p.y+p.r*.258,237,p.alpha*.85);
    }
    if(t>32&&t<38.5&&window.drawBelt)window.drawBelt(c,t);
    if(t>33.86&&t<35.75){
      const a=s(33.86,34.34,t)*s(35.75,35.24,t);
      c.save();c.globalAlpha=a;c.textAlign='center';
      canvasText(c,'小 行 星 带',960,839,'500 42px "Noto Sans CJK SC",sans-serif','#fff',7);c.restore();
    }
    for(const obj of bodies){
      const a=s(.064,.257,obj.u)*s(.82,.639,obj.u);
      if(a>0)label(c,t,obj.id,a);
    }
    if(t>=56.48)epilogue(c,t);
  }
  function epilogue(c,t){
    c.save();c.globalAlpha=s(56.54,57.46,t);
    const a=c.globalAlpha;
    c.fillStyle='#0103128a';c.fillRect(0,0,1920,1080);
    // Recap in orbital order. Distances and sizes are illustrative.
    const row=[0,1,2,3,4,5,6,7,8,9];
    c.strokeStyle='#d4e3ff40';c.lineWidth=1;c.beginPath();c.moveTo(67,526);c.lineTo(1853,526);c.stroke();
    Worlds.begin(c);
    row.forEach((idx,j)=>{
      let x=[206,401,520,679,771,874,1084,1368,1578,1720][j],r=[120,17,37,41,11,25,91,64,46,42][j];
      Worlds.add({id:idx,x,y:526,r,spin:shots[idx][5]+.005*(t-58),tilt:shots[idx][3],open:.35,t,light:[-.88,.4,.63],alpha:1});
    });
    Worlds.end();
    c.textAlign='center';
    canvasText(c,'穿越太阳系',960,259,'600 68px "Noto Sans CJK SC","PingFang SC",sans-serif','#fff',14);
    canvasText(c,'SOLAR ODYSSEY',960,324,'500 20px Arial, sans-serif','#f5d299',8);
    canvasText(c,'画面中的天体大小、间距与飞行时间均经过艺术化处理',960,788,'400 24px "Noto Sans CJK SC",sans-serif','#c3cfde',1);
    canvasText(c,'Textures © Solar System Scope  ·  CC BY 4.0  ·  solarsystemscope.com/textures',960,852,'400 20px Arial,sans-serif','#9aaabe',.6);
    c.restore();
  }
  function render(c,t,idle=0,poster=false){
    const sc=c.canvas.width/1920;c.setTransform(sc,0,0,sc,0,0);
    if(t<4.98){
      coverScene(c,t+idle);
      if(!poster){c.save();c.globalAlpha=s(4.15,3.16,t);title(c,t);c.restore()}
    }else flight(c,t);
    // Cut from sunrise to the sun's corona on a matching light flash.
    if(t>3.98&&t<5.59){
      const a=s(3.98,4.99,t)*s(5.59,4.99,t);
      const d=1+pow(a,4)*7;
      flare(c,mix(534,936,a),mix(739,540,a),d*238,a);
      c.fillStyle='rgba(255,247,222,'+pow(a,8)+')';c.fillRect(0,0,1920,1080);
    }
    c.fillStyle=glints;c.fillRect(0,0,1920,1080);
  }
  function thumbnails(){
    const plate=canvas(1600,900),c=plate.getContext('2d');c.scale(1600/1920,1600/1920);Worlds.begin(c);
    const dims=[49,24,33,37,22,28,51,34,35,34];
    dims.forEach((radius,i)=>Worlds.add({id:i,x:80+160*i,y:80,r:radius,t:0,tilt:shots[i][3],open:.41,light:[-.65,.48,1],spin:shots[i][5]}));
    Worlds.end();
    return dims.map((_,i)=>{
      const mini=canvas(132,132);
      mini.getContext('2d').drawImage(plate,160*i*1600/1920,0,132,132,0,0,132,132);
      return mini;
    });
  }
  return {init,render,route,phase,thumbnails};
})();
