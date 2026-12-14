// Render at fixed frame times. Video quality is independent of playback speed.
const {chromium}=require('playwright');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const path=require('node:path'),fs=require('node:fs');
process.chdir(path.join(__dirname,'..'));
const fps=24,duration=60;
const file='solar-odyssey-1080p.mp4';
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-accelerated-2d-canvas','--disable-dev-shm-usage']});
  try{
    const page=await browser.newPage({viewport:{width:1920,height:1080}});
    page.on('pageerror',e=>console.error(e));
    const assets={};
    for(const file of fs.readdirSync('site/assets')){
      if(!/\.(jpg|png)$/.test(file))continue;
      assets[file.split('.')[0]]='data:image/'+(file.endsWith('.png')?'png':'jpeg')+';base64,'+fs.readFileSync('site/assets/'+file,'base64');
    }
    await page.evaluate(a=>{window.inlineAssets=a},assets);
    for(const file of ['planets.js','belt.js','voyage.js'])await page.addScriptTag({path:'site/'+file});
    await page.evaluate(async()=>{
      await Voyage.init();
      if(!Worlds.accelerated)throw Error('WebGL 2 required to render the master');
      window.cv=document.createElement('canvas');cv.width=1920;cv.height=1080;
      window.c=cv.getContext('2d',{alpha:false});
    });
    const enc=spawn('ffmpeg',['-hide_banner','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-i','site/assets/score.mp3',
      '-map','0:v:0','-map','1:a:0','-c:v','libx264','-threads','2','-preset','veryfast','-crf','16','-maxrate','9M','-bufsize','15M',
      '-vf','scale=in_range=full:out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-g','48','-c:a','aac','-b:a','224k','-movflags','+faststart','-metadata','title=穿越太阳系 · Solar Odyssey',
      '-metadata','comment=Adapted planetary textures © Solar System Scope https://www.solarsystemscope.com/textures/ CC BY 4.0 https://creativecommons.org/licenses/by/4.0/','-y',file],{stdio:['pipe','ignore','inherit']});
    const done=once(enc,'close');
    const start=Date.now();
    for(let i=0;i<duration*fps;i++){
      const url=await page.evaluate(t=>{Voyage.render(c,t);return cv.toDataURL('image/jpeg',.962)},i/fps);
      const bytes=Buffer.from(url.split(',')[1],'base64');
      if(!enc.stdin.write(bytes))await once(enc.stdin,'drain');
      if(i%fps===0)console.log('Film',i/fps,'s; elapsed',((Date.now()-start)/1000).toFixed(1),'s');
    }
    enc.stdin.end();
    if((await done)[0]!==0)throw Error('Encoding failed');
    console.log('MP4 completed',fs.statSync(file).size);
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
