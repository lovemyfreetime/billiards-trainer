/* Optional calls for the current Cue Play seats. Only signaling uses the room relay. */
(function(root){'use strict';
const C=root.BilliardsTogether,U=root.BilliardsLiveUI;
const supported=()=>typeof root.RTCPeerConnection==='function'&&typeof root.MediaStream==='function';
const validDescription=d=>!!d&&['offer','answer'].includes(d.type)&&typeof d.sdp==='string'&&d.sdp.length>0&&d.sdp.length<=24000;
const maxIce=32;
function cleanIce(value){
 const {candidate,sdpMid,sdpMLineIndex,usernameFragment}=value||{};
 if(typeof candidate!=='string'||!candidate.startsWith('candidate:')||candidate.length>1800||
    (sdpMid!=null&&(typeof sdpMid!=='string'||sdpMid.length>100))||
    (sdpMLineIndex!=null&&(!Number.isSafeInteger(sdpMLineIndex)||sdpMLineIndex<0||sdpMLineIndex>32))||
    (sdpMid==null&&sdpMLineIndex==null)||
    (usernameFragment!=null&&(typeof usernameFragment!=='string'||usernameFragment.length>256)))return null;
 return {candidate,sdpMid:sdpMid??null,sdpMLineIndex:sdpMLineIndex??null,usernameFragment:usernameFragment??null};
}
const iceKey=c=>JSON.stringify([c.candidate,c.sdpMid,c.sdpMLineIndex,c.usernameFragment]);
const label=kind=>kind==='audio'?'Microphone':'Camera';
const audioStartFailures=['NotReadableError','AbortError','TrackStartError'];
const cornerIcons={audio:'<rect x="9" y="2.7" width="6" height="12" rx="3"/><path d="M5.5 11.6v.8a6.5 6.5 0 0 0 13 0v-.8M12 19v2.5m-3 0h6"/>',video:'<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 6-3v10l-6-3"/>'};
function captureError(kind,error){
 const name=label(kind),code=/^[A-Za-z]{1,40}Error$/.test(error?.name||'')?' ('+error.name+')':'';
 if(['NotAllowedError','PermissionDeniedError','SecurityError'].includes(error?.name))return name+' access is blocked. Check device-wide '+name.toLowerCase()+' access and the app or browser permission.'+code;
 if(['NotFoundError','DevicesNotFoundError'].includes(error?.name))return 'No '+name.toLowerCase()+' was found.'+code;
 if(audioStartFailures.includes(error?.name))return name+' could not start. Close other apps using it, then try again.'+code;
 return name+' did not start. Try again.'+code;
}
function create({token,id,send}){
 const tracks=new Map(),pending=new Map(),captureProblems=new Map(),remote=new Map(),links=new Map(),earlyIce=new Map();
 const startingPlayback=new WeakMap();
 const resumeKey='cue-play-media-resume:'+token,d=root.document;
 let view,scene='',call='',panel,tiles,controls,summary,captureStatus,timer,activating=false,handoff=false,closed=false;
 let localTile,localPreview,indicator,corner,sidebarOpen=false,cornerEnabled=false,notice='',lastState=0,noteHolds=0;
 const seats=()=>view?.mine&&view.state?.phase!=='ended'?(view.state?.seats||[]).filter(p=>p.id!==id):[];
 const seat=peer=>seats().find(p=>p.id===peer);
 const forget=()=>{try{root.sessionStorage.removeItem(resumeKey);}catch{}};
 const tx=(to,data)=>Promise.resolve(send(to,data)).catch(()=>false);
 const micOn=()=>{const track=tracks.get('audio');return track?.enabled===true&&track.readyState!=='ended'&&!track.muted;};
 function notify(value){notice=value;paint();}
 function announce(joined=!!call,stamp=call,to){
  lastState=Date.now();if(!stamp)return;
  for(const p of seats())if(!to||p.id===to)void tx(p.id,{kind:'state',call:stamp,joined,mic:joined&&micOn(),camera:joined&&tracks.has('video')});
 }
 function closeLink(peer){
  const p=links.get(peer);if(!p)return;
  links.delete(peer);p.pc.ontrack=p.pc.onconnectionstatechange=p.pc.onicecandidate=null;p.pc.close();
  p.video.srcObject=null;p.sound.srcObject=null;p.tile.remove();
 }
 function makeTile(name,local=false){
  const tile=U.node('div','','cue-media-tile'),video=U.node('video'),sound=U.node('audio'),caption=U.node('span',name);
  video.autoplay=true;video.playsInline=true;video.muted=true;sound.autoplay=true;sound.muted=local;
  video.hidden=true;sound.hidden=true;tile.append(video,sound,caption);
  return {tile,video,sound,caption};
 }
 function playFeed(element){
  const stream=element.srcObject;
  if(!stream||!element.paused||startingPlayback.get(element)===stream)return;
  startingPlayback.set(element,stream);
  const done=()=>{if(startingPlayback.get(element)===stream)startingPlayback.delete(element);};
  try{Promise.resolve(element.play()).then(done,done);}catch{done();}
 }
 function peersActive(){return [...links.values()].filter(x=>x.pc.connectionState==='connected').length;}
 function cameraPreview(){
  const track=tracks.get('video');
  if(!track||track.readyState==='ended'){localPreview=null;return null;}
  if(localPreview?.getVideoTracks()[0]!==track)localPreview=new root.MediaStream([track]);
  return localPreview;
 }
 function makeCorner(stage){
  const node=U.node('section','','cue-media-corner'),row=U.node('div','','cue-media-corner-actions');
  const frame=U.node('figure','','cue-media-corner-frame'),video=U.node('video'),caption=U.node('figcaption');
  const buttons={};
  node.setAttribute('aria-label','Cue Play call controls');node.dataset.btgAllow='';node.hidden=true;
  for(const kind of ['audio','video']){
   const button=U.button('',()=>toggle(kind));button.dataset.mediaKind=kind;
   button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+cornerIcons[kind]+'<path class="cue-media-corner-slash" d="m3 3 18 18"/></svg>';
   row.append(button);buttons[kind]=button;
  }
  video.autoplay=true;video.playsInline=true;video.muted=true;frame.hidden=true;
  video.addEventListener('loadeddata',paintCorner);
  video.addEventListener('playing',paintCorner);
  frame.append(video,caption);node.append(row,frame);stage.append(node);
  return {node,buttons,frame,video,caption};
 }
 function paintCorner(){
  const trainer=d.body.classList.contains('trainer-workspace')&&scene.startsWith('trainer:');
  const stage=trainer&&d.getElementById('stageWrap'),enabled=!!(stage&&call&&cornerEnabled);
  d.body.classList.toggle('cue-media-corner-active',enabled);
  if(!enabled||panel?.d.open){if(corner){corner.node.hidden=true;corner.video.srcObject=null;}return;}
  if(!corner)corner=makeCorner(stage);
  corner.node.hidden=false;
  for(const [kind,button] of Object.entries(corner.buttons)){
   const paused=kind==='audio'&&noteHolds>0,on=tracks.has(kind),starting=pending.has(kind);
   const text=paused?'Microphone paused for note':starting?'Starting '+label(kind).toLowerCase():'Turn '+label(kind).toLowerCase()+(on?' off':' on');
   button.setAttribute('aria-label',text);button.setAttribute('aria-pressed',String(on));
   button.toggleAttribute('data-problem',captureProblems.has(kind));button.title=captureProblems.get(kind)||text;
   button.disabled=paused||starting||!root.navigator.mediaDevices?.getUserMedia;
  }
  let feed=null,caption='';
  for(const member of seats()){
   const source=links.get(member.id)?.video.srcObject,track=source?.getVideoTracks()[0];
   if(remote.get(member.id)?.camera&&track?.readyState==='live'&&!track.muted){feed=source;caption=member.name;break;}
  }
  const isRemote=!!feed;
  if(!isRemote){feed=cameraPreview();caption='You';}
  if(corner.video.srcObject!==feed)corner.video.srcObject=feed;
  corner.frame.hidden=!feed;
  if(feed)playFeed(corner.video);
  const waiting=isRemote&&(!corner.video.videoWidth||corner.video.readyState<2);
  const title=feed?(waiting?caption+' · Waiting for video':caption):'';
  if(corner.caption.textContent!==title)corner.caption.textContent=title;
 }
 function paint(){
  if(indicator){
   const container=d.querySelector('.cue-play-session-tools')||d.querySelector('#playDialog[open]')||d.body;
   if(indicator.parentNode!==container)container.append(indicator);
   indicator.hidden=!call;
   const trainerCorner=cornerEnabled&&scene.startsWith('trainer:');
   indicator.textContent=trainerCorner?'In call':tracks.has('video')?'Camera on':micOn()?'Mic on':'In call';
  }
  if(!panel){paintCorner();return;}
  const members=seats(),active=peersActive(),camera=tracks.get('video');
  summary.textContent=notice||(!members.length?'Wait for another player to join Cue Play.':!call?(remote.size?'Another player has joined the call.':'Join to listen, then turn on your microphone or camera.'):
   active?active+' '+(active===1?'player connected':'players connected')+'.':remote.size?'The other player joined. Connecting voice and video…':'Waiting for another player to join the call.');
  captureStatus.textContent=[...captureProblems.values()].join(' ');
  captureStatus.hidden=!captureProblems.size;
  controls.join.hidden=!!call;controls.join.disabled=!members.length||!supported();
  controls.leave.hidden=!call;controls.mic.hidden=controls.camera.hidden=controls.audio.hidden=!call;
  for(const [k,button] of [['audio',controls.mic],['video',controls.camera]]){
   const paused=k==='audio'&&noteHolds>0,on=tracks.has(k);
   button.textContent=paused?'Mic paused for note':pending.has(k)?'Starting '+label(k).toLowerCase()+'…':label(k)+(on?' off':' on');
   button.disabled=paused||pending.has(k)||!root.navigator.mediaDevices?.getUserMedia;button.setAttribute('aria-pressed',String(on));
  }
  localTile.video.hidden=!camera;
  const preview=cameraPreview();if(localTile.video.srcObject!==preview)localTile.video.srcObject=preview;
  if(panel.d.open&&!localTile.video.hidden)playFeed(localTile.video);
  localTile.tile.hidden=!call;
  localTile.caption.textContent='You'+(pending.has('audio')?' · Starting mic':tracks.get('audio')?.muted?' · Mic muted by device':micOn()?' · Mic on':' · Mic off');
  for(const [peer,p] of links){
   const status=remote.get(peer),name=seat(peer)?.name||'Player';
   p.caption.textContent=name+(status?.mic?' · Mic on':' · Mic off');
   p.video.hidden=!status?.camera||!p.video.srcObject;
   if(p.tile.parentNode!==tiles)tiles.append(p.tile);
   if(panel.d.open&&!p.video.hidden)playFeed(p.video);
   if(status?.mic)playFeed(p.sound);
  }
  paintCorner();
 }
 function makePanel(){
  panel=U.panel('Cue Play voice and video',{dock:'call'});panel.d.classList.add('cue-media-panel');
  summary=U.node('p','','cue-media-status');summary.setAttribute('role','status');
  captureStatus=U.node('p','','cue-media-capture-status');captureStatus.setAttribute('role','status');captureStatus.hidden=true;
  const row=U.node('div','','cue-media-actions');
  controls={join:U.button('Join call',()=>join(sidebarOpen)),mic:U.button('Microphone on',()=>toggle('audio')),camera:U.button('Camera on',()=>toggle('video')),
   audio:U.button('Play call audio',()=>{for(const p of links.values())if(p.sound.srcObject)void p.sound.play().catch(()=>{});}),leave:U.button('Leave call',()=>leave())};
  row.append(controls.join,controls.mic,controls.camera,controls.audio,controls.leave);
  tiles=U.node('div','','cue-media-tiles');localTile=makeTile('You',true);tiles.append(localTile.tile);
  panel.body.append(summary,row,captureStatus,tiles);
  panel.d.addEventListener('close',paintCorner);
 }
 function open(trigger,{trainerSidebar=false}={}){
  if(!panel)makePanel();
  if(!panel.d.open||trainerSidebar)sidebarOpen=trainerSidebar;
  if(call&&trainerSidebar)cornerEnabled=true;
  panel.open({trigger,container:trigger?.closest('dialog:modal')});paint();
 }
 function installIndicator(){
  if(indicator)return;
  indicator=U.button('In call',e=>open(e.currentTarget));indicator.className='cue-media-indicator';
  indicator.title='Open Cue Play voice and video';
 }
 function link(peer,linkId,offerer){
  closeLink(peer);
  const pc=new root.RTCPeerConnection({iceServers:root.BILLIARDS_TOGETHER_CONFIG?.iceServers||[]});
  const buffered=earlyIce.get(peer),ice=buffered?.get(linkId)||new Map();
  buffered?.delete(linkId);
  if(!buffered?.size)earlyIce.delete(peer);
  const p={pc,...makeTile(seat(peer)?.name||'Player'),linkId,offerer,other:remote.get(peer).call,last:Date.now(),lastSdpSent:0,
   local:null,answerPending:false,iceSeen:new Set(ice.keys()),pendingIce:[...ice.values()],wasConnected:false,lostAt:null,lastRecovery:0};
  if(offerer){pc.addTransceiver('audio',{direction:'sendrecv'});pc.addTransceiver('video',{direction:'sendrecv'});}
  pc.onicecandidate=e=>{
   // Keep the initial SDP gathering for older clients, then pass along any
   // addresses that arrive after that SDP was sent.
   if(links.get(peer)!==p||!call||!p.local||!e.candidate)return;
   const ice=cleanIce(e.candidate.toJSON());
   if(ice)void tx(peer,{kind:'ice',call,forCall:p.other,link:p.linkId,ice});
  };
  pc.ontrack=e=>{
   const out=e.track.kind==='video'?p.video:p.sound;
   out.srcObject=new root.MediaStream([e.track]);
   if(e.track.kind==='audio')playFeed(out);
   for(const type of ['mute','unmute','ended'])e.track.addEventListener(type,()=>{
    if(links.get(peer)!==p)return;
    if(type==='unmute'&&e.track.kind==='audio')playFeed(out);
    paint();
   });
   paint();
  };
  pc.onconnectionstatechange=()=>{
   p.last=Date.now();
   if(pc.connectionState==='connected'){p.wasConnected=true;p.lostAt=null;p.lastRecovery=0;notice='';}
   else if(p.wasConnected&&p.lostAt===null)p.lostAt=p.last;
   paint();
  };
  links.set(peer,p);paint();return p;
 }
 function keepEarlyIce(peer,linkId,ice){
  let candidates=earlyIce.get(peer);
  if(!candidates){candidates=new Map();earlyIce.set(peer,candidates);}
  let waiting=candidates.get(linkId);
  if(!waiting){
   if(candidates.size>=2)candidates.delete(candidates.keys().next().value);
   waiting=new Map();candidates.set(linkId,waiting);
  }
  if(waiting.size<maxIce)waiting.set(iceKey(ice),ice);
 }
 async function addIce(p,ice){
  try{await p.pc.addIceCandidate(ice);}catch{}
 }
 async function remoteDescription(p,desc){
  await p.pc.setRemoteDescription(desc);
  for(const ice of p.pendingIce.splice(0))await addIce(p,ice);
 }
 async function attach(p){
  await Promise.all(p.pc.getTransceivers().map(t=>{
   const kind=t.receiver.track.kind,track=tracks.get(kind)||null;
   return t.sender.track!==track?t.sender.replaceTrack(track):undefined;
  }));
 }
 function completeIce(pc){
  if(pc.iceGatheringState==='complete')return Promise.resolve();
  return new Promise(resolve=>{
   const done=()=>{clearTimeout(wait);pc.removeEventListener('icegatheringstatechange',change);resolve();};
   const change=()=>{if(pc.iceGatheringState==='complete')done();};
   const wait=setTimeout(done,3400);pc.addEventListener('icegatheringstatechange',change);
  });
 }
 async function description(peer,p,desc){
  await p.pc.setLocalDescription(desc);await completeIce(p.pc);
  if(links.get(peer)!==p||!call)return;
  const local=p.pc.localDescription;
  p.local={kind:local.type,call,forCall:p.other,link:p.linkId,desc:{type:local.type,sdp:local.sdp}};
  p.last=p.lastSdpSent=Date.now();void tx(peer,p.local);
 }
 async function offer(peer){
  if(!call||!remote.has(peer)||id>=peer||links.has(peer)||!seat(peer))return;
  let p;
  try{p=link(peer,C.random(),true);await attach(p);await description(peer,p,await p.pc.createOffer());}
  catch{if(links.get(peer)===p&&call){closeLink(peer);notify('Could not start a direct call. Try again from Voice and video.');}}
 }
 async function receive(peer,m){
  if(closed||!seat(peer)||!m||!C.fmt(m.call))return;
  if(m.kind==='state'&&typeof m.joined==='boolean'){
   const old=remote.get(peer);
   if(!m.joined){if(old?.call===m.call){remote.delete(peer);earlyIce.delete(peer);closeLink(peer);}paint();return;}
   if(old?.call!==m.call){earlyIce.delete(peer);closeLink(peer);}
   remote.set(peer,{call:m.call,mic:m.mic===true,camera:m.camera===true});
   if(call&&old?.call!==m.call)announce(true,call,peer);
   if(call)void offer(peer);
   paint();return;
  }
  if(!call||m.forCall!==call||remote.get(peer)?.call!==m.call||!C.fmt(m.link))return;
  if(m.kind==='recover'){
   const p=links.get(peer);
   if(p?.linkId===m.link&&p.offerer&&p.wasConnected)reconnectPeer(peer);
   return;
  }
  if(m.kind==='ice'){
   const ice=cleanIce(m.ice),p=links.get(peer);
   if(!ice)return;
   if(p?.linkId===m.link){
    const key=iceKey(ice);
    if(p.iceSeen.size>=maxIce||p.iceSeen.has(key))return;
    p.iceSeen.add(key);
    if(p.pc.remoteDescription)await addIce(p,ice);else p.pendingIce.push(ice);
   }else if(peer<id)keepEarlyIce(peer,m.link,ice);
   return;
  }
  if(!validDescription(m.desc)||m.desc.type!==m.kind)return;
  if(m.kind==='offer'&&peer<id){
   const existing=links.get(peer);
   if(existing?.linkId===m.link){if(existing.local)void tx(peer,existing.local);return;}
   let p;
   try{
    p=link(peer,m.link,false);await remoteDescription(p,m.desc);
    // An offer creates recvonly transceivers on the answering side. Negotiate
    // both directions even if both participants have left capture off.
    for(const t of p.pc.getTransceivers())t.direction='sendrecv';
    await attach(p);await description(peer,p,await p.pc.createAnswer());
   }
   catch{if(links.get(peer)===p&&call){closeLink(peer);notify('Could not answer the direct call.');}}
  }else if(m.kind==='answer'&&id<peer){
   const p=links.get(peer);if(p?.linkId!==m.link||p.answerPending||p.pc.signalingState!=='have-local-offer')return;
   // The same answer can arrive over more than one room path while the
   // first setRemoteDescription is still queued inside the browser.
   p.answerPending=true;
   try{await remoteDescription(p,m.desc);if(links.get(peer)===p){p.last=Date.now();paint();}}
   catch{if(links.get(peer)===p){closeLink(peer);notify('Could not finish the direct call.');}}
   finally{p.answerPending=false;}
  }
 }
 function reconnectPeer(peer){
  closeLink(peer);
  notice='Reconnecting voice and video…';
  void offer(peer);
 }
 function tick(){
  if(!call||closed)return;
  const now=Date.now();
  if(now-lastState>(remote.size&&peersActive()===remote.size?12000:2400))announce();
  for(const p of seats()){
   const connected=links.get(p.id);
   if(!connected){void offer(p.id);continue;}
   if(connected.pc.connectionState==='connected')continue;
   if(connected.lostAt!==null&&now-connected.lostAt>=3500){
    if(connected.offerer)reconnectPeer(p.id);
    else if(now-connected.lastRecovery>=4500){
     connected.lastRecovery=now;notice='Reconnecting voice and video…';
     void tx(p.id,{kind:'recover',call,forCall:connected.other,link:connected.linkId});
    }
   }else if(connected.offerer){
    if(connected.pc.connectionState==='failed'&&now-connected.last>2500||now-connected.last>15000)reconnectPeer(p.id);
    else if(connected.pc.signalingState==='have-local-offer'&&connected.local&&now-connected.lastSdpSent>3600){
     connected.lastSdpSent=now;
     const local=connected.pc.localDescription;
     if(local?.type==='offer')connected.local.desc={type:'offer',sdp:local.sdp};
     void tx(p.id,connected.local);
    }
   }
  }
  paint();
 }
 function join(enableCorner=false){
  if(closed||call||!supported()||!seats().length)return;
  handoff=false;forget();call=C.random();cornerEnabled=enableCorner;notice='';installIndicator();announce();
  timer=setInterval(tick,2200);tick();paint();
 }
 function leave({keep=false,signal=true}={}){
  if(call&&signal)announce(false,call);
  call='';handoff=false;cornerEnabled=false;notice='';clearInterval(timer);
  for(const peer of [...links.keys()])closeLink(peer);
  earlyIce.clear();
  for(const track of tracks.values())track.stop();tracks.clear();localPreview=null;
  for(const request of pending.values())clearTimeout(request.timer);pending.clear();captureProblems.clear();
  if(!keep)forget();paint();
 }
 function applyTrack(kind){
  const stamp=call,track=tracks.get(kind);
  for(const [peer,p] of links)void attach(p).catch(()=>{
   if(track&&call===stamp&&links.get(peer)===p&&tracks.get(kind)===track)notify(label(kind)+' started here, but could not be attached to the call. Try leaving and rejoining the call.');
  });
  announce();paint();
 }
 async function capture(kind,current){
  const devices=root.navigator.mediaDevices;
  // Keep camera and microphone permission requests independent on Android.
  try{return await devices.getUserMedia(kind==='audio'?{audio:true}:{video:{facingMode:'user'}});}
  catch(e){
   if(kind!=='audio'||!current()||!audioStartFailures.includes(e?.name))throw e;
   // A capture startup error can occur after permission has been granted.
   // Retry the microphone only, without the browser's audio processing.
   return devices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  }
 }
 async function toggle(kind){
  if(!call||pending.has(kind)||kind==='audio'&&noteHolds)return;
  captureProblems.delete(kind);
  if(tracks.has(kind)){
   const track=tracks.get(kind);tracks.delete(kind);track.stop();applyTrack(kind);return;
  }
  const stamp=call,request={timer:0},current=()=>!closed&&call===stamp&&pending.get(kind)===request;
  pending.set(kind,request);paint();
  request.timer=setTimeout(()=>{
   if(!current())return;
   pending.delete(kind);captureProblems.set(kind,label(kind)+' did not start in time. Check for a permission prompt, then try again.');paint();
  },15000);
  try{
   const stream=await capture(kind,current),all=stream.getTracks();
   const track=current()?all.find(t=>t.kind===kind&&t.readyState==='live'):null;
   for(const t of all)if(t!==track)t.stop();
   if(!current())return;
   if(!track){captureProblems.set(kind,label(kind)+' did not return a live input. Try again.');return;}
   if(kind==='audio'&&noteHolds)track.enabled=false;
   tracks.set(kind,track);
   track.onmute=track.onunmute=()=>{if(tracks.get(kind)===track){announce();paint();}};
   track.onended=()=>{
    if(tracks.get(kind)!==track)return;
    tracks.delete(kind);captureProblems.set(kind,label(kind)+' stopped on this device. Turn it on again when ready.');applyTrack(kind);
   };
   // Local status and the ability to turn the mic off must not wait for ICE
   // or a peer's replaceTrack operation to finish.
   applyTrack(kind);
  }catch(e){if(current())captureProblems.set(kind,captureError(kind,e));}
  finally{clearTimeout(request.timer);if(current())pending.delete(kind);paint();}
 }
 function pauseMicForNote(){
  noteHolds++;
  if(tracks.has('audio')){tracks.get('audio').enabled=false;announce();}
  paint();let released=false;
  return ()=>{
   if(released)return;released=true;noteHolds--;
   if(!noteHolds&&tracks.has('audio')){tracks.get('audio').enabled=true;announce();}
   paint();
  };
 }
 async function resume(rec){
  if(activating)return;activating=true;
  join(rec.corner===true);
  if(!call){activating=false;return;}
  let prompt=false;
  for(const kind of ['audio','video'])if(rec[kind]){
   try{
    const permission=await root.navigator.permissions?.query({name:kind==='audio'?'microphone':'camera'});
    if(permission?.state==='granted')await toggle(kind);else prompt=true;
   }catch{prompt=true;}
  }
  if(prompt)notify('Call resumed. Turn on your microphone or camera when ready.');
  activating=false;
 }
 function prepareNavigation(next=scene){
  if(!call||closed||!next)return false;
  handoff=C.store('sessionStorage',resumeKey,{scene:next,expires:Date.now()+35000,audio:tracks.has('audio'),video:tracks.has('video'),corner:cornerEnabled});
  return handoff;
 }
 function update(data){
  if(closed)return;
  view=data;
  if(!data.mine||data.state?.phase==='ended'){if(call)leave();return;}
  const next=(data.state.scene?.kind||'trainer')+':'+(data.state.scene?.key||'');
  if(scene&&scene!==next&&call)prepareNavigation(next);
  scene=next;
  for(const peer of [...remote.keys()])if(!seat(peer)){remote.delete(peer);earlyIce.delete(peer);closeLink(peer);}
  const rec=call?null:C.load('sessionStorage',resumeKey);
  if(!call&&!activating&&rec&&rec.scene===next&&rec.expires>Date.now())void resume(rec);
  paint();
 }
 function close(){if(closed)return;closed=true;leave({keep:handoff,signal:false});panel?.d.close();panel?.d.remove();indicator?.remove();corner?.node.remove();}
 return {open,receive,update,close,pauseMicForNote,prepareNavigation};
}
root.BilliardsCueMedia={create,supported};
})(globalThis);
