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
 assert.equal(S.trainerState({...data('instructor','lesson','instructor'),quorum:false}).control,null);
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
