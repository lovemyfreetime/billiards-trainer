'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const db=require('../trainer-learning-lab-tips.js'),model=require('../trainer-drill-lessons.js'),old=require('../trainer-drill-adaptations.js'),geom=require('../trainer-drill-geometry.js');
const catalogs=require('../guide/drill-catalogs.json').drills,at=n=>catalogs.find(d=>model.number(d)===n);
test('each visible card and retained variation carries a real Pro Tip in the live coaching model',()=>{
 const texts=new Set(Object.values(old.lessons).map(x=>x.proTip));let checked=0;
 assert.equal(texts.size,64);
 let presets=0;
 for(const row of catalogs){
  const c=model.content(row),n=c.number;
  if(!c.variants.length)continue;
  assert(c.proTip&&c.proTip.length>55,n);
  for(const v of c.variants){
   assert.deepEqual(v.balls,model.baseContent(row).variants.find(x=>x.balls===v.balls).balls);
   const coaching=model.coaching(row,v),tip=coaching.proTip;
   assert(tip?.length>55,n);
   if(old.lessons[n]){assert.equal(tip,old.lessons[n].proTip);continue;}
   assert(!texts.has(tip),n+' repeats another preserved tip');
   assert(![coaching.what,coaching.how,coaching.why,coaching.focus,coaching.hint].includes(tip),n+' repeats the same section in its own tip');
   assert(!tip.includes('undefined')&&!tip.includes('NaN'),n);
   texts.add(tip);checked++;
  }
  for(const s of db.entries[n]?.starts||[]){
   if(!s.mode)continue;
   presets++;assert(s.note&&s.options.aim.length===2&&s.options.aim.every(x=>x>=0&&x<=1));
   assert(s.options.start.speed>.3&&Number.isFinite(s.options.start.follow));
   assert(s.options.guides.length);
  }
 }
 assert.equal(checked,2797);
 assert.equal(presets,916);
});
test('the deduplicated catalog remains closed under legacy number lookups and retained sets preserve variants',()=>{
 assert.equal(Object.keys(db.excluded).length,67);
 assert.equal(Object.keys(db.series).length,91);
 const duplicate=Object.values(db.aliases).filter(x=>x.mode==='duplicate');
 assert.equal(duplicate.length,2);
 for(const [n,a] of Object.entries(db.aliases)){
  const d=at(+n),c=model.collection(d,catalogs);
  assert.equal(model.number(c.lead),a.lead,n);
  assert(c.choices.length,n);
  assert(!model.isLead(d),n);
  if(a.mode==='duplicate'){assert(c.related&&model.content(d).variants.length===0,n);continue;}
  assert(c.choices.some(x=>model.number(x.d)===+n),n);
  assert.equal(model.number(c.choices[c.initial].d),+n,n);
 }
 for(const [n,reason] of Object.entries(db.excluded)){
  assert(reason.length>30);assert(!model.available(at(+n)),n);
 }
 for(const n of [849,850,851])assert(model.isLead(at(n)));
 const widths=[...Object.values(db.series)].map(a=>a.reduce((acc,n)=>acc+model.content(at(n)).variants.length,0));
 assert(Math.max(...widths)<=25);
});
