'use strict';
const assert=require('node:assert/strict'),t=require('node:test');
const C=require('../trainer-lab-curriculum'),dr=require('../trainer-drills'),G=require('../trainer-drill-geometry');
const lessons=C.validate(require('../guide/learning-lab-curriculum.json'));
const source=new Map(require('../guide/drill-catalogs.json').drills.map(o=>[o.id,o]));
const start=(id,n=0)=>lessons.find(d=>d.id===id).starts[n];
t('every curated setup matches recorded source pages and opens with legal ball centers',()=>{
 assert.deepEqual(new Set(lessons.map(l=>l.catalog)),new Set(Object.keys(C.catalogs)));
 for(const d of lessons)for(const v of d.starts){
  const layout=dr.layoutFile(d,v).layout;
  assert.equal(layout.balls.length,v.balls.length,d.id);
  for(const [i,b] of layout.balls.entries()){
   assert.equal(v.balls[i][0],b.id);
   assert.ok(Math.hypot(v.balls[i][1]*G.TABLE.L-b.x,v.balls[i][2]*G.TABLE.W-b.y)<1e-6,d.id);
  }
  for(const r of v.sources)assert.ok(source.get(r.id)?.pages.some(p=>p.page===r.page),JSON.stringify(r));
  assert.deepEqual(v.steps[0].from,v.balls);
  for(const [i,s] of v.steps.entries()){
   if(i)assert.deepEqual(s.from,v.steps[i-1].finish,v.label);
   assert.ok(s.from.some(b=>b[0]===0)&&s.finish.some(b=>b[0]===0),v.label);
   assert.ok(s.rule.pots.every(([id])=>s.from.some(b=>b[0]===id)&&!s.finish.some(b=>b[0]===id)),v.label);
   if(s.rule.zone)assert.ok(C.inZone(s.finish.find(x=>x[0]===0).slice(1),s.rule.zone),v.label);
  }
 }
});
t('cut variants share one lesson, while the recovered drills preserve the source intention',()=>{
 assert.ok(start('read-cut').label.includes('Nearly full'));
 assert.equal(lessons.filter(d=>d.starts.some(v=>v.sources.some(r=>[976,977,978,980,981,983,994,995].includes(r.legacy)))).length,1);
 assert.deepEqual(start('rail-first-close').steps.map(s=>s.rule.pots),[[[3,'TR']],[[8,'BR']]]);
 assert.equal(start('rail-first-close').steps[0].rule.before,1);
 assert.deepEqual(start('two-in-one').steps.map(s=>s.rule.pots),[[[1,'BL'],[9,'TL']]]);
 for(const i of [0,1]){const v=start('natural-return',i);assert.deepEqual(v.balls.map(x=>x[0]),[0,1,8,11,12]);assert.equal(v.steps[0].rule.after,2);}
});
t('scoring rejects wrong first contact, early pocket, scratch, missed zone and altered cushion order',()=>{
 const v=start('rail-first-close'),s=v.steps[0],cue=s.finish.find(x=>x[0]===0).slice(1);
 const a={hit:3,others:[3],contactTime:.5,cue,rails:[[0,'top',.3],[0,'right',.8]],pockets:[[3,'TR',1]],moved:[]};
 assert.equal(C.judge(s.rule,a),'');
 assert.ok(C.judge(s.rule,{...a,hit:8}));
 assert.ok(C.judge(s.rule,{...a,pockets:[[8,'BR',.6],[3,'TR',1]]}));
 assert.ok(C.judge(s.rule,{...a,cue:null}));
 assert.ok(C.judge(s.rule,{...a,cue:[.01,.01]}));
 assert.ok(C.judge(s.rule,{...a,rails:[[0,'right',.1]]}));
 assert.deepEqual(C.progress(v,[a]),{step:1,error:'',done:false});
 assert.equal(C.progress(v,[a,{...a,hit:8,others:[8],rails:[],pockets:[[8,'BR',.9]]}]).done,true);
 assert.equal(C.progress(v,[]).step,0);
});
