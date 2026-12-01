'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{chromium}=require('playwright'),repo=path.resolve(__dirname,'..');
const l=require(repo+'/trainer-drill-lessons'),dr=require(repo+'/trainer-drills'),db=require(repo+'/trainer-learning-lab-tips');
const catalog=require(repo+'/guide/drill-catalogs.json').drills;
const jobs=catalog.flatMap(d=>l.content(d).variants.flatMap((v,i)=>{
 const r=db.entries[l.number(d)]?.starts?.[i];if(!r?.mode||r.mode==='contact')return [];
 return [{n:l.number(d),i:r.i,layout:dr.layoutFile(d,v),v,kind:r.mode,body:r.copy.title}];
}));
const runtime=fs.readFileSync(repo+'/index.html','utf8').replace('        function lessonFrame(){',`        window.__probeLab = opt => {
 S.freeAim=opt.aim; S.speed=opt.speed; S.follow=opt.follow; S.sideSpin=0; S.cueElevationDeg=0; S.airbornePhysics=false;
 const p=simulate(false,null,false);
 return {rails:p.railEvents?.filter(e=>e.id===0)||[], hit:p.firstBallContact, finish:p.finalBalls.find(b=>b.id===0),ports:p.pocketEvents||[]};
 };
 function lessonFrame(){`);
const inBrowser=(list)=>{
 const {L,W}=BilliardsDrillGeometry.TABLE, point=([x,y])=>({x:x*L,y:y*W});
 const P={'0,0':'TL','0.5,0':'TM','1,0':'TR','0,1':'BL','0.5,1':'BM','1,1':'BR'};
 const out=[];
 for(const {n,i,layout,v,kind}of list){
  const aim=point(v.aim);
  if(!billiardsTourBridge.loadLesson({file:layout,drill:true,lessonNumber:n,controls:{speed:1.55,follow:0,sideSpin:0,cueElevationDeg:0}}))throw Error(n+'.'+i);
  const mouth=P[v.pocket?.join(',')],circle=v.guides.find(g=>g.shape==='circle'&&g.role==='landing');
  const target=circle&&point(circle.points[0]),k=kind==='kick';
  const res=__probeLab({aim,speed:v.start.speed,follow:v.start.follow});
  const scratch=!res.finish?.active||res.ports.some(e=>e.id===0);
  const ok=!scratch&&(kind==='lag'
   ?!res.rails.length&&Math.hypot(res.finish.x-target.x,res.finish.y-target.y)<circle.radius*L
   :k?res.hit?.objId===v.target&&res.rails.filter(e=>e.t<res.hit.t).length===1
   :res.hit?.objIds?.includes(v.target)&&res.ports.some(e=>e.id===v.target&&e.pocket===mouth));
  out.push({n,i,ok});
 }
 return out;
};
(async()=>{
 const server=spawn(process.execPath,['tests/range-server.cjs','8896'],{cwd:repo});let b;
 try{
  await new Promise((res,rej)=>{server.stdout.on('data',res);server.once('error',rej);server.once('exit',n=>rej(Error('Server '+n)));});
  b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const output=[],chunks=Array.from({length:Math.ceil(jobs.length/8)},(_,i)=>jobs.slice(i*8,i*8+8));
  await Promise.all(Array.from({length:5},async()=>{
   const c=await b.newContext({serviceWorkers:'block'}),p=await c.newPage();
   await p.route(u=>u.pathname==='/',r=>r.fulfill({body:runtime,contentType:'text/html'}));
   await p.goto('http://127.0.0.1:8896/?train=1');
   await p.waitForFunction(()=>window.__probeLab&&window.BilliardsDrillGeometry&&window.billiardsMenuReady);
   for(let chunk;(chunk=chunks.shift());){
    output.push(...await p.evaluate(inBrowser,chunk));

   }
   await c.close();
  }));
  assert.equal(output.length,916);assert.deepEqual(output.filter(r=>!r.ok),[]);
  console.log(output.length+' newly adapted opening shots verified at the published settings (not whole runouts).');
 }finally{await b?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
