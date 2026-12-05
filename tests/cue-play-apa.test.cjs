'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),A=require('../cue-play-apa'),C=require('../live-together-core'),Layouts=require('../trainer-layout-files');
const h='h'.repeat(22),g='g'.repeat(22),meta={from:h,name:'Host',capacity:2,mode:'match',turnRules:1,roomUx:1,groupVersion:1};
const ball=(id,x=1.5,y=.3)=>({id,n:String(id),x,y,active:true});
const table=(others=[])=>({format:'billiards-trainer',kind:'session',layout:{tableType:'pool',ballSet:'classic',tableL:2.54,tableW:1.27,ballR:.028575,balls:[ball(0,.35,.635),...others]},state:{pocketedLog:[]}});
const op=(s,o)=>C.reduce(s,o,s.leader);
function match(game='eight',levels=[3,3],lag=0){
 const snapshot=table(),s=C.initial({...meta,league:A.configure(game,levels)},snapshot);
 return op(op(op(s,{type:'admit',id:g,name:'Guest'}),{type:'start',snapshot}),{type:'apa-lag',player:h,winner:lag});
}
function layout(s,numbers,{groups=[null,null],score=s.score,hand=null,marker=null}={}){
 return {...s,score,snapshot:table(numbers.map((id,j)=>ball(id,1.3+j*.1,.3))),apa:{...s.apa,stage:'play',groups,hand,marker}};
}
function played(s,{first=null,pots=[],off=[],rail=[],preRail=false}={}){
 const drops=pots.map(v=>Array.isArray(v)?v:[v,0]),lost=[...drops.map(row=>row[0]),...off];
 const before=s.snapshot,after={...before,layout:{...before.layout,balls:before.layout.balls.filter(x=>x.id===0||!lost.includes(x.id))}};
 return op(s,{type:'trainer-shot',player:s.turn,shot:C.random(),before,snapshot:after,removed:lost.filter(n=>n>0),
  report:{first,scratch:lost.includes(0),railAfter:rail.length>0,apa:{pots:drops,off,rails:rail,preRail}}});
}
const cushions = ids=>ids.map(id=>[id,'right rail']);
function lagTable(game='eight'){
 const snapshot=table(),s=C.initial({...meta,league:A.configure(game,[3,3],2)},snapshot);
 return op(op(s,{type:'admit',id:g,name:'Guest'}),{type:'start',snapshot});
}
function roll(s,x,{rail='right rail',first=null,jawRest=false,drop=false}={}){
 const before=s.snapshot,l=before.layout,after={...before,layout:{...l,balls:l.balls.map(b=>b.id===0?{...b,x,active:!drop}:b)}};
 return op(s,{type:'trainer-shot',player:s.turn,shot:C.random(),before,snapshot:after,removed:[],
  report:{first,scratch:drop,apa:{pots:drop?[[0,0]]:[],off:[],rails:rail?[[0,rail]]:[],preRail:!!rail,jawRest}}});
}
test('a signed APA rest position survives loading without granting ball in hand',()=>{
 const s=layout(match('nine'),[1,2]);
 const l=s.snapshot.layout,[cue,one]=l.balls;
 Object.assign(cue,{x:l.tableL/2+.04,y:l.ballR*.75});
 Object.assign(one,{x:l.tableL/2-.04,y:l.tableW-l.ballR*.78});
 const file=JSON.stringify(s.snapshot),settled=Layouts.parse(file,{preserveSettledBalls:true});
 assert.deepEqual(settled.layout.balls,l.balls);
 assert.equal(A.setupProblem(s,settled),null);
 assert.match(A.setupProblem(s,Layouts.parse(file)),/The cue ball differs/);
 const moved=Layouts.parse(file,{preserveSettledBalls:true});moved.layout.balls[0].x+=.01;
 assert.match(A.setupProblem(s,moved),/The cue ball differs/);
 const hand={...s,apa:{...s.apa,hand:'table'}};
 assert.match(A.setupProblem(hand,settled),/fully on the cloth/);
 moved.layout.balls[0].y=.2;
 assert.equal(A.setupProblem(hand,moved),null);
});
test('APA recovery uses the saved balls and physics while retaining legal ball in hand and stroke settings',()=>{
 const s=layout(match('nine'),[1,2],{hand:'table'});
 const original=structuredClone(s.snapshot),local=structuredClone(s.snapshot);
 Object.assign(local.layout.balls[0],{x:.48,y:.52});
 local.layout.balls[1].x+=.06;
 local.layout.freeAim={x:1.2,y:.65};
 local.state={...local.state,speed:2.25,sideSpin:.18};
 assert.match(A.setupProblem(s,local),/Ball 1 differs/);
 const fixed=A.recoverySnapshot(s,local);
 assert.deepEqual(fixed.layout.balls.slice(1),original.layout.balls.slice(1));
 assert.deepEqual(fixed.layout.balls[0],local.layout.balls[0]);
 assert.deepEqual(fixed.layout.freeAim,local.layout.freeAim);
 assert.equal(fixed.state.speed,2.25);
 assert.equal(fixed.state.sideSpin,.18);
 assert.equal(A.setupProblem(s,fixed),null);
 assert.deepEqual(s.snapshot,original);
 fixed.layout.balls[0].y=0;
 assert.match(A.setupProblem(s,fixed),/fully on the cloth/);
 assert.equal(A.recoverySnapshot(s,fixed),null,'an ordinary invalid in-hand placement still requires the player to place the cue');
});
test('playable APA lag places two balls behind the head string, then automatically racks for the winner',()=>{
 const s=lagTable();
 assert(s.snapshot.layout.balls.every(b=>b.x<s.snapshot.layout.tableL*.25));
 assert.equal(s.snapshot.layout.balls.length,2);
 assert.deepEqual(A.lagFaces(s),[1,2]);
 const second=roll(s,.44);
 assert.equal(second.snapshot.layout.balls.find(b=>b.id===1).x,.44);
 assert.equal(second.turn,g);
 assert.deepEqual(A.lagFaces(second),[2,1]);
 assert.deepEqual(second.score,[0,0]);
 const won=roll(second,.21);
 assert.equal(won.apa.stage,'break');assert.equal(won.apa.lag,1);assert.equal(won.turn,g);
 assert.equal(A.lagFaces(won),null);
 assert.equal(won.snapshot.layout.balls.length,16);
 assert.deepEqual(won.score,[0,0]);assert.equal(won.apa.innings,0);
 const lost=roll(roll(lagTable('nine'),.09,{rail:'top rail'}),.55);
 assert.equal(lost.turn,g);assert.equal(lost.snapshot.layout.balls.length,10);
 assert.equal(roll(roll(s,.22),.10,{drop:true}).turn,h);
});
test('APA lag resets after contact, a jaw stop, a tie or two illegal results',()=>{
 const s=lagTable();
 for(const again of [roll(s,.12,{first:1}),roll(s,.05,{jawRest:true}),
  roll(roll(s,.42),.4205),roll(roll(s,.40,{rail:null}),.50,{rail:null})]){
  assert.equal(again.apa.stage,'lag');assert.equal(again.turn,h);assert.equal(again.apa.lagPlay.attempt,2);
  assert.deepEqual(again.apa.lagPlay.results,[null,null]);assert.equal(again.snapshot.layout.balls.length,2);
 }
});
test('APA handicap races and team points use the official tables',()=>{
 assert.deepEqual(A.targets('eight',[2,7]),[2,7]);
 assert.deepEqual(A.targets('eight',[5,7]),[3,5]);
 assert.deepEqual(A.targets('eight',[4,7]),[2,5]);
 assert.deepEqual(A.targets('nine',[1,9]),[14,75]);
 assert.deepEqual(A.matchPoints('eight',[3,0],[4,4],0),[3,0]);
 assert.deepEqual(A.matchPoints('eight',[3,2],[4,4],0),[2,1]);
 assert.deepEqual(A.matchPoints('nine',[14,68],[1,9],0),[12,8]);
 assert.deepEqual(A.matchPoints('nine',[2,75],[1,9],1),[0,20]);
});
test('legal, illegal, scratched and mixed-category 8-ball breaks',()=>{
 const a=match(),r=a.snapshot.layout.balls.filter(b=>b.id!==0).sort((x,y)=>x.x-y.x),first=r[0].id;
 const only=played(a,{first,pots:[1,2]});
 assert.deepEqual(only.apa.groups,['solids','stripes']);assert.equal(only.turn,h);
 const both=played(a,{first,pots:[1,9]});
 assert.deepEqual(both.apa.groups,[null,null]);
 const foul=played(a,{first,pots:[0,1]});
 assert.equal(foul.apa.hand,'kitchen');assert.equal(foul.turn,g);
 assert.deepEqual(foul.apa.groups,[null,null]);assert.ok(foul.snapshot.layout.balls.find(b=>b.id===0).x<foul.snapshot.layout.tableL*.25);
 assert.equal(played(a,{first:8,pots:[0]}).turn,g);
 assert.equal(played(a,{first:r[4].id,pots:[9]}).lastOutcome,'rerack');
 assert.equal(played(a,{first,rail:cushions([1,2,3,4]),preRail:true}).lastOutcome,'rerack');
 assert.equal(played(a,{first:null,pots:[0]}).turn,h,'the rack must be struck for the illegal-break scratch to change the breaker');
 assert.equal(played(a,{first,pots:[8]}).score[0],1);
 assert.equal(played(a,{first,pots:[8,0]}).score[1],1);
});
test('after a scratch APA 9-ball gives full-table ball in hand and spots the nine',()=>{
 const s=played(match('nine'),{first:1,pots:[0,2,9]});
 assert.equal(s.apa.hand,'table');assert.equal(s.turn,g);
 assert.ok(s.snapshot.layout.balls.some(b=>b.id===9));
 assert.equal(s.apa.dead,1);assert.equal(s.score[0],0);
 assert.equal(played(match('nine'),{first:2,pots:[3]}).lastOutcome,'rerack');
 const onSnap=played(match('nine'),{first:1,pots:[9]});
 assert.equal(onSnap.score[0],2);assert.equal(onSnap.apa.dead,8);
 assert.equal(onSnap.apa.rack,2);assert.equal(onSnap.turn,h);
});
test('8-ball marker, early 8, on-8 scratch versus table scratch, and unmarked calls',()=>{
 const a=layout(match(),[8,9],{groups:['solids','stripes'],marker:3});
 assert.equal(played(a,{first:8,pots:[[8,3]]}).score[0],1);
 assert.equal(played(a,{first:8,pots:[[8,1]]}).score[1],1);
 assert.equal(played(a,{first:8,pots:[0]}).score[1],1);
 const miss=played(a);
 assert.equal(miss.score[1],0);assert.equal(miss.apa.hand,'table');assert.equal(miss.turn,g);
 const early=played(layout(match(),[6,8,9],{groups:['solids','stripes'],marker:3}),{first:6,pots:[6,[8,3]]});
 assert.equal(early.score[1],1);
 const unmarked=played(layout(match(),[8,9],{groups:['solids','stripes']}),{first:8,pots:[[8,1]]});
 assert.equal(unmarked.apa.stage,'unmarked');
 assert.throws(()=>op(unmarked,{type:'apa-unmarked',player:h,waive:true}),/opponent/);
 assert.equal(op(unmarked,{type:'apa-unmarked',player:g,waive:false}).score[1],1);
 assert.equal(op(unmarked,{type:'apa-unmarked',player:g,waive:true}).score[0],1);
});
test('9-ball follows lowest-ball contact, scores pots, and caps points at the target',()=>{
 const race=layout(match('nine',[1,4]),[1,2,9],{score:[13,0]});
 const done=played(race,{first:1,pots:[1,9]});
 assert.equal(done.apa.stage,'done');assert.equal(done.score[0],14);assert.equal(done.apa.winner,0);
 assert.deepEqual(done.apa.matchPoints,[20,0]);
 const foul=played(layout(match('nine'),[1,2,9]),{first:2,pots:[2,9]});
 assert.equal(foul.score[0],0);assert.equal(foul.apa.dead,1);
 assert(foul.snapshot.layout.balls.some(b=>b.id===9));
 const combo=played(layout(match('nine'),[1,2,9]),{first:1,pots:[9]});
 assert.equal(combo.score[0],2);assert.equal(combo.apa.dead,2);
});
test('normal play requires a legal rail or pocket, and only the cue can move when in hand',()=>{
 const s=layout(match(),[1,2,8,12],{groups:['solids','stripes']});
 assert.equal(played(s,{first:1}).lastOutcome,'foul');
 assert.equal(played(s,{first:1,rail:cushions([0])}).lastOutcome,'miss');
 const modified={...s.snapshot,layout:{...s.snapshot.layout,balls:s.snapshot.layout.balls.map(b=>b.id===1?{...b,x:b.x+.1}:b)}};
 assert.match(A.setupProblem(s,modified),/Ball 1 differs/);
 const moved={...s.snapshot,layout:{...s.snapshot.layout,balls:s.snapshot.layout.balls.map(b=>b.id===0?{...b,x:.75}:b)}};
 assert.match(A.setupProblem({...s,apa:{...s.apa,hand:'kitchen'}},moved),/head string/);
 assert.equal(A.setupProblem({...s,apa:{...s.apa,hand:'table'}},moved),null);
 assert.throws(()=>op(s,{type:'pass',player:h}),/APA match controls/);
});
test('mutual rulings correct a shot from its signed evidence and time-outs follow skill-level allowances',()=>{
 let s=played(layout(match('nine',[4,2]),[1,2,9]),{first:1,pots:[1]});
 s=op(s,{type:'apa-ruling',player:g,kind:'foul'});
 assert.throws(()=>op(s,{type:'apa-decide',player:g,agree:true}),/other player/);
 s=op(s,{type:'apa-decide',player:h,agree:true});
 assert.equal(s.score[0],0);assert.equal(s.apa.dead,1);assert.equal(s.turn,g);
 s=op(s,{type:'apa-timeout',player:g,at:1000});
 assert.equal(s.apa.clock.until,61000);
 s=op(s,{type:'apa-end-timeout',player:g});
 s=op(s,{type:'apa-timeout',player:g,at:2001});
 s=op(s,{type:'apa-end-timeout',player:g});
 assert.throws(()=>op(s,{type:'apa-timeout',player:g,at:3000}),/No time-outs/);
 const stalemate=op(op(s,{type:'apa-ruling',player:g,kind:'stalemate'}),{type:'apa-decide',player:h,agree:true});
 assert.equal(stalemate.apa.rack,2);assert.equal(stalemate.turn,h);assert.equal(stalemate.apa.finished.at(-1).winner,null);
});
