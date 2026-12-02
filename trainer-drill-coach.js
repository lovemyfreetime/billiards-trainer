(function(root){
'use strict';
const colors={route:'#69f2dc',target:'#ffd067',pocketMark:'#ffd067',leave:'#d5a9ff',contact:'#ffb7ab',rail:'#9bc4ff',finish:'#8afdf5',objectFinish:'#ffcc80',next:'#dcddfa',example:'#c7a6fb',landing:'#d5a9ff',objectZone:'#edaf68',scratch:'#f48488',placement:'#63d8b7',lane:'#8bcfff',reference:'#ffeab1',setup:'#d7e3ed',hazard:'#ff9c9b'};
const stage=document.getElementById('stageWrap');
if(!stage)return;
let lesson,layout,actions,startIndex=0,expanded=false,aids=true,loadingStart=false,placing=false;
let layer,paint,panel,detail,heading,next,minimize,reset,aidsButton,returnButton,nextLesson,metrics,tip,rows,guideKey,guideText,meter,placeButton,placeStatus,respot;
let sequenceLabel,sequenceState=null,sequenceKey='';
let clothKey='',planKey='',planned=[],redrawScheduled=false;
function redrawAids(){
 if(!root.billiardsTourBridge?.redrawLessonAids||redrawScheduled)return;
 redrawScheduled=true;root.requestAnimationFrame(()=>{redrawScheduled=false;root.billiardsTourBridge?.redrawLessonAids();});
}
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt)n.textContent=txt;return n;};
function btn(text,fn,label){
 const node=el('button','drillCoachButton',text);node.type='button';node.onclick=fn;
 if(label)node.setAttribute('aria-label',label);
 return node;
}
function setExpanded(value,focus=false){
 if(!lesson||expanded===value)return;
 if(!value)setPlacement(false);
 expanded=value;
 if(focus)heading.focus({preventScroll:true});
 draw();
}
function setPlacement(active,message=''){
 placing=active;
 if(!placeStatus)return;
 placeStatus.textContent=message||(active?'Tap a clear spot on the cloth to place only the cue ball.':'');
 placeStatus.hidden=!placeStatus.textContent;
 placeButton.textContent=active?'Cancel cue-ball placement':'Place cue ball';
}
function dismissOutside(event){
 if(placing&&event.isPrimary!==false&&event.button===0&&event.target.matches?.('#canvas, #table3DCanvas')){
  event.stopImmediatePropagation();event.preventDefault();
  const bridge=root.billiardsTourBridge;
  const frame=bridge.lessonFrame();
  const flat=!root.Billiards3D?.active;
  const p=flat?bridge.annotationFrame().inverse({x:event.clientX,y:event.clientY}):root.Billiards3D.tablePoint(event);
  const point=p&&flat?{x:p.x*frame.L,y:p.y*frame.W}:p;
  const zones=lesson.guides.filter(g=>g.role==='placement'&&g.shape==='zone').map(g=>g.points);
  if(bridge.placeLessonCue(lesson.number,point,zones))setPlacement(false,'Cue ball placed. Set your aim when ready.');
  else setPlacement(true,zones.length?'Choose a clear spot inside the marked area.':'Choose a clear spot away from balls, cushions and pockets.');
  return;
 }
 if(expanded&&lesson&&event.isPrimary!==false&&!event.composedPath().includes(panel))setExpanded(false);
}
function leaveLesson(move){
 const go=actions?.[move],index=startIndex;
 if(!go||root.billiardsTourBridge?.snapshot().busy)return;
 close();go(index);
}
function build(){
 if(layer)return;
 layer=el('div','drillCoachLayer');layer.hidden=true;
 paint=el('canvas','drillCoachMarks');paint.setAttribute('aria-hidden','true');
 panel=el('section','drillCoachPanel');panel.setAttribute('aria-label','Lesson coaching');
 const header=el('div','drillCoachHeader');
 heading=btn('',()=>setExpanded(!expanded));heading.classList.add('drillCoachTitle');
 heading.setAttribute('aria-controls','drillCoachDetails');
 next=btn('',()=>load((startIndex+1)%actions.count));next.classList.add('drillCoachNext');
 minimize=btn('−',()=>setExpanded(false,true),'Minimize lesson text');minimize.title='Minimize lesson text';
 minimize.classList.add('drillCoachMinimize');minimize.setAttribute('aria-controls','drillCoachDetails');minimize.hidden=true;
 const x=btn('×',close,'Close lesson coaching');x.title='Close lesson coaching';x.classList.add('drillCoachClose');
 returnButton=btn('↩ Lesson',()=>leaveLesson('onReturn'),'Return to Learning Lab lesson');
 returnButton.title='Return to this lesson and position';returnButton.classList.add('drillCoachReturn');
 header.append(heading,next,returnButton,minimize,x);
 detail=el('div','drillCoachDetails');detail.id='drillCoachDetails';detail.hidden=true;
 rows=el('div','drillCoachCopy');
 guideKey=el('details','drillCoachGuideKey');guideText=el('div','drillCoachGuideText');
 guideKey.append(el('summary','','Reading the guides'),guideText);
 metrics=el('span','drillCoachMetrics');
 tip=el('canvas','drillCoachTip');tip.width=80;tip.height=80;tip.setAttribute('role','img');
 const stroke=el('div','drillCoachShot');stroke.append(tip,metrics);
 meter=el('p','drillCoachDifficulty');
 const controls=el('div','drillCoachActions');
 reset=btn('Reset position',()=>load(startIndex));
 aidsButton=btn('Hide table aids',()=>{aids=!aids;draw();redrawAids();root.Billiards3D?.refreshLessonAids?.();});
 nextLesson=btn('Next lesson ›',()=>leaveLesson('onNext'),'Next Learning Lab lesson');
 placeButton=btn('Place cue ball',()=>setPlacement(!placing));placeButton.hidden=true;
 placeStatus=el('p','drillCoachPlacement');placeStatus.setAttribute('role','status');placeStatus.hidden=true;
 respot=btn('Respot object balls',()=>{
  setPlacement(false,root.billiardsTourBridge.respotLessonObjects(lesson.number,layout.balls.filter(b=>b.id!==0))||'Object balls respotted. Your cue-ball leave is unchanged.');
 });respot.hidden=true;
 controls.append(reset,aidsButton,placeButton,respot,nextLesson);
 detail.append(rows,stroke,meter,controls,placeStatus,guideKey);
 sequenceLabel=el('p','drillCoachProgress');sequenceLabel.setAttribute('role','status');sequenceLabel.hidden=true;
 panel.append(header,sequenceLabel,detail);layer.append(paint,panel);stage.append(layer);
 document.addEventListener('pointerdown',dismissOutside,true);
 document.addEventListener('keydown',event=>{if(placing&&event.key==='Escape'){setPlacement(false);event.stopImmediatePropagation();event.preventDefault();}},true);
}
function refreshCopy(){
 const rewrite=lesson.rewritten,step=sequenceState?.stage;
 heading.textContent='#'+lesson.number+' · '+(rewrite?.title||lesson.title);
 const copy=rewrite?[['Shot',step?.instruction||rewrite.shot],...(step?[['Pass',step.score]]:[]),['Coach',rewrite.coach]]:[['Focus',lesson.focus],['What',lesson.what],['How',lesson.how],['Why',lesson.why],['Try this',lesson.hint],...(lesson.proTip?[['Pro Tips',lesson.proTip]]:[])];
 if(lesson.curriculum){
  const guideTextBody='Gold shows the object-ball route and target pocket. Cyan shows the cue-ball route. Blue circles mark cushion contacts. Purple shading is the finish zone. Example routes appear on the matching reference layout.';
  guideKey.hidden=false;guideKey.open=false;guideText.replaceChildren(el('p','',guideTextBody));
  rows.replaceChildren(...copy.map(([title,body])=>{const row=el('p');row.append(el('b','',title+' · '),document.createTextNode(body));return row;}));
  updateTip(sequenceState?.reference&&step?{...step.stroke,caption:'Example stroke verified from this position.'}:null);
  if(!sequenceState?.reference){metrics.textContent=sequenceState?.done?'Reset this start to practice it again.':'Use the marks from your actual leave.';}
  meter.hidden=true;return;
 }
 const markers=[...new Set(lesson.guides.filter(g=>g.shape==='label').map(g=>g.text))];
 if(lesson.guides.some(g=>g.shape==='zone'&&g.role==='leave'))markers.push('Purple shading shows the cue-ball leave zone.');
 if(lesson.ballInHand)copy.push(['Ball in hand','The white ball starts in a suggested spot. Use Place cue ball to choose your own start without moving the object balls.']);
 if(lesson.guides.some(g=>g.role==='placement'))markers.push('The green strip marks where you may place the cue ball.');
 if(lesson.guides.some(g=>g.role==='lane'))markers.push('The shaded lane is the line to stay inside.');
 if(lesson.guides.some(g=>g.role==='landing'))markers.push('The purple circle is the scoring target. The cyan ring is the predicted finish.');
 if(lesson.guides.some(g=>g.role==='objectZone'))markers.push('Orange shading is the object-ball target.');
 if(lesson.requiredPocket)markers.push('Use the marked corner for every pot in this start.');
 const legend=root.BilliardsDrillVisuals.styles[lesson.visuals];
 const symbols='Arrows show travel, numbered blue circles show cushion contacts, and shaded areas show goals. Hollow pocket markers and fine arrows are examples.';
 guideKey.hidden=!rewrite;guideKey.open=false;
 if(rewrite){
  guideText.replaceChildren(...[markers.join(' · '),legend,symbols].filter(Boolean).map(s=>el('p','',s)));
 }else{
  if(markers.length)copy.push(['Table aids',markers.join(' · ')]);
  copy.push(['Reading the guides',legend]);
 }
 rows.replaceChildren(...copy.map(([title,body])=>{const row=el('p');row.append(el('b','',title+' · '),document.createTextNode(body));return row;}));
 updateTip(lesson.recommendation);
 meter.replaceChildren();meter.hidden=!Number.isFinite(lesson.difficulty);
 if(!meter.hidden){
  const gauge=el('meter');gauge.max=10;gauge.value=lesson.difficulty;gauge.setAttribute('aria-label','Estimated lesson difficulty');
  meter.append(document.createTextNode('Difficulty '+lesson.difficulty.toFixed(1)+'/10'),gauge);
 }
}
function load(index){
 if(!actions?.load||root.billiardsTourBridge?.snapshot().busy)return;
 let start;
 loadingStart=true;
 try{start=actions.load(index);}finally{loadingStart=false;}
 if(!start)return;
 setPlacement(false);lesson=start.lesson;layout=start.layout;startIndex=index;sequenceState=null;sequenceKey=planKey=clothKey='';if(!lesson.curriculum)refreshCopy();draw();redrawAids();root.Billiards3D?.refreshLessonAids?.();
}
function open(coach,initial,positions={}){
 build();setPlacement(false);lesson=coach;layout=initial;actions=positions;expanded=false;aids=true;
 startIndex=positions.index||0;sequenceState=null;sequenceKey=clothKey=planKey='';if(!lesson.curriculum)refreshCopy();draw();redrawAids();root.Billiards3D?.refreshLessonAids?.();
}
function close(){
 const wasOpen=!!lesson;
 setPlacement(false);lesson=null;layout=null;actions=null;expanded=false;sequenceState=null;sequenceKey=clothKey=planKey='';planned=[];
 if(layer)layer.hidden=true;
 if(wasOpen){redrawAids();root.Billiards3D?.refreshLessonAids?.();}
}
function updateTip(r){
 metrics.textContent=root.BilliardsDrillStrokes.format(r,!!lesson.rewritten);
 tip.hidden=!r;
 if(!r)return;
 tip.setAttribute('aria-label','Recommended cue-tip position');
 const limit=.50/Math.max(1,Math.hypot(r.sideSpin,r.follow));
 const sideR=r.sideSpin*limit,followR=r.follow*limit;
 const c=tip.getContext('2d');
 c.clearRect(0,0,80,80);c.fillStyle='#f3fafd';c.beginPath();c.arc(40,40,35,0,2*Math.PI);c.fill();
 c.strokeStyle='#77939e';c.lineWidth=1.5;c.beginPath();c.moveTo(10,40);c.lineTo(70,40);c.moveTo(40,10);c.lineTo(40,70);c.stroke();
 c.fillStyle='#ac266e';c.beginPath();c.arc(40+35*sideR,40-35*followR,6,0,2*Math.PI);c.fill();
}
function syncSequence(f){
 sequenceLabel.hidden=!lesson.curriculum;
 if(!lesson.curriculum)return;
 const start=lesson.curriculum;
 const status=root.BilliardsLabCurriculum.progress(start,f.labShots);
 const stage=start.steps[status.step];
 const reference=!!stage&&f.balls.length===stage.from.length&&stage.from.every(([id,x,y])=>
  f.balls.some(b=>b.id===id&&Math.hypot(b.x-x*f.L,b.y-y*f.W)<.004));
 const key=JSON.stringify([status.step,status.error,status.done,reference]);
 if(key===sequenceKey)return;
 sequenceKey=key;sequenceState={...status,stage,reference};clothKey='';
 const name=start.steps.length>1?'Shot '+(status.step+1)+' / '+start.steps.length+' · ':'';
 sequenceLabel.textContent=status.done?'Complete · all goals met':status.error?name+status.error+' Undo or reset to retry.':name+stage.instruction;
 refreshCopy();
}
function draw(){
 // Loading a grouped start redraws the table synchronously. Its original
 // lesson ID changes before this panel receives the new coaching copy.
 if(!lesson||!layer||loadingStart)return;
 const f=root.billiardsTourBridge?.lessonFrame?.();
 if(!f||f.number!==lesson.number){close();return;}
 syncSequence(f);
 const flat=!root.Billiards3D?.active;
 layer.hidden=false;paint.hidden=!flat||!f.guides||!aids||f.busy||!f.showTable;detail.hidden=!expanded;minimize.hidden=!expanded;
 heading.setAttribute('aria-expanded',String(expanded));panel.dataset.expanded=String(expanded);
 next.hidden=actions.count<2;returnButton.hidden=!actions.onReturn;nextLesson.hidden=!actions.onNext;
 next.disabled=reset.disabled=placeButton.disabled=respot.disabled=returnButton.disabled=nextLesson.disabled=f.busy;
 respot.hidden=!lesson.respot;
 placeButton.hidden=!lesson.ballInHand||!!sequenceState?.step||!!sequenceState?.error;
 if(f.busy&&placing)setPlacement(false);
 if(!next.hidden){
  next.textContent='Position '+(startIndex+1)+' / '+actions.count+' ›';
  next.setAttribute('aria-label','Position '+(startIndex+1)+' of '+actions.count+'. Load next starting position');
 }
 aidsButton.disabled=!f.guides;
 aidsButton.textContent=f.guides?(aids?'Hide':'Show')+' table aids':'Guides are off';
 aidsButton.setAttribute('aria-pressed',String(f.guides&&aids));
 if(paint.hidden)return;
 const w=stage.clientWidth,h=stage.clientHeight;
 if(w<100||h<55)return;
 const frame=root.billiardsTourBridge.annotationFrame(),dpr=Math.min(2,root.devicePixelRatio||1);
 if(paint.width!==Math.round(w*dpr)||paint.height!==Math.round(h*dpr)){paint.width=Math.round(w*dpr);paint.height=Math.round(h*dpr);}
 const c=paint.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
 const p=(x,y)=>frame.map({x:x/f.L,y:y/f.W});
 const counts=paintGuides(c,f,p,true);
 paint.dataset.arrows=counts.arrows;paint.dataset.protractors=counts.protractors;paint.dataset.markers=counts.markers;paint.dataset.teaching=counts.teaching;paint.dataset.symbols=counts.symbols;
}
function paintCloth(canvas){
 if(!lesson||!layout||loadingStart)return {visible:false};
 const f=root.billiardsTourBridge?.lessonFrame?.();
 if(!f||f.number!==lesson.number||!f.guides||!aids||f.busy||!f.showTable)return {visible:false};
 syncSequence(f);
 // World coordinates are independent of camera angle. Reuse the cloth paint
 // while orbiting until aim, ball positions or the active shot changes.
 const key=JSON.stringify([f.number,startIndex,f.L,f.W,f.R,f.balls.map(b=>[b.id,b.x,b.y]),f.nativeTrajectories,f.paths,f.hit,f.rails,f.ends,f.potted,f.pockets,sequenceKey]);
 if(key===clothKey)return {visible:true,changed:false};
 clothKey=key;
 const w=1440,h=Math.round(w*f.W/f.L);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 const c=canvas.getContext('2d');c.clearRect(0,0,w,h);
 const marks=paintGuides(c,f,(x,y)=>({x:x*w/f.L,y:y*h/f.W}),false);
 return {visible:true,changed:true,number:f.number,...marks};
}
function paintGuides(c,f,p,flat){
 const px=q=>p(q[0]*f.L,q[1]*f.W);
 const poly=[[0,0],[1,0],[1,1],[0,1]].map(px),fullCloth=poly.every(Boolean);
 const cuts=[];let arrows=0,protractors=0,markers=0;const symbols=new Set();
 const chain=(pts,closed=false)=>{c.beginPath();pts.forEach((q,i)=>i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y));if(closed)c.closePath();};
 const arrow=(a,b,color,aim)=>{
  if(!a||!b||Math.hypot(b.x-a.x,b.y-a.y)<8)return false;
  const angle=Math.atan2(b.y-a.y,b.x-a.x),r=aim?10:8;
  c.fillStyle=color;chain([b,{x:b.x-r*Math.cos(angle-.46),y:b.y-r*Math.sin(angle-.46)},{x:b.x-r*Math.cos(angle+.46),y:b.y-r*Math.sin(angle+.46)}],true);c.fill();arrows++;
  return true;
 };
 const ring=(center,r,color)=>{
  if(!center)return;
  c.setLineDash([]);c.strokeStyle=color;c.lineWidth=1.8;c.beginPath();c.arc(center.x,center.y,r,0,2*Math.PI);c.stroke();markers++;
 };
 const dash=(pts,color,width,pattern)=>{
  if(pts.length<2)return;
  c.lineWidth=width;c.strokeStyle=color;c.setLineDash(pattern);chain(pts);c.stroke();
 };
 if(flat)for(const b of f.balls){
  const a=p(b.x,b.y,f.R),edges=[p(b.x+f.R,b.y,f.R),p(b.x,b.y+f.R,f.R)].filter(Boolean);
  if(!a)continue;
  const r=Math.max(6,...edges.map(q=>Math.hypot(q.x-a.x,q.y-a.y)))+2;
  cuts.push({a,r});
 }
 const sameStart=layout.balls.length===f.balls.length&&layout.balls.every(a=>f.balls.some(b=>a.id===b.id&&
  Math.hypot(a.x*f.L/layout.tableL-b.x,a.y*f.W/layout.tableW-b.y)<f.R*.5));
 c.save();if(fullCloth){chain(poly,true);c.clip();}
 c.lineJoin='round';c.lineCap='round';
 const V=root.BilliardsDrillVisuals;
 const shown=lesson.guides.filter(g=>sameStart||g.role==='leave'||g.role==='placement'||g.role==='lane'||g.role==='landing'||g.role==='objectZone'||g.role==='example');
 const key=JSON.stringify([lesson.number,startIndex,sameStart,f.L,f.W,f.R,f.balls.map(b=>[b.id,b.x,b.y]),
  lesson.intent?.mode==='rail'&&f.rails.find(r=>r.id===0)]);
 let instructional,liveGuides;
 if(lesson.curriculum){
  const active=sequenceState?.stage;
  instructional=sequenceState?.done||sequenceState?.error?[]:(active?.guides||[]).filter(g=>
   sequenceState.reference||g.shape==='zone'||g.role==='pocketMark');
  if(!sequenceState?.reference&&!sequenceState?.error&&active?.rule.hit!=null){
   const b=f.balls.find(x=>x.id===active.rule.hit);
   if(b)instructional.push({shape:'focus',role:'target',points:[[b.x/f.L,b.y/f.W]],radius:.017});
  }
  liveGuides=[];
 }else{
  if(key!==planKey){planKey=key;planned=V.teaching(lesson,f,{sameStart,authored:shown});}
  instructional=[...shown.filter(g=>g.shape!=='label'),...planned];
  liveGuides=V.build({...lesson,guides:instructional},f).filter(g=>
   (!planned.some(q=>q.role==='example')||g.role!=='example')&&
   (!planned.some(q=>q.role==='next')||g.role!=='next')&&
   (!instructional.some(q=>q.role==='target'||q.role==='route')||g.role!=='setup'));
 }
 const outline='#071b22',shortColor=(g,color)=>g.example?color+'d0':color;
 const dot=(q,r,color)=>{c.setLineDash([]);c.fillStyle=color;c.beginPath();c.arc(q.x,q.y,r,0,2*Math.PI);c.fill();};
 const polygon=(q,r,n,angle=0)=>Array.from({length:n},(_,i)=>({x:q.x+r*Math.cos(angle+i*2*Math.PI/n),y:q.y+r*Math.sin(angle+i*2*Math.PI/n)}));
 const ink=(pts,color,{closed=false,fill=null,example=false,width=2}={})=>{
  c.setLineDash(example?[3,3]:[]);chain(pts,closed);
  if(fill){c.fillStyle=fill;c.fill();}
  c.lineWidth=width+2;c.strokeStyle=outline;c.stroke();c.lineWidth=width;c.strokeStyle=color;c.stroke();
 };
 const numeric=(s,q,r,color)=>{
  dot(q,r,outline);c.setLineDash([]);c.lineWidth=1.15;c.strokeStyle=color;c.stroke();
  c.font='700 '+Math.round(r*1.5)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(String(s),q.x,q.y+.5);
 };
 const badgeCenters=[];
 const glyph=(g,q,color)=>{
  const offset=px([g.points[0][0]+g.radius,g.points[0][1]]);
  const pr=offset?Math.hypot(q.x-offset.x,q.y-offset.y):0;
  const r=Math.max(flat?6:9,pr),inkColor=shortColor(g,color),optional=!!g.example;
  const opts={example:optional,closed:true};
  if(g.shape==='focus'||g.shape==='step'||g.shape==='hazard'){
   c.setLineDash(g.shape==='hazard'?[3,3]:[]);c.beginPath();c.arc(q.x,q.y,r,0,2*Math.PI);
   c.strokeStyle=outline;c.lineWidth=4;c.stroke();c.strokeStyle=inkColor;c.lineWidth=2;c.stroke();
   if(g.step){
    const b=Math.max(flat?7:9,r*.54);
    const candidates=[[1.24,-1.12],[-1.24,-1.12],[1.24,1.12],[-1.24,1.12],[0,-1.7],[0,1.7],[1.76,0],[-1.76,0]].map(([x,y])=>({x:q.x+r*x,y:q.y+r*y}));
    const a=px([0,0]),z=px([1,1]),m=candidates.find(m=>
     m.x>=Math.min(a.x,z.x)+b&&m.x<=Math.max(a.x,z.x)-b&&m.y>=Math.min(a.y,z.y)+b&&m.y<=Math.max(a.y,z.y)-b&&
     !cuts.some(({a,r})=>Math.hypot(m.x-a.x,m.y-a.y)<b+r)&&
     !badgeCenters.some(other=>Math.hypot(m.x-other.x,m.y-other.y)<b*2.25));
    if(m){badgeCenters.push(m);numeric(g.step,m,b,inkColor);}
   }
  }else if(g.shape==='checkpoint'){
   ink(polygon(q,r,20),inkColor,{...opts,fill:optional?null:'#315886'});
   if(g.step)numeric(g.step,q,r*.70,inkColor);
  }else if(g.shape==='crosshair'){
   c.setLineDash([]);c.beginPath();c.arc(q.x,q.y,r*.7,0,2*Math.PI);c.lineWidth=1.5;c.strokeStyle=inkColor;c.stroke();
   ink([{x:q.x-r,y:q.y},{x:q.x-r*.57,y:q.y}],inkColor,{width:1.3});
   ink([{x:q.x+r*.57,y:q.y},{x:q.x+r,y:q.y}],inkColor,{width:1.3});
  }else if(g.shape==='pocket'){
   // An inward-offset chevron stays on the cloth, even at a black pocket mouth.
   const to=px(g.toward),angle=Math.atan2(to.y-q.y,to.x-q.x);
   ink([angle+2.29,angle,angle-2.29].map(a=>({x:q.x+Math.cos(a)*r,y:q.y+Math.sin(a)*r})),inkColor,
    {...opts,fill:optional?null:'#f7bc46',width:1.7});
  }else if(g.shape==='stop'){
   ink(polygon(q,r,4,Math.PI/4),inkColor,{...opts,fill:'#583a72'});
   ink([{x:q.x-r*.37,y:q.y},{x:q.x+r*.37,y:q.y}],inkColor,{width:1.4});
  }else if(g.shape==='shield'){
   ink([{x:q.x-r,y:q.y-r*.6},{x:q.x+r,y:q.y-r*.6},{x:q.x+r*.65,y:q.y+r*.43},{x:q.x,y:q.y+r},{x:q.x-r*.65,y:q.y+r*.43}],inkColor,{...opts,fill:'#144741'});
  }else if(g.shape==='burst'){
   ink(Array.from({length:16},(_,i)=>({x:q.x+r*(i%2?1:1.42)*Math.cos(i*Math.PI/8),y:q.y+r*(i%2?1:1.42)*Math.sin(i*Math.PI/8)})),inkColor,opts);
  }else if(g.shape==='curve'){
   const pts=[[-.95,.6],[-.66,-.24],[-.18,-.74],[.39,-.76],[.87,-.38],[.89,.22]].map(([x,y])=>({x:q.x+r*x,y:q.y+r*y}));
   ink(pts,inkColor);arrow(pts.at(-2),pts.at(-1),inkColor,false);
  }else if(g.shape==='jump'||g.shape==='bridge'){
   const pts=[[-1,.55],[-.65,-.08],[-.30,-.61],[0,-.77],[.32,-.59],[.65,-.1],[1,.55]].map(([x,y])=>({x:q.x+r*x,y:q.y+r*y}));
   ink(pts,inkColor);if(g.shape==='bridge')ink([{x:q.x-r,y:q.y+r*.55},{x:q.x+r,y:q.y+r*.55}],inkColor);
   else dot({x:q.x+r,y:q.y+r*.55},2,inkColor);
  }else if(g.toward){
   const to=px(g.toward),theta=Math.atan2(to.y-q.y,to.x-q.x);
   const at=(x,y)=>({x:q.x+r*(x*Math.cos(theta)-y*Math.sin(theta)),y:q.y+r*(x*Math.sin(theta)+y*Math.cos(theta))});
   ink([at(-.52,-.68),at(.16,0),at(-.52,.68)],inkColor);
   ink([at(.16,-.68),at(.84,0),at(.16,.68)],inkColor);
  }
  markers++;symbols.add(g.shape);
 };
 for(const g of [...liveGuides,...instructional]){
  if(g.shape==='label')continue;
  const pts=g.points.map(px),color=g.role==='rail'&&shown.includes(g)?colors.target:colors[g.role]||colors.route;
  if(pts.some(q=>!q))continue;
  if(g.shape==='circle'){
   const e=px([g.points[0][0]+g.radius,g.points[0][1]]);
   const r=e?Math.max(5,Math.hypot(e.x-pts[0].x,e.y-pts[0].y)):6;
   if(g.role==='rail'&&shown.includes(g)){glyph({...g,shape:'checkpoint'},pts[0],colors.rail);}
   else{
    ring(pts[0],r,color);
    if(g.role==='landing'){
     ring(pts[0],r*.62,color);dot(pts[0],Math.max(1.7,r*.08),color);symbols.add('bullseye');
    }
   }
  }else if(g.shape==='zone'){
   c.fillStyle=color;c.strokeStyle=color;c.lineWidth=1.6;c.setLineDash(g.role==='example'?[5,5]:[]);
   chain(pts,true);c.globalAlpha=g.role==='example'?.10:.20;c.fill();c.globalAlpha=1;c.stroke();markers++;symbols.add('zone');
   if(g.role==='leave'||g.role==='objectZone'){
    const q=pts.reduce((a,p)=>({x:a.x+p.x/pts.length,y:a.y+p.y/pts.length}),{x:0,y:0});
    const r=flat?3:4;ink(polygon(q,r,4),color,{closed:true,width:1.3});
   }
  }else if(g.shape==='trace'){
   dash(pts,color,1.6,[2.5,4]);
  }else if(g.shape==='arrow'||g.shape==='teachingArrow'){
   const optional=!!g.example;
   c.globalAlpha=optional?.72:.93;
   ink(pts,color,{example:optional,width:optional?1.25:2});
   for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],len=Math.hypot(b.x-a.x,b.y-a.y);
    const tail=flat?8:13;
    if(len>tail+9){
     const n=g.role==='target'&&i===pts.length-1?Math.min(.80,1-tail*2/len):Math.min(.86,1-tail/len);
     arrow(a,{x:a.x+(b.x-a.x)*n,y:a.y+(b.y-a.y)*n},color,!optional);
    }else arrow(a,b,color,!optional);
   }
   c.globalAlpha=1;symbols.add('arrow');
  }else glyph(g,pts[0],color);
 }
 // Every lesson can show the live prediction. Unlike the authored routes, it
 // changes with aim and stroke; a predicted rail or pocket is never a target.
 const live=(id,color)=>{
  const pts=(f.paths[id]||[]).map(q=>p(q.x,q.y)).filter(Boolean);
  if(pts.length<2)return;
  let pick;
  for(let i=1;i<pts.length;i++){
   if(Math.hypot(pts[i].x-pts[0].x,pts[i].y-pts[0].y)>22&&Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y)>8){pick=i;break;}
  }
  if(!f.nativeTrajectories&&!lesson.guides.some(g=>g.role===(id?'target':'route'))){
   const cap=Math.min(pts.length,Math.max(2,(pick||1)+1));dash(pts.slice(0,cap),color,1.4,[4,4]);
  }
  if(pick!==undefined)arrow(pts[pick-1],pts[pick],color,false);
  else arrow(pts[0],pts.at(-1),color,false);
 };
 if(!lesson.curriculum){
 if(!instructional.some(g=>g.role==='route'&&/arrow/i.test(g.shape)))live(0,colors.route);
 if(f.hit&&!instructional.some(g=>g.role==='target'&&/arrow/i.test(g.shape)))live(f.hit.objId,colors.target);
 const rail=f.rails.find(e=>e.id===(lesson.bank?lesson.target:0))||f.rails[0];
 if(rail&&lesson.visuals!=='rail'){
  const a=p(rail.x,rail.y);
  ring(a,6,colors.rail);
 }
 if(f.hit){
  const hit=f.hit;
  const from=Math.atan2(hit.incoming.y,hit.incoming.x),end=Math.atan2(hit.normal.y,hit.normal.x);
  const theta=Math.atan2(Math.sin(end-from),Math.cos(end-from)),radius=3.4*f.R;
  const sample=(angle,r=radius)=>p(hit.cuePos.x+r*Math.cos(angle),hit.cuePos.y+r*Math.sin(angle));
  const arc=Array.from({length:21},(_,i)=>sample(from+theta*i/20)).filter(Boolean);
  if((lesson.visuals==='aim'||lesson.visuals==='throw')&&Math.abs(theta)>.09&&arc.length>3){
   dash(arc,'#fff0c7',1.45,[]);
   for(let i=0;i<=Math.ceil(Math.abs(theta)/(Math.PI/18));i++){
    const angle=from+Math.sign(theta)*Math.min(Math.abs(theta),i*Math.PI/18),a=sample(angle,.93*radius),b=sample(angle,1.08*radius);
    if(a&&b)dash([a,b],'#fff0c7',1.25,[]);
   }
   protractors++;
  }
  const dot=p(hit.cuePos.x+f.R*hit.normal.x,hit.cuePos.y+f.R*hit.normal.y);
  if(dot)ring(dot,4,colors.contact);
 }
 }
 c.restore();
 // Only the flat display needs a mask; the 3D scene hides paint behind geometry.
 if(flat){
  c.save();c.globalCompositeOperation='destination-out';
  for(const {a,r} of cuts){c.beginPath();c.arc(a.x,a.y,r,0,2*Math.PI);c.fill();}
  c.restore();
 }
 return {arrows,protractors,markers,teaching:instructional.length,symbols:[...symbols].sort().join(',')};
}
root.BilliardsDrillCoach={open,close,draw,paintCloth,showsLessonAids(number){return !!lesson&&lesson.number===number&&aids;}};
for(const name of ['billiards:2d-render','billiards:3d-render','billiards:table-guides','resize'])root.addEventListener(name,draw);
})(window);
