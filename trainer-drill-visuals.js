(function(root){
'use strict';
const rad=Math.PI/180, EPS=1e-9;
const styles={
 object:'Gold marks the object ball’s predicted finish. Orange is its target. The cyan ring shows the cue ball’s finish for comparison.',
 aim:'Gold marks the intended object-ball line when known. Use the contact ring to check thickness before changing your stroke.',
 throw:'Gold is the intended line when known. The fine dashed line follows the predicted departure. Compare them at the same contact before changing aim.',
 stroke:'Cyan shows the predicted cue-ball route. Its end ring is where this stroke would finish, not a scoring target.',
 rail:'Blue rings show this stroke’s predicted cushion contacts. If there is a gold checkpoint, compare the actual prediction with that intended bank point.',
 safety:'Cyan marks the cue-ball finish and gold marks the first object ball’s finish. Compare both positions before committing to the safety.',
 pattern:'The small ring identifies the next ball. A dashed purple window, if shown, is one possible leave for it, not a prescribed route or scoring zone.',
 cluster:'The paths split at contact. Watch the first ball that moves off your plan instead of chasing every ball at once.',
 pairs:'Only the active pair is marked. The cyan ring tells you if the predicted cue-ball finish still lets you reach another pair.',
 air:'Cyan shows the projected route on the cloth. It does not show height or certify that the cue ball clears an obstacle.',
};
function profile(d){
 const n=d.sourceId,k=d.skill;
 if(d.catalog==='papus'){
  if(n<=32)return 'aim';
  if(n<=64)return 'throw';
  if(n<=112)return 'cluster';
  if(n<=168)return 'pattern';
  return 'cluster';
 }
 if(/Jump|Massé|Elevated bridge/i.test(k))return 'air';
 if(/Safety and escape/i.test(k))return 'safety';
 if(/rail response|kick|cushion route|object-ball bank/i.test(k))return 'rail';
 if(/runout|nine-ball/i.test(k))return 'pattern';
 if(/throw/i.test(k))return 'throw';
 if(/cut angle/i.test(k))return 'aim';
 if(/break|combination|challenge/i.test(k))return 'cluster';
 return 'stroke';
}
const point=(x,y)=>({x,y});
const norm=(x,y)=>{const r=Math.hypot(x,y);return r>EPS?point(x/r,y/r):null;};
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const angle=(u,v)=>Math.acos(Math.max(-1,Math.min(1,u.x*v.x+u.y*v.y)));
const pockets=(L,W)=>[0,W].flatMap(y=>[0,L/2,L].map(x=>point(x,y)));
function clearance(a,b,balls,ignore){
 const dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;
 return Math.min(Infinity,...balls.filter(q=>!ignore.includes(q.id)).map(q=>{
  const t=d2>EPS?Math.min(1,Math.max(0,((q.x-a.x)*dx+(q.y-a.y)*dy)/d2)):0;
  return Math.hypot(q.x-a.x-t*dx,q.y-a.y-t*dy);
 }));
}
function opening(next,cb,f,ignore=[]){
 const results=[],{L,W,R,balls}=f,distCue=cb?dist(cb,next):null;
 if(distCue!==null&&distCue<2*R)return null;
 for(const p of pockets(L,W)){
  const v=norm(p.x-next.x,p.y-next.y);
  if(!v||clearance(next,p,balls,[next.id,0,...ignore])<2.05*R)continue;
  const impact=point(next.x-2*R*v.x,next.y-2*R*v.y);
  if(impact.x<R||impact.x>L-R||impact.y<R||impact.y>W-R)continue;
  if(cb){
   const u=norm(impact.x-cb.x,impact.y-cb.y);
   if(!u||angle(u,v)>68*rad||clearance(cb,impact,balls,[next.id,0,...ignore])<2.05*R)continue;
   results.push({p,impact,v,score:dist(next,p)+dist(cb,impact)*.55+angle(u,v)*1.2});
  }else results.push({p,impact,v,score:dist(next,p)});
 }
 return results.sort((a,b)=>a.score-b.score)[0]||null;
}
function windowFor(next,f,removed=[],required=null){
 const {L,W,R,balls}=f;
 for(const pocket of (required?[required]:pockets(L,W).sort((a,b)=>dist(next,a)-dist(next,b)))){
  const v=norm(pocket.x-next.x,pocket.y-next.y);
  if(!v||clearance(next,pocket,balls,[next.id,0,...removed])<2.05*R)continue;
  const o=point(next.x-2*R*v.x,next.y-2*R*v.y);
  for(const depth of [.79,.59,.43,.33]){
   for(const side of [1,-1]){
    const points=[];
    for(const [z,a] of [[depth*.74,7],[depth,7],[depth,22],[depth*.74,22]]){
     const c=Math.cos(a*rad),s=Math.sin(a*rad)*side;
     points.push(point(o.x-z*(v.x*c-v.y*s),o.y-z*(v.y*c+v.x*s)));
    }
    const mean=point(points.reduce((s,p)=>s+p.x,0)/4,points.reduce((s,p)=>s+p.y,0)/4);
    if([...points,mean].every(p=>p.x>.155&&p.x<L-.155&&p.y>.155&&p.y<W-.155&&
      clearance(p,o,balls,[next.id,0,...removed])>=2.7*R))return {points,pocket};
   }
  }
 }
 return null;
}
function build(lesson,f){
 const out=[],{L,W,R}=f;
 const xy=p=>[p.x/L,p.y/W];
 const ring=(p,role,size=1.27)=>{if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y))out.push({shape:'circle',role,points:[xy(p)],radius:R*size/L});};
 const trace=(pts,role)=>{if(pts.length>=2)out.push({shape:'trace',role,points:pts.map(xy)});};
 const cue=f.balls.find(x=>x.id===0);
 const allowed=f.balls.filter(x=>x.id>0&&(!lesson.group||x.id===8||(lesson.group==='solids'?x.id<8:x.id>8)));
 const hit=f.hit,own=lesson.guides||[], kind=lesson.visuals||'stroke', authored=r=>own.some(g=>g.role===r&&g.shape!=='label');
 const end=(id,role,size)=>{const p=f.ends?.find(b=>b.id===id&&b.active);if(p&&!f.potted?.includes(id))ring(p,role,size);};
 if(kind==='pattern'){
  const sorted=[...allowed].sort((a,b)=>lesson.group?(a.id===8?20:a.id)-(b.id===8?20:b.id):a.id-b.id);
  const first=lesson.rotation?sorted[0]:hit?sorted.find(b=>b.id===hit.objId):null;
  // Rotation has a real next ball. Show a geometric reference even before a
  // make, so the learner can compare it to this stroke's predicted finish.
  // For free-order drills don't invent a required second ball.
  const next=lesson.rotation&&first?sorted.find(b=>b.id!==first.id):null;
  if(next){
   const scored=f.potted?.includes(first.id)&&!f.potted.includes(0);
   const remain=scored?(f.ends||[]).filter(b=>b.active&&b.id&&!f.potted.includes(b.id)):f.balls.filter(b=>b.id!==first.id);
   const after=remain.find(b=>b.id===next.id);
   if(after){
    ring(after,'next',1.42);
    if(!authored('leave')){
     const zone=windowFor(after,{...f,balls:remain},[],lesson.requiredPocket?point(lesson.requiredPocket[0]*L,lesson.requiredPocket[1]*W):null);
     if(zone)out.push({shape:'zone',role:'example',points:zone.points.map(xy)});
    }
   }
  }
  if(lesson.requiredPocket){
   const [x,y]=lesson.requiredPocket;
   ring(point(Math.max(R,Math.min(L-R,x*L)),Math.max(R,Math.min(W-R,y*W))),'target',1.08);
  }
  end(0,'finish');
 }else if(kind==='rail'){
  const id=lesson.bank?lesson.target:hit?.objId;
  const cueRails=(f.rails||[]).filter(e=>e.id===0);
  const objRails=(f.rails||[]).filter(e=>e.id===id);
  const line=lesson.routeBall==='object'||lesson.bank?objRails:lesson.routeBall==='cue'?cueRails:cueRails.length?cueRails:objRails;
  for(const p of line.slice(0,3))ring(p,'rail',.77);
  if(!f.nativeTrajectories&&!authored('route')){
   if(cue)trace([cue,...cueRails.slice(0,3)],'route');
   if(line===objRails&&hit)trace([hit.objPos,...objRails.slice(0,3)],'target');
  }
  end(0,'finish');
 }else if(kind==='object'){
  if(lesson.objectTarget)end(lesson.objectTarget,'objectFinish',1.35);
  end(0,'finish');
 }else if(kind==='safety'){
  end(0,'finish',1.6);
  if(hit)end(hit.objId,'objectFinish',1.48);
 }else if(kind==='aim'||kind==='throw'){
  if(hit&&!authored('target')&&kind==='throw'){
   const ob=f.balls.find(b=>b.id===hit.objId);
   const open=ob&&opening(ob,cue,f);
   const ref=lesson.pocket?point(lesson.pocket[0]*L,lesson.pocket[1]*W):open?.p;
   if(ref&&ob)trace([ob,ref],'reference');
  }
  if(hit)ring(point(hit.cuePos.x+hit.normal.x*R,hit.cuePos.y+hit.normal.y*R),'contact',.28);
 }else if(kind==='pairs'){
  const pair=lesson.pairs?.find(a=>a.includes(hit?.objId));
  for(const id of pair||[]){
   const ball=f.balls.find(b=>b.id===id);
   if(ball)ring(ball,'next',1.29);
  }
  end(0,'finish');
 }else if(kind==='cluster'){
  if(hit)for(const id of (hit.objIds||[hit.objId]).slice(0,3)){
   const b=f.balls.find(b=>b.id===id);
   if(b)ring(b,'next',1.38);
  }
  end(0,'finish');
 }else end(0,'finish');
 if(f.potted?.includes(0)){
  const e=f.pockets?.find(x=>x.id===0),names={TL:[0,0],TM:[.5,0],TR:[1,0],BL:[0,1],BM:[.5,1],BR:[1,1]};
  const p=e&&names[e.pocket];
  if(p)ring(point(Math.max(R,Math.min(L-R,p[0]*L)),Math.max(R,Math.min(W-R,p[1]*W))),'scratch',1.1);
 }
 if(out.length===0&&!hit&&cue)ring(cue,'setup',1.28);
 return out;
}
const api={build,profile,styles,opening,windowFor,clearance};
if(typeof module==='object'&&module.exports)module.exports=api;else root.BilliardsDrillVisuals=api;
})(typeof window!=='undefined'?window:globalThis);
