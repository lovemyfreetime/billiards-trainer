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
// Teaching marks are independent of the player's aim. Exact objectives and
// optional geometric examples use different symbols and line styles.
function intent(drill,v,lesson){
 const words=[lesson.rewritten?.mission,lesson.rewritten?.shot,lesson.what].filter(Boolean).join(' ');
 const title=(lesson.rewritten?.title||lesson.title)+' '+drill.skill;
 const ids=new Set(v.balls.map(([id])=>id)),reference=lesson.reference;
 const id=(s,re)=>{const n=+s.match(re)?.[1];return n&&ids.has(n)?n:null;};
 const named=id(words,/(?:pot|pocket|make|bank|cut|clip|hit|contact|reach|send|on|to|toward(?:s)?) (?:the )?(\d{1,2})(?:-ball| ball)?\b/i);
 const transfer=title.match(/\b(?:shape|run|roll|move) (?:from |the )?(\d{1,2}) to (?:the )?(\d{1,2})\b/i);
 const next=(ids.has(+transfer?.[2])?+transfer[2]:null)||id(words,/(?:leave (?:a shot on |yourself (?:a (?:playable )?shot on )?)(?:the )?|(?:into )?position (?:on|for) (?:the )?)(\d{1,2})\b/i);
 const count=+(title+' '+words).match(/\b(one|two|three|four|[1-4])[- ](?:cushions?|rails?)\b/i)?.[1]||
  ({one:1,two:2,three:3,four:4})[(title+' '+words).match(/\b(one|two|three|four)[- ](?:cushions?|rails?)\b/i)?.[1]?.toLowerCase()]||0;
 const direction=words.match(/\b(upper|lower|top|bottom|near|far)[ -](?:(left|right) corner|(side) pocket)/i);
 const y=direction&&/lower|bottom|near/i.test(direction[1])?1:0;
 const port=direction&&/pocket|pot|make|send/i.test(words)?[direction[2]?(/left/i.test(direction[2])?0:1):.5,y]:null;
 // These two short-rail diagrams put the 1 beyond the group on the rail.
 const knownTarget=lesson.number===1313||lesson.number===1325?1:null;
 const source=id(title,/[·–-]\s*(\d{1,2})(?:\s+ball|[- ]ball)\b/i);
 const mode=v.pairs?'pairs':/\bsafety\b|hide or separate/i.test(title)?'safety':
  /\bbank\b/i.test(title)||v.bank||reference?.kind==='bank'?'bank':
  /\bkick\b/i.test(title)||reference?.kind==='kick'?'kick':
  /elevated bridge|bridge over|bridge across/i.test(title)?'bridge':
  /\bjump\b|airborne/i.test(title)?'jump':
  /mass[eé]|swerve|curve (?:out|around)/i.test(title)?'curve':
  /break and spread|\bbreak(?:s| the rack| from)\b|butterfly|split.*pocket/i.test(title)?'split':
  /combination|carom/.test(title.toLowerCase())&&!/pocket .*cut shot/i.test(words)?'chain':
  /cushion route|sidespin and rail response|multi.cushion/i.test(title)?'rail':
  /stun|stop shot|freeze the white/i.test(title+' '+words)?'stop':
  /\bdraw\b|pull back/i.test(title+' '+words)?'draw':
  /\bfollow\b|roll forward/i.test(title+' '+words)?'follow':'pot';
 return {mode,count,id:v.target||knownTarget||(ids.has(+transfer?.[1])?+transfer[1]:null)||reference?.id||named||source,
  next,pocket:v.pocket||v.requiredPocket||port||(reference?.pocket>=0?[reference.pocket%3/2,Math.floor(reference.pocket/3)]:null),
  prescribed:!!(v.pocket||v.requiredPocket||port||reference?.kind==='pot'&&!lesson.rotation),
  aim:v.aim||null,compare:/throw|compare (?:slow|firm)/i.test(title+' '+words)};
}
function rebounding(from,to,balls,skip,{L,W,R},count){
 const rails=[{xy:'x',stop:R,max:W},{xy:'x',stop:L-R,max:W},{xy:'y',stop:R,max:L},{xy:'y',stop:W-R,max:L}];
 const reflect=(p,r)=>({...p,[r.xy]:2*r.stop-p[r.xy]});
 const reflectAll=(p,rs)=>rs.reduceRight(reflect,p);
 const options=[];
 function check(seq){
  let a=from,total=0;const pts=[];
  for(let i=0;i<seq.length;i++){
   const r=seq[i],dest=reflectAll(to,seq.slice(i)),t=(r.stop-a[r.xy])/(dest[r.xy]-a[r.xy]);
   if(!(t>1e-5&&t<1-1e-5))return;
   const q=point(a.x+t*(dest.x-a.x),a.y+t*(dest.y-a.y)),u=r.xy==='x'?q.y:q.x;
   if(u<3.5*R||u>r.max-3.5*R||r.xy==='y'&&Math.abs(u-L/2)<3.4*R||
    clearance(a,q,balls,skip)<2.04*R)return;
   total+=dist(a,q);pts.push(q);a=q;
  }
  if(clearance(a,to,balls,skip)<2.04*R)return;
  options.push({pts,travel:total+dist(a,to)});
 }
 function walk(seq){
  if(seq.length===count){check(seq);return;}
  for(const r of rails)if(r!==seq.at(-1))walk([...seq,r]);
 }
 if(count>0&&count<=4)walk([]);
 return options.sort((a,b)=>a.travel-b.travel);
}
function teaching(lesson,f,{sameStart=true,authored=lesson.guides||[]}={}){
 const out=[],plan=lesson.intent;if(!plan)return out;
 const {L,W,R,balls}=f,white=balls.find(b=>b.id===0);
 if(!white)return out;
 const objects=balls.filter(b=>b.id>0).sort((a,b)=>a.id-b.id);
 const xy=p=>[p.x/L,p.y/W],world=q=>point(q[0]*L,q[1]*W);
 const mark=(shape,role,p,scale=1,extra={})=>out.push({shape,role,points:[xy(p)],radius:scale*R/L,...extra});
 const line=(role,ps,example=false)=>{if(ps.length>=2&&dist(ps[0],ps[1])>R*.7)out.push({shape:'teachingArrow',role,points:ps.map(xy),example});};
 const own=r=>authored.some(a=>a.shape!=='label'&&a.role===r);
 const authoredPath=r=>authored.find(a=>a.shape==='arrow'&&a.role===r);
 const onCloth=(p,pad=R)=>point(Math.max(pad,Math.min(L-pad,p.x)),Math.max(pad,Math.min(W-pad,p.y)));
 const inside=p=>p.x>=R&&p.x<=L-R&&p.y>=R&&p.y<=W-R;
 const portMark=(p,example=false)=>{
  const q=onCloth(p,R*1.52);
  mark('pocket','target',q,1.06,{example,toward:xy(p)});
 };
 const badge=(b,role,n)=>mark(n?'step':'focus',role,b,1.48,{step:n,ball:b.id});
 const cushion=(b,n,example=false)=>mark('checkpoint','rail',onCloth(b,R*1.03),.66,{step:n,example});
 const sorted=objects.filter(b=>!lesson.group||b.id===8||(lesson.group==='solids'?b.id<8:b.id>8));
 let activePair=null;
 if(lesson.pairs){
  activePair=lesson.pairs.find(a=>a.every(id=>objects.some(b=>b.id===id)))||lesson.pairs.find(a=>a.some(id=>objects.some(b=>b.id===id)));
 }
 const by=id=>objects.find(b=>b.id===id);
 const pair=activePair?.map(by).filter(Boolean)||[];
 const auth=authoredPath('target'),start=auth&&world(auth.points[0]);
 const bSource=start&&objects.find(b=>dist(b,start)<R*1.15);
 const untilMoved=sameStart||lesson.ballInHand&&objects.length>0;
 const picked=(lesson.rotation?sorted[0]:pair[0])||(untilMoved?(by(plan.id)||bSource):null);
 const suggestedNext=untilMoved?by(plan.next):null;
 const routeMode=['rail','kick','bank'].includes(plan.mode);
 const blockersMode=['bridge','jump','curve'].includes(plan.mode);
 const required=untilMoved&&plan.pocket?world(plan.pocket):null;
 const destination=auth&&world(auth.points.at(-1));
 const destIsPocket=destination&&pockets(L,W).find(p=>dist(p,destination)<3.6*R);
 const potMode=!routeMode&&!blockersMode&&!['safety','split','chain','pairs'].includes(plan.mode);
 // Maintain a real next-ball relationship as balls are removed in rotation.
 const next=lesson.rotation?sorted[1]:pair[1]||suggestedNext;
 if(next&&!own('next')&&next!==picked)badge(next,'next',2);
 if(next&&!own('leave')&&!own('example')&&!lesson.pairs){
  const window=windowFor(next,f,[picked?.id].filter(Boolean),lesson.requiredPocket?world(lesson.requiredPocket):null);
  if(window)out.push({shape:'zone',role:'example',points:window.points.map(xy)});
 }
 if(destIsPocket)for(const g of authored.filter(g=>g.shape==='arrow'&&g.role==='target')){
  const destination=world(g.points.at(-1)),p=pockets(L,W).find(p=>dist(p,destination)<3.6*R);
  if(p&&!out.some(q=>q.shape==='pocket'&&dist(world(q.toward),p)<R))portMark(p);
 }
 if(!objects.length){
  if(own('landing')||own('leave')||own('lane'))return out;
  const dir=plan.aim?norm(world(plan.aim).x-white.x,world(plan.aim).y-white.y):point(white.x<L/2?1:-1,0);
  if(dir){
   // Open-ended speed drills have a suggested corridor, not a scoring window.
   let q=onCloth(point(white.x+dir.x*L*.36,white.y+dir.y*L*.36));
   if(plan.mode==='rail'){
    // This layout asks for rebounds but doesn't supply a scoring finish.
    const x=white.x<L/2?L-R:R;
    q=point(x,W*(white.y<W/2?.65:.35));
    const y=white.y<W/2?W-R:R;
    const e=point(x-(y-q.y)*(x-white.x)/(q.y-white.y),y);
    if(e.x>=R&&e.x<=L-R){line('route',[white,q,e],true);cushion(q,1,true);cushion(e,2,true);}
    else{line('route',[white,q],true);cushion(q,1,true);}
   }else line('route',[white,q],true);
   if(!own('route'))mark('focus','route',white,1.43);
  }
  return out;
 }
 if(!untilMoved&&!lesson.rotation&&!lesson.pairs)return out;
 if(plan.mode==='split'){
  const first=(plan.aim?objects.slice().sort((a,b)=>dist(a,world(plan.aim))-dist(b,world(plan.aim))):objects.slice().sort((a,b)=>dist(a,white)-dist(b,white)))[0];
  if(!own('route'))line('route',[white,first],!plan.aim);
  if(!own('target'))mark('burst','target',first,1.75);
  if(lesson.number===1353){for(const p of pockets(L,W))portMark(p); }
  return out;
 }
 if(plan.mode==='pairs'){
  if(picked)badge(picked,'target',1);
  if(picked){
   const d=norm(picked.x-white.x,picked.y-white.y);
   if(d){
    const q=point(picked.x-d.x*2*R,picked.y-d.y*2*R);
    mark('stop','leave',q,.75);
    if(clearance(white,q,balls,[0,picked.id])>2.02*R)line('route',[white,q],true);
   }
  }
  return out;
 }
 const pickNearest=()=>objects.slice().sort((a,b)=>dist(a,white)-dist(b,white))[0];
 const openings=(candidates,pocket=null)=>candidates.flatMap(b=>{
  if(!pocket){const a=opening(b,white,f);return a?[{b,a}]:[];}
  const v=norm(pocket.x-b.x,pocket.y-b.y);
  if(!v)return [];
  const impact=point(b.x-2*R*v.x,b.y-2*R*v.y),u=norm(impact.x-white.x,impact.y-white.y);
  if(!u||!inside(impact)||angle(u,v)>68*rad||clearance(white,impact,balls,[0,b.id])<2.04*R||clearance(b,pocket,balls,[0,b.id])<2.04*R)return [];
  return [{b,a:{p:pocket,impact,v,score:dist(b,pocket)+dist(white,impact)*.55+angle(u,v)*1.2}}];
 }).sort((a,b)=>a.a.score-b.a.score)[0];
 const target=picked||((potMode&&!auth)?openings(sorted,required)?.b:null)||pickNearest();
 if(!target)return out;
 if(!own('target')&&!own('contact'))badge(target,'target',lesson.rotation?1:0);
 if(plan.mode==='safety'){
  // Don't imply a pot or a compulsory hide unless supplied by this drill.
  const safeDirection=norm(target.x-white.x,target.y-white.y);
  if(safeDirection)mark('shield','route',onCloth(point(white.x+safeDirection.y*R*3,white.y-safeDirection.x*R*3)),.8);
  if(!own('route')&&clearance(white,target,balls,[0,target.id])>2.04*R)line('route',[white,target],true);
  return out;
 }
 if(blockersMode){
  const blocks=objects.filter(b=>b!==target).map(b=>{
   const align=norm(target.x-white.x,target.y-white.y);
   if(!align)return null;
   const along=(b.x-white.x)*align.x+(b.y-white.y)*align.y,side=Math.abs((b.x-white.x)*align.y-(b.y-white.y)*align.x);
   return {b,along,side};
  }).filter(Boolean);
  const candidates=plan.mode==='bridge'?blocks.filter(q=>q.along<R&&q.along>-9*R&&q.side<3.5*R):blocks.filter(q=>q.along>0&&q.along<dist(white,target)&&q.side<4.2*R);
  candidates.sort((a,b)=>a.side-b.side||Math.abs(a.along)-Math.abs(b.along));
  for(const {b} of candidates.slice(0,plan.mode==='bridge'?1:2))mark('hazard','hazard',b,1.55);
  const glyph=onCloth(point(white.x+(white.x<L/2?1:-1)*R*2.65,white.y+(white.y<W/2?1:-1)*R*1.5));
  mark(plan.mode,'route',glyph,1.15);
  // No straight or curved flight is drawn unless authored. The glyph calls
  // attention to cue elevation, not to an unverified clearance or landing.
  if(required&&!destIsPocket&&!own('target'))portMark(required);
  return out;
 }
 if(plan.mode==='kick'&&!own('route')){
  const n=plan.count||1,choice=rebounding(white,target,balls,[0,target.id],f,n).find(r=>clearance(white,r.pts[0],[target],[])>2.04*R);
  if(choice){line('route',[white,...choice.pts,target],true);choice.pts.forEach((q,i)=>cushion(q,i+1,true));}
  else mark('checkpoint','rail',onCloth(point(white.x+(white.x<L/2?1:-1)*R*2.4,white.y+(white.y<W/2?1:-1)*R*1.5)),.88,{example:true,step:n>1?n:null});
  return out;
 }
 if(plan.mode==='bank'&&!own('target')){
  const options=(required?[required]:pockets(L,W)).flatMap(p=>
   rebounding(target,p,balls,[0,target.id],f,plan.count||1).map(r=>({p,r,a:openings([target],r.pts[0])?.a}))).filter(o=>o.a).sort((a,b)=>a.r.travel-b.r.travel);
  if(options.length){
   const {p,r,a}=options[0];line('route',[white,a.impact],true);line('target',[target,...r.pts,p],true);r.pts.forEach((q,i)=>cushion(q,i+1,true));portMark(p,!required);
  }else {
   if(required)portMark(required);
   // A hollow cushion symbol calls for a bank without prescribing a path
   // when no unobstructed one-rail reference fits this opening layout.
   const q=onCloth(point(target.x+(target.x<L/2?1:-1)*R*3.25,target.y+(target.y<W/2?1:-1)*R*2.15));
   mark('checkpoint','rail',q,.84,{example:true});
  }
  return out;
 }
 if(plan.mode==='rail'){
  if(!own('rail')&&authoredPath('route')){
   const path=authoredPath('route').points.slice(1,-1).map(world).filter(q=>Math.min(q.x,L-q.x,q.y,W-q.y)<2.5*R);
   path.forEach((q,i)=>cushion(q,i+1));
  }
  if(!own('route')&&!own('rail')){
   const rails=(f.rails||[]).filter(q=>q.id===0);
   if(rails.length)cushion(rails[0],1,true);
   else{
    const starts=rebounding(white,target,balls,[0,target.id],f,plan.count||1)
     .filter(r=>clearance(white,r.pts[0],[target],[])>2.04*R);
    if(starts.length){const a=starts[0].pts;line('route',[white,...a,target],true);a.forEach((q,i)=>cushion(q,i+1,true));}
    else mark('checkpoint','rail',onCloth(point(white.x+(white.x<L/2?1:-1)*R*2.4,white.y+(white.y<W/2?1:-1)*R*1.5)),.68,{example:true});
   }
  }
  return out;
 }
 if(plan.mode==='chain'){
  if(!own('route')&&picked&&clearance(white,picked,balls,[0,picked.id])>2.04*R)line('route',[white,picked],true);
  if(next&&!own('next'))mark('focus','next',next,1.35);
  if(!out.some(g=>g.shape==='teachingArrow')&&!own('route')){
   const dir=norm(target.x-white.x,target.y-white.y);
   if(dir)mark('crosshair','contact',onCloth(point(target.x-2.3*R*dir.x,target.y-2.3*R*dir.y)),.56,{example:true});
  }
  return out;
 }
 const choice=openings([target],destIsPocket||required);
 const optional=!plan.prescribed||!required;
 if(!own('target')&&(required||choice))portMark(required||choice.a.p,optional);
 if(!own('target')&&choice)line('target',[target,choice.a.p],optional);
 if(!own('route')&&choice)line('route',[white,choice.a.impact],optional);
 if(!choice&&!own('route')&&!own('contact')&&!required){
  const vec=norm(target.x-white.x,target.y-white.y);
  if(vec){
   const h=point(target.x-2*R*vec.x,target.y-2*R*vec.y);
   if(inside(h)&&dist(white,h)>R&&clearance(white,h,balls,[0,target.id])>2.02*R)line('route',[white,h],true);
   else if(!own('target')&&!next)mark('crosshair','contact',onCloth(point(target.x-R*2.22*vec.x,target.y-R*2.22*vec.y)),.58,{example:true});
  }
 }
 if(!own('contact')&&(plan.compare||['stop','draw','follow'].includes(plan.mode))){
  const v=choice?.a.v||norm(target.x-white.x,target.y-white.y);
  if(!v)return out;
  const h=choice?.a.impact||onCloth(point(target.x-v.x*2*R,target.y-v.y*2*R));
  if(plan.mode==='stop')mark('stop','leave',h,.77,{example:!choice});
  else if(plan.mode==='draw'||plan.mode==='follow'){
   const sign=plan.mode==='draw'?-1:1,q=onCloth(point(h.x+sign*v.x*R*4,h.y+sign*v.y*R*4));
   // A short chevron shows the stroke idea, not a claimed resting point.
   mark(plan.mode,'route',q,.84,{toward:xy(onCloth(point(q.x+sign*v.x*R,q.y+sign*v.y*R)))});
  }else mark('crosshair','contact',h,.54);
 }
 return out;
}
const api={build,profile,styles,opening,windowFor,clearance,intent,teaching};
if(typeof module==='object'&&module.exports)module.exports=api;else root.BilliardsDrillVisuals=api;
})(typeof window!=='undefined'?window:globalThis);
