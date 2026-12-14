const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--disable-gpu','--disable-dev-shm-usage']});
  try{
    const errors=[];
    async function load(mobile) {
      const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},hasTouch:mobile});
      page.on('pageerror',e=>{console.error(e);errors.push(e)});
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
      if(mobile)await page.setContent(fs.readFileSync('墨龙吟.html','utf8'));
      else {
        const response=await page.goto('http://127.0.0.1:3000/');
        assert.equal(response.status(),200);assert.match(await page.title(),/墨龙吟/);
      }
      await page.waitForFunction(()=>window.filmReady&&document.querySelector('audio').readyState>=2,{}, {timeout:15000});
      assert.ok(await page.evaluate(()=>Math.abs(document.querySelector('audio').duration-36)<.1));
      await page.waitForTimeout(420);
      page.setDefaultTimeout(5500);
      return page;
    }
    const page=await load(false);
    const cur=()=>page.evaluate(()=>+document.getElementById('time').value);
    await page.screenshot({path:'/tmp/final-hero.png'});
    await page.click('#play');
    await page.waitForFunction(()=>document.getElementById('score').currentTime>.25);
    await page.keyboard.press('Space');
    assert.ok(await page.evaluate(()=>document.getElementById('score').paused));
    await page.click('#speaker');
    assert.ok(await page.evaluate(()=>document.getElementById('score').muted));
    await page.keyboard.press('m');
    assert.ok(await page.evaluate(()=>!document.getElementById('score').muted));
    console.log('HTTP 200, play, pause and audio passed');
    await page.click('#chapter');
    await page.screenshot({path:'/tmp/menu.png'});
    await page.locator('#chapterMenu button').nth(1).click();
    console.log("chapter change",await page.evaluate(()=>{const a=document.querySelector("audio");return [a.currentTime,a.paused,a.seekable.length?a.seekable.end(0):0]}));
    await page.waitForFunction(()=>document.getElementById('score').currentTime>12.1);
    assert.match(await page.locator('#chapterName').textContent(),/聚墨成龙/);
    const bounds=await page.locator('#time').boundingBox();
    await page.mouse.move(bounds.x+bounds.width*.42,bounds.y+10);
    await page.mouse.down();
    await page.mouse.move(bounds.x+bounds.width*.71,bounds.y+10,{steps:3});
    await page.mouse.up();
    assert.ok(Math.abs(await cur()-25.56)<1,'drag timeline to 71%');
    await page.keyboard.press('Space');
    console.log('Chapter and seek passed',await cur());
    await page.click('#full');
    await page.waitForSelector('.maximized');
    await page.keyboard.press('f');
    await page.waitForSelector('.maximized',{state:'detached'});
    await page.keyboard.press('ArrowRight');
    assert.ok(await cur()>=28.4);
    await page.keyboard.press('End');assert.equal(await cur(),36);
    await page.click('#restart');await page.waitForFunction(()=>+document.getElementById('time').value>.12);
    assert.ok(await cur()<2);
    await page.waitForSelector('.hidden-ui');console.log('Fullscreen, keyboard, replay and auto-hide passed');
    await page.close();
    const phone=await load(true);
    await phone.tap('#frame');await phone.waitForFunction(()=>document.getElementById('score').currentTime>.25);
    await phone.tap('#chapter');await phone.locator('#chapterMenu button').nth(4).tap();
    await phone.tap('#full');
    await phone.waitForSelector('.maximized');
    await phone.screenshot({path:'/tmp/mobile-full.png'});
    const stage=await phone.locator('#stage').boundingBox();
    assert.ok(stage.width<=391&&stage.height>690&&stage.height<=844,'Rotated frame should fit the portrait screen');
    console.log('Portrait bounds',stage);
    await phone.waitForFunction(()=>+document.getElementById('time').value===36);
    assert.equal(await phone.locator('#now').textContent(),'00:36');
    console.log('Self-contained HTML, mobile touch, fullscreen and playback through end passed');
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})();
