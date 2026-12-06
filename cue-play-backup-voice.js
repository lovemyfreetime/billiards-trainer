/* Small self-contained Opus segments for voice when the direct call can't deliver audio. */
(function(root){'use strict';
const duration=850,maxBytes=9000,mime='audio/webm;codecs=opus';
function create({send,mic,canReceive,canSend,onChange}){
 const Audio=root.AudioContext||root.webkitAudioContext;
 const supported=!!(Audio&&root.MediaRecorder?.isTypeSupported?.(mime));
 const wanted=new Map(),subscribers=new Map(),inFlight=new Map();
 let ctx,gain,volume=1,recording,serial=0;
 const now=()=>Date.now();
 function unlock(){
  if(!supported)return;
  try{
   if(!ctx){ctx=new Audio({latencyHint:'interactive'});gain=ctx.createGain();gain.gain.value=volume;gain.connect(ctx.destination);}
   if(ctx.state==='suspended')void ctx.resume().catch(()=>{});
  }catch{}
 }
 function level(value){volume=value;if(gain)gain.gain.value=value;}
 function stopOutput(entry){
  for(const node of entry?.nodes||[])try{node.stop();}catch{}
  if(entry)entry.until=0;
 }
 function remove(peer){
  stopOutput(wanted.get(peer));wanted.delete(peer);subscribers.delete(peer);
  // Outstanding sends have their own cleanup; an older promise must not
  // clear a newer send if the other player rejoins.
 }
 function reset(){
  for(const peer of wanted.keys())remove(peer);
  subscribers.clear();inFlight.clear();serial=0;
  const job=recording;recording=null;
  if(job){clearTimeout(job.timer);try{if(job.rec.state==='recording')job.rec.stop();}catch{}}
  const old=ctx;ctx=gain=null;if(old)void old.close().catch(()=>{});
 }
 const mail=(peer,data,retry=false)=>Promise.resolve().then(()=>send(peer,data,retry)).catch(()=>false);
 function want(peer,enabled){
  if(!supported)return;
  const current=wanted.get(peer);
  if(!enabled){
   if(current){stopOutput(current);wanted.delete(peer);void mail(peer,{t:'want',on:false});}
   return;
  }
  const entry=current||{sent:0,seq:0,played:0,at:0,path:'',until:0,nodes:new Set()};
  wanted.set(peer,entry);
  if(!current||now()-entry.sent>=2300){
   entry.sent=now();void mail(peer,{t:'want',on:true},!!current&&(!entry.at||now()-entry.at>=4000));
  }
 }
 function targets(){
  const time=now(),active=[];
  for(const [peer,entry] of subscribers)if(entry.at<=time||!canSend(peer))subscribers.delete(peer);else active.push(peer);
  return active;
 }
 function sample(){
  if(!supported||recording)return;
  const track=mic();
  if(!track||!targets().length)return;
  let rec;
  try{rec=new root.MediaRecorder(new root.MediaStream([track]),{mimeType:mime,audioBitsPerSecond:16000});}
  catch{return;}
  const job={rec,parts:[],timer:0};recording=job;
  rec.ondataavailable=e=>{if(e.data.size)job.parts.push(e.data);};
  rec.onerror=()=>{if(recording===job){clearTimeout(job.timer);recording=null;}};
  rec.onstop=async()=>{
   clearTimeout(job.timer);
   if(recording!==job)return;
   recording=null;
   if(mic()!==track)return;
   const peers=targets();if(!peers.length)return;
   const blob=new root.Blob(job.parts,{type:mime});
   // Record the next segment while this one is sent, without building an
   // audio backlog if a relay is slow or the listener has left.
   if(blob.size)sample();
   if(!blob.size||blob.size>maxBytes)return;
   const seq=++serial;
   try{
    const bytes=new Uint8Array(await blob.arrayBuffer());
    if(mic()!==track)return;
    const active=new Set(targets()),b=root.btoa(String.fromCharCode(...bytes));
    for(const peer of peers)if(active.has(peer)&&!inFlight.has(peer)){
     const pending={};inFlight.set(peer,pending);
     void mail(peer,{t:'audio',seq,b},subscribers.get(peer)?.relay===true).finally(()=>{if(inFlight.get(peer)===pending)inFlight.delete(peer);});
    }
   }catch{}
  };
  try{rec.start();job.timer=setTimeout(()=>{try{if(rec.state==='recording')rec.stop();}catch{if(recording===job)recording=null;}},duration);}
  catch{recording=null;}
 }
 async function receive(peer,m,path){
  if(!supported||!m)return;
  if(m.t==='want'&&typeof m.on==='boolean'){
   if(m.on&&canSend(peer))subscribers.set(peer,{at:now()+6800,relay:path==='primary'||path==='backup'||path==='nearby'});else subscribers.delete(peer);
   sample();return;
  }
  const entry=wanted.get(peer),audio=ctx;
  if(m.t!=='audio'||!entry||!canReceive(peer)||!audio||!Number.isSafeInteger(m.seq)||m.seq<=entry.seq||
     typeof m.b!=='string'||m.b.length>maxBytes*4/3||!/^[A-Za-z0-9+/]+={0,2}$/.test(m.b))return;
  entry.seq=m.seq;
  try{
   const bytes=Uint8Array.from(root.atob(m.b),c=>c.charCodeAt(0));
   if(!bytes.length||bytes.length>maxBytes)return;
   const buffer=await audio.decodeAudioData(bytes.buffer);
   if(wanted.get(peer)!==entry||ctx!==audio||!canReceive(peer)||m.seq<=entry.played||buffer.duration<=0||buffer.duration>1.6)return;
   entry.played=m.seq;entry.at=now();entry.path=path;
   if(audio.state==='running'){
    const t=audio.currentTime;
    if(entry.until>t+1.8)stopOutput(entry);
    const node=audio.createBufferSource();
    node.buffer=buffer;node.connect(gain);entry.nodes.add(node);node.onended=()=>entry.nodes.delete(node);
    const start=Math.max(t+.2,entry.until);
    node.start(start);entry.until=start+buffer.duration;
   }
   onChange();
  }catch{}
 }
 function heard(peer){
  const e=wanted.get(peer);
  return e?.at&&now()-e.at<4000?{path:e.path,playback:ctx?.state==='running'}:null;
 }
 return {supported,unlock,level,want,heard,receive,sample,remove,reset};
}
root.BilliardsCueVoice={create};
})(globalThis);
