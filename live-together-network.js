(function(root){'use strict';
const C=root.BilliardsTogether,P=root.BilliardsTogetherProviders;
const nearby=()=>{try{return root.BilliardsAndroid?.cuePlayNearbyAvailable?.()===true;}catch{return false;}};
function nativeNearby(params){
 let ready=false,active=false;
 const message=e=>{
  const d=e.detail;if(!active||d?.room!==params.room)return;
  if(d.type==='frame'){params.receive(d.value);return;}
  if(d.type==='error'){ready=false;params.status(false);params.error(d.value);return;}
  if(d.type==='ready'||d.type==='down'){ready=d.type==='ready';params.status(ready);}
 };
 function restart(){if(active&&!root.BilliardsAndroid.startCuePlayNearby(params.room,params.host))params.error('Open this nearby invite in the Android app.');}
 return {start(){if(active)return;active=true;root.addEventListener('billiards:nearby-frame',message);restart();},restart,ready:()=>ready,
  async send(wire){if(!ready||!active)throw Error('Waiting for a nearby connection.');root.BilliardsAndroid.sendCuePlayNearby(params.room,wire);},
  close(){if(!active)return;active=false;ready=false;root.removeEventListener('billiards:nearby-frame',message);root.BilliardsAndroid.releaseCuePlayNearby(params.room);}};
}
async function open(token,events={},options={}){
 const ctx=await C.names(token),local=await C.identity(),instance=C.random();
 const pipes=new Map(),seen=new Set(),last=new Map(),signaled=new Map();
 let remote,closed=false,heartbeat,lastPing=0,heartbeatPost,queue=Promise.resolve(),backupUntil=0,primarySeen=false;
 const now=()=>Date.now(),freshPeer=v=>v&&now()-v.at<(v.standby?30000:7300);
 const primaryGrace=now()+8000;
 const live=()=>[...last].filter(([,v])=>freshPeer(v)).map(([id])=>id);
 const isDirect=pipe=>pipe?.dc?.readyState==='open'&&pipe.dc.bufferedAmount<120000;
 const status=()=>{
  if(closed)return;
  events.status?.({primary:!!remote?.primary?.ready(),backup:!!remote?.backup?.ready(),direct:[...pipes].filter(([,p])=>isDirect(p)).map(([id])=>id),peers:live()});
 };
 const wantDirect=()=>!options.nearby&&(typeof options.direct==='function'?options.direct():options.direct);
 function note(id){return last.get(id);}
 function primaryDown(){return !!remote?.primary&&!remote.primary.ready()&&(primarySeen||now()>=primaryGrace);}
 function preferStandby(){return remote?.backup?.standby&&(primaryDown()||now()<backupUntil);}
 function write(pipe,wire){try{if(!isDirect(pipe))return false;pipe.dc.send(wire);return true;}catch{return false;}}
 function available(){return !!(remote?.primary?.ready()||remote?.backup?.ready()||[...pipes.values()].some(isDirect));}
 async function cloud(wire,both=false){
  const a=remote.primary,b=remote.backup;
  if(b?.standby){
   // An authenticated Firestore probe may finish before RTDB opens its stream.
   if(a&&!a.ready()&&!preferStandby())throw Error('Waiting for the primary connection.');
   const transports=preferStandby()?[b,a]:[a,b];
   for(const p of transports){
    if(!p?.ready()&&!p?.standby)continue;
    try{await p.send(wire);return;}catch{}
   }
   throw Error('Waiting for a connection.');
  }
  if(both){
   const result=await Promise.allSettled([a,b].filter(x=>x?.ready()).map(x=>Promise.resolve().then(()=>x.send(wire))));
   if(!result.some(x=>x.status==='fulfilled'))throw Error('Waiting for a connection.');
   return;
  }
  for(const p of [a,b])if(p?.ready()){
   try{await p.send(wire);return;}catch{}
  }
  throw Error('Waiting for a connection.');
 }
 async function send(type,data={},mode={}){
  if(closed)throw Error('Match connection closed.');
  const packet=await local.sign(type,{...data,room:ctx.room,instance,mid:C.random(),at:now(),...(remote?.backup?.standby&&primaryDown()?{primaryDown:true}:{})});
  const wire=await C.encrypt(ctx.key,packet,ctx.room);
  const ids=mode.to?[mode.to]:live();
  let n=0;
  if(type!=='rtc'&&!mode.cloudOnly)for(const [id,pipe] of pipes)if((!mode.to||id===mode.to)&&write(pipe,wire))n++;
  if(mode.directOnly){if(!n)throw Error('Waiting for a direct connection.');return;}
  if(mode.cloud||mode.cloudOnly||!ids.length||n!==ids.length){
   try{await cloud(wire,!!mode.both);}catch(e){if(!n)throw e;}
  }
 }
 function bye(id){
  const p=pipes.get(id);pipes.delete(id);
  if(!p)return;
  if(p.dc){p.dc.onmessage=p.dc.onopen=p.dc.onclose=null;try{p.dc.close();}catch{}}
  p.pc.onconnectionstatechange=null;try{p.pc.close();}catch{}
 }
 function attach(p,d){
  p.dc=d;
  d.onmessage=e=>receive(e.data,'direct',p.id);
  d.onopen=()=>{status();ping().catch(()=>{});};
  d.onclose=()=>{p.failedAt=now();status();};
 }
 function getPeer(id,peerInstance){
  let p=pipes.get(id);
  if(p?.instance===peerInstance&&(!p.failedAt||now()-p.failedAt<3500))return p;
  if(p)bye(id);
  if(!root.RTCPeerConnection||pipes.size>=6)return null;
  const c=root.BILLIARDS_TOGETHER_CONFIG||{};
  try{
   const pc=new RTCPeerConnection({iceServers:c.iceServers||[]});
   p={id,instance:peerInstance,pc,ice:[],offer:false,opened:now()};pipes.set(id,p);
   pc.ondatachannel=e=>{if(pipes.get(id)===p&&local.id>id&&e.channel.label==='btg-data')attach(p,e.channel);else e.channel.close();};
   pc.onicecandidate=e=>{if(e.candidate&&pipes.get(id)===p)send('rtc',{to:id,remoteInstance:peerInstance,ice:e.candidate.toJSON()},{cloud:true,both:true}).catch(()=>{});};
   pc.onconnectionstatechange=()=>{if(['disconnected','failed','closed'].includes(pc.connectionState))p.failedAt=now();status();};
   return p;
  }catch{return null;}
 }
 async function offer(id,other){
  if(local.id>=id||!wantDirect())return;
  const p=getPeer(id,other);if(!p)return;
  try{
   if(!p.offer){
    p.offer=true;
    attach(p,p.pc.createDataChannel('btg-data'));
    await p.pc.setLocalDescription(await p.pc.createOffer());
   }
   // A beacon can reach us before the other player has opened the match.
   // Re-send an unanswered offer on the existing throttled beacon retry.
   const desc=p.pc.localDescription;
   if(pipes.get(id)===p&&!p.pc.remoteDescription&&!isDirect(p)&&desc?.type==='offer'){
    await send('rtc',{to:id,remoteInstance:other,desc:desc.toJSON()},{cloud:true,both:true});
   }
  }catch{p.failedAt=now();}
 }
 async function signal(m){
  if(m.to!==local.id||m.remoteInstance!==instance||!wantDirect())return;
  const p=getPeer(m.from,m.instance);if(!p)return;
  try{
   if(m.desc){
    if(typeof m.desc.sdp!=='string'||m.desc.sdp.length>21000||m.desc.type!==(local.id>m.from?'offer':'answer'))return;
    await p.pc.setRemoteDescription(m.desc);
    for(const ice of p.ice.splice(0))await p.pc.addIceCandidate(ice).catch(()=>{});
    if(m.desc.type==='offer'){
     await p.pc.setLocalDescription(await p.pc.createAnswer());
     await send('rtc',{to:m.from,remoteInstance:m.instance,desc:p.pc.localDescription.toJSON()},{cloud:true,both:true});
    }
   }else if(typeof m.ice?.candidate==='string'&&m.ice.candidate.length<1800){
    if(p.pc.remoteDescription)await p.pc.addIceCandidate(m.ice);else if(p.ice.length<24)p.ice.push(m.ice);
   }
  }catch{}
 }
 async function read(wire,source,via){
  if(closed||typeof wire!=='string'||wire.length>C.frameLimit)return;
  // Relay both directly received and service-delivered frames. The sender's
  // signed event survives each hop; relaying doesn't control the table.
  const wireKey=wire.slice(0,17);if(seen.has(wireKey))return;
  seen.add(wireKey);if(seen.size>1200)seen.delete(seen.values().next().value);
  const packet=await C.decrypt(ctx.key,wire,ctx.room),m=await C.verify(packet);
  if(m.room!==ctx.room||m.from===local.id||!C.fmt(m.instance)||!C.fmt(m.mid)||!Number.isSafeInteger(m.at)||Math.abs(now()-m.at)>45000)return;
  if(m.to&&!C.fmt(m.to))return;
  const standby=source==='backup'&&remote?.backup?.standby;
  if(standby&&m.primaryDown===true){backupUntil=now()+24000;remote.backup.wake();}
  if(m.type==='rtc'){await signal(m);return;}
  const old=note(m.from),fresh=!freshPeer(old)||old.instance!==m.instance;
  last.set(m.from,{at:now(),instance:m.instance,standby});
  if(m.type==='beacon'&&wantDirect()&&(fresh||!signaled.has(m.from)||now()-signaled.get(m.from)>8000)){
   signaled.set(m.from,now());offer(m.from,m.instance).catch(()=>{});
  }
  if(source==='direct')for(const [id,pipe] of pipes)if(id!==via&&id!==m.from)write(pipe,wire);
  if(m.to&&m.to!==local.id)return;
  if(m.type==='beacon'){
   if(fresh){status();events.peer?.(m.from);}
   if(m.aim)await events.message?.(m,packet,source);
   return;
  }
  await events.message?.(m,packet,source);
 }
 function receive(wire,source,via){
  queue=queue.catch(()=>{}).then(()=>read(wire,source,via)).catch(()=>{});
 }
 function ping(){
  if(heartbeatPost)return heartbeatPost;
  // A small copy over the relay keeps a viewer current if a direct channel
  // still reports open but isn't delivering to the other player.
  const aim=events.aimBeacon?.();
  lastPing=now();heartbeatPost=send('beacon',aim?{aim}:{}, {both:!live().length,cloud:!!aim}).finally(()=>{heartbeatPost=null;});
  return heartbeatPost;
 }
 const params=source=>({room:ctx.room,cap:ctx.cap,device:local.id,host:options.host===true,lobby:options.lobby===true,publicRoom:options.publicRoom===true,receive:wire=>receive(wire,source),error:text=>events.error?.(text),
  status:up=>{if(up&&source==='primary')primarySeen=true;status();if(up){if(!options.lobby)ping().catch(()=>{});events.ready?.(source);}
   else if(source==='primary'&&remote?.backup?.standby){remote.backup.wake();lastPing=0;}}});
 if(options.nearby&&!nearby())throw Error('Open this nearby invitation in the updated Android app.');
 remote=options.nearby?{primary:nativeNearby(params('primary'))}:P.create(params);
 const networkReturned=()=>{if(!options.nearby)reconnect(true);};
 function start(){
  if(heartbeat||closed)return;
  root.addEventListener?.('online',networkReturned);
  for(const p of Object.values(remote))Promise.resolve(p.start()).catch(()=>{});
  heartbeat=setInterval(()=>{
   if(closed||options.lobby)return;
   for(const [id,p] of pipes)if(now()-(note(id)?.at||p.opened)>16000)bye(id);
   for(const [id,lastSeen] of last)if(now()-lastSeen.at>120000){last.delete(id);signaled.delete(id);}
   if(now()-lastPing>(preferStandby()&&!events.hasAim?.()?8000:1200))ping().catch(()=>{});
   status();
  },1650);
 }
 function close(){
  closed=true;clearInterval(heartbeat);
  root.removeEventListener?.('online',networkReturned);
  for(const p of Object.values(remote))p.close();
  for(const id of [...pipes.keys()])bye(id);
 }
 function reconnect(restart=true){
  if(closed)return;
  if(restart||!remote.primary?.ready())remote.primary?.restart?.();
  if(restart||!remote.primary?.ready())remote.backup?.wake?.();
  lastPing=0;
  if(!options.lobby)void ping().catch(()=>{});
 }
 return {local,room:ctx.room,live,available,send,start,close,reconnect};
}
root.BilliardsTogetherNetwork={enabled:()=>P.enabled()||nearby(),lobbyEnabled:()=>P.lobbyEnabled(),nearby,open};
})(globalThis);
