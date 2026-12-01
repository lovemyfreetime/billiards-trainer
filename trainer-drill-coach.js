(function(root){
'use strict';
const colors={route:'#69f2dc',target:'#ffd067',leave:'#d5a9ff',contact:'#ffb7ab',rail:'#9bc4ff',finish:'#8afdf5',objectFinish:'#ffcc80',next:'#dcddfa',example:'#c7a6fb',landing:'#d5a9ff',objectZone:'#edaf68',scratch:'#f48488',placement:'#63d8b7',lane:'#8bcfff',reference:'#ffeab1',setup:'#d7e3ed'};
const stage=document.getElementById('stageWrap');
if(!stage)return;
let lesson,layout,actions,startIndex=0,expanded=false,aids=true,loadingStart=false,placing=false;
let layer,paint,panel,detail,heading,next,minimize,reset,aidsButton,returnButton,nextLesson,metrics,tip,rows,guideKey,guideText,meter,placeButton,placeStatus,respot;
let clothKey='';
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
 aidsButton=btn('Hide table aids',()=>{aids=!aids;draw();root.Billiards3D?.refreshLessonAids?.();});
 nextLesson=btn('Next lesson ›',()=>leaveLesson('onNext'),'Next Learning Lab lesson');
 placeButton=btn('Place cue ball',()=>setPlacement(!placing));placeButton.hidden=true;
 placeStatus=el('p','drillCoachPlacement');placeStatus.setAttribute('role','status');placeStatus.hidden=true;
 respot=btn('Respot object balls',()=>{
  setPlacement(false,root.billiardsTourBridge.respotLessonObjects(lesson.number,layout.balls.filter(b=>b.id!==0))||'Object balls respotted. Your cue-ball leave is unchanged.');
 });respot.hidden=true;
 controls.append(reset,aidsButton,placeButton,respot,nextLesson);
 detail.append(rows,stroke,meter,controls,placeStatus,guideKey);
 panel.append(header,detail);layer.append(paint,panel);stage.append(layer);
 document.addEventListener('pointerdown',dismissOutside,true);
 document.addEventListener('keydown',event=>{if(placing&&event.key==='Escape'){setPlacement(false);event.stopImmediatePropagation();event.preventDefault();}},true);
}
function refreshCopy(){
 const rewrite=lesson.rewritten;
 heading.textContent='#'+lesson.number+' · '+(rewrite?.title||lesson.title);
 const copy=rewrite?[['Shot',rewrite.shot],['Coach',rewrite.coach]]:[['Focus',lesson.focus],['What',lesson.what],['How',lesson.how],['Why',lesson.why],['Try this',lesson.hint],...(lesson.proTip?[['Pro Tips',lesson.proTip]]:[])];
 const markers=[...new Set(lesson.guides.filter(g=>g.shape==='label').map(g=>g.text))];
 if(lesson.guides.some(g=>g.shape==='zone'&&g.role==='leave'))markers.push('Purple shading shows the cue-ball leave zone.');
 if(lesson.ballInHand)copy.push(['Ball in hand','The white ball starts in a suggested spot. Use Place cue ball to choose your own start without moving the object balls.']);
 if(lesson.guides.some(g=>g.role==='placement'))markers.push('The green strip marks where you may place the cue ball.');
 if(lesson.guides.some(g=>g.role==='lane'))markers.push('The shaded lane is the line to stay inside.');
 if(lesson.guides.some(g=>g.role==='landing'))markers.push('The purple circle is the scoring target. The cyan ring is the predicted finish.');
 if(lesson.guides.some(g=>g.role==='objectZone'))markers.push('Orange shading is the object-ball target.');
 if(lesson.requiredPocket)markers.push('Use the marked corner for every pot in this start.');
 const legend=root.BilliardsDrillVisuals.styles[lesson.visuals];
 guideKey.hidden=!rewrite;guideKey.open=false;
 if(rewrite){
  guideText.replaceChildren(...[markers.join(' · '),legend].filter(Boolean).map(s=>el('p','',s)));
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
 setPlacement(false);lesson=start.lesson;layout=start.layout;startIndex=index;refreshCopy();draw();
}
function open(coach,initial,positions={}){
 build();setPlacement(false);lesson=coach;layout=initial;actions=positions;expanded=false;aids=true;
 startIndex=positions.index||0;clothKey='';refreshCopy();draw();root.Billiards3D?.refreshLessonAids?.();
}
function close(){
 const wasOpen=!!lesson;
 setPlacement(false);lesson=null;layout=null;actions=null;expanded=false;clothKey='';
 if(layer)layer.hidden=true;
 if(wasOpen)root.Billiards3D?.refreshLessonAids?.();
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
function draw(){
 // Loading a grouped start redraws the table synchronously. Its original
 // lesson ID changes before this panel receives the new coaching copy.
 if(!lesson||!layer||loadingStart)return;
 const f=root.billiardsTourBridge?.lessonFrame?.();
 if(!f||f.number!==lesson.number){close();return;}
 const flat=!root.Billiards3D?.active;
 layer.hidden=false;paint.hidden=!flat||!f.guides||!aids||f.busy||!f.showTable;detail.hidden=!expanded;minimize.hidden=!expanded;
 heading.setAttribute('aria-expanded',String(expanded));
 next.hidden=actions.count<2;returnButton.hidden=!actions.onReturn;nextLesson.hidden=!actions.onNext;
 next.disabled=reset.disabled=placeButton.disabled=respot.disabled=returnButton.disabled=nextLesson.disabled=f.busy;
 respot.hidden=!lesson.respot;
 placeButton.hidden=!lesson.ballInHand;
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
 paint.dataset.arrows=counts.arrows;paint.dataset.protractors=counts.protractors;paint.dataset.markers=counts.markers;
}
function paintCloth(canvas){
 if(!lesson||!layout||loadingStart)return {visible:false};
 const f=root.billiardsTourBridge?.lessonFrame?.();
 if(!f||f.number!==lesson.number||!f.guides||!aids||f.busy||!f.showTable)return {visible:false};
 // World coordinates are independent of camera angle. Reuse the cloth paint
 // while orbiting until aim, ball positions or the active shot changes.
 const key=JSON.stringify([f.number,startIndex,f.L,f.W,f.R,f.balls.map(b=>[b.id,b.x,b.y]),f.nativeTrajectories,f.paths,f.hit,f.rails,f.ends,f.potted,f.pockets]);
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
 const cuts=[];let arrows=0,protractors=0,markers=0;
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
 const sameStart=layout.balls.every(a=>f.balls.some(b=>a.id===b.id&&Math.hypot(a.x-b.x,a.y-b.y)<f.R*.5));
 c.save();if(fullCloth){chain(poly,true);c.clip();}
 c.lineJoin='round';c.lineCap='round';
 const shown=lesson.guides.filter(g=>sameStart||g.role==='leave'||g.role==='placement'||g.role==='lane'||g.role==='landing'||g.role==='objectZone'||g.role==='example');
 const liveGuides=root.BilliardsDrillVisuals.build({...lesson,guides:shown},f);
 for(const g of [...shown,...liveGuides]){
  if(g.shape==='label')continue;
  const pts=g.points.map(px),color=g.role==='rail'&&shown.includes(g)?colors.target:colors[g.role]||colors.route;
  if(pts.some(q=>!q))continue;
  if(g.shape==='circle'){
   const e=px([g.points[0][0]+g.radius,g.points[0][1]]);
   ring(pts[0],e?Math.max(5,Math.hypot(e.x-pts[0].x,e.y-pts[0].y)):6,color);
  }else if(g.shape==='zone'){
   c.fillStyle=color;c.strokeStyle=color;c.lineWidth=1.6;c.setLineDash(g.role==='example'?[5,5]:[]);
   chain(pts,true);c.globalAlpha=g.role==='example'?.09:.2;c.fill();c.globalAlpha=1;c.stroke();markers++;
  }else if(g.shape==='trace'){
   dash(pts,color,1.6,[2.5,4]);
  }else if(g.shape==='arrow'){
   dash(pts,color,2,[5,5]);
   for(let i=1;i<pts.length;i++)arrow(pts[i-1],pts[i],color,true);
  }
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
 live(0,colors.route);
 if(f.hit)live(f.hit.objId,colors.target);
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
 c.restore();
 // Only the flat display needs a mask; the 3D scene hides paint behind geometry.
 if(flat){
  c.save();c.globalCompositeOperation='destination-out';
  for(const {a,r} of cuts){c.beginPath();c.arc(a.x,a.y,r,0,2*Math.PI);c.fill();}
  c.restore();
 }
 return {arrows,protractors,markers};
}
root.BilliardsDrillCoach={open,close,draw,paintCloth};
for(const name of ['billiards:2d-render','billiards:3d-render','billiards:table-guides','resize'])root.addEventListener(name,draw);
})(window);
