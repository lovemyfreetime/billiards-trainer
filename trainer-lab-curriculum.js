(function(root){
'use strict';
const catalogs={
 pa1us:'Stroke & Spin',pa2us:'Rail & Escape',pusc:'Closing & Runouts',
 papus:'Pocket Lines',p120ts:'Flash & Flair',pats:'Level-Up Shots'
};
const pocketNames={TL:'upper-left corner',TM:'upper side pocket',TR:'upper-right corner',BL:'lower-left corner',BM:'lower side pocket',BR:'lower-right corner'};
const pocketPoints={TL:[0,0],TM:[.5,0],TR:[1,0],BL:[0,1],BM:[.5,1],BR:[1,1]};
const unit=x=>Number.isFinite(x)&&x>=0&&x<=1;
const point=p=>Array.isArray(p)&&p.length===2&&p.every(unit);
const railName=n=>n?.replace(/ rail$/,'');
function inZone([x,y],poly){
 let inside=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[i],[c,d]=poly[j];
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
 }
 return inside;
}
function resultOf(sim,L,W,start){
 const hit=sim.firstBallContact, cue=sim.finalBalls.find(b=>b.id===0&&b.active);
 return {hit:hit?.objId??null,others:hit?.objIds||[],contactTime:hit?.t??null,
  cue:cue?[cue.x/L,cue.y/W]:null,moved:start?.filter(b=>b.id>0&&b.active&&!b.marker).filter(b=>!sim.finalBalls.some(f=>f.id===b.id&&f.active&&Math.hypot(f.x-b.x,f.y-b.y)<.002)).map(b=>b.id)||[],pockets:sim.pocketEvents.map(e=>[e.id,e.pocket,e.t]),
  rails:sim.railEvents.map(e=>[e.id,railName(e.rail),e.t])};
}
function judge(rule,shot){
 if(!shot.cue||shot.pockets.some(([id])=>id===0))return 'Scratch. Undo the shot or reset the start.';
 if(shot.hit!==rule.hit||shot.others.some(id=>id!==rule.hit))return rule.hit===null?'Keep the cue ball clear of the object balls.':'The '+rule.hit+' was not the first ball contacted.';
 const t=shot.contactTime??Infinity;
 const before=shot.rails.filter(([id,,at])=>!id&&at<t), after=shot.rails.filter(([id,,at])=>!id&&at>t);
 const cueRails=rule.hit===null||rule.before?before:after;
 if(rule.hit!==null&&before.length!==(rule.before??0))return 'The cue ball took a different route before contact.';
 if(rule.after!=null&&(rule.hit===null?before.length!==rule.after:after.length<rule.after))return 'The cue ball missed the required cushion count.';
 if(rule.rail?.slice(0,rule.railMin??rule.rail.length).some((side,i)=>cueRails[i]?.[1]!==side))return 'Check the order of the cushion contacts.';
 if(rule.pots.length!==shot.pockets.length||rule.pots.some(([id,p])=>!shot.pockets.some(([i,q])=>id===i&&p===q)))return 'The pocketed balls did not match the target pockets.';
 if(rule.objRails!=null){
  const at=shot.pockets.find(a=>a[0]===rule.hit)?.[2];
  const rails=shot.rails.filter(([id,,when])=>id===rule.hit&&when<at);
  if(rails.length!==rule.objRails||rule.objRail&&rails[0]?.[1]!==rule.objRail)return 'The object ball missed the called bank route.';
 }
 if(rule.keep?.some(id=>shot.moved?.includes(id)))return 'The bridge blocker moved. Reset and try clearing it.';
 if(rule.zone&&!inZone(shot.cue,rule.zone))return 'The cue ball finished outside the shaded zone.';
 return '';
}
function progress(start,history=[]){
 let step=0;
 for(const shot of history){
  if(step===start.steps.length)break;
  const error=judge(start.steps[step].rule,shot);
  if(error)return {step,error,done:false};
  step++;
 }
 return {step,error:'',done:step===start.steps.length};
}
function presented(d){
 return {title:d.title,what:d.goal,how:d.practice,why:d.focus,hint:d.tip,focus:d.focus,number:d.number,variants:d.starts};
}
function coaching(d,v){
 const stage=v.steps[0];
 return {...presented(d),curriculum:v,stage,
  rewritten:{title:d.title,hook:d.focus,mission:d.goal,cue:stage.instruction,micro:v.steps.length>1?'Finish all '+v.steps.length+' shots without resetting the table.':stage.score,real:d.tip,shot:stage.instruction,coach:d.tip},
  guides:stage.guides,ballInHand:v.ballInHand===true,target:stage.rule.hit,aim:stage.stroke.aim,start:stage.stroke,recommendation:{...stage.stroke,caption:'Example stroke verified on the Trainer. Adjust for a different leave.'}};
}
function guideShape(g){
 return ['arrow','circle','zone','checkpoint','focus'].includes(g.shape)&&Array.isArray(g.points)&&g.points.every(point)&&
  (g.shape==='zone'?g.points.length>=3:g.shape==='arrow'?g.points.length>=2:g.points.length===1&&Number.isFinite(g.radius)&&g.radius>0);
}
function validate(data){
 if(data?.version!==1||!Array.isArray(data.lessons)||!data.lessons.length)throw Error('Learning Lab curriculum is unavailable.');
 const ids=new Set(),numbers=new Set();
 for(const d of data.lessons){
  if(!Object.hasOwn(catalogs,d.catalog)||typeof d.id!=='string'||!d.title||!d.goal||!d.practice||!d.focus||!d.tip||ids.has(d.id)||
   !Number.isInteger(d.number)||numbers.has(d.number)||!Array.isArray(d.starts)||!d.starts.length)throw Error('Invalid Learning Lab lesson.');
  ids.add(d.id);numbers.add(d.number);
  for(const v of d.starts){
   if(!v.label||!Array.isArray(v.sources)||!v.sources.length||!Array.isArray(v.steps)||!v.steps.length)
    throw Error('A lesson is missing its verified start.');
   for(const r of v.sources)if(!/^(pa1us|pa2us|pusc|papus|p120ts|pats)-[1-9]\d*$/.test(r.id)||!Number.isInteger(r.page)||r.page<0)throw Error('Invalid lesson reference.');
   for(const s of v.steps){
    if(!s.instruction||!s.score||!s.rule||!Array.isArray(s.rule.pots)||
     !s.rule.pots.every(([id,k])=>Number.isInteger(id)&&id>0&&Object.hasOwn(pocketNames,k))||
     s.rule.zone&&(!Array.isArray(s.rule.zone)||s.rule.zone.length<3||!s.rule.zone.every(point))||
     !Array.isArray(s.guides)||!s.guides.some(g=>g.shape==='arrow')||!s.guides.every(guideShape)||
     s.rule.zone&&!s.guides.some(g=>g.shape==='zone'&&JSON.stringify(g.points)===JSON.stringify(s.rule.zone))||
     !point(s.stroke?.aim)||s.stroke.speed<=0||![s.stroke.speed,s.stroke.follow,s.stroke.sideSpin,s.stroke.cueElevationDeg].every(Number.isFinite))
      throw Error('Invalid shot or guide for '+d.title+'.');
   }
  }
 }
 return data.lessons;
}
function matches(d,query){
 const m=/^(?:lesson\s*|#\s*)?(\d+)$/.exec(query);
 return m?d.number===+m[1]||d.starts.some(v=>v.sources.some(s=>s.legacy===+m[1])):
  [d.title,d.goal,d.focus,catalogs[d.catalog],...d.starts.map(s=>s.label)].join(' ').toLowerCase().includes(query);
}
const api={catalogs,pocketNames,pocketPoints,presented,coaching,validate,matches,resultOf,judge,progress,inZone};
if(typeof module==='object'&&module.exports)module.exports=api;else root.BilliardsLabCurriculum=api;
})(typeof window!=='undefined'?window:globalThis);
