'use strict';
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const {layoutFile}=require('../trainer-drills.js');
const data=require('../guide/drill-catalogs.json').drills;
const ids=['pa1us','pa2us','pusc','papus','p120ts','pats'];
const display=['Stroke & Spin','Rail & Escape','Closing & Runouts','Pocket Lines','Flash & Flair','Level-Up Shots'];
const output='test-results/drill-scenes';mkdirSync(output,{recursive:true});
(async()=>{
 const s=spawn(process.execPath,['tests/range-server.cjs','8859']);
 await new Promise((resolve,reject)=>{s.stdout.once('data',resolve);s.once('error',reject);s.once('exit',code=>reject(Error('Server exit '+code)));});
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',headless:true,
    args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  for(const [width,height,touch] of [[1366,768,false],[844,390,true],[1024,768,false],[390,844,true]]){
   if(process.env.DRILL_TEST_VIEWPORT&&Number(process.env.DRILL_TEST_VIEWPORT)!==width)continue;
   const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
   await context.addInitScript(()=>{
    const c=CanvasRenderingContext2D.prototype,draw=c.fillText;
    window.lessonClothText=[];
    c.fillText=function(text,...rest){
     if(this.canvas.classList.contains('drillCoachMarks'))window.lessonClothText.push(String(text));
     return draw.call(this,text,...rest);
    };
   });
   const page=await context.newPage();page.setDefaultTimeout(9500);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:8859/?train=1',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.billiardsLearningPanel&&window.billiardsMenuReady&&window.Billiards3D,undefined,{timeout:30000});
   const activate=locator=>touch?locator.tap():locator.click();
   const modal=page.locator('#drillLessonPreview'),state=async()=>await modal.evaluate(e=>e.dataset.screen);
   const cat=async()=>await modal.evaluate(e=>e.dataset.scene);
   const canvas=modal.locator('canvas');
   const start=async()=>{
     if(!await page.locator('body').evaluate(e=>e.classList.contains('phone-controls-open')))await page.locator('#phoneControls').click();
     if(!await page.locator('#learningPracticeDrills').isVisible())await page.locator('#learningSection>.sectionToggle').click();
     await page.locator('#learningPracticeDrills').click();
     assert.equal(await state(),'hub');
   };
   const ready=async key=>{
     await modal.locator('canvas[data-scene="'+key+'"]').waitFor();
     assert.equal(await cat(),key);
     assert(await modal.getByRole('button',{name:'Return to Learning home',exact:true}).isVisible());
     assert.equal(await modal.locator('header, footer, nav, select, .drillLessonPrev, .drillLessonNext').count(),0);
     assert.equal(await modal.locator('.drillLessonText').isVisible(),false);
   };
   const shell=touch?await context.newCDPSession(page):null;
   const drag=async(x,y,dx,dy)=>{
     if(!shell){
      await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:8});await page.mouse.up();return;
     }
     await shell.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
     for(let i=1;i<=9;i++)await shell.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/9,y:y+dy*i/9}]});
     await shell.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   };
   const sidebar=page.locator('#tableSection > .sectionToggle'),toolsButton=page.locator('#phoneControls');
   await toolsButton.click();
   assert.equal(await sidebar.getAttribute('aria-expanded'),'false','Table & Balls starts closed');
   await activate(sidebar);assert.equal(await sidebar.getAttribute('aria-expanded'),'true');
   await toolsButton.click();await toolsButton.click();
   assert.equal(await sidebar.getAttribute('aria-expanded'),'false','Table & Balls closes with Tools');
   if(width===1366){
    await activate(sidebar);await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.billiardsMenuReady);
    await toolsButton.click();
    assert.equal(await sidebar.getAttribute('aria-expanded'),'false','Table & Balls stays collapsed on reload');
   }
   await start();
   for(const [i,key] of ids.entries()){
    const b=modal.getByRole('button',{name:display[i],exact:true});
    assert(await b.isVisible());
    if(i===0&&width===1366)await modal.screenshot({path:output+'/Learning_Hub.png'});
    await b.click();await ready(key);
    assert(Number(await canvas.getAttribute('data-ball-count'))>=1);
    if(width===1366||width===844)await modal.screenshot({path:output+'/'+width+'-'+key+'.png'});
    const stage=await modal.locator('.drillLessonStage').boundingBox();
    assert.deepEqual(stage,{x:0,y:0,width,height},'scene fills the viewport');
    if(width>height&&width/height>1.7&&width/height<3.5){
     assert.deepEqual(await canvas.boundingBox(),stage,'photo itself fills the landscape viewport');
     assert.equal(await canvas.evaluate(e=>getComputedStyle(e).objectFit),'cover');
    }
    if(['pa1us','pats'].includes(key)){
     const check=await canvas.evaluate((c,key)=>{
      const scene=BilliardsDrillScenes.scenes[key],r=c.getBoundingClientRect();
      const css=getComputedStyle(c),[px,py]=css.objectPosition.split(' ').map(x=>parseFloat(x)/100);
      const s=(css.objectFit==='contain'?Math.min:Math.max)(r.width/c.width,r.height/c.height);
      const ox=r.x+(r.width-c.width*s)*px,oy=r.y+(r.height-c.height*s)*py;
      const pts=scene.corners.map(([x,y])=>[ox+x*c.width/scene.scale*s,oy+y*c.width/scene.scale*s]);
      const copy=document.querySelector('.drillSceneCopy').getBoundingClientRect();
      return {inside:pts.every(([x,y])=>x>=4&&y>=4&&x<=innerWidth-4&&y<=innerHeight-4),
       clear:innerWidth<=innerHeight||pts.every(([x])=>x<copy.x-6),pts};
     },key);
     assert(check.inside,key+' corners stay visible: '+JSON.stringify(check));
     assert(check.clear,key+' artwork stays clear of lesson text: '+JSON.stringify(check));
    }
    const send=await modal.getByRole('button',{name:'Send to Trainer Table'}).boundingBox();
    assert(send.x>=0&&send.y+send.height<=height+.5,'action stays on screen');
    const learning=modal.getByRole('button',{name:'Return to Learning home',exact:true});
    const learningSize=await learning.evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
    assert(learningSize>=15&&learningSize<=19,key+' Learning label uses the approved font size');
    await activate(modal.getByRole('button',{name:'Return to Learning home',exact:true}));assert.equal(await state(),'hub');
   }
   await modal.getByRole('button',{name:'Pocket Lines',exact:true}).click();await ready('papus');
   const currentTitle=()=>modal.locator('#drillLessonTitle').innerText();
   const title=await currentTitle();
   const rect=await canvas.boundingBox();
   const x=Math.round(rect.x+rect.width*.68),y=Math.round(rect.y+rect.height*.48);
   await drag(x,y,-90,0);await page.waitForFunction(t=>document.querySelector('#drillLessonTitle').textContent!==t,title);
   await ready('papus');
   await drag(x,y,90,0);await page.waitForFunction(t=>document.querySelector('#drillLessonTitle').textContent===t,title);
   await drag(x,y,0,-85);await ready('p120ts');
   await drag(x,y,0,85);await ready('papus');
   if(touch){
    await modal.getByRole('button',{name:'Directions',exact:true}).tap();
    const pane=modal.locator('.drillLessonText');
    await pane.waitFor();
    await pane.evaluate(el=>{for(let i=0;i<12;i++){const p=document.createElement('p');p.textContent='Scroll check';el.append(p);}});
    const r=await pane.boundingBox();
    await drag(Math.round(r.x+r.width*.5),Math.round(r.y+r.height*.74),0,-Math.min(77,r.height*.64));
    await page.waitForFunction(()=>document.querySelector('.drillLessonText').scrollTop>0);
    assert.equal(await cat(),'papus','scrolling lesson details must not change category');
    await modal.getByRole('button',{name:'Back to challenge',exact:true}).tap();
   }else{
    await page.keyboard.press('ArrowDown');await ready('p120ts');
    await page.keyboard.press('ArrowUp');await ready('papus');
   }
   await modal.getByRole('button',{name:'Return to Learning home',exact:true}).click();
   await modal.getByRole('button',{name:'Browse all drills',exact:true}).click();assert.equal(await state(),'catalog');
   await modal.getByRole('searchbox',{name:'Search practice drills'}).fill('#976');
   assert(await modal.getByRole('button',{name:/^See the 30° half-ball cut/}).isVisible());
   await modal.getByRole('button',{name:/^See the 30° half-ball cut/}).click();await ready('papus');
   const record=data.find(d=>d.id==='papus-1'),expected=layoutFile(record,record.variants[1]).layout.balls;
   await activate(modal.getByRole('button',{name:'Directions',exact:true}));
   await activate(modal.getByRole('button',{name:'Minimize directions',exact:true}));
   assert(!await modal.locator('.drillLessonText').isVisible());
   await activate(modal.getByRole('button',{name:'Directions',exact:true}));
   await activate(modal.getByRole('button',{name:/^Side pocket · 1 of/}));
   assert(await modal.getByRole('button',{name:/^Side pocket · 2 of/}).isVisible());
   await modal.locator('canvas[data-scene="papus"]').waitFor();
   if(width===844)await modal.screenshot({path:output+'/Phone_Pocket_Lines_Directions.png'});
   await activate(modal.getByRole('button',{name:'Back to challenge',exact:true}));
   if(width===844)await modal.screenshot({path:output+'/Phone_Pocket_Lines.png'});
   await activate(modal.getByRole('button',{name:'Send to Trainer Table',exact:true}));
   await modal.waitFor({state:'hidden'});
   if(await page.locator("#appViewHint [data-display-dismiss]").isVisible())await page.locator("#appViewHint [data-display-dismiss]").click();
   const actual=await page.evaluate(()=>billiardsTourBridge.capture().state.balls.filter(b=>b.active!==false).map(b=>[b.id,b.x,b.y]));
   assert.equal(actual.length,expected.length);
   expected.forEach(b=>assert(actual.some(([id,x,y])=>id===b.id&&Math.abs(x-b.x)<1e-9&&Math.abs(y-b.y)<1e-9)));
   assert.equal(await page.evaluate(()=>billiardsTourBridge.snapshot().shots),0);
   const overlay=page.locator('.drillCoachLayer'),panel=overlay.locator('.drillCoachPanel'),marks=overlay.locator('.drillCoachMarks');
   const titleButton=panel.locator('.drillCoachTitle'),details=panel.locator('.drillCoachDetails');
   await titleButton.waitFor();assert.equal(await details.isVisible(),false);
   await page.waitForFunction(()=>document.querySelector('.drillCoachMarks')?.dataset.protractors>0);
   assert(Number(await marks.getAttribute('data-arrows'))>0,'live and lesson routes remain');
   const coachNext=overlay.getByRole('button',{name:/Load next starting position/});
   assert.match(await coachNext.getAttribute('aria-label'),/^Position 2 of 20/);
   const guideFlags=()=>page.evaluate(()=>{
    const s=billiardsTourBridge.capture().state;
    return [billiardsTableGuides.enabled(),s.showShotLine,s.showPaths,s.showImpact,s.showFullGhostBall];
   });
   assert.deepEqual(await guideFlags(),[true,true,true,true,true]);
   const assertNoFloatingLabels=()=>page.evaluate(()=>lessonClothText.length===0);
   assert(await assertNoFloatingLabels(),'no lesson text is painted on the 2D cloth');
   await activate(titleButton);assert(await details.isVisible());
   const minimize=panel.getByRole('button',{name:'Minimize lesson text',exact:true});
   await activate(minimize);assert(!await details.isVisible());assert(await titleButton.isVisible());
   await activate(titleButton);assert(await details.isVisible());
   const insideText=details.locator('.drillCoachCopy p').first();
   await activate(insideText);assert(await details.isVisible(),'tapping the lesson text does not dismiss it');
   await page.evaluate(()=>document.getElementById('stageWrap').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true,pointerType:'touch'})));
   assert(!await details.isVisible(),'tapping outside minimizes without closing the lesson');
   await activate(titleButton);assert(await details.isVisible());
   assert.equal(await panel.count(),1,'heading and directions are in one panel');
   await activate(panel.getByRole('button',{name:'Hide table aids'}));
   assert.equal(await marks.isVisible(),false);
   assert.deepEqual(await guideFlags(),[true,true,true,true,true],'coaching visibility never switches native shot guides');
   await activate(panel.getByRole('button',{name:'Show table aids'}));
   await activate(panel.getByRole('button',{name:'Reset position'}));
   assert.match(await coachNext.getAttribute('aria-label'),/^Position 2 of 20/);
   await activate(titleButton);assert.equal(await details.isVisible(),false);
   await activate(coachNext);
   assert.match(await coachNext.getAttribute('aria-label'),/^Position 3 of 20/);
   const idBall=async id=>page.evaluate(id=>billiardsTourBridge.capture().state.balls.find(b=>b.id===id),id);
   assert(Math.abs((await idBall(0)).x-record.variants[2].balls[0][1]*2.54)<1e-8);
   assert.deepEqual((await page.evaluate(()=>billiardsTourBridge.predict().pocketed)),[1]);
   if(width===1366||width===844){
    await page.screenshot({path:output+'/'+width+'-coaching-2D.png'});
   }

   if(width===1366){
    await page.locator('#table3DToggle').click();await page.waitForFunction(()=>Billiards3D.active);
    await start();await modal.getByRole('button',{name:'Continue Practice',exact:true}).click();await ready('papus');
    await modal.getByRole('button',{name:'Send to Trainer Table',exact:true}).click();await modal.waitFor({state:'hidden'});
    assert(await page.evaluate(()=>Billiards3D.active));
    assert.equal(await page.evaluate(()=>billiardsTourBridge.snapshot().shots),0);
    await coachNext.waitFor();
    for(let i=0;i<5;i++){
     const label=await coachNext.getAttribute('aria-label');
     const n=Number(/Position (\d)/.exec(label)[1]);
     const result=await page.evaluate(()=>({p:billiardsTourBridge.predict().pocketed,ball:billiardsTourBridge.capture().state.balls.find(b=>b.id===0),active:Billiards3D.active}));
     assert.deepEqual(result.p,[1]);assert(result.active);
     assert(Math.abs(result.ball.y-record.variants[(n-1)%5].balls[0][2]*1.27)<1e-8);
     await activate(coachNext);
    }
    await page.waitForFunction(()=>Billiards3D.ghostGuides().some(g=>g.kind==='contact'));
    await page.screenshot({path:output+'/'+width+'-coaching-3D.png'});
    // Explicit tools settings and master switch stay in force after each reset.
    await page.evaluate(()=>{
     localStorage.setItem('trainer.explicitShotGuides.v1',JSON.stringify({showPaths:false,showImpact:false}));
     billiardsTableGuides.set(false);
    });
    await activate(coachNext);assert.deepEqual(await guideFlags(),[false,true,false,false,true]);
    assert(await page.evaluate(()=>Billiards3D.active));
    assert.equal(await marks.isVisible(),false,'Guides Off hides the whole lesson canvas');
    await page.waitForFunction(()=>Billiards3D.lessonClothState()?.visible===false);
    assert(await page.locator('#phoneTip1').isVisible(),'docked contact control stays in place');
    await activate(titleButton);
    assert(await panel.getByRole('button',{name:'Guides are off'}).isDisabled());
    await activate(titleButton);
    await page.locator('#table3DToggle').click();await page.waitForFunction(()=>!Billiards3D.active);
    assert.equal(await marks.isVisible(),false);
    assert(await page.locator('#phoneTip1').isVisible());
    await page.locator('#table3DToggle').click();await page.waitForFunction(()=>Billiards3D.active);
    await page.evaluate(()=>billiardsTableGuides.set(true));
    await page.waitForFunction(()=>Billiards3D.lessonClothState()?.visible===true);
    assert(!await marks.isVisible(),'3D never uses a screen-plane overlay');
    await start();await modal.getByRole('button',{name:'Browse all drills',exact:true}).click();
    await modal.getByRole('searchbox').fill('Lesson 289');
    await modal.getByRole('button',{name:/^One rail, two directions/}).click();
    await modal.getByRole('button',{name:'Send to Trainer Table',exact:true}).click();
    await modal.waitFor({state:'hidden'});assert.match(await coachNext.getAttribute('aria-label'),/^Position 1 of 2/);
    assert.deepEqual(await page.evaluate(()=>billiardsTourBridge.capture().state.balls.map(b=>b.id)),[0,1,11,14,8]);
    await page.waitForFunction(()=>{const s=Billiards3D.lessonClothState();return s?.visible&&s.number===289&&s.markers>0;});
    const depth=await page.evaluate(()=>Billiards3D.lessonClothState());
    assert(depth.visible&&depth.depthTest&&depth.pocketCutouts&&depth.frontFace&&depth.height<.001,JSON.stringify(depth));
    assert(await assertNoFloatingLabels(),'3D keeps authored marks without floating words');
    await activate(titleButton);assert(await details.getByText(/Purple shading shows the cue-ball leave zone/).isVisible());
    await activate(minimize);
    await page.screenshot({path:output+'/Lesson_289_Above_Cloth.png'});
    const beforeCamera=await page.evaluate(()=>Billiards3D.camera());
    await page.evaluate(prior=>Billiards3D.restoreCamera({...prior,elevation:-.18,playerView:false,followCue:false}),beforeCamera);
    await page.waitForFunction(()=>{const c=Billiards3D.camera();return c.elevation<0&&!c.transitioning;});
    assert(!await marks.isVisible(),'under the table there is no screen-layer fallback');
    await page.screenshot({path:output+'/Lesson_289_Below_Cloth.png',timeout:28000});
    await page.evaluate(prior=>Billiards3D.restoreCamera(prior),beforeCamera);
    await activate(coachNext);assert.deepEqual(await page.evaluate(()=>billiardsTourBridge.capture().state.balls.map(b=>b.id)),[0,3,12,13,8]);
    await activate(titleButton);await activate(panel.getByRole('button',{name:'Return to Learning Lab lesson'}));
    assert.equal(await state(),'lesson');assert.equal(await overlay.isVisible(),false);
    await modal.getByRole('button',{name:'Return to Learning home'}).click();
    const locate=async n=>{await modal.getByRole('button',{name:'Browse all drills'}).click();await modal.getByRole('searchbox').fill('Lesson '+n);await modal.locator('.drillResult').click();};
    await locate(200);await modal.getByRole('button',{name:'Send to Trainer Table'}).click();await modal.waitFor({state:'hidden'});
    assert.deepEqual(await page.evaluate(()=>billiardsTourBridge.capture().state.balls.map(b=>b.id)),[0,1]);
    await page.waitForFunction(()=>{const s=Billiards3D.lessonClothState();return s?.visible&&s.number===200&&s.arrows>=2;});
    const bank=await page.evaluate(()=>{const p=billiardsTourBridge.predict();return {pot:p.pocketEvents.find(e=>e.id===1)?.pocket,rails:p.railEvents.filter(e=>e.id===1).map(e=>e.rail),scratch:p.pocketed.includes(0)};});
    assert.deepEqual(bank,{pot:'BM',rails:['top rail'],scratch:false});
    assert(await assertNoFloatingLabels(),'bank retains cushion marker and prediction without the floating text');
    assert(await page.evaluate(()=>billiardsTourBridge.lessonFrame().rails.some(x=>x.id===1)),'the lesson still receives the cushion event for its marker');
    await page.screenshot({path:output+'/Bank_Lesson_200_3D.png'});

    await activate(panel.getByRole('button',{name:'Close lesson coaching'}));
    assert.equal(await overlay.isVisible(),false);
    assert.deepEqual(await page.evaluate(()=>billiardsTourBridge.capture().state.balls.map(b=>b.id)),[0,1]);
    await start();await locate(249);await modal.getByRole('button',{name:'Send to Trainer Table'}).click();await modal.waitFor({state:'hidden'});
    assert.match(await coachNext.getAttribute('aria-label'),/^Position 1 of 2/);
    await activate(coachNext);
    assert.deepEqual(await page.evaluate(()=>billiardsTourBridge.capture().state.balls.map(b=>b.id)),[0,1,3,13,14]);
    if(!await page.locator("#workspaceClearBalls").isVisible())await activate(page.locator("#phoneTrayToggle"));
    await activate(page.locator('#workspaceClearBalls'));assert.equal(await overlay.isVisible(),false,'clearing the table releases the lesson');
    await start();await locate(946);await ready('pusc');
    assert.equal(await canvas.getAttribute('data-ball-count'),'9');
    await modal.screenshot({path:output+'/Nine_Ball_Lesson_946.png'});
    for(const lesson of [1178,1180,1352]){
     await modal.getByRole('button',{name:'Return to Learning home',exact:true}).click();
     await locate(lesson);
     const scene=lesson===1352?'pats':'p120ts',balls=lesson===1352?11:5;
     await modal.locator('canvas[data-scene="'+scene+'"][data-ball-count="'+balls+'"]').waitFor();
     assert.equal(await modal.getByText('Overhead setup',{exact:true}).count(),0);
     if(lesson===1352||lesson===1178)await modal.screenshot({path:output+'/Lesson_'+lesson+'_Room.png'});
    }



   }
   assert.deepEqual(errors,[]);console.log(width+'×'+height+' hub, edge-to-edge scenes, gestures, scroll, layout cycling and Send passed');
   await context.close();
  }
 }finally{await browser?.close();s.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
