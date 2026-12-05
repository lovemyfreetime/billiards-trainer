/* Public match lists use rotating rendezvous channels. The accepted pair
   derives the private Cue Play invitation locally. No invite is broadcast. */
export const queues=Object.freeze({
 open:'Open Table',eight:'8-ball',nine:'9-ball',apa8:'APA 8-ball',apa9:'APA 9-ball',
 bcapl:'BCA Pool League',usapl:'USAPL',ultimate:'Ultimate Pool',learning:'Lessons'
});
const PERIOD=30*60*1000,PRESENCE=8500,FRESH=28000,REQUEST=45000,RETRY=3200,MAX_WAIT=20*60*1000;
const apaGame=q=>q==='apa8'?'eight':q==='apa9'?'nine':null;
const levelValid=(q,n)=>!apaGame(q)||Number.isInteger(n)&&(q==='apa8'?n>=2&&n<=7:n>=1&&n<=9);
const hex=buf=>Array.from(new Uint8Array(buf),x=>x.toString(16).padStart(2,'0')).join('');
export function compatible(a,b){
 if(!a||!b||!Object.hasOwn(queues,a.queue)||a.queue!==b.queue||!levelValid(a.queue,a.level)||!levelValid(b.queue,b.level))return false;
 if((a.intent||b.intent)&&!(['host','join'].includes(a.intent)&&['host','join'].includes(b.intent)&&a.intent!==b.intent))return false;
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
 const host=self.intent?(self.intent==='host'?self.id:peer.id):self.queue==='learning'?(self.role==='instructor'?self.id:peer.id):requester;
 const point=await subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:peer.pub.x,y:peer.pub.y},{name:'ECDH',namedCurve:'P-256'},false,[]);
 const secret=await subtle.deriveBits({name:'ECDH',public:point},privateKey,256);
 const tickets=self.id===ids[0]?[self.ticket,peer.ticket]:[peer.ticket,self.ticket];
 const game=apaGame(self.queue),league=game?{version:2,game,levels:host===self.id?[self.level,peer.level]:[peer.level,self.level]}:null;
 const nonce=(await C.hash(JSON.stringify(['cue-lobby-private-v1',hex(secret),self.queue,ids,tickets,request,...(league?[league.levels]:[])]))).slice(0,22);
 return {host:host===self.id,expectedHost:host,token:await C.tokenFor(host,nonce),lobby:{peer:peer.id,nonce,queue:self.queue},...(league?{league}:{})};
}
export async function open({intent,queue='open',name,level,change,match},env=globalThis){
 const C=env.BilliardsTogether,N=env.BilliardsTogetherNetwork,subtle=env.crypto.subtle;
 const hosting=intent==='host';
 if(!['host','join'].includes(intent)||hosting&&(!Object.hasOwn(queues,queue)||!levelValid(queue,level)))throw Error('Choose a match.');
 const who=await C.identity(),keys=await subtle.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);
 const {x,y}=await subtle.exportKey('jwk',keys.publicKey);
 const self={id:who.id,name:C.cleanName(name),intent,ticket:C.random(),pub:{x,y}};
 const card=(kind,skill)=>({...self,queue:kind,role:kind==='learning'?(hosting?'instructor':'student'):'player',...(apaGame(kind)?{level:skill}:{})});
 const host=hosting?card(queue,level):null,roster=new Map(),dismissed=new Set(),entered=Date.now();
 let net=null,epoch=-1,connecting=false,online=false,ended=false,expired=false,last=0,lastFind=0,pending=null,note='',clock;
 function draw(){
  if(!ended)change({online,note,expired,pending:pending?{id:pending.id,name:pending.peer.name,queue:pending.me.queue,starting:pending.starting}:null,
   matches:hosting?[]:[...roster.values()].filter(p=>Date.now()-p.seen<FRESH&&!p.busy).sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id))});
 }
 const send=(type,data)=>net?net.send(type,data,{cloud:true}).then(()=>true,()=>false):Promise.resolve(false);
 function announce(force=false){
  const now=Date.now();
  if(!host||!online||ended||!force&&now-last<PRESENCE)return;
  last=now;void send('lobby-presence',{presence:{...host,busy:!!pending}});
 }
 function readCard(m,value,intent){
  if(!value||value.intent!==intent||value.id!==m.from||!Object.hasOwn(queues,value.queue)||!levelValid(value.queue,value.level)||
     value.role!==(value.queue==='learning'?(intent==='host'?'instructor':'student'):'player')||
     !C.fmt(value.ticket)||!C.wide(value.pub?.x)||!C.wide(value.pub?.y))return null;
  return {id:m.from,name:C.cleanName(value.name),intent,queue:value.queue,role:value.role,level:value.level,ticket:value.ticket,
   pub:{x:value.pub.x,y:value.pub.y},busy:value.busy===true,seen:Math.min(Date.now(),m.at)};
 }
 const offer=(type,p)=>send(type,{to:p.peer.id,request:p.id,ticket:self.ticket,forTicket:p.peer.ticket,
  ...(type==='lobby-request'?{presence:p.me}:{})});
 const matchesPending=m=>pending&&pending.id===m.request&&pending.peer.id===m.from&&pending.peer.ticket===m.ticket&&m.forTicket===self.ticket;
 function clear(message=''){
  if(pending){dismissed.add(pending.peer.id+':'+pending.id);if(dismissed.size>60)dismissed.delete(dismissed.values().next().value);}
  pending=null;note=message;announce(true);draw();
 }
 async function launch(p){
  if(ended||p!==pending||p.starting)return;
  p.starting=true;draw();
  try{
   const args=await deriveMatch(C,subtle,keys.privateKey,p.me,p.peer,p.id,hosting?self.id:p.peer.id);
   if(ended||p!==pending)return;
   await match({...args,name:self.name,peerName:p.peer.name,queue:p.me.queue});
  }catch{
   if(!ended&&p===pending){void offer('lobby-decline',p);clear('Could not open the match. Try again.');}
  }
 }
 function retry(){
  const p=pending,now=Date.now();
  if(!p||ended||!online||p.sending||now>p.until||now-(p.sentAt||0)<RETRY||!hosting&&p.starting)return;
  p.sentAt=now;p.sending=true;
  void offer(hosting?'lobby-accept':'lobby-request',p).then(ok=>{if(hosting&&ok)void launch(p);}).finally(()=>{p.sending=false;});
 }
 function message(m){
  if(ended||m.from===self.id||Math.abs(Date.now()-m.at)>FRESH)return;
  if(m.type==='lobby-find'){
   if(hosting&&Date.now()-lastFind>1600){lastFind=Date.now();announce(true);}
   return;
  }
  if(m.type==='lobby-presence'){
   if(hosting)return;
   const p=readCard(m,m.presence,'host');if(!p)return;
   roster.set(p.id,p);
   if(roster.size>60)roster.delete(roster.keys().next().value);
   draw();return;
  }
  if(m.type==='lobby-left'){
   if(roster.get(m.from)?.ticket===m.ticket){roster.delete(m.from);draw();}
   if(!pending?.starting&&pending?.peer.id===m.from&&pending.peer.ticket===m.ticket)clear('That match is no longer available.');
   return;
  }
  if(m.to!==self.id||m.forTicket!==self.ticket||!C.fmt(m.request))return;
  if(m.type==='lobby-request'&&hosting){
   const peer=readCard(m,m.presence,'join');
   if(!peer||peer.ticket!==m.ticket||!compatible(host,peer)||dismissed.has(peer.id+':'+m.request))return;
   if(matchesPending(m)){retry();return;}
   if(pending){void offer('lobby-decline',{id:m.request,peer});return;}
   pending={id:m.request,peer,me:host,until:Date.now()+REQUEST};
   note='';announce(true);draw();retry();
  }else if(matchesPending(m)){
   if(m.type==='lobby-accept'&&!hosting)void launch(pending);
   if(m.type==='lobby-decline'&&!pending.starting){roster.delete(m.from);clear(hosting?'':'That match is no longer available.');}
  }
 }
 async function connect(){
  if(ended||connecting)return;
  connecting=true;
  try{
   const time=Math.floor(Date.now()/PERIOD);
   if(epoch===time&&net){net.reconnect();return;}
   net?.close();net=null;online=false;roster.clear();epoch=time;draw();
   const channel=(await C.hash('Billiards Trainer Cue Play match list v2:'+time)).slice(0,22);
   const n=await N.open(channel,{status(status){
    if(ended)return;
    const up=!!status.primary;
    if(up!==online){online=up;note='';if(pending)pending.sentAt=0;announce(true);if(up&&!hosting)void send('lobby-find',{});retry();draw();}
   },message},{host:true,lobby:true,publicRoom:true,direct:false});
   if(ended)n.close();else{net=n;n.start();}
  }catch{note='Could not open Cue Play. Try again.';draw();}
  finally{connecting=false;}
 }
 const api={
  join(id,skill){
   const p=roster.get(id);
   if(hosting||ended||!online||pending||!p||p.busy||Date.now()-p.seen>=FRESH||!levelValid(p.queue,skill))return false;
   pending={id:C.random(),peer:p,me:card(p.queue,skill),until:Date.now()+REQUEST};note='';draw();retry();return true;
  },
  cancel(){if(pending&&!pending.starting){void offer('lobby-decline',pending);clear();}},
  reconnect(){void connect();},
  close(){
   if(ended)return;
   const previous=net,request=pending&&!pending.starting?offer('lobby-decline',pending):Promise.resolve();
   ended=true;clearInterval(clock);net=null;
   if(previous){
    const stop=setTimeout(()=>previous.close(),800);
    const left=hosting?previous.send('lobby-left',{ticket:self.ticket},{cloud:true}):Promise.resolve();
    void Promise.allSettled([request,left]).finally(()=>{clearTimeout(stop);previous.close();});
   }
  }
 };
 clock=setInterval(()=>{
  if(ended)return;
  const now=Date.now();
  if(now-entered>MAX_WAIT&&!pending){online=false;expired=true;draw();api.close();return;}
  if(pending&&!pending.starting&&now>pending.until)clear(hosting?'':'Could not join that match. Try again.');
  if(!pending&&Math.floor(now/PERIOD)!==epoch)void connect();
  announce();retry();draw();
 },1700);
 void connect();return api;
}
