const {test}=require('node:test'),assert=require('node:assert/strict');
const E=require('../play-engine'),P=require('../live-play'),L=require('../live-session');
const H=require('../live-handoff');
const games=Object.keys(E.games);
test('all 20 real-table games produce seat-filtered online projections',()=>{
 assert.equal(games.length,20);
 for(const game of games){
  const count=E.games[game].min;
  const s=E.create({game,names:Array.from({length:count},(_,i)=>'Player '+i),mode:'real',seed:42});
  for(let seat=0;seat<count;seat++){
   const v=P.view(s,seat);assert.equal(v.you,seat);assert.equal(v.game,game);
   for(const key of ['deck','pending','rng','votes','saboteur','remaining','localHostSeat','localPlayerStats'])assert(!Object.hasOwn(v,key),game+' '+key);
   assert(v.players.every(p=>Object.keys(p).sort().join(',')==='name,stat'));
  }
 }
});
test('private Poker choices are limited to an approved active seat and current revision',()=>{
 let s=E.create({game:'poker',names:['A','B'],mode:'real',seed:77});
 s=E.reduce(s,{type:'ready'});s=E.reduce(s,{type:'shot',potted:[1],made:true});
 const a=s.active,b=1-a,msg={type:'choose',index:0,revision:2,id:'audit-355-01'};
 assert(P.view(s,a).private.choices?.length===2);
 assert(!Object.hasOwn(P.view(s,b).private,'choices'));
 assert.deepEqual(P.action(s,a,msg,2),{type:'choose',index:0});
 assert.equal(P.action(s,b,msg,2),null);
 assert.equal(P.action(s,a,msg,3),null);
 assert.equal(P.action({...s,localPaused:true},a,msg,2),null);
 assert.equal(P.action(s,a,{...msg,index:99},2),null);
 assert.equal(P.view({...s,localHostSeat:a},a),null);
});
test('seat-specific data is encrypted and tampered or wrong-seat packets are rejected',async()=>{
 const alice=L.random(),bob=L.random(),a=await L.keys(alice),b=await L.keys(bob);
 assert.notEqual(a.room,b.room);assert.notEqual(a.room,alice);
 const packet=await L.seal(a.key,'host',{private:'the queen of clubs'});
 assert(!packet.includes('queen'));
 assert.deepEqual(await L.unseal(a.key,'host',packet),{private:'the queen of clubs'});
 await assert.rejects(()=>L.unseal(b.key,'host',packet));
 await assert.rejects(()=>L.unseal(a.key,'guest',packet));
 const [iv,body]=packet.split('.');await assert.rejects(()=>L.unseal(a.key,'host',iv+'.'+(body[0]==='X'?'Y':'X')+body.slice(1)));
 assert.equal(new URL(L.invite(alice,'https://example.test/trainer/play.html')).search,'');
 assert.equal(new URL(L.invite(alice,'https://example.test/trainer/play.html')).hash,'#live='+alice);
});
test('invite names the host relay without exposing the capability in HTTP query',()=>{
 const token=L.random(),link=L.invite(token,'https://trainer.test/game/index.html','wss://billiards-live.alice.workers.dev');
 const u=new URL(link);
 assert.equal(u.search,'');
 assert.deepEqual(L.invitation(u.hash),{token,relay:'wss://billiards-live.alice.workers.dev/'});
 for(const name of ['127.0.0.1:7680','alice.workers.dev.evil.test','evil@x.alice.workers.dev','x.alice.workers.dev/socket','attacker.test']){
  assert.equal(L.invitation('#'+new URLSearchParams({live:token,relay:name})),null);
 }
});
test('checkpoint preserves exact table and seat-owned scores and turns after role changes',async()=>{
 const cp={v:1,room:L.random(12),seq:5,rev:7,mode:'match',score:[3,8],turn:'guest',file:{
  format:'billiards-trainer',kind:'session',layout:{balls:[{id:0,x:.2772727227,y:1.1121121121}]}
 }};
 const packed=await H.pack(cp);
 assert.deepEqual(await H.unpack(packed),cp);
 assert.deepEqual(H.adopt(cp,'guest'),{mode:'match',score:[8,3],turn:'host',rev:8});
 assert.deepEqual(H.adopt(cp,'host'),{mode:'match',score:[3,8],turn:'guest',rev:8});
 await assert.rejects(()=>H.unpack({plain:{...cp,score:[-1,0]}}));
 await assert.rejects(()=>H.unpack({gzip:'obviously not a gzip'}));
});
