'use strict';
const a=require('node:assert/strict'),{spawn}=require('node:child_process'),{chromium}=require('playwright'),fs=require('node:fs');
const live=process.env.LESSON_TEST_ORIGIN,origin=live||'http://127.0.0.1:8910/';
const gradient='linear-gradient(112deg, rgb(27, 55, 110) 0%, rgb(68, 58, 130) 38%, rgb(21, 95, 109) 72%, rgb(21, 119, 123) 100%)';
(async()=>{
 let server,browser;
 try{
  if(!live){
   server=spawn(process.execPath,['tests/range-server.cjs','8910']);
   await new Promise((ok,no)=>{server.stdout.once('data',ok);server.once('error',no);server.once('exit',n=>no(Error('server '+n)));});
  }
  const proxy=live&&process.env.HTTPS_PROXY?new URL(process.env.HTTPS_PROXY):null;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,
   proxy:proxy?{server:proxy.origin,username:decodeURIComponent(proxy.username)||undefined,password:decodeURIComponent(proxy.password)||undefined}:undefined,
   args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  for(const [width,height,touch] of [[2048,1280,false],[844,390,true]]){
   const c=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(live?28000:14000);
   const act=x=>touch?x.tap():x.click(),tools=p.locator('#phoneControls'),top=p.locator('#learningSection > .sectionToggle');
   const assistant=p.locator('#learningAudioGuided > summary'),experience=p.locator('#btZenLauncher .experience-toggle');
   const picker=p.locator('#btZenLauncher .experience-menu'),dialog=p.locator('#drillLessonPreview');
   const toolsLab=p.locator('#panel #learningLabTools');
   const isToolsOpen=()=>p.locator('body').evaluate(e=>e.classList.contains('phone-controls-open'));
   const closeTools=async()=>{if(await isToolsOpen())await act(tools);};
   const image=el=>el.evaluate(e=>getComputedStyle(e).backgroundImage);
   const mode=()=>p.evaluate(()=>billiardsLearningPanel.getState().mode);
   const checked=await p.goto(origin+'?train=1&tools-theme='+Date.now(),{waitUntil:'domcontentloaded'});
   a(checked.ok());
   await p.waitForFunction(()=>window.billiardsLearningPanel&&window.billiardsMenuReady);
   a.equal(await toolsLab.count(),1);
   a.equal(await toolsLab.evaluate(e=>e.nextElementSibling?.id),'learningAudioGuided');
   let count=0;
   for(const view of ['2d','3d']){
    if(view==='3d'){
     const hint=p.locator('#appViewHint [data-display-dismiss]');
     if(await hint.isVisible())await act(hint);
     await act(p.locator('#table3DToggle'));await p.waitForFunction(()=>Billiards3D.active);
    }
    await act(tools);a(await isToolsOpen());
    a.equal(await top.getAttribute('aria-expanded'),'false');
    a(!await assistant.isVisible()&&!await toolsLab.isVisible()&&!await dialog.isVisible());
    a.equal(await image(top),'none','main headers remain solid blue');
    const styles=await p.locator('#panel > .section > .sectionBody :is(summary,.sectionToggle,.advancedToggle,.menuInfo,[role="tab"],.learningModes > button,.btg-categories > button,.btg-expansion-tab)').evaluateAll(es=>
      es.map(e=>({label:e.getAttribute('aria-label')||e.textContent.trim().replace(/\s+/g,' ').slice(0,80),bg:getComputedStyle(e).backgroundImage})));
    count=styles.length;a(count>=27,'sample covers the entire nested Tools hierarchy');
    a.deepEqual(styles.filter(v=>v.bg!==gradient),[],'every inner tab uses the same gradient');
    // First- and second-level Capture disclosures preserve behavior and style.
    await act(p.locator('#captureSection > .sectionToggle'));
    const map=p.locator('#menuShotMap > summary');
    if(!await map.evaluate(e=>e.parentElement.open))await act(map);
    const files=p.locator('#shotMapFiles > summary');await files.waitFor();
    a.equal(await image(files),gradient);
    if(!await files.evaluate(e=>e.parentElement.open))await act(files);
    a(await files.evaluate(e=>e.parentElement.open));
    // Closing Learning's own header never closes Tools.
    await act(top);a(await assistant.isVisible());a.equal(await image(assistant),gradient);
    a(await toolsLab.isVisible());a.equal(await image(toolsLab),gradient);
    await act(top);a(await isToolsOpen());a(!await assistant.isVisible()&&!await toolsLab.isVisible());
    await act(top);a(await assistant.isVisible());
    if(process.env.INNER_TAB_SCREENSHOTS&&!touch&&view==='2d'){
     fs.mkdirSync(process.env.INNER_TAB_SCREENSHOTS,{recursive:true});
     await p.screenshot({path:process.env.INNER_TAB_SCREENSHOTS+'/tools-gradient.png'});
    }
    // Leave the group expanded, then reopen Tools without restoring it.
    await closeTools();await act(tools);
    a.equal(await top.getAttribute('aria-expanded'),'false');a(!await assistant.isVisible()&&!await toolsLab.isVisible());
    a(!await dialog.isVisible());
    if(view==='2d'){
     await act(p.locator('#btg-pool-start'));
     await p.waitForFunction(()=>billiardsLearningPanel.getState().mode==='full');
     await closeTools();await p.waitForFunction(()=>billiardsLearningPanel.getState().mode==='mini');
     const topic=await p.evaluate(()=>billiardsPoolGuide.getState().topicId);
     await act(tools);a.equal(await mode(),'mini');a.equal(await top.getAttribute('aria-expanded'),'false');
     await act(top);await act(assistant);await p.waitForFunction(()=>billiardsLearningPanel.getState().mode==='full');
     a.equal(await p.evaluate(()=>billiardsPoolGuide.getState().topicId),topic);
     await closeTools();await p.waitForFunction(()=>billiardsLearningPanel.getState().mode==='mini');await act(p.locator('#learningClose'));
    }
    if(!await isToolsOpen())await act(tools);
    await act(top);await act(toolsLab);await dialog.waitFor();
    a(await dialog.isVisible());
    await act(dialog.getByRole('button',{name:'Browse all drills'}));
    await dialog.getByRole('searchbox').fill('#205');await act(dialog.locator('.drillResult'));
    await dialog.locator('canvas[data-ball-count="3"]').waitFor();
    await act(dialog.getByRole('button',{name:'Send to Trainer Table'}));await dialog.waitFor({state:'hidden'});
    a.equal(await p.evaluate(()=>billiardsTourBridge.lessonFrame().number),205);
    a.equal(await p.evaluate(()=>Billiards3D.active),view==='3d');
    a(!await isToolsOpen());
    await act(experience);await picker.waitFor();
    a.equal(await picker.getByRole('button',{name:'Learning Lab',exact:true}).count(),0);
    a.deepEqual(await picker.getByRole('link').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label'))),['Open Zen','Open Play','Open Home']);
    await act(experience);await picker.waitFor({state:'hidden'});
   }
   a.deepEqual(errors,[]);
   console.log(width+'×'+height+': '+count+' nested tabs match the gradient in 2D and 3D, Learning stays closed, audio docking and explicit Lab handoffs passed');
   await c.close();
  }
 }finally{await browser?.close();server?.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
