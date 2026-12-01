'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{chromium}=require('playwright'),{mkdirSync}=require('node:fs');
const drills=require('../trainer-drills'),model=require('../trainer-drill-lessons'),catalog=require('../guide/drill-catalogs.json').drills;
const d=catalog.find(d=>model.number(d)===1325),f=drills.layoutFile(d,model.content(d).variants[0]);
const expected=f.layout.balls.map(b=>[b.id,b.x,b.y]);
const out='test-results/lesson-placement';mkdirSync(out,{recursive:true});
(async()=>{
 const server=spawn(process.execPath,['tests/range-server.cjs','8898']);let browser;
 try{
  await new Promise((ok,no)=>{server.stdout.once('data',ok);server.once('error',no);server.once('exit',n=>no(Error('Server '+n)));});
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  for(const [width,height,touch]of [[2048,1280,false],[844,390,true]]){
   const c=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
   const p=await c.newPage(),errors=[];p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message));
   await p.goto('http://127.0.0.1:8898/?train=1',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.billiardsLearningPanel&&window.billiardsMenuReady);
   const act=e=>touch?e.tap():e.click(),modal=p.locator('#drillLessonPreview');
   if(!await p.locator('body').evaluate(e=>e.classList.contains('phone-controls-open')))await act(p.locator('#phoneControls'));
   if(!await p.locator('#learningPracticeDrills').isVisible())await act(p.locator('#learningSection>.sectionToggle'));
   await act(p.locator('#learningPracticeDrills'));
   await act(modal.getByRole('button',{name:'Browse all drills'}));
   await modal.getByRole('searchbox').fill('1325');
   await act(modal.locator('.drillResult'));
   const canvas=modal.locator('canvas[data-ball-count="4"]');
   await canvas.waitFor();
   const draw=await canvas.evaluate((el,layout)=>BilliardsDrillScenes.sprites(layout,'pats',el.width,el.height).map(({b,x,y,r})=>({id:b.id,x,y,r})),f.layout);
   const balls=new Map(draw.map(b=>[b.id,b])),white=balls.get(0),one=balls.get(1),three=balls.get(3),six=balls.get(6);
   assert(white.x>one.x,'Looking toward the foot end rotates rather than reflects the cloth');
   assert(Math.hypot(three.x-six.x,three.y-six.y)>three.r+six.r,'The 3 and 6 no longer stack in the photo');
   await modal.screenshot({path:out+'/'+width+'-preview.png'});
   await act(modal.getByRole('button',{name:'Send to Trainer Table'}));
   await modal.waitFor({state:'hidden'});
   const snap=()=>p.evaluate(()=>billiardsTourBridge.lessonFrame().balls.map(b=>[b.id,b.x,b.y]));
   assert.deepEqual(await snap(),expected);
   if(!touch){
    if(await p.locator('#appViewHint [data-display-dismiss]').isVisible())await act(p.locator('#appViewHint [data-display-dismiss]'));
    await act(p.locator('#table3DToggle'));
    await p.waitForFunction(()=>Billiards3D.active);
    assert.deepEqual(await snap(),expected);
   }
   assert.deepEqual(errors,[]);
   console.log(width+'×'+height+' lesson #1325: preview no mirror or stacked balls; Trainer kept identical world positions');
   await c.close();
  }
 }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
