'use strict';
// Deterministic verifier for lesson-specific opening references on the default pool model.
// Run with --write after a change to the catalog or shot model. No player state is used.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),l=require('../trainer-drill-lessons'),dr=require('../trainer-drills'),G=require('./learning-lab-shot-reading.cjs');
const out=path.join(root,'trainer-drill-stroke-data.js'),catalog=require('../guide/drill-catalogs.json').drills;
const kinds=new Set(['cut','delivery','speed','follow','draw','stun','leave','followLeave','drawLeave','stunLeave','rotation','pattern','breakout','challenge','bridge','bank','kick','throw','spinRail']);
const pocketIds=['TL','TM','TR','BL','BM','BR'];
const xy=p=>[p.x/8,p.y/4];
const jobList=catalog.flatMap(d=>l.content(d).variants.flatMap((v,i)=>{
 const c=l.coaching(d,v),n=l.number(d);
 if(c.readOnly||c.start&&n!==976&&n!==984)return [];
 const layout=dr.layoutFile(d,v),r=G.analyze(d,c,v);
 const text=c.title+' '+c.what+' '+c.how;
 let skill=r.skill;
 // Closely spaced preset lessons require visibly different post-impact behavior.
 if(n>=849&&n<=851)skill=['stun','follow','draw'][n-849];
 else if(r.skill==='rotation'||r.skill==='pattern'||r.skill==='leave'){
  const specific=c.title.match(/^(Draw|Follow|Stun)\b/i);
  if(specific)skill=specific[1].toLowerCase();
 }
 if(!kinds.has(skill))return [];
 if(skill==='throw'&&/compare|versus|two speeds|then repeat/i.test(c.title+' '+c.what))return [];
 const zone=(v.guides||[]).filter(g=>g.role==='leave'&&g.shape==='zone').map(g=>g.points);
 if(skill==='spinRail'&&!zone.length)return [];
 if(skill==='challenge'&&/five pairs|stop shot|two pockets|every ball|all (?:the|\d)/i.test(text))return [];
 if(skill==='bridge'&&!v.pocket)return [];
 const mode=skill==='bank'||skill==='kick'?skill:zone.length?'leave':/^(?:follow|draw|stun)/.test(skill)?'roll':'pot';
 const cue=r.cue,objects=r.balls;if(!objects.length)return [];
 const called=(c.title+' '+c.what).match(/(?:pot|pocket|make|bank|cut|send|contact|strike|play)\s+the\s+(\d{1,2})(?:-ball| ball)?\b/i);
 const declared=objects.find(b=>b.id===(c.target??(r.rotation?objects[0]?.id:called?+called[1]:r.target?.id)));
 const eligible=(declared?[declared]:(r.eligible.filter(b=>b.id!==8)||[]));
 if(!eligible.length)return [];
 let pockets=r.holdPocket?[r.holdPocket]:G.ports;
 if(n>=976&&n<=1007)pockets=[G.ports[n<=991?1:n<=999?0:2]];
 if(n>=849&&n<=851)pockets=[G.ports[1]];
 const corner=(c.title+' '+c.what).match(/\b(upper|lower)[ -](left|right) corner/i);
 if(!r.holdPocket&&corner)pockets=[G.ports[(corner[1].toLowerCase()==='lower'?3:0)+(corner[2].toLowerCase()==='right'?2:0)]];
 const candidates=[];
 for(const b of eligible){
  if(mode==='kick'){
   const k=G.kick(cue,b,r.all);if(k)candidates.push({id:b.id,p:-1,x:xy(k.q),score:k.distance});
  }else if(mode==='bank'){
   const k=G.bank(cue,b,r.all);if(k&&pockets.some(p=>p.i===k.p.i))candidates.push({id:b.id,p:k.p.i,x:xy(k.line.ghost),score:k.score});
  }else{
   for(const p of pockets){
    const k=G.direct(cue,b,p,r.all);
    if(!k?.good)continue;
    if(skill==='cut'&&r.named&&Math.abs(k.angle-r.named)>12)continue;
    candidates.push({id:b.id,p:p.i,x:xy(k.ghost),score:k.difficulty,angle:k.angle,run:k.run});
   }
  }
 }
 candidates.sort((a,b)=>a.score-b.score);
 if(!candidates.length)return [];
 return [{n,i,skill,mode,zone,layout,tries:candidates.slice(0,mode==='leave'?3:2),pocketIds}];
}));
let engine=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const n of ['refreshPreview','updateUI','updateShot2UIState','updateRunCount','syncProjector','saveState']){
 const re=new RegExp('function '+n+'\\([^)]*\\)\\s*\\{','g');assert.equal((engine.match(re)||[]).length,1,n);
 engine=engine.replace(re,v=>v+' if(window.__bulkStroke)return; ');
}
engine=engine.replace('motion:{appliedSide:S.sideSpin','motion:{rollRatio:R*(cb.wy*incoming.x-cb.wx*incoming.y)/Math.max(.001,speed),appliedSide:S.sideSpin');
engine=engine.replace('        function lessonFrame(){',`        window.__strokeTrial=({aim,speed,follow,sideSpin,cueElevationDeg})=>{
 S.freeAim=aim;S.speed=speed;S.follow=follow;S.sideSpin=sideSpin;S.cueElevationDeg=cueElevationDeg;S.airbornePhysics=false;
 const p=simulate(false,null,false);
 return {hit:p.firstBallContact,pockets:p.pocketEvents,rails:p.railEvents,rest:p.finalBalls.find(b=>!b.id)};
 };
 function lessonFrame(){`);
