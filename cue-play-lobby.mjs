/* Public waiting lists use rotating rendezvous channels. The accepted pair
   derives the private Cue Play invitation locally. No invite is broadcast. */
export const queues=Object.freeze({
 apa8:'APA 8-ball',apa9:'APA 9-ball',eight:'8-ball practice',nine:'9-ball practice',open:'Open table',learning:'Learning Lobby'
});
const PERIOD=30*60*1000,PRESENCE=8500,FRESH=28000,REQUEST=45000,RETRY=3200,MAX_WAIT=20*60*1000;
const roles=['player','student','instructor'];
const apaGame=q=>q==='apa8'?'eight':q==='apa9'?'nine':null;
const levelValid=(q,n)=>!apaGame(q)||Number.isInteger(n)&&(q==='apa8'?n>=2&&n<=7:n>=1&&n<=9);
const hex=buf=>Array.from(new Uint8Array(buf),x=>x.toString(16).padStart(2,'0')).join('');
export function compatible(a,b){
 if(!a||!b||!Object.hasOwn(queues,a.queue)||a.queue!==b.queue||!levelValid(a.queue,a.level)||!levelValid(b.queue,b.level))return false;
 return a.queue==='learning'?(a.role==='student'&&b.role==='instructor'||a.role==='instructor'&&b.role==='student'):a.role==='player'&&b.role==='player';
}
export function rack(snapshot,queue){
 if(!snapshot||queue!=='eight'&&queue!=='nine')return snapshot;
 const {layout}=snapshot,pool=layout.tableType==='pool';
 const L=pool?layout.tableL:2.54,W=pool?layout.tableW:1.27,R=pool?layout.ballR:.028575;
 const rows=queue==='eight'?[[1],[9,2],[3,8,10],[11,4,12,5],[6,13,14,7,15]]:[[1],[2,3],[4,9,5],[6,7],[8]];
 const step=R*2.006;
 const balls=[{id:0,n:'CB',x:L*.25,y:W*.5,active:true},...rows.flatMap((row,j)=>row.map((id,i)=>({
  id,n:String(id),x:L*.75+j*step*Math.sqrt(3)/2,y:W/2+(i-(row.length-1)/2)*step,active:true
 })))];
 return {...snapshot,layout:{...layout,tableL:L,tableW:W,ballR:R,tableType:'pool',ballSet:pool?layout.ballSet:'classic',clothNap:0,setupMode:'custom',balls,annotations:null,freeAim:{x:L*.8,y:W*.5}},state:{...snapshot.state,pocketedLog:[]}};
}
export async function deriveMatch(C,subtle,privateKey,self,peer,request,requester){
 if(!compatible(self,peer))throw Error('Choose a compatible lobby player.');
 const ids=[self.id,peer.id].sort();
 if(!ids.includes(requester))throw Error('Invalid lobby requester.');
 const host=self.queue==='learning'?(self.role==='instructor'?self.id:peer.id):requester;
 const point=await subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:peer.pub.x,y:peer.pub.y},{name:'ECDH',namedCurve:'P-256'},false,[]);
 const secret=await subtle.deriveBits({name:'ECDH',public:point},privateKey,256);
 const tickets=self.id===ids[0]?[self.ticket,peer.ticket]:[peer.ticket,self.ticket];
 const game=apaGame(self.queue),league=game?{version:2,game,levels:host===self.id?[self.level,peer.level]:[peer.level,self.level]}:null;
 const nonce=(await C.hash(JSON.stringify(['cue-lobby-private-v1',hex(secret),self.queue,ids,tickets,request,...(league?[league.levels]:[])]))).slice(0,22);
 return {host:host===self.id,expectedHost:host,token:await C.tokenFor(host,nonce),lobby:{peer:peer.id,nonce,queue:self.queue},...(league?{league}:{})};
}
export async function open({queue,role,name,level,change,match},env=globalThis){
 const C=env.BilliardsTogether,N=env.BilliardsTogetherNetwork,subtle=env.crypto.subtle;
 if(!Object.hasOwn(queues,queue)||!roles.includes(role)||(queue==='learning'?role==='player':role!=='player')||!levelValid(queue,level))throw Error('Choose a lobby, role and valid skill level.');
 const who=await C.identity(),keys=await subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
 const {x,y}=await subtle.exportKey('jwk',keys.publicKey);
 const self={id:who.id,name:C.cleanName(name,role==='player'?'Player':role==='student'?'Student':'Instructor'),queue,role,...(apaGame(queue)?{level}:{}),ticket:C.random(),pub:{x,y}};
 const roster=new Map(),cooldown=new Map(),dismissed=new Set(),entered=Date.now();
 let net,epoch=-1,connecting=false,online=false,ended=false,expired=false,last=0,pending=null,note='',clock;
 function view(){
  if(ended)return;
  const now=Date.now();
  change({self,online,note,expired,pending:pending?{...pending,peer:pending.peer.name}:null,players:[...roster.values()].filter(p=>now-p.seen<FRESH&&compatible(self,p)&&!p.busy).sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id))});
 }
 const send=(type,data)=>net?net.send(type,data,{cloud:true}).then(()=>true,()=>false):Promise.resolve(false);
 const presence=()=>({name:self.name,queue,role,...(self.level?{level:self.level}:{}),ticket:self.ticket,pub:self.pub,busy:!!pending});
 function announce(force=false){
  const now=Date.now();
  if(!online||ended||!force&&now-last<PRESENCE)return;
  last=now;void send('lobby-presence',{presence:presence()});
 }
 const requestKey=(id,request)=>id+':'+request;
 function clear(message){
  if(pending){dismissed.add(requestKey(pending.peer.id,pending.id));if(dismissed.size>60)dismissed.delete(dismissed.values().next().value);}
  pending=null;note=message;announce(true);view();
 }
 function offer(type,p){
  return send(type,{to:p.peer.id,request:p.id,ticket:self.ticket,forTicket:p.peer.ticket,...(type==='lobby-request'?{presence:presence()}:{})});
 }
 function readPeer(m,p){
  if(!p||!Object.hasOwn(queues,p.queue)||!roles.includes(p.role)||!C.fmt(p.ticket)||!C.wide(p.pub?.x)||!C.wide(p.pub?.y)||!compatible(self,p))return null;
  return {id:m.from,name:C.cleanName(p.name),queue:p.queue,role:p.role,level:p.level,ticket:p.ticket,pub:{x:p.pub.x,y:p.pub.y},busy:!!p.busy,seen:Math.min(Date.now(),m.at)};
 }
 function retryOffer(){
  const p=pending,now=Date.now();
  if(!p||ended||!online||p.sending||now-(p.sentAt||0)<RETRY||now>p.until)return;
  if(p.stage==='sent'){
   p.sentAt=now;p.sending=true;
   void offer('lobby-request',p).finally(()=>{p.sending=false;});
  }else if(p.stage==='accepting'||p.stage==='starting'&&p.requester!==self.id){
   p.sentAt=now;p.sending=true;
   void offer('lobby-accept',p).then(ok=>{if(ok&&p===pending&&p.stage==='accepting')void launch(p);}).finally(()=>{p.sending=false;});
  }
 }
 function isPending(m){return pending&&m.request===pending.id&&m.from===pending.peer.id&&m.ticket===pending.peer.ticket&&m.forTicket===self.ticket;}
 async function launch(p){
  if(ended||pending!==p||p.stage==='starting')return;
  p.stage='starting';p.until=Date.now()+REQUEST;note='Opening your private table…';view();
  try{
   const args=await deriveMatch(C,subtle,keys.privateKey,self,p.peer,p.id,p.requester);
   if(ended||pending!==p)return;
   await match({...args,name:self.name,peerName:p.peer.name,queue});
  }catch(e){if(!ended&&pending===p){await offer('lobby-decline',p);clear(e.message||'Could not open the private table.');}}
 }
 async function message(m){
  if(ended||Math.abs(Date.now()-m.at)>FRESH)return;
  if(m.type==='lobby-presence'){
   const p=readPeer(m,m.presence);
   if(!p)return;
   const known=roster.has(m.from);
   roster.set(m.from,p);
   if(roster.size>60)roster.delete(roster.keys().next().value);
   if(!known&&Date.now()-last>2400)announce(true);
   view();return;
  }
  if(m.type==='lobby-left'){
   if(roster.get(m.from)?.ticket===m.ticket){roster.delete(m.from);view();}
   if(pending?.stage!=='starting'&&pending?.peer.id===m.from&&pending.peer.ticket===m.ticket)clear('That player left the waiting list.');
   return;
  }
  if(m.to!==self.id||!C.fmt(m.request))return;
  if(m.type==='lobby-request'){
   if(m.forTicket!==self.ticket||dismissed.has(requestKey(m.from,m.request)))return;
   if(isPending(m))return;
   const cached=roster.get(m.from),advertised=readPeer(m,m.presence);
   // The relayed request is signed by its sender and carries its player card,
   // so it can arrive before the periodic roster announcement.
   const peer=cached?.ticket===m.ticket&&Date.now()-cached.seen<FRESH?cached:advertised?.ticket===m.ticket?advertised:null;
   if(!peer||Date.now()-(cooldown.get(peer.id)||0)<6000)return;
   const mutual=pending?.stage==='sent'&&pending.peer.id===peer.id&&pending.peer.ticket===peer.ticket;
   if(pending&&(!mutual||self.id<peer.id))return;
   cooldown.set(peer.id,Date.now());if(cooldown.size>60)cooldown.delete(cooldown.keys().next().value);
   pending={id:m.request,peer,requester:peer.id,stage:mutual?'accepting':'received',until:Date.now()+REQUEST};
   note='';announce(true);view();if(mutual)retryOffer();
  }else if(isPending(m)){
   if(m.type==='lobby-accept'&&pending.stage==='sent')void launch(pending);
   else if(m.type==='lobby-decline'&&pending.stage!=='starting')clear('That match request closed. You’re still in the lobby.');
  }
 }
 async function connect(){
  if(ended||connecting)return;
  connecting=true;online=false;view();
  try{
   const time=Math.floor(Date.now()/PERIOD);
   if(epoch===time&&net){net.reconnect();return;}
   net?.close();net=null;roster.clear();epoch=time;
   const channel=(await C.hash('Billiards Trainer Cue Play public lobby v1:'+time)).slice(0,22);
   const n=await N.open(channel,{status(status){
    if(ended)return;
    const up=!!status.primary;if(up!==online){online=up;note='';if(pending)pending.sentAt=0;announce(true);retryOffer();view();}
   },message},{host:true,lobby:true,publicRoom:true,direct:false});
   if(ended)n.close();else{net=n;n.start();}
  }catch{note='The lobby could not connect. Try reconnecting.';view();}
  finally{connecting=false;}
 }
 const api={
  request(id){
   const peer=roster.get(id);
   if(!peer||peer.busy||Date.now()-peer.seen>=FRESH||pending||!online||ended)return;
   pending={id:C.random(),peer,requester:self.id,stage:'sent',until:Date.now()+REQUEST};
   note='';announce(true);view();retryOffer();
  },
  accept(){
   const p=pending;if(p?.stage!=='received'||!online||ended)return;
   p.stage='accepting';p.sentAt=0;note='';view();retryOffer();
  },
  decline(){if(!pending||pending.stage==='starting')return;void offer('lobby-decline',pending);clear('Request closed. You’re still in the lobby.');},
  reconnect(){void connect();},
  close(){
   if(ended)return;
   const previous=net;ended=true;clearInterval(clock);net=null;
   if(previous){
    const stop=setTimeout(()=>previous.close(),800);
    void previous.send('lobby-left',{ticket:self.ticket},{cloud:true}).catch(()=>{}).finally(()=>{clearTimeout(stop);previous.close();});
   }
  }
 };
 clock=setInterval(()=>{
  if(ended)return;
  const now=Date.now();
  if(now-entered>MAX_WAIT&&!pending){
   online=false;expired=true;note='Your waiting time ended. Rejoin if you’re still looking.';view();api.close();return;
  }
  if(pending&&pending.stage!=='starting'&&now>pending.until)clear('The request timed out. You’re still in the lobby.');
  if(!pending&&Math.floor(now/PERIOD)!==epoch)void connect();
  announce();retryOffer();view();
 },1700);
 void connect();return api;
}
