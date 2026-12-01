'use strict';
const a=require('node:assert/strict'),{spawn}=require('node:child_process'),{chromium}=require('playwright');
const model=require('../trainer-drill-lessons'),dr=require('../trainer-drills'),all=dr.verifyCatalog(require('../guide/drill-catalogs.json'));
const row=all.find(d=>model.number(d)===8),selection=model.collection(row,all);
const nextNumber=model.number(all.filter(x=>x.catalog===selection.lead.catalog&&model.available(x)&&model.isLead(x)).find(x=>x.sourceId>selection.lead.sourceId));
const target=selection.choices[1],exact=dr.layoutFile(target.d,target.v).layout.balls.map(b=>[b.id,b.x,b.y]);
(async()=>{
 const slot=8904,server=spawn(process.execPath,['tests/range-server.cjs',String(slot)]);let b;
 try{
  await new Promise((ok,no)=>{server.stdout.once('data',ok);server.once('error',no);server.once('exit',s=>no(Error('Server '+s)));});
  b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  for(const [width,height,touch] of [[1366,768,false],[844,390,true]]){
   const c=await b.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
   const act=x=>touch?x.tap():x.click(),dialog=p.locator('#drillLessonPreview'),coach=p.locator('.drillCoachPanel');
   const button=(loc,name)=>loc.getByRole('button',{name,exact:typeof name==='string'});
   const send=async()=>{await act(button(dialog,'Send to Trainer Table'));await dialog.waitFor({state:'hidden'});};
   await p.goto('http://127.0.0.1:'+slot+'/?train=1',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.billiardsLearningPanel&&window.billiardsMenuReady);
   if(!await p.locator('body').evaluate(e=>e.classList.contains('phone-controls-open')))await act(p.locator('#phoneControls'));
   if(!await p.locator('#learningPracticeDrills').isVisible())await act(p.locator('#learningSection>.sectionToggle'));
   await act(p.locator('#learningPracticeDrills'));await act(button(dialog,'Browse all drills'));
   await dialog.getByRole('searchbox').fill('#8');await act(dialog.locator('.drillResult'));
   a.match(await dialog.locator('.drillLessonHook').innerText(),/how racks get won/);
   await act(button(dialog,'Directions'));
   for(const n of ['The Mission','Cue Control Key','Micro-Win Goal','On a Real Table'])a(await dialog.getByRole('heading',{name:n,exact:true}).isVisible());
   a.equal(await dialog.getByRole('heading',{name:'Pro Tips',exact:true}).count(),0);
   await send();await act(coach.locator('.drillCoachTitle'));
   const firstCopy=await coach.locator('.drillCoachCopy p').allTextContents();
   a.equal(firstCopy.length,2);a.match(firstCopy[0],/^Shot · .*Pocket the 3/);a.match(firstCopy[1],/^Coach · /);
   await act(button(coach,/Load next starting position/));
   a.match(await coach.locator('.drillCoachTitle').innerText(),/Open on the 1/);
   a.match((await coach.locator('.drillCoachCopy p').allTextContents())[0],/Pocket the 1 in the lower right corner pocket, leave the 3/);
   a.deepEqual(await p.evaluate(()=>billiardsTourBridge.lessonFrame().balls.map(b=>[b.id,b.x,b.y])),exact);
   await act(button(coach,'Minimize lesson text'));
   a(await button(coach,'Return to Learning Lab lesson').isVisible());
   await act(button(coach,'Return to Learning Lab lesson'));
   a.equal(await dialog.getAttribute('data-screen'),'lesson');
   a.match(await dialog.locator('#drillLessonTitle').innerText(),/Open on the 1/);
   a(await button(dialog,'Back to challenge').isVisible(),'Directions state is restored');
   a(await dialog.getByRole('heading',{name:'The Mission',exact:true}).isVisible(),'the corrected position keeps its new copy');
   a.match(await dialog.getByText(/Pocket the 1 in the lower right corner pocket/).last().textContent(),/playable shot on the 3/);
   await send();
   a.deepEqual(await p.evaluate(()=>billiardsTourBridge.lessonFrame().balls.map(b=>[b.id,b.x,b.y])),exact);
   await act(coach.locator('.drillCoachTitle'));
   await act(button(coach,'Next Learning Lab lesson'));
   a.equal(await dialog.getAttribute('data-screen'),'lesson');
   a.match(await dialog.locator('.drillCategoryTag').textContent(),new RegExp('Lesson #'+nextNumber+'(?: |$)'));
   a(await button(dialog,'Next lesson ›').isVisible());
   a.deepEqual(errors,[]);
   await c.close();
   console.log(width+'×'+height+': corrected grouped start, exact start/directions return and correct next lesson');
  }
 }finally{await b?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
