const {chromium}=require('playwright');
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{readFile}=require('node:fs/promises');
(async()=>{
 const server=spawn(process.execPath,['tests/range-server.cjs','8961']);let browser;
 try{
  await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);});
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const page=await browser.newPage({viewport:{width:1280,height:800},serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  page.on('console',m=>{if(m.type()==='error')console.error(m.text());});
  await page.goto('http://127.0.0.1:8961/?train=1');
  await page.waitForFunction(()=>window.billiardsMenuReady&&window.billiardsTourBridge);
  const overlayStats=()=>page.evaluate(()=>{
   const three=Billiards3D.active;
   if(three)Billiards3D.renderSnapshot();
   const canvas=document.getElementById(three?'table3DCanvas':'canvas'),scratch=document.createElement('canvas');
   scratch.width=canvas.width;scratch.height=canvas.height;
   const ctx=scratch.getContext('2d');ctx.drawImage(canvas,0,0);const p=ctx.getImageData(0,0,scratch.width,scratch.height).data;
   function count(r,g,b){let n=0;for(let i=0;i<p.length;i+=4){if(Math.abs(r-p[i])<4&&Math.abs(g-p[i+1])<4&&Math.abs(b-p[i+2])<4)n++;}return n;}
   return {cue:count(83,240,128),six:count(25,137,82),white:count(248,247,240),alpha:p[3],width:canvas.width,height:canvas.height};
  });
  const frames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));

  const pick=page.locator('#cue-trainer-picker > summary');
  const map=page.locator('#trainerShotMap');
  const savedDownload=async filename=>readFile(await (await page.waitForEvent('download',{predicate:d=>d.suggestedFilename()===filename})).path());
  const pngSize=buffer=>{
   assert.equal(buffer.subarray(1,4).toString(),'PNG');
   return [buffer.readUInt32BE(16),buffer.readUInt32BE(20)];
  };
  const scope=page.locator('#shotMapShot'),balls=page.locator('#shotMapBall');
  const setup=state=>page.evaluate(state=>{
   const saved=billiardsTourBridge.capture();
   Object.assign(saved.state,state);billiardsTourBridge.restore(saved);
  },state);
  const active=(id,x,y)=>({id,n:id?String(id):'CB',x,y,active:true});
  await setup({tableType:'pool',ballSet:'classic',poolBallSet:'classic',tableL:2.54,tableW:1.27,ballR:.028575,
    setupMode:'custom',guidanceMode:'off',speed:1.85,sideSpin:0,follow:-.18,freeAim:{x:1.27,y:0},
    balls:[active(0,1.27,.76),active(6,1.27,.26),active(14,1.27,1.01),active(8,1.95,.67)]});
  const choose=async index=>{await pick.click();await page.locator('#cue-trainer-fan button').nth(index).click();};
  const tools=page.locator('#phoneControls');
  const open=async()=>{await choose(1);await map.waitFor();};
  const close=async()=>{if(await tools.getAttribute('aria-expanded')==='true')await tools.click();};
  // Full-width 3D keeps thin texture colors out of minification while we
  // compare exact raster values. Drawer geometry has its own assertions.
  const fullOverlayStats=async()=>{
   await close();await frames();
   const stats=await overlayStats();
   await tools.click();await frames();
   return stats;
  };
  const docked=page=>page.evaluate(()=>{
   const board=document.getElementById('stageWrap').getBoundingClientRect(),drawer=document.getElementById('panel').getBoundingClientRect();
   return board.width>150&&board.height>40&&board.right<drawer.left;
  });
  const captureControls=async (page,touch=false)=>{
   const capture=page.locator('#captureSection > .sectionToggle');
   if(await capture.getAttribute('aria-expanded')!=='true'){if(touch)await capture.tap();else await capture.click();}
   const shape=await page.evaluate(()=>['menuShotMap','menuPhoto','menuVideo','menuAudio'].map(id=>{
    const summary=document.getElementById(id).firstElementChild,s=getComputedStyle(summary),r=summary.getBoundingClientRect();
    return [r.left,r.width,r.height,s.backgroundColor,getComputedStyle(summary,'::after').content];
   }));
   assert(shape[0][1]>200&&shape[0][2]>=44);
   assert(shape.every(row=>JSON.stringify(row)===JSON.stringify(shape[0])),'Capture rows match in width, height, color and chevron: '+JSON.stringify(shape));
  };
  const read=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('billiards.trainer.shotMap.v1')||'null'));
  const shoot=async()=>{await page.evaluate(()=>document.getElementById('animate').click());
   await page.waitForFunction(()=>billiardsPlayback.state().running);
   // Software WebGL can render the finish hold below real time. Advance the
   // actual simulated shot through the same public controls as the Spin Lab.
   await page.evaluate(()=>{
    const p=billiardsPlayback.state();
    if(Billiards3D.active&&p.running){
     billiardsPlayback.step(Math.ceil((p.duration-Math.max(0,p.visualTime))*30/p.speed)+1);
     billiardsPlayback.pause();
    }
   });
   try{await page.waitForFunction(()=>!billiardsPlayback.state().running,null,{timeout:25000});}
   catch(error){throw new Error('Shot playback did not finish: '+JSON.stringify(await page.evaluate(()=>billiardsPlayback.state())),{cause:error});}};
  await open();
  assert.deepEqual(await page.locator('#cue-trainer-fan button').allTextContents(),['Layout','Shot Map','Video frame','Record shot']);
  assert((await map.boundingBox()).x>640,'panel should dock at right');
  assert.equal(await page.locator('#shotMapImageSource').innerText(),'Current ball positions');
  assert(await page.locator('#shotMapSave').isDisabled());
  await page.locator('#shotMapName').fill('Opening reference');
  const referenceDownload=savedDownload('Opening reference.png');
  await page.locator('#shotMapSaveImage').click();
  const openingPNG=await referenceDownload;
  const plainSize=pngSize(openingPNG);
  assert(plainSize[0]>450&&plainSize[1]>220);

  await map.getByRole('button',{name:'Start session',exact:true}).click();await close();await map.waitFor({state:'hidden'});
  const firstDiamonds=await page.evaluate(()=>billiardsTourBridge.strokeSnapshot(1).diamonds);
  await shoot();
  let data=await read();assert.equal(data.shots.length,1);
  assert.equal(data.shots[0].stroke.diamonds,firstDiamonds);
  const [cue,six]=[0,6].map(id=>data.shots[0].routes.find(r=>r.id===id));
  assert.deepEqual(six.points[0],[1.27,.26]);assert.equal(six.pocket,'TM');assert(six.points.at(-1)[1]<0);
  assert(cue.distance>0);assert(!data.shots[0].routes.some(r=>r.id===14));
  assert.deepEqual(data.shots[0].layouts.start.layout.balls.map(b=>[b.id,b.x,b.y]),[[0,1.27,.76],[6,1.27,.26],[14,1.27,1.01],[8,1.95,.67]]);
  // Minimal guides still draw a live aim line; move it away from the recorded path.
  await setup({freeAim:{x:2.31,y:.82}});
  await open();await frames();
  const visible2d=await overlayStats();
  await page.locator('#shotMapObjectOnly').check();await frames();
  const objectOnly2d=await overlayStats();
  assert(visible2d.cue>objectOnly2d.cue+5&&objectOnly2d.six>5,JSON.stringify({visible2d,objectOnly2d}));
  assert.equal(await page.evaluate(()=>billiardsTourBridge.capture().state.balls.some(b=>b.id===0)),true);
  await page.locator('#shotMapObjectOnly').uncheck();
  assert.equal(await page.locator('#shotMapImageSource').innerText(),'Opening layout before shot 1');
  await page.locator('#shotMapName').fill('Before shot restored');
  const beforeDownloads=['1 Setup','2 Pocket Paths','3 Cue Ball Path'].map(x=>savedDownload('Before shot restored - '+x+'.png'));
  await page.locator('#shotMapSaveImage').click();
  const [beforePNG,...otherPNGs]=await Promise.all(beforeDownloads);
  assert(otherPNGs.every(p=>!p.equals(beforePNG)));
  assert(beforePNG.equals(openingPNG),'the image of the completed session must restore the exact pre-shot 2D picture');
  await close();
  await page.evaluate(()=>document.getElementById('undoShot').click());
  assert.equal((await read()).shots[0].undone,true);
  await page.evaluate(()=>document.getElementById('redoShot').click());
  assert.equal((await read()).shots[0].undone,false);
  const current=await page.evaluate(()=>billiardsTourBridge.capture().state.balls);
  await setup({speed:1.92,follow:.12,sideSpin:0,freeAim:{x:1.27,y:1.27},
   balls:current.map(b=>b.id===0?{...b,x:1.27,y:.44}:b)});
  await page.locator('#table3DToggle').click();await page.waitForFunction(()=>Billiards3D.active);
  await shoot();
  assert(await page.evaluate(()=>Object.values(Billiards3D.camera().target).every(Number.isFinite)));
  data=await read();assert.equal(data.shots.length,2);
  const stripe=data.shots[1].routes.find(r=>r.id===14);
  assert.deepEqual(stripe.points[0],[1.27,1.01]);assert.equal(stripe.pocket,'BM');assert(stripe.points.at(-1)[1]>1.27);
  assert.deepEqual(data.shots[1].routes.find(r=>r.id===0).points[0],[1.27,.44]);
  await open();
  assert.match(await page.locator('#shotMapStatus').innerText(),/Recording · 2 shots · 2 pocketed/);
  const stored=data.shots.flatMap(s=>s.routes).reduce((a,r)=>a+r.distance,0);
  assert.equal(await page.locator('#shotMapTotal').innerText(),(stored/.3048).toFixed(1)+' ft / '+stored.toFixed(2)+' m');
  assert.equal(await page.locator('#shotMapTable').count(),0);
  assert.equal(await page.locator('dialog[open]').count(),0);
  const bounds=await map.boundingBox();
  assert(bounds.width<400&&bounds.y>0);
  await frames();
  const visible3d=await fullOverlayStats();
  await page.locator('#shotMapObjectOnly').check();await frames();
  const nonCue3d=await fullOverlayStats();
  assert(visible3d.cue>nonCue3d.cue+5&&nonCue3d.six>5,JSON.stringify({visible3d,nonCue3d}));
  assert.equal(await page.evaluate(()=>Billiards3D.renderedBalls().some(b=>b.id===0)),true);
  await scope.selectOption('1');
  await balls.selectOption('classic:14');await frames();
  const stripeOnly=await fullOverlayStats();
  await page.locator('#shotMapVisible').uncheck();await frames();
  const hidden=await fullOverlayStats();
  assert(stripeOnly.six>hidden.six+5&&stripeOnly.white>hidden.white,JSON.stringify({stripeOnly,hidden}));
  await page.locator('#shotMapVisible').check();
  await scope.selectOption('all');await balls.selectOption('');
  if(process.env.SHOT_MAP_SCREENSHOT)await page.screenshot({path:process.env.SHOT_MAP_SCREENSHOT});
  console.log('Verified live cue and object trace pixels in both table engines.');
  await map.getByRole('button',{name:'Runout Report',exact:true}).click();
  const rows=map.locator('#shotMapReportLines tr');
  assert.equal(await rows.count(),2);
  assert.deepEqual(await rows.locator('th').allTextContents(),['1','2']);
  assert.equal(await rows.nth(0).locator('.shotMapOutcome[data-pocket="2"] img').first().getAttribute('alt'),'Ball 6');
  assert.equal(await rows.nth(1).locator('.shotMapOutcome[data-pocket="5"] img').first().getAttribute('alt'),'Ball 14');
  assert.match(await rows.nth(0).textContent(),/P2.*1.85.*D 18%/);
  assert.match(await rows.nth(1).textContent(),/P5.*1.92.*F 12%/);
  assert.deepEqual(await rows.locator('.shotMapDiamond').allTextContents(),data.shots.map(s=>'♦ '+s.stroke.diamonds.toFixed(1)));
  const upgrades=await page.locator('#shotMapReportGrid').evaluate(grid=>{
   const header=grid.querySelector('thead th'),ball=grid.querySelector('.shotMapOutcome img'),badge=grid.querySelector('.shotMapTip');
   return [parseFloat(getComputedStyle(header).fontSize),ball.offsetWidth,badge.offsetWidth];
  });
  assert(upgrades[0]>=15&&upgrades[1]>=32&&upgrades[2]>=36,JSON.stringify(upgrades));
  const legacyDiamonds=await page.evaluate(shots=>shots.map(shot=>{
   delete shot.stroke.diamonds;return BilliardsShotMap.report([shot])[0].diamonds;
  }),data.shots);
  assert.deepEqual(legacyDiamonds,data.shots.map(s=>s.stroke.diamonds),'Legacy maps recover the same numbers from their saved calibration');
  assert.deepEqual(await rows.locator('canvas.shotMapTip').evaluateAll(es=>es.map(e=>[Number(e.dataset.side),Number(e.dataset.follow)])),
    data.shots.map(s=>[s.stroke.tip.sideR,s.stroke.tip.followR]));
  const styling=await rows.evaluateAll(es=>es.map(e=>[getComputedStyle(e).backgroundColor,getComputedStyle(e.cells[1]).borderLeftStyle]));
  assert.notEqual(styling[0][0],styling[1][0]);assert(styling.every(s=>s[1]==='solid'));
  if(process.env.SHOT_MAP_REPORT_SCREENSHOT)await page.screenshot({path:process.env.SHOT_MAP_REPORT_SCREENSHOT});
  await map.getByRole('button',{name:'Runout Report',exact:true}).click();
  await map.getByRole('button',{name:'Stop session',exact:true}).click();
  assert.equal((await read()).active,false);
  await scope.selectOption('1');
  assert.equal(await page.locator('#shotMapImageSource').innerText(),'Before shot 2');
  await page.locator('#shotMapFraming').selectOption('stroke-current');
  await page.locator('#shotMapName').fill('Lesson 08 Position Play');
  const dataName='Lesson 08 Position Play.shot-map.billiards.json';
  const beforeSave=await page.evaluate(()=>({balls:billiardsTourBridge.capture().state.balls,view:BilliardsClipView.captureView()}));
  const imageDownloads=['1 Setup','2 Pocket Paths','3 Cue Ball Path'].map(x=>savedDownload('Lesson 08 Position Play - Shot 2 - '+x+'.png'));
  const dataDownload=savedDownload(dataName);
  await page.locator('#shotMapSave').click();
  const [dataBuffer,...images]=await Promise.all([dataDownload,...imageDownloads]);
  const infoSize=pngSize(images[0]);
  assert(images.every(p=>pngSize(p).join()===infoSize.join()));
  const statsFor=buffer=>page.evaluate(async encoded=>{
   const bytes=Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0)),bmp=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
   const canvas=document.createElement('canvas');canvas.width=bmp.width;canvas.height=bmp.height;
   const c=canvas.getContext('2d');c.drawImage(bmp,0,0);
   const p=c.getImageData(0,0,bmp.width,bmp.height).data;
   let cue=0,chart=0,power=0,headerWidth=0,headerLine=0;
   for(let i=0;i<p.length;i+=4){
    if(i&&i/4%bmp.width===0){headerWidth=Math.max(headerWidth,headerLine);headerLine=0;}
    if(Math.abs(p[i]-83)<4&&Math.abs(p[i+1]-240)<4&&Math.abs(p[i+2]-128)<4)cue++;
    if(p[i]===40&&p[i+1]===72&&p[i+2]===88){chart++;headerLine++;}
    if(p[i]===129&&p[i+1]===218&&p[i+2]===255)power++;
   }
   return {cue,chart,power,headerWidth};
  },buffer.toString('base64'));
  const [plain,pockets,withCue]=await Promise.all(images.map(statsFor));
  // Compare bytes inside the table capture, where perspective can blend a
  // thin stripe into different RGB values at compact drawer widths.
  const pocketDelta=await page.evaluate(async encoded=>{
   const render=async raw=>{
    const bytes=Uint8Array.from(atob(raw),c=>c.charCodeAt(0));
    const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
    const c=document.createElement('canvas');c.width=bitmap.width-370;c.height=bitmap.height;
    const ctx=c.getContext('2d');ctx.drawImage(bitmap,0,0);bitmap.close();
    return ctx.getImageData(0,0,c.width,c.height).data;
   };
   const [a,b]=await Promise.all(encoded.map(render));let changed=0;
   for(let i=0;i<a.length;i+=4)if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>15)changed++;
   return changed;
  },images.slice(0,2).map(p=>p.toString('base64')));
  assert(infoSize[0]>plainSize[0]&&plain.chart>200&&pocketDelta>40&&pockets.cue===plain.cue&&withCue.cue>pockets.cue+5,
    JSON.stringify({infoSize,plainSize,plain,pockets,withCue}));
  assert(plain.power>5&&plain.headerWidth>340&&plain.headerWidth<=370,JSON.stringify(plain));
  assert.deepEqual(await page.evaluate(()=>({balls:billiardsTourBridge.capture().state.balls,view:BilliardsClipView.captureView()})),beforeSave);
  if(process.env.SHOT_MAP_EXPORT_STILL)await require('node:fs/promises').writeFile(process.env.SHOT_MAP_EXPORT_STILL,images[2]);
  console.log('Verified the three PNGs separately, the 3D report panel, and the unchanged live layout and camera.');
  await scope.selectOption('all');
  const text=dataBuffer.toString('utf8'),saved=JSON.parse(text);
  assert.equal(saved.name,'Lesson 08 Position Play');assert.equal(saved.objectOnly,true);
  assert.deepEqual(saved.shots[0].layouts.start.layout.balls.map(b=>b.id),[0,6,14,8]);
  assert.equal(saved.shots[1].layouts.start.state.speed,1.92);
  assert.deepEqual(saved.report.filter(row=>row.outcomes.some(o=>o.id===6&&o.pocket===2)).map(row=>row.shot),[1]);
  assert.deepEqual(saved.report.map(row=>row.tip),data.shots.map(s=>s.stroke.tip));
  assert.deepEqual(saved.report.map(row=>row.diamonds),data.shots.map(s=>s.stroke.diamonds));
  assert.deepEqual(saved.shots.map(s=>s.stroke.diamonds),data.shots.map(s=>s.stroke.diamonds));
  await page.waitForFunction(()=>document.getElementById('shotMapNote').textContent.includes('Available under saved maps'));
  await page.locator('#shotMapStartLayout').click();
  const positions=()=>page.evaluate(()=>billiardsTourBridge.capture().state.balls.map(b=>[b.id,b.x,b.y]));
  const coords=d=>d.layout.balls.map(b=>[b.id,b.x,b.y]);
  assert.deepEqual(await positions(),coords(saved.shots[0].layouts.start));
  await page.locator('#shotMapEndLayout').click();
  assert.deepEqual(await positions(),coords(saved.shots[1].layouts.end));
  const hasMap=()=>page.evaluate(()=>!!BilliardsShotMap.overlay(billiardsShotMapBridge.table()));
  const clearTable=async()=>{
   const button=page.locator('#workspaceClearBalls');
   if(!await button.isVisible())await page.locator('#phoneTrayToggle').click();
   await button.click();
  };
  assert(await page.evaluate(()=>Billiards3D.active));
  assert(await hasMap());
  await close();
  await clearTable();
  await frames();
  assert.deepEqual(await positions(),[]);
  assert.equal(await hasMap(),false);
  assert.equal((await read()).shots.length,2);
  await open();await page.locator('#shotMapEndLayout').click();await close();
  // A short, known pot keeps this check focused on recording being stopped.
  await setup({speed:1.85,follow:0,sideSpin:0,freeAim:{x:1.27,y:0},balls:[active(0,1.27,.76),active(6,1.27,.26)]});
  await shoot();
  assert.equal((await read()).shots.length,2);
  await page.reload();await page.waitForFunction(()=>window.billiardsMenuReady);await open();
  assert.match(await page.locator('#shotMapStatus').innerText(),/Review · 2 shots/);
  await page.locator('#shotMapFiles > summary').click();
  await page.locator('#shotMapSaved').selectOption('lesson 08 position play');
  await page.locator('#shotMapOpenSaved').click();
  assert.deepEqual(await positions(),coords(saved.shots[0].layouts.start));
  assert(await page.locator('#shotMapObjectOnly').isChecked());
  await scope.selectOption('1');
  await page.locator('#shotMapStartLayout').click();
  assert.deepEqual(await positions(),coords(saved.shots[1].layouts.start));
  await page.locator('#shotMapFile').setInputFiles({name:dataName,mimeType:'application/json',buffer:Buffer.from(text)});
  await page.waitForFunction(()=>document.getElementById('shotMapNote').textContent.includes('with its starting layout'));
  assert.deepEqual(await positions(),coords(saved.shots[0].layouts.start));
  if(await page.evaluate(()=>Billiards3D.active))await page.locator('#table3DToggle').click();
  assert(await hasMap());
  await close();
  await clearTable();await frames();
  assert.deepEqual(await positions(),[]);assert.equal(await hasMap(),false);
  await open();
  assert.equal(await page.locator('#shotMapVisible').isChecked(),false);
  await page.locator('#shotMapVisible').check();assert(await hasMap());
  await clearTable();assert.equal(await hasMap(),false);
  await page.reload();await page.waitForFunction(()=>window.billiardsMenuReady);await open();
  assert.equal(await page.locator('#shotMapVisible').isChecked(),false);
  assert.equal((await read()).shots.length,2);
  await page.locator('#shotMapStartLayout').click();
  const ballsBeforeReset=await positions();
  await page.locator('#shotMapReset').click();
  assert.deepEqual(await positions(),ballsBeforeReset);
  assert.equal((await read()).shots.length,0);
  assert.equal((await read()).active,false);
  assert.equal(await hasMap(),false);
  assert.match(await page.locator('#shotMapStatus').innerText(),/Ready · 0 shots/);
  await page.locator('#shotMapFiles > summary').click();
  await page.locator('#shotMapSaved').selectOption('lesson 08 position play');
  await page.locator('#shotMapOpenSaved').click();
  assert.equal((await read()).shots.length,2);
  assert.deepEqual(await positions(),coords(saved.shots[0].layouts.start));
  await close();
  for(const three of [false,true]){
   if(await page.evaluate(()=>Billiards3D.active)!==three)await page.locator('#table3DToggle').click();
   await page.waitForFunction(enabled=>Billiards3D.active===enabled,three);
   await tools.click();
   await captureControls(page);
   const heading=page.locator('#menuShotMap > summary');
   if(!await heading.evaluate(e=>e.parentElement.open))await heading.click();await map.waitFor();
   assert(await page.getByRole('region',{name:'Shot Map',exact:true}).isVisible());
   assert.match(await page.locator('#shotMapStatus').innerText(),/Review · 2 shots/);
   assert.equal(await page.locator('#panel #menuShotMap #trainerShotMap').count(),1);
   assert.equal(await map.evaluate(e=>getComputedStyle(e).position),'static');
   assert.equal(await map.evaluate(e=>getComputedStyle(e).overflowY),'visible');
   assert.equal(await page.locator('#shotMapClose').count(),0);
   assert((await page.locator('#shotMapSaveImage').boundingBox()).height>=44);
   if(!(await page.locator('#shotMapReport').isVisible()))await page.locator('#shotMapReportView').click();
   assert(await page.locator('#shotMapReportGrid').evaluate(e=>e.scrollWidth===e.clientWidth),'Report fits drawer without side scrolling');
   await page.locator('#phonePanelScroll').press('End');
   const scroll=await page.locator('#panel').evaluate(e=>e.scrollTop);
   assert(scroll>0&&await page.locator('#panel').evaluate(e=>e.scrollTop>=e.scrollHeight-e.clientHeight-1));
   assert.equal(await page.evaluate(()=>window.scrollY),0);
   await close();await tools.click();
   assert.equal(await page.locator('#panel').evaluate(e=>e.scrollTop),scroll,'Tools remembers scroll position');
   assert(await page.locator('#menuShotMap[open] #shotMapReport').isVisible(),'Tools retains the disclosure and report');
   await heading.click();await map.waitFor({state:'hidden'});
   await close();await open();
   assert.equal(await page.locator('#panel #menuShotMap[open] #trainerShotMap').count(),1);
   assert(await docked(page),'The drawer does not overlap the table');
   for(const [index,section,target,control] of [
    [0,'savedSection','menuSavedLayouts','layoutSelect'],
    [2,'captureSection','menuVideoFrame','trainerVideoFrameControls'],
    [3,'captureSection','menuRecordShot','trainerClipArm']
   ]){
    await close();await choose(index);
    assert(await page.locator('#'+section+'.open #'+target+'[open] #'+control).isVisible());
    assert.equal(await page.locator('body > #trainerShotMap, .cue-frame-dialog, #layoutQuickPanel.open, dialog[open]').count(),0);
    await close();await tools.click();
    assert(await page.locator('#'+section+'.open #'+target+'[open] #'+control).isVisible());
   }
   console.log('Verified all four picker destinations, drawer memory, and no table overlap in '+(three?'3D':'2D')+'.');
   await close();
  }
  const mobile=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await mobile.addInitScript(()=>{
   window.__snapshots=[];
   window.BilliardsAndroid={
    saveTrainerExport(name,content){window.__snapshots.push({name,header:content.slice(0,30)});return name;},
    saveTrainerClip(){throw Error('This fixture does not save video clips');}
   };
  });
  await mobile.goto('http://127.0.0.1:8961/?train=1');
  await mobile.locator('#cue-trainer-picker > summary').tap();
  await mobile.locator('#cue-trainer-fan button').nth(1).tap();
  const mobileMap=mobile.locator('#trainerShotMap');
  await mobileMap.waitFor();
  const size=await mobileMap.evaluate(e=>[e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight]);
  assert(size[0]===size[1]&&await docked(mobile),JSON.stringify(size));
  assert(await mobileMap.getByRole('button',{name:'Start session',exact:true}).isVisible());
  assert((await mobileMap.boundingBox()).x>400,'mobile landscape also docks right');
  await mobile.locator('#shotMapSaveImage').tap();
  assert.deepEqual(await mobile.evaluate(()=>window.__snapshots.map(x=>[x.name,x.header.startsWith('data:image/png;base64,')])),[['Runout.png',true]]);
  await mobile.locator('#phoneControls').tap();
  await mobileMap.waitFor({state:'hidden'});
  await mobile.locator('#phoneControls').tap();
  await captureControls(mobile,true);
  await mobileMap.waitFor();
  assert(await mobileMap.evaluate(e=>e.clientWidth===e.scrollWidth&&e.closest('#panel').scrollHeight>e.closest('#panel').clientHeight));
  await mobile.locator('#shotMapSaveImage').tap();
  assert.deepEqual(await mobile.evaluate(()=>window.__snapshots.map(x=>x.name)),['Runout.png','Runout.png']);
  console.log('Verified matching landscape Capture rows, a scrollable Shot Map, and Android bridge image saves from both entry points.');
  await mobile.close();
  await open();
  await map.getByRole('button',{name:'New session',exact:true}).click();
  await setup({speed:2.8,follow:0,sideSpin:0,freeAim:{x:0,y:.64},balls:[active(0,.48,.64)]});
  await shoot();
  const railShot=(await read()).shots[0],path=railShot.routes[0];
  assert.equal(railShot.pockets.length,0);
  assert.equal(railShot.firstObjectId,null);
  assert(path.points.slice(1,-1).some(([x])=>Math.abs(x-.02858)<.000011),'the traced ball must meet the exact cushion plane');
  assert(path.distance>Math.abs(path.points.at(-1)[0]-path.points[0][0])+.2,'distance must include both sides of the rebound');
  const lastTable=await positions();
  await open();
  await page.locator('#shotMapReset').click();
  assert.equal((await read()).active,false);
  assert.equal((await read()).shots.length,0);
  assert.deepEqual(await positions(),lastTable);
  assert(await page.locator('#shotMapReset').isDisabled());
  await page.locator('#shotMapObjectOnly').uncheck();
  await page.locator('#shotMapSession').click();
  await page.evaluate(()=>{
   document.getElementById('fullRackSelect').value='rack9';
   document.getElementById('startFullRack').click();
   const saved=billiardsTourBridge.capture(),s=saved.state;
   Object.assign(s,{speed:3.8,follow:0,sideSpin:0,guidanceEnabled:false,freeAim:{x:s.tableL*.75,y:s.tableW*.5}});
   Object.assign(s.balls.find(b=>b.id===0),{x:s.tableL*.25,y:s.tableW*.5});
   billiardsTourBridge.restore(saved);
  });
  await shoot();
  const opening=(await read()).shots[0];
  assert.equal(opening.breakShot,true);
  assert(opening.routes.filter(r=>r.id>0).length>1);
  await open();
  const runoutToggle=page.locator('#shotMapVisible'),breakToggle=page.locator('#shotMapBreakPaths');
  assert(await runoutToggle.isChecked());assert.equal(await breakToggle.isChecked(),false);
  assert.equal(await hasMap(),false);
  assert.equal(await scope.locator('option').nth(1).innerText(),'Shot 1 · Break');
  await close();
  await setup({speed:1.85,freeAim:{x:1.27,y:0},balls:[active(0,1.27,.76),active(6,1.27,.26)]});
  await shoot();await open();
  const normal=(await read()).shots[1];
  assert.equal(normal.breakShot,false);
  const routeCount=()=>page.evaluate(()=>BilliardsShotMap.overlay(billiardsShotMapBridge.table())?.routes.length||0);
  assert.equal(await routeCount(),normal.routes.length);
  await breakToggle.check();
  assert.equal(await routeCount(),normal.routes.length+opening.routes.length);
  await runoutToggle.uncheck();
  assert.equal(await routeCount(),opening.routes.length);
  await clearTable();
  assert.equal(await routeCount(),0);
  assert.equal(await breakToggle.isChecked(),false);
  assert.equal((await read()).shots.length,2);
  assert.deepEqual(errors,[]);
  console.log('PASS independent break/runout filters (with an executed break), Reset (review and recording), Clear (2D/3D and already-empty table), unchanged saved maps, and live 2D/3D pixels, cue-only filtering, stripe stroke, picker/Capture, mobile panel, exact layouts, report, undo/redo, save, restore, reload and portable import');
 }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
