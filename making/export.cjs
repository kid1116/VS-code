// Deterministic offline export. 1,080 exact frame times, independent of display rate.
const {chromium}=require('playwright');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const path=require('node:path');
const fs=require('node:fs');
process.chdir(path.join(__dirname,'..'));
const fps=30, duration=36;
async function renderFilm(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--disable-gpu','--disable-dev-shm-usage']});
  try{
    const page=await browser.newPage({viewport:{width:1920,height:1080}});
    page.on('pageerror',e=>console.error(e));page.on('console',m=>console.error(m.text()));
    await page.evaluate(()=>window.exportMode=true);
    await page.setContent(fs.readFileSync("墨龙吟.html","utf8"));
    await page.waitForFunction(()=>window.filmReady,{}, {timeout:15000});
    const enc=spawn('ffmpeg',['-hide_banner','-loglevel','warning','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-i','film/assets/score.mp3',
      '-map','0:v:0','-map','1:a:0','-c:v','libx264','-threads','3','-preset','veryfast','-crf','15','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-g','60','-c:a','aac','-b:a','224k','-movflags','+faststart','-metadata','title=墨龙吟','-y','墨龙吟.mp4'],{stdio:['pipe','ignore','inherit']});
    const done=once(enc,'close');
    const started=Date.now();
    for(let frame=0;frame<duration*fps;frame++){
      const url=await page.evaluate(t=>{window.renderFilm(t);return document.querySelector('canvas').toDataURL('image/jpeg',.975)},frame/fps);
      const bytes=Buffer.from(url.split(',')[1],'base64');
      if(!enc.stdin.write(bytes))await once(enc.stdin,'drain');
      if(frame%fps===0)console.log('scene time',frame/fps,'s','elapsed',((Date.now()-started)/1000).toFixed(1),'s');
    }
    enc.stdin.end();
    if((await done)[0]!==0)throw new Error('Encoding failed');
    console.log('MP4 done',fs.statSync('墨龙吟.mp4').size);
  } finally {await browser.close()}
}
renderFilm().catch(e=>{console.error(e);process.exitCode=1});
