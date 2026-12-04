'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),C=require('../live-together-core');
const values=new Map();globalThis.localStorage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)};
const lobby=import('../cue-play-lobby.mjs');
test('game queues do not cross, and the Learning Lobby pairs opposite roles',async()=>{
 const {compatible}=await lobby;
 assert.equal(compatible({queue:'nine',role:'player'},{queue:'nine',role:'player'}),true);
 assert.equal(compatible({queue:'eight',role:'player'},{queue:'nine',role:'player'}),false);
 assert.equal(compatible({queue:'learning',role:'student'},{queue:'learning',role:'student'}),false);
 assert.equal(compatible({queue:'learning',role:'student'},{queue:'learning',role:'instructor'}),true);
});
test('an instructor hosts a mutually derived lesson, and a third ECDH key cannot derive its private token',async()=>{
 const {deriveMatch}=await lobby,{subtle}=crypto;
 async function visitor(role){
  const pair=await subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const {x,y}=await subtle.exportKey('jwk',pair.publicKey);
  return {key:pair.privateKey,data:{id:C.random(),queue:'learning',role,ticket:C.random(),pub:{x,y}}};
 }
 const a=await visitor('student'),b=await visitor('instructor'),outsider=await visitor('student');
 const request=C.random(),d=await deriveMatch(C,subtle,a.key,a.data,b.data,request,a.data.id);
 const e=await deriveMatch(C,subtle,b.key,b.data,a.data,request,a.data.id);
 const f=await deriveMatch(C,subtle,outsider.key,a.data,b.data,request,a.data.id);
 assert.equal(d.token,e.token);assert.notEqual(d.token,f.token);
 assert.equal(d.host,false);assert.equal(e.host,true);assert.equal(d.expectedHost,b.data.id);
 assert.equal(e.lobby.peer,a.data.id);assert.equal(d.lobby.nonce,e.lobby.nonce);
});
test('a lobby manifest reserves the second seat and leaves the original practice snapshot unchanged',async()=>{
 const {rack}=await lobby,device=await C.identity(),guest=C.random();
 const args={peer:guest,nonce:C.random(),queue:'nine'};
 const made=await C.makeInvite('match','Host',2,false,null,false,args);
 assert.equal(made.token,await C.tokenFor(device.id,args.nonce));
 const signed=await C.validateInvite(made.token,made.manifest);
 const original={format:'billiards-trainer',kind:'session',layout:{tableType:'pool',ballSet:'classic',tableL:2.54,tableW:1.27,ballR:.028575,balls:[]},state:{}};
 const eight=rack(original,'eight'),nine=rack(original,'nine');
 assert.equal(original.layout.balls.length,0);assert.equal(eight.layout.balls.length,16);
 assert.deepEqual(nine.layout.balls.map(b=>b.id).sort((x,y)=>x-y),Array.from({length:10},(_,i)=>i));
 const waiting=C.initial(signed,nine);
 assert.throws(()=>C.reduce(waiting,{type:'admit',id:C.random(),name:'Unmatched'},device.id),/no open seat/);
 assert.equal(C.reduce(waiting,{type:'admit',id:guest,name:'Guest'},device.id).seats.length,2);
});
