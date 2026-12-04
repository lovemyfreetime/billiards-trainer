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
function context(verifyStandby,stallStream=false){
 let cut=false,primaryController=new AbortController();
 let standbyWrites=0;
 const blocked=()=>{cut=true;primaryController.abort();};
 const c=vm.createContext({crypto:webcrypto,TextEncoder,TextDecoder,TextDecoderStream,CompressionStream,DecompressionStream,Blob,Response,URL,URLSearchParams,AbortSignal,AbortController,btoa,atob,
  setTimeout,clearTimeout,setInterval,clearInterval,sessionStorage:storage(),localStorage:storage(),
  location:launch,history:{replaceState(){}},
  fetch:async(url,options)=>{
   assert(/^https:\/\/(?:identitytoolkit\.googleapis\.com\/|securetoken\.googleapis\.com\/|firestore\.googleapis\.com\/v1\/projects\/billiards-trainer-cue-play\/|billiards-trainer-cue-play-default-rtdb\.firebaseio\.com\/)/.test(url),'unexpected outbound dependency');
   const firestore=url.startsWith('https://firestore.googleapis.com/');
   if(firestore&&!verifyStandby)throw Error('Standby disabled for the primary-only check.');
   const isDb=new URL(url).hostname.endsWith('.firebaseio.com');
   if(isDb&&cut)throw Error('Primary intentionally unavailable on this client.');
   if(isDb)options={...options,signal:AbortSignal.any([primaryController.signal,options.signal])};
   const type=firestore?(url.endsWith(':commit')?'standby write':'standby read'):(options?.headers?.Accept==='text/event-stream'?'stream':options?.method||'GET');
   if(isDb&&stallStream&&type==='stream'){
    calls['stalled guest stream']=(calls['stalled guest stream']||0)+1;
    return new Response(new ReadableStream({start(controller){options.signal.addEventListener('abort',()=>controller.close(),{once:true});}}),{headers:{'Content-Type':'text/event-stream'}});
   }
   try{
    const r=await fetch(url,options);calls[type+' '+r.status]=(calls[type+' '+r.status]||0)+1;
    if(type==='standby write'&&r.ok)standbyWrites++;
    return r;
   }catch(e){const tag=type+' '+(e?.cause?.code||e?.name||'network error');calls[tag]=(calls[tag]||0)+1;throw e;}
  }
 });
 c.window=c;
 c.cutPrimary=blocked;
 c.standbyWrites=()=>standbyWrites;
 for(const name of scripts)vm.runInContext(fs.readFileSync(name,'utf8'),c,{filename:name});
 return c;
}
const snapshot={format:'billiards-trainer',kind:'session',layout:{tableL:2.54,tableW:1.27,balls:[{id:0,x:1,y:.25},{id:1,x:1.5,y:.64}]}};
const result={...snapshot,layout:{...snapshot.layout,balls:[{id:0,x:1.12,y:.66}]}};
(async()=>{
 let h,g,rejoined;
 let glimpse=false,animation=false;
 try{
  const stalled=process.env.CUE_PLAY_TEST_STALLED_DISCOVERY==='1';
  const verifyStandby=stalled||process.env.CUE_PLAY_TEST_STANDBY==='1';
  const primary=context(verifyStandby),secondary=context(verifyStandby,stalled);
  h=await primary.BilliardsTogetherMatch.open({host:true,mode:'match',name:'Host',capacity:2,snapshot});
  g=await secondary.BilliardsTogetherMatch.open({token:h.token,preview(){glimpse=true;},animate(){animation=true;}});
  await until(()=>glimpse,'Firebase sent an authenticated invitation');
  g.accept('Guest');
  await until(()=>g.mine()&&h.state()?.seats.length===2,'guest seat on both devices');
  await h.control({type:'start',snapshot});
  await until(()=>g.state()?.phase==='playing'&&h.state()?.phase==='playing','match started on both devices');
  if(stalled){
   assert(calls['stalled guest stream']>0,'the phone signal stream appeared open but received no data');
   assert(calls['standby write 200']>0,'the invite and match entered through the working standby');
  }else if(verifyStandby){
   assert(calls['standby read 200']>0,'standby authenticated and readable');
   if(process.env.CUE_PLAY_TEST_ALLOW_STARTUP_FALLBACK==='1'){
    if(calls['standby write 200'])console.log('Live startup used standby in this run.');
   }else assert.equal(calls['standby write 200']||0,0,'normal play does not use standby writes');
   const first=primary.standbyWrites(),second=secondary.standbyWrites();
   primary.cutPrimary();
   await until(()=>primary.standbyWrites()>first&&secondary.standbyWrites()>second&&h.canShoot()&&g.quorum(),'both players can use the standby after the primary was cut');
  }
  const waitForShot=verifyStandby?58000:38000;
  await h.shotStart({x:.7,y:.5,speed:1,follow:0,spin:0});
  await until(()=>animation,'guest received the shot event',waitForShot);
  await h.shotEnd(result,[1]);
  try{await until(()=>g.state()?.score[0]===1&&h.state()?.score[0]===1,'agreed settled table and score',waitForShot);}
  catch(e){console.error('Match diagnostics:',[h,g].map(x=>({seq:x.state()?.seq,score:x.state()?.score,quorum:x.quorum(),leader:x.leader()})));throw e;}
  assert.equal(JSON.stringify(g.state().snapshot),JSON.stringify(h.state().snapshot));
  await h.leave();await until(()=>g.leader(),'confirmed host handoff',waitForShot);
  rejoined=await primary.BilliardsTogetherMatch.open({token:h.token});
  await until(()=>rejoined.mine()&&rejoined.state()?.leader===g.state().leader,'original host rejoined the same seat',waitForShot);
  assert.equal(rejoined.state().score[0],1);
  console.log('PASS: '+(stalled?'invite received via real Firestore despite a silent phone RTDB stream':verifyStandby?'real RTDB → Firestore standby with one device cut off':'real RTDB only')+' (no RTC or Ably) · anonymous devices · invite · shot · exact table/score · handoff · same-seat rejoin');
  console.log('Observed requests by type and status:',calls);
 }finally{rejoined?.close();g?.close();h?.close();}
})().catch(e=>{console.error(e.message);console.log('Observed requests by type and status:',calls);process.exitCode=1;});
