const path=/^\/v1\/room\/([A-Za-z0-9_-]{43})$/;
const limit=34000,life=4*60*60*1000;
function send(s,value){try{s.send(JSON.stringify(value));}catch{}}
function drop(s,why,event='rejected'){if(why)send(s,{t:event});try{s.close(1008,why||'Room closed');}catch{}}
const cap=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s);
const instance=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{16}$/.test(s)?s:null;
export default {async fetch(req,env){
 const pathname=new URL(req.url).pathname,m=pathname.match(path);
 if(req.method==='GET'&&pathname==='/v1/health')return new Response('billiards-personal-relay-v1',{headers:{'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'}});
 if(!m||req.method!=='GET'||req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('Not found',{status:404});
 const origins=(env.CLIENT_ORIGINS||'https://lovemyfreetime.github.io').split(',').map(s=>s.trim());
 if(!origins.includes(req.headers.get('Origin')))return new Response('Open Billiards Trainer to join.',{status:403});
 return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req);
}};
export class LiveRoom{
 constructor(ctx){this.ctx=ctx;}
 async fetch(){
  if(this.ctx.getWebSockets().length>=4)return new Response('Room busy',{status:429});
  const p=new WebSocketPair(),c=p[0],s=p[1];this.ctx.acceptWebSocket(s);s.serializeAttachment({role:null,time:Date.now(),n:0});
  return new Response(null,{status:101,webSocket:c});
 }
 socket(role){return this.ctx.getWebSockets().find(s=>s.readyState===1&&s.deserializeAttachment()?.role===role);}
 other(role){return this.socket(role==='host'?'guest':'host');}
 async webSocketMessage(s,message){
  const now=Date.now(),a=s.deserializeAttachment();
  if(!a||typeof message!=='string'||message.length>limit)return drop(s,'Invalid frame');
  if(now-a.time>10000){a.time=now;a.n=0;}
  if(++a.n>230)return drop(s,'Too many updates');s.serializeAttachment(a);
  let m;try{m=JSON.parse(message);}catch{return drop(s,'Invalid frame');}
  if(!a.role){
   if(m?.t!=='hello'||m.v!==1||!['host','guest'].includes(m.role))return drop(s,'Invalid invitation');
   return this.ctx.blockConcurrencyWhile(async()=>{
    const existing=this.socket(m.role);let entry=await this.ctx.storage.get('invite');
    if(m.role==='host'){
     if(!cap(m.claim)||entry&&(entry.claim!==m.claim||now>=entry.until))return drop(s,'Invite in use or expired');
     if(!entry){
      const until=now+life;entry={claim:m.claim,until,guest:cap(m.reservedGuest)?m.reservedGuest:null};
      await this.ctx.storage.put('invite',entry);await this.ctx.storage.setAlarm(until);
     }
    }else{
     if(!entry)return drop(s,'Waiting for host','pending');
     if(now>=entry.until||entry.guest&&entry.guest!==m.claim||existing&&!entry.guest)return drop(s,'Invite expired or seat reserved');
     if(!entry.guest&&cap(m.claim)){entry.guest=m.claim;await this.ctx.storage.put('invite',entry);}
    }
    if(existing&&existing!==s){existing.serializeAttachment({role:null});drop(existing);}
    a.role=m.role;a.instance=instance(m.instance);s.serializeAttachment(a);send(s,{t:'ready'});
    const peer=this.other(m.role);if(peer){send(s,{t:'peer',instance:peer.deserializeAttachment()?.instance});send(peer,{t:'peer',instance:a.instance});}
   });
  }
  if(m?.t!=='packet'||typeof m.value!=='string'||!/^[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+$/.test(m.value))return drop(s,'Invalid packet');
  const peer=this.other(a.role);if(peer)send(peer,{t:'packet',value:m.value});
 }
 webSocketClose(s){const role=s.deserializeAttachment()?.role;if(role){const peer=this.other(role);if(peer)send(peer,{t:'left'});}}
 webSocketError(s){this.webSocketClose(s);}
 async alarm(){for(const s of this.ctx.getWebSockets())drop(s,'Invite expired');await this.ctx.storage.deleteAll();}
}
