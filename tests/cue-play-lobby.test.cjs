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

test('the match list shows hosts across formats and derives one private match without user codes',{timeout:12_000},async t=>{
 const {open}=await lobby,peers=new Set(),cards=[],outcomes=[];
 const busy=ms=>new Promise(ok=>setTimeout(ok,ms));
 async function until(fn){
  for(let i=0;i<150;i++){const value=fn();if(value)return value;await busy(20);}
  assert.fail('lobby condition was not reached');
 }
 function env(id){
  return {crypto,BilliardsTogether:{...C,identity:async()=>({id})},BilliardsTogetherNetwork:{
   async open(channel,events,options){
    assert.equal(options.lobby,true);assert.equal(options.direct,false);
    let closed=false;
    const peer={channel,events};return {
     start(){peers.add(peer);events.status({primary:true});},
     reconnect(){events.status({primary:true});},
     async send(type,data){
      if(closed)throw Error('closed');if(type==='lobby-presence')cards.push(data.presence);
      const packet={...data,type,from:id,at:Date.now()};
      for(const other of peers)if(other!==peer&&other.channel===channel)queueMicrotask(()=>other.events.message(packet));
     },
     close(){closed=true;peers.delete(peer);}
    };
   }
  }};
 }
 const ids=Array.from({length:4},()=>C.random()),list=new Map(),sessions=[];
 t.after(()=>{for(const s of sessions)s.close();});
 async function user(i,intent,queue,name){
  const s=await open({intent,queue,name,change:v=>list.set(i,v),match:v=>outcomes.push({who:i,...v})},env(ids[i]));
  sessions.push(s);return s;
 }
 await user(0,'host','eight','Table Eight');
 await user(1,'host','learning','Lessons Host');
 const guest=await user(2,'join','open','Visiting Player');
 await user(3,'join','open','Other Visitor');
 const found=await until(()=>list.get(2)?.matches.length===2&&list.get(2).matches);
 assert.deepEqual(found.map(p=>[p.name,p.queue]),[['Lessons Host','learning'],['Table Eight','eight']]);
 assert.ok(cards.every(c=>c.intent==='host'&&!('token' in c)));
 assert.equal(guest.join(ids[3]),false,'browsing players should not be possible to join');
 assert.equal(guest.join(ids[0]),true);
 assert.equal(guest.join(ids[1]),false,'the same visitor must not open two matches');
 await until(()=>outcomes.length===2);
 const host=outcomes.find(p=>p.who===0),joined=outcomes.find(p=>p.who===2);
 assert.equal(host.host,true);
 assert.equal(joined.host,false);
 assert.equal(host.token,joined.token);
 assert.equal(joined.expectedHost,ids[0]);
 assert.equal(host.lobby.peer,ids[2]);
 assert.equal(joined.queue,'eight');
 assert.notEqual(host.token,found[1].ticket);
});
