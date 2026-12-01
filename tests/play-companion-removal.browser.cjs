'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{chromium}=require('playwright');
const base=process.env.PLAY_TEST_ORIGIN||'http://127.0.0.1:8871/';
const proxy=base.startsWith('https:')&&process.env.HTTPS_PROXY?new URL(process.env.HTTPS_PROXY):null;
(async()=>{
 let server,browser;
 if(!process.env.PLAY_TEST_ORIGIN){
  server=spawn(process.execPath,['tests/range-server.cjs','8871']);
  await new Promise((ok,no)=>{server.stdout.once('data',ok);server.once('error',no);server.once('exit',n=>no(Error('Server '+n)));});
 }
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,
   proxy:proxy?{server:proxy.origin,username:decodeURIComponent(proxy.username)||undefined,password:decodeURIComponent(proxy.password)||undefined}:undefined,
   args:['--no-sandbox','--disable-dev-shm-usage']});
  for(const [width,height,mobile] of [[1920,1080,false],[1366,768,false],[844,390,true]]){
   const context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
   const page=await context.newPage(),errors=[],featureRequests=[];page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{const x=new URL(r.url()).pathname;if(/companion.*\.(?:js|css|mp3|webmanifest)$/.test(x))featureRequests.push(x);});
   await page.goto(base+'companion.html?old-bookmark=1');
   await page.waitForURL(u=>u.pathname.endsWith('/play.html'));
   const dialog=page.locator('#playDialog'),footer=dialog.locator('.play-home-footer');
   await footer.waitFor();
   for(const label of ['All 20 games','Tournament Play','Local share','Shot Clock','Resume game','Check for updates'])
    assert(await footer.getByText(label,{exact:true}).isVisible(),label);
   assert.equal(await page.getByText('Companion Play',{exact:true}).count(),0);
   assert.equal(await page.locator('a[href*="companion"],.play-home-companion,.play-companion-link').count(),0);
   assert.equal(await dialog.locator('.play-home-family').count(),4);
   assert(await dialog.evaluate(e=>e.scrollHeight<=e.clientHeight+2),'Home screen should still fit vertically');
   const local=footer.getByText('Local share',{exact:true});
   await local.click();assert(await page.getByText(/Share on this network|Local share|Local table/).first().isVisible());
   await page.keyboard.press('Escape');
   if(!await footer.isVisible())await page.goto(base+'play.html');
   await footer.getByText('Shot Clock',{exact:true}).click();await page.locator('.sc-layout').waitFor();
   await page.locator('.sc-navigation .sc-back').click();await footer.waitFor();
   await footer.getByText('All 20 games',{exact:true}).click();
   await dialog.locator('.play-game-tile').first().waitFor();
   assert.equal(await dialog.locator('.play-game-tile').count(),20);
   assert(await dialog.getByText('Tournament Play',{exact:true}).isVisible());
   assert.equal(await page.locator('a[href*="companion"],.play-home-companion,.play-companion-link').count(),0);
   assert.deepEqual(featureRequests,[]);
   assert.deepEqual(errors,[]);
   console.log(width+'×'+height+' old bookmark forwards; Play, all 20 games, Tournament, Local share, Shot Clock and Updates remain.');
   await context.close();
  }
 }finally{await browser?.close();server?.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
