'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{createHost}=require('./server.cjs');
(async()=>{
 const service=createHost({port:0,bind:'127.0.0.1',addressProvider:()=>['127.0.0.1']}),{port,hostUrl}=await service.listen(),base='http://127.0.0.1:'+port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']}),errors=[];
 async function observeAudio(p){await p.addInitScript(()=>{window.spoken=[];window.speechEvents=[];window.audioFailures=[];document.addEventListener('billiards-audio-error',e=>window.audioFailures.push(e.detail));let recorded;Object.defineProperty(window,'BilliardsAudio',{get:()=>recorded,set(api){recorded=api;const speak=api.speak;api.speak=(ids,done)=>{const event={ids:[...ids],start:Date.now()};window.spoken.push([...ids]);window.speechEvents.push(event);return speak(ids,()=>{event.end=Date.now();done?.();});};}});Object.defineProperty(window,'speechSynthesis',{value:{cancel(){},speak(){throw Error('Device TTS must never be used for Chase calls');}}});});}
 const api=async()=>fetch(base+'/api/host',{headers:{Authorization:'Bearer '+service.hostToken}}).then(r=>r.json());
 try{
  const host=await browser.newPage({viewport:{width:1366,height:936},serviceWorkers:'block'});host.on('pageerror',e=>errors.push(e.message));
  await host.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
  await observeAudio(host);await host.goto(hostUrl);await host.locator('[data-game=poker]').click();await host.locator('#playSetupNames').fill('Jeff, Cindy');await host.getByRole('button',{name:'Rack them up',exact:true}).click();
  const c1=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'}),c2=await browser.newContext({viewport:{width:412,height:915},hasTouch:true,serviceWorkers:'block'});
  const p1=await c1.newPage(),p2=await c2.newPage();for(const p of [p1,p2]){p.on('pageerror',e=>errors.push(e.message));await observeAudio(p);}
  const invite=(await api()).invite;
  for(const [p,name]of [[p1,'Jeff'],[p2,'Cindy']]){await p.goto(base+'/join#invite='+invite);await p.getByLabel('Your name',{exact:true}).fill(name);await p.getByRole('button',{name:'Join table',exact:true}).click();await p.getByRole('heading',{name:'Waiting for your host',exact:true}).waitFor();assert.equal(await p.locator('#private').isVisible(),false);}
  await host.locator('.play-footer nav').getByRole('button',{name:'Cue Play',exact:true}).click();
  await host.getByRole('button',{name:'Share nearby',exact:true}).click();
  await host.locator('#localQR').waitFor({state:'visible'});
  for(const [name,seat]of [['Jeff','0'],['Cindy','1']]){const row=host.locator('.local-member').filter({has:host.locator('strong').filter({hasText:new RegExp('^'+name+' ·')})});await row.getByRole('combobox').selectOption(seat);await row.getByRole('button',{name:'Approve player',exact:true}).click();}
  for(const p of [p1,p2])await p.locator('#gameName').waitFor({state:'visible'});
  await host.getByRole('dialog',{name:'Local share',exact:true}).getByRole('button',{name:'Back to table',exact:true}).click();await host.getByRole('button',{name:'Resume game',exact:true}).click();
  await host.locator('#playAudio').click();
  await p1.getByRole('button',{name:'Enable turn alerts',exact:true}).click();
  await p2.getByRole('button',{name:'Enable turn alerts',exact:true}).click();
  for(const p of [host,p1,p2])await p.waitForFunction(()=>window.speechEvents.some(e=>e.end));
  const greetings=(await Promise.all([host,p1,p2].map(p=>p.evaluate(()=>window.speechEvents[0])))).sort((a,b)=>a.start-b.start);
  for(let i=1;i<greetings.length;i++)assert(greetings[i].start-greetings[i-1].end>=750,'Host and player voices finish and leave a gap before another device speaks');
  await host.getByRole('button',{name:'Table ready · Break next',exact:true}).click();await host.getByRole('button',{name:'Ball made',exact:true}).click();
  await p1.getByRole('button',{name:'Show my private view',exact:true}).click();await p1.locator('#private button').first().waitFor();const choice=await p1.locator('#private button').first().innerText();
  await p2.getByRole('button',{name:'Show my private view',exact:true}).click();assert.equal(await p2.locator('#private button').count(),0,'Another player gets no pending cards or choices');
  await p1.locator('#private button').first().click();await host.getByRole('status').filter({hasText:'Cindy'}).waitFor();await p1.locator('#private .card').waitFor();assert.equal(await p1.locator('#private .card').innerText(),choice);assert.equal(await p2.locator('#private .card').count(),0);
  await host.waitForFunction(()=>window.speechEvents.some(e=>e.ids.includes('player-2')&&e.end));await p2.waitForFunction(()=>window.spoken.some(ids=>ids.includes('player-2')&&ids.some(id=>id.startsWith('turn-'))));assert(await p2.evaluate(()=>window.spoken.some(ids=>ids.some(id=>id.startsWith('turn-')))));
  for(const p of [host,p1,p2])assert(!(await p.evaluate(()=>JSON.stringify(window.spoken))).match(/Jeff|Cindy/),'Recorded audio uses seat numbers, never player names');
  await host.getByRole('button',{name:'Undo Shot',exact:true}).click();await p1.locator('#private button').first().waitFor();assert.equal(await p1.locator('#private button').count(),2,'Host Undo restores pending card choice');
  await p1.reload();await p1.locator('#gameName').waitFor({state:'visible'});assert.equal(await p1.locator('#private').isVisible(),false,'Reload keeps private information hidden');
  assert(await p1.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert(await p2.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await host.screenshot({path:process.env.LOCAL_HOST_SCREENSHOT||require('node:path').join(require('node:os').tmpdir(),'local-play-host.png')});await p1.screenshot({path:require('node:path').join(require('node:os').tmpdir(),'local-play-player.png')});
  for(const p of [host,p1,p2])assert.deepEqual(await p.evaluate(()=>window.audioFailures),[],'Recorded MP3s decode and play without fallback or playback errors');
  assert.deepEqual(errors,[]);console.log('Local Play browser flow passed: isolated player tabs, approval, private choice, private data isolation, host and player speech sequencing, spoken turn event, Undo, reconnect, no external requests, and phone layout.');
 }finally{await browser.close();service.server.closeAllConnections();await new Promise(r=>service.server.close(r));}
})().catch(err=>{console.error(err);process.exitCode=1;});
