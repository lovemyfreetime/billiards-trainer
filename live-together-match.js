(function(root){'use strict';
const C=root.BilliardsTogether,N=root.BilliardsTogetherNetwork;
const K='billiardsTogetherState-v2',PENDING='billiardsTogetherInvite-v2';
const recent=()=>C.load('localStorage',K),stage=token=>C.fmt(token)&&C.store('sessionStorage',PENDING,token),
 take=()=>{const t=C.load('sessionStorage',PENDING);try{sessionStorage.removeItem(PENDING);}catch{}return C.fmt(t)?t:null;};
const tnow=()=>Date.now(),wait=ms=>new Promise(ok=>setTimeout(ok,ms));
async function match(args={}){
 const device=await C.identity(),starting=!!args.host;
 const made=starting?await C.makeInvite(args.mode,args.name,args.capacity,!!args.snapshotFromSave,null,!!args.nearby,args.lobby,args.league):null;
 const token=made?.token||args.token,local=recent(),restore=local?.token===token?local:null;
 const nearby=!!(args.nearby||restore?.nearby),publicRoom=!!(args.publicRoom||args.lobby||restore?.publicRoom);
 let net,media,manifest=made?.manifest||restore?.manifest,meta=null,genesis=restore?.genesis,journal=null;
 let accepted=starting||!!restore?.accepted,hydrating=!!restore?.genesis,closed=false,timer,lastAsk=0,lastTip=0,lastElection=0,wantName=C.cleanName(args.guest||restore?.name,'Guest'),
  pending=null,shot=null,preparing=false,asking=null,queue=Promise.resolve(),closing=false,dispatchingHandoff=false,networkState={peers:[]},noticedLeader=false,away=null,lastChatSent=0;
 const chatKey='cue-play-chat:'+token,storedChat=C.load('localStorage',chatKey);
 const chats=new Map((storedChat?.at>tnow()-C.retain&&Array.isArray(storedChat.lines)?storedChat.lines:[]).slice(-80).filter(x=>C.fmt(x?.id)).map(x=>[x.id,x])),chatRates=new Map();
 const entrants=new Map(),missing=new Map(),buffered=new Map(),gameKeys=new Map(),lessonKeys=new Map();
 let gamePair,gamePublic,lastRepair=0,missingSince=null,lastHardRepair=0;
 let aimInFlight=false,lastAimSent=0,aimSample=0,receivedAim,outgoingAim,lastAimKey='',lastAimDelivered=0;
 const set=(fn)=>{queue=queue.catch(()=>{}).then(()=>{if(!closed)return fn();});return queue;};
 const active=()=>journal?.state;
 const mine=()=>!!(active()&&C.seat(active(),device.id));
 const leader=()=>active()?.leader===device.id;
 const live=()=>new Set([device.id,...net.live()]);
 const quorum=()=>{const s=active(),peers=live();return !!s&&C.seats(s).filter(id=>peers.has(id)).length>=C.majority(s);};
 const leagueReady=()=>mine()&&active().apa&&active().phase==='playing'&&live().has(active().leader)&&quorum()&&!shot&&!pending&&!closing;
 const can=()=>mine()&&leader()&&quorum()&&!closing&&!pending&&active().phase!=='ended';
 const tell=(text)=>args.status?.(text);
 function report(){
  const peers=live();
  const data={state:active(),meta,id:device.id,mine:mine(),canEdit:canEdit(),canLeague:!!leagueReady(),leader:leader(),can:can(),quorum:quorum(),
   peerCount:active()?.seats.filter(s=>peers.has(s.id)).length||0,onlineSeats:[...peers],shot,network:networkState,room:token,accepted,
   hostOnline:!!active()&&peers.has(active().leader),chat:[...chats.values()]};
  media?.update(data);args.change?.(data);
 }
 function table(s,options){args.table?.(s.snapshot,{...options,preserveSettledBalls:!!s.apa});}
 function store(){
  // Only the accepted seat is kept. A link viewed but not accepted is not
  // mistaken for a saved game or sent a reservation automatically.
  if(hydrating||!accepted||!manifest)return;
  const result=C.store('localStorage',K,{token,nearby,publicRoom,manifest,genesis,list:journal?.list||[],accepted,name:wantName,at:tnow(),confirmed:journal?{snapshot:active().snapshot,score:active().score,stats:active().stats,seats:active().seats,phase:active().phase}:null});
  if(!result)tell('This device could not save the match. Keep this tab open.');
 }
 async function takeManifest(packet){
  const x=await C.validateInvite(token,packet);
  if(args.expectedHost&&x.from!==args.expectedHost||x.reserved&&x.from!==device.id&&x.reserved!==device.id)throw Error('This match is reserved for another player.');
  if(args.league&&(x.league?.game!==args.league.game||x.league?.levels?.join()!==args.league.levels.join()))throw Error('The APA format or skill levels changed.');
  if(!!x.nearby!==nearby)throw Error('Open the original invitation to use its connection type.');
  if(x.mode==='play'){args.play?.(x);return;}
  if(meta&&meta.from!==x.from)throw Error('This invitation changed.');
  meta=x;manifest=packet;if(args.autoJoin&&!accepted){accepted=true;store();}args.preview?.(x);report();
 }
 async function takeGenesis(packet){
  if(journal||!accepted||!meta)return;
  const x=await C.verify(packet);
  if(x.type!=='genesis'||x.room!==net.room||x.from!==meta.from||!C.validTable(x.snapshot))return;
  genesis=packet;journal=new C.Journal(C.initial(meta,x.snapshot,Array.isArray(x.score)?x.score:[],x.carry),await C.hash(packet.m),net.room);
  if(!hydrating){store();table(journal.state,{restore:true});report();}
 }
 function send(type,data,mode={}){return net.send(type,data,mode).catch(()=>{});}
 function ask(force=false){
  if(asking||(!force&&tnow()-lastAsk<1800))return;
  lastAsk=tnow();
  asking=(!accepted||!meta?send('peek',{}, {cloud:true,both:true}):send('seek',{name:wantName,tip:journal?.tip||null,seq:active()?.seq??-1,turnRules:1,groupVersion:1,roomUx:1,...(C.apaAvailable?{leagueV:1}:{})},{both:true})).finally(()=>{asking=null;});
 }
 async function sync(to,tip,seq=-1){
  if(!mine()||!C.seat(active(),to))return;
  const timeline=journal.list,head=active().seq;
  if(tip===journal.tip||!Number.isSafeInteger(seq)||seq<-1||seq>=head)return;
  const sig=seq+':'+tip+':'+head;
  if(missing.get(to)===sig)return;
  missing.set(to,sig);
  setTimeout(()=>{if(missing.get(to)===sig)missing.delete(to);},2300);
  let i=0;
  if(tip&&seq>=0&&seq<=timeline.length){
   if(seq>0&&tip===await C.hash(timeline[seq-1].proposal.m))i=seq;
   else if(seq===0&&tip===await C.hash(genesis.m))i=0;
   else await send('catchup',{to,manifest,genesis},{to,both:true});
  }else await send('catchup',{to,manifest,genesis},{to,both:true});
  // A long-running game is sent in batches on request, not persisted in a
  // provider record or silently pushed to everyone on each reconnect.
  const end=Math.min(i+36,timeline.length);
  for(;i<end&&!closed;i++)await send('commit',{to,bundle:timeline[i]},{to,both:true});
 }
 function repair(manual=false){
  const s=active(),now=tnow();
  if(closed||s?.phase==='ended'||now-lastRepair<(manual?1000:4800))return;
  lastRepair=now;
  const othersPresent=s&&net.live().some(id=>C.seat(s,id));
  const renew=manual||!othersPresent&&missingSince!==null&&now-missingSince>15000&&now-lastHardRepair>24000;
  if(renew)lastHardRepair=now;
  net.reconnect(renew);ask(true);
  if(mine())send('tip',{tip:journal.tip,seq:s.seq},{both:true});
 }
 async function applied(bundle,{sendingEnd=false}={}){
  if(!journal)return;
  const raw=JSON.parse(bundle.proposal.m);
  if(raw.room!==net.room||raw.type!=='propose')return;
  if(raw.base!==journal.tip){
   if(buffered.size<120)buffered.set(raw.base,bundle);
   return;
  }
  const old=active(),had=mine(),{p,next}=await journal.apply(bundle);
  if(pending&&pending.entry.p.base===p.base)pending=null;
  if(next.leader!==old.leader||next.phase==='ended'||['shot','trainer-shot'].includes(p.op.type))shot=null;
  if(next.scene?.key!==old.scene?.key)gameKeys.clear();
  store();
  if(next.snapshot!==old.snapshot)table(next,{shot:p.op.shot,restore:!had});
  if(!had&&mine())args.joined?.(next);
  if(next.leader!==old.leader)tell(next.leader===device.id?'You’re hosting now.':'The session is continuing.');
  report();
  if(next.phase==='ended'&&!sendingEnd)args.ended?.(next);
  if(leader()&&p.op.type==='admit'){
   missing.delete(p.op.id);void sync(p.op.id,null,-1);
  }
  if(buffered.has(journal.tip)){const next=buffered.get(journal.tip);buffered.delete(journal.tip);await applied(next);}
 }
 async function vote(entry){
  if(!mine())return null;
  const p=entry.p,s=active(),peers=live();
  if(p.op.type==='elect'&&(peers.has(s.leader)||p.from!==eligibleSuccessor()))return null;
  if(p.op.type==='skip-unavailable'&&peers.has(p.op.player))return null;
  if(p.op.type==='shot'||p.op.type==='trainer-shot'){
   // A voter that witnessed the shot may check its ID; other seats can have
   // missed the preview but still verify turn, signed proposal and final state.
   if(shot&&shot.id!==p.op.shot&&shot.at>tnow()-45000)return null;
  }
  try{return await journal.vote(device,entry,{persist:(base,votes)=>C.store('localStorage','bpt-vote-'+token,{base,votes})});}catch{return null;}
 }
 async function processVote(v,packet){
  const x=pending;if(!x||v.candidate!==x.entry.id||v.base!==journal.tip||!C.seat(active(),v.from))return;
  x.votes.set(v.from,packet);
  if(x.votes.size<C.majority(active()))return;
  const bundle={proposal:x.entry.packet,votes:[...x.votes.values()]};
  pending=null;
  dispatchingHandoff=x.entry.p.op.type==='handoff';
  const ending=x.entry.p.op.type==='end';
  try{
   await applied(bundle,{sendingEnd:ending});
   await send('commit',{bundle},{both:ending||!!x.entry.p.op.to});
  }finally{
   dispatchingHandoff=false;if(ending&&active()?.phase==='ended')args.ended?.(active());
  }
  await admissions();
 }
 async function propose(op,author=null,election=false){
  if(!journal||pending||(!election&&!can())||(election&&!quorum()))return false;
  const entry=await journal.proposal(await device.sign('propose',{room:net.room,base:journal.tip,term:active().term,op,...(author?{author}:{})}));
  const own=await vote(entry);if(!own)return false;
  pending={entry,votes:new Map(),at:tnow()};
  await send('proposal',{packet:entry.packet},{both:election||op.type==='handoff'});
  await processVote(await C.verify(own),own);report();return true;
 }
 async function admissions(){
  if(!can()||shot||!(active().phase==='waiting'||active().mode==='match'&&active().turnRules===1&&active().phase==='playing'))return;
  const s=active(),ready=s.mode==='lesson'?s.seats.length===s.capacity:s.roomUx===1&&s.seats.length>=2;
  if(s.phase==='waiting'&&ready&&s.seats.every(x=>live().has(x.id))){await propose({type:'start',snapshot:s.snapshot});return;}
  for(const [id,name] of entrants){
   if(C.seat(active(),id)){entrants.delete(id);continue;}
   if(active().seats.length>=active().capacity){entrants.delete(id);await send('denied',{to:id},{to:id});continue;}
   await propose({type:'admit',id,name});return;
  }
 }
 function eligibleSuccessor(){const s=active(),peers=live();return s?.seats.find(x=>x.id!==s.leader&&peers.has(x.id))?.id;}
 const removedFrom=m=>Array.isArray(m.removed)?m.removed.filter(x=>Number.isSafeInteger(x)&&x>=0).slice(0,32):[];
 async function remoteShot(m,packet){
  const s=active();
  if(!mine()||!s||s.phase!=='playing'||m.from!==s.turn||m.base!==journal.tip||!C.fmt(m.shot))return;
  if(m.type==='shot-start'){
   if(shot||!C.validStroke(m.stroke)||(s.roomUx===1&&!C.validTable(m.before)))return;
   shot={id:m.shot,player:m.from,base:m.base,at:tnow()};
   args.animate?.(m.stroke,{id:m.shot,before:m.before});report();return;
  }
  if(!leader()||!can()||!C.validTable(m.snapshot))return;
  if(shot&&shot.id!==m.shot)return;
  const ruled=s.mode==='match'&&s.turnRules===1;
  await propose({type:ruled?'trainer-shot':'shot',player:m.from,shot:m.shot,snapshot:m.snapshot,removed:removedFrom(m),...(ruled?{report:m.report}:{}),...(s.roomUx===1?{before:m.before}:{})},packet);
 }
 function gameSession(id){
  const s=active();
  return s?.scene?.kind==='play'&&s.phase==='playing'&&mine()&&C.seat(s,id)&&id!==device.id&&(leader()||id===s.leader)?s.scene.key:null;
 }
 function lessonSession(id){
  const s=active();
  return s?.mode==='lesson'&&s.phase==='playing'&&mine()&&s.seats.length===2&&id!==device.id&&C.seat(s,id)?token:null;
 }
 async function gameIdentity(){
  gamePair ||= root.crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveKey']);
  const keys=await gamePair;
  gamePublic ||= root.crypto.subtle.exportKey('jwk',keys.publicKey).then(({x,y})=>({x,y}));
  return {keys,pub:await gamePublic};
 }
 async function privateHello(id,lesson=false){
  const scene=(lesson?lessonSession:gameSession)(id);if(!scene)return;
  const {pub}=await gameIdentity();
  await send(lesson?'lesson-key':'game-key',{to:id,scene,pub},{to:id,both:true});
 }
 function privateAAD(id,scene,lesson=false){return net.room+(lesson?':lesson:':':game:')+scene+':'+[device.id,id].sort().join(':');}
 async function privateMessage(m,lesson=false){
  const scene=(lesson?lessonSession:gameSession)(m.from),keysByPeer=lesson?lessonKeys:gameKeys;
  if(!scene||m.scene!==scene||m.to!==device.id)return;
  if(m.type===(lesson?'lesson-key':'game-key')){
   const {x,y}=m.pub||{};if(!C.wide(x)||!C.wide(y))return;
   const tag=x+y;
   if(keysByPeer.get(m.from)?.tag===tag)return;
   const {keys}=await gameIdentity(),pub=await root.crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x,y},{name:'ECDH',namedCurve:'P-256'},false,[]);
   const key=await root.crypto.subtle.deriveKey({name:'ECDH',public:pub},keys.privateKey,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
   keysByPeer.set(m.from,{key,tag});
   await privateHello(m.from,lesson);if(!lesson)args.gameReady?.(m.from);
  }
  if(m.type===(lesson?'lesson-data':'game-data')){
   const peer=keysByPeer.get(m.from);if(!peer)return;
   const data=await C.decrypt(peer.key,m.wire,privateAAD(m.from,scene,lesson));
   if(lesson)args.lessonMessage?.(C.seat(active(),m.from),data);
   else args.gameMessage?.(m.from,data);
  }
 }
 async function message(m,packet,source){
  if(m.type==='peek'&&meta&&mine()){await send('intro',{to:m.from,manifest},{to:m.from,both:true});return;}
  if(m.type==='intro'&&!meta){await takeManifest(m.manifest);if(accepted)ask(true);return;}
  if(m.type==='seek'&&mine()){
   // A reconnect beacon can make the coordinator appear online before
   // it has caught up. Any seated peer can replay already signed commits.
   if(C.seat(active(),m.from)){void sync(m.from,m.tip,m.seq);return;}
   if(active().reserved&&active().reserved!==m.from)return;
   if(leader()&&(active().apa&&m.leagueV!==1||active().roomUx===1&&m.roomUx!==1||active().turnRules===1&&m.turnRules!==1||active().scene&&m.groupVersion!==1)){void send('denied',{to:m.from,update:true},{to:m.from});return;}
   if(leader()&&(active().phase==='waiting'||active().mode==='match'&&active().turnRules===1&&active().phase==='playing')){entrants.set(m.from,cleanGuest(m.name));await admissions();}
   else if(leader())send('denied',{to:m.from},{to:m.from});
   return;
  }
  if(m.type==='denied'&&accepted&&!mine()&&m.from===meta?.from){tell(m.update?'Update Billiards Trainer and reopen this invite.':'No seat is available. Ask the host for a new invite.');return;}
  if(m.type==='catchup'&&accepted){
   if(!meta)await takeManifest(m.manifest);
   await takeGenesis(m.genesis);
   if(journal&&buffered.has(journal.tip)){const x=buffered.get(journal.tip);buffered.delete(journal.tip);await applied(x);}
   return;
  }
  if(m.type==='commit'&&accepted){
   if(!journal){
    if(buffered.size<120&&m.bundle?.proposal?.m)buffered.set(JSON.parse(m.bundle.proposal.m).base,m.bundle);
    return;
   }
   await applied(m.bundle);return;
  }
  if(!mine())return;
  if(m.type==='trainer-chat'&&active().roomUx===1&&active().phase!=='ended'){
   receiveChat(m);
   return;
  }
  if(m.type==='game-key'||m.type==='game-data'){await privateMessage(m);return;}
  if(m.type==='lesson-key'||m.type==='lesson-data'){await privateMessage(m,true);return;}
  if(m.type==='cue-media'){
   const s=active();
  if(m.to===device.id&&s.phase!=='ended'&&C.seat(s,m.from))void media?.receive(m.from,m.media,nearby?'nearby':source).catch(()=>{});
   return;
  }
  if(m.type==='host-request'&&leader()&&m.base===journal.tip&&can()&&!shot){
   const s=active(),op=m.op;
   if(op?.type==='pass'&&s.mode==='match'&&s.turn===m.from&&op.player===m.from||
      op?.type==='control'&&s.mode==='lesson'&&s.chair===m.from&&op.chair===m.from||
      op?.type==='layout'&&s.mode==='lesson'&&s.roomUx!==1&&s.turn===m.from&&op.player===m.from||
      ['refresh','history'].includes(op?.type)&&s.roomUx===1&&s.turn===m.from&&op.player===m.from||
      s.apa&&typeof op?.type==='string'&&op.type.startsWith('apa-')&&C.seat(s,m.from)&&op.player===m.from)await propose(op,packet);
   return;
  }
  if(m.type==='tip'&&C.seat(active(),m.from)&&m.tip!==journal.tip&&m.seq>active().seq){ask();return;}
  if(m.type==='proposal'){
   const entry=await journal.proposal(m.packet);
   if(entry.p.from!==m.from)return;
   if(['shot','trainer-shot'].includes(entry.p.op.type)&&entry.p.op.player!==entry.p.from){
    const a=await C.verify(entry.p.author);
    if(a.room!==net.room||a.type!=='shot-result'||a.base!==journal.tip||a.from!==entry.p.op.player||a.shot!==entry.p.op.shot||JSON.stringify(a.snapshot)!==JSON.stringify(entry.p.op.snapshot))return;
    if(entry.p.op.type==='trainer-shot'&&(JSON.stringify(a.report)!==JSON.stringify(entry.p.op.report)||JSON.stringify(removedFrom(a))!==JSON.stringify(entry.p.op.removed)))return;
   }
   if(['shot','trainer-shot'].includes(entry.p.op.type)&&entry.p.op.player!==entry.p.from&&active().roomUx===1){
    const a=await C.verify(entry.p.author);
    if(JSON.stringify(a.before)!==JSON.stringify(entry.p.op.before))return;
   }
   if(['pass','control','layout','refresh','history'].includes(entry.p.op.type)||entry.p.op.type.startsWith('apa-')){
    const op=entry.p.op,s=active(),owner=op.type.startsWith('apa-')?op.player:op.type==='control'?s.chair:s.turn;
    if(owner!==entry.p.from){
     const proof=await C.verify(entry.p.author);
     if(proof.room!==net.room||proof.type!=='host-request'||proof.from!==owner||proof.base!==journal.tip||JSON.stringify(proof.op)!==JSON.stringify(op))return;
    }
   }
   const v=await vote(entry);if(v)await send('ack',{to:m.from,vote:v},{to:m.from,both:entry.p.op.type==='elect'||entry.p.op.type==='handoff'});
   return;
  }
  if(m.type==='ack'){const v=await C.verify(m.vote);if(v.from===m.from&&v.room===net.room)await processVote(v,m.vote);return;}
  if(m.type==='shot-start'||m.type==='shot-result')await remoteShot(m,packet);
  if(m.type==='aim'||m.type==='beacon'&&m.aim){
   const s=active();
   const aim=m.type==='beacon'?m.aim:m;
   if(s.phase!=='playing'||s.scene?.kind==='play'||!leagueCanShoot(s.apa)||aim.base!==journal.tip||m.from!==s.turn||shot||pending||!C.validAim(aim.stroke))return;
   const sample=Number.isSafeInteger(aim.sample)&&aim.sample>0?aim.sample:0,old=receivedAim;
   if(old?.base===aim.base&&(old.instance===m.instance&&old.sample&&sample?sample<=old.sample:m.at<=old.at))return;
   receivedAim={base:aim.base,instance:m.instance,sample,at:m.at};
   args.aim?.(aim.stroke,{seq:s.seq,player:m.from});
  }
 }
 function receiveChat(m){
  const seat=C.seat(active(),m.from),body=typeof m.text==='string'?m.text.trim():'';
  if(!seat||!C.fmt(m.id)||chats.has(m.id)||!body||body.length>300)return false;
  const now=tnow();
  if(now-(chatRates.get(m.from)||0)<450)return false;
  chatRates.set(m.from,now);
  chats.set(m.id,{id:m.id,name:seat.name,text:body,yours:m.from===device.id});
  if(chats.size>80)chats.delete(chats.keys().next().value);
  C.store('localStorage',chatKey,{at:now,lines:[...chats.values()]});
  report();return true;
 }
 function cleanGuest(name){return typeof name==='string'&&name!=='Guest'&&name!=='Player'?C.cleanName(name):'Player '+(active().seats.length+1);}
 const currentAim=()=>outgoingAim&&outgoingAim.base===journal?.tip&&canShoot()?outgoingAim:null;
 const restoringHost=!!restore?.manifest&&await C.validateInvite(token,restore.manifest).then(x=>x.from===device.id,()=>false);
 net=await N.open(token,{error:tell,status(s){networkState=s;report();},peer(id){
  report();if(!mine())ask();else if(C.seat(active(),id)){send('tip',{to:id,tip:journal.tip,seq:active().seq},{to:id,both:true});ask();}
 },
  ready(){ask(true);if(mine())void send('tip',{tip:journal.tip,seq:active().seq},{both:true});},message:(m,p,source)=>set(()=>message(m,p,source)),
  hasAim:()=>!!currentAim(),aimBeacon(){const aim=currentAim();return aim?{base:aim.base,stroke:aim.stroke,sample:++aimSample}:null;}
 },{host:starting||restoringHost,nearby,publicRoom,direct:()=>!!meta&&meta.capacity<=4});
 if(root.BilliardsCueMedia?.supported())media=root.BilliardsCueMedia.create({token,id:device.id,async send(to,data,{redundant=false,matchMedia=false,relayOnly=false}={}){
  if(closed||!mine()||!C.seat(active(),to)||to===device.id||active().phase==='ended')return false;
  try{await net.send('cue-media',{to,media:data},{to,cloud:!matchMedia||redundant,cloudOnly:relayOnly,both:redundant&&!matchMedia});return true;}catch{return false;}
 }});
 if(manifest)await takeManifest(manifest);
 if(starting){
  genesis=await device.sign('genesis',{room:net.room,snapshot:args.snapshot,score:args.score||[],carry:args.carry||[]});
  await takeGenesis(genesis);store();
 }else if(genesis){
  await takeGenesis(genesis);
  for(const item of restore.list||[]){try{await journal.apply(item);}catch{break;}}
  const voted=C.load('localStorage','bpt-vote-'+token);if(voted?.base===journal?.tip&&Array.isArray(voted.votes))journal.voted=new Map(voted.votes);
  hydrating=false;store();
  // A verified saved match may rejoin just as its current host disconnects.
  // Treat the checkpoint as prior knowledge of that host; a new handoff still
  // needs live quorum and the next signed commit from the remaining seats.
  if(active()?.phase==='playing'&&mine())noticedLeader=true;
  if(active()&&mine()){table(active(),{restore:true});args.joined?.(active());report();}
 }
 net.start();
 timer=setInterval(()=>set(async()=>{
  if(!mine()){ask();return;}
  if(active().phase==='ended')return;
  const peers=live(),s=active(),missingPeer=s.seats.some(p=>!peers.has(p.id));
  if(missingPeer){missingSince??=tnow();repair();}else missingSince=null;
  if(pending&&tnow()-pending.at>2400){
   pending.at=tnow();await send('proposal',{packet:pending.entry.packet},{both:pending.entry.p.op.type==='elect'||pending.entry.p.op.type==='handoff'});
  }
  if(tnow()-lastTip>5000){lastTip=tnow();send('tip',{tip:journal.tip,seq:active().seq});}
  const isAlive=peers.has(s.leader);
  if(isAlive)noticedLeader=true;
  if(s.scene?.kind!=='play'&&!isAlive&&noticedLeader&&!leader()&&!pending&&!shot&&quorum()&&eligibleSuccessor()===device.id&&tnow()-lastElection>4000){
   lastElection=tnow();await propose({type:'elect',to:device.id},null,true);
  }
  if(shot&&tnow()-shot.at>55000){shot=null;table(active(),{restore:true});tell('The shot wasn’t confirmed. The last settled table is still saved.');report();}
  if(shot?.result&&shot.player===device.id&&tnow()-(shot.sent||0)>4500)await sendResult();
  if(leader()){
   await admissions();
   // Keep the disconnected seat reserved. A turn can advance only when the
   // same quorum that confirmed the table is still present.
   if(s.apa?.clock?.until<=tnow()&&!shot&&can())await propose({type:'apa-end-timeout',player:device.id});
   if(!s.apa&&s.mode==='match'&&s.scene?.kind!=='play'&&s.phase==='playing'&&!live().has(s.turn)){
    if(away?.id!==s.turn)away={id:s.turn,at:tnow()};
    const next=s.seats.slice(1).concat(s.seats[0]);
    const witness=next.find(x=>live().has(x.id));
    if(witness&&!shot&&can()&&tnow()-away.at>25000)await propose({type:'skip-unavailable',player:s.turn});
   }else away=null;
  }
 }).catch(()=>{}),1450);
 function control(op){return set(async()=>{
  const done=await propose(op);if(!done)tell('Waiting for the other players.');return done;
 });}
 function action(op){return leader()?control(op):send('host-request',{base:journal?.tip,op},{to:active()?.leader});}
 function leave(){
  return (async()=>{
   if(leader()&&quorum()){
    const next=eligibleSuccessor();
    if(next&&!shot){const ok=await control({type:'handoff',to:next});if(ok){
     // Don't close the relay merely because this device applied the handoff.
     // The confirmed commit still has to reach the next host.
     closing=true;const deadline=tnow()+10500;
     while((leader()||dispatchingHandoff)&&tnow()<deadline)await wait(100);
    }}
   }
   api.close();
  })();
 }
 async function sendResult(){
  if(!shot?.result||shot.base!==journal?.tip||!quorum()||pending)return;
  shot.sent=tnow();
  if(leader())await remoteShot({type:'shot-result',from:device.id,...shot.result});
  else await send('shot-result',shot.result,{both:true});
 }
 const leagueCanShoot=a=>!a||(['break','play'].includes(a.stage)||a.stage==='lag'&&!!a.lagPlay)&&!a.clock&&!a.ruling;
 function canShoot(){return canEdit()&&leagueCanShoot(active()?.apa);}
 function canEdit(){
  const s=active();return !!s&&mine()&&s.phase==='playing'&&s.scene?.kind!=='play'&&s.turn===device.id&&live().has(s.leader)&&!shot&&!pending&&quorum();
 }
 const api={token,nearby,publicRoom,id:device.id,meta:()=>meta,state:active,mine,leader,quorum,control,leave,accepted:()=>accepted,
  go(kind,snapshot){if(shot||!active()?.scene)return Promise.resolve(false);return control({type:'scene',kind,key:C.random(),...(snapshot?{snapshot}:{})});},
  media,gameHello:id=>privateHello(id),
  async gameSend(to,data){
   const scene=gameSession(to),peer=gameKeys.get(to);if(!scene||!peer)return false;
   const wire=await C.encrypt(peer.key,data,privateAAD(to,scene));await send('game-data',{to,scene,wire},{to});return true;
  },
  async lessonSend(to,data){
   const scene=lessonSession(to);if(!scene||closed)return false;
   if(!lessonKeys.has(to)){
    await privateHello(to,true);
    const deadline=tnow()+5000;
    while(!closed&&lessonSession(to)&&!lessonKeys.has(to)&&tnow()<deadline)await wait(90);
   }
   const peer=lessonKeys.get(to);if(closed||lessonSession(to)!==scene||!peer)return false;
   try{
    const wire=await C.encrypt(peer.key,data,privateAAD(to,scene,true));
    await net.send('lesson-data',{to,scene,wire},{to,cloud:true});return true;
   }catch{return false;}
  },
  reconnect(){if(!closed&&active()?.phase!=='ended'){repair(true);void set(sendResult).catch(()=>{});}},
  resync(){
   const s=active();if(closed||s?.phase==='ended')return;
   if(s?.snapshot&&mine()&&!shot)table(s,{restore:true});
   api.reconnect();
  },
  canEdit,apa(type,data={}){return leagueReady()&&action({...data,type:'apa-'+type,player:device.id});},
  refresh(snapshot){return canEdit()&&active().roomUx===1&&C.validTable(snapshot)?action({type:'refresh',player:device.id,snapshot}):false;},
  history(direction){return canEdit()&&active().roomUx===1&&['undo','redo'].includes(direction)&&active()[direction]?.length?action({type:'history',player:device.id,direction}):false;},
  async chat(text){
   if(!mine()||active().phase==='ended'||active().roomUx!==1||typeof text!=='string'||tnow()-lastChatSent<550||!quorum())return false;
   const id=C.random();text=text.trim().slice(0,300);if(!text)return false;
   lastChatSent=tnow();
   try{await net.send('trainer-chat',{id,text},{both:true});}catch{return false;}
   return receiveChat({id,text,from:device.id});
  },
  lessonControl(turn,snapshot){return action({type:'control',chair:device.id,turn,snapshot});},
  lessonLayout(snapshot){return action({type:'layout',player:device.id,snapshot});},
  pass(){return action({type:'pass',player:device.id});},
  accept(name){accepted=true;wantName=C.cleanName(name,'Guest');store();ask(true);report();},
  shotStart(stroke,before){
   return set(async()=>{
    const s=active();
    if(!canShoot()||!C.validStroke(stroke)||(s.roomUx===1&&!C.validTable(before)))return;
    shot={id:C.random(),player:device.id,base:journal.tip,at:tnow(),before:s.roomUx===1?before:undefined};
    await send('shot-start',{base:journal.tip,shot:shot.id,stroke,before:shot.before});report();
   });
  },
  shotEnd(snapshot,removed,report){
   return set(async()=>{
    if(!mine()||shot?.player!==device.id||shot.base!==journal.tip||!C.validTable(snapshot))return;
    shot.result={base:journal.tip,shot:shot.id,snapshot,removed:removedFrom({removed}),report,before:shot.before};
    await sendResult();
   });
  },
  aim(stroke){
   if(closed||!canShoot()||!C.validAim(stroke))return false;
   const peers=active().seats.filter(seat=>seat.id!==device.id),now=tnow();
   if(!peers.length)return false;
   const base=journal.tip,key=JSON.stringify([base,stroke]);
   outgoingAim={base,stroke};
   const direct=peers.every(seat=>networkState.direct?.includes(seat.id));
   const interval=direct?45:networkState.primary?130:420;
   if(aimInFlight||now-lastAimSent<interval||key===lastAimKey&&now-lastAimDelivered<2400)return false;
   lastAimSent=now;aimInFlight=true;
   // Aim samples are replaceable, unlike the signed shot and table commits.
   // A slow relay copy must not hold up a working direct path.
   return net.send('aim',{base,sample:++aimSample,stroke},{directOnly:direct}).then(()=>{
    lastAimKey=key;lastAimDelivered=tnow();return true;
   },()=>false).finally(()=>{aimInFlight=false;});
  },
  canShoot,
  close(){closed=true;clearInterval(timer);media?.close();net.close();}
 };
 // New rooms start once the required signed seats are connected.
 ask();report();return api;
}
root.BilliardsTogetherMatch={open:match,recent,stage,take};
})(globalThis);
