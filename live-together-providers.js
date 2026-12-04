/* Remote transport only. Authoritative match data is held by the players. */
(function(root){'use strict';
const C=root.BilliardsTogether,config=()=>root.BILLIARDS_TOGETHER_CONFIG||{};
const loop=()=>['localhost','127.0.0.1','[::1]'].includes(root.location?.hostname);
const safe=(input,regex)=>{try{const u=new URL(input);return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&regex.test(u.hostname)?u:null;}catch{return null;}};
function options(publicRoom=false){
 if(root.location?.protocol!=='https:'&&!loop())return {};
 const c=config(),db=safe(c.firebase?.databaseURL,/^[a-z\d-]+(?:\.[a-z\d-]+)?\.(firebaseio\.com|firebasedatabase\.app)$/);
 const issuer=safe(c.ablyIssuer,/.+/);
 const pilot=!publicRoom&&C.fmt(c.firebase?.pilot)?c.firebase.pilot:'';
 const pub=publicRoom||!pilot&&c.firebase?.public===true;
 return {firebase:db&&/^[\w-]{12,100}$/.test(c.firebase?.apiKey||'')?{url:db.origin,key:c.firebase.apiKey,pilot,pub,
  firestore:(pilot||pub)&&/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(c.firebase.firestoreProject||'')?c.firebase.firestoreProject:''}:null,
  issuer:C.fmt(c.firebase?.pilot)&&issuer?.href,pilot:c.firebase?.pilot,local:loop()&&typeof root.BILLIARDS_TOGETHER_LOCAL_PROVIDER==='function'};
}
const enabled=()=>{const o=options();return !!(o.firebase||o.issuer||o.local);};
const lobbyEnabled=()=>{const o=options(true);return !!(o.firebase||o.local);};
async function json(url,body,type='application/json'){
 const res=await fetch(url,{method:'POST',headers:{'Content-Type':type},body:type==='application/json'?JSON.stringify(body):new URLSearchParams(body),signal:AbortSignal.timeout(12500),redirect:'error'});
 if(!res.ok)throw Error('Connection unavailable.');
 return res.json();
}
const authPromises=new Map();
async function credential(key){
 if(authPromises.has(key))return authPromises.get(key);
 const job=(async()=>{
  const authKey='bpt-firebase-'+key,old=C.load('localStorage',authKey);
  if(old?.uid&&old?.id&&old.expires>Date.now()+90000)return old;
  let value;
  if(old?.refresh){
   try{
    const f=await json('https://securetoken.googleapis.com/v1/token?key='+encodeURIComponent(key),{grant_type:'refresh_token',refresh_token:old.refresh},'application/x-www-form-urlencoded');
    value={uid:f.user_id,id:f.id_token,refresh:f.refresh_token,expires:Date.now()+Number(f.expires_in)*1000};
   }catch{throw Error('Could not restore the guest connection.');}
  }else{
   const f=await json('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+encodeURIComponent(key),{returnSecureToken:true});
   value={uid:f.localId,id:f.idToken,refresh:f.refreshToken,expires:Date.now()+Number(f.expiresIn)*1000};
  }
  if(!/^[\w-]{1,80}$/.test(value.uid||'')||typeof value.id!=='string'||!value.refresh||!C.store('localStorage',authKey,value)){
   throw Error('This browser could not save the guest connection.');
  }
  return value;
 })();
 authPromises.set(key,job);
 try{return await job;}finally{authPromises.delete(key);}
}
function firebase(o,params){
 let ready=false,closed=false,controller,retry,refresh,slot=0,delay=700;
 const sender=C.random(),prefix=o.pilot?'/cuePlayPilot/'+o.pilot:o.pub?'/cuePlayPublicV1/rooms':'/playTogetherV2';
 let mailbox,auth;
 let admitted=false;
 function address(path,a){return o.url+path+'.json?auth='+encodeURIComponent(a.id);}
 async function reqAuth(path){
  auth=await credential(o.key);
  return {url:address(prefix+'/'+params.room+path,auth),a:auth};
 }
 async function admit(a,signal){
  if(!o.pub||!params.host||admitted)return;
  const path=prefix+'/'+params.room+'/lease',headers={'Content-Type':'application/json'};
  if(!params.lobby){
   const existing=await fetch(address(path,a),{signal,cache:'no-store',redirect:'error'});
   if(existing.ok&&(await existing.json())?.owner===a.uid){admitted=true;return;}
  }
  const now={'.sv':'timestamp'};
  const put=async(path,value)=>{
   const attempt=params.lobby?AbortSignal.any([signal,AbortSignal.timeout(9000)]):signal;
   const res=await fetch(address(path,a),{method:'PUT',headers,signal:attempt,body:JSON.stringify(value),redirect:'error'});
   if(!res.ok)throw Error('Could not start a public game.');
  };
  await put('/cuePlayPublicV1/open/'+a.uid,{room:params.room,openedAt:now});
  await put(path,{owner:a.uid,openedAt:now});admitted=true;
 }
 function up(flag){if(ready===flag)return;ready=flag;params.status(flag);}
 function later(){
  if(closed||retry)return;
  retry=setTimeout(()=>{retry=null;connect();},delay);delay=Math.min(6500,delay*2);
 }
 function readAll(value,depth=0){
  if(depth>4)return;
  if(typeof value==='string'){if(value.length<=C.frameLimit)params.receive(value);return;}
  if(value&&typeof value==='object')for(const k of Object.keys(value))readAll(value[k],depth+1);
 }
 async function stream(url,signal){
  return fetch(url,{headers:{Accept:'text/event-stream'},cache:'no-store',signal:AbortSignal.any([signal,AbortSignal.timeout(65*60*1000)])});
 }
 async function readStream(response,readyFrame){
  if(!response.ok||!response.body)throw Error('Primary connection unavailable.');
  const reader=response.body.pipeThrough(new TextDecoderStream()).getReader();let buffer='';
  try{
   for(;;){
    const {done,value}=await reader.read();if(done||closed)break;buffer+=value.replace(/\r/g,'');
    if(buffer.length>2000000)throw Error('Incoming stream too large.');
    let index;while((index=buffer.indexOf('\n\n'))!==-1){
     const evt=buffer.slice(0,index);buffer=buffer.slice(index+2);
     const event=evt.split('\n').find(l=>l.startsWith('event:'))?.slice(6).trim();
     if(event==='cancel'||event==='auth_revoked')throw Error('The primary connection closed.');
     if(!['put','patch'].includes(event))continue;
     const payload=evt.split('\n').filter(l=>l.startsWith('data:')).map(l=>l.slice(5).trim()).join('\n');
     if(payload){
      const data=JSON.parse(payload).data;
      readyFrame();readAll(data);
     }
    }
   }
  }finally{void reader.cancel().catch(()=>{});}
 }
 async function lobbyJSON(response){
  const reader=response.body?.pipeThrough(new TextDecoderStream()).getReader();
  if(!reader)throw Error('Waiting list unavailable.');
  let value='';
  try{
   for(;;){
    const part=await reader.read();if(part.done)break;value+=part.value;
    if(value.length>2000000)throw Error('Waiting list snapshot too large.');
   }
   return JSON.parse(value);
  }finally{void reader.cancel().catch(()=>{});}
 }
 async function lobbyConnection(url,a,ac,initial){
  const signal=ac.signal;
  // Read the current list before waiting for a streaming proxy. This also
  // avoids an extra lease-owner request when the lobby already exists.
  const snapshot=()=>fetch(url,{headers:{Accept:'application/json'},cache:'no-store',redirect:'error',
   signal:AbortSignal.any([signal,AbortSignal.timeout(8500)])});
  let reply=await snapshot();
  if(reply.status===401||reply.status===403){
   await reply.body?.cancel();
   try{await admit(a,signal);}catch{/* Another visitor may have registered the channel first. */}
   reply=await snapshot();
  }
  if(!reply.ok)throw Error('Waiting list unavailable.');
  const first=await lobbyJSON(reply);
  if(closed||signal.aborted)return;
  clearTimeout(initial);delay=700;up(true);readAll(first);
  clearTimeout(refresh);refresh=setTimeout(()=>ac.abort(),Math.max(5000,a.expires-Date.now()-100000));
  let timer,streaming=false,failed=0;
  async function poll(){
   if(streaming||closed||signal.aborted)return;
   try{
    const r=await snapshot();if(!r.ok)throw Error('Waiting list unavailable.');
    const latest=await lobbyJSON(r);
    if(streaming||closed||signal.aborted)return;
    failed=0;up(true);readAll(latest);
   }catch{if(!streaming&&++failed>=2)up(false);}
   if(!streaming&&!closed&&!signal.aborted)timer=setTimeout(poll,5000);
  }
  timer=setTimeout(poll,4000);
  try{
   await readStream(await stream(url,signal),()=>{
    if(signal.aborted)return;
    streaming=true;failed=0;clearTimeout(timer);up(true);
   });
  }catch{} // A failed stream can continue on authenticated snapshots.
  if(!closed&&!signal.aborted){
   streaming=false;clearTimeout(timer);timer=setTimeout(poll,1000);
   await new Promise(resolve=>signal.addEventListener('abort',resolve,{once:true}));
  }
  clearTimeout(timer);
 }
 async function connect(){
  if(closed)return;
  controller=new AbortController();const ac=controller;
  const initial=setTimeout(()=>ac.abort(),params.lobby?34000:9500);
  // A browser refreshes its short-lived guest token without prompting again.
  try{
   const {url,a}=await reqAuth('/mail');
   if(closed||ac.signal.aborted)return;
   if(params.lobby){await lobbyConnection(url,a,ac,initial);return;}
   await admit(a,ac.signal);
   const response=await stream(url,ac.signal);
   clearTimeout(refresh);refresh=setTimeout(()=>ac.abort(),Math.max(5000,a.expires-Date.now()-100000));
   await readStream(response,()=>{if(!ready&&!ac.signal.aborted){clearTimeout(initial);delay=700;up(true);}});
  }catch{}finally{clearTimeout(initial);if(controller===ac&&!closed){clearTimeout(refresh);up(false);later();}}
 }
 function restart(){
  if(closed)return;
  clearTimeout(retry);retry=null;clearTimeout(refresh);
  const old=controller;controller=null;old?.abort();up(false);void connect();
 }
 return {start:connect,restart,ready:()=>ready,
  async send(value){
   if(!ready||closed)throw Error('Primary connection unavailable.');
   const {a}=await reqAuth('/mail'),full=await reqAuth('/mail/'+a.uid+'/'+sender+'/p'+(slot++%16));
   if(o.pilot||o.pub)mailbox=address(prefix+'/'+params.room+'/mail/'+a.uid+'/'+sender,a);
   try{
    const response=await fetch(full.url,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(value),signal:AbortSignal.timeout(o.pilot||o.pub?6500:2800),redirect:'error'});
    if(!response.ok)throw Error('Primary connection unavailable.');
   }catch(e){up(false);controller?.abort();throw e;}
  },
  close(){closed=true;clearTimeout(retry);clearTimeout(refresh);controller?.abort();up(false);
   if(mailbox)void fetch(mailbox,{method:'DELETE',keepalive:true,signal:AbortSignal.timeout(2000)}).catch(()=>{});
  }
 };
}
// The standby carries the same encrypted envelopes, not a second game state.
function firestore(o,params){
 const name='projects/'+o.firestore+'/databases/(default)/documents',base='https://firestore.googleapis.com/v1/'+name;
 const room=o.pub?'/cuePlayPublicRoomsV1/'+params.room:'/cuePlayStandby/'+o.pilot+'/rooms/'+params.room,sender=C.random();
 let ready=false,closed=false,timer,running,slot=0,hotUntil=0,delay=0;
 let admitted=false;
 let cursor=new Date(Date.now()-30000).toISOString();
 const life=new AbortController();
 function up(flag){if(!closed&&ready!==flag){ready=flag;params.status(flag);}}
 async function request(path,payload){
  const a=await credential(o.key);
  const r=await fetch(base+path,{method:'POST',headers:{Authorization:'Bearer '+a.id,'Content-Type':'application/json'},body:JSON.stringify(payload(a.uid)),
   signal:AbortSignal.any([life.signal,AbortSignal.timeout(8000)]),redirect:'error'});
  if(!r.ok)throw Error('Standby connection unavailable.');
  return r.json();
 }
 async function admit(){
  if(!o.pub||!params.host||admitted)return;
  const a=await credential(o.key);
  const reply=await fetch(base+room,{headers:{Authorization:'Bearer '+a.id},signal:AbortSignal.any([life.signal,AbortSignal.timeout(8000)]),redirect:'error'});
  if(reply.ok&&(await reply.json())?.fields?.owner?.stringValue===a.uid){admitted=true;return;}
  const write=(path,fields,create=false)=>({update:{name:name+path,fields},...(create?{currentDocument:{exists:false}}:{}),
   updateTransforms:[{fieldPath:'openedAt',setToServerValue:'REQUEST_TIME'}]});
  await request(':commit',uid=>({writes:[
   write('/cuePlayPublicStartsV1/'+uid,{room:{stringValue:params.room}}),
   write(room,{owner:{stringValue:uid}},true)
  ]}));admitted=true;
 }
 function schedule(){
  if(!closed)timer=setTimeout(poll,delay||(Date.now()<hotUntil?1200:10000));
 }
 function poll(){
  if(closed||running)return running;
  clearTimeout(timer);
  running=(async()=>{
   try{
    await admit();
    const rows=await request(room+':runQuery',()=>({structuredQuery:{from:[{collectionId:'frames'}],
     where:{fieldFilter:{field:{fieldPath:'sent'},op:'GREATER_THAN',value:{timestampValue:cursor}}},
     orderBy:[{field:{fieldPath:'sent'},direction:'ASCENDING'}],limit:80}}));
    if(!Array.isArray(rows))throw Error('Invalid standby response.');
    let read,latest,count=0;
    for(const row of rows){
     if(row.readTime)read=row.readTime;
     const f=row.document?.fields;
     if(!f)continue;
     latest=f.sent?.timestampValue;count++;
     const wire=f.frame?.stringValue;
     if(typeof wire==='string'&&wire.length<=C.frameLimit)params.receive(wire);
    }
    if(count===80&&latest)cursor=new Date(Date.parse(latest)-1).toISOString();
    else if(read)cursor=read;
    delay=0;up(true);
   }catch{delay=Math.min(30000,delay?delay*2:2500);up(false);}
  })().finally(()=>{running=null;schedule();});
  return running;
 }
 function wake(){const wasHot=Date.now()<hotUntil;hotUntil=Date.now()+24000;if(!wasHot&&!delay)return poll();return running;}
 return {standby:true,start:poll,wake,ready:()=>ready,
  async send(frame){
   if(closed)throw Error('Standby connection closed.');
   await wake();
   if(!ready)throw Error('Standby connection unavailable.');
   const p='p'+(slot++%16),s=stringValue=>({stringValue});
   await request(':commit',uid=>({writes:[{update:{name:name+room+'/frames/'+uid+':'+sender+':'+p,
    fields:{owner:s(uid),sender:s(sender),slot:s(p),frame:s(frame)}},
    updateTransforms:[{fieldPath:'sent',setToServerValue:'REQUEST_TIME'}]}]}));
  },
  close(){closed=true;clearTimeout(timer);life.abort();ready=false;}
 };
}
let sdk;
function ablySDK(){
 if(root.Ably?.Realtime)return Promise.resolve(root.Ably);
 return sdk||=new Promise((resolve,reject)=>{
  const s=document.createElement('script'),timeout=setTimeout(()=>{s.remove();sdk=null;reject(Error('Backup service unavailable.'));},9000);
  s.src='https://cdn.ably.com/lib/ably.min-2.js';
  s.onload=()=>{clearTimeout(timeout);if(root.Ably?.Realtime)resolve(root.Ably);else{sdk=null;reject(Error('Backup service unavailable.'));}};
  s.onerror=()=>{clearTimeout(timeout);s.remove();sdk=null;reject(Error('Backup service unavailable.'));};document.head.append(s);
 });
}
function ably(issuer,params,grant){
 let rt,channel,ready=false,closed=false,retry;
 const up=flag=>{if(ready!==flag){ready=flag;params.status(flag);}};
 async function start(){
  try{
   const api=await ablySDK();
   if(closed)return;
   rt=new api.Realtime({clientId:params.device,echoMessages:false,authCallback:(_,cb)=>{
    json(issuer,{cap:params.cap,device:params.device,grant}).then(res=>cb(null,res.token),()=>cb(Error('Backup access unavailable.')));
   }});
   channel=rt.channels.get('btg:'+params.room);
   rt.connection.on(change=>{if(change.current!=='connected')up(false);else if(channel.state==='attached')up(true);});
   channel.on(change=>up(change.current==='attached'&&rt.connection.state==='connected'));
   await channel.subscribe('frame',m=>{if(typeof m.data==='string')params.receive(m.data);});
   if(!closed)up(channel.state==='attached');
  }catch{if(!closed){up(false);rt?.close();retry=setTimeout(start,5500);}}
 }
 return {start,ready:()=>ready,send:wire=>{if(!ready||closed)throw Error('Backup service unavailable.');return channel.publish('frame',wire);},
  close(){closed=true;clearTimeout(retry);channel?.unsubscribe();rt?.close();up(false);}};
}
function create(params){
 const p=params('primary'),o=options(p.publicRoom||p.lobby),out={};
 if(p.lobby){
  if(o.local)return {primary:root.BILLIARDS_TOGETHER_LOCAL_PROVIDER('primary',p)};
  return o.firebase?{primary:firebase(o.firebase,p)}:out;
 }
 if(o.local)return {primary:root.BILLIARDS_TOGETHER_LOCAL_PROVIDER('primary',params('primary')),backup:root.BILLIARDS_TOGETHER_LOCAL_PROVIDER('backup',params('backup'))};
 if(o.firebase)out.primary=firebase(o.firebase,params('primary'));
 if(o.firebase?.firestore)out.backup=firestore(o.firebase,params('backup'));
 else if(o.issuer)out.backup=ably(o.issuer,params('backup'),o.pilot);
 return out;
}
root.BilliardsTogetherProviders={enabled,lobbyEnabled,create};
})(globalThis);
