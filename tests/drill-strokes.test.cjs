'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const lab=require('../trainer-drill-lessons'),strokes=require('../trainer-drill-strokes'),reference=require('../trainer-drill-stroke-data');
const rows=require('../guide/drill-catalogs.json').drills;
const byNumber=new Map(rows.map(row=>[lab.number(row),row]));
const coach=(n,i=0)=>{const row=byNumber.get(n);return lab.coaching(row,lab.content(row).variants[i]);};
test('recommendations use recorded positions and keep the stop, follow and draw examples distinct',()=>{
 const [stop,follow,draw]=[849,850,851].map(n=>coach(n).recommendation);
 a(stop&&follow&&draw);
 a.equal(stop.sideSpin,0);a.equal(follow.sideSpin,0);a.equal(draw.sideSpin,0);
 a(follow.follow>0);a(draw.follow<0);a.notEqual(stop.follow,draw.follow);
 a.match(strokes.format(follow),/Follow 55% · Draw 0%/);
 a.match(strokes.format(draw),/Follow 0% · Draw 60%/);
 for(const v of lab.content(byNumber.get(877)).variants){
  const r=lab.coaching(byNumber.get(877),v).recommendation;
  if(r)a(r.follow<0);
 }
});
test('every simulator recommendation belongs to an available position and fits the control limits',()=>{
 let count=0;
 for(const [n,positions] of Object.entries(reference))for(const [i,proof] of Object.entries(positions)){
  const lesson=coach(+n,+i),r=lesson.recommendation;
  a(!lesson.readOnly);
  a.equal(r.speed,proof[0]);a(r.speed>0&&r.speed<=7);
  a(Math.abs(r.follow)<=1&&Math.abs(r.sideSpin)<=1);
  a.match(strokes.format(r),/^Recommended opening stroke · Speed /);count++;
 }
 a(count>1400);
 const unavailable=strokes.format(coach(1325).recommendation);
 a.match(unavailable,/No exact setting verified/);
 a.doesNotMatch(unavailable,/m\/s/);
});
