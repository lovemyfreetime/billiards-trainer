'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),rootRef=p=>path.join(root,p),catalog=require(rootRef('guide/drill-catalogs.json')).drills;
const base=require(rootRef('trainer-drill-lessons.js')),raw=require(rootRef('trainer-drill-adaptations.js')),editorial=require(rootRef('trainer-drill-editorial.js'));
const G=require('./learning-lab-shot-reading.cjs'),C=require('./learning-lab-tip-copy.cjs');
const proofs=require('./learning-lab-start-proofs.json');
const {length,ports,clearance,landmark,nm,pocketWords:pw}=G,{diag,qt,c1}=C;
const staged=process.argv.find(a=>a.startsWith('--unmeasured-report=')), pending=[];
const number=base.number, entries={}, series={}, aliases={}, excluded={};
const getBase=base.baseContent||base.content, baseLead=base.baseLead||base.lead;
const GEOM=require(rootRef('trainer-drill-geometry.js')),recovered=require(rootRef('trainer-drill-recovery.js'));
const oldGroups=new Set([...Object.keys(editorial.groups),...Object.keys(raw.groups)].map(Number));
const prevKept=new Set(Object.keys(raw.lessons).map(Number));
const rows=catalog.map(d=>({d,c:getBase(d),n:number(d)}));
const practiceRows=rows.filter(({c})=>c.variants.length>0);
const recastLessons=new Set();
const pt=p=>[p.x/8,p.y/4],arrow=(role,...p)=>({shape:'arrow',role,points:p.map(pt)}),
 circle=(role,p,radius)=>({shape:'circle',role,points:[pt(p)],radius});
