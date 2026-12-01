'use strict';
// Geometry on a standard 8 × 4 diamond plan. These are straight-path checks,
// not a dynamics solver, a pot guarantee, or a certified landing prediction.
const R=.09, DEG=180/Math.PI;
const ports=[
 ['upper left corner',0,0],['upper side pocket',4,0],['upper right corner',8,0],
 ['lower left corner',0,4],['lower side pocket',4,4],['lower right corner',8,4]
].map(([name,x,y],i)=>({name,x,y,i,side:x===4}));
const point=(x,y)=>({x,y});
const norm=(x,y)=>{const d=Math.hypot(x,y);return d>1e-7?{x:x/d,y:y/d}:null;};
const delta=(a,b)=>norm(b.x-a.x,b.y-a.y);
const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const cross=(a,b)=>a.x*b.y-a.y*b.x;
const reflect=(p,axis)=>axis==='left'?point(2*R-p.x,p.y):axis==='right'?point(2*(8-R)-p.x,p.y):axis==='upper'?point(p.x,2*R-p.y):point(p.x,2*(4-R)-p.y);
const rails=[
 {key:'upper',name:'upper long cushion',axis:'y',value:R,max:8},
 {key:'lower',name:'lower long cushion',axis:'y',value:4-R,max:8},
 {key:'left',name:'left short cushion',axis:'x',value:R,max:4},
 {key:'right',name:'right short cushion',axis:'x',value:8-R,max:4},
];
function railDistance(b){
 return rails.map(r=>({...r,dist:Math.abs(b[r.axis]-r.value)})).sort((a,b)=>a.dist-b.dist)[0];
}
function segment(a,b,p){
 const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy,t=d?((p.x-a.x)*dx+(p.y-a.y)*dy)/d:0;
 return {t,dist:length(p,{x:a.x+Math.max(0,Math.min(t,1))*dx,y:a.y+Math.max(0,Math.min(t,1))*dy})};
}
function clearance(a,b,balls,skip=[]){
 return balls.filter(p=>!skip.includes(p.id)).map(p=>({ball:p,...segment(a,b,p)})).sort((a,b)=>a.dist-b.dist)[0]||{dist:Infinity};
}
const inside=p=>p.x>=R-.001&&p.x<=8-R+.001&&p.y>=R-.001&&p.y<=4-R+.001;
function atRail(a,b,r){
 const t=(r.value-a[r.axis])/(b[r.axis]-a[r.axis]),q=point(a.x+t*(b.x-a.x),a.y+t*(b.y-a.y));
 const across=r.axis==='x'?q.y:q.x;
 if(!Number.isFinite(t)||t<=0||t>=1||across<.36||across>r.max-.36||r.max===8&&Math.abs(across-4)<.34)return null;
 return q;
}
function direct(cue,ball,p,balls,extra=[]){
 const d=delta(ball,p);if(!d)return null;
 const ghost=point(ball.x-2*R*d.x,ball.y-2*R*d.y);
 const u=delta(cue,ghost);if(!u||!inside(ghost))return null;
 const angle=Math.acos(Math.max(-1,Math.min(1,u.x*d.x+u.y*d.y)))*DEG;
 const pre=clearance(cue,ghost,balls,[cue.id,ball.id,...extra]),post=clearance(ball,p,balls,[cue.id,ball.id,...extra]);
 const long=length(cue,ghost),run=length(ball,p),room=Math.min(pre.dist,post.dist);
 const sign=Math.sign(cross(d,u)||1),danger=rayRisk(ghost,point(-sign*d.y,sign*d.x));
 return {ball,p,ghost,angle,long,run,pre,post,room,u,d,danger,good:angle<=69&&room>=2.07*R,
  difficulty:angle*.026+run*.37+long*.22+(p.side?.19:0)+Math.max(0,.34-room)*4.5+(room<.185?96:0)+(angle>69?30:0)};
}
function rayRisk(a,v){
 const options=rails.map(r=>({r,t:(r.value-a[r.axis])/v[r.axis]})).filter(x=>x.t>.12&&x.t<50).sort((x,y)=>x.t-y.t);
 for(const {r,t} of options){
  const q=point(a.x+t*v.x,a.y+t*v.y);
  if(!inside(q))continue;
  const p=ports.slice().sort((a,b)=>length(a,q)-length(b,q))[0];
  return {q,r,p,near:length(p,q)<.45};
 }
 return null;
}
function kick(cue,b,balls){
 const out=[];
 for(const r of rails){
  const q=atRail(cue,reflect(b,r.key),r);if(!q)continue;
  const a=clearance(cue,q,balls,[0,b.id]),z=clearance(q,b,balls,[0,b.id]);
  const near=clearance(cue,q,[b],[]);
  if(Math.min(a.dist,z.dist,near.dist)<2.1*R)continue;
  out.push({ball:b,r,q,distance:length(cue,q)+length(q,b),margin:Math.min(a.dist,z.dist)});
 }
 return out.sort((a,b)=>a.distance-b.distance||b.margin-a.margin)[0]||null;
}
function bank(cue,ball,balls){
 const out=[];
 for(const p of ports)for(const r of rails){
  if((p[r.axis]===0||p[r.axis]===({x:8,y:4}[r.axis]))&&Math.abs(p[r.axis]-r.value)<.2)continue;
  const q=atRail(ball,reflect(p,r.key),r);if(!q)continue;
  const line=direct(cue,ball,q,balls),after=clearance(q,p,balls,[0,ball.id]);
  if(!line?.good||after.dist<2.1*R||clearance(ball,q,balls,[0,ball.id]).dist<2.1*R)continue;
  out.push({ball,p,r,q,line,score:line.difficulty+length(q,p)*.4});
 }
 return out.sort((a,b)=>a.score-b.score)[0]||null;
}
const pocketFrom=(v,p)=>ports.find(q=>Math.abs(q.x-p[0]*8)<.16&&Math.abs(q.y-p[1]*4)<.16);
function calledBall(text){
 const p=text.match(/(?:pot|pocket|make|carom|bank|cut|mark|send|contact|strike|play|jump to)s+thes+(d{1,2})(?:-ball| ball)?\b/i);
 return p?+p[1]:null;
}
function analyze(d,c,v){
 const all=v.balls.map(([id,x,y])=>({id,x:x*8,y:y*4})), cue=all.find(b=>!b.id),balls=all.filter(b=>b.id!==0).sort((a,b)=>a.id-b.id);
 const text=[c.title,c.what,c.how].join(' '),leadPart=c.title+' '+c.what;
 const rotation=/nine-ball pattern/i.test(d.skill)||/in rotation|lowest.number|in numerical order/i.test(c.how);
 const solids=/\b(?:clear|play|run) (?:the )?solids\b/i.test(c.how),stripes=/\b(?:clear|play|run) (?:the )?stripes\b/i.test(c.how);
 const group=solids!==stripes?(stripes?'stripes':'solids'):null;
 const enabled=group?balls.filter(b=>group==='solids'?b.id<8:b.id>8):balls;
 const sorted=balls.slice().sort((a,b)=>length(cue,a)-length(cue,b)||a.id-b.id);
 let target=balls.find(b=>b.id===v.target), mandatory=!!target||rotation;
 if(!target&&rotation)target=balls[0];
 if(!target&&!/^Source objective/.test(d.skill))target=balls.find(b=>b.id===(calledBall(leadPart)??calledBall(c.how)));
 if(!target&&d.catalog==='papus')target=balls[0];
 if(!target&&balls.length===1)target=balls[0];
 const marks=v.guides||[], hitLine=marks.find(g=>g.shape==='arrow'&&g.role==='target');
 const holdPocket=v.pocket&&pocketFrom(v,v.pocket)||v.requiredPocket&&pocketFrom(v,v.requiredPocket)||hitLine?.points?.length===2&&pocketFrom(v,hitLine.points[1])||null;
 let shots=(target?[target]:enabled).flatMap(b=>(holdPocket?[holdPocket]:ports).map(p=>direct(cue,b,p,balls)).filter(Boolean)).sort((a,b)=>a.difficulty-b.difficulty);
 let shot=shots.find(x=>x.good)||shots[0];
 const alt=shots.find(x=>x.good&&x!==shot&&x.ball.id===shot.ball.id);
 if(!target)target=shot?.ball||sorted[0];
 const others=balls.filter(b=>b.id!==target?.id&&(!group||b.id===8||enabled.includes(b)));
 const next=rotation?others[0]:others.find(b=>b.id===8&&/\b8\b/.test(c.how)&&others.length<4)||others.filter(b=>b.id!==8).sort((a,b)=>length(target||cue,a)-length(target||cue,b))[0]||others[0];
 const nextPocket=next&&(v.requiredPocket&&pocketFrom(v,v.requiredPocket)||ports.slice().sort((a,b)=>length(next,a)-length(next,b)).find(p=>clearance(next,p,balls,[0,target?.id,next.id]).dist>=.2))||null;
 const pairs=[];
 for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){
  const a=balls[i],b=balls[j],distance=length(a,b);
  if(distance<.66)pairs.push({a,b,distance});
 }
 pairs.sort((a,b)=>a.distance-b.distance);
 const closePair=pairs.find(p=>p.a!==target&&p.b!==target)||pairs[0];
 const pocketGuess=shot?.p||null;
 const routeBlock=shot&&(shot.pre.dist<.22?shot.pre:shot.post.dist<.22?shot.post:null);
 const named=+(leadPart.match(/(\d+)°/)?.[1]||0)||null;
 const phase=d.catalog==='papus'?d.sourceId:null;
 let skill;
 if(phase){
  skill=phase<=32?'cut':phase<=64?'throw':phase<=80?'followBreak':phase<=96?'stunBreak':phase<=112?'drawBreak':phase<=128?'followLeave':phase<=144?'stunLeave':phase<=160?'drawLeave':phase<=168?'rotation':phase<=184?'comboCarom':'objectCarom';
 }else if(!balls.length)skill=/Jump|Massé|Shot challenge|kick/i.test(d.skill)?'emptyChallenge':'pace';
 else if(d.catalog==='pats'&&/jump|go over|clears? the row|airborne/i.test(leadPart))skill='jump';
 else if(d.catalog==='pats'&&/massé|swerve|curve/i.test(leadPart))skill='curve';
 else if(d.catalog==='pats'&&/combination|carom|split|kiss|railroad|frozen pair|butterfly|two pockets|four pockets|five pairs/i.test(leadPart))skill='special';
 else if(/elevated bridge/i.test(d.skill))skill='bridge';
 else if(/jump technique/i.test(d.skill))skill='jump';
 else if(/massé and swerve/i.test(d.skill))skill='curve';
 else if(/safety/i.test(d.skill))skill='safety';
 else if(/kick/i.test(d.skill))skill='kick';
 else if(/object.ball bank/i.test(d.skill))skill='bank';
 else if(/cut.induced throw/i.test(d.skill))skill='throw';
 else if(/cut angle/i.test(d.skill))skill='cut';
 else if(/cushion route|sidespin/i.test(d.skill))skill=/sidespin/.test(d.skill.toLowerCase())?'spinRail':'rail';
 else if(rotation)skill='rotation';
 else if(/follow |follow shot/i.test(c.title)||d.skill==='Follow')skill='follow';
 else if(/draw |draw shot/i.test(c.title)||d.skill==='Draw')skill='draw';
 else if(/stun/i.test(c.title)||/stun and tangent/i.test(d.skill))skill='stun';
 else if(/runout/i.test(d.skill))skill='pattern';
 else if(/break and spread/i.test(d.skill)||/\bbreak a|\bbreak from|\bbreak the rack|open a .*rack/i.test(c.title))skill='break';
 else if(/breakout and traffic/i.test(d.skill))skill='breakout';
 else if(/combination and carom/i.test(d.skill))skill=/carom/i.test(c.title)?'objectCarom':'combo';
 else if(/speed control|distance control/i.test(d.skill))skill='speed';
 else if(/stroke delivery/i.test(d.skill))skill='delivery';
 else if(/cue.ball position/i.test(d.skill))skill='leave';
 else if(/shot challenge/i.test(d.skill))skill='challenge';
 else skill='unresolved';
 return {d,c,v,all,cue,balls,eligible:enabled,rotation,group,sorted,target,shot,alt,others,next,nextPocket,closePair,pocketGuess,routeBlock,named,skill,mandatory,holdPocket,
  pocketCandidates:shots.filter(s=>s.good),cueRail:railDistance(cue),objRail:target&&railDistance(target)};
}
function landmark(p){
 const x=Math.round(p.x*2)/2;
 return p.y<1.25?(x<3.8?'on the upper-left half':x>4.2?'on the upper-right half':'below the upper side pocket'):
 p.y>2.75?(x<3.8?'on the lower-left half':x>4.2?'on the lower-right half':'above the lower side pocket'):
 x<2?'near the left end':x>6?'near the right end':x<3.6?'left of center':x>4.4?'right of center':'near center table';
}
const pocketWords=p=>p?(p.side?'the '+p.name:'the '+p.name+' pocket'):'the intended pocket';
const nm=b=>b?'the '+b.id:'the object ball';
function startSignature(read,fx=false,fy=false,near=false){
 const {cue,balls,skill,rotation,group,v,holdPocket,target}=read;
 const snap=x=>Math.round(x*(near?6:10000));
 const pos=p=>[snap(fx?8-p.x:p.x),snap(fy?4-p.y:p.y)];
 const objects=balls.map(b=>[rotation||group||balls.length>1?b.id:1,...pos(b)]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
 const opts=v.start;
 const guides=(v.guides||[]).filter(g=>g.shape!=='label').map(g=>[g.role,g.shape,g.points.map(([x,y])=>pos({x:x*8,y:y*4})),g.radius]);
 return JSON.stringify([skill,pos(cue),objects,holdPocket&&pos(holdPocket),v.ballInHand||false,v.respot||false,
  v.bank&&pos({x:v.bank[0]*8,y:v.bank[1]*4}),target&&balls.length>1?target.id:null,opts&&[opts.speed,opts.follow,opts.sideSpin*(fx!==fy?-1:1),opts.cueElevationDeg,opts.airbornePhysics],v.objectTarget||0,guides]);
}
module.exports={R,ports,rails,length,delta,segment,clearance,rayRisk,inside,direct,kick,bank,analyze,landmark,pocketWords,nm,startSignature};
