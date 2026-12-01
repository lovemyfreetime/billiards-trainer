(function(root){
'use strict';
const TABLE={L:2.54,W:1.27,R:.028575},E=1e-9;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function domain({L,W,R}){
 const gap=Math.max(R*2.2,.065);
 return {R,L,W,gap,pockets:[0,W].flatMap(y=>[0,L/2,L].map(x=>({x,y,r:gap})))};
}
function contains(p,D,circles=D.pockets){
 return p.x>=D.R-E&&p.x<=D.L-D.R+E&&p.y>=D.R-E&&p.y<=D.W-D.R+E&&circles.every(o=>dist(p,o)>=o.r-E);
}
// The closest permissible point is an arc, a cushion segment or an intersection.
// Keep genuine frozen balls touching, with no numerical overlap.
function closest(p,D,circles){
 const clamp=(x,max)=>Math.max(D.R,Math.min(max-D.R,x));
 const base={x:clamp(p.x,D.L),y:clamp(p.y,D.W)};
 if(contains(base,D,circles))return base;
 let best=null,score=Infinity;
 const take=(x,y)=>{const q={x,y};if(!contains(q,D,circles))return;const d=dist(p,q);if(d<score){score=d;best=q;}};
 for(const x of [D.R,D.L-D.R])for(const y of [D.R,D.W-D.R])take(x,y);
 for(const [i,a] of circles.entries()){
  const dx=p.x-a.x,dy=p.y-a.y,d=Math.hypot(dx,dy);
  if(d>E)take(a.x+dx*a.r/d,a.y+dy*a.r/d);
  for(const x of [D.R,D.L-D.R]){const h=a.r*a.r-(x-a.x)**2;if(h>=0){take(x,a.y+Math.sqrt(h));take(x,a.y-Math.sqrt(h));}}
  for(const y of [D.R,D.W-D.R]){const h=a.r*a.r-(y-a.y)**2;if(h>=0){take(a.x+Math.sqrt(h),y);take(a.x-Math.sqrt(h),y);}}
  for(const b of circles.slice(0,i)){
   const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
   if(d<E||d>a.r+b.r+E||d<Math.abs(a.r-b.r)-E)continue;
   const along=(a.r*a.r-b.r*b.r+d*d)/(2*d),h=Math.sqrt(Math.max(0,a.r*a.r-along*along));
   for(const s of [-1,1])take(a.x+(dx*along-s*dy*h)/d,a.y+(dy*along+s*dx*h)/d);
  }
 }
 if(!best)throw Error('No clear starting position on the cloth.');
 return {x:clamp(best.x,D.L),y:clamp(best.y,D.W)};
}
function checkedStarts(raw,table=TABLE){
 const D=domain(table), placed=[], corrections=[];
 for(const [i,p] of raw.entries()){
  if(raw.slice(0,i).some(b=>dist(b,p)<2*D.R-.0035-E))throw Error('Two source ball positions are too close to load safely.');
  const rail=p.x<D.R-E||p.x>D.L-D.R+E||p.y<D.R-E||p.y>D.W-D.R+E;
  const base={x:Math.max(D.R,Math.min(D.L-D.R,p.x)),y:Math.max(D.R,Math.min(D.W-D.R,p.y))};
  const pocket=D.pockets.some(a=>dist(a,base)<a.r-E);
  const singles=closest(p,D,D.pockets);
  const overlap=placed.some(b=>dist(b,singles)<2*D.R-E);
  const q=closest(p,D,[...D.pockets,...placed.map(b=>({...b,r:2*D.R+2*E}))]);
  const shift=dist(p,q);
  if(shift>2.2*D.R)throw Error('The source setup needs a placement review.');
  if(shift>E)corrections.push({id:p.id,rail,pocket,overlap,shift});
  placed.push({...p,...q});
 }
 return {balls:placed,corrections};
}
const api={TABLE,domain,contains,checkedStarts};
if(typeof module==='object'&&module.exports)module.exports=api;else root.BilliardsDrillGeometry=api;
})(typeof window!=='undefined'?window:globalThis);
