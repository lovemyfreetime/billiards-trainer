(function(root){
'use strict';
const colors={route:'#69f2dc',target:'#ffd067',leave:'#d5a9ff',contact:'#ff9a89',rail:'#85b9ff'};
const stage=document.getElementById('stageWrap');
if(!stage)return;
let lesson,layout,hidden=false,expanded=false,layer,paint,bar,toggle,card,headline,metrics,details,tip,focus,meter,more,barRead,nextPosition,nextStart,startIndex=0,startCount=0;
let signature='';
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt)n.textContent=txt;return n;};
function build(){
 if(layer)return;
 layer=el('div','drillCoachLayer');
 layer.hidden=true;
 paint=el('canvas','drillCoachMarks');paint.setAttribute('aria-hidden','true');
 bar=el('div','drillCoachBar');
 headline=el('span','drillCoachTitle');
 toggle=el('button','drillCoachToggle');toggle.type='button';toggle.setAttribute('aria-controls','drillCoachReadout');
 toggle.onclick=()=>{hidden=!hidden;draw();};
 nextPosition=el('button','drillCoachToggle drillCoachNext');nextPosition.type='button';
 nextPosition.onclick=()=>{
  const index=(startIndex+1)%startCount;
  if(!nextStart||root.billiardsTourBridge?.snapshot().busy)return;
  const next=nextStart(index);
  if(next){lesson=next.lesson;layout=next.layout;startIndex=index;draw();}
 };
 barRead=el('button','drillCoachToggle','Read');barRead.type='button';barRead.setAttribute('aria-label','Read lesson coaching');
 barRead.onclick=()=>{expanded=true;draw();};barRead.hidden=true;
 bar.append(headline,nextPosition,barRead,toggle);
 card=el('section','drillCoachReadout');card.id='drillCoachReadout';card.setAttribute('aria-label','Lesson coaching');
 focus=el('p','drillCoachFocus');
 metrics=el('span','drillCoachMetrics');
 tip=el('canvas','drillCoachTip');tip.width=80;tip.height=80;tip.setAttribute('role','img');
 const state=el('div','drillCoachShot');state.append(tip,metrics);
 meter=el('p','drillCoachDifficulty');
 more=el('button','drillCoachMore','Read lesson');more.type='button';
 more.setAttribute('aria-controls','drillCoachDetails');
 more.onclick=()=>{expanded=!expanded;draw();};
 details=el('div','drillCoachDetails');details.id='drillCoachDetails';details.setAttribute('tabindex','0');
 card.append(focus,state,meter,more,details);
 layer.append(paint,bar,card);stage.append(layer);
}
function open(coach,initial,positions={}){
 build();lesson=coach;layout=initial;hidden=false;expanded=false;signature='';
 nextStart=positions.load;startIndex=positions.index||0;startCount=positions.count||0;
 headline.textContent='#'+coach.number+' · '+coach.title;
 focus.textContent=coach.focus;
 const rows=[['What',coach.what],['How',coach.how],['Why',coach.why],['Try this',coach.hint],...(coach.seed?[['Starting stroke',coach.seed]]:[])];
 details.replaceChildren(...rows.map(([title,copy])=>{const row=el('p');row.append(el('b','',title+' · '),document.createTextNode(copy));return row;}));
 meter.replaceChildren();
 meter.hidden=!Number.isFinite(coach.difficulty);
 if(!meter.hidden){
  const gauge=el('meter');gauge.max=10;gauge.min=0;gauge.value=coach.difficulty;gauge.setAttribute('aria-label','Estimated lesson difficulty');
  meter.append(document.createTextNode('Difficulty '+coach.difficulty.toFixed(1)+'/10'),gauge);
 }
 draw();
}
function close(){lesson=null;layout=null;if(layer)layer.hidden=true;}
function chipText(f){
 const offset=(n,positive,negative,zero)=>n>.005?Math.round(n*100)+'% '+positive:n<-.005?Math.round(-n*100)+'% '+negative:zero;
 return 'Live '+f.speed.toFixed(2)+' m/s · '+offset(f.tip.follow,'follow','draw','level')+' · '+offset(f.tip.side,'right','left','no side');
}
function updateTip(f){
 const next=chipText(f);
 if(signature===next)return;
 signature=next;metrics.textContent=next;tip.setAttribute('aria-label','Current cue-tip position. '+next);
 const c=tip.getContext('2d'),{sideR,followR}=f.tip;
 c.clearRect(0,0,80,80);c.fillStyle='#f3fafd';c.beginPath();c.arc(40,40,35,0,2*Math.PI);c.fill();
 c.strokeStyle='#77939e';c.lineWidth=1.5;c.beginPath();c.moveTo(10,40);c.lineTo(70,40);c.moveTo(40,10);c.lineTo(40,70);c.stroke();
 c.fillStyle='#ac266e';c.beginPath();c.arc(40+35*sideR,40-35*followR,6,0,2*Math.PI);c.fill();
}
const rect=(l,t,r,b)=>({l,t,r,b});
const overlaps=(a,b,p=0)=>a.l<b.r+p&&a.r>b.l-p&&a.t<b.b+p&&a.b>b.t-p;
function screen(r,s){return rect(r.left-s.left,r.top-s.top,r.right-s.left,r.bottom-s.top);}
function onCloth(p,poly){
 const sides=poly.map((a,i)=>{const b=poly[(i+1)%poly.length];return (b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);});
 return !sides.some(x=>x<-1)||!sides.some(x=>x>1);
}
function lineHitsBox(a,b,box){
 let lo=0,hi=1;
 for(const [key,min,max] of [['x',box.l,box.r],['y',box.t,box.b]]){
  const d=b[key]-a[key];
  if(Math.abs(d)<.001){if(a[key]<min||a[key]>max)return false;continue;}
  const p=(min-a[key])/d,q=(max-a[key])/d;
  lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));
  if(lo>hi)return false;
 }
 return true;
}
function place(bounds,poly,reserved,segments){
 const left=Math.max(8,Math.min(...poly.map(p=>p.x))),right=Math.min(bounds.width-8,Math.max(...poly.map(p=>p.x)));
 const top=Math.max(8,Math.min(...poly.map(p=>p.y))),bottom=Math.min(bounds.height-8,Math.max(...poly.map(p=>p.y)));
 const w=card.offsetWidth,h=card.offsetHeight;
 function test(x,y,cloth,avoidLines){
  if(x<8||x+w>bounds.width-8||y<5||y+h>bounds.height-6)return false;
  const box=rect(x,y,x+w,y+h);
  if(cloth&&![[box.l,box.t],[box.r,box.t],[box.r,box.b],[box.l,box.b]].every(([x,y])=>onCloth({x,y},poly)))return false;
  if(reserved.some(r=>overlaps(box,r,8)))return false;
  return !avoidLines||!segments.some(([a,b])=>lineHitsBox(a,b,box));
 }
 for(const cloth of [true,false]){
  const xs=cloth?[right-w-14,left+14,(left+right-w)/2,right-w-44,left+44]:[bounds.width-w-12,12,(bounds.width-w)/2];
  const from=cloth?top+10:8,to=cloth?bottom-h-10:bounds.height-h-6;
  for(const y of [from,to,...Array.from({length:8},(_,i)=>from+(to-from)*(i+1)/9)])for(const x of xs){
   if(test(x,y,cloth,true)){card.style.left=x+'px';card.style.top=y+'px';return true;}
  }
 }
 // If the entire table is busy, keep the view playable and leave only the small toggle.
 return false;
}
function draw(){
 if(!lesson||!layer)return;
 const f=root.billiardsTourBridge?.lessonFrame?.();
 if(!f||!f.showTable||f.name!==layout.name){close();return;}
 layer.hidden=false;paint.hidden=hidden||f.busy;card.hidden=hidden||f.busy;
 toggle.textContent=hidden?'Show coaching':'Hide coaching';toggle.setAttribute('aria-expanded',String(!hidden));
 nextPosition.hidden=startCount<2;nextPosition.disabled=f.busy;
 if(!nextPosition.hidden){
  nextPosition.textContent='Position '+(startIndex+1)+' / '+startCount+' ›';
  nextPosition.setAttribute('aria-label','Position '+(startIndex+1)+' of '+startCount+'. Load next starting position');
 }
 if(hidden||f.busy){barRead.hidden=true;return;}
 const w=stage.clientWidth,h=stage.clientHeight,s=stage.getBoundingClientRect();
 if(w<120||h<65)return;
 const three=root.Billiards3D?.active,frame=root.billiardsTourBridge.annotationFrame();
 const p=(x,y,z=0)=>{
  if(three){const v=root.Billiards3D.project({x,y},z);return v&&v.visible?{x:v.x-s.left,y:v.y-s.top}:null;}
  return frame.map({x:x/f.L,y:y/f.W});
 };
 const px=(q)=>p(q[0]*f.L,q[1]*f.W);
 const poly=[[0,0],[1,0],[1,1],[0,1]].map(px);
 if(poly.some(x=>!x)){card.hidden=!expanded;paint.hidden=true;barRead.hidden=expanded;card.classList.toggle('drillCoachReadMode',expanded);details.hidden=!expanded;updateTip(f);return;}
 const dpr=Math.min(2,root.devicePixelRatio||1);
 if(paint.width!==Math.round(w*dpr)||paint.height!==Math.round(h*dpr)){paint.width=Math.round(w*dpr);paint.height=Math.round(h*dpr);}
 const c=paint.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
 const reserved=[],segments=[],cuts=[];
 for(const b of f.balls){
  const point=p(b.x,b.y,f.R),edgeX=p(b.x+f.R,b.y,f.R),edgeY=p(b.x,b.y+f.R,f.R);
  if(!point)continue;
  const q=[edgeX,edgeY].filter(Boolean),r=Math.max(8,...q.map(v=>Math.hypot(v.x-point.x,v.y-point.y)))+3;
  reserved.push(rect(point.x-r,point.y-r,point.x+r,point.y+r));cuts.push({point,r});
 }
 for(const pocket of [[0,0],[.5,0],[1,0],[1,1],[.5,1],[0,1]].map(px)){
  if(pocket)reserved.push(rect(pocket.x-15,pocket.y-15,pocket.x+15,pocket.y+15));
 }
 const originalCue=layout.balls.find(b=>b.id===0),cb=f.balls.find(b=>b.id===0);
 const sameStart=cb&&originalCue&&layout.balls.every(a=>f.balls.some(b=>a.id===b.id&&Math.hypot(a.x-b.x,a.y-b.y)<f.R*.5));
 const chain=(p,closePath=false)=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y));if(closePath)c.closePath();};
 c.save();chain(poly,true);c.clip();
 for(const g of lesson.guides){
  if(!sameStart&&g.role!=='leave')continue;
  let pts=g.points.map(px);if(pts.some(q=>!q))continue;
  const color=colors[g.role]||colors.route;c.strokeStyle=color;c.fillStyle=color;c.lineWidth=1.8;c.lineJoin='round';c.lineCap='round';
  c.setLineDash(g.shape==='arrow'?[6,5]:[]);
  if(g.shape==='circle'){
   const a=pts[0],edge=px([g.points[0][0]+g.radius,g.points[0][1]]),r=edge?Math.max(4,Math.hypot(a.x-edge.x,a.y-edge.y)):5;
   c.beginPath();c.arc(a.x,a.y,r,0,2*Math.PI);c.stroke();
  }else{
   if(g.shape==='square'){
    const [[x,y],[u,v]]=g.points;pts=[[x,y],[u,y],[u,v],[x,v]].map(px);if(pts.some(q=>!q))continue;
   }
   const filled=g.shape==='zone'||g.shape==='square';
   chain(pts,filled);
   if(filled){
    c.globalAlpha=.17;c.fill();c.globalAlpha=1;
    reserved.push(rect(Math.min(...pts.map(q=>q.x)),Math.min(...pts.map(q=>q.y)),Math.max(...pts.map(q=>q.x)),Math.max(...pts.map(q=>q.y))));
   }
   c.stroke();
   for(let i=1;i<pts.length;i++)segments.push([pts[i-1],pts[i]]);
   if(g.shape==='arrow'&&pts.length>1){
    const a=pts.at(-2),b=pts.at(-1),angle=Math.atan2(b.y-a.y,b.x-a.x),r=9;
    c.setLineDash([]);chain([b,{x:b.x-r*Math.cos(angle-.43),y:b.y-r*Math.sin(angle-.43)},{x:b.x-r*Math.cos(angle+.43),y:b.y-r*Math.sin(angle+.43)}],true);c.fill();
   }
  }
 }
 c.restore();
 // Resize and position the overlay independently of native controls and render it behind ball silhouettes.
 c.save();c.globalCompositeOperation='destination-out';
 for(const {point,r} of cuts){c.beginPath();c.arc(point.x,point.y,r,0,2*Math.PI);c.fill();}
 c.restore();
 if(f.hit){
  const a=p(f.hit.cuePos.x,f.hit.cuePos.y,f.R);
  if(a)reserved.push(rect(a.x-95,a.y-65,a.x+95,a.y+65));
 }
 for(const points of f.guideLines){const q=points.map(a=>p(a.x,a.y));if(q.every(Boolean))segments.push(q);}
 for(const path of f.paths)for(let i=1;i<path.length;i++){const a=p(path[i-1].x,path[i-1].y),b=p(path[i].x,path[i].y);if(a&&b)segments.push([a,b]);}
 for(const n of stage.querySelectorAll('button,input,#phoneTip1,#phoneTip2,.tableSpeedControl,.miniSpinControl')){
  if(card.contains(n)||bar.contains(n)||!n.getClientRects().length||getComputedStyle(n).visibility!=='visible')continue;
  reserved.push(screen(n.getBoundingClientRect(),s));
 }
 reserved.push(screen(bar.getBoundingClientRect(),s));
 card.classList.remove('drillCoachReadMode');
 details.hidden=!expanded;more.textContent=expanded?'Close lesson text':'Read lesson';more.setAttribute('aria-expanded',String(expanded));
 updateTip(f);
 card.hidden=!place(s,poly,reserved,segments);
 barRead.hidden=!card.hidden||expanded;
 if(card.hidden&&expanded){
  // Requested reading can move to a compact tray. It does not change guide or ball state.
  card.classList.add('drillCoachReadMode');card.hidden=false;
 }else card.classList.remove('drillCoachReadMode');
}
root.BilliardsDrillCoach={open,close,draw};
for(const name of ['billiards:2d-render','billiards:3d-render','resize'])root.addEventListener(name,draw);
})(window);
