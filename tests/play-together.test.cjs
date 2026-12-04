'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
if(!globalThis.crypto)globalThis.crypto=crypto.webcrypto;
const storage=new Map();
globalThis.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
const C=require('../live-together-core'),issuer=require('../deploy/play-together/netlify/functions/room-pass');
test('a 22-character link identifies a signed invite without including the cloud endpoint, and its wire data is authenticated',async()=>{
 const {token,manifest}=await C.makeInvite('lesson','Instructor',2,true);
 const url=C.inviteURL(token,'https://example.com/trainer/');
 assert.match(url,/^https:\/\/example\.com\/trainer\/index\.html\?train=1#invite=[-_\w]{22}$/);
 assert.equal(C.readInvite(new URL(url).hash),token);
 const parsed=await C.validateInvite(token,manifest);
 assert.equal(C.uiText(parsed.mode,parsed.continued).join,'Continue Lesson');
 assert.equal(C.uiText('match',false).join,'Join Game');
 assert.equal(C.uiText('play',false,'Poker Pool').join,'Join Game');
 assert.equal(C.uiText('lesson',false).join,'Join Lesson');
 await assert.rejects(C.validateInvite(C.random(),manifest));
 await assert.rejects(C.validateInvite(token,{...manifest,m:manifest.m.replace('Instructor','Other')}));
 const n=await C.names(token),other=await C.names(C.random());
 const packet=await C.encrypt(n.key,manifest,n.room);
 assert.deepEqual(await C.decrypt(n.key,packet,n.room),manifest);
 await assert.rejects(C.decrypt(n.key,packet,other.room));
 await assert.rejects(C.decrypt(other.key,packet,n.room));
});
test('two seats cannot complete a handoff on one vote; scores survive a settled shot and a confirmed handoff; lesson authority stays separate',async()=>{
 const root=await C.identity(),second=C.random(),fourth=C.random();
 const table={format:'billiards-trainer',kind:'session',layout:{tableL:2,tableW:1,balls:[{id:0,x:0.4,y:0.3},{id:2,x:1,y:0.6}]}};
 const init=C.initial({from:root.id,name:'One',capacity:4,mode:'match'},table,[2,1]);
 const room=await C.hash('room'),j=new C.Journal(init,'genesis',room);
 const make=(op,from=root)=>from.sign('propose',{room,term:j.state.term,base:j.tip,op});
 const first=await j.proposal(await make({type:'admit',id:second,name:'Two'}));
 const own=await j.vote(root,first);
 await j.apply({proposal:first.packet,votes:[own]});
 const next=await j.proposal(await make({type:'handoff',to:second}));
 const ownAgain=await j.vote(root,next);
 await assert.rejects(j.apply({proposal:next.packet,votes:[ownAgain,ownAgain]}),/enough players/);
 const other=await j.proposal(await make({type:'admit',id:fourth,name:'Four'}));
 await assert.rejects(j.vote(root,other),/acknowledged/);
 const full={...j.state,phase:'playing',seats:[...j.state.seats,{id:C.random(),name:'Three'},{id:fourth,name:'Four'}]};
 assert.equal(C.majority(full),3);
 const settled={...table,layout:{...table.layout,balls:[table.layout.balls[0]]}};
 const scored=C.reduce(full,{type:'shot',player:root.id,shot:C.random(),snapshot:settled,removed:[2,2]},root.id);
 assert.deepEqual(scored.score,[3,1,0,0]);
 assert.equal(scored.turn,second);
 const nextHost=C.reduce(scored,{type:'handoff',to:second},root.id);
 assert.equal(nextHost.leader,second);
 assert.equal(nextHost.snapshot,settled);
 assert.deepEqual(nextHost.score,scored.score);
 const lesson=C.reduce({...full,mode:'lesson',chair:root.id},{type:'handoff',to:second},root.id);
 assert.equal(lesson.chair,root.id);
});
test('backup JWT is short lived and grants publish and subscribe only to the one room',async()=>{
 const keys=await C.names(C.random()),device=C.random();
 const token=issuer.issue({cap:keys.cap,device},'test.application:exampleSecret',1000);
 const [h,b,signature]=token.split('.'),claims=JSON.parse(Buffer.from(b,'base64url'));
 assert.deepEqual(JSON.parse(claims['x-ably-capability']),{['btg:'+keys.room]:['publish','subscribe']});
 assert.equal(claims['x-ably-clientId'],device);
 assert.equal(claims.exp,2800);
 assert.equal(signature,crypto.createHmac('sha256','exampleSecret').update(h+'.'+b).digest('base64url'));
});

test('the independent issuer rejects a missing pilot grant and bounds credentials to the test window',async()=>{
 const {handler}=require('../deploy/play-together/netlify/functions/room-pass.js');
 const names=['BTG_APP_ORIGINS','BTG_ABLY_KEY','BTG_PILOT_PASS','BTG_PILOT_EXPIRES_SECONDS'];
 const before=Object.fromEntries(names.map(k=>[k,process.env[k]]));
 const grant='G'.repeat(22),deadline=Math.floor(Date.now()/1000)+90;
 Object.assign(process.env,{BTG_APP_ORIGINS:'https://example.org',BTG_ABLY_KEY:'id.name:test-signing-value',BTG_PILOT_PASS:grant,BTG_PILOT_EXPIRES_SECONDS:String(deadline)});
 const req=(fields,origin='https://example.org')=>({httpMethod:'POST',headers:{origin},body:JSON.stringify({cap:'C'.repeat(43),device:'D'.repeat(22),...fields})});
 try{
  assert.equal((await handler(req({}))).statusCode,403);
  assert.equal((await handler(req({grant},'https://different.example'))).statusCode,403);
  const ok=await handler(req({grant}));assert.equal(ok.statusCode,200);
  const claims=JSON.parse(Buffer.from(JSON.parse(ok.body).token.split('.')[1],'base64url'));
  assert.equal(claims.exp,deadline);
 }finally{for(const k of names){if(before[k]===undefined)delete process.env[k];else process.env[k]=before[k];}}
});
