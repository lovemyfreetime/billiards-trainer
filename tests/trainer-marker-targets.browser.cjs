const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const cp=require('node:child_process');
const base=process.env.TRAINER_TEST_URL||'http://127.0.0.1:8847';
const palette=['white','yellow','blue','red','purple','orange','green','maroon','black','pink'];
const colored=['bull-bands','bull-fine','bull-bold','bull-score'];
const fixed=['bull-red-center','bull-multicolor','dart-numbered','dart-plain'];
const art=[...colored,...fixed];
(async()=>{
  const server=process.env.TRAINER_TEST_URL?null:cp.spawn(process.execPath,['tests/range-server.cjs','8847']);
  if(server)await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',code=>reject(new Error('Test server exited '+code)));});
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,
    args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
    const p=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block',hasTouch:true});
    p.setDefaultTimeout(10000);
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(base+'/?train=1');
    await p.waitForFunction(()=>window.billiardsTourBridge&&window.Billiards3D&&window.BilliardsMarkerTargets);
    await p.evaluate(()=>billiardsTourBridge.apply({id:'marker-check',title:'Marker Test',balls:[[0,.15,.5],[1,.85,.5]],target:1,pocket:[1,1],speed:2,followPercent:0,sidePercent:0},{tableL:2.54,tableW:1.27}));
    const state=()=>p.evaluate(()=>billiardsTourBridge.capture().state);
    const find=async name=>(await state()).balls.find(b=>b.markerArt===name);
    const select=p.locator('#markerSelect');
    async function openMenu(){
      if(!await p.locator('#panel').isVisible())await p.locator('#phoneControls').click();
      const root=p.locator('#tableSection');
      if(!await root.evaluate(n=>n.classList.contains('open')))await root.locator(':scope > .sectionToggle').click();
      const marker=p.locator('#menuMarkers');
      if(!await marker.evaluate(n=>n.open))await marker.locator(':scope > summary').click();
    }
    async function choose(value){await select.selectOption(value);}
    async function add(value,button='addMarker'){await choose(value);await p.locator('#'+button).click();}
    await openMenu();
    const actual=await select.locator('option').evaluateAll(os=>os.map(o=>o.value));
    const variants=['circle','square','triangle',...colored].flatMap(s=>palette.map(c=>s==='circle'?c:s+':'+c));
    assert.deepEqual([...actual].sort(),[...variants,...fixed].sort());
    assert.equal(new Set(actual).size,74);
    for(const value of ['black','square:black','triangle:black'])await add(value);
    assert.deepEqual((await state()).balls.filter(b=>b.markerType==='black').map(b=>b.markerShape),['circle','square','triangle']);
    const caseColors=['blue','green','maroon','purple'];
    for(let i=0;i<colored.length;i++)await add(colored[i]+':'+caseColors[i]);
    for(const value of fixed)await add(value);
    assert.deepEqual((await state()).balls.filter(b=>b.markerArt).map(b=>b.markerArt),art);
    assert((await state()).balls.filter(b=>b.markerArt).every(b=>b.markerShape==='circle'));
    await choose('bull-bands:blue');await p.locator('#removeMarker').click();
    assert.equal(await find('bull-bands'),undefined);
    await add('bull-bands:black','addNextMarker');
    assert.equal((await find('bull-bands')).markerType,'black');
    await p.locator('#addNextMarker').click();
    assert.equal((await state()).balls.filter(b=>b.markerArt==='bull-bands').at(-1).markerType,'pink');
    await p.locator('#removeMarker').click();
    const raster=await p.evaluate(()=>{
      const c=document.createElement('canvas');c.width=c.height=252;const x=c.getContext('2d'),draws=[];
      const project=(u,v)=>({x:126+120*u,y:126+120*v});
      const px=(u,v)=>{const q=project(u,v);return [...x.getImageData(Math.round(q.x),Math.round(q.y),1,1).data];};
      for(const art of ['bull-bands','bull-red-center','dart-numbered','dart-plain','bull-multicolor']){
        x.clearRect(0,0,252,252);const text=[];
        x.fillText=(value,...args)=>{text.push(value);CanvasRenderingContext2D.prototype.fillText.call(x,value,...args);};
        BilliardsMarkerTargets.paint(x,project,art,'black');
        draws.push({corner:px(.8,.8),center:px(.03,.041),band:px(0,-.75),adjacent:px(Math.sin(Math.PI/10)*.75,-Math.cos(Math.PI/10)*.75),text});
      }return draws;
    });
    assert(raster.every(b=>b.corner[3]===0),'Each target has transparent corners');
    assert(raster[0].center[0]>235&&raster[0].center[1]>235,'Colorable band target has no red center');
    assert(raster[1].center[0]>190&&raster[1].center[1]<40,'Original has a red center');
    for(const b of raster.slice(2,4)){
      assert(b.band[0]>235&&b.band[1]<55,'Dartboard red');
      assert(b.adjacent[1]>190&&b.adjacent[0]<55,'Dartboard green');
    }
    assert.deepEqual(raster[2].text,[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5]);
    assert.equal(raster[3].text.length,0);
    assert(raster[4].center[0]>240&&raster[4].center[1]>210&&raster[4].center[2]<75,'Multicolor bullseye retains its yellow center');
    await p.locator('#phoneControls').click();
    await p.evaluate(names=>{
      const saved=billiardsTourBridge.capture(),s=saved.state;
      s.balls=s.balls.filter(b=>b.markerArt).sort((a,b)=>names.indexOf(a.markerArt)-names.indexOf(b.markerArt));
      s.balls.forEach((b,i)=>{b.x=s.tableL*(.2+(i%4)*.2);b.y=s.tableW*(i<4?.30:.70);b.markerDiameterIn=15;});
      s.showTable=true;s.allowMissingCueBall=true;s.showCueVisuals1=false;
      billiardsTourBridge.restore(saved);
    },['bull-bands','bull-red-center','bull-fine','bull-bold','bull-score','bull-multicolor','dart-numbered','dart-plain']);
    await p.waitForTimeout(250);
    if(process.env.MARKER_TEST_OUT){await p.waitForFunction(()=>getComputedStyle(document.querySelector('#toast')).opacity==='0');fs.mkdirSync(process.env.MARKER_TEST_OUT,{recursive:true});await p.screenshot({path:process.env.MARKER_TEST_OUT+'/Billiards_Trainer_Markers.png'});}
    async function point(name, offset, in3d=false){
      return p.evaluate(({name,offset,in3d})=>{
        const s=billiardsTourBridge.capture().state,b=s.balls.find(q=>q.markerArt===name);
        const world={x:b.x+offset*b.markerDiameterIn*.0254/2,y:b.y};
        if(in3d)return Billiards3D.project(world);
        const q=billiardsTourBridge.annotationFrame().map({x:world.x/s.tableL,y:world.y/s.tableW});
        const r=document.querySelector('#stageWrap').getBoundingClientRect();return {x:q.x+r.left,y:q.y+r.top};
      },{name,offset,in3d});
    }
    async function drag(a,b){
      await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(b.x,b.y,{steps:5});await p.mouse.up();
    }
    const target='dart-numbered';
    const start=await find(target);
    await drag(await point(target,1),await point(target,1.25));
    assert(Math.abs((await find(target)).markerDiameterIn-18.75)<.5,'Mouse edge drag grows in 2D');
    await drag(await point(target,1),await point(target,.85));
    const smaller=await find(target);
    assert(smaller.markerDiameterIn<17,'Mouse edge drag shrinks in 2D');
    const twoCenter=await point(target,0);
    await p.mouse.move(twoCenter.x,twoCenter.y);await p.mouse.wheel(0,-90);await p.waitForTimeout(120);
    assert(Math.abs((await find(target)).markerDiameterIn-smaller.markerDiameterIn-.25)<1e-9,'Mouse wheel resizes the target');
    await drag(twoCenter,{x:twoCenter.x+28,y:twoCenter.y+6});
    assert((await find(target)).x>start.x+.037,'Marker center drag moves without resizing');
    function digest(b){return [b.markerArt,b.markerType,b.markerShape,b.x,b.y,b.markerDiameterIn];}
    const before=(await state()).balls.filter(b=>b.markerArt).map(digest);
    const exported=await p.evaluate(()=>BilliardsLayoutFiles.parse(JSON.stringify(billiardsTourBridge.exportFile())).layout.balls);
    assert.deepEqual(exported.filter(b=>b.markerArt).map(digest),before,'Layout export and parse preserve style, color, position and diameter');
    await p.reload();await p.waitForFunction(()=>window.billiardsTourBridge&&window.Billiards3D);
    assert.deepEqual((await state()).balls.filter(b=>b.markerArt).map(digest),before,'Reload preserves the targets');
    await p.locator('#table3DToggle').click();
    await p.waitForFunction(()=>Billiards3D.active&&!!Billiards3D.project({x:1,y:.5}));
    await p.waitForTimeout(450);
    const prior3d=await find(target), place=await point(target,0,true);
    assert(place.visible);
    await drag(await point(target,1,true),await point(target,1.22,true));
    assert((await find(target)).markerDiameterIn>prior3d.markerDiameterIn+2,'Mouse edge resizes on the 3D cloth');
    assert.deepEqual([(await find(target)).x,(await find(target)).y],[prior3d.x,prior3d.y]);
    if(process.env.MARKER_TEST_OUT)await p.screenshot({path:process.env.MARKER_TEST_OUT+'/Billiards_Trainer_Markers_3D.png',timeout:30000});
    const cdp=await p.context().newCDPSession(p);
    const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map((point,id)=>({x:point.x,y:point.y,id}))});
    async function pinch(name,is3d){
      const before=await find(name);
      const a=await point(name,-.38,is3d),b=await point(name,.38,is3d);
      const A=await point(name,-.59,is3d),B=await point(name,.59,is3d);
      await touch('touchStart',[a]);await touch('touchStart',[a,b]);await touch('touchMove',[A,B]);
      await touch('touchEnd',[]);
      assert((await find(name)).markerDiameterIn>before.markerDiameterIn+3,'Pinch grows target in '+(is3d?'3D':'2D'));
    }
    await pinch('bull-red-center',true);
    const away=await p.evaluate(()=>Billiards3D.project({x:1.27,y:.635}));
    const radius=await p.evaluate(()=>Billiards3D.camera().radius);
    await p.mouse.move(away.x,away.y);await p.mouse.wheel(0,85);
    await p.waitForFunction(was=>Billiards3D.camera().radius!==was,radius);
    await p.evaluate(()=>Billiards3D.disable());await p.waitForFunction(()=>!Billiards3D.active);
    await pinch('bull-red-center',false);
    assert.deepEqual(errors,[]);
    console.log('PASS: 74 picker choices, 8 target designs, 3 black shapes, color/pixel checks, add/next/remove, 2D drag/wheel, 3D edge drag, touch pinch in both, layout export, reload.');
  } finally {await browser?.close();server?.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
