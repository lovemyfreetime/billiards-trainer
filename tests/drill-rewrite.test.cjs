'use strict';
const test=require('node:test'),a=require('node:assert/strict'),model=require('../trainer-drill-lessons');
const all=require('../guide/drill-catalogs.json').drills,lookup=n=>all.find(x=>model.number(x)===n);
const at=(n,i=0)=>model.coaching(lookup(n),model.content(lookup(n)).variants[i]);
test('checked rewrite follows exact source position, not just the lesson number',()=>{
 a.match(at(8,0).rewritten.mission,/Pocket the 3/);
 a.match(at(8,1).rewritten.mission,/Pocket the 1 in the lower right corner pocket/);
 a.match(at(8,1).what,/Make the 1/);
 a.match(at(5).rewritten.shot,/Land inside the target zone/);
 a.match(at(995).rewritten.mission,/Pocket the 4/);
 a.match(at(877).rewritten.shot,/Pocket the 8 in the upper side pocket, leave the 9/);
 a.match(at(1217).rewritten.shot,/lower side pocket.*first motion after impact\.$/);
 a.match(at(242).rewritten.micro,/all 7 progressively longer stops/);
 a.match(at(1180).rewritten.mission,/Pocket the 12/);
 a.match(at(1182).rewritten.mission,/Pocket the 5/);
 a.match(at(1236).rewritten.mission,/Reach the 3 first/);
 a.doesNotMatch(at(1236).rewritten.mission,/Lesson #1236|Trainer adaptation/);
 a.doesNotMatch(at(851).rewritten.real,/dropping your back hand/);
 a.equal(at(1323).readOnly,true);
});
test('keyed text corrections agree across the lesson, scoring, and Trainer cue',()=>{
 a.equal(at(44,0).rewritten.title,'Read the almost full cut on the 3');
 a.equal(at(44,1).rewritten.title,'Read the almost full cut on the 1');
 a.match(at(13).rewritten.shot,/return the cue ball to the marked area\.$/);
 a.match(at(391).rewritten.mission,/Respot object balls.*leave the cue ball where it finished/);
 a.match(at(875).rewritten.shot,/Cut the rail-side 9/);
 a.doesNotMatch(Object.values(at(875).rewritten).join(' '),/rail bounce|exact rail route/);
 for(const lesson of [977,985,993,1001])for(let index=0;index<5;index++){
  const copy=at(lesson,index).rewritten;
  a.equal(copy.hook,'Aim nearly full—trust the straight line.');
  a.match(copy.shot,/Nearly full hit on the 2/);
  a.doesNotMatch(copy.cue,/three-quarter overlap/);
  a.doesNotMatch(Object.values(copy).join(' '),/catch most of the 2/i);
 }
 a.equal(at(1300).readOnly,true);
 a.match(at(1300).rewritten.micro,/^Observation Goal/);
 a.match(at(1348).rewritten.real,/backward from the 1—not from a pocket/);
 a.match(at(1353).rewritten.micro,/single butterfly split/);
 a.doesNotMatch(at(1353).rewritten.coach,/first leave/);
});
test('rewrites supply every new display field without changing the shot, layout or lesson availability',()=>{
 let seen=0,withRewrite=0;
 for(const d of all){
  const c=model.content(d);
  for(const v of c.variants){
   const lesson=model.coaching(d,v);seen++;
   if(!lesson.rewritten)continue;
   withRewrite++;
   a.equal(Object.keys(lesson.rewritten).length,8);
   for(const value of Object.values(lesson.rewritten))a(value.trim()&&!value.includes('Unavailable in current Learning Lab'));
   a(lesson.guides);
  }
 }
 a.equal(seen,2940);a.equal(withRewrite,seen);
 a.equal(all.filter(model.available).length,1270);a.equal(all.filter(d=>model.available(d)&&model.isLead(d)).length,976);
});

test('the two thin-carom starts share the corrected three fields and still point to the 4',()=>{
 const edits={
  title:'Two pots off a thin hit',
  mission:'Clip the 4 thin. Make the 9 with the cue ball, then come off the long rail to make the 6.',
  shot:'Center ball · Medium pace · Just graze the edge of the 4.'
 };
 for(const n of [1147,1155]){
  const lesson=at(n),row=lookup(n);
  for(const key in edits)a.equal(lesson.rewritten[key],edits[key]);
  a.equal(model.content(row).title,edits.title);
  a.deepEqual([lesson.intent.mode,lesson.intent.id],['chain',4]);
  a.deepEqual(model.content(row).variants[0].balls.map(b=>b[0]),[0,4,6,9]);
 }
 a.match(at(1145).rewritten.title,/14°/);
 a.match(at(1153).rewritten.title,/14°/);
});
