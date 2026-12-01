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
test('every original lesson and start uses only its own room, with unchanged layouts',()=>{
 const lessons=require('../trainer-drill-lessons.js');let n=0,starts=0,empty=0;const catalog=new Set(),oldFallbacks=[1177,1178,1179,1180,1352],checked=new Set();
 assert.equal(data.length,1353);
 for(const d of data){
  catalog.add(d.catalog);assert.match(scenes.scenePath(d.catalog),/^\.\/guide\/drill-scenes\/[\w-]+\.webp$/);
  const c=lessons.content(d);if(!c.variants.length)empty++;
  for(const start of c.variants){
   starts++;const file=drills.layoutFile(d,start),before=JSON.stringify(file.layout);
   const room=scenes.sprites(file.layout,d.catalog,1672,941);
   assert.equal(room.length,file.layout.balls.length,d.id);n+=room.length;
   assert.deepEqual(room.map(r=>r.b.id).sort((a,b)=>a-b),file.layout.balls.map(b=>b.id).sort((a,b)=>a-b),d.id);
   assert.equal(JSON.stringify(file.layout),before,d.id);
   for(const p of room)assert(p.visible&&Number.isFinite(p.r)&&p.r>0,d.id+' projects each ball into the room');
   if(oldFallbacks.includes(c.number))checked.add(c.number);
  }
 }
 assert.equal(starts,2745);assert.equal(n,11907);assert.equal(empty,135);assert.equal(checked.size,5);assert.equal(catalog.size,6);
});
test('the actual preview renderer uses room artwork for all positions and lessons without presets',async()=>{
 const lessons=require('../trainer-drill-lessons.js'),loaded=new Set();
 const previous=global.Image;
 global.Image=class { constructor(){this.naturalWidth=1672;this.naturalHeight=941;}
  decode(){loaded.add(this.src);return Promise.resolve();}
 };
 let backgrounds=0,stamps=0;
 try{
  for(const d of data){
   const variants=lessons.content(d).variants;
   for(const variant of variants.length?variants:[null]){
    const layout=variant?drills.layoutFile(d,variant).layout:null;
    const mark={},ctx={beginPath(){},ellipse(){},fill(){},drawImage(image){
     if(image===mark)stamps++;else {assert.equal(image.src,scenes.scenePath(d.catalog));backgrounds++;}
    }};
    const canvas={dataset:{},getContext:()=>ctx};
    const result=await scenes.renderScene(canvas,layout,d.catalog,{image:()=>mark});
    assert.equal(result.clipped,0);
    assert.equal(canvas.dataset.scene,d.catalog);
    assert.equal(Number(canvas.dataset.ballCount),layout?.balls.length??0);
    assert(!('artwork' in canvas.dataset));
   }
  }
  assert.deepEqual([...loaded].sort(),scenes.order.map(scenes.scenePath).sort());
  assert.equal(backgrounds,2880);assert.equal(stamps,11907);
 }finally{if(previous===undefined)delete global.Image;else global.Image=previous;}
});
