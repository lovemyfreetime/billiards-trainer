const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');

(async()=>{
 const port=8963,server=spawn(process.execPath,['tests/range-server.cjs',String(port)]);
 let browser;
 try{
  await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);});
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const page=await browser.newPage({viewport:{width:1280,height:800},serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/?train=1`);
  await page.waitForFunction(()=>window.billiardsTourBridge&&window.Billiards3D);

  const defaults=[1.5,0,0],chosen=[2.93,.32,-.34];
  const setup=(stroke,plan=false,guidance=false)=>page.evaluate(({stroke,plan,guidance})=>{
   const saved=billiardsTourBridge.capture(),[speed,follow,sideSpin]=stroke;
   const active=(id,x,y)=>({id,n:id?String(id):'CB',x,y,active:true});
   Object.assign(saved.state,{tableType:'pool',ballSet:'classic',setupMode:'custom',tableL:2.54,tableW:1.27,ballR:.028575,
    guidanceEnabled:guidance,guidanceMode:'any',guidanceBreak:false,guidanceScratch:false,angleLock:false,ghostLock:null,autoGhostLock:false,
    speed,follow,sideSpin,freeAim:guidance?{x:1.27,y:0}:{x:1.67,y:.67},cueElevationDeg:3,airbornePhysics:false,
    balls:[active(0,1.27,.76),active(6,1.27,.26),active(8,1.95,.67)],pocketedLog:[],
    activeShot:1,shot2Enabled:plan,shot2Initialized:plan,
    shot2:{x:1,y:.5,freeAim:{x:1.6,y:.8},angleLock:true,speed:3.18,follow:-.46,sideSpin:.26,cueElevationDeg:3}});
   saved.undo=[];saved.history=[];billiardsTourBridge.restore(saved);
  },{stroke,plan,guidance});
  const values=()=>page.evaluate(()=>{
   const {speed,followPercent,sidePercent}=billiardsTourBridge.snapshot();
   const sliders=['tableSpeed1','bottomFollow1','bottomSide1'].map(id=>Number(document.getElementById(id).value));
   return {state:[speed,followPercent/100,sidePercent/100],sliders};
  });
  const verify=async stroke=>assert.deepEqual(await values(),{state:stroke,sliders:stroke});
  const shoot=async stroke=>{
   await page.evaluate(()=>{
    document.getElementById('animate').click();
    if(billiardsPlayback.state().running)billiardsPlayback.pause();
   });
   await page.waitForFunction(()=>billiardsPlayback.state().paused);
   await verify(stroke);
   // Seek the real playback to the end, then let its normal settle handler commit.
   await page.evaluate(()=>{
    const p=billiardsPlayback.state();
    billiardsPlayback.step(Math.ceil((p.duration-Math.max(0,p.visualTime))*30/p.speed)+1);
    billiardsPlayback.pause();
   });
   await page.waitForFunction(()=>!billiardsPlayback.state().running);
  };

  await page.evaluate(()=>Billiards3D.disable());
  for(const three of [false,true]){
   if(three){await page.click('#table3DToggle');await page.waitForFunction(()=>Billiards3D.active);}
   await setup(chosen,three);
   await shoot(chosen);
   await verify(defaults);
   const after=await page.evaluate(()=>billiardsTourBridge.capture());
   assert.equal(after.state.shot2Enabled,false);
   assert.notDeepEqual(after.state.balls.find(b=>b.id===0),after.undo.at(-1).balls.find(b=>b.id===0));
   if(three){
    const cue=after.state.balls.find(b=>b.id===0);
    assert.ok(Math.abs((after.state.freeAim.y-cue.y)/(after.state.freeAim.x-cue.x)-.5)<1e-6,'Shot 2 aim direction is retained');
   }
   await page.locator('[data-trainer-action="undoShot"]').click();
   await verify(chosen);
   await page.locator('[data-trainer-action="redoShot"]').click();
   await verify(defaults);
   console.log(`${three?'3D Shot 2 handoff':'2D single shot'}: playback stroke, final cue position, reset sliders, undo and redo passed`);
  }

  // Use a deterministic planner result with non-neutral settings; the pocket,
  // physics, settle transition and automatic application are all real.
  await page.evaluate(()=>{
   Billiards3D.disable();
   const result={kind:'pot',firstId:8,ballId:8,pocket:'TR',controls:{freeAim:{x:2.23,y:.42},angleLock:false,speed:3.18,follow:-.46,sideSpin:.26}};
   window.BilliardsGuidance={...BilliardsGuidance,firstShot:function*(){return result;},runout:function*(){return [result];},recommendSafety:function*(){return null;}};
  });
  const scoring=[1.85,-.60,0];
  await setup(scoring,false,true);
  assert.deepEqual(await page.evaluate(()=>billiardsTourBridge.predict().pocketed),[6]);
  await shoot(scoring);
  try{await page.waitForFunction(()=>billiardsTourBridge.capture().state.freeAim.x===2.23,null,{timeout:5000});}
  catch(error){
   const details=await page.evaluate(()=>{
    const {state}=billiardsTourBridge.capture(),job=billiardsGuidance.runoutStatus();
    return {aim:state.freeAim,pocketed:state.pocketedLog,guidance:state.guidancePlan?.kind,pending:job.pending,plans:job.shots.length};
   });
   throw new Error('Auto guidance did not apply: '+JSON.stringify(details),{cause:error});
  }
  await verify(defaults);
  assert.deepEqual(await page.evaluate(()=>billiardsTourBridge.snapshot().pocketed),[6]);
  await setup(scoring);
  await page.evaluate(()=>billiardsGuidance.requestRunout());
  await page.waitForFunction(()=>{const j=billiardsGuidance.runoutStatus();return !j.pending&&j.shots.length;});
  assert.equal(await page.evaluate(()=>billiardsGuidance.useRunout()),true);
  await verify([3.18,-.46,.26]);
  assert.deepEqual(errors,[]);
  console.log('Automatic scoring guidance retained the reset; manually applying a plan still loaded its stroke');
 }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
