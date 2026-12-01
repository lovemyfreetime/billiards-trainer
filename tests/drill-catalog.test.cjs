'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const drills=require('../trainer-drills.js'), data=require('../guide/drill-catalogs.json');
const layout=require('../trainer-layout-files.js');
test('every source exercise is accounted for with coaching and every included draft is loadable',()=>{
 const rows=drills.verifyCatalog(data);
 assert.equal(rows.length,1353);
 assert.equal(rows.reduce((n,d)=>n+d.pages.filter(p=>p.standard).length,0),2687);
 assert.equal(rows.reduce((n,d)=>n+d.pages.filter(p=>p.projector).length,0),2686);
 for(const d of rows){
  assert(d.title.length>2,d.id+' missing title');
  for(const k of ['description','directions','hint','value'])assert(d[k].length>10,d.id+' missing '+k);
  for(const v of d.variants){
   const file=layout.parse(JSON.stringify(drills.layoutFile(d,v)));
   assert.equal(file.layout.balls.length,v.balls.length,d.id);
   assert.equal(file.layout.balls[0].id,0,d.id);
   for(const b of file.layout.balls)assert(b.x>=file.layout.ballR&&b.y>=file.layout.ballR);
  }
 }
 const a=rows.find(d=>d.id==='papus-1');
 assert.equal(a.status,'matched');assert.equal(a.variants.length,5);
 assert.equal(a.variants[0].balls[1][0],1);
 const n=rows.find(d=>d.id==='pusc-468');
 assert.equal(n.variants[0].balls.length,10);
 const help=rows.find(d=>d.id==='pa1us-1');
 assert.equal(help.status,'reference');assert.equal(help.variants.length,0);
});
test('invalid or incomplete catalog and unsafe layouts are rejected',()=>{
 const rows=data.drills.slice(0,-1);
 assert.throws(()=>drills.verifyCatalog({version:1,drills:rows}),/incomplete/);
 assert.throws(()=>drills.layoutFile({title:'Duplicate cue'}, {balls:[[0,.3,.4],[0,.6,.4]]}),/Invalid exercise ball positions/);
 assert.throws(()=>drills.layoutFile({title:'Overlap'}, {balls:[[0,.3,.4],[1,.3,.4]]}),/too close/);
});
test('3D lesson projection matches sampled points from the Trainer camera',()=>{
 const l={tableL:2.54,tableW:1.27,ballR:.028575};
 const samples=[[.25,.25,348.6269,137.272,350.152,142.4633],
                [.75,.6,766.191,261.5811,764.434,266.1411],
                [.5,.5,550,224.2359,550,229]];
 for(const [u,v,x,y,gx,gy]of samples){
  const p=drills.previewBallPosition(l,{x:u*l.tableL,y:v*l.tableW});
  for(const [key,expected]of Object.entries({x,y,gx,gy}))assert(Math.abs(p[key]-expected)<.01,key);
 }
 const far=drills.previewBallPosition(l,{x:1.27,y:.13});
 const near=drills.previewBallPosition(l,{x:1.27,y:1.13});
 assert(near.r>far.r,'near balls appear larger in the fixed standing perspective');
});
test('larger previews keep true centers and avoid hiding nearby ball centers',()=>{
 const d=data.drills.find(d=>d.id==='pats-50'),{layout}=drills.layoutFile(d,d.variants[0]);
 const enlarged=drills.previewBallSprites(layout);
 for(const p of enlarged){
  const real=drills.previewBallPosition(layout,p.b);
  assert.equal(p.x,real.x);assert.equal(p.y,real.y);assert(p.r>=real.r);
  for(const q of enlarged)if(q!==p)assert(p.r<Math.hypot(p.x-q.x,p.y-q.y));
 }
 const cue=enlarged.find(p=>p.b.id===0);
 assert(cue.r>drills.previewBallPosition(layout,cue.b).r*1.6);
 assert.equal(layout.ballR,.028575,'live ball size is unchanged');
});
test('lesson numbers do not overlap and all public lesson copy omits review notes',()=>{
 const l=require('../trainer-drill-lessons.js');
 const ids=data.drills.map(l.number);
 assert.deepEqual([...ids].sort((a,b)=>a-b),Array.from({length:1353},(_,i)=>i+1));
 const banned=/\b(?:source diagram|layout verification|needs review|unverified|draft reconstructed|indexed)\b/i;
 for(const d of data.drills){
  const {title,what,how,why,focus,hint,variants}=l.content(d);
  for(const v of [title,what,how,why,focus,hint])assert(!banned.test(v),d.id+' contains an internal note');
  for(const v of variants)assert.equal(drills.layoutFile(d,v).layout.balls.length,v.balls.length);
 }
});
test('reviewed rail and trick setups exclude nonphysical contact and later positions',()=>{
 const l=require('../trainer-drill-lessons.js');
 for(const [id,expect] of Object.entries({'pa2us-42':[[0,1,11,14,8],[0,3,12,13,8]],'pa2us-46':[[0,1,8,11,12,13]],'pats-5':[[0,1,3,4,9]]})){
  const d=data.drills.find(x=>x.id===id);
  const variants=l.content(d).variants;
  assert.deepEqual(variants.map(v=>v.balls.map(b=>b[0])),expect);
  for(const v of variants){
   assert(l.coaching(d,v).guides.length>0);
   assert.equal(drills.layoutFile(d,v).layout.balls.some(b=>b.marker),false);
  }
 }
});
test('all effective layouts have physical separation, cushion clearance and pocket clearance',()=>{
 const lessons=require('../trainer-drill-lessons.js'),g=require('../trainer-drill-geometry.js');
 const D=g.domain(g.TABLE);let n=0,balls=0,moved=0,maxShift=0;
 for(const d of data.drills)for(const v of lessons.content(d).variants){
  const layout=drills.layoutFile(d,v),{balls:live}=layout.layout;n++;
  for(const [i,b] of live.entries()){
   assert(g.contains(b,D),d.id+' ball '+b.id+' must start on cloth clear of pocket');
   assert(live.slice(0,i).every(a=>Math.hypot(a.x-b.x,a.y-b.y)>=2*D.R-1e-9),d.id+' physically overlaps');
   const [id,u,y]=v.balls[i];assert.equal(b.id,id);
   const shift=Math.hypot(b.x-u*D.L,b.y-y*D.W);
   if(shift>1e-8)moved++;maxShift=Math.max(maxShift,shift);balls++;
  }
 }
 assert.equal(n,2745);assert(balls>11000);
 assert(moved>0&&maxShift<.0629);
 console.log({checkedStarts:n,physicalBalls:balls,safetyAdjustedBalls:moved,maxAdjustmentMM:Math.round(maxShift*10000)/10});
});
test('the source-checked bank and bridge have the right physical balls and separate target routes',()=>{
 const l=require('../trainer-drill-lessons.js');
 for(const [id,count,ids] of [['pa1us-200',1,[0,1]],['pa2us-2',2,[0,1,3,13,14]],['pusc-449',1,[0,2,3,4,5,6,7,8,9]]]){
  const d=data.drills.find(d=>d.id===id);const set=l.content(d).variants;
  assert.equal(set.length,count);
  for(const start of set)assert.deepEqual(drills.layoutFile(d,start).layout.balls.map(b=>b.id),ids);
  if(id!=='pusc-449')for(const v of set)assert(l.coaching(d,v).guides.some(g=>g.role==='target'&&g.shape==='arrow'));
 }
});
test('consolidation preserves original IDs and puts useful variants under one card',()=>{
 const l=require('../trainer-drill-lessons.js'),e=require('../trainer-drill-editorial.js');
 const all=data.drills, at=n=>all.find(d=>l.number(d)===n);
 assert.equal(all.filter(l.isLead).length,1243);
 assert.equal(Object.keys(e.groups).length,108);
 for(const [n,items] of Object.entries(e.groups)){
  assert.equal(l.number(l.collection(at(+n),all).lead),+n);
  for(const m of items){
   const d=at(m.number), c=l.collection(d,all), first=c.choices[c.initial];
   assert.equal(l.number(c.lead),+n);
   assert.deepEqual(first.v.balls.slice().sort((a,b)=>a[0]-b[0]),l.content(d).variants[0].balls.slice().sort((a,b)=>a[0]-b[0]));
   for(const v of l.content(d).variants)
    assert(c.choices.some(x=>JSON.stringify(x.v.balls.slice().sort((a,b)=>a[0]-b[0]))===JSON.stringify(v.balls.slice().sort((a,b)=>a[0]-b[0]))));
  }
 }
 const half=l.collection(at(1000),all);
 assert.equal(half.choices.length,20);
 assert(half.choices[half.initial].label.includes('Corner pocket · Mirror'));
 for(const n of [318,319,406,410,556,565,849,850,851,1326,1327,1333,1334])assert(l.isLead(at(n)),n);
});
test('rewritten coaching separates all five fields and repairs the ten-ball rack',()=>{
 const l=require('../trainer-drill-lessons.js'),e=require('../trainer-drill-editorial.js');
 const at=n=>data.drills.find(d=>l.number(d)===n);
 const fields=['what','how','why','focus','hint'];
 assert.equal(Object.keys(e.copy).length,313);
 for(const row of Object.values(e.copy))assert.equal(new Set(fields.map(k=>row[k])).size,5);
 const final=l.content(at(1352));
 assert.deepEqual(final.variants[0].balls.map(b=>b[0]),Array.from({length:11},(_,i)=>i));
 assert.match(final.what,/1 through 10/);
 assert.match(l.content(at(1351)).what,/three cushions/);
 assert.match(l.content(at(1353)).what,/six-ball cluster/);
 assert.equal(l.content(at(1323)).readOnly,true);
});
