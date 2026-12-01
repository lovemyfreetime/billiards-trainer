(function(root){
'use strict';
const colors={route:'#69f2dc',target:'#ffd067',leave:'#d5a9ff',contact:'#ffb7ab',rail:'#9bc4ff'};
const stage=document.getElementById('stageWrap');
if(!stage)return;
let lesson,layout,actions,startIndex=0,expanded=false,aids=true,loadingStart=false;
let layer,paint,panel,detail,heading,next,reset,aidsButton,returnButton,metrics,tip,rows,meter;
let signature='';
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt)n.textContent=txt;return n;};
function btn(text,fn,label){
 const node=el('button','drillCoachButton',text);node.type='button';node.onclick=fn;
 if(label)node.setAttribute('aria-label',label);
 return node;
}
function build(){
 if(layer)return;
 layer=el('div','drillCoachLayer');layer.hidden=true;
 paint=el('canvas','drillCoachMarks');paint.setAttribute('aria-hidden','true');
 panel=el('section','drillCoachPanel');panel.setAttribute('aria-label','Lesson coaching');
 const header=el('div','drillCoachHeader');
 heading=btn('',()=>{expanded=!expanded;draw();});heading.classList.add('drillCoachTitle');
 heading.setAttribute('aria-controls','drillCoachDetails');
 next=btn('',()=>load((startIndex+1)%actions.count));next.classList.add('drillCoachNext');
 const x=btn('×',close,'Close lesson coaching');x.title='Close lesson coaching';x.classList.add('drillCoachClose');
 header.append(heading,next,x);
 detail=el('div','drillCoachDetails');detail.id='drillCoachDetails';detail.hidden=true;
 rows=el('div','drillCoachCopy');
 metrics=el('span','drillCoachMetrics');
 tip=el('canvas','drillCoachTip');tip.width=80;tip.height=80;tip.setAttribute('role','img');
 const stroke=el('div','drillCoachShot');stroke.append(tip,metrics);
 meter=el('p','drillCoachDifficulty');
 const controls=el('div','drillCoachActions');
 reset=btn('Reset position',()=>load(startIndex));
 aidsButton=btn('Hide table aids',()=>{aids=!aids;draw();});
 returnButton=btn('Learning Lab',()=>{const go=actions?.onLibrary;close();go?.();},'Return to Learning Lab');
 controls.append(reset,aidsButton,returnButton);
 detail.append(rows,stroke,meter,controls);
 panel.append(header,detail);layer.append(paint,panel);stage.append(layer);
}
function refreshCopy(){
 heading.textContent='#'+lesson.number+' · '+lesson.title;
 const copy=[['Focus',lesson.focus],['What',lesson.what],['How',lesson.how],['Why',lesson.why],['Try this',lesson.hint],...(lesson.seed?[['Starting stroke',lesson.seed]]:[])];
 rows.replaceChildren(...copy.map(([title,body])=>{const row=el('p');row.append(el('b','',title+' · '),document.createTextNode(body));return row;}));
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
 lesson=start.lesson;layout=start.layout;startIndex=index;refreshCopy();draw();
}
function open(coach,initial,positions={}){
 build();lesson=coach;layout=initial;actions=positions;expanded=false;aids=true;
 startIndex=positions.index||0;signature='';refreshCopy();draw();
}
function close(){lesson=null;layout=null;actions=null;if(layer)layer.hidden=true;}
function updateTip(f){
 const offset=(n,pos,neg,zero)=>n>.005?Math.round(n*100)+'% '+pos:n<-.005?Math.round(-n*100)+'% '+neg:zero;
 const {follow,side,sideR,followR}=f.tip;
 const value='Live '+f.speed.toFixed(2)+' m/s · '+offset(follow,'follow','draw','level')+' · '+offset(side,'right','left','no side');
 if(signature===value)return;
 signature=value;metrics.textContent=value;tip.setAttribute('aria-label','Current cue-tip position. '+value);
 const c=tip.getContext('2d');
 c.clearRect(0,0,80,80);c.fillStyle='#f3fafd';c.beginPath();c.arc(40,40,35,0,2*Math.PI);c.fill();
 c.strokeStyle='#77939e';c.lineWidth=1.5;c.beginPath();c.moveTo(10,40);c.lineTo(70,40);c.moveTo(40,10);c.lineTo(40,70);c.stroke();
 c.fillStyle='#ac266e';c.beginPath();c.arc(40+35*sideR,40-35*followR,6,0,2*Math.PI);c.fill();
}
const box=(l,t,r,b)=>({l,t,r,b});
const overlaps=(a,b)=>a.l<b.r&&a.r>b.l&&a.t<b.b&&a.b>b.t;
function inside(p,poly){
 const values=poly.map((a,i)=>{const b=poly[(i+1)%poly.length];return (b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);});
 return values.every(v=>v>=-.01)||values.every(v=>v<=.01);
}
function lineHits(a,b,r){
 let lo=0,hi=1;
 for(const [key,min,max] of [['x',r.l,r.r],['y',r.t,r.b]]){
  const d=b[key]-a[key];
  if(Math.abs(d)<.001){if(a[key]<min||a[key]>max)return false;continue;}
  const p=(min-a[key])/d,q=(max-a[key])/d;
  lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));if(lo>hi)return false;
 }
 return true;
}
function draw(){
 // Loading a grouped start redraws the table synchronously. Its original
 // lesson ID changes before this panel receives the new coaching copy.
 if(!lesson||!layer||loadingStart)return;
 const f=root.billiardsTourBridge?.lessonFrame?.();
 if(!f||f.number!==lesson.number){close();return;}
 layer.hidden=false;paint.hidden=!f.guides||!aids||f.busy||!f.showTable;detail.hidden=!expanded;
 heading.setAttribute('aria-expanded',String(expanded));
 next.hidden=actions.count<2;next.disabled=reset.disabled=f.busy;
 if(!next.hidden){
  next.textContent='Position '+(startIndex+1)+' / '+actions.count+' ›';
  next.setAttribute('aria-label','Position '+(startIndex+1)+' of '+actions.count+'. Load next starting position');
 }
 aidsButton.disabled=!f.guides;
 aidsButton.textContent=f.guides?(aids?'Hide':'Show')+' table aids':'Guides are off';
 aidsButton.setAttribute('aria-pressed',String(f.guides&&aids));
 if(expanded)updateTip(f);
 if(paint.hidden)return;
 const w=stage.clientWidth,h=stage.clientHeight,s=stage.getBoundingClientRect();
 if(w<100||h<55)return;
 const three=root.Billiards3D?.active,frame=root.billiardsTourBridge.annotationFrame();
 const p=(x,y,z=0)=>{
  if(!three)return frame.map({x:x/f.L,y:y/f.W});
  const v=root.Billiards3D.project({x,y},z);
  return v&&v.visible&&Number.isFinite(v.x)&&Number.isFinite(v.y)?{x:v.x-s.left,y:v.y-s.top}:null;
 };
 const px=q=>p(q[0]*f.L,q[1]*f.W);
 const poly=[[0,0],[1,0],[1,1],[0,1]].map(px),fullCloth=poly.every(Boolean);
 const dpr=Math.min(2,root.devicePixelRatio||1);
 if(paint.width!==Math.round(w*dpr)||paint.height!==Math.round(h*dpr)){paint.width=Math.round(w*dpr);paint.height=Math.round(h*dpr);}
 const c=paint.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
 const reserved=[],lines=[],cuts=[],text=[];let arrows=0,protractors=0,markers=0,labels=0;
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
  for(let i=1;i<pts.length;i++)lines.push([pts[i-1],pts[i]]);
 };
 for(const b of f.balls){
  const a=p(b.x,b.y,f.R),edges=[p(b.x+f.R,b.y,f.R),p(b.x,b.y+f.R,f.R)].filter(Boolean);
  if(!a)continue;
  const r=Math.max(6,...edges.map(q=>Math.hypot(q.x-a.x,q.y-a.y)))+2;
  cuts.push({a,r});reserved.push(box(a.x-r-3,a.y-r-3,a.x+r+3,a.y+r+3));
 }
 for(const a of [[0,0],[.5,0],[1,0],[1,1],[.5,1],[0,1]].map(px).filter(Boolean))reserved.push(box(a.x-18,a.y-15,a.x+18,a.y+15));
 const rect=panel.getBoundingClientRect();reserved.push(box(rect.left-s.left-7,rect.top-s.top-7,rect.right-s.left+7,rect.bottom-s.top+7));
 const sameStart=layout.balls.every(a=>f.balls.some(b=>a.id===b.id&&Math.hypot(a.x-b.x,a.y-b.y)<f.R*.5));
 c.save();if(fullCloth){chain(poly,true);c.clip();}
 c.lineJoin='round';c.lineCap='round';
 for(const g of lesson.guides){
  if(!sameStart&&g.role!=='leave')continue;
  const pts=g.points.map(px),color=colors[g.role]||colors.route;
  if(pts.some(q=>!q))continue;
  if(g.shape==='label'){text.push([g.text,pts[0]]);continue;}
  if(g.shape==='circle'){
   const e=px([g.points[0][0]+g.radius,g.points[0][1]]);
   ring(pts[0],e?Math.max(5,Math.hypot(e.x-pts[0].x,e.y-pts[0].y)):6,color);
  }else if(g.shape==='zone'){
   c.fillStyle=color;c.strokeStyle=color;c.lineWidth=1.6;c.setLineDash([]);
   chain(pts,true);c.globalAlpha=.2;c.fill();c.globalAlpha=1;c.stroke();markers++;
   text.push(['Leave zone',pts.reduce((a,b)=>({x:a.x+b.x/pts.length,y:a.y+b.y/pts.length}),{x:0,y:0})]);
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
 if(rail){
  const a=p(rail.x,rail.y);
  ring(a,6,colors.rail);if(a)text.push([rail.id?'Live · '+rail.id+' off cushion':'Live · first cushion',a]);
 }
 const pot=f.pockets.find(e=>e.id===f.hit?.objId);
 if(pot){const a=p(pot.x,pot.y);if(a)text.push(['Live · '+pot.id+' to pocket',a]);}
 if(f.hit){
  const hit=f.hit,a=p(hit.cuePos.x,hit.cuePos.y);
  const from=Math.atan2(hit.incoming.y,hit.incoming.x),end=Math.atan2(hit.normal.y,hit.normal.x);
  const theta=Math.atan2(Math.sin(end-from),Math.cos(end-from)),radius=3.4*f.R;
  const sample=(angle,r=radius)=>p(hit.cuePos.x+r*Math.cos(angle),hit.cuePos.y+r*Math.sin(angle));
  const arc=Array.from({length:21},(_,i)=>sample(from+theta*i/20)).filter(Boolean);
  if(Math.abs(theta)>.09&&arc.length>3){
   dash(arc,'#fff0c7',1.45,[]);
   for(let i=0;i<=Math.ceil(Math.abs(theta)/(Math.PI/18));i++){
    const angle=from+Math.sign(theta)*Math.min(Math.abs(theta),i*Math.PI/18),a=sample(angle,.93*radius),b=sample(angle,1.08*radius);
    if(a&&b)dash([a,b],'#fff0c7',1.25,[]);
   }
   protractors++;
  }
  const dot=p(hit.cuePos.x+f.R*hit.normal.x,hit.cuePos.y+f.R*hit.normal.y);
  if(a)text.push([(hit.cutAngle*180/Math.PI).toFixed(0)+'° live cut',sample(from+theta/2,1.25*radius)||a]);
  if(dot)ring(dot,4,colors.contact);
 }
 c.restore();
 // The coaching marks sit on the cloth, never across rendered ball faces.
 c.save();c.globalCompositeOperation='destination-out';
 for(const {a,r} of cuts){c.beginPath();c.arc(a.x,a.y,r,0,2*Math.PI);c.fill();}
 c.restore();
 for(const points of f.guideLines){const q=points.map(a=>p(a.x,a.y));if(q.every(Boolean))lines.push(q);}
 c.font='700 '+(h<250?10:12)+'px system-ui,sans-serif';c.textBaseline='middle';c.lineJoin='round';c.setLineDash([]);
 for(const [value,a] of text){
  const tw=c.measureText(value).width,hh=h<250?6:8;
  const slots=[];
  for(const radius of [16,27,39,53,68,86])for(const angle of [-.6,.6,-2.5,2.5,0,Math.PI,Math.PI/2,-Math.PI/2]){
   slots.push([Math.cos(angle)*radius-tw/2,Math.sin(angle)*radius]);
  }
  // On the smallest tables a line may be the only thing between the anchor and
  // an open patch. The outlined text stays readable, but never covers a ball.
  place:for(const avoidLines of [true,false])for(const [dx,dy] of slots){
   const x=a.x+dx,y=a.y+dy,r=box(x-2,y-hh,x+tw+2,y+hh);
   if(r.l<4||r.t<4||r.r>w-4||r.b>h-4||reserved.some(q=>overlaps(q,r))||(avoidLines&&lines.some(([a,b])=>lineHits(a,b,r))))continue;
   if(fullCloth&&![[r.l,r.t],[r.r,r.t],[r.r,r.b],[r.l,r.b]].every(([x,y])=>inside({x,y},poly)))continue;
   c.strokeStyle='#071f2f';c.lineWidth=2.6;c.strokeText(value,x,y);c.fillStyle='#f8fcff';c.fillText(value,x,y);
   reserved.push(r);labels++;break place;
  }
 }
 paint.dataset.arrows=arrows;paint.dataset.protractors=protractors;paint.dataset.markers=markers;paint.dataset.labels=labels;
}
root.BilliardsDrillCoach={open,close,draw};
for(const name of ['billiards:2d-render','billiards:3d-render','billiards:table-guides','resize'])root.addEventListener(name,draw);
})(window);
