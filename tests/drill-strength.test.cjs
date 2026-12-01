'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const model=require('../trainer-drill-lessons'),v=require('../trainer-drill-visuals'),drills=require('../trainer-drills');
const restored=require('../trainer-drill-recovery');
const catalog=drills.verifyCatalog(require('../guide/drill-catalogs.json'));
const by=n=>catalog.find(d=>model.number(d)===n);
const states=(d,s)=>{
 const {tableL:L,tableW:W,ballR:R,balls}=drills.layoutFile(d,s).layout;
 const first=balls.find(x=>x.id!==0),cue=balls[0],p={x:L*.5,y:W*.25};
 const hit=first?{objId:first.id,objPos:first,cuePos:cue,incoming:{x:0,y:1},normal:{x:1,y:0}}:null;
 return [{L,W,R,balls,hit:null,ends:balls,rails:[],potted:[]},{L,W,R,balls,hit,ends:balls,rails:[{id:0,x:L-R,y:W/2},{id:0,x:L/2,y:R}],potted:first?[first.id]:[],paths:{0:[cue,p]}}];
};
test('catalog preserves source IDs and normal practice exposes no empty tables',()=>{
 assert.equal(Object.keys(restored).length,42);
 assert.equal(catalog.filter(model.available).length,1337);
 assert.equal(catalog.filter(d=>model.available(d)&&model.isLead(d)).length,1188);
 assert.equal(catalog.filter(d=>!model.available(d)).length,16);
 for(const key of Object.keys(restored)){
  const n=+key,d=by(n),lesson=model.content(d);
  assert.equal(d.variants.length,0,'only missing starts are overridden');
  assert(model.available(d));
  const keys=['title','what','how','why','focus','hint'];
  assert.equal(new Set(keys.map(k=>lesson[k])).size,6);
 }
});
test('#941 restores the seven source positions and clearly presents ball in hand',()=>{
 const d=by(941),lesson=model.content(d),s=lesson.variants[0],coaching=model.coaching(d,s);
 assert.deepEqual(s.balls.slice(1),[[3,.4375,.25],[4,.5,.275],[5,.5625,.25],[6,.875,.875],[7,.9375,.75],[8,.125,.875],[9,.0625,.75]]);
 assert(coaching.ballInHand&&coaching.rotation);
 assert.match(lesson.how,/three times.*21/);
 const f=states(d,s)[0];
 const first=f.balls.find(b=>b.id===3),next=f.balls.find(b=>b.id===4);
 const win=v.windowFor(next,{...f,balls:f.balls.filter(b=>b.id!==first.id)});
 assert(win?.points.length===4);
 assert(v.build(coaching,f).some(g=>g.role==='example'&&g.shape==='zone'));
});
test('staged cuts, speed targets and start restrictions are kept separate',()=>{
 for(const n of [868,870,875,876]){
  const l=model.content(by(n));
  assert.equal(l.variants.length,10);
  assert.equal(new Set(l.variants.map(x=>JSON.stringify(x.balls))).size,10);
  for(const s of l.variants){
   assert.deepEqual(s.balls.map(x=>x[0]),[0,9]);
   assert(s.pocket&&s.guides.some(g=>g.role==='target'));
  }
 }
 const targets=model.content(by(745)).variants;
 for(const [i,s] of targets.entries()){
  assert(s.guides.some(g=>g.role==='landing'&&g.points[0][1]===(i%2?.875:.125)));
  assert(s.balls.length===1&&s.balls[0][0]===0);
 }
 const sides=model.content(by(801)).variants;
 assert(sides.every(x=>x.ballInHand&&x.guides.length===1&&x.guides[0].role==='placement'));
 assert(sides[0].guides[0].points[0][0]<.5&&sides[1].guides[0].points[0][0]>.5);
});
test('all 3,036 usable starts get appropriate guides with finite world coordinates and no canvas copy',()=>{
 const types=new Set();let count=0;
 for(const d of catalog)for(const s of model.content(d).variants){
  const c=model.coaching(d,s),frames=states(d,s);
  assert(v.styles[c.visuals],d.id);types.add(c.visuals);count++;
  for(const f of frames){
   const guides=v.build(c,f);
   assert(guides.length,d.id+' even without a predicted hit it should show a helpful guide');
   for(const g of guides){
    assert.notEqual(g.shape,'label');
    assert(g.points.every(p=>p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1)),d.id);
   }
  }
 }
 assert.equal(count,3036);assert.equal(types.size,Object.keys(v.styles).length);
});
