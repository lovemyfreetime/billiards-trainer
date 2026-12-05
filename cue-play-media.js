/* Optional calls for the current Cue Play seats. Only signaling uses the room relay. */
(function(root){'use strict';
const C=root.BilliardsTogether,U=root.BilliardsLiveUI;
const supported=()=>typeof root.RTCPeerConnection==='function'&&typeof root.MediaStream==='function';
const validDescription=d=>!!d&&['offer','answer'].includes(d.type)&&typeof d.sdp==='string'&&d.sdp.length>0&&d.sdp.length<=24000;
function create({token,id,send}){
 const tracks=new Map(),pending=new Set(),remote=new Map(),links=new Map();
 const resumeKey='cue-play-media-resume:'+token,d=root.document;
 let view,scene='',call='',panel,tiles,controls,summary,timer,activating=false,handoff=false,closed=false;
 let localTile,indicator,notice='',lastState=0,noteHolds=0;
 const seats=()=>view?.mine&&view.state?.phase!=='ended'?(view.state?.seats||[]).filter(p=>p.id!==id):[];
 const seat=peer=>seats().find(p=>p.id===peer);
 const forget=()=>{try{root.sessionStorage.removeItem(resumeKey);}catch{}};
 const tx=(to,data)=>Promise.resolve(send(to,data)).catch(()=>false);
 const label=kind=>kind==='audio'?'Microphone':'Camera';
 const micOn=()=>tracks.get('audio')?.enabled===true;
 function notify(value){notice=value;paint();}
 function announce(joined=!!call,stamp=call,to){
  lastState=Date.now();if(!stamp)return;
  for(const p of seats())if(!to||p.id===to)void tx(p.id,{kind:'state',call:stamp,joined,mic:joined&&micOn(),camera:joined&&tracks.has('video')});
 }
 function closeLink(peer){
  const p=links.get(peer);if(!p)return;
  links.delete(peer);p.pc.ontrack=p.pc.onconnectionstatechange=null;p.pc.close();
  p.video.srcObject=null;p.sound.srcObject=null;p.tile.remove();
 }
 function makeTile(name,local=false){
  const tile=U.node('div','','cue-media-tile'),video=U.node('video'),sound=U.node('audio'),caption=U.node('span',name);
  video.autoplay=true;video.playsInline=true;video.muted=true;sound.autoplay=true;sound.muted=local;
  video.hidden=true;sound.hidden=true;tile.append(video,sound,caption);
  return {tile,video,sound,caption};
 }
 function peersActive(){return [...links.values()].filter(x=>x.pc.connectionState==='connected').length;}
 function paint(){
  if(indicator){
   const container=d.querySelector('.cue-play-session-tools')||d.querySelector('#playDialog[open]')||d.body;
   if(indicator.parentNode!==container)container.append(indicator);
   indicator.hidden=!call;indicator.textContent=tracks.has('video')?'Camera on':micOn()?'Mic on':'In call';
  }
  if(!panel)return;
  const members=seats(),active=peersActive(),camera=tracks.get('video');
  summary.textContent=notice||(!members.length?'Wait for another player to join Cue Play.':!call?(remote.size?'Another player has joined the call.':'Join to listen, then turn on your microphone or camera.'):
   active?active+' '+(active===1?'player connected':'players connected')+'.':'Waiting for another player to join or connect.');
  controls.join.hidden=!!call;controls.join.disabled=!members.length||!supported();
  controls.leave.hidden=!call;controls.mic.hidden=controls.camera.hidden=controls.audio.hidden=!call;
  for(const [k,button] of [['audio',controls.mic],['video',controls.camera]]){
   const paused=k==='audio'&&noteHolds>0,on=k==='audio'?micOn():tracks.has(k);button.textContent=paused?'Mic paused for note':label(k)+(on?' off':' on');
   button.disabled=paused||pending.has(k)||!root.navigator.mediaDevices?.getUserMedia;button.setAttribute('aria-pressed',String(on));
  }
  localTile.video.hidden=!camera;
  if(camera&&localTile.video.srcObject?.getVideoTracks()[0]!==camera)localTile.video.srcObject=new root.MediaStream([camera]);
  else if(!camera)localTile.video.srcObject=null;
  localTile.tile.hidden=!call;localTile.caption.textContent='You'+(micOn()?' · Mic on':' · Mic off');
  for(const [peer,p] of links){
   const status=remote.get(peer),name=seat(peer)?.name||'Player';
   p.caption.textContent=name+(status?.mic?' · Mic on':' · Mic off');
   p.video.hidden=!status?.camera||!p.video.srcObject;
   if(p.tile.parentNode!==tiles)tiles.append(p.tile);
  }
 }
 function makePanel(){
  panel=U.panel('Cue Play voice and video',{dock:'call'});panel.d.classList.add('cue-media-panel');
  summary=U.node('p','','cue-media-status');summary.setAttribute('role','status');
  const row=U.node('div','','cue-media-actions');
  controls={join:U.button('Join call',join),mic:U.button('Microphone on',()=>toggle('audio')),camera:U.button('Camera on',()=>toggle('video')),
   audio:U.button('Play call audio',()=>{for(const p of links.values())if(p.sound.srcObject)void p.sound.play().catch(()=>{});}),leave:U.button('Leave call',()=>leave())};
  row.append(controls.join,controls.mic,controls.camera,controls.audio,controls.leave);
  tiles=U.node('div','','cue-media-tiles');localTile=makeTile('You',true);tiles.append(localTile.tile);
  panel.body.append(summary,row,tiles);
 }
 function open(trigger){if(!panel)makePanel();paint();panel.open({trigger,container:trigger?.closest('dialog:modal')});}
 function installIndicator(){
  if(indicator)return;
  indicator=U.button('In call',e=>open(e.currentTarget));indicator.className='cue-media-indicator';
  indicator.title='Open Cue Play voice and video';
 }
 function link(peer,linkId,offerer){
  closeLink(peer);
  const pc=new root.RTCPeerConnection({iceServers:root.BILLIARDS_TOGETHER_CONFIG?.iceServers||[]});
  const p={pc,...makeTile(seat(peer)?.name||'Player'),linkId,offerer,other:remote.get(peer).call,last:Date.now(),local:null};
  if(offerer){pc.addTransceiver('audio',{direction:'sendrecv'});pc.addTransceiver('video',{direction:'sendrecv'});}
  pc.ontrack=e=>{
   const out=e.track.kind==='video'?p.video:p.sound;
   out.srcObject=new root.MediaStream([e.track]);
   if(e.track.kind==='audio')void out.play().catch(()=>{});
   paint();
  };
  pc.onconnectionstatechange=()=>{p.last=Date.now();paint();};
  links.set(peer,p);paint();return p;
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
  p.last=Date.now();void tx(peer,p.local);
 }
 async function offer(peer){
  if(!call||!remote.has(peer)||id>=peer||links.has(peer)||!seat(peer))return;
  try{const p=link(peer,C.random(),true);await attach(p);await description(peer,p,await p.pc.createOffer());}
  catch{closeLink(peer);notify('Could not start a direct call. Try again from Voice and video.');}
 }
 async function receive(peer,m){
  if(closed||!seat(peer)||!m||!C.fmt(m.call))return;
  if(m.kind==='state'&&typeof m.joined==='boolean'){
   const old=remote.get(peer);
   if(!m.joined){if(old?.call===m.call){remote.delete(peer);closeLink(peer);}paint();return;}
   if(old?.call!==m.call)closeLink(peer);
   remote.set(peer,{call:m.call,mic:m.mic===true,camera:m.camera===true});
   if(call&&old?.call!==m.call)announce(true,call,peer);
   if(call)void offer(peer);
   paint();return;
  }
  if(!call||m.forCall!==call||remote.get(peer)?.call!==m.call||!C.fmt(m.link)||!validDescription(m.desc)||m.desc.type!==m.kind)return;
  if(m.kind==='offer'&&peer<id){
   const existing=links.get(peer);
   if(existing?.linkId===m.link){if(existing.local)void tx(peer,existing.local);return;}
   try{
    const p=link(peer,m.link,false);await p.pc.setRemoteDescription(m.desc);
    // An offer creates recvonly transceivers on the answering side. Negotiate
    // both directions even if both participants have left capture off.
    for(const t of p.pc.getTransceivers())t.direction='sendrecv';
    await attach(p);await description(peer,p,await p.pc.createAnswer());
   }
   catch{closeLink(peer);notify('Could not answer the direct call.');}
  }else if(m.kind==='answer'&&id<peer){
   const p=links.get(peer);if(p?.linkId!==m.link||p.pc.signalingState!=='have-local-offer')return;
   try{await p.pc.setRemoteDescription(m.desc);p.last=Date.now();paint();}
   catch{closeLink(peer);notify('Could not finish the direct call.');}
  }
 }
 function tick(){
  if(!call||closed)return;
  const now=Date.now();
  if(now-lastState>(remote.size&&peersActive()===remote.size?12000:2400))announce();
  for(const p of seats()){
   const connected=links.get(p.id);
   if(connected&&connected.pc.connectionState!=='connected'&&id<p.id){
    if(connected.pc.connectionState==='failed'&&now-connected.last>2500||now-connected.last>15000){closeLink(p.id);void offer(p.id);}
    else if(connected.pc.signalingState==='have-local-offer'&&connected.local&&now-connected.last>3600){connected.last=now;void tx(p.id,connected.local);}
   }else if(!connected)void offer(p.id);
  }
  paint();
 }
 function join(){
  if(closed||call||!supported()||!seats().length)return;
  handoff=false;forget();call=C.random();notice='';installIndicator();announce();
  timer=setInterval(tick,2200);tick();paint();
 }
 function leave({keep=false,signal=true}={}){
  if(call&&signal)announce(false,call);
  call='';handoff=false;notice='';clearInterval(timer);
  for(const peer of [...links.keys()])closeLink(peer);
  for(const track of tracks.values())track.stop();tracks.clear();pending.clear();
  if(!keep)forget();paint();
 }
 async function toggle(kind){
  if(!call||pending.has(kind)||kind==='audio'&&noteHolds)return;
  const stamp=call;notice='';pending.add(kind);paint();
  try{
   if(tracks.has(kind)){tracks.get(kind).stop();tracks.delete(kind);}
   else{
    // Android WebView handles camera and mic as separate permission requests.
    const stream=await root.navigator.mediaDevices.getUserMedia(kind==='audio'?{audio:true}:{video:{facingMode:'user'}});
    const track=stream.getTracks().find(t=>t.kind===kind);
    if(stamp!==call||closed||!track){stream.getTracks().forEach(t=>t.stop());return;}
    if(kind==='audio'&&noteHolds)track.enabled=false;
    tracks.set(kind,track);
    track.onended=()=>{if(tracks.get(kind)===track){tracks.delete(kind);announce();paint();}};
   }
   await Promise.allSettled([...links.values()].map(attach));announce();
  }catch{if(stamp===call)notice=label(kind)+' is not available or permission was not granted.';}
  finally{pending.delete(kind);paint();}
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
  join();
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
  handoff=C.store('sessionStorage',resumeKey,{scene:next,expires:Date.now()+35000,audio:tracks.has('audio'),video:tracks.has('video')});
  return handoff;
 }
 function update(data){
  if(closed)return;
  view=data;
  if(!data.mine||data.state?.phase==='ended'){if(call)leave();return;}
  const next=(data.state.scene?.kind||'trainer')+':'+(data.state.scene?.key||'');
  if(scene&&scene!==next&&call)prepareNavigation(next);
  scene=next;
  for(const peer of [...remote.keys()])if(!seat(peer)){remote.delete(peer);closeLink(peer);}
  const rec=call?null:C.load('sessionStorage',resumeKey);
  if(!call&&!activating&&rec&&rec.scene===next&&rec.expires>Date.now())void resume(rec);
  paint();
 }
 function close(){if(closed)return;closed=true;leave({keep:handoff,signal:false});panel?.d.close();panel?.d.remove();indicator?.remove();}
 return {open,receive,update,close,pauseMicForNote,prepareNavigation};
}
root.BilliardsCueMedia={create,supported};
})(globalThis);
