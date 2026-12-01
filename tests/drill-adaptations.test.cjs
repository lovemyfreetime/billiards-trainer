'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const raw=require('../trainer-drill-adaptations.js');
const lessons=require('../trainer-drill-lessons.js'), ui=require('../trainer-drills.js');
const catalog=ui.verifyCatalog(require('../guide/drill-catalogs.json')),by=new Map(catalog.map(d=>[lessons.number(d),d]));
const expected=[1,3,5,7,10,12,13,27,75,76,104,111,113,228,242,287,290,291,292,352,353,354,355,356,357,358,359,360,361,362,363,364,375,376,385,391,414,428,429,433,436,446,458,466,468,476,493,548,579,584,642,667,708,726,736,738,740,741,742,744,755,756,778,790,799,820,826,829,830,834,848,871,872,1191,1196,1201,1205,1240,1251,1252,1254,1256,1257,1258,1274,1279,1298,1308,1315,1320,1321,1342,1343];
test('the 93 original IDs have one explicit outcome with no added tile for repeats',()=>{
 const ids=new Set(Object.keys(raw.lessons).concat(Object.keys(raw.alias),Object.keys(raw.held)).map(Number));
 assert.deepEqual([...ids].sort((a,b)=>a-b),expected);
 assert.equal(Object.keys(raw.held).length,16);
 assert.equal(expected.filter(n=>raw.lessons[n]&&!raw.alias[n]).length,38);
 assert.equal(Object.values(raw.alias).filter(x=>x.variant).length,26);
 assert.equal(Object.values(raw.alias).filter(x=>!x.variant).length,13);
 for(const n of ids){
  const d=by.get(n);assert(d);assert.equal(d.variants.length,0);
  assert.equal(lessons.available(d),!raw.held[n]);
  if(raw.held[n])assert(!raw.lessons[n]&&!raw.alias[n]&&raw.held[n].length>30);
  if(raw.alias[n])assert(raw.lessons[raw.alias[n].lead]&&lessons.lead(d)===raw.alias[n].lead&&!lessons.isLead(d));
  if(raw.alias[n]?.variant)assert(raw.groups[raw.alias[n].lead].includes(n)&&raw.lessons[n]);
 }
});
test('each retained teaching unit has a distinct pro tip and physically mapped table guidance',()=>{
 const tips=new Set();let starts=0;
 for(const [id,d] of Object.entries(raw.lessons)) {
  const row=by.get(+id),c=lessons.content(row);
  assert.equal(new Set([c.title,c.what,c.how,c.why,c.focus,c.hint,c.proTip]).size,7);
  assert(c.proTip.length>45&&!tips.has(c.proTip));tips.add(c.proTip);
  assert(c.variants.length);
  for(const start of c.variants){
   const a=lessons.coaching(row,start);starts++;
   assert.deepEqual(a.proTip,c.proTip);
   assert(a.aim?.length===2&&a.aim.every(x=>x>=0&&x<=1));
   assert(Number.isFinite(a.start?.speed)&&a.start.speed>0);
   assert(!a.guides.some(g=>g.shape==='label'));
  }
 }
 assert.equal(tips.size,64);assert.equal(starts,143);
 assert(lessons.coaching(by.get(738),lessons.content(by.get(738)).variants[0]).respot);
 assert.equal(raw.groups[5].join(','),'5,242,848');
 assert.equal(raw.groups[744].join(','),'744,741');
});
