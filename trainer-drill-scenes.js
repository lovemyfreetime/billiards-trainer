(function(root){
'use strict';
// The corner landmarks are approximate perspective matches for photographic art.
// Layout files remain the authority for ball coordinates and pocket orientation.
const scenes={
 pa1us:{art:'stroke-spin',copy:'right',color:'#58dbdc',featured:'pa1us-175',
  corners:[[648,320],[122,501],[773,552],[1007,339]],scale:1672,fullField:true},
 pa2us:{art:'rail-escape',copy:'left',color:'#b292ff',featured:'pa2us-1',corners:[[188,87],[290,193],[484,164],[312,75]]},
 pusc:{art:'closing-runouts',copy:'below',color:'#61d895',featured:'pusc-435',corners:[[116,30.8],[412,30.8],[440,134.6],[88,134.6]]},
 papus:{art:'pocket-lines',copy:'left',color:'#78aeff',featured:'papus-1',corners:[[258,94],[215,194],[462,194],[409,94]]},
 p120ts:{art:'flash-flair',copy:'above',color:'#ff9c88',featured:'p120ts-121',corners:[[96,130],[434,130],[463,211],[58,209]]},
 pats:{art:'level-up',copy:'right',color:'#ffc971',featured:'pats-50',
  corners:[[278,258],[162,627],[858,627],[705,258]],scale:1672,fullField:true}
};
const order=Object.keys(scenes);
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
 const project=plane(scene.corners.map(p=>p.map(x=>x*scale)));
 const corners=scene.corners.map(p=>p.map(x=>x*scale));
 const mid=corners.reduce(([x,y],p)=>[x+p[0]/4,y+p[1]/4],[0,0]);
 const edges=corners.map((a,i)=>{
  const b=corners[(i+1)%4],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);
  const sign=Math.sign((mid[0]-a[0])*-dy+(mid[1]-a[1])*dx);
  return {a,nx:-dy/d*sign,ny:dx/d*sign};
 });
 const stamps=layout.balls.map(b=>{
  const u=b.x/layout.tableL,v=b.y/layout.tableW;
  const [gx,ground]=project(u,v),[ax,ay]=project(u+layout.ballR/layout.tableL,v),[bx,by]=project(u,v+layout.ballR/layout.tableW);
  const r=Math.max(width*.0036,Math.hypot(ax-gx,ay-ground),Math.hypot(bx-gx,by-ground));
  let x=gx,y=ground-r*.57;
  // A photo has no depth buffer. Keep the painted sphere clear of the visible
  // cushion edge without changing its logical coordinates or shadow contact.
  for(let pass=0;pass<3;pass++)for(const {a,nx,ny} of edges){
   const short=r+.4-((x-a[0])*nx+(y-a[1])*ny);
   if(short>0){x+=short*nx;y+=short*ny;}
  }
  return {b,x,y,gx,ground,r};
 });
 return stamps.map(p=>({...p,visible:p.r>0&&p.x-p.r>=0&&p.y-p.r>=0&&p.x+p.r<=width&&p.y+p.r<=height}))
  .sort((a,b)=>a.ground-b.ground);
}
// A low camera can make two legal, touching balls mask each other. Detect
// that before painting rather than shrinking either ball or moving its spot.
function crowded(stamps){
 return stamps.some((a,i)=>stamps.slice(0,i).some(b=>Math.hypot(a.x-b.x,a.y-b.y)+.15<a.r+b.r));
}
function needsOverhead(layout,key){
 return crowded(sprites(layout,key,1672,941));
}
function overheadSprites(layout,{x0,x1,y0,y1,width,height}){
 const sx=(x1-x0)/layout.tableL,sy=(y1-y0)/layout.tableW,r=layout.ballR*Math.min(sx,sy);
 return layout.balls.map(b=>{const x=x0+b.x*sx,y=y0+b.y*sy;
  return {b,x,y,r,visible:x-r>=0&&y-r>=0&&x+r<=width&&y+r<=height};
 });
}
async function renderOverhead(canvas,layout,artwork,ballArt){
 const {image,width,height}=artwork;
 if(!image.naturalWidth)await image.decode();
 canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,width,height);
 const balls=overheadSprites(layout,artwork);
 for(const {b,x,y,r} of balls){
  const stamp=ballArt?.image(b.id,layout.ballSet);
  if(stamp&&typeof stamp.decode==='function'&&!stamp.complete)await stamp.decode();
  if(stamp)ctx.drawImage(stamp,x-r/.92,y-r/.92,r*2/.92,r*2/.92);
 }
 canvas.dataset.ballCount=String(balls.length);canvas.dataset.artwork='trainer-overhead';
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
 const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
 if(!layout){canvas.dataset.ballCount='0';return {clipped:0};}
 const balls=sprites(layout,key,canvas.width,canvas.height);
 for(const {b,x,y,gx,ground,r,visible}of balls){
  if(!visible)continue;
  ctx.fillStyle='rgba(0,0,0,.27)';ctx.beginPath();ctx.ellipse(gx+r*.13,ground,r*.84,r*.26,0,0,Math.PI*2);ctx.fill();
  const stamp=ballArt?.image(b.id,layout.ballSet);
  if(stamp)ctx.drawImage(stamp,x-r/.92,y-r/.92,r*2/.92,r*2/.92);
 }
 const clipped=balls.filter(b=>!b.visible).length;
 canvas.dataset.ballCount=String(balls.length-clipped);canvas.dataset.scene=key;
 return {clipped};
}
const api={scenes,order,wrap,moveCategory,swipeCommand,plane,sprites,crowded,needsOverhead,overheadSprites,renderOverhead,renderScene,scenePath,hubArt};
if(typeof module==='object'&&module.exports)module.exports=api;else root.BilliardsDrillScenes=api;
})(typeof window!=='undefined'?window:globalThis);
