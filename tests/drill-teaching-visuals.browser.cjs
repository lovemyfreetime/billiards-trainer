'use strict';
const a=require('node:assert/strict'),{spawn}=require('node:child_process'),{chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const origin=process.env.LESSON_TEST_ORIGIN||'http://127.0.0.1:8898/';
const samples=[[242,['bullseye','arrow']],[995,['pocket','arrow']],[289,['pocket','zone','checkpoint']],
 [849,['stop','pocket']],[850,['follow']],[851,['draw']],[941,['step','zone']],[443,['shield']],
 [200,['pocket','checkpoint']],[207,['checkpoint','arrow']],[1325,['curve','hazard']],
 [1352,['step','stop']],[1353,['burst','pocket']]];
(async()=>{
 let browser,server;
 try{
  if(!process.env.LESSON_TEST_ORIGIN){
   server=spawn(process.execPath,['tests/range-server.cjs','8898']);
   await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',n=>reject(Error('server '+n)));});
  }
  const proxy=origin.startsWith('https:')&&process.env.HTTPS_PROXY?new URL(process.env.HTTPS_PROXY):null;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',
   proxy:proxy?{server:proxy.origin,username:decodeURIComponent(proxy.username)||undefined,password:decodeURIComponent(proxy.password)||undefined}:undefined,headless:true,
   args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  for(const [width,height,touch] of [[1366,768,false],[844,390,true]]){
   const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
   const p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(14000);
   await p.goto(origin+'?train=1&visual-test='+Date.now(),{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.billiardsLearningPanel&&window.billiardsMenuReady&&window.Billiards3D);
   const modal=p.locator('#drillLessonPreview'),coach=p.locator('.drillCoachPanel'),canvas=p.locator('.drillCoachMarks');
   const act=l=>touch?l.tap():l.click();
   async function send(n){
    if(!await p.locator('body').evaluate(e=>e.classList.contains('phone-controls-open')))await act(p.locator('#phoneControls'));
    if(!await p.locator('#learningPracticeDrills').isVisible())await act(p.locator('#learningSection>.sectionToggle'));
    await act(p.locator('#learningPracticeDrills'));
    await act(modal.getByRole('button',{name:'Browse all drills'}));
    await modal.getByRole('searchbox').fill('Lesson '+n);
    await act(modal.locator('.drillResult'));
    await act(modal.getByRole('button',{name:'Send to Trainer Table'}));
    await modal.waitFor({state:'hidden'});
    a.match(await coach.locator('.drillCoachTitle').textContent(),new RegExp('#'+n+'\\b'));
   }
   for(const [n,shapes] of samples){
    await send(n);
    const result=await canvas.evaluate(e=>{
     const pixels=e.getContext('2d').getImageData(0,0,e.width,e.height).data;
     let ink=0,gold=0,purple=0,cyan=0;
     for(let i=0;i<pixels.length;i+=4){
      const [r,g,b,alpha]=pixels.subarray(i,i+4);
      if(alpha<48)continue;ink++;
      if(r>225&&g>165&&g<230&&b<125)gold++;
      if(r>160&&g<205&&b>230)purple++;
      if(r<140&&g>205&&b>180)cyan++;
     }
     return {marks:+e.dataset.teaching,shapes:e.dataset.symbols.split(','),ink,gold,purple,cyan};
    });
    a(result.marks>0&&result.ink>90,JSON.stringify({n,width,result}));
    for(const s of shapes)a(result.shapes.includes(s),JSON.stringify({n,s,width,result}));
    if(n===289)a(result.gold>12&&result.purple>12&&result.cyan>12,JSON.stringify(result));
    a.equal(await coach.locator('.drillCoachTitle').getAttribute('aria-expanded'),'false');
    if(process.env.LESSON_VISUAL_SCREENSHOTS&&[242,289,941,1325].includes(n)){
     fs.mkdirSync(process.env.LESSON_VISUAL_SCREENSHOTS,{recursive:true});
     await p.screenshot({path:path.join(process.env.LESSON_VISUAL_SCREENSHOTS,n+'-'+width+'-2d.png')});
    }
   }
   if(!touch){
    const hint=p.locator('#appViewHint [data-display-dismiss]');
    if(await hint.isVisible())await act(hint);
    await act(p.locator('#table3DToggle'));await p.waitForFunction(()=>Billiards3D.active);
    for(const n of [289,941,1325]){
     await send(n);
     await p.waitForFunction(n=>{const s=Billiards3D.lessonClothState();return s?.number===n&&s.visible&&s.teaching>1&&s.depthTest&&s.pocketCutouts;},n);
     a.equal(await canvas.isVisible(),false);
     if(process.env.LESSON_VISUAL_3D_SCREENSHOTS)await p.screenshot({timeout:45000,path:path.join(process.env.LESSON_VISUAL_SCREENSHOTS,n+'-'+width+'-3d.png')});
    }
    await act(coach.locator('.drillCoachTitle'));
    await act(coach.getByRole('button',{name:'Hide table aids'}));
    await p.waitForFunction(()=>!Billiards3D.lessonClothState()?.visible);
    await act(coach.getByRole('button',{name:'Show table aids'}));
    await p.waitForFunction(()=>Billiards3D.lessonClothState()?.visible);
   }
   a.deepEqual(errs,[]);
   console.log(width+'×'+height+' '+samples.length+' visual handoffs'+(touch?'':' plus three cloth-anchored 3D handoffs')+' passed');
   await ctx.close();
  }
 }finally{await browser?.close();server?.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
