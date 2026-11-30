const assert=require('node:assert/strict');
const {createTrace,summary,report,compactRow}=require('../trainer-shot-map.js');
const cue={id:0,x:0,y:0,z:.03},stripe={id:14,x:1,y:0,z:.03},stationary={id:8,x:2,y:1,z:.03};
const table={L:2,W:1,R:.03};
const trace=createTrace(table,[cue,stripe,stationary],'classic','test');
cue.x=.1;trace.step();cue.x=.3;trace.point(cue,true);
cue.y=.4;stripe.y=.3;trace.step();
stripe.y=.6;trace.pocket(stripe,'BM');
cue.z=.13;trace.step();
const result=trace.finish(),[c,s]=result.routes;
assert.deepEqual(c.points,[[0,0],[.3,0],[.3,.4]]);
assert(Math.abs(c.distance-.8)<1e-12);
assert.deepEqual(s.points,[[1,0],[1,.6]]);
assert.equal(s.distance,.6);assert.equal(s.pocket,'BM');assert.equal(result.routes.length,2);
const stats=summary([result,result]);
assert(Math.abs(stats.cue-1.6)<1e-12);assert.equal(stats.object,1.2);assert.equal(stats.potted,2);
assert.equal(stats.balls[0].color,'#53f080');assert.equal(stats.balls[1].stripe,true);
console.log('PASS raw 3D distance, exact contact vertices, pocket endpoint, stationary ball exclusion and full-session totals');

const pot=trace.finish({speed:1.85,diamonds:13.25,follow:-.25,sideSpin:.31},[{id:14,pocket:'BM',t:1},{id:6,pocket:'TL',t:.9}]);
const lines=report([pot,{...result,pockets:[],firstObjectId:14,stroke:{speed:2.2,follow:.4,sideSpin:-.16}},
  {...result,pockets:[{id:0,pocket:'TR'}],stroke:{speed:.85,follow:0,sideSpin:0}}]);
assert.deepEqual(lines.map(r=>[r.shot,r.result,r.settings]),[
 [1,'Ball 6 → Pocket 1 · Ball 14 → Pocket 5','1.85 m/s · Draw 25% · Right 31%'],
 [2,'Ball 14 → Miss','2.20 m/s · Follow 40% · Left 16%'],
 [3,'Miss · Scratch · P3','0.85 m/s · 0% · 0%']
]);
assert.deepEqual(lines[0].outcomes.map(o=>[o.id,o.pocket]),[[6,1],[14,5]]);
assert.deepEqual(lines[1].tip,{sideR:-.08,followR:.2});
assert.equal(report([pot],7)[0].shot,8);
const compact=lines.map(compactRow);
assert.deepEqual([compact[0].speed,compact[0].diamondLabel,compact[0].vertical,compact[0].side],['1.85','♦ 13.3','D 25%','R 31%']);
assert.deepEqual([compact[1].diamondLabel,compact[1].vertical,compact[1].side],['—','F 40%','L 16%']);
assert.deepEqual(compact.map(row=>row.outcomes.map(o=>[o.code,o.scratchPocket])),[[['P1',null],['P5',null]],[['Miss',null]],[['Miss',null],['Scr','P3']]]);
console.log('PASS chronological report for multiple pots, a miss, a scratch and both spin directions');

const packages=require('../trainer-shot-map-package.js'),layoutFiles=require('../trainer-layout-files.js');
const tableSpec={L:2.54,W:1.27,R:.028575,type:'pool'};
const tableLayout=layoutFiles.create({tableL:tableSpec.L,tableW:tableSpec.W,ballR:tableSpec.R,tableType:'pool',ballSet:'classic',
 balls:[{id:0,x:.44,y:.52,active:true},{id:6,x:.016,y:.51,active:true},{id:14,x:1.40231,y:.83735,active:true}]},{speed:1.2,follow:-.23,sideSpin:.42});