function axisLine(cue){
 for(const v of [[1,0],[-1,0],[0,1],[0,-1]])for(const distance of [3.5,2.5,1.5,1]){
  const p={x:cue.x+v[0]*distance,y:cue.y+v[1]*distance};
  if(p.x>=.75&&p.x<=7.25&&p.y>=.53&&p.y<=3.47)return {p,distance};
 }
 const p={x:cue.x<4?4.7:3.3,y:2};
 return {p,distance:length(cue,p)};
}
const labels={
 pace:'Roll to a called finish',cut:'Read the cut before touching the cue',kick:'Find a legal first contact off a cushion',position:'Choose a side for the next shot',pot:'Call the pocket and watch the first departure',
};
const vetted=(c,v)=>v.guides?.some(g=>g.role==='landing')||c.title==='Multi-cushion speed tiebreaker';
function adaptation(r){
 const {skill,c,shot,balls,cue,target,eligible}=r;
 // Do not reinvent specific editorial copy or an already authored diagram.
 const unspecified=skill==='unresolved'||skill==='challenge'&&c.title==='Shot challenge'||skill==='emptyChallenge'
   ||(r.d.catalog==='p120ts'&&/^(Jump technique|Cue-ball kick|Massé and swerve|Draw|Follow|Stroke delivery)$/.test(c.title));
 const lacksBall=!balls.length;
 if(c.readOnly||recovered[c.number]||vetted(c,r.v))return undefined;
 // These are the obvious unsupportable entries, not a claim that all other
 // exhibition outcomes were solved.
 if(lacksBall&&skill==='emptyChallenge')return null;
 if(unspecified||lacksBall){
  const note='Trainer practice uses this starting layout. It does not claim the original exercise’s route or scoring.';
  if(lacksBall){
   const {p,distance}=axisLine(cue);
   return {type:'lag',label:labels.pace,distance,
    copy:{title:labels.pace,what:`Stop the cue ball in the circle about ${diag(distance)} from this start.`,how:'Call the line and pace, then roll the white without touching a cushion. Give yourself a point for a finish inside the purple circle. Reset to compare three tries.',why:'Without an object-ball collision, the difference between the two finishes is easier to trace to pace.',focus:'Read the direction before the stopping distance.',hint:'Aim through the middle and trim speed in small steps.'},note,
    options:{aim:pt(p),start:{speed:Math.max(.6,Math.min(2.1,Math.sqrt(distance)*.73)),follow:0,sideSpin:0},guides:[arrow('route',cue,p),circle('landing',p,.036)]}};
  }
  if(skill==='jump'||skill==='curve'){
   const h=clearance(cue,target,r.all,[0,target.id]);
   const gap=h?.ball&&h.t>.06&&h.t<.86&&h.dist<.22;
   if(!gap&&balls.length<=2)return null;
   if(gap){
    const type='contact',s=skill==='jump';
    return {type,label:s?'Read the jump to first contact':'Read the curve to first contact',jump:s,blocker:h.ball,note,
     copy:{title:s?'Clear the blocker and check the landing':'Curve around the blocker',what:`Work around ${nm(h.ball)} to reach ${nm(target)} first.`,how:s?'Use the side profile to assess clearance and landing separately. Score first contact only if the ball has already landed. This is a contact study, not a pocketing test.':'Read the bend at the blocker and the line beyond it separately. Score a no-contact pass around the blocker and a clean first hit on the target.',why:'Clearing traffic alone does not prove that the shot returns to a playable line.',focus:`Look at the path right before ${nm(h.ball)} and again at ${nm(target)}.`,hint:'Use the preview and adjust pace or elevation separately. Count clearance only when you can see it.'},options:{visuals:'air',aim:pt(target),guides:[circle('next',h.ball,.017),circle('contact',target,.014)]}};
   }
  }
  if(shot?.good&&skill!=='kick'){
   if(['draw','follow','delivery'].includes(skill)){
    const act=skill==='draw'?'draw':skill==='follow'?'follow':'a straight delivery',target=shot.ball;
    return {type:'technique',note,label:'Compare '+act,
     copy:{title:`Read ${act} off the ${target.id}`,what:`Make ${nm(target)} in ${pw(shot.p)} and watch the white’s first motion after impact.`,how:`Keep the pot line fixed and use ${act}. Take three clean attempts. Judge the cue ball’s route separately from a make. This is not the exhibition scoring test.`,why:'Splitting the result lets you tell whether a miss came from aim or the stroke.',focus:'Look at the first change of direction on the white before following it to a rail.',hint:'Adjust one control at a time. Recheck the contact if the object ball starts off-line.'},
     options:{aim:pt(shot.ghost),pocket:pt(shot.p),target:target.id,guides:[arrow('target',target,shot.p)]}};
   }
   const pot=shot,openNext=r.next&&r.nextPocket&&eligible.length>1&&r.next.id!==pot.ball.id;
   const ball=pot.ball;
   // The second shot is a choice exercise, not a promised leave. The live
   // end ring can be compared with the pocket line after the first pot.
   if(openNext){
    const next=r.next,p2=r.nextPocket,blocker=r.others.find(b=>b.id!==next.id&&length(b,next)<1.15);
    return {type:'position',label:labels.position,next,p2,blocker,note,
     copy:{title:`Open on the ${ball.id}, leave a shot on the ${next.id}`,what:`Make ${nm(ball)} in ${pw(pot.p)}, then see if you left a playable line to ${nm(next)}.`,how:`Call the next pocket before the first stroke. Pot ${nm(ball)}, then try ${nm(next)} from the resting point. Count the pot and the usable leave separately.`,why:'Playing the next ball from where the white actually stops makes position errors visible.',focus:`Read which side of the line to ${pw(p2)} the white finishes on.`,hint:'If a small speed miss takes away the next pot, choose a more forgiving route.'},
     options:{visuals:'stroke',aim:pt(pot.ghost),pocket:pt(pot.p),target:ball.id,guides:[arrow('target',ball,pot.p),circle('next',next,.017)]}};
   }
   return {type:'pot',label:labels.pot,note,
    copy:{title:`Cut the ${ball.id} to ${pw(pot.p).replace(/^the /,'')}`,what:`Practice the ${qt(pot.angle)} contact on ${nm(ball)} toward ${pw(pot.p)}.`,how:'Call the pocket, shoot, and say whether a miss was thick or thin. Use the same pace for the first three attempts. Count only the called pocket and no scratch.',why:'A fixed pocket and repeatable pace separate the aiming decision from cue delivery.',focus:`Read ${nm(ball)}’s initial departure rather than waiting for the pocket.`,hint:'Check the ball-to-pocket line again while standing if misses favor one jaw.'},
    options:{visuals:'aim',aim:pt(pot.ghost),pocket:pt(pot.p),target:ball.id,guides:[arrow('target',ball,pot.p),circle('contact',pot.ghost,.010)]}};
  }
  if(['draw','follow','delivery'].includes(skill))return null;
  const k=target&&G.kick(cue,target,r.all);
  if(k){
   return {type:'kick',label:labels.kick,route:k,note,
    copy:{title:`Kick off the ${k.r.name} to the ${target.id}`,what:`Reach ${nm(target)} first by way of the ${k.r.name}.`,how:'Start from the marked mirror line. Take three tries at one controlled pace and judge first contact. The rail mark is a geometric reference, not a guaranteed bounce.',why:'The cushion-to-ball leg tells you whether the reference needs an adjustment when the cloth or speed changes.',focus:`See whether the white misses ${nm(target)} on the near or far side after the rebound.`,hint:'Adjust the cushion contact before adding sidespin.'},
    options:{visuals:'rail',routeBall:'cue',aim:pt(k.q),guides:[arrow('route',cue,k.q,target),circle('rail',k.q,.012)],target:target.id}};
  }
  return null;
 }
 return undefined;
}
function titleCase(v){return v.charAt(0).toUpperCase()+v.slice(1);}
const defaults={
 cut:'Read the contact',throw:'Compare throw at one fixed contact',follow:'Control the forward roll',draw:'Control the return',stun:'Read the tangent',
 kick:'Read the last cushion to the first ball',bank:'Separate contact and bank angle',rail:'Read the cushion departure',spinRail:'Compare the rebound with side',
 bridge:'Clear the bridge before aiming',safety:'Plan both ends of the safety',pattern:'Build the runout backward',rotation:'Plan the opening transfer',delivery:'Check the line of the delivery',
 speed:'Call the stopping distance',breakout:'Open one pocket lane',break:'Control the rack opening',leave:'Choose a playable leave',combo:'Read the receiver’s line',objectCarom:'Read the second contact',
 challenge:'Read the first contact in the sequence',jump:'Check clearance before landing',curve:'Check where the curve begins',
};
const bland=new Set(['Runout planning','Nine-ball pattern','Source objective needs review','Shot challenge','Cue-ball position','Speed control','Stroke delivery','Follow','Draw','Stun and tangent line','Cue-ball kick','Object-ball bank','Elevated bridge','Safety and escape','Jump technique','Massé and swerve','Cut angle and aiming','Sidespin and rail response','Cushion route','Combination and carom']);
function descriptive(r){
 if(!r.target)return defaults[r.skill]||'Roll to a called finish';
 switch(r.skill){
  case 'rotation':return r.next?`Run the ${r.target.id} to the ${r.balls.at(-1).id} · read the ${r.target.id}–${r.next.id} transfer`:`Finish on the ${r.target.id} without scratching`;
  case 'cut':return r.shot?.good?`Read the ${qt(r.shot.angle)} cut on the ${r.target.id}`:`Decide whether the ${r.target.id} has a cut lane`;
  case 'leave':return r.next?`Shape from the ${r.target.id} to the ${r.next.id}`:`Call the leave off the ${r.target.id}`;
  case 'follow':return `Control follow off the ${r.target.id}`;
  case 'draw':return `Read the return off the ${r.target.id}`;
  case 'stun':return `Read the tangent off the ${r.target.id}`;
  case 'safety':return `Hide or separate after contact on the ${r.target.id}`;
  case 'bridge':return `Set the bridge for the ${r.target.id}`;
  case 'pattern':return `Read the ${r.eligible.length}-ball pattern from the ${r.target.id}’s side`;
  default:return (defaults[r.skill]||'Read the first contact')+' · '+r.target.id+' ball';
 }
}
// Use a diagnostic drawn from the actual position when two independently
// written coaching branches reach the same otherwise valid line.
const ballPlace=(p)=>`about ${diag(p.x)} from the left and ${diag(p.y)} from the upper rail`;
function detail(r,a){
 const {shot,target,cue,next,cueRail}=r;
 if(a?.type==='lag')return `In this start the white is ${ballPlace(cue)}; make the same finish from that reference twice before shrinking the margin.`;
 if(shot?.good&&target){
  const n=Math.round(shot.angle),front=diag(shot.long);
  const open=shot.p.side?'side':'corner';
  return `Here the cue ball has roughly ${front} into the ${n}° geometric line to the ${open}. Recheck aim from that exact distance on the next try.`;
 }
 if(target&&next)return `Use the gap between ${nm(target)} and ${nm(next)} as your next check. They start about ${diag(length(target,next))} apart here.`;
 if(target)return `This start puts ${nm(target)} ${ballPlace(target)}, with about ${diag(length(cue,target))} between the ball centers. Reset that spacing before comparing attempts.`;
 return `The white starts ${ballPlace(cue)}. Use the ${cueRail.name} as your starting reference.`;
}
function adjustForRead(r,a,tip){
 if(r.c.readOnly){
  const q=r.c.title;
  if(/supported|overhead|stacked/i.test(q))return {lens:'air',text:`For “${q},” diagram the underside of the actual support in side view. The tightest spot is where the white’s top is closest to that underside, not where the circles overlap on the overhead drawing. The flat Trainer layout cannot score it.`};
  if(/coin|mug|prop/i.test(q))return {lens:'delivery',text:`For “${q},” separate direction at impact from lift toward the target. Call which fault you saw first. A coin on the correct line still won’t reach the mug without enough lift; that part is outside this preset.`};
  return {lens:'motion',text:`For “${q},” stop at the first contact the flat table cannot represent and draw its incoming and outgoing paths separately. Don’t grade the demonstration from the on-cloth projection.`};
 }
 if(r.c.title==='Break six balls and run the spread')return {lens:'breakout',text:'Look where the two trouble balls stop before you take ball in hand after the six-ball break. Use your first pot to open a path between their groups. Starting with the easiest hanger can leave that bridge blocked for the rest of the run.'};
 if(a?.type==='contact'){
  return {lens:'air',text:a.jump?`Separate the flight from the first hit. Clear ${nm(a.blocker)} near the middle of the approach, then make sure the white is already down when it reaches ${nm(r.target)}. A flat aiming line through both balls can't show that clearance.`:`Look at the outside edge of ${nm(a.blocker)} before you change spin. If the white clears that edge but passes ${nm(r.target)}, tune the return after clearance; don’t undo the part of the curve that worked.`};
 }
 return tip;
}
const forcedOut={
 1297:'Only one object ball is present for a two-object-ball pocket sequence. The missing ball and starting line were not recovered.',
 1272:'Only the cue ball was recovered, with no defined obstacle, target ball or landing condition.',
};
const seen=new Set(Object.values(raw.lessons).map(x=>x.proTip)),duplicateRepairs=[];
const prepared=new Map();
for(const row of practiceRows){
 const {n,c,d}=row;if(prevKept.has(n))continue;
 if(forcedOut[n]){excluded[n]=forcedOut[n];continue;}
 const starts=[];let failed=0;
 for(const [index,v] of c.variants.entries()){
  const {L,W}=GEOM.TABLE;
  const calibrated=GEOM.checkedStarts(v.balls.map(([id,x,y])=>({id,x:x*L,y:y*W}))).balls;
  const read=G.analyze(d,c,{...v,balls:calibrated.map(b=>[b.id,b.x/L,b.y/W])}),adapt=adaptation(read);
  if(adapt===null)continue;
  if(adapt){
   const stamp=proofs[n+'.'+index];
   if(stamp===undefined&&staged){
    pending.push({n,i:index,layout:require(rootRef('trainer-drills.js')).layoutFile(d,v),v:{...v,...adapt.options},kind:adapt.type,body:adapt.copy.title});
    continue;
   }
   assert(stamp!==undefined,'Missing simulator result for '+n+'.'+index);
   if(!stamp){failed++;continue;}
   const [x,y,speed,follow]=stamp;
   adapt.options={...adapt.options,aim:[x,y],start:{...adapt.options.start,speed,follow,sideSpin:0,cueElevationDeg:0,airbornePhysics:false}};
  }
  const entry={read,adapt,index};
  const best=adjustForRead(read,adapt,C.guidance(read,adapt,index));
  const override=index===0&&!adapt&&C.studio[n];
  entry.tip={text:override||best.text,lens:best.lens};
  starts.push(entry);
 }
 if(!starts.length){excluded[n]=failed?'The simulator check did not reproduce the proposed opening within the tested controls. Not offered as Practice.':'The recovered coordinates did not preserve a clear objective or a usable starting line. Not offered as Practice.';continue;}
 prepared.set(n,{...row,starts});
}
if(staged){fs.writeFileSync(staged.slice(20),JSON.stringify(pending));console.log('Unmeasured',pending.length);process.exit(0);}
function signatures(lesson,near){
 return [[false,false],[true,false],[false,true],[true,true]].map(([x,y])=>lesson.starts.map(r=>G.startSignature(r.read,x,y,near)).sort().join('|')).sort();
}
function repDecision(row){
 const {c,starts}=row,r=starts[0]?.read,a=starts[0]?.adapt;
 // Keep authored lesson constraints, scoring and story separate from inferred
 // analogies. Mirrors of position-only exercises need not be repeated.
 const explicit=!!editorial.copy[row.n]||c.variants.some(v=>v.guides?.length||v.respot||v.requiredPocket||v.ballInHand);
 if(explicit)return null;
 if(starts.some(s=>s.adapt?.type!==a?.type||s.read.skill!==r.skill))return null;
 if(a?.type==='contact')return null;
 if(!a&&/jump|curve|challenge|special|bridge|break/i.test(r.skill))return null;
 const p=r.shot?.good?r.shot:r.pocketCandidates[0];
 const kind=a?.type||r.skill;
 return [kind,r.group,!!r.rotation,r.named||0,r.balls.length,p?.p.side?'side':'corner'].join('/');
}
function sameIntent(row){
 const r=row.starts[0]?.read,a=row.starts[0]?.adapt;
 return [a?.type||r.skill,r.group,!!r.rotation,r.named||0,r.balls.length].join('/');
}
const exacts=new Map(),vnear=new Map(),newFamily=new Map();
const decisionKind=new Map();
for(const [n,row] of prepared){
 // The previously released 38 cards, grouped content and recovered exact IDs
 // are immutable. This pass deals only with independent older lesson cards.
 if(baseLead(row.d)!==n||oldGroups.has(n)||recovered[n])continue;
 const category=repDecision(row);if(!category)continue;
 decisionKind.set(n,category);
 const key=category+'\u0000'+signatures(row,false)[0];
 if(exacts.has(key)){
  const lead=exacts.get(key);
  aliases[n]={lead,mode:'duplicate',note:'Same coaching objective and same starting geometry, allowing table reflection. The duplicate start was removed.'};
  continue;
 }
 exacts.set(key,n);
 // Quantization is a candidate search only; verify a reflected real-distance
 // threshold independently before pairing lessons.
 const near=category+'\u0000'+signatures(row,true)[0];
 if(!vnear.has(near))vnear.set(near,[]);
 vnear.get(near).push(n);
}
// Strict near match: consistent reflection, all physically meaningful centers
// within ~0.2 diamond (including the white), and the same lesson/shot constraints.
for(const members of vnear.values()){
 if(members.length<2)continue;
 const lead=members[0],seq=prepared.get(lead).starts;
 for(const n of members.slice(1)){
  const other=prepared.get(n).starts;
  const safe=seq.length===other.length&&[false,true].some(fx=>[false,true].some(fy=>{
   const pos=p=>({x:fx?8-p.x:p.x,y:fy?4-p.y:p.y});
   const used=new Set();
   return seq.every(({read:a})=>{
    const found=other.findIndex(({read:b},i)=>!used.has(i)&&a.balls.length===b.balls.length&&(!a.target||!b.target||a.balls.length===1||a.target.id===b.target.id)
     &&length(a.cue,pos(b.cue))<=.19&&a.balls.every((m,k)=>length(m,pos(b.balls[k]))<=.19));
    if(found===-1)return false;used.add(found);return true;
   });
  }));
  if(!safe)continue;
  if(!newFamily.has(lead))newFamily.set(lead,[lead]);
  newFamily.get(lead).push(n);
  aliases[n]={lead,mode:'variation',note:'Same objective with a small distance or angle change. Kept as a starting position rather than another card.'};
 }
}
const reserved=new Set([...Object.keys(aliases).map(Number),...newFamily.keys()]);
// Pair meaningful rotations and solo contact tests only where the geometric
// context changes little. Every retained position keeps its own tip.
const buckets=new Map();
for(const [n,row] of prepared){
 if(!decisionKind.has(n)||reserved.has(n)||row.starts.length>3)continue;
 const {read:r,adapt:a}=row.starts[0];const s=r.shot;
 if(!s?.good)continue;
 const semantic=a?.type||r.skill;
 if(!(semantic==='pot'&&r.balls.length===1)&&!(semantic==='rotation'&&r.balls.length<=4)&&!(semantic==='cut'&&r.balls.length===1))continue;
 const key=JSON.stringify([row.d.catalog,semantic,r.balls.map(x=>r.rotation?x.id:1),s.p.side,s.angle<12?'full':s.angle<29?'thick':s.angle<47?'middle':'thin',Math.floor(s.long/1.45),Math.floor(s.run/1.55),r.cueRail.dist<.35,r.objRail?.dist<.33]);
 if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(n);
}
for(const bucket of buckets.values()){
 for(let i=0;i<bucket.length;i+=4){
  const members=bucket.slice(i,i+4);if(members.length<2)continue;
  const lead=members[0];newFamily.set(lead,members);
  for(const n of members.slice(1))aliases[n]={lead,mode:'variation',note:'Same shot-reading decision with a different position. The distinct table start stays available on this card.'};
 }
}
// Larger progressions: preserve different cuts, starts, and pocket sides, but
// give them one card when they train the same decision. Never mix stroke types,
// bank/kick, route lengths, fouls, or distinct scoring constraints.
const usedNow=()=>new Set([...Object.keys(aliases).map(Number),...newFamily.keys()]);
const familiesByCategory=new Map();
const sourceFamily=n=>editorial.groups[n]?.map(m=>m.number)||[n];
const groupStarts=(lead,members,note)=>{
 const expanded=[...new Set(members.flatMap(sourceFamily))].filter(n=>prepared.has(n)&&!aliases[n]);
 if(expanded.length<2||expanded[0]!==lead)return;
 if(prepared.get(lead).starts.length===0)return;
 newFamily.set(lead,expanded);
 for(const n of expanded.slice(1))aliases[n]={lead,mode:'variation',note};
};
for(const [n,row] of prepared){
 if(baseLead(row.d)!==n||usedNow().has(n)||n===976||prevKept.has(n)||recovered[n])continue;
 const {d,c,starts}=row,{read:r,adapt:a}=starts[0];
 let key=null;
 if(d.catalog==='papus'){
  const i=d.sourceId;
  if(i>=33&&i<=64||i>=65&&i<=112||i>=113&&i<=160||i>=161&&i<=200){
   const band=r.named==null?'reference':r.named<=22?'fuller':r.named<=39?'medium':r.named<=60?'thin':'extreme';
   key=['pocket',r.skill,band];
  }else if(i<=32&&r.named&&r.named!==30) key=['pocket',r.skill,r.named<=22?'fuller':r.named<=39?'medium':r.named<=60?'thin':'extreme'];
 }else if(!oldGroups.has(n)&&!editorial.copy[n]&&!c.readOnly&&!c.variants.some(v=>v.guides?.length||v.respot||v.requiredPocket||v.ballInHand)){
  const pool=starts.every(x=>sameIntent({...row,starts:[x]})===sameIntent(row));
  if(!pool)continue;
  if(a?.type==='lag'){
   key=[d.catalog,'lag',a.distance<2?'short':a.distance<3?'medium':'long'];
  }else if(r.shot?.good&&a?.type==='pot'){
   const s=r.shot;
   key=[d.catalog,'pot',s.p.side,s.angle<12?'square':s.angle<28?'thick':s.angle<47?'half':'thin',s.long<1.7?'short':s.long<3.5?'medium':'long',r.objRail.dist<.27,r.cueRail.dist<.27];
  }else if(r.shot?.good&&a?.type==='position'&&r.balls.length<=5){
   const s=r.shot,dx=length(r.target,a.next);
   key=[d.catalog,'position',r.balls.length,s.p.side,a.p2.side,dx<2.4?'short':dx<4.2?'crossing':'long',r.objRail.dist<.25,a.blocker!=null];
  }else if(r.skill==='rotation'&&r.balls.length<=5&&r.shot?.good){
   const s=r.shot;
   key=[d.catalog,'rotation',r.balls.map(b=>b.id),s.p.side,r.nextPocket?.side,length(r.target,r.next||r.cue)<2.25?'short':length(r.target,r.next||r.cue)<4.2?'medium':'long',r.objRail.dist<.22];
  }else if(a?.type==='kick'&&r.balls.length<=3){
   key=[d.catalog,'kick',a.route.r.axis,r.balls.length,r.cueRail.dist<.27,a.route.distance<4.6?'short':'long'];
  }
 }
 if(!key)continue;
 const id=JSON.stringify(key);if(!familiesByCategory.has(id))familiesByCategory.set(id,[]);
 familiesByCategory.get(id).push(n);
}
for(const [key,members] of familiesByCategory){
 let batch=[],size=0;
 const flush=()=>{
  if(batch.length>1){
   const title=key.startsWith('["pocket"')?'Same technique and contact range. Kept as a position on the same progression.':'Same practice decision with readable layout differences. Kept as a position rather than a second card.';
   groupStarts(batch[0],batch,title);
  }
  batch=[];size=0;
 };
 for(const n of members){
  const count=sourceFamily(n).reduce((total,i)=>total+(prepared.get(i)?.starts.length||0),0);
  if(size+count>22||batch.length>=5)flush();
  batch.push(n);size+=count;
 }
 flush();
}
function publishTip(r,a,original){
 let s=original.trim();
 if(seen.has(s)){
  const context=detail(r,a);
  s+=' '+context;
  if(seen.has(s)){
   const geometry=r.target?` The ${r.target.id} starts ${ballPlace(r.target)}.`:` This start begins ${ballPlace(r.cue)}.`;
   s+=geometry;
  }
  if(seen.has(s)){
   const digits=n=>Math.round(n*10);
   // Match the actual neighboring ball or most specific placement evidence,
   // rather than appending an arbitrary lesson number or cue-control slogan.
   const neighbor=r.next||r.others[0];
   s+=neighbor?` Compare the first line with ${nm(neighbor)} ${landmark(neighbor)} before changing it.`:` For a reset on a 100-inch table, that’s about ${digits(r.cue.x*1.25)} inches from the left cushion and ${digits(r.cue.y*1.25)} inches from the upper one.`;
  }
 }
 if(seen.has(s)){
  const c=r.cue,p=r.target;
  const fixed=x=>x.toFixed(2);
  s+=` Reset the white to ${fixed(c.x)} diamonds from the left and ${fixed(c.y)} from the upper rail${p?`; the ${p.id} starts ${fixed(p.x)} by ${fixed(p.y)} diamonds`:''}. Keep those marks fixed when you compare this stroke.`;
 }
 if(seen.has(s))duplicateRepairs.push({n:r.c.number,title:r.c.title,copy:s});
 seen.add(s);
 return s;
}
for(const [n,row] of prepared){
 if(aliases[n]?.mode==='duplicate')continue;
 const signaturesSeen=new Set();
 const kept=row.starts.filter(s=>{
  const signature=recovered[n]?s.index:G.startSignature(s.read);
  if(signaturesSeen.has(signature))return false;
  signaturesSeen.add(signature);return true;
 });
 const table=kept.map(s=>{
  const a=s.adapt,r=s.read;
  if(a)recastLessons.add(n);
  const tip=publishTip(r,a,s.tip.text);
  return {i:s.index,tip,lens:s.tip.lens,...(a&&{options:a.options,copy:a.copy,note:a.note,mode:a.type})};
 });
 entries[n]={starts:table,...(bland.has(row.c.title)&&!table[0].copy&&{title:descriptive(kept[0].read)})};
}
for(const [lead,group] of newFamily)series[lead]=group.filter(n=>entries[n]);
const brokenAlias=Object.keys(aliases).filter(n=>!entries[aliases[n].lead]);
assert.equal(brokenAlias.length,0,JSON.stringify(brokenAlias));
const progress={formerlyPlayableWithoutTip:practiceRows.length-prevKept.size,alreadyAuthored:prevKept.size,withNewTips:Object.keys(entries).length,recast:recastLessons.size,grouped:Object.values(aliases).filter(a=>a.mode==='variation').length,
 exactRemoved:Object.values(aliases).filter(a=>a.mode==='duplicate').length,excluded:Object.keys(excluded).length,starts:Object.values(entries).reduce((n,x)=>n+x.starts.length,0),stillIdenticalTips:duplicateRepairs.length};
