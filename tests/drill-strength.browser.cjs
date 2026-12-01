'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{chromium}=require('playwright');
const origin=process.env.LESSON_TEST_ORIGIN||'http://127.0.0.1:8867/';
const proxy=origin.startsWith('https:')&&process.env.HTTPS_PROXY?new URL(process.env.HTTPS_PROXY):null;
(async()=>{
 let server,browser;
 if(!proxy&&!process.env.LESSON_TEST_ORIGIN){
  server=spawn(process.execPath,['tests/range-server.cjs','8867']);
  await new Promise((res,rej)=>{server.stdout.once('data',res);server.once('error',rej);server.once('exit',n=>rej(Error('Range server '+n)));});
 }
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',headless:true,
   proxy:proxy?{server:proxy.origin,username:decodeURIComponent(proxy.username)||undefined,password:decodeURIComponent(proxy.password)||undefined}:undefined,
   args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  for(const [width,height,touch] of [[1366,768,false],[844,390,true]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
   const p=await context.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(12500);
   await p.goto(origin+'?train=1&test=lesson-strength',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.billiardsLearningPanel&&window.billiardsMenuReady&&window.Billiards3D);
   const modal=p.locator('#drillLessonPreview'),coach=p.locator('.drillCoachPanel'),marks=p.locator('.drillCoachMarks');
   const act=l=>touch?l.tap():l.click(), search=modal.getByRole('searchbox');
   const choose=async n=>{
    await search.fill('Lesson '+n);
    await act(modal.locator('.drillResult'));
    await modal.locator('canvas[data-ball-count]').waitFor();
   };
   const menu=async()=>{
    if(!await p.locator('body').evaluate(e=>e.classList.contains('phone-controls-open')))await act(p.locator('#phoneControls'));
    if(!await p.locator('#learningPracticeDrills').isVisible())await act(p.locator('#learningSection>.sectionToggle'));
    await act(p.locator('#learningPracticeDrills'));await act(modal.getByRole('button',{name:'Browse all drills'}));
   };
   const leave=async()=>{await act(modal.getByRole('button',{name:'Return to Learning home'}));await act(modal.getByRole('button',{name:'Browse all drills'}));};
   const send=async()=>{await act(modal.getByRole('button',{name:'Send to Trainer Table'}));await modal.waitFor({state:'hidden'});};
   const snap=()=>p.evaluate(()=>billiardsTourBridge.capture().state.balls.map(({id,x,y})=>({id,x,y})));
   await menu();await search.fill('#1315');
   await modal.getByText('0 exercises',{exact:true}).waitFor();
   await search.fill('#1342');assert.equal(await modal.locator('.drillResult').count(),0);
   await choose(941);
   assert.equal(await modal.locator('canvas').getAttribute('data-ball-count'),'8');
   assert(await modal.getByText(/Ball in hand · the cue-ball position is suggested/).isVisible());
   await send();
   await p.waitForFunction(()=>+document.querySelector('.drillCoachMarks').dataset.markers>=2);
   assert(await marks.isVisible());assert.deepEqual((await snap()).map(b=>b.id),[0,3,4,5,6,7,8,9]);
   assert.equal(await p.evaluate(()=>billiardsTourBridge.lessonFrame().hit.objId),3);
   await act(coach.locator('.drillCoachTitle'));
   const guide=coach.locator('.drillCoachGuideKey summary');
   if(await guide.isVisible())await act(guide);
   assert(await coach.getByText(/one possible leave/).isVisible());
   if(await guide.isVisible())await act(guide);
   const place=coach.getByRole('button',{name:'Place cue ball',exact:true});
   const tapPoint=async(u,v,three=false)=>{
    const target=await p.evaluate(({u,v,three})=>{
     const f=billiardsTourBridge.lessonFrame();
     if(three)return Billiards3D.project({x:u*f.L,y:v*f.W});
     const frame=billiardsTourBridge.annotationFrame(),q=frame.map({x:u,y:v});
     const stage=document.getElementById('stageWrap').getBoundingClientRect();
     return {x:q.x+stage.x,y:q.y+stage.y};
    },{u,v,three});
    if(touch)await p.touchscreen.tap(target.x,target.y);else await p.mouse.click(target.x,target.y);
   };
   await act(place);const start=await snap();
   await tapPoint(.77,.67);const moved=await snap();
   assert(Math.abs(moved[0].x-2.54*.77)<.02&&Math.abs(moved[0].y-1.27*.67)<.02,JSON.stringify(moved[0]));
   assert.deepEqual(moved.slice(1),start.slice(1));assert(await place.isVisible());
   await act(coach.getByRole('button',{name:'Minimize lesson text'}));assert(await coach.isVisible());
   await menu();await choose(801);
   assert.equal(await modal.locator('canvas').getAttribute('data-ball-count'),'6');
   await send();await act(coach.locator('.drillCoachTitle'));
   await act(place);
   const restricted=await snap();await tapPoint(.78,.66);
   assert.deepEqual(await snap(),restricted);
   assert(await coach.getByText(/inside the marked area/).isVisible());
   await tapPoint(.14,.68);const legal=await snap();assert(legal[0].x<2.54*.25);
   assert.deepEqual(legal.slice(1),restricted.slice(1));
   await menu();await choose(870);
   if(touch)await modal.evaluate(d=>d.addEventListener('pointerup',e=>{
    d.__releasedLessonTap={clientX:e.clientX,clientY:e.clientY};
   },{capture:true,once:true}));
   await act(modal.getByRole('button',{name:'Directions',exact:true}));
   if(touch)await modal.evaluate(d=>{
    // Opening Directions reflows the pane. Exercise a delayed click at the
    // same tap point, retargeted by the browser onto the newly visible button.
    if(!d.__releasedLessonTap)throw Error('Directions touch release not recorded');
    d.querySelector('.drillStartingPosition').dispatchEvent(new MouseEvent('click',{
     bubbles:true,cancelable:true,detail:1,...d.__releasedLessonTap
    }));
   });
   assert.match(await modal.locator('.drillStartingPosition').textContent(),/Shot 1/);
   await act(modal.locator('.drillStartingPosition'));
   assert.match(await modal.locator('.drillStartingPosition').textContent(),/Shot 2/);
   await send();assert.match(await coach.locator('.drillCoachNext').getAttribute('aria-label'),/Position 2 of 10/);
   await menu();await choose(242);
   await act(modal.getByRole('button',{name:'Directions',exact:true}));
   assert(await modal.getByRole('heading',{name:'Micro-Win Goal',exact:true}).isVisible());
   assert(await modal.getByText(/all 7 progressively longer stops/).isVisible());
   assert.match(await modal.locator('.drillStartingPosition').textContent(),/Rung 1/);
   await send();await act(coach.locator('.drillCoachTitle'));
   assert.match(await coach.locator('.drillCoachTitle').textContent(),/#242/);
   assert(await coach.getByText('Shot ·',{exact:true}).isVisible());
   await menu();await choose(738);await send();
   await act(coach.locator('.drillCoachTitle'));
   const respot=coach.getByRole('button',{name:'Respot object balls'});
   const original=await snap();await act(respot);
   assert(await coach.getByText(/Clear the remaining object balls/).isVisible());
   await p.locator('#animate').evaluate(e=>e.click());
   await p.waitForFunction(()=>{const state=billiardsTourBridge.snapshot();return !state.busy&&state.pocketed.includes(1);});
   const leaveBefore=(await snap()).find(b=>b.id===0);assert.notDeepEqual(leaveBefore,original[0]);
   if(!await respot.isVisible())await act(coach.locator('.drillCoachTitle'));
   await act(respot);
   assert(await coach.getByText(/cue-ball leave is unchanged/).isVisible());
   assert.deepEqual((await snap()).find(b=>b.id===0),leaveBefore);
   assert.deepEqual((await snap()).find(b=>b.id===1),original[1]);
   assert(!((await p.evaluate(()=>billiardsTourBridge.snapshot())).pocketed.includes(1)));
   if(!touch){
    if(await p.locator('#appViewHint [data-display-dismiss]').isVisible())await act(p.locator('#appViewHint [data-display-dismiss]'));
    await act(p.locator('#table3DToggle'));await p.waitForFunction(()=>Billiards3D.active);
    await menu();await choose(941);await send();
    await p.waitForFunction(()=>Billiards3D.lessonClothState()?.number===941&&Billiards3D.lessonClothState()?.markers>=2);
    assert(!await marks.isVisible());
    await act(coach.locator('.drillCoachTitle'));await act(place);
    const first=await snap();
    await tapPoint(.74,.66,true);
    const after=await snap();
    assert(Math.abs(after[0].x-2.54*.74)<.022&&Math.abs(after[0].y-1.27*.66)<.022,JSON.stringify(after[0]));
    assert.deepEqual(after.slice(1),first.slice(1));
   }
   assert.deepEqual(errs,[]);
   console.log(width+'×'+height+' #941 recovery, separate #870 starts, restricted #801 placement and dormant IDs passed');
   await context.close();
  }
 }finally{await browser?.close();server?.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
