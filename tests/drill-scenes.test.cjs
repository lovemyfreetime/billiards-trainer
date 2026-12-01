'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const scenes=require('../trainer-drill-scenes.js'),drills=require('../trainer-drills.js');
const data=require('../guide/drill-catalogs.json').drills;
test('wrap categories in order and distinguish four swipes from scrolling instructions',()=>{
 const order=['pa1us','pa2us','pusc','papus','p120ts','pats'];
 assert.deepEqual(scenes.order,order);assert.equal(scenes.moveCategory(order[0],-1),order[5]);assert.equal(scenes.moveCategory(order[5],1),order[0]);
 assert.deepEqual(scenes.swipeCommand(-101,3,844,390),{axis:'lesson',step:1});
 assert.deepEqual(scenes.swipeCommand(97,-3,844,390),{axis:'lesson',step:-1});
 assert.deepEqual(scenes.swipeCommand(-3,-95,844,390),{axis:'category',step:1});
 assert.deepEqual(scenes.swipeCommand(4,99,844,390),{axis:'category',step:-1});
 assert.equal(scenes.swipeCommand(0,-150,844,390,false),null);
 assert.equal(scenes.swipeCommand(90,-88,844,390),null);
});
test('six fixed room cameras retain the same source balls and assign the requested copy areas',()=>{
 assert.deepEqual(scenes.order.map(key=>scenes.scenes[key].copy),['right','left','below','left','above','right']);
 assert.equal(new Set(scenes.order.map(scenes.scenePath)).size,6);
 for(const key of scenes.order){
  const d=data.find(d=>d.id===scenes.scenes[key].featured);assert(d&&d.variants.length);
  const {layout}=drills.layoutFile(d,d.variants[0]),original=JSON.stringify(layout);
  const sprites=scenes.sprites(layout,key,1672,941);
  assert.equal(sprites.length,layout.balls.length);assert.equal(JSON.stringify(layout),original);
  assert(sprites.every(({x,y,r})=>Number.isFinite(x)&&Number.isFinite(y)&&r>0));
  assert(sprites.some(p=>p.b.id===0&&p.visible),key+' cue must be visible in featured drill');
 }
});
test('the two reframed scenes show the whole field and all loadable starts',()=>{
 for(const key of ['pa1us','pats']){
  const scene=scenes.scenes[key],w=1672,h=941;
  assert(scene.fullField);
  const field=scenes.plane(scene.corners);
  for(const u of [0,.5,1]) for(const v of [0,.5,1]){
   const [x,y]=field(u,v);
   assert(x>50&&x<.64*w&&y>.19*h&&y<.75*h,key+' entire field has breathing room');
  }
  let variants=0;
  for(const row of data.filter(d=>d.catalog===key))for(const variant of row.variants){
   const {layout}=drills.layoutFile(row,variant);
   assert(scenes.sprites(layout,key,w,h).every(ball=>ball.visible),row.id+' hides a ball');
   variants++;
  }
  assert(variants>30);
 }
});
test('photographic rail layouts keep each painted disk on the visual cloth',()=>{
 const record=data.find(d=>d.id==='pusc-449');
 const {layout}=drills.layoutFile(record,record.variants[0]);
 const w=1672,h=941,corners=scenes.scenes.pusc.corners.map(p=>p.map(k=>k*w/528));
 const disks=scenes.sprites(layout,'pusc',w,h);
 assert.equal(disks.length,9);
 for(const q of disks)for(const [i,a] of corners.entries()){
  const b=corners[(i+1)%4],dx=b[0]-a[0],dy=b[1]-a[1];
  const inset=(dx*(q.y-a[1])-dy*(q.x-a[0]))/Math.hypot(dx,dy);
  assert(inset>=q.r-.001,'painted disk on a cushion: '+q.b.id);
 }
});
const OVERHEAD={width:2530,height:1380,x0:109,x1:2421,y0:110,y1:1270};
test('all layouts use a consistent visible ball scale without painted overlaps',()=>{
 const content=require('../trainer-drill-lessons.js').content;let n=0,overhead=0;
 for(const d of data)for(const start of content(d).variants){
  const {layout}=drills.layoutFile(d,start);
  const photo=scenes.sprites(layout,d.catalog,1672,941),needed=scenes.needsOverhead(layout,d.catalog);
  const visible=needed?scenes.overheadSprites(layout,OVERHEAD):photo;
  n+=visible.length;overhead+=Number(needed);
  for(const [i,p] of visible.entries()){
   assert(p.visible,d.id+' has a clipped ball');
   assert(visible.slice(0,i).every(q=>Math.hypot(p.x-q.x,p.y-q.y)+.15001>=p.r+q.r),d.id+' has overlapping painted balls');
   if(needed){
    assert.equal(p.r,visible[0].r,'overhead cue and object balls share one scale');
    assert(Math.abs((p.x-OVERHEAD.x0)/(OVERHEAD.x1-OVERHEAD.x0)-p.b.x/layout.tableL)<1e-10);
    assert(Math.abs((p.y-OVERHEAD.y0)/(OVERHEAD.y1-OVERHEAD.y0)-p.b.y/layout.tableW)<1e-10);
   }
  }
 }
 assert.equal(n,11906);assert.equal(overhead,300);
});
test('the four marked trick shots use an exact-scale overhead preview',()=>{
 const l=require('../trainer-drill-lessons.js');
 for(const n of [1177,1178,1179,1180]){
  const d=data.find(x=>l.number(x)===n),v=l.content(d).variants[0],{layout}=drills.layoutFile(d,v);
  assert(scenes.needsOverhead(layout,d.catalog),'lesson #'+n);
  const sprites=scenes.overheadSprites(layout,OVERHEAD);assert.equal(sprites.length,5);
  assert(sprites.every(p=>p.r===sprites[0].r&&p.r>25));
 }
});
