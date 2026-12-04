/* Remote transport only. Authoritative match data is held by the players. */
(function(root){'use strict';
const C=root.BilliardsTogether,config=()=>root.BILLIARDS_TOGETHER_CONFIG||{};
const loop=()=>['localhost','127.0.0.1','[::1]'].includes(root.location?.hostname);
const safe=(input,regex)=>{try{const u=new URL(input);return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&regex.test(u.hostname)?u:null;}catch{return null;}};
function options(){
 if(root.location?.protocol!=='https:'&&!loop())return {};
 const c=config(),db=safe(c.firebase?.databaseURL,/^[a-z\d-]+(?:\.[a-z\d-]+)?\.(firebaseio\.com|firebasedatabase\.app)$/);
 const issuer=safe(c.ablyIssuer,/.+/);
 return {firebase:db&&/^[\w-]{12,100}$/.test(c.firebase?.apiKey||'')?{url:db.origin,key:c.firebase.apiKey,pilot:C.fmt(c.firebase.pilot)?c.firebase.pilot:''}:null,
  issuer:issuer?.href,local:loop()&&typeof root.BILLIARDS_TOGETHER_LOCAL_PROVIDER==='function'};
}
const enabled=()=>{const o=options();return !!(o.firebase||o.issuer||o.local);};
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
 const sender=C.random(),prefix=o.pilot?'/cuePlayPilot/'+o.pilot:'/playTogetherV2';
 let mailbox,auth;
 async function reqAuth(path){
  auth=await credential(o.key);
  return {url:o.url+prefix+'/'+params.room+path+'.json?auth='+encodeURIComponent(auth.id),a:auth};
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
 async function connect(){
  if(closed)return;
  controller=new AbortController();const ac=controller;
  // A browser refreshes its short-lived guest token without prompting again.
  try{
   const {url,a}=await reqAuth('/mail');
   if(closed||ac.signal.aborted)return;
   const response=await fetch(url,{headers:{Accept:'text/event-stream'},cache:'no-store',signal:AbortSignal.any([ac.signal,AbortSignal.timeout(65*60*1000)])});
   if(!response.ok||!response.body)throw Error('Primary connection unavailable.');
   delay=700;up(true);
   clearTimeout(refresh);refresh=setTimeout(()=>ac.abort(),Math.max(5000,a.expires-Date.now()-100000));
   const reader=response.body.pipeThrough(new TextDecoderStream()).getReader();let buffer='';
   for(;;){
    const {done,value}=await reader.read();if(done||closed)break;buffer+=value.replace(/\r/g,'');
    if(buffer.length>2000000)throw Error('Incoming stream too large.');
    let index;while((index=buffer.indexOf('\n\n'))!==-1){
     const evt=buffer.slice(0,index);buffer=buffer.slice(index+2);
     const event=evt.split('\n').find(l=>l.startsWith('event:'))?.slice(6).trim();
     if(event==='cancel'||event==='auth_revoked')throw Error('The primary connection closed.');
     if(!['put','patch'].includes(event))continue;
     const payload=evt.split('\n').filter(l=>l.startsWith('data:')).map(l=>l.slice(5).trim()).join('\n');
     if(payload)readAll(JSON.parse(payload).data);
    }
   }
  }catch{}finally{if(controller===ac&&!closed){clearTimeout(refresh);up(false);later();}}
 }
 return {start:connect,ready:()=>ready,
  async send(value){
   if(!ready||closed)throw Error('Primary connection unavailable.');
   const {a}=await reqAuth('/mail'),full=await reqAuth('/mail/'+a.uid+'/'+sender+'/p'+(slot++%16));
   if(o.pilot)mailbox=o.url+prefix+'/'+params.room+'/mail/'+a.uid+'/'+sender+'.json?auth='+encodeURIComponent(a.id);
   const response=await fetch(full.url,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(value),signal:AbortSignal.timeout(o.pilot?9000:2800),redirect:'error'});
   if(!response.ok){up(false);controller?.abort();throw Error('Primary connection unavailable.');}
  },
  close(){closed=true;clearTimeout(retry);clearTimeout(refresh);controller?.abort();up(false);
   if(mailbox)void fetch(mailbox,{method:'DELETE',keepalive:true,signal:AbortSignal.timeout(2000)}).catch(()=>{});
  }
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
function ably(issuer,params){
 let rt,channel,ready=false,closed=false,retry;
 const up=flag=>{if(ready!==flag){ready=flag;params.status(flag);}};
 async function start(){
  try{
   const api=await ablySDK();
   if(closed)return;
   rt=new api.Realtime({clientId:params.device,echoMessages:false,authCallback:(_,cb)=>{
    json(issuer,{cap:params.cap,device:params.device}).then(res=>cb(null,res.token),()=>cb(Error('Backup access unavailable.')));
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
 const o=options(),out={};
 if(o.local)return {primary:root.BILLIARDS_TOGETHER_LOCAL_PROVIDER('primary',params('primary')),backup:root.BILLIARDS_TOGETHER_LOCAL_PROVIDER('backup',params('backup'))};
 if(o.firebase)out.primary=firebase(o.firebase,params('primary'));
 if(o.issuer)out.backup=ably(o.issuer,params('backup'));
 return out;
}
root.BilliardsTogetherProviders={enabled,create};
})(globalThis);
