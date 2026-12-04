'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const entry=fs.readFileSync('live-together-providers.js','utf8');
const room='R'.repeat(43),uid='test-uid',frame='p'+'S'.repeat(16)+'.encrypted';
function harness(host,{lobby=false,exists=true,concurrent=false,stall=false}={}){
 const requests=[],closers=[],received=[];let snapshots=0;
 let listeners=[];
 const context=vm.createContext({URL,URLSearchParams,AbortController,AbortSignal,TextDecoderStream,Response,ReadableStream,setTimeout:(fn,ms)=>setTimeout(fn,stall&&[1000,4000,5000].includes(ms)?25:ms),clearTimeout,
  location:{protocol:'https:',hostname:'example.test'},
  BILLIARDS_TOGETHER_CONFIG:{firebase:{public:true,apiKey:'test-fixture-key',databaseURL:'https://example.firebaseio.com',firestoreProject:'example-test'}},
  BilliardsTogether:{fmt:v=>typeof v==='string'&&/^[\w-]{22}$/.test(v),random:()=>('S'.repeat(22)),load:()=>({uid,id:'fixture',expires:Date.now()+600000}),frameLimit:56000},
  fetch:async(target,opt)=>{
   const u=new URL(target),method=opt?.method||'GET';
   requests.push([u.pathname,method,opt?.body?JSON.parse(opt.body):undefined]);
   if(method==='GET'&&(u.pathname.endsWith('/lease.json')||u.pathname.endsWith('/'+room)))return Response.json({}, {status:403});
   if(lobby&&method==='PUT'&&u.pathname.endsWith('/lease.json')){exists=true;return Response.json({}, {status:concurrent?403:200});}
   if(u.pathname.endsWith('/mail.json')){
    if(lobby&&!exists)return Response.json({}, {status:403});
    if(opt?.headers?.Accept==='application/json')return Response.json(stall&&++snapshots>1?{slot:frame}:null);
    const r=new ReadableStream({start(c){if(!stall)c.enqueue(Buffer.from('event: put\ndata: {"data":null}\n\n'));closers.push(()=>{try{c.close();}catch{}});opt.signal.addEventListener('abort',()=>{try{c.close();}catch{}});}});
    return new Response(r);
   }
   return Response.json(u.pathname.endsWith(':runQuery')?[]:{});
  }
 });
 vm.runInContext(entry,context);
 const transports=context.BilliardsTogetherProviders.create(source=>({room,host,lobby,receive(v){received.push(v);},status:up=>{if(up)for(const fire of listeners)fire(source);}}));
 async function start(){
  const names=new Set();const done=new Promise(ok=>listeners.push(s=>{names.add(s);if(names.size===(lobby?1:2))ok();}));
  transports.primary.start();transports.backup?.start();
  let timer;try{await Promise.race([done,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Transports not ready; requests: '+JSON.stringify(requests.map(x=>x.slice(0,2))))),2000);})]);}finally{clearTimeout(timer);}
 }
 return {requests,received,transports,start,close(){transports.primary.close();transports.backup?.close();for(const f of closers)f();listeners=[];}};
}
test('public host registers both relays before sending frames; guest never attempts to register', {timeout:5000},async()=>{
 const h=harness(true),g=harness(false);
 try{
  await h.start();await g.start();
  const hostOpen=h.requests.find(([path,method])=>method==='PUT'&&path===`/cuePlayPublicV1/open/${uid}.json`);
  assert.equal(hostOpen[2].room,room);
  assert.equal(h.requests.find(([path,method])=>method==='PUT'&&path.endsWith('/lease.json'))[2].owner,uid);
  const commit=h.requests.find(([path])=>path.endsWith(':commit'))[2].writes;
  assert.equal(commit.length,2);
  assert(commit[0].update.name.endsWith('/cuePlayPublicStartsV1/'+uid));
  assert(commit[1].update.name.endsWith('/cuePlayPublicRoomsV1/'+room));
  assert(commit[1].currentDocument.exists===false);
  assert(g.requests.every(([path])=>path.endsWith('/mail.json')||path.endsWith(':runQuery')));
  await g.transports.primary.send(frame);await g.transports.backup.send(frame);
  assert.equal(g.requests.find(([_,method])=>method==='PUT')[2],frame);
  assert(g.requests.find(([path])=>path.endsWith(':commit'))[2].writes[0].update.name.endsWith(`/cuePlayPublicRoomsV1/${room}/frames/${uid}:${'S'.repeat(22)}:p0`));
 }finally{h.close();g.close();}
});

test('lobby visitors use only RTDB and can join a lease just opened by a concurrent visitor', {timeout:5000},async()=>{
 const existing=harness(true,{lobby:true}),fresh=harness(true,{lobby:true,exists:false}),race=harness(true,{lobby:true,exists:false,concurrent:true});
 try{
  await Promise.all([existing.start(),fresh.start(),race.start()]);
  assert.equal(existing.transports.backup,undefined);
  assert.deepEqual(existing.requests.map(x=>x[1]),['GET','GET']);
  for(const visitor of [fresh,race]){
   assert.deepEqual(visitor.requests.map(x=>x[1]),['GET','PUT','PUT','GET','GET']);
   assert(visitor.requests[4][0].endsWith('/mail.json'));
  }
 }finally{existing.close();fresh.close();race.close();}
});

test('a buffered lobby stream still publishes presence and reads arrivals through authenticated snapshots',{timeout:5000},async()=>{
 const p=harness(true,{lobby:true,stall:true});
 try{
  await p.start();
  await p.transports.primary.send(frame);
  const deadline=Date.now()+1500;
  while(!p.received.length&&Date.now()<deadline)await new Promise(r=>setTimeout(r,25));
  assert.equal(p.received[0],frame);
  assert(p.requests.filter(([path])=>path.endsWith('/mail.json')).length>=3);
 }finally{p.close();}
});
