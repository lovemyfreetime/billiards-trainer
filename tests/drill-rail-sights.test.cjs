'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const C=require('../trainer-table-construction'),scene=require('../trainer-drill-scenes');
const long=[.125,.25,.375,.625,.75,.875],short=[.25,.50,.75];
const eq=(p,q)=>a(Math.abs(p-q)<1e-9,p+' != '+q);
test('Trainer sight stations are exact and symmetric at every pool size',()=>{
 for(const L of [1.9812,2.032,2.2352,2.54]){
  const W=L/2,R=.028575;
  const flat=C.poolRailSights(L,W,.075*W,.0375*L),world=C.plan({L,W,R,lessonSights:true});
  for(const marks of [flat,world.sights.map(([x,h,z])=>({x:x+L/2,y:z+W/2,h}))]){
   a.equal(marks.length,18);
   for(const side of [false,true]){
    const rail=marks.filter(m=>side?m.y>W:m.y<0),end=marks.filter(m=>side?m.x>L:m.x<0);
    a.equal(rail.length,6);a.equal(end.length,3);
    rail.forEach((p,i)=>{eq(p.x/L,long[i]);a(Math.abs(p.y-(side?W:0))>.04);});
    end.forEach((p,i)=>{eq(p.y/W,short[i]);a(Math.abs(p.x-(side?L:0))>.04);});
   }
  }
  world.sights.forEach(([,h])=>eq(h,world.capHeight+.0003));
 }
});
test('each scene projects the regulation fractions onto its four rail-cap axes',()=>{
 for(const key of scene.order){
  const p=scene.railSights(key,1672),scaled=scene.railSights(key,836);
  a.equal(p.length,18,key);
  for(let i=0;i<4;i++){
   const row=p.filter(m=>m.edge===i),ts=row.map(m=>m.t);
   a.deepEqual(ts,row.length===6?long:short);
   const [x,y]=row[0].center,[X,Y]=row.at(-1).center;
   row.forEach(({center:[cx,cy]})=>eq((cx-x)*(Y-y)-(cy-y)*(X-x),0));
  }
  p.forEach((v,i)=>{
   const [x,y]=v.center;eq(x,2*scaled[i].center[0]);eq(y,2*scaled[i].center[1]);
   a(x>35&&x<1637&&y>35&&y<906,key+' station off photo');
  });
 }
});
