const assert=require('node:assert/strict');
const {createTrace,summary,report}=require('../trainer-shot-map.js');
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

const pot=trace.finish({speed:1.85,follow:-.25,sideSpin:.31},[{id:14,pocket:'BM',t:1},{id:6,pocket:'TL',t:.9}]);
const lines=report([pot,{...result,pockets:[],stroke:{speed:2.2,follow:.4,sideSpin:-.16}},
  {...result,pockets:[{id:0,pocket:'TR'}],stroke:{speed:.85,follow:0,sideSpin:0}}]);
assert.deepEqual(lines.map(r=>[r.shot,r.result,r.settings]),[
 [1,'Ball 6 → Top left','1.85 m/s · Draw 25% · Right spin 31%'],
 [1,'Ball 14 → Bottom middle','1.85 m/s · Draw 25% · Right spin 31%'],
 [2,'No ball pocketed','2.20 m/s · Follow 40% · Left spin 16%'],
 [3,'Cue ball scratch → Top right','0.85 m/s · Draw / follow 0% · Side spin 0%']
]);
console.log('PASS chronological report for multiple pots, a miss, a scratch and both spin directions');
