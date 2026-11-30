/* Portable Shot Map packages share the same layout validator as table files. */
(function(root){
 'use strict';
 const node=typeof module!=='undefined'&&module.exports;
 const equipment=node?require('./trainer-international.js'):root.BilliardsInternational;
 const layouts=node?require('./trainer-layout-files.js'):root.BilliardsLayoutFiles;
 const FORMAT='billiards-trainer-shot-map',MAX_BYTES=8_000_000;
 const pockets=new Set(['TL','TM','TR','BL','BM','BR']);
 const name=value=>String(value||'').trim().slice(0,60)||'Runout';
 const filename=value=>(name(value).replace(/[<>:"/\\|?*\u0000-\u001f]/g,'-').replace(/[. ]+$/,'')||'Runout')+'.shot-map.billiards.json';
 const sameTable=(a,b)=>!!a&&!!b&&['L','W','R','type'].every(k=>a[k]===b[k]);
 const rackCount={'3ball':3,'6ball':6,'7ball':7,'8ball':15,'9ball':9,'10ball':10};
 function isPackedRack(state){
  if(!state?.guidanceBreak||!Object.hasOwn(rackCount,state.setupMode)||!(state.ballR>0)||!Array.isArray(state.balls))return false;
  const balls=state.balls.filter(b=>b.id>0&&!b.marker&&b.active!==false);
  if(balls.length!==rackCount[state.setupMode])return false;
  const linked=new Set([balls[0]]),limit=(state.ballR*2.25)**2;
  for(const a of linked)for(const b of balls)if((a.x-b.x)**2+(a.y-b.y)**2<=limit)linked.add(b);
  return linked.size===balls.length;
 }
 function isBreakShot(shot){
  if(typeof shot.breakShot==='boolean')return shot.breakShot;
  const start=shot.layouts?.start;
  return !!start&&shot.routes.some(r=>r.id>0&&r.distance>0)&&
   isPackedRack({...start.layout,...start.state,balls:start.layout?.balls});
 }
 function readLayout(raw){
  const file=layouts.parse(JSON.stringify(raw)),{tableL:L,tableW:W,ballR:R,balls}=file.layout;
  const positions=new Map((raw.layout||raw).balls.map(b=>[b.id,b]));
  // The general-purpose importer snaps loose photos/layouts inside the rails.
  // A committed runout can finish in a jaw, so restore its exact valid centers.
  for(const b of balls){
   const {x,y}=positions.get(b.id);
   if(x<-2*R||x>L+2*R||y<-2*R||y>W+2*R)throw Error('Invalid saved ball position.');
   b.x=x;b.y=y;
  }
  return file;
 }
 function parse(text){
  if(text.length>MAX_BYTES)throw Error('Shot Map package is too large.');
  const p=JSON.parse(text);
  if(p?.format!==FORMAT||p.version!==1||!Array.isArray(p.shots)||!p.shots.length||p.shots.length>1000)
   throw Error('Choose a valid Shot Map package.');
  let firstTable,totalPoints=0;
  const shots=p.shots.map(s=>{
   const t=s?.table;
   if(!t||![t.L,t.W,t.R].every(Number.isFinite)||!(t.L>.2&&t.L<20&&t.W>.2&&t.W<20&&t.R>.005&&t.R<Math.min(t.L,t.W)/4)||equipment.tableType(t.type)!==t.type)
    throw Error('Invalid shot-map table.');
   const {L,W,R,type}=t,table={L,W,R,type};
   if(firstTable&&!sameTable(firstTable,table))throw Error('The shots are from different tables.');
   firstTable=table;
   if(equipment.ballSet(s.set)!==s.set||!Array.isArray(s.routes)||s.routes.length>100)throw Error('Invalid shot-map balls.');
   const lastId=equipment.maxId(s.set),validId=id=>Number.isInteger(id)&&id>=0&&id<=lastId;
   const seen=new Set();
   const routes=s.routes.map(r=>{
    if(!r||!validId(r.id)||seen.has(r.id)||!Number.isFinite(r.distance)||r.distance<0||r.distance>600||
       r.pocket!=null&&!pockets.has(r.pocket)||!Array.isArray(r.points)||!r.points.length)
     throw Error('Invalid shot-map path.');
    seen.add(r.id);totalPoints+=r.points.length;if(totalPoints>250_000)throw Error('Shot Map package contains too many positions.');
    const points=r.points.map(v=>{
     if(!Array.isArray(v)||v.length!==2||!v.every(Number.isFinite)||v[0]<-2||v[0]>L+2||v[1]<-2||v[1]>W+2)
      throw Error('Invalid shot-map position.');
     return v;
    });
    return {id:r.id,distance:r.distance,pocket:r.pocket??null,points};
   });
   const raw=s.stroke,stroke=raw==null?null:{speed:raw.speed,follow:raw.follow,sideSpin:raw.sideSpin};
   if(stroke&&(![stroke.speed,stroke.follow,stroke.sideSpin].every(Number.isFinite)||stroke.speed<0||stroke.speed>7||
      Math.abs(stroke.follow)>1||Math.abs(stroke.sideSpin)>1))throw Error('Invalid stroke settings.');
   if(stroke&&raw.diamonds!=null){
    if(!Number.isFinite(raw.diamonds)||raw.diamonds<0)throw Error('Invalid diamond power.');
    stroke.diamonds=raw.diamonds;
   }
   if(stroke&&raw.tip!=null){
    const {sideR,followR}=raw.tip;
    if(!Number.isFinite(sideR)||!Number.isFinite(followR)||Math.hypot(sideR,followR)>.8)throw Error('Invalid cue-tip position.');
    stroke.tip={sideR,followR};
   }
   const firstObjectId=s.firstObjectId??null;
   if(firstObjectId!==null&&(!validId(firstObjectId)||firstObjectId===0))throw Error('Invalid contact ball.');
   const pots=s.pockets??routes.filter(r=>r.pocket);
   if(!Array.isArray(pots)||pots.length>routes.length||pots.some(q=>!q||!validId(q.id)||!pockets.has(q.pocket)||
       !routes.some(r=>r.id===q.id&&r.pocket===q.pocket)))throw Error('Invalid pocket events.');
   function checkout(value){
    if(value==null)return null;
    const file=readLayout(value),d=file.layout;
    if(!sameTable({L:d.tableL,W:d.tableW,R:d.ballR,type:d.tableType||'pool'},table))throw Error('A saved layout does not match its table.');
    return layouts.create(d,file.state);
   }
   const shot={table,set:s.set,routes,pockets:pots.map(({id,pocket})=>({id,pocket})),stroke,firstObjectId,
    layouts:{start:checkout(s.layouts?.start),end:checkout(s.layouts?.end)}};
   shot.breakShot=isBreakShot(typeof s.breakShot==='boolean'?{...shot,breakShot:s.breakShot}:shot);
   return shot;
  });
  return {format:FORMAT,version:1,name:name(p.name),savedAt:typeof p.savedAt==='string'?p.savedAt.slice(0,40):'',shots,objectOnly:p.objectOnly===true};
 }
 function create(label,shots,report,objectOnly){
  return {format:FORMAT,version:1,name:name(label),savedAt:new Date().toISOString(),objectOnly:!!objectOnly,shots:shots.map(shot=>{const {table,set,routes,pockets,stroke,layouts,firstObjectId}=shot;return {table,set,routes,pockets,stroke,layouts,firstObjectId,breakShot:isBreakShot(shot)};}),report};
 }
 const api={MAX_BYTES,name,filename,parse,create,sameTable,readLayout,isPackedRack,isBreakShot};
 if(node)module.exports=api;else root.BilliardsShotMapPackage=api;
})(typeof window!=='undefined'?window:globalThis);
