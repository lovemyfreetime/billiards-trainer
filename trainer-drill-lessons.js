(function(root){
'use strict';
const rewrite=typeof module==='object'&&module.exports?require('./trainer-drill-rewrite.js'):root.BilliardsDrillRewrite;
const strokes=typeof module==='object'&&module.exports?require('./trainer-drill-strokes.js'):root.BilliardsDrillStrokes;
const editorial=typeof module==='object'&&module.exports?require('./trainer-drill-editorial.js'):root.BilliardsDrillEditorial;
const recovery=typeof module==='object'&&module.exports?require('./trainer-drill-recovery.js'):root.BilliardsDrillRecovery;
const visuals=typeof module==='object'&&module.exports?require('./trainer-drill-visuals.js'):root.BilliardsDrillVisuals;
const adapted=typeof module==='object'&&module.exports?require('./trainer-drill-adaptations.js'):root.BilliardsDrillAdaptations;
const labTips=typeof module==='object'&&module.exports?loadLabTips():root.BilliardsLabTips;
function loadLabTips(){
 try{return require('./trainer-learning-lab-tips.js');}
 catch(e){if(e.code==='MODULE_NOT_FOUND')return {entries:{},series:{},aliases:{},excluded:{}};throw e;}
}
const updates=n=>adapted.lessons[n]||recovery[n];
const offsets={pa1us:0,pa2us:247,pusc:497,papus:975,p120ts:1175,pats:1296};
const number=d=>offsets[d.catalog]+d.sourceId;
const families=editorial.groups, alias={};
for(const [lead,members] of Object.entries(families))for(const m of members)alias[m.number]=+lead;
const baseLead=d=>adapted.alias[number(d)]?.lead||alias[number(d)]||number(d);
const lead=d=>{
 const n=number(d),before=baseLead(d);
 return labTips.aliases[n]?.lead||labTips.aliases[before]?.lead||before;
};
const isLead=d=>lead(d)===number(d);
const points=(...p)=>p;
const path=(role,...p)=>({shape:'arrow',role,points:points(...p)});
const zone=(...p)=>({shape:'zone',role:'leave',points:points(...p)});
const ring=(x,y,r,role='leave')=>({shape:'circle',role,points:[[x,y]],radius:r});
const label=(text,x,y)=>({shape:'label',text,role:'contact',points:[[x,y]]});
const make=(label,balls,guides)=>({label,balls,guides});
const special={
 'pa1us-200':{
  title:'Bank the 1 to the side',what:'Bank the 1 off the far long cushion into the near side pocket.',
  how:'Call the bank point and the near side pocket. Count a make only if the cue ball stays on the cloth.',
  why:'A bank has two jobs: send the object ball to the right cushion point and keep the cue ball out of trouble.',
  focus:'Watch where the 1 hits the cushion. Correct that checkpoint before changing your speed.',
  hint:'The gold line shows the diagram route. The live cushion marker shows where the Trainer predicts contact with your current stroke.',
  variants:[{...make('Bank the 1',[[0,.625,.75],[1,.625,.5]],[
   path('target',[.625,.5],[.579,.023],[.5,.977]),ring(.579,.031,.011,'rail'),
   label('Diagram bank point',.579,.044),label('Target · side pocket',.5,.955)
  ]),target:1,bank:[.579,.023],aim:[1.5957894115768785/2.54,.6915456289708507/1.27],start:{speed:2.7,follow:0,sideSpin:0,cueElevationDeg:0},seed:'Try 2.70 m/s · center tip'}]
 },
 'pa2us-2':{
  title:'Bridge over a ball from both sides',what:'Reach over the striped blocker and pocket the ball across from you.',
  how:'Build a steady elevated bridge above the blocker. Shoot five times from each side without touching the blocker with the cue.',
  why:'A good elevated bridge keeps you on line when another ball takes away your normal bridge position.',
  focus:'Set your bridge before you aim. Finish the stroke quietly and watch whether the ball held its line.',
  hint:'Raise the cue only as much as needed to clear the blocker.',
  variants:[false,true].map(lower=>{
   const y=lower?.75:.25,ty=lower?.25:.75,id=lower?1:3,blocker=lower?13:14,by=lower?.97:.03;
   return {...make(lower?'Bridge over the 13':'Bridge over the 14',[[0,.5,y],[1,.16625,.25],[3,.16625,.75],[13,.65,.97],[14,.65,.03]],[
    path('route',[.5,y],[.184,lower?.279:.721]),path('target',[.16625,ty],[.01,lower?.02:.98]),
    ring(.65,by,.015,'rail'),label('Bridge over the '+blocker,.65,lower?.93:.07)
   ]),target:id,pocket:[0,lower?0:1]};
  })
 },
 'pusc-449':{
  title:'Nine-ball along the cushions',what:'Start with the 2 and clear the table in rotation. Several balls are deliberately tight to the cushions.',
  how:'Choose a pocket for the 2 and call where the cue ball needs to finish for the 3. Continue in order until you miss or foul.',
  why:'Balls near the cushions narrow your options. A planned leave gives you more choices on the next shot.',
  focus:'Before each stroke, find a clear approach to the next ball. A make with a bad leave is useful feedback.',
  hint:'Look at the 8-to-9 leave first, then work backward to see which early shot can put you on the right side.'
 },
 'pa2us-42':{
  title:'One rail, two directions',what:'Pot the corner ball and bring the cue ball across into the shaded leave zone.',
  how:'Start on the left or right. Call the first cushion. Use five tries per side and count only a pot with a leave in the zone.',
  why:'A made ball is only half the shot. The leave is what keeps your next ball open.',
  focus:'Pick the cushion point while standing. After the shot, note the first place the cue ball left your plan.',
  hint:'Mirror the setup on the other side. Compare the rebound before you change both speed and spin.',
  difficulty:6.4, variants:[false,true].map(right=>{
   const p=(x,y)=>[right?1-x:x,y];
   const balls=[[0,...p(.25,.75)],[right?3:1,...p(.125,.5)],[right?12:11,...p(.03875,.675)],[right?13:14,...p(.25,.625)],[8,...p(.2,.9475)]];
   return make(right?'Right-side route':'Left-side route',balls,[
    path('target',p(.125,.5),p(.008,.023)),path('route',p(.25,.75),p(.135,.542),p(.012,.565),p(.35,.854)),
    zone(p(.275,.88),p(.432,.663),p(.475,.824),p(.474,.989),p(.320,.965))
   ]);
  })
 },
 'pa2us-46':{
  title:'Across the table with sidespin',what:'Pocket the 1. Send the cue ball off the top cushion and down to the shaded window by the 8.',
  how:'Call the cushion point and the leave before you get down. Count five tries. A scoring try pockets the 1 and finishes in the zone without touching traffic.',
  why:'You can use a long rebound to get onto the correct side of your next ball instead of settling for a tougher cut.',
  focus:'Track the first cushion before judging the finish. If the rebound is wrong, change one thing at a time.',
  hint:'If the rail contact is close but the leave is short, try a small pace change before moving the tip.',
  difficulty:7.2,variants:[make('Across-table route',[[0,.25,.875],[1,.1875,.375],[8,.975,.3],[11,.3125,.375],[12,.56375,.425],[13,.5625,.5]],[
   path('target',[.1875,.375],[.012,.017]),path('route',[.25,.875],[.205,.406],[.363,.023],[.875,.75]),
   ring(.363,.023,.012,'rail'),zone([.833,.76],[.938,.449],[.986,.466],[1,.848],[.927,.845])
  ])]
 },
 'pats-5':{
  title:'Four pockets, one stroke',what:'Send the 1 and 4 to the side pockets and the 3 and 9 into the two far corners.',
  how:'Reset all five balls after each attempt. Watch the 1 and 4 split first, then track the cue ball to the 3 and 9.',
  why:'This shot makes small setup and aiming errors visible. That same attention helps when you play a combination in a match.',
  focus:'Follow the first collision that goes wrong. Fix that one before chasing the final result.',
  hint:'Check the close ball spacing and the first direction of travel before adding speed.',
  difficulty:8.1,variants:[make('Four-pocket setup',[[0,.4,.5],[1,.4075,.456],[3,.735,.468],[4,.4075,.544],[9,.75,.5]],[
   path('target',[.4075,.456],[.5,.01]),path('target',[.4075,.544],[.5,.99]),
   path('route',[.4,.5],[.715,.468]),path('target',[.735,.468],[.985,.04]),path('target',[.75,.5],[.985,.96])
  ])]
 },
 'pats-56':{
  // Reconciled against the original plan. The 4 and 7 are solids and the
  // 9 starts just above the 10. The coordinate system is normalized cloth.
  variants:[{...make('Five pairs',[[0,.25,.5],[1,.7325,.4675],[2,.75,.5],[3,.48125,.75],[4,.4875,.795],
   [5,.2375,.725],[6,.225,.685],[7,.51875,.25],[8,.5125,.205],[9,.2375,.275],[10,.2275,.315]],[]),visuals:'pairs',pairs:[[1,2],[3,4],[5,6],[7,8],[9,10]]}]
 },
 'papus-1':{
  what:'Same cut. Five distances. See if you can keep the same contact as the cue ball moves back.',
  how:'Pot the 1 in the side pocket. Make five attempts from each start. Move back when you can find the same contact without a last-second aim change.',
  why:'A longer shot can look thinner than it is. This builds trust in the contact you see before you get down.',
  focus:'Pick the contact while standing. Stay down long enough to see whether the 1 missed thick or thin.',
  hint:'Start close. Look for roughly half-ball overlap, then carry that picture to the next distance.',
  difficulty:3.4
 }
};
const angles={
 'Speed control':'Watch the stopping point. Change pace before moving your tip.',
 'Lag and distance control':'Call the finishing distance before the stroke and compare it with the actual leave.',
 'Cue-ball position':'Pick a landing window. Judge the leave separately from the pot.',
 'Cue-ball kick':'Call the rail contact while standing. Check the bounce before judging the finish.',
 'Cut angle and aiming':'Decide on the contact while standing. When you miss, name thick or thin before resetting.',
 'Cushion route':'Pick the first rail checkpoint and watch it before looking at the final leave.',
 'Follow':'Keep the line the same. Watch how far the cue ball rolls forward after contact.',
 'Draw':'Stay down through contact. Track the amount of draw before adding power.',
 'Stun and tangent line':'Check the cue ball’s first direction after impact. Adjust speed or tip height one at a time.',
 'Stroke delivery':'Finish your stroke and hold your stance long enough to see the first result.',
 'Runout planning':'Pick the last ball first. Work back one shot at a time to find the right side.',
 'Breakout and traffic':'Choose which ball you want to move and where you want the cue ball to stop.',
 'Combination and carom':'Check the first contact and the direction of the second ball separately.',
 'Object-ball bank':'Separate the hit on the object ball from its first cushion contact.',
 'Elevated bridge':'Set the bridge before aiming. Keep your grip soft through the finish.',
 'Sidespin and rail response':'Pick the cushion point before you get down. Watch the rebound before changing spin.',
 'Safety and escape':'Decide where both balls should finish. Judge the leave as well as the hit.',
 'Jump technique':'First check clearance, then judge the landing. Keep each change small.',
 'Cut-induced throw':'Hold aim and pace steady while you compare tip placements. Watch the object ball, not the cue ball.',
 'Massé and swerve':'Pick a point where the cue ball must start bending. Compare that point on each attempt.',
 'Nine-ball pattern':'Before shooting, name the side of the next ball you want. A make with the wrong leave tells you what to change.',
 'Break and spread':'Judge cue-ball control separately from how many balls move.',
 'Shot challenge':'Find the first checkpoint you can repeat, then work on the next one.'
};
const clean=s=>String(s||'').replace(/(?:^|(?<=\. ))Review the source before assigning[^.]*\.?/gi,'').trim();
const suitable=s=>s&&!/\b(?:source|reference|unverified|draft|needs review|indexed|diagram|reconstructed)\b/i.test(s);
function baseContent(d){
 const restored=updates(number(d));
 if(restored)return {number:number(d),...restored.copy,variants:restored.variants,proTip:restored.proTip,adaptation:restored.adjustment,verified:restored.verified};
 const tuned=editorial.copy[number(d)];
 const preferred=special[d.id]||{};
 if(tuned)return {number:number(d),...tuned,difficulty:preferred.difficulty,variants:preferred.variants||d.variants};
 const s=preferred,unknown=!angles[d.skill];
 const title=s.title||(d.status==='reference'?'Read the table before you shoot':unknown?'Pick the first checkpoint':d.title.replace(/\s*·\s*\d+\s*$/,''));
 const hasSetup=!!(s.variants||d.variants).length;
 const focus=s.focus||angles[d.skill]||'Call one result you can see. Stay down through the stroke and check that result before changing anything.';
 const originalHow=clean(d.directions),hint=clean(d.hint),value=clean(d.value);
 const fallbackHow=hasSetup?'Pick a target and call your first contact. Take three tries from the same start. Change only one thing between attempts.':'Try this with any shot you know. Call the contact and your intended leave. Repeat it three times with the same setup.';
 return {number:number(d),title,
  what:s.what||(unknown?'Read the ball paths and choose one result you can repeat.':'Put '+d.skill.toLowerCase()+' to work. '+focus),
  how:s.how||(suitable(originalHow)?originalHow:fallbackHow),
  why:s.why||(suitable(value)?value:'Repeating one intention makes it easier to separate a good decision from a lucky result.'),
  focus,hint:s.hint||(suitable(hint)?hint:'Pick the first place the shot differed from your plan. Start there.'),
  difficulty:s.difficulty,variants:s.variants||d.variants};
}
const cache=new WeakMap();
function content(d){
 const remembered=cache.get(d);
 if(remembered)return remembered;
 const fresh=baseContent(d),n=fresh.number;
 const data=labTips.entries[n];
 let result=fresh;
 if(labTips.excluded[n]||labTips.aliases[n]?.mode==='duplicate')result={...fresh,variants:[]};
 else if(data){
  const variants=data.starts.map(a=>({...fresh.variants[a.i],...a.options,labTip:a.tip,labCopy:a.copy,labNote:a.note}));
  const first=variants[0];
  result={...fresh,title:data.title||fresh.title,...first.labCopy,proTip:first.labTip,adaptation:first.labNote||fresh.adaptation,variants};
 }
 // Keep these corrected start titles in search and position labels as well as coaching.
 if(n===1147||n===1155)result={...result,title:rewrite.copy(n,0).title};
 cache.set(d,result);
 return result;
}
function collection(d,items){
 const n=number(d),key=lead(d),newGroup=adapted.groups[key], redirect=adapted.alias[n], merged=labTips.aliases[n];
 const progression=labTips.series[key];
 const family=progression?.map(number=>({number}))||families[key]||newGroup?.map(number=>({number}));
 const related=merged?.mode==='duplicate'?merged.note:redirect&&!redirect.variant?redirect.reason:null;
 if(!family){
  const resolved=redirect||merged?items.find(x=>number(x)===key)||d:d;
  return {lead:resolved,initial:0,choices:content(resolved).variants.map(v=>({d:resolved,v,label:v.label})),related};
 }
 const selected=number(d),byNumber=new Map(items.map(item=>[number(item),item]));
 const choices=[],first=new Map(),exact=new Map();
 for(const m of family){
  const row=byNumber.get(m.number);
  if(!row)continue;
  const variants=content(row).variants;
  for(const [index,v] of variants.entries()){
   const coordinateKey=JSON.stringify(v.balls.slice().sort((a,b)=>a[0]-b[0]));
   if(m.kind==='Same start and objective'&&exact.has(coordinateKey)){
    if(!first.has(m.number))first.set(m.number,exact.get(coordinateKey));
    continue;
   }
   if(!first.has(m.number))first.set(m.number,choices.length);
   if(!exact.has(coordinateKey))exact.set(coordinateKey,choices.length);
   let label='Lesson #'+m.number+(progression?' · '+content(row).title+(variants.length>1?' · '+(index+1)+'/'+variants.length:''):newGroup?' · '+v.label:variants.length>1?' · Start '+(index+1):'');
   if(key===976){
    const side=m.number===976||m.number===984;
    label=(side?'Side':'Corner')+' pocket'+(m.number===984||m.number===1000?' · Mirror':'')+' · '+(index+1)+' of '+variants.length;
   }
   choices.push({d:row,v,label});
  }
 }
 return {lead:byNumber.get(key)||d,initial:first.get(selected)||0,choices,related};
}
function available(d){
 const n=number(d);return content(d).variants.length>0||!!adapted.alias[n]||labTips.aliases[n]?.mode==='duplicate';
}
function coaching(d,v){
 const {variants,...base}=content(d);
 const c=v.labTip?{...base,...v.labCopy,proTip:v.labTip,adaptation:v.labNote||base.adaptation}:base;
 const guides=v.guides||[],restored=updates(number(d)),strokeIndex=variants.indexOf(v);
 const recommendation=start=>strokes.forPosition(number(d),strokeIndex,start);
 const rewritten=rewrite.copy(number(d),strokeIndex);
 const kind=v.visuals||restored?.profile||visuals.profile(d);
 const ref=recommendation(v.start);
 const rule={visuals:kind,ballInHand:!!v.ballInHand,rotation:restored?.rotation??(d.skill==='Nine-ball pattern'||d.catalog==='papus'&&d.sourceId>=161&&d.sourceId<=168),
  group:restored?.group,respot:!!v.respot,objectTarget:v.objectTarget,pairs:v.pairs,routeBall:v.routeBall||(d.skill==='Object-ball bank'?'object':/Cue-ball kick|Cushion route|Sidespin and rail response/.test(d.skill)?'cue':null)};
 rule.intent=visuals.intent(d,v,{...c,...rule,rewritten,reference:ref?.reference});
 if(d.id==='papus-1'||d.id==='papus-9'){
  const [[,x,y],[,bx,by]]=v.balls;
  const sy=by+.045;
  const start={speed:1.45,follow:0,sideSpin:0,cueElevationDeg:0};
  return {...c,...rule,rewritten,start,recommendation:recommendation(null),aim:[bx,sy],
   seed:'Try 1.45 m/s · center tip',guides:[path('route',[x,y],[bx,sy]),path('target',[bx,by],[.5,.012]),ring(bx,sy,.010,'contact')]};
 }
 return {...c,...rule,rewritten,guides,target:v.target,bank:v.bank,pocket:v.pocket,aim:v.aim,start:v.start,seed:v.seed,requiredPocket:v.requiredPocket,recommendation:ref};
}
const api={number,content,baseContent,baseLead,coaching,lead,isLead,collection,available};
if(typeof module==='object'&&module.exports)module.exports=api;else root.BilliardsDrillLessons=api;
})(typeof window!=='undefined'?window:globalThis);
