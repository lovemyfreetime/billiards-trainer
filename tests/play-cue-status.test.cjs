'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),S=require('../cue-play-trainer-status');
const seats=[{id:'instructor',name:'Coach'},{id:'student',name:'Learner'}];
const data=(id,mode,turn,other={})=>({id,mine:true,quorum:true,state:{phase:'playing',mode,chair:'instructor',turn,seats,...other}});
test('no Trainer status while solo, before a guest joins or after ending',()=>{
 assert.equal(S.trainerState(null),null);
 assert.equal(S.trainerState({...data('instructor','lesson','instructor',{phase:'waiting',seats:seats.slice(0,1)})}),null);
 assert.equal(S.trainerState(data('student','lesson','instructor',{phase:'ended'})),null);
});
test('lesson role and match turn use confirmed state and only the instructor can transfer control',()=>{
 assert.deepEqual(S.trainerState(data('instructor','lesson','student')).control,{target:'instructor',label:'Take Control',disabled:false});
 assert.equal(S.trainerState(data('student','lesson','student')).control,null);
 assert.equal(S.trainerState(data('student','lesson','student')).turn,'You have control');
 assert.equal(S.trainerState(data('instructor','match','student')).turn,'Learner to shoot');
 assert.equal(S.trainerState(data('student','match','student')).turn,'Your shot');
 assert.deepEqual(S.trainerState({...data('instructor','lesson','instructor'),quorum:false}).control,{label:'Reconnect',retry:true});
});
test('cross-view Play presence omits private seat data, expires, and clears on leaving',()=>{
 let saved;
 global.localStorage={getItem:()=>saved,setItem:(_k,v)=>{saved=v;},removeItem:()=>{saved=null;}};
 S.setPlay({name:'Pool Poker',players:seats,active:1,you:0,private:{hand:['secret']}});
 assert.deepEqual(S.readPlay(),{kind:'play',title:'Pool Poker',turn:'Learner is up'});
 assert.doesNotMatch(saved,/secret|private|hand/);
 assert.equal(S.readPlay(Date.now()+31000),null);
 S.setPlay(null);assert.equal(S.readPlay(),null);
});

test('APA score strip uses each handicap target, keeps names in seat order, and distinguishes games from points',()=>{
 const view=data('student','match','student',{score:[1,0],apa:{game:'eight',rack:2,innings:5,levels:[7,5],
  targets:[5,3],stage:'play',groups:['stripes','solids'],defenses:[2,1],matchPoints:null}});
 const model=S.trainerState(view).scoreboard;
 assert.equal(model.units,'games');
 assert.deepEqual(model.players.map(x=>[x.name,x.level,x.score,x.target,x.active]),[['Coach',7,1,5,false],['Learner',5,0,3,true]]);
 const resumed=S.trainerState({...view,quorum:false}).scoreboard;
 assert.deepEqual(resumed.players.map(x=>x.score),[1,0]);
 assert(resumed.players.every(x=>!x.active));
 const nine=S.scoreState({...view.state,score:[25,19],apa:{...view.state.apa,game:'nine',stage:'done',dead:3,winner:1,targets:[31,19],groups:[null,null],matchPoints:[7,13]}});
 assert.equal(nine.units,'points');
 assert.deepEqual(nine.players.map(x=>x.matchPoints),[7,13]);assert.equal(nine.dead,3);assert.equal(nine.winner,1);
});

test('APA setup names the host and never signals a turn before the breaker is chosen',()=>{
 const state={leader:'instructor',score:[0,0],apa:{game:'eight',rack:1,innings:0,stage:'lag',levels:[7,5],targets:[5,3],groups:[null,null],defenses:[0,0]}};
 const host=S.trainerState({...data('instructor','match','instructor',state),leader:true});
 assert.equal(host.tone,'waiting');assert.deepEqual(host.control,{label:'Choose first breaker',breaker:true});
 const guest=S.trainerState(data('student','match','instructor',state));
 assert.equal(guest.tone,'waiting');assert.equal(guest.turn,'Waiting for Coach to pick the breaker');
 assert.equal(guest.control,null);assert(guest.scoreboard.players.every(p=>!p.active));
});
test('an unmarked 8-ball pauses both turn indicators and directs the call to the opponent',()=>{
 const state={score:[1,2],apa:{game:'eight',rack:3,innings:4,levels:[5,6],targets:[4,5],
  stage:'unmarked',review:{shooter:0,pocket:2},groups:['stripes','solids'],defenses:[0,1]}};
 const shooter=S.trainerState(data('instructor','match','instructor',state)),opponent=S.trainerState(data('student','match','instructor',state));
 assert.equal(shooter.turn,'Waiting for Learner to rule on the 8-ball');
 assert.equal(shooter.control.label,'View ruling');
 assert.equal(opponent.turn,'Your call on the 8-ball');
 assert.equal(opponent.control.label,'Make ruling');
 assert.equal(opponent.tone,'decision');
 assert(opponent.scoreboard.players.every(p=>!p.active));
 assert.equal(S.decisionState(state,'student'),null);
 const proposed={...state,apa:{...state.apa,stage:'play',review:null,ruling:{by:1,kind:'frozen',ball:6,rail:'left rail'}}};
 assert.equal(S.trainerState(data('instructor','match','instructor',proposed)).control.label,'Make ruling');
 assert.deepEqual(S.trainerState(data('student','match','instructor',proposed)).scoreboard.players.map(p=>p.active),[false,false]);
});

test('each match player gets a refresh and the scorecard shows confirmed stats while reconnecting',()=>{
 const view={...data('student','match','student',{score:[2,1],lobbyQueue:'bcapl',
  stats:{instructor:{shots:3,potted:2,fouls:1},student:{shots:1,potted:1,fouls:0}}}),quorum:false,hostOnline:false,onlineSeats:['student']};
 const projected=S.trainerState(view);
 assert.equal(projected.refresh,true);
 assert.equal(projected.turn,'Reconnecting…');
 assert.equal(projected.scoreboard.title,'BCA Pool League');
 assert.deepEqual(projected.scoreboard.players.map(x=>[x.name,x.score,x.stats.shots,x.online]),[['Coach',2,3,false],['Learner',1,1,true]]);
 assert.equal(S.trainerState({...view,id:'instructor'}).refresh,true);
 assert.deepEqual(['bcapl','usapl','ultimate'].map(lobbyQueue=>S.leagueState({lobbyQueue}).practice),[true,true,true]);
 assert.equal(S.leagueState({apa:{game:'nine'}}).practice,false);
});