const trials=jobs=>{
 const {L,W}=BilliardsDrillGeometry.TABLE;
 const point=([x,y])=>({x:x*L,y:y*W});
 function inZone(p,polygon){
  let inside=false;
  for(let a=0,b=polygon.length-1;a<polygon.length;b=a++){
   const [ax,ay]=polygon[a],[bx,by]=polygon[b];
   if((ay>p.y)!==(by>p.y)&&p.x<(bx-ax)*(p.y-ay)/(by-ay)+ax)inside=!inside;
  }return inside;
 }
 return jobs.map(j=>{
  const {n,i,skill,mode,zone,layout,tries,pocketIds}=j;
  if(!billiardsTourBridge.loadLesson({file:layout,drill:true,lessonNumber:n}))throw Error(n+':'+i);
  const cue=layout.layout.balls.find(b=>!b.id);
  const polar=(a,d)=>{
   let dist=.30;while(dist>.00001){
    const q={x:cue.x+Math.cos(a+d)*dist,y:cue.y+Math.sin(a+d)*dist};
    if(q.x>=0&&q.x<=L&&q.y>=0&&q.y<=W)return q;
    dist*=.5;
   }return null;
  };
  const sense=/^draw/.test(skill)?-1:/^follow/.test(skill)?1:/^stun/.test(skill)?0:null;
  const cueElevationDeg=skill==='bridge'?12:0;
  const dx=mode==='kick'||mode==='bank'?[0,.5,-.5,1,-1,1.8,-1.8,3,-3,4.5,-4.5,6,-6,8,-8,11,-11]:[0,.18,-.18,.38,-.38,.7,-.7,1.15,-1.15,1.8,-1.8,2.8,-2.8];
  for(const t of tries){
   const spot=point(t.x),angle=Math.atan2(spot.y-cue.y,spot.x-cue.x);
   const speeds=mode==='kick'||mode==='bank'?[1.8,2.35,2.9,1.4,3.55]:sense!==null||mode==='leave'?[1.45,1.8,2.15,2.5,2.9,3.4,1.1,1.28,3.8,4.25]:[t.run>4?1.75:1.32,1.55,1.95,2.3,2.75,3.2,1.10];
   const follows=sense===1?[.55,.75,.35,.9,.2]:sense===-1?[-.6,-.8,-1,-.42]:sense===0?[-.35,-.5,-.2,-.7,0,-.9,.15]:mode==='leave'?[0,.42,-.5,.66,-.8]:[0,.38];
   const sides=skill==='spinRail'?[-.4,.4,-.7,.7]:[0];
   for(const sideSpin of sides)for(const follow of follows)for(const speed of speeds)for(const off of dx){
    const aim=polar(angle,off*Math.PI/180);if(!aim)continue;
    const {hit,pockets,rails,rest}=__strokeTrial({aim,speed,follow,sideSpin,cueElevationDeg});
    if(!rest?.active||hit?.objIds?.length!==1||hit.objId!==t.id||pockets.some(e=>!e.id))continue;
    const before=rails.filter(e=>!e.id&&e.t<hit.t);
    if(before.length!==(mode==='kick'?1:0))continue;
    const potted=pockets.find(e=>e.id===t.id&&e.pocket===pocketIds[t.p]);
    if(mode!=='kick'&&!potted)continue;
    if(mode==='bank'&&rails.filter(e=>e.id===t.id&&e.t<potted.t).length!==1)continue;
    if(mode==='leave'&&!zone.some(poly=>inZone({x:rest.x/L,y:rest.y/W},poly)))continue;
    if(skill==='spinRail'&&rails.filter(e=>!e.id&&e.t>hit.t).length<1)continue;
    if(sense!==null){
     if(sense<0&&follow>=0||sense>0&&follow<=0)continue;
     const ratio=hit.motion.rollRatio,x=rest.x-hit.cuePos.x,y=rest.y-hit.cuePos.y,projected=x*hit.normal.x+y*hit.normal.y;
     if(sense===0&&Math.abs(ratio)>.125)continue;
     if(sense===1&&ratio<.38||sense===-1&&ratio>-.15)continue;
     if(hit.cutAngle<.065&&(sense===0&&Math.hypot(x,y)>.055||sense===1&&projected<.06||sense===-1&&projected>-.045))continue;
     if(n===850&&rest.y>.29||n===851&&Math.abs(rest.y-cue.y)>.25)continue;
    }
    return {n,i,row:[speed,follow,sideSpin,cueElevationDeg,t.id,t.p,mode]};
   }
  }
  return {n,i};
 });
};
(async()=>{
 let browser;const server=spawn(process.execPath,['tests/range-server.cjs','8893'],{cwd:root});
 try{
  await new Promise((ok,no)=>{server.stdout.once('data',ok);server.once('error',no);server.once('exit',s=>no(Error('Server '+s)));});
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-timer-throttling','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const ceiling=process.env.STROKE_LIMIT||jobList.length,jobs=jobList.slice(0,ceiling),output=[],chunks=[];
  for(let i=0;i<jobs.length;i+=9)chunks.push(jobs.slice(i,i+9));
  let progress=0;
  await Promise.all(Array.from({length:6},async()=>{
   const c=await browser.newContext({serviceWorkers:'block'}),p=await c.newPage();
   await p.route(u=>u.pathname==='/',r=>r.fulfill({body:engine,contentType:'text/html'}));
   await p.goto('http://127.0.0.1:8893/?train=1',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.__strokeTrial&&window.BilliardsDrillGeometry&&window.billiardsMenuReady);
   await p.evaluate(()=>{window.__bulkStroke=true;});
   for(let list;(list=chunks.shift());){
    output.push(...await p.evaluate(trials,list));
    if(output.length>=progress||!chunks.length){console.log(output.length+'/'+jobs.length+' candidates checked, '+output.filter(x=>x.row).length+' verified');progress=output.length+100;}
   }
   await c.close();
  }));
  assert.equal(output.length,jobs.length);
  const result={};
  for(const {n,i,row} of output.sort((a,b)=>a.n-b.n||a.i-b.i))if(row)(result[n]??={})[i]=row;
  const body="(function(root){\n'use strict';\n// Generated by scripts/check-learning-lab-strokes.cjs.\nconst data="+JSON.stringify(result)+";\nif(typeof module==='object'&&module.exports)module.exports=data;else root.BilliardsDrillStrokeData=data;\n})(typeof window!=='undefined'?window:globalThis);\n";
  if(process.env.STROKE_LIMIT)return;
  if(process.argv.includes('--write'))fs.writeFileSync(out,body);else assert.equal(fs.readFileSync(out,'utf8'),body);
  console.log('Representative shots',JSON.stringify([849,850,851,877,995,1325].map(n=>[n,result[n]||null])));
 }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
