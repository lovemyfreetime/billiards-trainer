'use strict';
/* Opt-in, uses the deployed Spark pilot; no private tokens printed. */
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
const capFile=process.env.CUE_PLAY_PILOT_LINK_FILE;
if(!capFile)throw Error('Set CUE_PLAY_PILOT_LINK_FILE to the owner’s temporary pilot link file.');
const launch=new URL(fs.readFileSync(capFile,'utf8').trim()),pilot=launch.hash.match(/^#cueplay=([\w-]{22})$/)?.[1];
assert(pilot,'The pilot link must carry a valid gate.');
const scripts=['live-together-config.js','live-together-core.js','live-together-providers.js','live-together-network.js','live-together-match.js'];
let calls={};
const pause=ms=>new Promise(ok=>setTimeout(ok,ms));
async function until(fn,label,delay=38000){const deadline=Date.now()+delay;while(Date.now()<deadline){if(fn())return;await pause(90);}throw Error('Timed out: '+label);}
function storage(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};}
function context(){
 const c=vm.createContext({crypto:webcrypto,TextEncoder,TextDecoder,TextDecoderStream,CompressionStream,DecompressionStream,Blob,Response,URL,URLSearchParams,AbortSignal,AbortController,btoa,atob,
  setTimeout,clearTimeout,setInterval,clearInterval,sessionStorage:storage(),localStorage:storage(),
  location:launch,history:{replaceState(){}},
  fetch:async(url,options)=>{
   assert(/^https:\/\/(?:identitytoolkit\.googleapis\.com\/|securetoken\.googleapis\.com\/|billiards-trainer-cue-play-default-rtdb\.firebaseio\.com\/)/.test(url),'unexpected outbound dependency');
   const type=options?.headers?.Accept==='text/event-stream'?'stream':options?.method||'GET';
   try{
    const r=await fetch(url,options);calls[type+' '+r.status]=(calls[type+' '+r.status]||0)+1;return r;
   }catch(e){const tag=type+' '+(e?.cause?.code||e?.name||'network error');calls[tag]=(calls[tag]||0)+1;throw e;}
  }
 });
 c.window=c;
 for(const name of scripts)vm.runInContext(fs.readFileSync(name,'utf8'),c,{filename:name});
 return c;
}
const snapshot={format:'billiards-trainer',kind:'session',layout:{tableL:2.54,tableW:1.27,balls:[{id:0,x:1,y:.25},{id:1,x:1.5,y:.64}]}};
const result={...snapshot,layout:{...snapshot.layout,balls:[{id:0,x:1.12,y:.66}]}};
(async()=>{
 let h,g,rejoined;
 let glimpse=false,animation=false;
 try{
  const primary=context(),secondary=context();
  h=await primary.BilliardsTogetherMatch.open({host:true,mode:'match',name:'Host',capacity:2,snapshot});
  g=await secondary.BilliardsTogetherMatch.open({token:h.token,preview(){glimpse=true;},animate(){animation=true;}});
  await until(()=>glimpse,'Firebase sent an authenticated invitation');
  g.accept('Guest');
  await until(()=>g.mine()&&h.state()?.seats.length===2,'guest seat on both devices');
  await h.control({type:'start',snapshot});
  await until(()=>g.state()?.phase==='playing'&&h.state()?.phase==='playing','match started on both devices');
  await h.shotStart({x:.7,y:.5,speed:1,follow:0,spin:0});
  await until(()=>animation,'guest received the shot event');
  await h.shotEnd(result,[1]);
  await until(()=>g.state()?.score[0]===1&&h.state()?.score[0]===1,'agreed settled table and score');
  assert.equal(JSON.stringify(g.state().snapshot),JSON.stringify(h.state().snapshot));
  await h.leave();await until(()=>g.leader(),'confirmed host handoff');
  rejoined=await primary.BilliardsTogetherMatch.open({token:h.token});
  await until(()=>rejoined.mine()&&rejoined.state()?.leader===g.state().leader,'original host rejoined the same seat');
  assert.equal(rejoined.state().score[0],1);
  console.log('PASS: real Firebase only (no RTC or Ably) · independent guest identities · invite · shot · exact table/score · handoff · same-seat rejoin');
  console.log('Observed requests by type and status:',calls);
 }finally{rejoined?.close();g?.close();h?.close();}
})().catch(e=>{console.error(e.message);console.log('Observed requests by type and status:',calls);process.exitCode=1;});
