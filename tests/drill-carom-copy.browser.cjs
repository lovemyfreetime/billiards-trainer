'use strict';
const a=require('node:assert/strict'),{spawn}=require('node:child_process'),{chromium}=require('playwright');
const model=require('../trainer-drill-lessons'),dr=require('../trainer-drills');
const rows=dr.verifyCatalog(require('../guide/drill-catalogs.json'));
const title='Two pots off a thin hit';
const mission='Clip the 4 thin. Make the 9 with the cue ball, then come off the long rail to make the 6.';
const shot='Shot · Center ball · Medium pace · Just graze the edge of the 4.';
const live=process.env.LESSON_TEST_ORIGIN,origin=live||'http://127.0.0.1:8906/';
(async()=>{
 let server,browser;
 try{
  if(!live){
   server=spawn(process.execPath,['tests/range-server.cjs','8906']);
   await new Promise((ok,no)=>{server.stdout.once('data',ok);server.once('error',no);server.once('exit',n=>no(Error('Server '+n)));});
  }
  const proxy=live&&process.env.HTTPS_PROXY?new URL(process.env.HTTPS_PROXY):null;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,
   proxy:proxy?{server:proxy.origin,username:decodeURIComponent(proxy.username)||undefined,password:decodeURIComponent(proxy.password)||undefined}:undefined,
   args:['--no-sandbox','--disable-dev-shm-usage']});
  for(const [width,height,touch] of [[1366,768,false],[844,390,true]]){
   const c=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(live?28000:12000);
   const act=x=>touch?x.tap():x.click(),dialog=p.locator('#drillLessonPreview'),coach=p.locator('.drillCoachPanel');
   const button=(loc,name)=>loc.getByRole('button',{name,exact:true});
   await p.goto(origin+'?train=1&carom-test='+Date.now(),{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.billiardsLearningPanel&&window.billiardsMenuReady);
   if(!await p.locator('body').evaluate(e=>e.classList.contains('phone-controls-open')))await act(p.locator('#phoneControls'));
   if(!await p.locator('#learningPracticeDrills').isVisible())await act(p.locator('#learningSection>.sectionToggle'));
   await act(p.locator('#learningPracticeDrills'));
   for(const n of [1147,1155]){
    await act(button(dialog,'Browse all drills'));
    await dialog.getByRole('searchbox').fill('#'+n);
    a.equal(await dialog.locator('.drillResult strong').innerText(),title);
    await act(dialog.locator('.drillResult'));
    a.equal(await dialog.locator('#drillLessonTitle').innerText(),title);
    a.equal(await dialog.locator('.drillChallenge').textContent(),mission);
    await act(button(dialog,'Directions'));
    a.equal(await dialog.getByRole('heading',{name:'The Mission',exact:true}).locator('xpath=..').locator('p').textContent(),mission);
    await act(button(dialog,'Send to Trainer Table'));
    await dialog.waitFor({state:'hidden'});
    await act(coach.locator('.drillCoachTitle'));
    a.equal(await coach.locator('.drillCoachTitle').textContent(),'#'+n+' · '+title);
    a.equal(await coach.locator('.drillCoachCopy p').first().textContent(),shot);
    const d=rows.find(d=>model.number(d)===n),v=model.content(d).variants[0],exact=dr.layoutFile(d,v).layout.balls.map(b=>[b.id,b.x,b.y]);
    a.deepEqual(await p.evaluate(()=>billiardsTourBridge.lessonFrame().balls.map(b=>[b.id,b.x,b.y])),exact);
    await act(button(coach,'Return to Learning Lab lesson'));
    await act(button(dialog,'Return to Learning home'));
   }
   a.deepEqual(errors,[]);
   console.log(width+'×'+height+': both carom starts match search, Mission and Trainer Shot; layouts unchanged');
   await c.close();
  }
 }finally{await browser?.close();server?.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
