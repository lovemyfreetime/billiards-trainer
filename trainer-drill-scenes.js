(function(root){
'use strict';
// Each corner list is in canonical Trainer order: (0,0), (L,0), (L,W), (0,W).
// A photograph can face either end of the table, but must never reflect the
// table. Layout files remain the authority for every ball center.
const scenes={
 pa1us:{art:'stroke-spin',copy:'right',color:'#58dbdc',featured:'pa1us-175',
  corners:[[1007,339],[773,552],[122,501],[648,320]],scale:1672,fullField:true},
 pa2us:{art:'rail-escape',copy:'left',color:'#b292ff',featured:'pa2us-1',corners:[[312,75],[484,164],[290,193],[188,87]]},
 pusc:{art:'closing-runouts',copy:'below',color:'#61d895',featured:'pusc-435',corners:[[116,30.8],[412,30.8],[440,134.6],[88,134.6]]},
 papus:{art:'pocket-lines',copy:'left',color:'#78aeff',featured:'papus-1',corners:[[409,94],[462,194],[215,194],[258,94]]},
 p120ts:{art:'flash-flair',copy:'above',color:'#ff9c88',featured:'p120ts-121',corners:[[96,130],[434,130],[463,211],[58,209]]},
 pats:{art:'level-up',copy:'right',color:'#ffc971',featured:'pats-50',
  corners:[[705,258],[858,627],[162,627],[278,258]],scale:1672,fullField:true}
};
// Source quadrilaterals document the room landmarks. Inset them to the
// felt side of the photographed cushion faces, which have visible depth.
const order=Object.keys(scenes);
const noseInset={pa1us:15,pa2us:15,pusc:6,papus:15,p120ts:10,pats:19};
for(const key of order){
 const scene=scenes[key],d=noseInset[key]*(scene.scale||528)/1672;
 scene.corners=insetFelt(scene.corners,d);
}
function insetFelt(corners,pad){
 const lines=corners.map((a,i)=>{
  const b=corners[(i+1)%4],dx=b[0]-a[0],dy=b[1]-a[1],h=Math.hypot(dx,dy);
  const x=-dy/h,y=dx/h;return {x,y,c:x*a[0]+y*a[1]+pad};
 });
 return lines.map((b,i)=>{
  const a=lines[(i+3)%4],d=a.x*b.y-b.x*a.y;
  return [(a.c*b.y-b.c*a.y)/d,(a.x*b.c-b.x*a.c)/d];
 });
}
const rootPath='./guide/drill-scenes/';
const scenePath=key=>rootPath+scenes[key].art+'.webp';
const hubArt=rootPath+'learning-hub.webp';
const wrap=(i,n)=>n?((i%n)+n)%n:0;
const moveCategory=(key,step)=>order[wrap(order.indexOf(key)+step,order.length)];
function swipeCommand(dx,dy,width,height,allowCategory=true){
 const x=Math.abs(dx),y=Math.abs(dy);
 const tx=Math.max(35,Math.min(78,width*.055)),ty=Math.max(35,Math.min(65,height*.12));
 if(x>=tx&&x>=y*1.35)return {axis:'lesson',step:dx<0?1:-1};
 if(allowCategory&&y>=ty&&y>=x*1.35)return {axis:'category',step:dy<0?1:-1};
 return null;
}
function plane([a,b,c,d]){
 const x1=b[0]-c[0],x2=d[0]-c[0],x3=a[0]-b[0]+c[0]-d[0];
 const y1=b[1]-c[1],y2=d[1]-c[1],y3=a[1]-b[1]+c[1]-d[1],det=x1*y2-x2*y1;
 const g=(x3*y2-x2*y3)/det,h=(x1*y3-x3*y1)/det;
 return (u,v)=>{const w=1+g*u+h*v;return [(a[0]+(b[0]*(1+g)-a[0])*u+(d[0]*(1+h)-a[0])*v)/w,
  (a[1]+(b[1]*(1+g)-a[1])*u+(d[1]*(1+h)-a[1])*v)/w];};
}
// Measured on each room's rail-cap plane at a 1366 px reference width.
// Axis 0 is the far rail, then right, near, and left. A side-pocket
// transverse coordinate fixes the vanishing ratio on each long rail.
const railRegistration={
 pa1us:{axes:[[611,249,746,257],[831.6,283.6,700.1,409.4],[207.3,427.5,470.1,450.1],[178.8,360.1,470.3,261.5]],middles:[null,[752,346],null,[365,295]],old:[
  [[612,249,6,2.5],[678,253,6,2.5],[746,257,6,2.5]],
  [[832,284,5,3],[814,300,5,3],[792,320,5,3],[733,377,6,4],[700,409,6,4]],
  [[207,427,8,4],[335,438,8,4],[470,450,8,4]],
  [[179,360,8,3],[244,337,7,3],[271,327,7,3],[306,314,6,3],[333,301,8.5,4],[428,275,7,3],[470,262,6,3]]
 ]},
 pa2us:{axes:[[485,203,807,178],[851,193,1118,339],[933,498,1134,467],[494,242,618,386]],middles:[null,[992,279],null,[571,322]],old:[
  [[591,192,8,2.5],[696,183,9,2.4],[730,183,5,2]],
  [[851,193,4,2.5],[867,202,4,2.5],[889,213,8,4.8],[910,226,8,4.8],[946,245,8,4],[1117,339,11,6]],
  [[927,499,6,3],[940,497,6,3],[1128,469,6,3],[1140,466,6,3]],
  [[495,242,5,5],[522,274,6,6],[617,386,8,8]]
 ]},
 pusc:{axes:[[289,44,1076,44],[1116.4,121.9,1160.2,271.4],[202,383,1168,383],[250.2,121.5,205.4,271.5]],middles:[[684,44],null,[684,383],null],old:[
  [410,501,591,780,870,960].map(x=>[x,44,6,5]),
  [[1116,122,7,6],[1137,193,7,7],[1160,271,7,7]],
  [345,459,573,804,918,1032].map(x=>[x,383,7,7]),
  [[250,121,7,6],[228,193,7,7],[205,272,7,7]]
 ]},
 papus:{axes:[[674,229,1050,229],[1089.4,261.1,1192.9,438.2],[536,520,1217,520],[643.8,261.1,547.4,438.3]],middles:[null,[1127,340],null,[608,340]],old:[
  [[806,229,5,2.5],[938,229,5,2.5]],
  [[1089,261,5,3],[1112,299,6,3],[1163,387,7,4],[1193,438,7,4]],
  [[748,520,9,5],[996,520,9,5]],
  [[644,261,5,3],[622,299,6,3],[575,387,7,4],[547,438,7,4]]
 ]},
 p120ts:{axes:[[224,313,1130,313],[1214,425,1269,541],[109,566,1257,566],[150,425,99,539]],middles:[[682,313],null,[683,566],null],old:[
  [[461,313,7,4],[902,313,7,4]],
  [[1214,425,10,4],[1189,378,4,2]],
  [[391,565,8,6],[973,565,8,6]],
  [[150,425,10,4],[138,454,4,2],[172,382,4,2]]
 ]},
 pats:{axes:[[222,196,575,196],[609.5,232.3,705.7,456.4],[137,520,698,520],[197,238.5,126.9,454.2]],middles:[null,[639,313],null,[180,312]],old:[
  [[326,196,4,2],[405,195,4,2],[479,196,4,2]],
  [[606,224,4,2],[610,232,4,2.4],[614,243,4,2.4],[619,251,4,2.4],[625,268,4,2.4],[632,282,4,2.4],[655,335,4,2.4],[663,350,4,2.4],[673,375,5,2.5],[680,394,5,2.5],[689,414,5,2.5],[706,456,5,4]],
  [[287,520,6,4],[418,520,6,4],[554,520,6,4]],
  [[202,229,4,2],[197,239,4,2],[192,255,4,2],[183,277,4,2],[164,338,4,2.5],[158,356,4,2.5],[145,396,4,2.5],[137,424,4,2.5],[129,444,5,3],[127,454,5,3]]
 ]}
};
const railWidth=1366;
function crossing([x,y,X,Y],[a,b,A,B]){
 const dx=X-x,dy=Y-y,ex=A-a,ey=B-b,t=((a-x)*ey-(b-y)*ex)/(dx*ey-dy*ex);
 return [x+dx*t,y+dy*t];
}
function railSights(key,width){
 const {axes,middles}=railRegistration[key],corners=axes.map((p,i)=>crossing(axes[(i+3)%4],p)),scale=width/railWidth;
 const project=plane(corners),uv=[t=>[t,0],t=>[1,t],t=>[1-t,1],t=>[0,1-t]];
 const geometry=typeof module==='object'&&module.exports?require('./trainer-table-construction.js'):root.BilliardsTableConstruction;
 return axes.flatMap((_,edge)=>{
  const mid=middles[edge],long=!!mid,a=corners[edge],b=corners[(edge+1)%4],dx=b[0]-a[0],dy=b[1]-a[1],span=Math.hypot(dx,dy);
  const skew=mid?((mid[0]-a[0])*dx+(mid[1]-a[1])*dy)/(span*span):.5;
  const k=(1-skew)/skew;
  const at=t=>{
   if(!long)return project(...uv[edge](t));
   const u=t/(k+(1-k)*t);return [a[0]+dx*u,a[1]+dy*u];
  };
  return geometry.sightStations(long).map(t=>{
   const p=at(t),q=at(t+.02),d=Math.hypot(q[0]-p[0],q[1]-p[1]);
   const along=Math.max(2.1,Math.min(5.1,d*(long?.37:.33)));
   const across=along*(Math.abs(dy)>Math.abs(dx)*.55?.69:.54);
   return {edge,t,center:p.map(v=>v*scale),
    points:[[p[0]+dx/span*along,p[1]+dy/span*along],[p[0]-dy/span*across,p[1]+dx/span*across],
     [p[0]-dx/span*along,p[1]-dy/span*along],[p[0]+dy/span*across,p[1]-dx/span*across]].map(xy=>xy.map(v=>v*scale))};
  });
 });
}
const cleanScenes=new Map();
function railArt(img,key){
 if(!root.document)return img;
 if(cleanScenes.has(key))return cleanScenes.get(key);
 const canvas=document.createElement('canvas'),tile=document.createElement('canvas');
 canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
 const scale=canvas.width/railWidth,ctx=canvas.getContext('2d');
 ctx.drawImage(img,0,0);
 // Sample the wood only a few pixels along the same cap grain. The patch
 // fades to zero at the edge, preserving the rest of the room photograph.
 const {axes,old}=railRegistration[key],raw=ctx.getImageData(0,0,canvas.width,canvas.height).data;
 const luminance=(x,y)=>{
  const i=4*(Math.round(y*scale)*canvas.width+Math.round(x*scale));
  return raw[i]*.22+raw[i+1]*.69+raw[i+2]*.09;
 };
 for(const [i,row] of old.entries()){
  const [a,b,A,B]=axes[i],len=Math.hypot(A-a,B-b),ux=(A-a)/len,uy=(B-b)/len;
  for(const [x,y,rx,ry] of row){
   const pad=1.8,ex=rx+pad,ey=ry+pad;
   const isInlay=(x,y,pad=0)=>row.some(([a,b,r,s])=>Math.hypot((a-x)/(r+pad),(b-y)/(s+pad))<1.1);
   const at=(n,k=0)=>[x+ux*n-uy*k,y+uy*n+ux*k];
   const neighbors=[-17,-14,-11,-8,-5,5,8,11,14,17].flatMap(n=>[-1,0,1].map(k=>at(n,k)))
    .filter(([x,y])=>!isInlay(x,y,1)).map(([x,y])=>luminance(x,y)).filter(Number.isFinite).sort((a,b)=>a-b);
   const tone=neighbors[Math.floor(neighbors.length/2)]??luminance(...at(rx+10));
   // Avoid dark pocket openings and nearby bright inlays when choosing the
   // piece of adjacent rail. Score an area rather than just its center.
   const candidates=[7,-7,10,-10,13,-13,16,-16,20,-20,25,-25,31,-31,39,-39];
   const ranked=candidates.map(d=>{
    const n=Math.sign(d)*(Math.abs(d)+rx),[cx,cy]=at(n);
    if(cx-ex<1||cy-ey<1||(cx+ex)*scale>=canvas.width||(cy+ey)*scale>=canvas.height)
     return {n,cost:Infinity};
    let cost=Math.abs(n)*.21;
    for(const i of [-.62,0,.62])for(const j of [-.65,0,.65]){
     const px=cx+ex*i,py=cy+ey*j,d=luminance(px,py)-tone;
     cost+=Math.abs(d)/6+(d<Math.min(-16,-tone*.26)?12:0)+(d>29?9:0)+(isInlay(px,py,1.8)?24:0);
    }
    return {n,cost};
   }).sort((a,b)=>a.cost-b.cost);
   const shift=ranked[0]?.n||rx+11;
   tile.width=Math.ceil(2*ex*scale);tile.height=Math.ceil(2*ey*scale);
   const temp=tile.getContext('2d'),tw=tile.width,th=tile.height;
   const left=(x-ex)*scale,top=(y-ey)*scale;
   temp.drawImage(img,left+ux*shift*scale,top+uy*shift*scale,tw,th,0,0,tw,th);
   temp.globalCompositeOperation='destination-in';
   temp.translate(tw/2,th/2);temp.scale(tw/2,th/2);
   const feather=temp.createRadialGradient(0,0,.58,0,0,1);
   feather.addColorStop(0,'#000');feather.addColorStop(.78,'#000');feather.addColorStop(1,'#0000');
   temp.fillStyle=feather;temp.fillRect(-1,-1,2,2);
   ctx.drawImage(tile,left,top);
  }
 }
 for(const {points} of railSights(key,canvas.width)){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
  ctx.lineWidth=.54*scale;ctx.strokeStyle='#331f168c';ctx.stroke();
  ctx.fillStyle=key==='pa1us'||key==='pats'?'#eee1b9':'#eee8d4';ctx.fill();
 }
 cleanScenes.set(key,canvas);return canvas;
}

function sprites(layout,key,width,height){
 const scene=scenes[key],scale=width/(scene.scale||528);
 const corners=scene.corners.map(p=>p.map(x=>x*scale));
 const project=plane(corners);
 const mid=corners.reduce(([x,y],p)=>[x+p[0]/4,y+p[1]/4],[0,0]);
 const edges=corners.map((a,i)=>{
  const b=corners[(i+1)%4],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);
  const sign=Math.sign((mid[0]-a[0])*-dy+(mid[1]-a[1])*dx);
  return {a,nx:-dy/d*sign,ny:dx/d*sign};
 });
 // The calibrated 2:1 cloth plane supplies local pixels per physical unit.
 // A sphere stays round. Estimate its apparent radius from the strongest
 // direction of the local projection, not the area of a flat felt disk.
 const ru=layout.ballR/layout.tableL,rv=layout.ballR/layout.tableW;
 const unit=width/1672,inset=.75*unit;
 const stamps=layout.balls.map(b=>{
  const u=b.x/layout.tableL,v=b.y/layout.tableW;
  const [x,y]=project(u,v);
  const [a1,a2]=project(u+ru,v),[a3,a4]=project(u-ru,v);
  const [b1,b2]=project(u,v+rv),[b3,b4]=project(u,v-rv);
  const ux=(a1-a3)*.5,uy=(a2-a4)*.5,vx=(b1-b3)*.5,vy=(b2-b4)*.5;
  const aa=ux*ux+uy*uy,bb=vx*vx+vy*vy,ab=ux*vx+uy*vy;
  const idealRadius=Math.sqrt((aa+bb+Math.hypot(aa-bb,2*ab))*.5);
  return {b,x,y,gx:x,ground:y,idealRadius};
 });
 const edgeGap=p=>Math.min(p.x,width-p.x,p.y,height-p.y,
  ...edges.map(({a,nx,ny})=>(p.x-a[0])*nx+(p.y-a[1])*ny));
 // Fit full-size silhouettes first. Only crowded previews get a larger
 // screen-space allowance. The projected contact points never change.
 const hasSpace=()=>stamps.every((p,i)=>edgeGap(p)>=p.idealRadius+inset-.006*unit&&
  stamps.slice(0,i).every(q=>Math.hypot(p.x-q.x,p.y-q.y)>=p.idealRadius+q.idealRadius+inset-.006*unit));
 for(const limit of [24,32,45]){
  if(hasSpace())break;
  for(const p of stamps){p.x=p.gx;p.y=p.ground;}
  const maxNudge=limit*unit;
  for(let pass=0;pass<100;pass++){
   let max=0;
   for(const p of stamps)for(const {a,nx,ny} of edges){
    const push=p.idealRadius+inset-((p.x-a[0])*nx+(p.y-a[1])*ny);
    if(push>0){p.x+=nx*push;p.y+=ny*push;max=Math.max(max,push);}
   }
   for(const [i,p] of stamps.entries())for(let j=0;j<i;j++){
    const q=stamps[j];
    let dx=p.x-q.x,dy=p.y-q.y,len=Math.hypot(dx,dy);
    const push=(p.idealRadius+q.idealRadius+inset-len)*.5;
    if(push<=0)continue;
    if(len<1e-8){dx=p.gx-q.gx;dy=p.ground-q.ground;len=Math.hypot(dx,dy)||1;}
    const x=dx/len*push,y=dy/len*push;
    p.x+=x;p.y+=y;q.x-=x;q.y-=y;max=Math.max(max,push);
   }
   for(const p of stamps){
    const dx=p.x-p.gx,dy=p.y-p.ground,drift=Math.hypot(dx,dy);
    if(drift>maxNudge){p.x=p.gx+dx*maxNudge/drift;p.y=p.ground+dy*maxNudge/drift;}
   }
   if(max<.00001*unit)break;
  }
 }
 for(const p of stamps){
  p.nominal=Math.min(p.idealRadius,edgeGap(p)-inset);
 }
 return stamps.map((p,i)=>{
  let r=p.nominal;
  for(const [j,q] of stamps.entries()){
   if(i===j)continue;
   const spacing=Math.hypot(p.x-q.x,p.y-q.y)-inset;
   const sum=p.nominal+q.nominal;
   if(sum>0&&spacing<sum)r=Math.min(r,p.nominal*Math.max(0,spacing)/sum);
  }
  return {b:p.b,x:p.x,y:p.y,gx:p.gx,ground:p.ground,r,idealRadius:p.idealRadius,visible:r>0};
 }).sort((a,b)=>a.y-b.y);
}
const images=new Map();
function loadArt(key){
 if(!images.has(key)){
  const img=new Image();img.src=scenePath(key);
  images.set(key,img.decode().then(()=>img).catch(error=>{images.delete(key);throw error;}));
 }
 return images.get(key);
}
async function renderScene(canvas,layout,key,ballArt){
 const img=await loadArt(key);
 canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
 const ctx=canvas.getContext('2d');ctx.drawImage(railArt(img,key),0,0);canvas.dataset.scene=key;canvas.dataset.railSights='18';
 if(!layout){canvas.dataset.ballCount='0';return {clipped:0};}
 const balls=sprites(layout,key,canvas.width,canvas.height);
 for(const {b,x,y,r,visible}of balls){
  if(!visible)continue;
  ctx.fillStyle='rgba(0,0,0,.22)';ctx.beginPath();ctx.ellipse(x,y+r*.60,r*.63,r*.20,0,0,Math.PI*2);ctx.fill();
  const stamp=ballArt?.image(b.id,layout.ballSet);
  if(stamp)ctx.drawImage(stamp,x-r/.92,y-r/.92,r*2/.92,r*2/.92);
 }
 const clipped=balls.filter(b=>!b.visible).length;
 canvas.dataset.ballCount=String(balls.length-clipped);canvas.dataset.scene=key;
 return {clipped};
}
const api={scenes,order,wrap,moveCategory,swipeCommand,plane,sprites,railSights,renderScene,scenePath,hubArt};
if(typeof module==='object'&&module.exports)module.exports=api;else root.BilliardsDrillScenes=api;
})(typeof window!=='undefined'?window:globalThis);
