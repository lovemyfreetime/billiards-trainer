'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),{spawn}=require('node:child_process');
const {chromium}=require('playwright');
const db=require('../guide/learning-lab-curriculum.json').lessons;
const port=+(process.env.LAB_TEST_PORT||8916);
const harness=`        window.__labVerify={
 prepare(o){S.speed=o.speed;S.follow=o.follow;S.sideSpin=o.sideSpin;S.cueElevationDeg=o.cueElevationDeg;
 S.airbornePhysics=false;S.angleLock=false;S.ghostLock=null;S.autoGhostLock=false;
 S.freeAim={x:o.aim[0]*S.tableL,y:o.aim[1]*S.tableW};refreshPreview();},
 replay(o){
 this.prepare(o);
 const pre=cleanSnapshot(),sim=simulate(false,null,false),{tableL:L,tableW:W}=S;
 const result=window.BilliardsLabCurriculum.resultOf(sim,L,W,pre.balls);
 const traces=Object.fromEntries(Object.entries(sim.paths).map(([id,pts])=>[id,pts.map(q=>[q.x/L,q.y/W])]));
 const checkpoints=sim.railEvents.map(x=>[x.x/L,x.y/W]);
 const ended=sim.finalBalls.filter(q=>q.active).map(q=>[q.id,q.x/L,q.y/W]);
 if(sim.settled)commitAnimatedShot({...sim,frames:[sim.finalBalls]},pre);
 return {result,traces,checkpoints,ended,settled:sim.settled,recorded:runHistory.at(-1)?.labShot,cueImpact:sim.cueImpact};
 },regularPlayback(){S.shotPlaybackSpeed=1;},undo:()=>undoLastShot(),redo:()=>redoLastShot()
 };
 function lessonFrame(){`;
