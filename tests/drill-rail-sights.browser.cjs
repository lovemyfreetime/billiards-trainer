'use strict';
const a=require('node:assert/strict'),{spawn}=require('node:child_process'),{chromium}=require('playwright'),fs=require('node:fs');
const external=process.env.LESSON_TEST_ORIGIN,origin=external||'http://127.0.0.1:8904/';
const names=['Stroke & Spin','Rail & Escape','Closing & Runouts','Pocket Lines','Flash & Flair','Level-Up Shots'];
const keys=['pa1us','pa2us','pusc','papus','p120ts','pats'];
const approx=(x,v)=>Math.abs(x-v)<1e-7;
(async()=>{
 let browser,server;
 try{
  if(!external){
   server=spawn(process.execPath,['tests/range-server.cjs','8904']);
   await new Promise((ok,no)=>{server.stdout.once('data',ok);server.once('error',no);server.once('exit',n=>no(Error('server '+n)));});
  }
  const proxy=external&&process.env.HTTPS_PROXY?new URL(process.env.HTTPS_PROXY):null;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',headless:true,
   proxy:proxy?{server:proxy.origin,username:decodeURIComponent(proxy.username)||undefined,password:decodeURIComponent(proxy.password)||undefined}:undefined,
   args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  for(const [width,height,touch] of [[1366,768,false],[844,390,true]]){
   const c=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
   await c.addInitScript(()=>{
    const P=CanvasRenderingContext2D.prototype;
    window.sights2D=[];
    const old={};for(const k of ['clearRect','beginPath','moveTo','lineTo','fill'])old[k]=P[k];
    P.clearRect=function(...v){if(this.canvas.id==='canvas')sights2D=[];return old.clearRect.apply(this,v);};
    P.beginPath=function(){if(this.canvas.id==='canvas')this.__path=[];return old.beginPath.call(this);};
    for(const k of ['moveTo','lineTo'])P[k]=function(...v){if(this.canvas.id==='canvas')this.__path?.push(v);return old[k].apply(this,v);};
    P.fill=function(...v){
     if(this.canvas.id==='canvas'&&this.fillStyle==='#f5efd8'&&this.__path?.length===4){
      sights2D.push(this.__path.reduce(([x,y],q)=>[x+q[0]/4,y+q[1]/4],[0,0]));
     }
     return old.fill.apply(this,v);
    };
   });
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(28000);
   await p.goto(origin+'?train=1&sight-test='+Date.now(),{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.billiardsLearningPanel&&window.billiardsMenuReady);
   const modal=p.locator('#drillLessonPreview'),act=l=>touch?l.tap():l.click();
   const open=async()=>{
    if(!await p.locator('body').evaluate(b=>b.classList.contains('phone-controls-open')))await act(p.locator('#phoneControls'));
    if(!await p.locator('#learningPracticeDrills').isVisible())await act(p.locator('#learningSection>.sectionToggle'));
    await act(p.locator('#learningPracticeDrills'));
   };
   await open();
   for(const [i,key] of keys.entries()){
    await act(modal.getByRole('button',{name:names[i],exact:true}));
    const canvas=modal.locator('canvas[data-rail-sights="18"]');
    await canvas.waitFor();
    const painted=await canvas.evaluate((e,key)=>{
     const ctx=e.getContext('2d');
     return BilliardsDrillScenes.railSights(key,e.width).map(({center:[x,y]})=>{
      const a=ctx.getImageData(Math.round(x)-1,Math.round(y)-1,3,3).data;
      return [0,4,8,12,16,20,24,28,32].some(j=>a[j]>=224&&a[j+1]>=211&&a[j+2]>=164);
     });
    },key);
    a(painted.every(Boolean),JSON.stringify({key,painted}));
    if(process.env.SIGHT_SCREENSHOTS&&!touch){
     fs.mkdirSync(process.env.SIGHT_SCREENSHOTS,{recursive:true});
     await modal.screenshot({path:process.env.SIGHT_SCREENSHOTS+'/'+key+'.png'});
    }
    if(i!==keys.length-1)await act(modal.getByRole('button',{name:'Return to Learning home'}));
   }
   await act(modal.getByRole('button',{name:'Send to Trainer Table'}));await modal.waitFor({state:'hidden'});
   const points=await p.evaluate(()=>[sights2D,billiardsTourBridge.annotationFrame().surface]);
   a.equal(points[0].length,18);
   const [topLeft,topRight,,bottomLeft]=points[1],u=topRight.x-topLeft.x,v=bottomLeft.y-topLeft.y;
   const normalized=points[0].map(([x,y])=>[(x-topLeft.x)/u,(y-topLeft.y)/v]);
   a(normalized.slice(0,6).every(([x,y],i)=>approx(x,[.125,.25,.375,.625,.75,.875][i])&&y<-.055));
   a(normalized.slice(6,12).every(([x,y],i)=>approx(x,[.125,.25,.375,.625,.75,.875][i])&&y>1.055));
   a(normalized.slice(12,18).every(([x,y],i)=>approx(y,[.25,.50,.75][i%3])&&(i<3?x<-.028:x>1.028)));
   if(!touch){
    const hint=p.locator('#appViewHint [data-display-dismiss]');if(await hint.isVisible())await act(hint);
    await act(p.locator('#table3DToggle'));await p.waitForFunction(()=>Billiards3D.active&&Billiards3D.railGeometry().length===18);
    const {marks,L,W}=await p.evaluate(()=>{const s=billiardsTourBridge.snapshot();return {marks:Billiards3D.railGeometry(),L:s.tableL,W:s.tableW};});
    for(const side of [false,true]){
     const on=(x)=>side?x>0:x<0;
     const l=marks.filter(b=>on(b.z)&&Math.abs(b.z)>W/2),s=marks.filter(b=>on(b.x)&&Math.abs(b.x)>L/2);
     a.equal(l.length,6);a.equal(s.length,3);
     l.forEach((b,i)=>a(approx((b.x+L/2)/L,[.125,.25,.375,.625,.75,.875][i])));
     s.forEach((b,i)=>a(approx((b.z+W/2)/W,[.25,.50,.75][i])));
    }
   }
   a.deepEqual(errors,[]);
   console.log(width+'×'+height+': all six photo previews, 18 measured Trainer sights'+(touch?'':' in 2D and 3D'));
   await c.close();
  }
 }finally{await browser?.close();server?.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
