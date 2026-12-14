(() => {
  'use strict';
  const el=id=>document.getElementById(id);
  const root=el('cinema'),stage=el('stage'),audio=el('music'),movie=el('movie'),slider=el('position');
  const ctx=movie.getContext('2d',{alpha:false});
  const cuts=Voyage.route;
  const clock=t=>t>=60?'01:00':'00:'+String(Math.floor(t)).padStart(2,'0');
  const limit=t=>Math.max(0,Math.min(60,t));
  const maxWidth=Math.min(1920,Math.max(1280,16*Math.ceil(devicePixelRatio*innerWidth/16)));
  let ready=false,intro=true,running=false,drag=false,resume=false,simulate=false,virtualFull=false;
  let t=0, startTime=0, origin=0, idleTime=0,slow=false,hideTimer,previous=0,average=18,frames=0;
  function resize(w){
    if(w===movie.width)return;
    movie.width=w;movie.height=w*9/16;
  }
  function display(){
    Voyage.render(ctx,t,intro?idleTime:0,intro);
    if(!intro){
      el('time').textContent=clock(t);
      slider.value=t;
      slider.setAttribute('aria-valuetext',clock(t));
      el('track').style.setProperty('--pct',100*t/60+'%');
      [...el('marks').children].forEach((dot,i)=>dot.classList.toggle('lit',t>=cuts[i][0]));
    }
  }
  function show(){
    root.classList.remove('still-ui');clearTimeout(hideTimer);
    if(running&&!drag&&!intro)hideTimer=setTimeout(()=>root.classList.add('still-ui'),2100);
  }
  function state(play){
    running=play;previous=0;
    root.classList.toggle('playing',play);
    root.classList.toggle('intro',intro);
    const label=play?'暂停':t>=60?'重播':'播放';
    el('toggle').setAttribute('aria-label',label);el('toggle').title=label+' (空格)';show();
  }
  function seek(sec,render=true){
    if(!ready)return;
    t=limit(sec);
    startTime=performance.now()-t*1000;
    if(!simulate)audio.currentTime=t;
    if(t===60){audio.pause();state(false)}
    if(render)display();show();
  }
  function start(at){
    if(!ready)return;
    if(intro){
      intro=false;
      if(slow||average>75)resize(768);
    }
    if(typeof at==='number'||t>=60)seek(typeof at==='number'?at:0,false);
    startTime=performance.now()-1000*t;
    state(true);
    if(!simulate)audio.play().catch(error=>{
      if(error.name==='AbortError'||!running)return;
      simulate=true;startTime=performance.now()-1000*t;
      el('sound').disabled=true;root.classList.add('muted');
      el('sound').title='音轨载入失败';
    });
  }
  function pause(){
    audio.pause();state(false);
    if(!drag&&movie.width<maxWidth){resize(maxWidth);display()}
  }
  function toggle(){running?pause():start()}
  function home(){
    if(!ready)return;
    audio.pause();intro=true;t=0;state(false);resize(maxWidth);origin=performance.now();idleTime=0;display();
  }
  function mute(){
    audio.muted=!audio.muted;root.classList.toggle('muted',audio.muted);
    const label=audio.muted?'开启声音':'静音';
    el('sound').setAttribute('aria-label',label);el('sound').title=label+' (M)';show();
  }
  function fullIcon(){
    const full=!!document.fullscreenElement||!!document.webkitFullscreenElement||virtualFull;
    root.classList.toggle('full',full);
    const label=full?'退出全屏':'全屏';
    el('full').title=label+' (F)';el('full').setAttribute('aria-label',label);show();
  }
  async function fullscreen(){
    try{
      if(document.fullscreenElement||document.webkitFullscreenElement)
        await(document.exitFullscreen||document.webkitExitFullscreen).call(document);
      else await(root.requestFullscreen||root.webkitRequestFullscreen).call(root);
    }catch(e){
      virtualFull=!virtualFull;fullIcon();
    }
  }
  function next(){
    const chapter=cuts.find(row=>row[0]>t+.15);
    if(chapter)start(chapter[0]);else if(t<56.9)start(57);else home();
  }
  function showUI(){
    const icons=Voyage.thumbnails();
    for(const [i,[sec,name]] of cuts.entries()){
      const entry=document.createElement('button');
      entry.className='stop';entry.title='从'+name+'开始播放';
      entry.setAttribute('aria-label',entry.title);
      entry.appendChild(icons[i]);entry.appendChild(document.createTextNode(name));
      entry.onclick=()=>start(sec);
      el('stations').appendChild(entry);
      const mark=document.createElement('i');mark.style.left=sec/60*100+'%';el('marks').appendChild(mark);
    }
  }
  el('begin').onclick=()=>start(0);
  el('toggle').onclick=toggle;el('next').onclick=next;el('repeat').onclick=()=>start(0);
  el('home').onclick=home;el('sound').onclick=mute;el('full').onclick=fullscreen;
  movie.onclick=e=>{
    if(!intro&&e.pointerType==='touch'&&root.classList.contains('still-ui'))show();
    else toggle();
  };
  slider.onpointerdown=e=>{
    resume=running;drag=true;slider.setPointerCapture(e.pointerId);pause();
  };
  slider.oninput=()=>seek(Number(slider.value));
  function release(){
    if(!drag)return;drag=false;
    if(resume&&t<60)start();else pause();
  }
  slider.onpointerup=release;slider.onpointercancel=release;slider.onlostpointercapture=release;
  slider.onpointermove=e=>{
    const b=slider.getBoundingClientRect(),time=limit(60*(e.clientX-b.x)/b.width);
    const chapter=time<5?'序章':time>=57?'尾声':time>=34&&time<35.5?'小行星带':cuts[Voyage.phase(time)][1];
    const tip=el('tip');
    tip.value=chapter+'　'+clock(time);
    tip.style.left=Math.max(38,Math.min(b.width-38,time*b.width/60))+'px';
  };
  document.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')show()});
  document.addEventListener('focusin',show);
  document.addEventListener('fullscreenchange',fullIcon);
  document.addEventListener('webkitfullscreenchange',fullIcon);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)pause()});
  document.addEventListener('keydown',e=>{
    if(!ready||e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.code==='Enter'&&e.target.tagName==='BUTTON')return;
    switch(e.code){
      case 'Space':case 'KeyK':case 'Enter':toggle();break;
      case 'KeyR':start(0);break;
      case 'Home':home();break;
      case 'ArrowRight':if(intro)start(5);else seek(t+3);break;
      case 'ArrowLeft':if(!intro)seek(t-3);break;
      case 'KeyM':mute();break;
      case 'KeyF':fullscreen();break;
      case 'Escape':if(virtualFull)fullscreen();else if(!intro)home();break;
      default:return;
    }e.preventDefault();
  });
  function tick(now){
    if(running&&!drag){
      t=simulate?limit((now-startTime)/1000):limit(audio.currentTime);
      if((!simulate&&audio.ended)||t>=59.995){
        audio.pause();state(false);t=60;resize(maxWidth);
      }else if(previous){
        average=average*.75+(now-previous)*.25;
        if(++frames%10===0){
          if(average>46&&movie.width>640)resize(Math.max(640,Math.round(movie.width*.71/16)*16));
          if(average<23&&movie.width<maxWidth)resize(Math.min(maxWidth,movie.width+160));
        }
      }
      previous=now;display();
    }else if(intro&&!slow&&average<85&&(now-origin)/1000>idleTime+.08&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      idleTime=(now-origin)/1000;const before=performance.now();display();
      average=.65*average+.35*(performance.now()-before);
    }
    requestAnimationFrame(tick);
  }
  async function soundtrack(){
    if(window.inlineAssets)audio.src=window.inlineAssets.score;
    else{
      const source='assets/score.mp3';
      try{const response=await fetch(source);audio.src=URL.createObjectURL(await response.blob())}
      catch{audio.src=source}
    }
  }
  Promise.all([Voyage.init(),soundtrack()]).then(()=>{
    showUI();resize(maxWidth);
    const before=performance.now();display();ctx.getImageData(0,0,1,1);average=performance.now()-before;slow=average>100||!Worlds.accelerated;
    ready=true;origin=performance.now();root.classList.remove('loading');
    window.filmReady=true;requestAnimationFrame(tick);
  }).catch(e=>{
    console.error(e);el('loading').textContent='星图未能载入，请使用单文件版或刷新页面。';
  });
})();
