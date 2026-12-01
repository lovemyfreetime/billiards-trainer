'use strict';
const a=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const {verifyCatalog,layoutFile}=require('../trainer-drills.js');
const model=require('../trainer-drill-lessons.js');
const data=verifyCatalog(require('../guide/drill-catalogs.json'));
const source=n=>data.find(d=>model.number(d)===n);
const expected=n=>layoutFile(source(n),model.content(source(n)).variants[0]).layout.balls.map(b=>[b.id,b.x,b.y]);
(async()=>{
 const slot=8863;
 const s=spawn(process.execPath,['tests/range-server.cjs',String(slot)]);
 await new Promise((ok,bad)=>{s.once('error',bad);s.once('exit',n=>bad(Error('Server exited '+n)));s.stdout.once('data',ok)});
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  for(const [width,height,touch] of [[1366,768,false],[844,390,true]]){
   const session=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
   const page=await session.newPage();page.setDefaultTimeout(12000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+slot+'/?train=1',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.billiardsLearningPanel&&window.billiardsMenuReady&&window.Billiards3D);
   const modal=page.locator('#drillLessonPreview');
   const choose=async(name)=>{const b=modal.getByRole('button',{name,exact:typeof name==='string'});if(touch)await b.tap();else await b.click();};
   const open=async()=>{
    if(!await page.locator('body').evaluate(e=>e.classList.contains('phone-controls-open')))await page.locator('#phoneControls').click();
    if(!await page.locator('#learningPracticeDrills').isVisible())await page.locator('#learningSection>.sectionToggle').click();
    await page.locator('#learningPracticeDrills').click();
    await choose('Browse all drills');
   };
   const find=async(n)=>{const x=modal.getByRole('searchbox');await x.fill(String(n));await modal.locator('.drillResult').click();};
   const goHome=async()=>{await choose('Return to Learning home');await choose('Browse all drills');};
   const balls=()=>page.evaluate(()=>billiardsTourBridge.capture().state.balls.filter(b=>b.active!==false).map(b=>[b.id,b.x,b.y]));
   await open();
   a.match(await modal.getByRole('status').innerText(),/1243 exercises/);
   await find('#1000');
   a.match(await modal.locator('.drillCategoryTag').textContent(),/Lesson #976 · Start #1000/);
   await choose('Directions');
   a.match(await modal.locator('.drillStartingPosition').innerText(),/^Corner pocket · Mirror · 1 of 5/);
   await choose('Show assistance');
   a.match(await modal.locator('#drillLessonHint').innerText(),/outside edge/);
   await choose('Back to challenge');
   await choose('Send to Trainer Table');
   await modal.waitFor({state:'hidden'});
   a.deepEqual(await balls(),expected(1000));
   await open();
   await find('#317');
   a.match(await modal.locator('.drillCategoryTag').textContent(),/Lesson #316 · Start #317/);
   await choose('Directions');
   a.match(await modal.locator('.drillStartingPosition').innerText(),/^Lesson #317/);
   await choose(/^Lesson #317/);
   a.match(await modal.locator('.drillStartingPosition').innerText(),/^Lesson #316/);
   await choose('Back to challenge');await choose('Send to Trainer Table');await modal.waitFor({state:'hidden'});
   const panel=page.locator('.drillCoachPanel');
   await panel.getByRole('button',{name:/Load next starting position/}).click();
   a.match(await panel.locator('.drillCoachTitle').innerText(),/^#317/);
   a.deepEqual(await balls(),expected(317));
   await open();await find('#406');a.match(await modal.locator('#drillLessonTitle').innerText(),/^Follow/);
   await goHome();await find('#410');a.match(await modal.locator('#drillLessonTitle').innerText(),/^Draw/);
   await goHome();await find('#1323');
   a.equal(await modal.getByRole('button',{name:'Send to Trainer Table'}).isVisible(),false);
   a.match(await modal.locator('.drillNotice').innerText(),/Setup study only/);
   await goHome();await find('#1352');
   await choose('Send to Trainer Table');await modal.waitFor({state:'hidden'});
   a.deepEqual(await balls(),expected(1352));
   if(!touch){
    await page.locator('#table3DToggle').click();await page.waitForFunction(()=>Billiards3D.active);
    await open();await find('#1352');await choose('Send to Trainer Table');await modal.waitFor({state:'hidden'});
    a.deepEqual(await balls(),expected(1352));
    a.equal(await page.evaluate(()=>Billiards3D.active),true);
   }
   a.deepEqual(errors,[]);
   console.log(width+'×'+height+': browse count, old IDs, start switch, distinct skills, setup-study guard, restored rack, '+(touch?'2D':'2D and 3D')+' handoff');
   await session.close();
  }
 }finally{await browser?.close();s.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
