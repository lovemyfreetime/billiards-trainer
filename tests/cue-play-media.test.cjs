const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const code=fs.readFileSync(path.join(__dirname,'../cue-play-media.js'),'utf8');
const settle=()=>new Promise(resolve=>setImmediate(resolve));

function endpoint(id,{waitForIce=false,holdRemote=false,trainer=false}={}){
 const buttons=[],sent=[],peers=[],nodes=[],timers=new Map();
 let seq=0,clock=0,now=100000,tick;
 function node(tag,text=''){
  const handlers=new Map(),n={tag,textContent:text,children:[],classList:{add(){},contains:name=>trainer&&name==='trainer-workspace',toggle(){}},
   dataset:{},setAttribute(){},toggleAttribute(){},addEventListener(type,fn){handlers.set(type,fn);},emit(type){handlers.get(type)?.();},
   append(...items){for(const item of items){item.parentNode=this;this.children.push(item);}},
   remove(){},close(){this.open=false;this.emit('close');},paused:true,played:0,readyState:0,videoWidth:0,
   play(){this.paused=false;this.played++;return Promise.resolve();}};
  nodes.push(n);return n;
 }
 const stage=node('main');
 class RTC{
  constructor(){this.iceGatheringState=waitForIce?'gathering':'complete';this.signalingState='stable';this.connectionState='new';this.transceivers=[];this.added=[];peers.push(this);}
  addEventListener(){}
  removeEventListener(){}
  addTransceiver(kind){this.transceivers.push({receiver:{track:{kind}},sender:{track:null,async replaceTrack(track){this.track=track;}}});}
  getTransceivers(){return this.transceivers;}
  async createOffer(){return {type:'offer',sdp:'v=0\r\n'};}
  async createAnswer(){return {type:'answer',sdp:'v=0\r\n'};}
  async setLocalDescription(desc){this.localDescription=desc;this.signalingState=desc.type==='offer'?'have-local-offer':'stable';}
  async setRemoteDescription(desc){
   if(holdRemote)await new Promise(resolve=>{this.finishRemote=resolve;});
   this.remoteDescription=desc;
   if(desc.type==='offer'){this.addTransceiver('audio');this.addTransceiver('video');this.signalingState='have-remote-offer';}
   else this.signalingState='stable';
  }
  async addIceCandidate(ice){assert.ok(this.remoteDescription,'must set SDP before adding ICE');this.added.push(ice);}
  close(){this.connectionState='closed';}
 }
 const root={
  BilliardsTogether:{random:()=>id+'-id-'+ ++seq,fmt:v=>typeof v==='string'&&/^[\w-]+$/.test(v),load:()=>null},
  BilliardsLiveUI:{node,button(text,click){const button=node('button',text);buttons.push({button,click});return button;},
   panel(){const d=node('dialog');return {d,body:node('div'),open(){d.open=true;}};}},
  document:{body:node('body'),querySelector:()=>null, getElementById:id=>trainer&&id==='stageWrap'?stage:null},
  navigator:{mediaDevices:{getUserMedia(){}}},
  RTCPeerConnection:RTC,MediaStream:class {
   constructor(tracks){this.tracks=tracks;}
   getVideoTracks(){return this.tracks.filter(t=>t.kind==='video');}
  },Date:{now:()=>now},
  setTimeout(fn,delay){const key=++clock;timers.set(key,{fn,delay});return key;},
  clearTimeout:key=>timers.delete(key),setInterval(fn){tick=fn;return 1;},clearInterval(){tick=null;}
 };
 vm.runInNewContext(code,root);
 const media=root.BilliardsCueMedia.create({token:'room',id,send(to,frame){sent.push({to,frame});return Promise.resolve(true);}});
 media.update({mine:true,state:{phase:'playing',scene:{kind:'trainer',key:'open'},seats:[{id:'a',name:'First'},{id:'b',name:'Second'}]}});
 media.open(undefined,{trainerSidebar:trainer});
 buttons.find(x=>x.button.textContent==='Join call').click();
 const call=sent.find(x=>x.frame.kind==='state').frame.call;
 return {media,peers,sent,nodes,call,advance(ms){now+=ms;tick?.();},
  runTimeouts(delay){for(const [key,t] of [...timers])if(t.delay===delay){timers.delete(key);t.fn();}}};
}
const addr=(n)=>({candidate:`candidate:${n} 1 udp 2122260223 192.0.2.${n} 41000 typ host`,sdpMid:'0',sdpMLineIndex:0,usernameFragment:'ufrag'});
const join=(media,peer,call)=>media.receive(peer,{kind:'state',call,joined:true});

test('sends an ICE address discovered after Cue Play has sent its initial SDP',async()=>{
 const a=endpoint('a',{waitForIce:true});
 try{
  await join(a.media,'b','b-call');
  await settle();
  assert.equal(a.peers.length,1);
  assert.equal(a.sent.filter(x=>x.frame.kind==='offer').length,0);
  a.runTimeouts(3400);
  await settle();
  const offer=a.sent.find(x=>x.frame.kind==='offer');
  assert.ok(offer,'sent initial SDP before the late ICE address');
  assert.ok(!offer.frame.desc.sdp.includes('a=candidate'));
  const ice=addr(1);
  a.peers[0].onicecandidate?.({candidate:{toJSON:()=>ice}});
  await settle();
  const signal=a.sent.find(x=>x.frame.kind==='ice');
  assert.ok(signal,'the other player must receive the late address');
  assert.equal(signal.to,'b');
  assert.equal(signal.frame.call,a.call);
  assert.equal(signal.frame.forCall,'b-call');
  assert.equal(signal.frame.link,offer.frame.link);
  assert.equal(signal.frame.ice.candidate,ice.candidate);
 }finally{a.media.close();}
});

