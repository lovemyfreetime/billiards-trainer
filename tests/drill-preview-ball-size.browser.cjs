'use strict';
const a=require('node:assert/strict'),{spawn}=require('node:child_process'),{chromium}=require('playwright'),fs=require('node:fs');
const lessons=require('../trainer-drill-lessons'),drills=require('../trainer-drills'),view=require('../trainer-drill-scenes');
const rows=drills.verifyCatalog(require('../guide/drill-catalogs.json'));
const names=['Stroke & Spin','Rail & Escape','Closing & Runouts','Pocket Lines','Flash & Flair','Level-Up Shots'];
const live=process.env.LESSON_TEST_ORIGIN,origin=live||'http://127.0.0.1:8908/';
(async()=>{
 let browser,server;
 try{
  if(!live){
   server=spawn(process.execPath,['tests/range-server.cjs','8908']);
   await new Promise((ok,no)=>{server.stdout.once('data',ok);server.once('error',no);server.once('exit',n=>no(Error('server '+n)));});
  }
  const proxy=live&&process.env.HTTPS_PROXY?new URL(process.env.HTTPS_PROXY):null;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,
   proxy:proxy?{server:proxy.origin,username:decodeURIComponent(proxy.username)||undefined,password:decodeURIComponent(proxy.password)||undefined}:undefined,
   args:['--no-sandbox','--disable-dev-shm-usage']});
  for(const [width,height,touch] of [[2048,1280,false],[844,390,true]]){
   const c=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
   await c.addInitScript(()=>{
    const p=CanvasRenderingContext2D.prototype,draw=p.drawImage;
    p.drawImage=function(im,...args){
     if(this.canvas.classList.contains('drillPreviewCanvas')&&im.width===128&&im.height===128)
      (this.canvas.previewBallStamps??=[]).push(args);
     return draw.call(this,im,...args);
    };
   });
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(live?28000:14000);
   const act=x=>touch?x.tap():x.click(),dialog=p.locator('#drillLessonPreview');
   const button=name=>dialog.getByRole('button',{name,exact:true});
   await p.goto(origin+'?train=1&preview-scale='+Date.now(),{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.billiardsLearningPanel&&window.billiardsMenuReady);
   if(!await p.locator('body').evaluate(e=>e.classList.contains('phone-controls-open')))await act(p.locator('#phoneControls'));
   if(!await p.locator('#learningPracticeDrills').isVisible())await act(p.locator('#learningSection>.sectionToggle'));
   await act(p.locator('#learningPracticeDrills'));
   const check=async(row)=>{
    const s=lessons.collection(row,rows),{d,v}=s.choices[s.initial],{layout}=drills.layoutFile(d,v);
    const canvas=dialog.locator('canvas[data-ball-count][data-rail-sights="18"]');
    await canvas.waitFor();
    const {actual,w,h,key}=await canvas.evaluate(e=>({actual:e.previewBallStamps,w:e.width,h:e.height,key:e.dataset.scene}));
    a.equal(key,s.lead.catalog);const balls=view.sprites(layout,key,w,h);
    const expected=balls.map(({x,y,r})=>[x-r/.92,y-r/.92,2*r/.92,2*r/.92]);
    a.deepEqual(actual,expected,'each real canvas draw uses the full proportional silhouette');
    return {canvas,layout,balls};
   };
   for(const [i,key] of view.order.entries()){
    await act(button(names[i]));
    const d=rows.find(x=>x.id===view.scenes[key].featured&&lessons.available(x))||rows.find(x=>x.catalog===key&&lessons.available(x));
    await check(d);
    if(process.env.PREVIEW_BALL_SCREENSHOTS&&!touch){
     fs.mkdirSync(process.env.PREVIEW_BALL_SCREENSHOTS,{recursive:true});
     await dialog.screenshot({path:process.env.PREVIEW_BALL_SCREENSHOTS+'/'+key+'.png'});
    }
    await act(button('Return to Learning home'));
   }
   await act(button('Browse all drills'));await dialog.getByRole('searchbox').fill('#1183');await act(dialog.locator('.drillResult'));
   const d=rows.find(row=>lessons.number(row)===1183),{layout,balls}=await check(d);
   a.equal(balls.length,7);
   const six=balls.find(p=>p.b.id===6),white=balls.find(p=>p.b.id===0);
   a(white.r>14&&white.r<14.2&&six.r>12.2&&six.r<12.5,'photo scale differs by depth');
   if(process.env.PREVIEW_BALL_SCREENSHOTS)await dialog.screenshot({path:process.env.PREVIEW_BALL_SCREENSHOTS+'/1183-'+width+'.png'});
   await act(button('Send to Trainer Table'));await dialog.waitFor({state:'hidden'});
   a.deepEqual(await p.evaluate(()=>{
    const f=billiardsTourBridge.lessonFrame();
    return {R:f.R,balls:f.balls.map(b=>[b.id,b.x,b.y])};
   }),{R:layout.ballR,balls:layout.balls.map(b=>[b.id,b.x,b.y])});
   a.deepEqual(errors,[]);
   console.log(width+'×'+height+': measured draw sizes in six rooms and #1183, exact Trainer ball radius and positions unchanged');
   await c.close();
  }
 }finally{await browser?.close();server?.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
