/* Play Together protocol. No provider credentials or server dependencies. */
(function(root, factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BilliardsTogether=api;})(globalThis,function(root){'use strict';
const Apa=typeof module==='object'&&module.exports?require('./cue-play-apa.js'):root.BilliardsApa;
const enc=new TextEncoder(),dec=new TextDecoder(),byteLimit=470000,frameLimit=56000,retain=6*60*60*1000;
const fmt=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{22}$/.test(s);
const wide=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{43}$/.test(s);
const cleanName=(s,f='Player')=>typeof s==='string'&&s.trim()?s.replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,40):f;
const at=()=>Date.now(),clone=x=>JSON.parse(JSON.stringify(x)),head=x=>JSON.stringify(x);
function base(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function unbase(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0));}
const random=()=>base(root.crypto.getRandomValues(new Uint8Array(16)));
const hash=async s=>base(new Uint8Array(await root.crypto.subtle.digest('SHA-256',enc.encode(s))));
const compactHash=async s=>base(unbase(await hash(s)).slice(0,16));
const store=(area,key,val)=>{try{root[area].setItem(key,head(val));return true;}catch{return false;}};
const load=(area,key)=>{try{return JSON.parse(root[area].getItem(key));}catch{return null;}};
const stable=(keys,label)=>label+':'+keys.x+':'+keys.y;
const fingerprint=p=>compactHash(stable(p,'player'));
const tokenFor=(id,nonce)=>compactHash('invite:'+id+':'+nonce);
const validMode=m=>['match','lesson','play'].includes(m);
const maxMatchSeats=12,validCapacity=(mode,n)=>validMode(mode)&&Number.isInteger(n)&&n>=2&&n<=(mode==='match'?maxMatchSeats:2);
let identityTask;
function identity(){
 return identityTask||=(async()=>{
  const subtle=root.crypto.subtle,storage='billiards-play-together-device-v2';
  let saved=load('localStorage',storage),pair;
  try{if(saved?.k&&wide(saved.k.x)&&wide(saved.k.y))pair=await subtle.importKey('jwk',saved.k,{name:'ECDSA',namedCurve:'P-256'},true,['sign']);}catch{}
  if(!pair){
   pair=(await subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify'])).privateKey;
   saved={k:await subtle.exportKey('jwk',pair)};
   if(!store('localStorage',storage,saved))throw Error('This browser cannot save your seat. Allow site storage to play.');
  }
  const p={x:saved.k.x,y:saved.k.y},id=await fingerprint(p);
  return {id,async sign(type,detail){
   const m=head({...detail,type,from:id});
   if(m.length>byteLimit)throw Error('This table is too large for Live Sessions.');
   return {p,m,s:base(new Uint8Array(await subtle.sign({name:'ECDSA',hash:'SHA-256'},pair,enc.encode(m))))};
  }};
 })();
}
const publics=new Map();
async function verify(packet){
 if(!wide(packet?.p?.x)||!wide(packet?.p?.y)||typeof packet.m!=='string'||packet.m.length>byteLimit||typeof packet.s!=='string'||!/^[\w-]{86}$/.test(packet.s))throw Error('Invalid message.');
 const keyText=stable(packet.p,'key');let entry=publics.get(keyText);
 if(!entry){
  entry=await Promise.all([fingerprint(packet.p),root.crypto.subtle.importKey('jwk',{...packet.p,kty:'EC',crv:'P-256'}, {name:'ECDSA',namedCurve:'P-256'},false,['verify'])]);
  if(publics.size>96)publics.clear();publics.set(keyText,entry);
 }
 if(!await root.crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},entry[1],unbase(packet.s),enc.encode(packet.m)))throw Error('Invalid signature.');
 const data=JSON.parse(packet.m);
 if(data?.from!==entry[0])throw Error('Player does not match.');
 return data;
}
const lobbyModes=Object.freeze({eight:'match',nine:'match',open:'match',learning:'lesson',apa8:'match',apa9:'match',bcapl:'match',usapl:'match',ultimate:'match'});
const lobbyMode=queue=>Object.hasOwn(lobbyModes,queue)?lobbyModes[queue]:null;
async function makeInvite(mode,name,capacity,continued=false,game=null,nearby=false,lobby=null,league=null){
 if(!validCapacity(mode,capacity))throw Error('Invalid player count.');
 if(lobby&&(!fmt(lobby.peer)||!fmt(lobby.nonce)||lobbyMode(lobby.queue)!==mode||capacity!==2||nearby))throw Error('Invalid lobby match.');
 if(league&&(!Apa||![1,2].includes(league.version)||mode!=='match'||capacity!==2||continued||lobby&&Apa.queues[lobby.queue]!==league.game))throw Error('Invalid APA league match.');
 if(lobby&&/^apa/.test(lobby.queue)&&!league)throw Error('APA skill levels are required.');
 const config=league?Apa.configure(league.game,league.levels,league.version):null;
 const device=await identity(),nonce=lobby?.nonce||random(),token=await tokenFor(device.id,nonce);
 const manifest=await device.sign('invite',{nonce,mode,name:cleanName(name),capacity,continued:!!continued,game:mode==='play'?cleanName(game,'Billiards Play'):null,born:at(),...(mode==='match'?{turnRules:1,groupVersion:1}:{}),...(mode!=='play'?{roomUx:1}:{}),...(lobby?{lobbyQueue:lobby.queue,reserved:lobby.peer}:{}),...(config?{league:config}:{}),...(nearby?{nearby:true}:{})});
 return {token,manifest};
}
async function validateInvite(token,manifest){
 if(!fmt(token))throw Error('Invalid invitation.');
 const m=await verify(manifest);
 if(m.type!=='invite'||!fmt(m.nonce)||!validMode(m.mode)||!Number.isSafeInteger(m.born)||m.born>at()+120000||at()-m.born>retain||token!==await tokenFor(m.from,m.nonce)
  ||!validCapacity(m.mode,m.capacity)||m.name!==cleanName(m.name)||typeof m.continued!=='boolean'||(m.mode==='play'&&m.game!==cleanName(m.game)))throw Error('This invite is unavailable.');
 if((m.lobbyQueue!==undefined||m.reserved!==undefined)&&(!fmt(m.reserved)||m.reserved===m.from||lobbyMode(m.lobbyQueue)!==m.mode||m.capacity!==2||m.nearby))throw Error('This lobby match is unavailable.');
 if(m.league!==undefined){
  if(!Apa||![1,2].includes(m.league?.version)||m.mode!=='match'||m.capacity!==2||m.continued||m.lobbyQueue&&Apa.queues[m.lobbyQueue]!==m.league.game)throw Error('Update the Trainer to use APA matches.');
  Apa.configure(m.league.game,m.league.levels,m.league.version);
 }else if(m.lobbyQueue&&/^apa/.test(m.lobbyQueue))throw Error('Invalid APA lobby match.');
 return m;
}
async function names(token){
 if(!fmt(token))throw Error('Invalid invitation.');
 const cap=await hash('access:'+token),room=await hash('room:'+cap);
 const key=await root.crypto.subtle.importKey('raw',unbase(await hash('payload:'+token)),{name:'AES-GCM'},false,['encrypt','decrypt']);
 return {cap,room,key};
}
async function encrypt(key,packet,room){
 const bytes=enc.encode(head(packet)),iv=root.crypto.getRandomValues(new Uint8Array(12));
 if(bytes.length>byteLimit)throw Error('This table is too large for Live Sessions.');
 let data=bytes,compressed=false;
 if(bytes.length>1400&&root.CompressionStream){
  const gzip=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
  if(gzip.length<bytes.length){data=gzip;compressed=true;}
 }
 const cipher=new Uint8Array(await root.crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(room+(compressed?'z':'p'))},key,data));
 const result=(compressed?'z':'p')+base(iv)+'.'+base(cipher);
 if(result.length>frameLimit)throw Error('This table update is too large to send.');
 return result;
}
async function decrypt(key,wire,room){
 if(typeof wire!=='string'||wire.length>frameLimit||! /^[zp][\w-]{16}\.[\w-]+$/.test(wire))throw Error('Invalid connection frame.');
 const [iv,cipher]=wire.slice(1).split('.');
 const bytes=await root.crypto.subtle.decrypt({name:'AES-GCM',iv:unbase(iv),additionalData:enc.encode(room+wire[0])},key,unbase(cipher));
 if(wire[0]!=='z')return JSON.parse(dec.decode(bytes));
 if(!root.DecompressionStream)throw Error('This browser cannot open the compressed update.');
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(),parts=[];let n=0;
 for(;;){const next=await stream.read();if(next.done)break;n+=next.value.length;if(n>byteLimit){await stream.cancel();throw Error('Update too large.');}parts.push(next.value);}
 return JSON.parse(await new Blob(parts).text());
}
const uiText=(mode,continued,game)=>{
 const title=mode==='lesson'?'Lesson':mode==='play'?cleanName(game,'Billiards Play'):'Match';
 const fresh=mode==='lesson'?'Would you like a billiards lesson?':mode==='play'?'Join our game of '+title+'.':'Want to play a match?';
 const again=mode==='lesson'?'Ready to continue our lesson?':mode==='play'?'Want to pick up our game of '+title+'?':'Ready to continue our match?';
 return {title,join:continued?'Continue '+title:mode==='lesson'?'Join Lesson':'Join Game',text:continued?again:fresh};
};
const publicRelay='public-v1',nearbyRelay='nearby-v1';
const validRelay=v=>v===publicRelay||v===nearbyRelay||fmt(v);
function relayTag(){const f=root.BILLIARDS_TOGETHER_CONFIG?.firebase;return fmt(f?.pilot)?f.pilot:f?.public?publicRelay:'';}
function inviteURL(token,origin,grant=''){
 if(!fmt(token))throw Error('Invalid invitation.');
 // A shell URL that was already a known route to earlier offline workers.
 const u=new URL('index.html',origin);u.searchParams.set('train','1');u.hash='invite='+token+(validRelay(grant)?'.'+grant:'');
 return u.href;
}
function inviteLink(token,origin,grant=''){
 const route=new URL(inviteURL(token,origin,grant)),link=new URL('j/',origin);
 link.hash=route.hash;return link.href;
}
function readInvite(hashString){const token=hashString.replace(/^#?(?:invite=|together=)?/,'').split('.')[0];return fmt(token)?token:null;}
const validAim=x=>x&&['x','y','speed','follow','spin'].every(k=>Number.isFinite(x[k]))&&x.x>=0&&x.x<=1&&x.y>=0&&x.y<=1&&x.speed>=0&&x.speed<=12&&Math.abs(x.follow)<=1&&Math.abs(x.spin)<=1&&
 (x.angle===undefined||Number.isFinite(x.angle)&&Math.abs(x.angle)<=Math.PI)&&
 (x.elevation===undefined||Number.isFinite(x.elevation)&&x.elevation>=0&&x.elevation<=70)&&
 (x.airborne===undefined||typeof x.airborne==='boolean')&&
 (x.cue===undefined||!!x.cue&&['x','y'].every(k=>Number.isFinite(x.cue[k])&&x.cue[k]>=0&&x.cue[k]<=1));
const validStroke=x=>validAim(x)&&x.speed>0;
function validTable(x){
 if(x?.format!=='billiards-trainer'||x.kind!=='session'||!x.layout||!Array.isArray(x.layout.balls)||x.layout.balls.length>128)return false;
 return Number.isFinite(x.layout.tableL)&&x.layout.tableL>0&&Number.isFinite(x.layout.tableW)&&x.layout.tableW>0&&x.layout.balls.every(b=>Number.isSafeInteger(b.id)&&Number.isFinite(b.x)&&Number.isFinite(b.y))&&head(x).length<=180000;
}
const seats=s=>s.seats.map(x=>x.id);
const majority=s=>Math.floor(s.seats.length/2)+1;
const seat=(s,id)=>s.seats.find(x=>x.id===id);
const nextTurn=(s,id)=>{const ids=seats(s);return ids[(Math.max(0,ids.indexOf(id))+1)%ids.length];};
function initial(meta,snapshot=null,scores=[],carry=[]){
 if(snapshot&&!validTable(snapshot))throw Error('Invalid table.');
 const validScore=n=>Number.isSafeInteger(n)&&n>=0?n:0;
 const former=Array.isArray(carry)?carry.slice(0,meta.capacity).filter(row=>fmt(row?.id)).map(row=>({id:row.id,score:validScore(row.score)})):[];
 const values=Array.from({length:meta.capacity},(_,i)=>former.length?(i===0?former.find(row=>row.id===meta.from)?.score||0:0):validScore(scores[i]));
 return {seq:0,term:0,leader:meta.from,phase:'waiting',mode:meta.mode,capacity:meta.capacity,chair:meta.from,turnRules:meta.turnRules===1?1:0,
  ...(meta.mode==='match'&&meta.groupVersion===1?{scene:{kind:'trainer',key:null}}:{}),
  ...(meta.roomUx===1?{roomUx:1,undo:[],redo:[]}:{}),...(meta.lobbyQueue?{lobbyQueue:meta.lobbyQueue,reserved:meta.reserved}:{}),...(meta.league?{apa:Apa.init(meta.league)}:{}),
  seats:[{id:meta.from,name:meta.name}],turn:meta.from,score:values.slice(0,meta.capacity),stats:{},former,snapshot:meta.league?.version===2&&snapshot?Apa.buildLag(snapshot):snapshot};
}
const tableFrame=s=>({snapshot:s.snapshot,turn:s.turn,score:s.score,stats:s.stats||{},seatsSeen:s.seats.length,lastShot:s.lastShot,lastOutcome:s.lastOutcome});
const keepHistory=(frames,frame)=>[...frames.slice(-15),frame];
function remember(s,next,snapshot=s.snapshot){
 if(s.roomUx!==1)return;
 next.undo=keepHistory(s.undo,tableFrame({...s,snapshot}));next.redo=[];
}
function reduce(s,op,actor,election=false){
 if(!s||!op||s.phase==='ended'||!seat(s,actor))throw Error('Invalid table action.');
 if((!election&&actor!==s.leader)||(election&&op.type!=='elect'))throw Error('Another player is coordinating this table.');
 let next={...s,seq:s.seq+1};
 if(typeof op.type==='string'&&op.type.startsWith('apa-')){
  if(!s.apa)throw Error('This is not an APA match.');
  Apa.action(s,next,op);return next;
 }
 if(s.apa&&['pass','skip-unavailable','scene','refresh','history','layout','pause','resume'].includes(op.type))throw Error('Use the APA match controls.');
 switch(op.type){
  case 'admit': {
   const open=s.phase==='waiting'||s.mode==='match'&&s.turnRules===1&&s.phase==='playing';
   if(s.seats.length>=s.capacity||!fmt(op.id)||seat(s,op.id)||s.reserved&&s.reserved!==op.id||!open)throw Error('This match has no open seat.');
   next.seats=[...s.seats,{id:op.id,name:cleanName(op.name,'Player '+(s.seats.length+1))}];
   if(s.former?.length){next.score=[...s.score];next.score[s.seats.length]=s.former.find(row=>row.id===op.id)?.score||0;}break;
  }
  case 'start':{
   const ready=s.mode==='match'&&s.turnRules===1?s.seats.length>=2:s.seats.length===s.capacity;
   if(s.phase!=='waiting'||!ready||!validTable(op.snapshot))throw Error('Waiting for the other player.');
   next.phase='playing';next.snapshot=s.apa?.lagPlay?Apa.buildLag(s.snapshot||op.snapshot):op.snapshot;break;
  }
  case 'control':{
   if(s.mode!=='lesson'||!seat(s,op.turn)||op.chair!==s.chair||!validTable(op.snapshot))throw Error('Invalid lesson control.');
   remember(s,next);next.turn=op.turn;next.snapshot=op.snapshot;break;
  }
  case 'refresh':{
   if(s.roomUx!==1||s.scene?.kind==='play'||s.phase!=='playing'||op.player!==s.turn||!validTable(op.snapshot))throw Error('Only the active player can refresh this table.');
   if(head(op.snapshot)!==head(s.snapshot)){remember(s,next);next.snapshot=op.snapshot;}
   break;
  }
  case 'history':{
   if(s.roomUx!==1||s.scene?.kind==='play'||s.phase!=='playing'||op.player!==s.turn||!['undo','redo'].includes(op.direction))throw Error('Invalid table history action.');
   const from=op.direction,to=from==='undo'?'redo':'undo',frame=s[from].at(-1);
   if(!frame)throw Error('No more table history.');
   const {seatsSeen,...past}=frame;
   next={...next,...past,score:past.score.map((n,i)=>i<seatsSeen?n:s.score[i]),[from]:s[from].slice(0,-1),[to]:keepHistory(s[to],tableFrame(s))};
   break;
  }
  case 'shot':
  case 'trainer-shot':{
   if(s.scene?.kind==='play')throw Error('The group is in Billiards Play.');
   if(s.phase!=='playing'||op.player!==s.turn||!fmt(op.shot)||!validTable(op.snapshot)||!Array.isArray(op.removed)||op.removed.length>32||!op.removed.every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Invalid shot result.');
   if(s.apa){
    if(op.type!=='trainer-shot'||!validTable(op.before))throw Error('Invalid APA starting layout.');
    Apa.shot(s,next,op);
    if(s.apa.stage!=='lag')next.apaLast={op,base:{...tableFrame(s),apa:s.apa},defensiveMarked:s.apa.defensive};break;
   }
   if(op.before!==undefined&&(s.roomUx!==1||!validTable(op.before)))throw Error('Invalid starting layout.');
   const before=op.before||s.snapshot;
   remember(s,next,before);
   const allowed=new Set(before.layout.balls.filter(b=>b.active!==false&&!b.marker).map(b=>b.id));
   const left=new Set(op.snapshot.layout.balls.filter(b=>b.active!==false&&!b.marker).map(b=>b.id));
   const pts=[...new Set(op.removed)].filter(id=>id>0&&allowed.has(id)&&!left.has(id)).length;
   const ruled=op.type==='trainer-shot',r=op.report;
   if(ruled&&(s.mode!=='match'||s.turnRules!==1||!r||!(r.first===null||Number.isSafeInteger(r.first)&&r.first>0)||typeof r.scratch!=='boolean'||typeof r.railAfter!=='boolean'))throw Error('Invalid shot report.');
   next.snapshot=op.snapshot;next.lastShot=op.shot;
   if(s.mode==='match'){
    const foul=ruled&&(r.scratch||r.first===null||!allowed.has(r.first)||(!pts&&!r.railAfter));
    next.score=[...s.score];next.score[seats(s).indexOf(s.turn)]+=foul?0:pts;
   const old=s.stats?.[op.player]||{shots:0,potted:0,fouls:0};
   next.stats={...s.stats,[op.player]:{shots:old.shots+1,potted:old.potted+pts,fouls:old.fouls+(foul?1:0)}};
    if(!ruled||foul||!pts)next.turn=nextTurn(s,s.turn);
    if(ruled)next.lastOutcome=foul?'foul':pts?'made':'miss';
   }
   break;
  }
  case 'handoff':
  case 'elect':{
   if(!seat(s,op.to)||op.to===s.leader||(election&&op.to!==actor)||(!election&&op.type==='elect'))throw Error('Invalid host handoff.');
   next.leader=op.to;next.term=s.term+1;
   if(s.mode==='match'&&s.turnRules!==1&&s.turn===s.leader)next.turn=nextTurn(s,s.leader);
   break;
  }
  case 'scene':{
   if(!s.scene||s.mode!=='match'||s.phase!=='playing'||!['trainer','play'].includes(op.kind)||s.scene.kind===op.kind||!fmt(op.key))throw Error('Invalid group location.');
   next.scene={kind:op.kind,key:op.key};
   if(op.snapshot!==undefined){if(op.kind!=='play'||!validTable(op.snapshot))throw Error('Invalid carried table.');next.snapshot=op.snapshot;}
   break;
  }
  case 'layout':{
   if(s.mode!=='lesson'||s.phase!=='playing'||op.player!==s.turn||!validTable(op.snapshot))throw Error('Invalid lesson layout.');
   next.snapshot=op.snapshot;break;
  }
  case 'skip-unavailable':
  case 'pass':{
   if(s.phase!=='playing'||s.mode!=='match'||op.player!==s.turn)throw Error('Invalid turn.');
   remember(s,next);next.turn=nextTurn(s,s.turn);break;
  }
  case 'pause':next.phase='paused';break;
  case 'resume':if(s.phase!=='paused')throw Error('This game isn’t paused.');next.phase='playing';break;
  case 'end':next.phase='ended';break;
  default:throw Error('Unknown table action.');
 }
 return next;
}
class Journal{
 constructor(init,tip='genesis',room=''){this.state=init;this.tip=tip;this.room=room;this.list=[];this.voted=new Map();}
 async proposal(packet){
  const p=await verify(packet);
  const election=p.op?.type==='elect';
  if(p.type!=='propose'||(this.room&&p.room!==this.room)||p.base!==this.tip||p.term!==this.state.term||(election&&!seat(this.state,p.from)))throw Error('This update isn’t the next one.');
  const next=reduce(this.state,p.op,p.from,election);
  return {p,next,id:await hash(packet.m),packet};
 }
 async vote(device,entry,options={}){
  if(!seat(this.state,device.id))throw Error('No seat to approve from.');
  const election=entry.p.op.type==='elect';
  // One regular vote per committed checkpoint; one election vote. Network
  // recovery may switch route, but an old host never commits without a quorum.
  const key=entry.p.base+':'+(election?'elect':'turn');
  const previous=this.voted.get(key);
  if(previous&&previous!==entry.id)throw Error('Already acknowledged a different update.');
  if(!election&&this.voted.has(entry.p.base+':elect'))throw Error('Already agreed to a new host.');
  if(election&&this.voted.has(entry.p.base+':turn')&&!options.allowElection)throw Error('A turn is still being confirmed.');
  this.voted.set(key,entry.id);
  if(options.persist&&!options.persist(this.tip,[...this.voted])){if(!previous)this.voted.delete(key);throw Error('This device could not save its vote.');}
  return device.sign('vote',{candidate:entry.id,base:this.tip,room:this.room});
 }
 async apply(bundle){
  const {p,next,id}=await this.proposal(bundle?.proposal);
  if(!Array.isArray(bundle.votes)||bundle.votes.length>this.state.seats.length)throw Error('Invalid vote list.');
  const agree=new Set();
  for(const vote of bundle.votes){
   const v=await verify(vote);
   if(v.type!=='vote'||(this.room&&v.room!==this.room)||v.base!==this.tip||v.candidate!==id||!seat(this.state,v.from))throw Error('Invalid acknowledgement.');
   agree.add(v.from);
  }
  if(agree.size<majority(this.state))throw Error('Waiting for enough players to confirm.');
  this.state=next;this.tip=id;this.list.push(bundle);this.voted.clear();
  return {p,next,id};
 }
}
return {fmt,wide,tokenFor,lobbyMode,apaAvailable:!!Apa,validMode,validCapacity,maxMatchSeats,cleanName,random,hash,identity,verify,makeInvite,validateInvite,names,encrypt,decrypt,inviteURL,inviteLink,
 readInvite,uiText,relayTag,nearbyRelay,validRelay,validAim,validStroke,validTable,initial,reduce,Journal,majority,seat,seats,frameLimit,retain,store,load};
});
