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
