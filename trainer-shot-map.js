/* Capture committed physics trajectories independently of the video recorder. */
(function(root){
 'use strict';
 const CUE='#53f080',WHITE='#f8f7f0',STORE='billiards.trainer.shotMap.v1';
 const POCKETS={TL:'Top left',TM:'Top middle',TR:'Top right',BL:'Bottom left',BM:'Bottom middle',BR:'Bottom right'};

 // Keep starts, finishes and all contact vertices. Simplify only the drawing
 // between them. Distance uses the original 600 Hz center positions in 3D.
 function simplify(points,tolerance=.00015){
  const keep=new Uint8Array(points.length);keep[0]=1;
  const limit=tolerance*tolerance,stack=[];
  let start=0;
  for(let i=1;i<points.length;i++)if(points[i][3]||i===points.length-1){
   keep[i]=1;stack.push([start,i]);start=i;
  }
  while(stack.length){
   const [a,b]=stack.pop(),[x,y]=points[a],dx=points[b][0]-x,dy=points[b][1]-y,dot=dx*dx+dy*dy;
   let far=limit,index=-1;
   for(let i=a+1;i<b;i++){
    const u=points[i][0]-x,v=points[i][1]-y,f=dot?Math.max(0,Math.min(1,(u*dx+v*dy)/dot)):0;
    const d=(u-f*dx)**2+(v-f*dy)**2;
    if(d>far){far=d;index=i;}
   }
   if(index!==-1){
    keep[index]=1;stack.push([a,index],[index,b]);
   }
  }
  return points.filter((_,i)=>keep[i]).map(([x,y])=>[+x.toFixed(5),+y.toFixed(5)]);
 }
 function createTrace(table,balls,set,id){
  const routes=new Map(balls.map(b=>[b.id,{id:b.id,points:[[b.x,b.y,b.z,1]],distance:0,pocket:null}]));
  function point(b,anchor=false){
   const route=routes.get(b.id),last=route.points.at(-1);
   if(b.x===last[0]&&b.y===last[1]&&b.z===last[2]){if(anchor)last[3]=1;return;}
   route.distance+=Math.hypot(b.x-last[0],b.y-last[1],b.z-last[2]);
   route.points.push([b.x,b.y,b.z,anchor?1:0]);
  }
  return {
   point,step(){for(const b of balls)point(b);},
   pocket(b,name){point(b,true);routes.get(b.id).pocket=name;},
   finish(stroke,pocketEvents=[]){
    const pockets=pocketEvents.slice().sort((a,b)=>a.t-b.t).map(({id,pocket})=>({id,pocket}));
    return {session:id,table,set,stroke,pockets,routes:[...routes.values()].filter(r=>r.distance>0||r.pocket)
     .map(({points,...r})=>({...r,points:simplify(points)}))};
   }
  };
 }
 function style(id,set){
  if(id===0)return {color:CUE,stripe:false,label:'Cue ball',mark:'CB'};
  const b=root.BilliardsInternational?.ball(set,id);
  const number=b?.number??id;
  return {color:b?.color||root.BilliardsBallArt?.baseColor(id)||WHITE,stripe:b?.stripe??(id>8&&id<=15),
   label:b?.name?b.name+' ('+number+')':'Ball '+number,mark:String(number)};
 }
 function summary(shots){
  const groups=new Map();let cue=0,object=0,potted=0;
  for(const shot of shots)for(const route of shot.routes){
   const key=shot.set+':'+route.id;
   if(!groups.has(key))groups.set(key,{key,id:route.id,...style(route.id,shot.set),distance:0,pockets:[]});
   const b=groups.get(key);b.distance+=route.distance;
   if(route.id===0)cue+=route.distance;else object+=route.distance;
   if(route.pocket){b.pockets.push(route.pocket);if(route.id!==0)potted++;}
  }
  return {balls:[...groups.values()].sort((a,b)=>a.id-b.id),cue,object,potted};
 }
 function report(shots){
  return shots.flatMap((shot,i)=>{
   const pockets=shot.pockets||shot.routes.filter(r=>r.pocket);
   const percent=(value,positive,negative,neutral)=>{
    const n=Math.round(value*100);return n?(n<0?negative:positive)+' '+Math.abs(n)+'%':neutral;
   };
   const stroke=shot.stroke;
   const settings=stroke?[
    stroke.speed.toFixed(2)+' m/s',
    percent(stroke.follow,'Follow','Draw','Draw / follow 0%'),
    percent(stroke.sideSpin,'Right spin','Left spin','Side spin 0%')
   ].join(' · '):'Stroke settings unavailable';
   const rows=pockets.length?pockets:[{id:null,pocket:null}];
   return rows.map(({id,pocket})=>{
    const b=id===null?null:style(id,shot.set);
    let result=id===null?'No ball pocketed':id===0?'Cue ball scratch':b.label;
    if(pocket)result+=' → '+(POCKETS[pocket]||pocket);
    return {shot:i+1,result,settings,color:b?.color,stripe:b?.stripe};
   });
  });
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={createTrace,style,summary,report};return;}

 const clean=()=>({id:'',active:false,next:1,shots:[],notice:''});
 let session=clean(),dialog,trigger,selected='',shotIndex='all',view='map';
 try{
  const found=JSON.parse(sessionStorage.getItem(STORE)||'null');
  if(found&&Array.isArray(found.shots))session=found;
 }catch{}
 function persist(){
  try{sessionStorage.setItem(STORE,JSON.stringify(session));}catch{}
  refresh();
 }
 function commit(shot){
  if(!shot||!session.active||shot.session!==session.id)return null;
  const previous=session.shots[0]?.table;
  if(previous&&['L','W','R','type'].some(k=>previous[k]!==shot.table[k])){
   session.active=false;session.notice='Session stopped because the table changed.';persist();return null;
  }
  const key=session.id+':'+session.next++;
  session.shots.push({...shot,key});persist();return key;
 }
 function include(key,on){
  if(!session.active||!key)return;
  const shot=session.shots.find(s=>s.key===key);
  if(shot&&!!shot.undone===on){shot.undone=!on;persist();}
 }
 const byId=id=>document.getElementById(id);
 const svgEl=(name,attr={},txt)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [k,v] of Object.entries(attr))n.setAttribute(k,v);if(txt)n.textContent=txt;return n;};
 const ui=(name,txt)=>{const n=document.createElement(name);if(txt)n.textContent=txt;return n;};
 const format=m=>(m/.3048).toFixed(1)+' ft / '+m.toFixed(2)+' m';
 function draw(svg,table,shots,filter){
  const scale=900/table.L,w=900,h=table.W*scale,pad=33;
  svg.setAttribute('viewBox',[-pad,-pad,w+pad*2,h+pad*2].join(' '));
  svg.replaceChildren(svgEl('rect',{x:-pad+3,y:-pad+3,width:w+2*pad-6,height:h+2*pad-6,rx:22,fill:'#243943',stroke:'#587584','stroke-width':2}),
   svgEl('rect',{width:w,height:h,rx:6,fill:'#13505a',stroke:'#30747e','stroke-width':4}));
  const diamond=(x,y)=>svgEl('rect',{x:x-2.7,y:y-2.7,width:5.4,height:5.4,fill:'#a1bbc4',transform:'rotate(45 '+x+' '+y+')'});
  for(let i=1;i<8;i++)if(i!==4||table.pocketless)svg.append(diamond(w*i/8,-16),diamond(w*i/8,h+16));
  for(let i=1;i<4;i++)svg.append(diamond(-16,h*i/4),diamond(w+16,h*i/4));
  if(!table.pocketless){
   for(const y of [0,h])for(const x of [0,w/2,w])svg.append(svgEl('circle',{cx:x,cy:y,r:Math.min(25,(x===w/2?table.sideMouth:table.cornerMouth)*scale*.55),fill:'#091922',stroke:'#4e7380','stroke-width':2}));
  }
  const markers=[];
  const add=(group,points,color,width)=>group.append(svgEl('polyline',{points,fill:'none',stroke:color,
   'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round'}));
  for(const {routes,set} of shots)for(const route of routes){
   if(filter&&filter!==set+':'+route.id)continue;
   const b=style(route.id,set),width=route.id===0?4.7:b.stripe?7:5.5;
   const g=svgEl('g',{'data-ball':route.id});
   g.append(svgEl('title',{},b.label+(route.pocket?' → '+(POCKETS[route.pocket]||route.pocket):'')+' · '+format(route.distance)));
   const points=route.points.map(([x,y])=>(x*scale).toFixed(3)+','+(y*scale).toFixed(3)).join(' ');
   if(route.points.length>1){
    add(g,points,'#09202a',width+2.4);
    add(g,points,b.stripe?WHITE:b.color,width);
    if(b.stripe)add(g,points,b.color,width*.48);
   }
   svg.append(g);
   const [sx,sy]=route.points[0];
   const start=svgEl('circle',{cx:sx*scale,cy:sy*scale,r:route.id===0?3.7:5.5,fill:b.color,stroke:b.stripe?WHITE:'#d8f3f0','stroke-width':1.3});
   markers.push(start);
   if(route.pocket){
    const [x,y]=route.points.at(-1).map(v=>v*scale);
    const mark=svgEl('g',{'data-pocket':route.pocket,'data-ball':route.id});
    mark.append(svgEl('title',{},b.label+(route.id===0?' scratched in ':' pocketed in ')+(POCKETS[route.pocket]||route.pocket)),
     svgEl('circle',{cx:x,cy:y,r:10,fill:'#10222b',stroke:b.stripe?WHITE:b.color,'stroke-width':2.5}),
     svgEl('text',{x,y:y+.5,fill:WHITE,'font-size':9,'font-weight':750,'text-anchor':'middle','dominant-baseline':'central'},b.mark));
    markers.push(mark);
   }
  }
  svg.append(...markers);
 }
 function refresh(){
  if(!dialog?.open)return;
  const bridge=root.billiardsShotMapBridge,run=session.shots.filter(s=>!s.undone),i=Number(shotIndex);
  if(shotIndex!=='all'&&i>=run.length)shotIndex='all';
  const shots=shotIndex==='all'?run:[run[i]],table=shots[0]?.table||bridge.table(),stats=summary(shots);
  if(selected&&!stats.balls.some(b=>b.key===selected))selected='';
  const select=byId('shotMapShot'),ball=byId('shotMapBall'),toggle=byId('shotMapSession');
  select.replaceChildren(new Option('Full session','all'),...run.map((s,i)=>new Option('Shot '+(i+1),i)));
  select.value=shotIndex;select.disabled=!run.length;
  ball.replaceChildren(new Option('All balls',''),...stats.balls.map(b=>new Option(b.label+' · '+format(b.distance),b.key)));
  ball.value=selected;ball.disabled=!stats.balls.length;
  toggle.textContent=session.active?'Stop session':session.shots.length?'Start new session':'Start session';
  toggle.classList.toggle('recording',session.active);toggle.disabled=!!bridge.busy();
  const state=byId('shotMapStatus');
  state.textContent=session.notice||(session.active?'Recording':'Review')+' · '+run.length+' '+(run.length===1?'shot':'shots')+
   (stats.potted?' · '+stats.potted+' pocketed in view':'');
  byId('shotMapTotal').textContent=format(stats.cue+stats.object);
  byId('shotMapCue').textContent=format(stats.cue);
  byId('shotMapObjects').textContent=format(stats.object);
  byId('shotMapNote').textContent=!session.active&&!run.length?'Start a session, then shoot. The map saves only completed shots.':
   !run.length?'Shoot to start tracing. A stopped or replayed shot is not counted.':
   'Dots show starts. Numbered rings show actual pocket entries. Hand placement is not counted.'+
   (!session.active?' Starting a new session replaces this map.':'');
  byId('shotMapDrawing').hidden=view!=='map';
  byId('shotMapReport').hidden=view!=='report';
  byId('shotMapMapView').setAttribute('aria-pressed',String(view==='map'));
  byId('shotMapReportView').setAttribute('aria-pressed',String(view==='report'));
  if(view==='map')draw(byId('shotMapTable'),table,shots,selected);
  else{
   byId('shotMapReportEmpty').hidden=!!run.length;
   byId('shotMapReportLines').replaceChildren(...report(run).map(({shot,result,settings,color,stripe})=>{
    const row=ui('li'),number=ui('span','Shot '+shot),target=ui('strong',result),controls=ui('span',settings);
    number.className='shotMapReportShot';controls.className='shotMapStroke';
    if(color){
     const swatch=ui('span');swatch.className='shotMapSwatch';swatch.setAttribute('aria-hidden','true');
     swatch.style.background=stripe?'linear-gradient(#f8f7f0 27%, '+color+' 27% 73%, #f8f7f0 73%)':color;
     target.prepend(swatch);
    }
    row.append(number,target,controls);
    return row;
   }));
  }
 }
 function mount(){
  dialog=ui('dialog');dialog.id='trainerShotMap';dialog.setAttribute('aria-labelledby','shotMapTitle');
  dialog.innerHTML='<div class="shotMapHeader"><div><h2 id="shotMapTitle">Shot Map</h2><div id="shotMapStatus" role="status"></div></div>'+
   '<div class="shotMapActions"><button id="shotMapSession" type="button"></button><button id="shotMapClose" type="button" aria-label="Close Shot Map" autofocus>Done</button></div></div>'+
   '<div class="shotMapViews" role="group" aria-label="Shot Map view"><button id="shotMapMapView" type="button">Map</button><button id="shotMapReportView" type="button">Runout Report</button></div>'+
   '<div id="shotMapDrawing"><div class="shotMapFilters"><label>Shots <select id="shotMapShot"></select></label><label>Balls <select id="shotMapBall"></select></label></div>'+
   '<svg id="shotMapTable" role="img" aria-label="Overhead map of recorded ball paths"></svg>'+
   '<div class="shotMapStats"><div><span>Total distance</span><strong id="shotMapTotal"></strong></div><div><span>Cue ball</span><strong id="shotMapCue"></strong></div><div><span>Object balls</span><strong id="shotMapObjects"></strong></div></div>'+
   '<div id="shotMapNote"></div></div>'+
   '<section id="shotMapReport" aria-label="Runout Report" hidden><div id="shotMapReportEmpty">Complete a shot to see its stroke settings here.</div><ol id="shotMapReportLines"></ol></section>';
  document.body.append(dialog);
  byId('shotMapClose').onclick=()=>dialog.close();
  byId('shotMapSession').onclick=()=>{
   if(root.billiardsShotMapBridge.busy())return;
   if(session.active){session.active=false;persist();return;}
   session={...clean(),id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),active:true};
   shotIndex='all';selected='';view='map';persist();dialog.close();
  };
  byId('shotMapMapView').onclick=()=>{view='map';refresh();};
  byId('shotMapReportView').onclick=()=>{view='report';refresh();};
  byId('shotMapShot').onchange=e=>{shotIndex=e.target.value;refresh();};
  byId('shotMapBall').onchange=e=>{selected=e.target.value;refresh();};
  dialog.onclose=()=>trigger?.focus({preventScroll:true});
  for(const name of ['billiards:shot-start','billiards:shot-complete'])root.addEventListener(name,refresh);
 }
 root.BilliardsShotMap={
  begin(table,balls,set){return session.active?createTrace(table,balls,set,session.id):null;},
  commit,include,
  open(from){
   if(!root.billiardsShotMapBridge)return;
   if(!dialog)mount();
   if(dialog.open)return;
   trigger=from;dialog.showModal();refresh();
  }
 };
})(typeof window!=='undefined'?window:globalThis);