test('queues ICE before an offer and while its SDP is pending, and rejects duplicate or stale call addresses',async()=>{
 const b=endpoint('b',{holdRemote:true});
 try{
  await join(b.media,'a','a-call');
  const frame={call:'a-call',forCall:b.call,link:'link-1'};
  const first=addr(1),second=addr(2);
  const send=(ice,scope=frame)=>b.media.receive('a',{...scope,kind:'ice',ice});
  await send(first);
  await send(first);
  await send(addr(3),{...frame,forCall:'earlier-call'});
  await send(addr(4),{...frame,link:'older-link'});
  assert.equal(b.peers.length,0,'early candidates do not start a connection by themselves');
  const answer=b.media.receive('a',{...frame,kind:'offer',desc:{type:'offer',sdp:'v=0\r\n'}});
  await settle();
  assert.equal(b.peers.length,1);
  const pc=b.peers[0];
  await send(second);
  assert.deepEqual(pc.added,[],'setRemoteDescription is still pending');
  pc.finishRemote();
  await answer;
  await send(second);
  assert.deepEqual(pc.added.map(i=>i.candidate),[first.candidate,second.candidate]);
  assert.ok(b.sent.some(x=>x.frame.kind==='answer'));
 }finally{b.media.close();}
});

test('starts a fresh media connection when repeated sends of the same offer go unanswered',async()=>{
 const a=endpoint('a');
 try{
  await join(a.media,'b','b-call');
  await settle();
  const first=a.sent.find(x=>x.frame.kind==='offer').frame.link;
  for(let i=0;i<3;i++){
   a.advance(4200);
   await settle();
   assert.equal(a.peers.length,1,'retry the SDP before rebuilding the connection');
  }
  a.advance(4200);
  await settle();
  assert.equal(a.peers[0].connectionState,'closed');
  assert.equal(a.peers.length,2);
  assert.notEqual(a.sent.filter(x=>x.frame.kind==='offer').at(-1).frame.link,first);
 }finally{a.media.close();}
});

test('either player can recover established media without leaving the call',async()=>{
 const a=endpoint('a'),b=endpoint('b');
 const change=(pc,value)=>{pc.connectionState=value;pc.onconnectionstatechange?.();};
 try{
  await join(a.media,'b',b.call);await join(b.media,'a',a.call);
  await settle();
  const first=a.sent.find(x=>x.frame.kind==='offer').frame;
  await b.media.receive('a',first);
  await a.media.receive('b',b.sent.find(x=>x.frame.kind==='answer').frame);
  change(a.peers[0],'connected');change(b.peers[0],'connected');
  change(b.peers[0],'disconnected');
  b.advance(2200);
  assert.ok(!b.sent.some(x=>x.frame.kind==='recover'),'give a brief dropout a chance to clear');
  b.advance(2200);
  const recovery=b.sent.find(x=>x.frame.kind==='recover').frame;
  assert.equal(recovery.link,first.link);
  await a.media.receive('b',recovery);
  await settle();
  assert.equal(a.peers[0].connectionState,'closed');
  const next=a.sent.filter(x=>x.frame.kind==='offer').at(-1).frame;
  assert.equal(next.call,first.call,'reuse the current call');
  assert.notEqual(next.link,first.link,'build a new media link');
  await a.media.receive('b',recovery);
  assert.equal(a.peers.length,2,'an old recovery request cannot interrupt its replacement');
  await b.media.receive('a',next);
  change(a.peers[1],'connected');
  change(a.peers[1],'disconnected');
  a.advance(4400);
  await settle();
  assert.equal(a.peers.length,3,'the offerer can recover without a request');
 }finally{a.media.close();b.media.close();}
});

test('plays a remote camera in the corner and retries paused audio as the mic turns back on',async()=>{
 const a=endpoint('a',{trainer:true});
 function track(kind){
  const events=new Map();
  return {kind,readyState:'live',muted:false,addEventListener(type,fn){events.set(type,fn);},emit(type){events.get(type)?.();}};
 }
 try{
  const state=(mic,camera)=>a.media.receive('b',{kind:'state',call:'b-call',joined:true,mic,camera});
  await state(false,true);
  await settle();
  const pc=a.peers[0],source=track('video'),mic=track('audio');
  pc.ontrack({track:source});
  pc.ontrack({track:mic});
  await settle();
  const audio=a.nodes.find(n=>n.tag==='audio'&&n.srcObject);
  assert.equal(audio.played,1,'play when the receiver gets an audio track');
  // A playback interruption can pause the sink without replacing the track.
  audio.paused=true;
  await state(true,true);
  assert.equal(audio.played,2,'retry playback on the remote microphone status');
  await settle();
  audio.paused=true;
  mic.emit('unmute');
  assert.equal(audio.played,3,'retry playback when packets resume');
  a.nodes.find(n=>n.tag==='dialog').close();
  const caption=a.nodes.find(n=>n.tag==='figcaption'),corner=caption.parentNode.children[0];
  assert.equal(corner.srcObject.getVideoTracks()[0],source,'the corner plays the peer track, not a local preview');
  assert.equal(corner.played,1,'start the corner video even without autoplay');
  assert.equal(caption.textContent,'Second · Waiting for video');
  corner.videoWidth=640;corner.readyState=2;corner.emit('loadeddata');
  assert.equal(caption.textContent,'Second');
  source.muted=true;source.emit('mute');
  assert.equal(corner.srcObject,null);
 }finally{a.media.close();}
});