const html=fs.readFileSync('index.html','utf8').replace('        function lessonFrame(){',harness);
const live=process.env.LESSON_TEST_ORIGIN,base=live||'http://127.0.0.1:'+port+'/';
(async()=>{
 let server,b;
 try{
  if(!live){
   server=spawn(process.execPath,['tests/range-server.cjs',String(port)]);
   await new Promise((ok,no)=>{server.stdout.once('data',ok);server.once('error',no);server.once('exit',n=>no(Error('Server '+n)));});
  }
  const proxy=live&&process.env.HTTPS_PROXY?new URL(process.env.HTTPS_PROXY):null;
  b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,
   proxy:proxy?{server:proxy.origin,username:decodeURIComponent(proxy.username)||undefined,password:decodeURIComponent(proxy.password)||undefined}:undefined,
   args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const dist=(x,y)=>Math.hypot((x[0]-y[0])*2,x[1]-y[1]);
  const same=(src,end,label,tolerance=.001)=>a.ok(src.length===end.length&&src.every(x=>end.some(y=>x[0]===y[0]&&dist(x.slice(1),y.slice(1))<tolerance)),label+': '+JSON.stringify({src,end}));
  let checked=0;
  for(const size of (process.env.LAB_ANIMATION_ONLY?[[1366,768,false]]:[[1366,768,false],[844,390,true]])){
   const [width,height,touch]=size, errors=[];
   const context=await b.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
   const page=await context.newPage();page.on('pageerror',e=>errors.push(e.stack||e.message));
   page.setDefaultTimeout(20000);
   if(!live)await page.route(u=>u.pathname==='/',r=>r.fulfill({body:html,contentType:'text/html'}));
   const go=async()=>a.ok((await page.goto(base+'?train=1&lab='+Date.now(),{waitUntil:'domcontentloaded'})).ok());
   await go();await page.waitForFunction(()=>window.billiardsTourBridge&&window.BilliardsLabCurriculum&&window.billiardsMenuReady);
   const act=x=>touch?x.tap():x.click(),modal=page.locator('#drillLessonPreview'),coach=page.locator('.drillCoachPanel');
   const choose=name=>act(modal.getByRole('button',{name,exact:typeof name==='string'}));
   const startBrowser=async()=>{
    await act(page.locator('#phoneControls'));
    await act(page.locator('#learningSection > .sectionToggle'));
    await act(page.locator('#panel #learningLabTools'));
    await choose('Browse all drills');
   };
   const search=async n=>{await modal.getByRole('searchbox').fill('#'+n);await act(modal.locator('.drillResult'));};
   const send=async()=>{await choose('Send to Trainer Table');await modal.waitFor({state:'hidden'});};
   await startBrowser();a.match(await modal.getByRole('status').textContent(),new RegExp('^'+db.length+' exercises'));
   for(const d of (process.env.LAB_ANIMATION_ONLY?[]:db)){
    await act(modal.getByRole('button',{name:'Return to Learning home'}));
    await choose('Browse all drills');await search(d.number);
    a.equal(await modal.locator('#drillLessonTitle').textContent(),d.title);
    await choose('Directions');
    a.match(await modal.locator('.drillLessonText').textContent(),/Original diagrams/);
    a.equal(await modal.locator('.drillLessonSteps li').count(),d.starts[0].steps.length>1?d.starts[0].steps.length:0);
    if(touch&&d.number!==205)continue;
    await send();
    for(let i=0;i<d.starts.length;i++){
     if(i)await act(coach.getByRole('button',{name:/Load next starting position/}));
     const v=d.starts[i],label=d.title+' / '+v.label;
     const loaded=await page.evaluate(()=>billiardsTourBridge.lessonFrame());
     same(v.balls,loaded.balls.map(b=>[b.id,b.x/loaded.L,b.y/loaded.W]),label);
     a.equal(loaded.labShots.length,0,label);
     a.match(await page.locator('.drillCoachMarks').getAttribute('data-symbols'),/arrow/,label);
     if(v.steps[0].rule.zone)a.match(await page.locator('.drillCoachMarks').getAttribute('data-symbols'),/zone/,label);
     if(v.steps[0].guides.some(g=>g.shape==='checkpoint'))a.match(await page.locator('.drillCoachMarks').getAttribute('data-symbols'),/checkpoint/,label);
     if(!touch&&!live){
      for(const [j,s] of v.steps.entries()){
       const shot=await page.evaluate(o=>__labVerify.replay(o),s.stroke);
       const note=label+' shot '+(j+1);
       a.ok(shot.settled,note+' did not finish');
       a.deepEqual(shot.result,shot.recorded,note+' not recorded on the same table');
       const error=await page.evaluate(({rule,result})=>BilliardsLabCurriculum.judge(rule,result),{rule:s.rule,result:shot.result});
       a.equal(error,'',note);
       same(s.finish,shot.ended,note,.0025);
       for(const g of s.guides){
        if(g.shape==='arrow'){
         const loc=g.role==='route'?shot.traces[0]:Object.entries(shot.traces).filter(([id])=>+id).flatMap(([,trace])=>trace);
         a.ok(g.points.every(p=>loc.some(q=>dist(p,q)<.022)),note+' guide is not on the tested route');
        }else if(g.shape==='checkpoint')a.ok(shot.checkpoints.some(q=>dist(g.points[0],q)<.013),note+' cushion marker');
       }
       if(j+1<v.steps.length){
        a.match(await coach.locator('.drillCoachProgress').innerText(),new RegExp('Shot '+(j+2)+' / '+v.steps.length));
        same(v.steps[j+1].from,shot.ended,note+' subsequent shot',.0025);
       }
       checked++;
      }
      a.match(await coach.locator('.drillCoachProgress').textContent(),/Complete/);
      if(d.number===205){
       await page.evaluate(()=>__labVerify.undo());
       a.match(await coach.locator('.drillCoachProgress').textContent(),/Shot 2 \/ 2/);
       await page.evaluate(()=>__labVerify.redo());
       a.match(await coach.locator('.drillCoachProgress').textContent(),/Complete/);
      }
     }
    }
    await act(coach.getByRole('button',{name:'Return to Learning Lab lesson'}));await modal.waitFor();
   }
   if(!process.env.LAB_ANIMATION_ONLY){
   await act(modal.getByRole('button',{name:'Return to Learning home'}));await choose('Browse all drills');
   await search(995);a.equal(await modal.locator('#drillLessonTitle').textContent(),'Read the Cut');
   await act(modal.getByRole('button',{name:'Return to Learning home'}));await choose('Browse all drills');
   await modal.getByRole('searchbox').fill('#979');
   a.equal(await modal.locator('.drillResult').count(),0,'unverified legacy start should not be exposed');
   }
   if(!touch&&!live){
    await search(205);await send();
    await act(page.locator('#table3DToggle'));
    await page.waitForFunction(()=>Billiards3D.active);
    await page.waitForFunction(()=>Billiards3D.lessonClothState()?.symbols?.includes('zone'));
    const f=await page.evaluate(()=>Billiards3D.lessonClothState());
    a.ok(f.visible&&f.arrows>0&&f.symbols.includes('zone'),JSON.stringify(f));
    await act(page.locator('#table3DToggle'));
    await page.waitForFunction(()=>!Billiards3D.active);
    await page.evaluate(()=>__labVerify.regularPlayback());
    const v=db.find(d=>d.number===205).starts[0];
    for(const [idx,s] of v.steps.entries()){
     if(idx)await page.evaluate(x=>__labVerify.prepare(x),s.stroke);
     const action=page.locator('#animate:visible, button[data-trainer-action="animate"]:visible').first();
     await act(action);
     try{await page.waitForFunction(n=>billiardsTourBridge.lessonFrame().labShots.length===n,idx+1,{timeout:16000});}
     catch(e){
      console.error('Animated step',idx+1,await action.evaluate(b=>({id:b.id,text:b.textContent})),
       await page.evaluate(()=>({view:Billiards3D.active,table:billiardsTourBridge.snapshot(),labShots:billiardsTourBridge.lessonFrame().labShots,progress:document.querySelector('.drillCoachProgress').textContent})),errors);
      throw e;
     }
     a.match(await coach.locator('.drillCoachProgress').textContent(),idx?/Complete/:/Shot 2 \/ 2/);
    }
    console.log('3D guides and animated 2D two-shot drill verified with the real Shoot control.');
   }
   a.deepEqual(errors,[]);
   console.log(width+'x'+height+' browser: verified catalog, lesson previews, actual ball layout and coach guides.');
   await context.close();
  }
  if(!live&&!process.env.LAB_ANIMATION_ONLY)a.equal(checked,db.flatMap(l=>l.starts).flatMap(s=>s.steps).length);
  console.log(live?'Live browser verified.':checked+' strokes re-simulated and committed on the Trainer. All recorded shot goals and guide coordinates checked.');
 }finally{await b?.close();server?.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
