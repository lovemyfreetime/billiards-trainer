'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{webcrypto}=require('node:crypto');
const sources=['live-together-core','live-together-network','live-together-match'].map(f=>fs.readFileSync(f+'.js','utf8'));
const table={format:'billiards-trainer',kind:'session',layout:{tableL:2.54,tableW:1.27,balls:[{id:0,x:1,y:.25},{id:1,x:1.5,y:.64}]}};
const result={...table,layout:{...table.layout,balls:[{id:0,x:1.12,y:.66}]}};
function storage(){const d=new Map();return {getItem:k=>d.get(k)||null,setItem:(k,v)=>d.set(k,v),removeItem:k=>d.delete(k)};}
async function until(fn,label,timeout=18000){
 const end=Date.now()+timeout;
 while(Date.now()<end){if(fn())return;await new Promise(ok=>setTimeout(ok,60));}
 throw Error('Timeout: '+label);
}
test('12 seats share a match on a bounded relay, survive failover and preserve rejoin and control', {timeout:45000},async()=>{
 const pools={primary:new Set(),backup:new Set()},disabled=new Set(),counts={primary:0,backup:0},players=[];
 function device(){
  const ctx=vm.createContext({crypto:webcrypto,TextEncoder,TextDecoder,TextDecoderStream,CompressionStream,DecompressionStream,Blob,Response,URL,URLSearchParams,AbortSignal,AbortController,btoa,atob,
   setTimeout,clearTimeout,setInterval,clearInterval,sessionStorage:storage(),localStorage:storage(),
   BilliardsTogetherProviders:{enabled:()=>true,create(args){return Object.fromEntries(Object.keys(pools).map(name=>{
    const p=args(name);let up=false;
    const slot={p,stop(){up=false;p.status(false);}};
    return [name,{ready:()=>up,start(){if(disabled.has(name))return;up=true;pools[name].add(slot);queueMicrotask(()=>p.status(true));},
     send(wire){if(!up)throw Error('offline');counts[name]++;for(const to of pools[name])if(to!==slot&&to.p.room===p.room)queueMicrotask(()=>to.p.receive(wire));},
     close(){pools[name].delete(slot);slot.stop();}}];
   }));}}
  });
  for(const text of sources)vm.runInContext(text,ctx);
  return ctx;
 }
 try{
  const host=device(),match=await host.BilliardsTogetherMatch.open({host:true,mode:'match',name:'Host',capacity:12,snapshot:table});players.push(match);
  const guests=await Promise.all(Array.from({length:11},async(_,i)=>{
   const client=device(),g=await client.BilliardsTogetherMatch.open({token:match.token});g.accept('Guest '+(i+1));players.push(g);return [client,g];
  }));
  await until(()=>players.length===12&&players.every(p=>p.state()?.seats.length===12&&p.mine()),'all 12 seats confirmed');
  await match.control({type:'start',snapshot:table});
  await until(()=>players.every(p=>p.state()?.phase==='playing'),'every seat sees the same start');
  disabled.add('primary');for(const slot of pools.primary)slot.stop();pools.primary.clear();
  const before=counts.backup;
  await match.shotStart({x:.7,y:.5,speed:1,follow:0,spin:0});await match.shotEnd(result,[1]);
  await until(()=>players.every(p=>p.state()?.score[0]===1),'backup committed the score to all 12 seats');
  for(const p of players){
   assert.equal(JSON.stringify(p.state().snapshot),JSON.stringify(result));
   assert.equal(p.state().score.length,12);
  }
  assert(counts.backup>before);
  await match.leave();
  const members=players.slice(1);
  await until(()=>members.every(p=>p.state()?.leader!==match.id),'leader handoff confirmed for the remaining seats');
  const rejoined=await host.BilliardsTogetherMatch.open({token:match.token});players.push(rejoined);
  await until(()=>rejoined.mine()&&rejoined.state()?.leader===members[0].state().leader,'host rejoined the reserved seat');
  assert.equal(rejoined.state().score[0],1);
  assert.equal(rejoined.state().seats.length,12);
  const departed=members.find(p=>p.leader()),survivors=[...members.filter(p=>p!==departed),rejoined];
  assert(departed);departed.close();
  await until(()=>survivors.every(p=>p.state()?.leader===rejoined.id),'rejoined seat can take over after sudden owner loss');
  assert(survivors.every(p=>p.state().score[0]===1));
 }finally{for(const p of players)p.close();}
});
