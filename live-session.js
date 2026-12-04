/* Shared online room transport. Invitations are capabilities, kept in URL fragments. */
(function(root){'use strict';
const te=new TextEncoder(),td=new TextDecoder(),cfg=()=>root.BILLIARDS_LIVE_CONFIG||{};
const enc=a=>btoa(String.fromCharCode(...a)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const dec=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const random=(n=32)=>enc(root.crypto.getRandomValues(new Uint8Array(n)));
const valid=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s)&&enc(dec(s))===s;
const loopback=h=>['localhost','127.0.0.1','[::1]'].includes(h);
function endpoint(value){
 try{
  const u=new URL(value);
  if(u.username||u.password||u.hash||u.search||u.pathname!=='/')return null;
  if(u.protocol==='wss:'&&!u.port&&/^[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(u.hostname))return u;
  return u.protocol==='ws:'&&loopback(u.hostname)&&loopback(root.location?.hostname)?u:null;
 }catch{return null;}
}
function hostEndpoint(){
 const own=root.BilliardsHostRelay?.current()?.endpoint;
 const test=loopback(root.location?.hostname)?cfg().endpoint:null;
 return endpoint(own||test);
}
const supported=()=>!!(root.crypto?.subtle&&root.WebSocket);
const available=()=>supported()&&!!hostEndpoint();
function invite(token,base=root.location.href,relay){
 if(!valid(token))throw Error('Invalid invitation.');
 const u=new URL('./live-join.html',base),p=new URLSearchParams({live:token});
 if(relay){const target=endpoint(relay);if(!target)throw Error('Invalid relay.');p.set('relay',target.host);}
 u.hash=p.toString();return u.href;
}
function invitation(hash){
 const p=new URLSearchParams(hash.replace(/^#/,'')),token=p.get('live'),host=p.get('relay');
 const test=loopback(root.location?.hostname);
 // Host names only. Never let an invitation connect to an arbitrary origin.
 const relay=host&&/^[a-z0-9.\[\]:-]+$/i.test(host)?endpoint((test&&loopback(host.replace(/:\d+$/,''))?'ws://':'wss://')+host):!host&&test?hostEndpoint():null;
 return valid(token)&&relay?{token,relay:relay.href}:null;
}
async function keys(token){
 const raw=dec(token);
 return {room:enc(new Uint8Array(await root.crypto.subtle.digest('SHA-256',raw))),key:await root.crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])};
}
async function seal(key,role,msg){
 const raw=te.encode(JSON.stringify(msg));if(raw.length>24000)throw Error('Update too large.');
 const iv=root.crypto.getRandomValues(new Uint8Array(12));
 const body=await root.crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode('billiards-live-v1:'+role)},key,raw);
 return enc(iv)+'.'+enc(new Uint8Array(body));
}
async function unseal(key,role,s){
 if(typeof s!=='string'||s.length>33000||!/^[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+$/.test(s))throw Error('Invalid packet.');
 const [iv,body]=s.split('.');
 return JSON.parse(td.decode(await root.crypto.subtle.decrypt({name:'AES-GCM',iv:dec(iv),additionalData:te.encode('billiards-live-v1:'+role)},key,dec(body))));
}
function guestClaim(token,relay,preferred){
 if(!valid(token)||!endpoint(relay))throw Error('Invalid invitation.');
 try{
  const key='billiardsLiveSeatKeys-v1',saved=JSON.parse(localStorage.getItem(key)||'[]'),
   list=Array.isArray(saved)?saved:[],found=list.find(x=>x.token===token&&x.relay===relay);
  const claim=valid(preferred)?preferred:valid(found?.claim)?found.claim:random();
  localStorage.setItem(key,JSON.stringify([{token,relay,claim},...list.filter(x=>x.token!==token||x.relay!==relay)].slice(0,12)));
  return claim;
 }catch{return valid(preferred)?preferred:random();}
}
function pair({role,token=random(),relay=hostEndpoint()?.href,claim:provided,reservedGuest,message=()=>{},status=()=>{},directLost=()=>{},rejoined=()=>{}}){
 const target=endpoint(relay);
 if(!target||!supported())throw Error('This room has no connected host relay.');
 if(!['host','guest'].includes(role)||!valid(token))throw Error('Invalid invitation.');
 const opposite=role==='host'?'guest':'host',claim=role==='host'?(valid(provided)?provided:random()):guestClaim(token,target.href,provided),
  instance=random(12),context=keys(token);
 let ws,pc,dc,ice=[],retry,timer,pulse,started=false,closed=false,ready=false,peer=false,attempts=0,epoch=0,receive=Promise.resolve(),send=Promise.resolve(),lastDirect=0,hadDirect=false;
 let seen=new Set(),peerInstance=null;
 const direct=()=>dc?.readyState==='open'&&pc?.connectionState==='connected';
 const directAge=()=>lastDirect?Date.now()-lastDirect:Infinity;
 function wire(msg){if(ws?.readyState!==1)throw Error('Connection interrupted.');ws.send(JSON.stringify(msg));}
 function stopRTC(){
  if(dc){dc.onmessage=dc.onopen=dc.onclose=null;dc.close();dc=null;}
  if(pc){pc.onicecandidate=pc.ondatachannel=pc.onconnectionstatechange=null;pc.close();pc=null;}ice=[];
 }
 function transfer(value,signal=false,onlyDirect=false){
  if(closed||!peer)return Promise.reject(Error('Waiting for the other player.'));
  const at=epoch;
  const job=send.catch(()=>{}).then(async()=>{
   const packet=await seal((await context).key,role,value);
   if(closed||!peer||at!==epoch)throw Error('Player reconnected.');
   if(!signal&&direct()&&dc.bufferedAmount<96000){try{dc.send(packet);return;}catch{}}
   if(onlyDirect)throw Error('Direct connection unavailable.');
   if(ws?.bufferedAmount>180000)throw Error('The connection is catching up.');
   wire({t:'packet',value:packet});
  });send=job;return job;
 }
 function incoming(packet,viaDirect=false){
  const at=epoch;
  receive=receive.catch(()=>{}).then(async()=>{
   if(typeof packet!=='string'||at!==epoch||!peer||closed||seen.has(packet.slice(0,16)))return;
   const data=await unseal((await context).key,opposite,packet);
   if(at!==epoch||closed)return;
   seen.add(packet.slice(0,16));if(seen.size>512)seen.delete(seen.values().next().value);
   if(viaDirect){lastDirect=Date.now();hadDirect=true;}
   if(data?.t==='rtc'&&!viaDirect)await signal(data);
   else if(data?.t==='app')message(data.value,{direct:viaDirect});
  }).catch(()=>{});
 }
 function bind(channel){
  dc=channel;channel.onmessage=e=>incoming(e.data,true);
  channel.onopen=()=>{if(channel===dc&&!closed)status('direct');};
  channel.onclose=()=>{if(channel===dc&&peer)status('relay');};
 }
 function rtc(){
  if(pc)return pc;
  if(!root.RTCPeerConnection)return null;
  try{
   const p=pc=new root.RTCPeerConnection({iceServers:cfg().iceServers??[{urls:'stun:stun.cloudflare.com:3478'}]});
   p.ondatachannel=e=>{if(p===pc&&role==='guest'&&e.channel.label==='billiards-live')bind(e.channel);else e.channel.close();};
   p.onicecandidate=e=>{if(p===pc&&e.candidate)transfer({t:'rtc',candidate:e.candidate.toJSON()},true).catch(()=>{});};
   p.onconnectionstatechange=()=>{if(p===pc&&peer&&['failed','disconnected'].includes(p.connectionState))status('relay');};
   return p;
  }catch{return null;}
 }
 async function signal(data){
  const p=rtc();if(!p)return;
  if(data.d){
   const d=data.d;if(d.type!==(role==='host'?'answer':'offer')||typeof d.sdp!=='string'||d.sdp.length>19000)return;
   await p.setRemoteDescription(d);
   for(const c of ice.splice(0))await p.addIceCandidate(c).catch(()=>{});
   if(role==='guest'){await p.setLocalDescription(await p.createAnswer());if(p===pc)await transfer({t:'rtc',d:p.localDescription.toJSON()},true);}
  }else if(typeof data.candidate?.candidate==='string'){
   if(p.remoteDescription)await p.addIceCandidate(data.candidate);else if(ice.length<32)ice.push(data.candidate);
  }
 }
 async function offer(){
  const p=rtc();if(!p)return;
  try{bind(p.createDataChannel('billiards-live'));await p.setLocalDescription(await p.createOffer());if(p===pc)await transfer({t:'rtc',d:p.localDescription.toJSON()},true);}catch{}
 }
 async function open(){
  const {room}=await context;if(closed)return;
  const u=new URL(target.href);u.pathname='/v1/room/'+room;
  const c=ws=new root.WebSocket(u);if(!direct())status('connecting');
  timer=setTimeout(()=>{if(ws===c&&!ready)c.close();},9000);
  c.onopen=()=>{if(ws===c)wire({t:'hello',v:1,role,claim,instance,reservedGuest:role==='host'?reservedGuest:undefined});};
  c.onmessage=e=>{
   if(ws!==c||typeof e.data!=='string'||e.data.length>34000)return;
   let m;try{m=JSON.parse(e.data);}catch{return;}
   if(m.t==='ready'){clearTimeout(timer);ready=true;attempts=0;if(!direct())status('waiting');}
   if(m.t==='peer'&&(!peer||m.instance&&m.instance!==peerInstance)){
    const replacement=!!peerInstance&&m.instance!==peerInstance;
    peerInstance=m.instance||null;peer=true;epoch++;seen=new Set();stopRTC();lastDirect=0;hadDirect=false;
    if(replacement)rejoined();
    status('relay');if(role==='host')offer();
   }
   if(m.t==='left'&&!hadDirect&&!direct()){peer=false;epoch++;stopRTC();status('waiting');}
   if(m.t==='packet')incoming(m.value);
   if(m.t==='pending'&&!direct())status('waiting');
   if(m.t==='rejected'&&!hadDirect&&!direct()){close();status('unavailable');}
  };
  c.onclose=()=>{
   if(ws!==c||closed)return;clearTimeout(timer);ready=false;
   if(!hadDirect&&!direct()){peer=false;epoch++;stopRTC();status('reconnecting');}
   if(++attempts>6){if(!hadDirect&&!direct()){close();status('unavailable');}return;}
   retry=setTimeout(()=>open().catch(()=>{close();status('unavailable');}),Math.min(7000,500*2**attempts));
  };
 }
 function close(){closed=true;clearTimeout(timer);clearTimeout(retry);clearInterval(pulse);stopRTC();ws?.close();peer=false;}
 function watch(){
  if(direct())transfer({t:'pulse'},false,true).catch(()=>{});
  if(hadDirect&&directAge()>8500){
   hadDirect=false;peer=false;lastDirect=0;epoch++;stopRTC();directLost();
   if(!closed)status(ws?.readyState===1?'waiting':'reconnecting');
  }
 }
 return {token,relay:target.href,claim,start(){if(!started&&!closed){started=true;pulse=setInterval(watch,1000);open().catch(()=>{close();status('unavailable');});}},close,
  send:value=>transfer({t:'app',value}),sendDirect:value=>transfer({t:'app',value},false,true),direct,directAge,
  connected:()=>peer&&(direct()||ws?.readyState===1)};
}
const api={available,supported,endpoint,hostEndpoint,pair,invite,invitation,guestClaim,valid,random,keys,seal,unseal};
if(typeof module==='object'&&module.exports)module.exports=api;else root.BilliardsLive=api;
})(globalThis);
