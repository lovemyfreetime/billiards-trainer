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
 // The image is an illustration, not a second set of ball positions.
 // Project the exact loaded centers. Use the local projected area for size,
 // not the longer axis of an ellipse, which overpaints on shallow cameras.
 // A compact readability floor prevents tiny dots at the back of the room.
 // Apply that inset in image space only. Physical coordinates never move.
 const ru=layout.ballR/layout.tableL,rv=layout.ballR/layout.tableW;
 const inset=Math.max(.5,width/1672*.75),minimum=width/1672*6.7;
 const stamps=layout.balls.map(b=>{
  const u=b.x/layout.tableL,v=b.y/layout.tableW;
  const [x,y]=project(u,v);
  const [a1,a2]=project(u+ru,v),[a3,a4]=project(u-ru,v);
  const [b1,b2]=project(u,v+rv),[b3,b4]=project(u,v-rv);
  const local=Math.sqrt(Math.abs((a1-a3)*(b2-b4)-(a2-a4)*(b1-b3)))/2;
  return {b,x,y,gx:x,ground:y,local};
 });
 // Most centers need no adjustment. On a severely foreshortened edge,
 // keep a small readable ball instead of letting it disappear or stacking
 // it on a neighbor. Projected separation changes by only a few pixels.
 for(let pass=0;pass<28;pass++){
  let max=0;
  for(const p of stamps)for(const {a,nx,ny} of edges){
   const push=minimum+inset-((p.x-a[0])*nx+(p.y-a[1])*ny);
   if(push>0){p.x+=nx*push;p.y+=ny*push;max=Math.max(max,push);}
  }
  for(const [i,p] of stamps.entries())for(let j=0;j<i;j++){
   const q=stamps[j],dx=p.x-q.x,dy=p.y-q.y,len=Math.hypot(dx,dy),push=(2*minimum+inset-len)/2;
   if(push<=0||len<1e-8)continue;
   const x=dx/len*push,y=dy/len*push;
   p.x+=x;p.y+=y;q.x-=x;q.y-=y;max=Math.max(max,push);
  }
  if(max<.001)break;
 }
 for(const p of stamps){
  const {x,y}=p,edge=Math.min(...edges.map(({a,nx,ny})=>(x-a[0])*nx+(y-a[1])*ny));
  p.nominal=Math.min(Math.max(p.local,minimum),edge-inset,x-inset,y-inset,width-x-inset,height-y-inset);
 }
 return stamps.map((p,i)=>{
  let r=p.nominal;
  for(const [j,q] of stamps.entries()){
   if(i===j)continue;
   const spacing=Math.hypot(p.x-q.x,p.y-q.y)-inset;
   const sum=p.nominal+q.nominal;
   if(sum>0&&spacing<sum)r=Math.min(r,p.nominal*Math.max(0,spacing)/sum);
  }
  return {b:p.b,x:p.x,y:p.y,gx:p.gx,ground:p.ground,r,visible:r>0};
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
 const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);canvas.dataset.scene=key;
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
const api={scenes,order,wrap,moveCategory,swipeCommand,plane,sprites,renderScene,scenePath,hubArt};
if(typeof module==='object'&&module.exports)module.exports=api;else root.BilliardsDrillScenes=api;
})(typeof window!=='undefined'?window:globalThis);