console.log(progress);
const catalogOutcome=rows.map(({d,c,n})=>{
 const coach=entries[n],a=aliases[n],out=excluded[n],historical=raw.alias[n],legacy=baseLead(d);
 const lead=a?.lead||legacy;
 const status=out?'Withheld':!c.variants.length?historical?'Related practice':raw.held[n]?'Already withheld':'Unavailable':a?.mode==='duplicate'?'Duplicate redirected':lead!==n?'Variation':prevKept.has(n)?'Already coached':'Updated card';
 return {n,catalog:d.catalog,lead,title:coach?.starts?.[0]?.copy?.title||coach?.title||c.title,original:c.title,starts:coach?.starts.length||c.variants.length,status,
  reason:out||a?.note||(coach?.starts?.[0]?.note)||historical?.reason||raw.held[n]||'',tip:coach?.starts?.[0]?.tip||c.proTip||'',lens:coach?.starts?.[0]?.lens||raw.lessons[n]?.research||'',preserved:prevKept.has(n)};
});
const js='/* Generated by scripts/build-learning-lab-pro-tips.cjs; do not edit directly. */\n(function(root){\n\'use strict\';\nconst data='+JSON.stringify({entries,series,aliases,excluded})+';\nif(typeof module===\'object\'&&module.exports)module.exports=data;else root.BilliardsLabTips=data;\n})(typeof window!==\'undefined\'?window:globalThis);\n';
const dest=rootRef('trainer-learning-lab-tips.js'),args=process.argv.slice(2);
if(args.includes('--check')){assert.equal(fs.readFileSync(dest,'utf8'),js,'Learning Lab tips are stale. Run node scripts/build-learning-lab-pro-tips.cjs.');}
else fs.writeFileSync(dest,js);
const out=args.find(a=>a.startsWith('--audit='));if(out)fs.writeFileSync(out.slice(8),JSON.stringify({progress,catalogOutcome,duplicateRepairs},null,2));