const shot={table:tableSpec,set:'classic',stroke:{speed:1.2,follow:-.23,sideSpin:.42},
 routes:[{id:6,distance:.51,pocket:'TL',points:[[.016,.51],[.01,.04],[.005,.01]]}],
 pockets:[{id:6,pocket:'TL'}],layouts:{start:tableLayout,end:null}};
const file=packages.create('  Lesson 08 – Position Play  ',[shot],report([shot]),true),encoded=JSON.stringify(file);
assert.equal(file.report[0].settings,'1.20 m/s · Draw 23% · Right 42%');
const loaded=packages.parse(encoded);
assert.equal(loaded.name,'Lesson 08 – Position Play');assert.equal(loaded.objectOnly,true);
assert.deepEqual(loaded.shots[0].routes,shot.routes);
const restored=packages.readLayout(loaded.shots[0].layouts.start);
assert.deepEqual(restored.layout.balls.map(b=>[b.id,b.x,b.y]),[[0,.44,.52],[6,.016,.51],[14,1.40231,.83735]]);
assert.equal(restored.state.speed,1.2);
assert.equal(packages.filename('Lesson 08'), 'Lesson 08.shot-map.billiards.json');
assert.throws(()=>packages.parse(JSON.stringify({...file,shots:[{...shot,table:{...tableSpec,W:1.5}}]})),/layout does not match/);
assert.throws(()=>packages.parse(JSON.stringify({...file,shots:[{...shot,routes:[{...shot.routes[0],points:[[55,0]]}]}]})),/Invalid shot-map position/);
console.log('PASS portable package, original pocket-path and near-jaw coordinates, stationary-ball position, replay settings, report and validation');

const packed={setupMode:'3ball',guidanceBreak:true,ballR:.028575,balls:[
 {id:0,x:.7,y:.6},{id:1,x:1.8,y:.6},{id:2,x:1.85,y:.572},{id:3,x:1.85,y:.628}
]};
assert.equal(packages.isPackedRack(packed),true);
assert.equal(packages.isPackedRack({...packed,guidanceBreak:false,speed:7}),false);
assert.equal(packages.isPackedRack({...packed,balls:packed.balls.map(b=>b.id===3?{...b,y:.9}:b)}),false);
const legacyBreak={...shot,layouts:{start:layoutFiles.create({...tableLayout.layout,...packed},{setupMode:'3ball',guidanceBreak:true})}};
assert.equal(packages.isBreakShot(legacyBreak),true);
assert.equal(packages.parse(JSON.stringify({...file,shots:[legacyBreak]})).shots[0].breakShot,true);
assert.equal(packages.parse(JSON.stringify(packages.create('Rack',[{...legacyBreak,breakShot:false}],[],false))).shots[0].breakShot,false);
console.log('PASS packed-rack validation, non-break distinction and compatible saved break tags');

const recorded={...shot,firstObjectId:6,stroke:{...shot.stroke,diamonds:9.1234,tip:{sideR:.17,followR:-.09}}};
const fromDisk=packages.parse(JSON.stringify({...file,shots:[recorded]})).shots[0];
assert.equal(fromDisk.firstObjectId,6);
assert.deepEqual(report([fromDisk])[0].tip,{sideR:.17,followR:-.09});
assert.equal(report([fromDisk])[0].diamonds,9.1234);
assert.equal(loaded.shots[0].stroke.diamonds,undefined);
for(const diamonds of [-1,'16.0'])assert.throws(()=>packages.parse(JSON.stringify({...file,shots:[{...recorded,stroke:{...recorded.stroke,diamonds}}]})),/Invalid diamond power/);
assert.throws(()=>packages.parse(JSON.stringify({...file,shots:[{...recorded,stroke:{...recorded.stroke,tip:{sideR:2,followR:0}}}]})),/Invalid cue-tip/);
console.log('PASS exact executed tip and contact ball survive package round trip');
