'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const lessons=require('../trainer-drill-lessons'),visuals=require('../trainer-drill-visuals');
const drills=require('../trainer-drills'),rows=drills.verifyCatalog(require('../guide/drill-catalogs.json'));
const by=n=>rows.find(d=>lessons.number(d)===n);
function load(d,i=0){
 const v=lessons.content(d).variants[i],lesson=lessons.coaching(d,v),layout=drills.layoutFile(d,v).layout;
 const {tableL:L,tableW:W,ballR:R,balls}=layout;
 const frame={L,W,R,balls,rails:[]};
 return {lesson,frame,marks:visuals.teaching(lesson,frame)};
}
test('every playable lesson start has an authored or generated, word-free objective',()=>{
 const counts={playable:0,study:0,marked:0};
 for(const d of rows)for(let i=0;i<lessons.content(d).variants.length;i++){
  const {lesson,marks}=load(d,i),key=lesson.number+':'+i,authored=lesson.guides.filter(g=>g.shape!=='label');
  if(lesson.readOnly){counts.study++;continue;}
  counts.playable++;
  a([...authored,...marks].length>0,key);
  counts.marked+=+marks.some(g=>!['focus','circle'].includes(g.shape))||+authored.some(g=>!['focus','circle'].includes(g.shape));
  for(const m of marks){
   a.notEqual(m.shape,'label',key);
   a(m.points.every(p=>p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1)),key+' '+JSON.stringify(m));
   if(m.shape==='teachingArrow')a(m.points.length>=2,key);
   if(m.shape==='pocket')a(m.toward[1]===0||m.toward[1]===1,key);
  }
 }
 a.deepEqual(counts,{playable:2928,study:12,marked:2928});
});
test('shot objectives and geometric examples stay distinct',()=>{
 const get=n=>load(by(n)).marks;
 const find=(n,shape)=>get(n).find(g=>g.shape===shape);
 const cut=find(995,'pocket');
 a.deepEqual(cut.toward,[0,0]);a(!cut.example);
 a(find(27,'burst'));a(find(443,'shield'));a(!find(443,'pocket'));
 a(find(248,'bridge'));a(find(497,'jump'));
 for(const n of [1313,1325]){
  const {lesson,marks}=load(by(n));a.equal(lesson.intent.id,1);
  a(marks.some(g=>g.shape==='hazard'));
  a(!marks.some(g=>g.shape==='teachingArrow'),'uncalibrated flight/curve is not drawn as a path');
 }
 a.equal(load(by(1349)).lesson.intent.id,1);
 const diamond=get(1349).filter(g=>g.shape==='checkpoint');
 if(diamond.length>1)a.deepEqual(diamond.map(m=>m.step),[1,2,3,4]);
 a(diamond.every(d=>d.example));
 a.equal(find(849,'stop').role,'leave');
 for(const [n,shape] of [[850,'follow'],[851,'draw']])a(find(n,shape)?.toward);
 a(find(289,'pocket'));a(find(289,'checkpoint'));
 a.equal(get(1353).filter(g=>g.shape==='pocket').length,6);
 a.equal(find(1352,'step').ball,2);
});
test('rotation updates and fixed goals do not follow unrelated live aim',()=>{
 const {lesson,frame,marks}=load(by(941));
 a.deepEqual(marks.filter(g=>g.shape==='step').map(g=>[g.step,g.ball]),[[2,4],[1,3]]);
 a.deepEqual(visuals.teaching(lesson,{...frame,hit:{objId:9},potted:[9]}),marks);
 const advanced={...frame,balls:frame.balls.filter(b=>b.id!==3)};
 const next=visuals.teaching(lesson,advanced,{sameStart:false,authored:[]});
 a.deepEqual(next.filter(g=>g.shape==='step').map(g=>[g.step,g.ball]),[[2,5],[1,4]]);
 const nonRotation=load(by(995));
 a.deepEqual(visuals.teaching(nonRotation.lesson,nonRotation.frame,{sameStart:false,authored:[]}),[]);
});
