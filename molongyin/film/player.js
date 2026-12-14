(() => {
  const byId=id=>document.getElementById(id);
  const page=byId('cinema'), controls=byId('controls'),frame=byId('frame'),audio=byId('score'),time=byId('time'),play=byId('play'),chapter=byId('chapter'),menu=byId('chapterMenu');
  const chapters=[[0,'壹　云海古城'],[12,'贰　聚墨成龙'],[22.5,'叁　万剑齐发'],[28.5,'肆　画碎山河'],[32.5,'终　余韵']];
  const clock=t=>'00:'+String(Math.floor(t)).padStart(2,'0');
  const scene=t=>chapters.filter(a=>t>=a[0]).length-1;
  let t=0,playing=false,finished=false,ready=false,dragging=false,resume=false,hideTimer,chapterIndex=-1;
  let idle=0,lastPaint=0,attract=true,manualClock=false,startTime=0,mobileFull=false;
  page.classList.add('loading');
  const nativeWidth=Math.min(1920,Math.max(1280,Math.ceil(innerWidth*devicePixelRatio/16)*16));
  let lastTick=0,delay=24,frames=0;
  function resize(width){
    if(width===frame.width)return;
    frame.width=width;frame.height=width*9/16;
  }
  resize(nativeWidth);
  // Under software rendering, spend pixels on the stills and time on the motion.
  // Audio remains the clock even when a display cannot keep up.
  function adapt(now){
    if(!lastTick||now-lastTick>350){lastTick=now;return}
    delay=.88*delay+.12*(now-lastTick);lastTick=now;
    if(++frames<15||t>=28.35)return;
    frames=0;
    if(delay>42&&frame.width>960)resize(Math.max(960,Math.round(frame.width*.78/16)*16));
    else if(delay<22&&frame.width<nativeWidth)resize(Math.min(nativeWidth,frame.width+160));
  }
  function ui(){
    time.value=t;byId('seek').style.setProperty('--played',t/36*100+'%');
    byId('now').textContent=clock(t);time.setAttribute('aria-valuetext',clock(t));
    const index=scene(t);
    if(index!==chapterIndex){
      chapterIndex=index;
      byId('chapterName').textContent=chapters[index][1];
      [...menu.children].forEach((el,i)=>el.classList.toggle('active',index===i));
      [...byId('markers').children].forEach((el,i)=>el.classList.toggle('past',i<index));
    }
  }
  function reveal(){
    page.classList.remove('hidden-ui');clearTimeout(hideTimer);
    if(playing&&!dragging&&menu.hidden)hideTimer=setTimeout(()=>page.classList.add('hidden-ui'),1950);
  }
  function dropdown(show){
    menu.hidden=!show;chapter.setAttribute('aria-expanded',String(show));reveal();
  }
  function setPlaying(v){
    playing=v;page.classList.toggle('playing',playing);
    lastTick=0;
    const label=v?'暂停':finished?'重新播放':'播放';
    play.setAttribute('aria-label',label);play.title=label+' (空格)';reveal();
  }
  function paint(){
    renderFilm(t,idle);
    ui();
  }
  function tick(now){
    if(playing&&!dragging){
      t=clamp(manualClock?(now-startTime)/1000:audio.currentTime,0,36);
      if(t>=35.997||(!manualClock&&audio.ended)) {
        t=36;audio.pause();finished=true;setPlaying(false);
      }else adapt(now);
      paint();
    }else if(attract&&now-lastPaint>=50&&!document.hidden){
      idle+=(now-lastPaint)*.001;lastPaint=now;paint();
    }
    requestAnimationFrame(tick);
  }
  function seek(value){
    if(!ready)return;
    attract=false;idle=0;t=clamp(value,0,36);audio.currentTime=t;startTime=performance.now()-t*1000;
    finished=t===36;
    if(finished&&!dragging){audio.pause();setPlaying(false)}
    paint();reveal();
  }
  function start(){
    if(!ready)return;
    if(finished)seek(0);
    attract=false;dropdown(false);
    startTime=performance.now()-1000*t;
    setPlaying(true);
    if(!manualClock)audio.play().catch(err=>{
      if(err.name==='AbortError'||!playing)return;
      manualClock=true;startTime=performance.now()-1000*t;
      page.classList.add('muted');
    });
  }
  function pause(){
    audio.pause();setPlaying(false);
    if(!dragging&&frame.width<nativeWidth){resize(nativeWidth);paint()}
  }
  function toggle(){playing?pause():start()}
  function restart(){seek(0);start()}
  function mute(){
    audio.muted=!audio.muted;page.classList.toggle('muted',audio.muted);
    byId('speaker').setAttribute('aria-label',audio.muted?'开启声音':'静音');
    byId('speaker').title=audio.muted?'开启声音 (M)':'静音 (M)';
  }
  function fullIcon(){
    const full=!!document.fullscreenElement||!!document.webkitFullscreenElement||mobileFull;
    page.classList.toggle('maximized',full);
    page.classList.toggle('wide',full);
    byId('full').setAttribute('aria-label',full?'退出全屏':'全屏');
    byId('full').title=full?'退出全屏 (F)':'全屏 (F)';
  }
  async function fullscreen(){
    try{
      if(document.fullscreenElement||document.webkitFullscreenElement)await(document.exitFullscreen||document.webkitExitFullscreen).call(document);
      else await(page.requestFullscreen||page.webkitRequestFullscreen).call(page);
    }catch{
      mobileFull=!mobileFull;fullIcon();
    }
    reveal();
  }
  chapters.forEach(([startAt,name],i)=>{
    if(i){
      const dot=document.createElement('i');dot.style.left=startAt/36*100+'%';byId('markers').appendChild(dot);
    }
    const option=document.createElement('button');
    option.innerHTML='<span>'+name+'</span><small>'+clock(startAt)+'</small>';
    option.onclick=()=>{seek(startAt);dropdown(false);start()};
    menu.appendChild(option);
  });
  chapter.onclick=()=>dropdown(menu.hidden);
  play.onclick=toggle;byId('speaker').onclick=mute;byId('restart').onclick=restart;byId('full').onclick=fullscreen;
  frame.onclick=e=>{
    if(!menu.hidden){dropdown(false);return}
    if(e.pointerType==='touch'&&page.classList.contains('hidden-ui')){reveal();return}
    toggle();
  };
  time.onpointerdown=e=>{
    resume=playing;dragging=true;attract=false;time.setPointerCapture(e.pointerId);
    if(playing)pause();
  };
  time.oninput=()=>seek(Number(time.value));
  function release(){
    if(!dragging)return;
    dragging=false;if(resume&&!finished)start();else setPlaying(false);
  }
  time.onpointerup=release;time.onpointercancel=release;time.onlostpointercapture=release;
  time.onpointermove=e=>{
    const box=time.getBoundingClientRect(),q=clamp((e.clientX-box.left)/box.width);
    const tip=byId('tip');
    tip.value=chapters[scene(q*36)][1]+'　'+clock(q*36);
    tip.style.left=clamp(q*box.width,80,box.width-80)+'px';
  };
  document.addEventListener('pointermove',reveal);
  controls.addEventListener('focusin',reveal);
  controls.addEventListener('pointerdown',e=>{if(!e.target.closest('.chapters'))dropdown(false)});
  document.addEventListener('fullscreenchange',fullIcon);
  document.addEventListener('webkitfullscreenchange',fullIcon);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause()});
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==='Enter'&&e.target.tagName==='BUTTON')return;
    switch(e.code){
      case 'Space':case 'KeyK':case 'Enter':toggle();break;
      case 'ArrowLeft':seek(t-3);break;
      case 'ArrowRight':seek(t+3);break;
      case 'KeyF':fullscreen();break;
      case 'KeyM':mute();break;
      case 'Home':seek(0);break;
      case 'End':seek(36);break;
      case 'KeyR':restart();break;
      case 'Escape':dropdown(false);if(mobileFull)fullscreen();break;
      default:return;
    }
    e.preventDefault();reveal();
  });
  async function loadScore(){
    // A blob gives precise seeks even on static hosts without HTTP byte ranges.
    const url=audio.dataset.src;
    if(url.startsWith('data:'))audio.src=url;
    else {
      try {
        const res=await fetch(url);
        if(!res.ok)throw new Error('Audio '+res.status);
        audio.src=URL.createObjectURL(await res.blob());
      }catch{audio.src=url}
    }
    audio.removeAttribute('data-src');
  }
  Promise.all([prepare(),loadScore()]).then(()=>{
    ready=true;paint();page.classList.remove('loading');byId('wait').style.opacity='0';
    lastPaint=performance.now();window.filmReady=true;
    if(!window.exportMode)requestAnimationFrame(tick);
  }).catch(error=>{console.error(error);byId('wait').textContent='画卷载入失败，请刷新后重试。';byId('wait').style.color='#181a1a'});
})();
