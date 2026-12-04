const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const origin='http://127.0.0.1:8962';
(async()=>{
 const server=spawn(process.execPath,['tests/range-server.cjs','8962']);let browser;
 try{
  await new Promise((ok,fail)=>{server.stdout.once('data',ok);server.once('error',fail);});
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']});
  const rows=[];
  for(const [platform,width,height] of [['Windows',1920,1080],['Android',1280,800],['Web',1920,1080]]){
   const context=await browser.newContext({viewport:{width,height},screen:{width,height},serviceWorkers:'block',hasTouch:platform==='Android',reducedMotion:'reduce'});
   await context.addInitScript(platform=>{
    Element.prototype.requestFullscreen=()=>Promise.reject(Error('Fixed audit viewport'));
    window.__auditMessages=[];
    if(!localStorage.getItem('legacy-shot-chances-test')){
     localStorage.setItem('billiards.preferences.v1',JSON.stringify({showPocketChances:true}));
     localStorage.setItem('legacy-shot-chances-test','1');
    }
    const reply=()=>window.dispatchEvent(new CustomEvent('billiards:content-update',{detail:{state:'current'}}));
    if(platform==='Windows'){
     Object.assign(window,{BilliardsBundledWindows:true,BilliardsContentUpdateProtocol:1,BilliardsWindowsHostAvailable:true,BilliardsWindowsCanMinimize:true,BilliardsWindowsFullscreen:true,BilliardsWindowsAppVersion:'4.12.2',BilliardsSharedCueChat:true});
     window.chrome={...window.chrome,webview:{postMessage(message){__auditMessages.push(message);if(message.type?.startsWith('content-update'))setTimeout(reply,0);}}};
     window.TrainerChasePreview={postMessage(action){if(action==='open')window.chrome.webview.postMessage({type:'cue-chat-open'});}};
    }
    if(platform==='Android'){
     Object.assign(window,{BilliardsBundledAndroid:true,BilliardsContentUpdateProtocol:1,BilliardsSharedCueChat:true,
       BilliardsAndroid:{installedAppVersion(){return '4.12.1299';},contentUpdateStatus(){return '{"state":"current"}';},checkContentUpdates(force){__auditMessages.push({type:'content-update-check',force});setTimeout(reply,0);}},
       TrainerChasePreview:{postMessage(message){__auditMessages.push(message);}}});
    }
   },platform);
   const p=await context.newPage();p.setDefaultTimeout(12000);const pageErrors=[];p.on('pageerror',e=>pageErrors.push(e.message));
   const frames=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const go=async(path,ready)=>{await p.goto(origin+path,{waitUntil:'domcontentloaded'});await p.waitForFunction(ready);await frames();};
   const clickable=sel=>p.evaluate(sel=>{const e=document.querySelector(sel);if(!e)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));},sel);
   const diagnostics=sel=>p.evaluate(sel=>{const e=document.querySelector(sel), r=e.getBoundingClientRect(), hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {body:document.body.className,rect:[r.x,r.y,r.width,r.height],hit:hit?.outerHTML.slice(0,190),scroll:panel.scrollTop};},sel);
   await go('/play.html',()=>!!document.querySelector('.play-home-footer')&&!!window.BilliardsAppUpdates);
   const play={update:await p.locator('.play-updates').allTextContents()};
   const native=platform!=='Web';
   const opened=()=>p.evaluate(()=>__auditMessages.some(m=>m==='open'||m.type==='cue-chat-open'));
   assert.equal(await p.locator('.play-home-companion,.play-companion-link').count(),0);
   assert.equal(await p.locator('[aria-label="Cue Chat"],#playTools,.play-tools-dialog').count(),0);
   await p.locator('.play-home-clock').click();await p.locator('.sc-layout').waitFor();
   await p.locator('.sc-navigation .sc-back').click();await p.locator('.play-home-clock').waitFor();
   assert.equal(await p.evaluate(()=>typeof window.billiardsNativeVoice==='undefined'&&typeof window.billiardsNativeButton==='undefined'),true);
   assert(!(await opened()),platform+' Play never sends a Cue Chat launch');
   await go('/?train=1',()=>!!window.billiardsMenuReady&&!!window.billiardsWorkspaceSync&&!!window.BilliardsAppUpdates);
   const title=await clickable('#cue-chat-trainer-wordmark')||await p.locator('#cue-chat-trainer-wordmark').isVisible();
   const cue=await clickable('#cue-chat-launch');
   const updateClosed=await clickable('#trainerUpdateCheck');
   const send=await clickable('#cue-trainer-picker > summary');
   assert.equal(cue,false);assert.equal(await p.locator('#cue-chat-launch').count(),0);
   assert.equal(send,true);assert.equal(title,true);
   assert.equal(await p.locator('#showPocketChances').isChecked(),false,'old defaults do not opt in');
   const views=[];
   async function inspect(name){
    assert.equal(await p.locator('#cue-chat-launch').count(),0);
    await p.locator('#btZenLauncher .experience-toggle').click();
    assert.equal(await p.getByRole('navigation',{name:'Experiences'}).getByText('Cue Chat',{exact:true}).count(),0);
    await p.keyboard.press('Escape');
    const dock=p.locator('#workspace-picker > summary');
    await dock.click();await p.waitForFunction(()=>document.querySelector('#workspace-picker').open);
    await frames();
    const groups=[];
    for(const key of ['setup','view','motion','follow']){
     const target='#workspace-'+key+' > summary';
     assert(await clickable(target),platform+' '+name+' picker '+key);
     groups.push(await p.locator(target).innerText());
    }
    await p.locator('#workspace-view > summary').click();await frames();
    assert(await clickable('#workspaceFit')||name==='3D',platform+' fit table reachable in 2D');
    await p.keyboard.press('Escape');
    let sendChoices=[];
    if(send){
     await p.locator('#cue-trainer-picker > summary').click();
     await p.waitForFunction(()=>document.querySelector('#cue-trainer-picker').open);
     sendChoices=await p.locator('#cue-trainer-fan button').allTextContents();
     await p.keyboard.press('Escape');
    }
    await p.locator('#phoneControls').click();await frames();
    const updatesInsideTools=await p.waitForFunction(()=>{
     const e=document.getElementById('trainerUpdateCheck'),r=e.getBoundingClientRect();
     return r.width>0&&r.height>0&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    },{},{timeout:2500}).then(()=>true,()=>false);
    assert(updatesInsideTools,platform+' '+name+' Updates click is not covered '+JSON.stringify(updatesInsideTools?null:await diagnostics('#trainerUpdateCheck')));
    for(const selector of ['#btg-pool-start','#btg-pool-guide'])
     assert(await clickable(selector),platform+' '+name+' '+selector+' is not covered');
    assert.deepEqual(sendChoices,['Layout','Shot Map','Video frame','Record shot']);
    let requestProved=false, updateHit=null;
    if(updatesInsideTools){
     await p.locator('#trainerUpdateCheck').click();
     if(platform!=='Web'){
      await p.waitForFunction(()=>__auditMessages.some(x=>x.type==='content-update-check'&&x.force));
      await p.waitForFunction(()=>document.querySelector('#appUpdateNotice')?.innerText.includes('Your offline content is up to date'));
      requestProved=true;
     }
     if(await p.locator('#appUpdateNotice .appUpdateClose').isVisible())await p.locator('#appUpdateNotice .appUpdateClose').click();
    }else updateHit=await diagnostics('#trainerUpdateCheck');
    views.push({name,groups,sendChoices,updatesInsideTools,updateHit,updatesForwardedToHostFixture:requestProved,appInfoWired:await p.locator('#trainerAppInfo').evaluate(e=>!e.hidden&&typeof e.onclick==='function')});
    await p.locator('#phoneControls').click();
   }
   await inspect('2D');
   await p.evaluate(()=>{const snap=billiardsTourBridge.capture();Object.assign(snap.state,{view:'2d',tableL:2.54,tableW:1.27,allowMissingCueBall:false,balls:[{id:0,n:'CB',x:.7,y:.5,active:true},{id:1,n:'1',x:1.3,y:.55,active:true},{id:2,n:'2',x:1.8,y:.7,active:true}]});billiardsTourBridge.restore(snap);});
   await p.locator('#table3DToggle').click();
   await p.waitForFunction(()=>Billiards3D.active&&!Billiards3D.camera().transitioning&&Billiards3D.renderedBalls().length===3,{},{timeout:25000});
   const renderedBalls=await p.evaluate(()=>Billiards3D.renderedBalls().map(b=>b.id));
   await inspect('3D');
   if(platform==='Web'){
    const chance=p.locator('#showPocketChances');
    await chance.evaluate(e=>e.click());
    const reloadTrainer=async()=>{
     // A software-rendered 3D Web reload can exceed the interaction timeout
     // on a shared runner. Keep the separate Trainer-ready assertion below.
     await p.reload({waitUntil:'domcontentloaded',timeout:45000});
     await p.waitForFunction(()=>window.billiardsMenuReady);
    };
    await reloadTrainer();assert(await chance.isChecked());
    await chance.evaluate(e=>e.click());
    const old=await p.evaluate(()=>{const f=billiardsTourBridge.exportFile();f.kind='session';f.state={...billiardsTourBridge.capture().state,showPocketChances:true};return f;});
    await p.locator('#trainerLayoutFileInput').setInputFiles({name:'old.billiards.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(old))});
    await p.waitForFunction(()=>document.getElementById('toast')?.textContent.includes('Session resumed'));
    assert.equal(await chance.isChecked(),false,'opening an earlier session must not re-enable chances');
    await reloadTrainer();assert.equal(await chance.isChecked(),false);
   }
   if(platform==='Windows'){
    await p.evaluate(()=>trainerAppInfo.click());
    assert.match(await p.locator('#trainerVersionReport').inputValue(),/Installed app version: 4\.12\.2/);
   }
   assert.deepEqual(pageErrors,[]);
   rows.push({platform,viewport:[width,height],play,trainer:{centeredTitle:title,cueChat:cue,sendToTrainer:send,updatesOutsideTools:updateClosed,renderedBalls,views},pageErrors});
   console.log(JSON.stringify(rows.at(-1)));
   await context.close();
  }

 }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
