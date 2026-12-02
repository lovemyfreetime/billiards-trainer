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
 const lessons=require('../trainer-drill-lessons.js');let n=0,starts=0,empty=0;const catalog=new Set(),oldFallbacks=[1178,1180,1352],checked=new Set();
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
 assert.equal(starts,2940);assert.equal(n,12496);assert.equal(empty,98);assert.equal(checked.size,3);assert.equal(catalog.size,6);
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
  assert.equal(backgrounds,3038);assert.equal(stamps,12496);
 }finally{if(previous===undefined)delete global.Image;else global.Image=previous;}
});

test('photo projection preserves Trainer handedness and every painted ball clears the cushions and its neighbors',()=>{
 const lessons=require('../trainer-drill-lessons.js'),g=require('../trainer-drill-geometry.js');
 const w=1672,h=941;let starts=0,balls=0;
 const landmarks=new Map(),projections=new Map();
 const add=(row,variant,key)=>{
  const i=lessons.content(row).variants.indexOf(variant);
  assert(i>=0);
  projections.set(key+':'+row.id+':'+i,{row,variant,key});
 };
 for(const row of data)for(const v of lessons.content(row).variants)add(row,v,row.catalog);
 // Some grouped starts use the lead lesson's room instead of their own.
 for(const row of data.filter(lessons.available)){
  const set=lessons.collection(row,data);
  for(const {d,v} of set.choices)add(d,v,set.lead.catalog);
 }
 for(const key of scenes.order){
  const scene=scenes.scenes[key],corners=scene.corners.map(q=>q.map(x=>x*w/(scene.scale||528)));
  const project=scenes.plane(corners);
  const [a,b,c]=[project(.5,.5),project(.6,.5),project(.5,.6)];
  assert((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>0,key+' reflects the world frame');
  landmarks.set(key,{corners,project});
 }
 for(const {row,variant,key} of projections.values()){
  const {layout}=drills.layoutFile(row,variant),where=key+' lesson '+lessons.number(row)+' '+variant.label;
  const {corners,project}=landmarks.get(key);
  const disks=scenes.sprites(layout,key,w,h),radius=layout.ballR;
  const safe=g.domain({L:layout.tableL,W:layout.tableW,R:radius});
  starts++;balls+=disks.length;
  for(const [i,p] of disks.entries()){
   assert(p.visible&&p.r>=7.49,where+' ball too small to read: '+p.b.id);
   assert(p.r<=p.idealRadius&&p.r>=.999*p.idealRadius,where+' ball scale disagrees with the local table: '+p.b.id);
   const [x,y]=project(p.b.x/layout.tableL,p.b.y/layout.tableW);
   assert(Math.hypot(p.gx-x,p.ground-y)<1e-7,where+' projection changed its world anchor');
   assert(Math.hypot(p.x-x,p.y-y)<=45.001,where+' paint moved too far from the anchor');
   assert(g.contains(p.b,safe),where+' physical ball intersects a table edge or pocket');
   for(const q of disks.slice(0,i)){
    assert(Math.hypot(p.x-q.x,p.y-q.y)>p.r+q.r,where+' painted balls overlap');
    assert(Math.hypot(p.b.x-q.b.x,p.b.y-q.b.y)>=2*radius-1e-8,where+' physical balls overlap');
   }
   for(const [j,a] of corners.entries()){
    const b=corners[(j+1)%4],dx=b[0]-a[0],dy=b[1]-a[1];
    assert((dx*(p.y-a[1])-dy*(p.x-a[0]))/Math.hypot(dx,dy)>p.r,where+' visual rail overlap');
   }
  }
 }
 assert.equal(starts,2959);assert.equal(balls,12562);
});


test('every camera scales a round ball with table depth, physical ball diameter, and canvas resolution',()=>{
 for(const key of scenes.order){
  const s=scenes.scenes[key],p=scenes.plane(s.corners.map(a=>a.map(v=>v*1672/(s.scale||528))));
  const sample=[[.26,.26],[.74,.26],[.74,.74],[.26,.74]].sort((a,b)=>p(...a)[1]-p(...b)[1]);
  const measured=([u,v],ballR=.028575,w=1672)=>
   scenes.sprites({tableL:2.54,tableW:1.27,ballR,balls:[{id:0,x:u*2.54,y:v*1.27}]},key,w,941*w/1672)[0];
  const far=measured(sample[0]),near=measured(sample.at(-1)),half=measured(sample[0],.028575,836);
  const smaller=measured(sample[0],.028575*.5);
  assert(near.r>far.r*1.04,key+' should look smaller at the far end');
  assert(Math.abs(far.r-2*half.r)<1e-8,key+' scale changes with canvas size only');
  assert(Math.abs(far.r-2*smaller.r)<.01,key+' radius follows the physical ball diameter');
 }
});
