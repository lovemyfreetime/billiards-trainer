/* Optional calls for the current Cue Play seats. Only signaling uses the room relay. */
(function(root){'use strict';
const C=root.BilliardsTogether,U=root.BilliardsLiveUI;
const supported=()=>typeof root.RTCPeerConnection==='function'&&typeof root.MediaStream==='function';
const validDescription=d=>!!d&&['offer','answer'].includes(d.type)&&typeof d.sdp==='string'&&d.sdp.length>0&&d.sdp.length<=24000;
const maxIce=32,iceBatchSize=8;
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
const cameraName=facing=>facing==='environment'?'rear':'front';
const settingsKey='cue-play-media-settings-v1';
const routeLabels={
 local:['Local / private network','The selected path uses local or private addresses. A private VPN can also show this.'],
 public:['Internet / public address','The selected path uses a public address. Router loopback may stay on your network.'],
 relay:['Relay server','At least one end uses a media relay.'],
 unknown:['Route unknown','The browser did not expose enough information about the selected path.']
};
const audioStartFailures=['NotReadableError','AbortError','TrackStartError'];
const fullscreenIcon='<svg aria-hidden="true" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg>';
const cornerIcons={audio:'<rect x="9" y="2.7" width="6" height="12" rx="3"/><path d="M5.5 11.6v.8a6.5 6.5 0 0 0 13 0v-.8M12 19v2.5m-3 0h6"/>',video:'<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 6-3v10l-6-3"/>'};
function captureError(kind,error){
 const name=label(kind),code=/^[A-Za-z]{1,40}Error$/.test(error?.name||'')?' ('+error.name+')':'';
 if(['NotAllowedError','PermissionDeniedError','SecurityError'].includes(error?.name))return name+' access is blocked. Check device-wide '+name.toLowerCase()+' access and the app or browser permission.'+code;
 if(['NotFoundError','DevicesNotFoundError'].includes(error?.name))return 'No '+name.toLowerCase()+' was found.'+code;
 if(audioStartFailures.includes(error?.name))return name+' could not start. Close other apps using it, then try again.'+code;
 return name+' did not start. Try again.'+code;
}
function addressScope(value){
 const addr=String(value??'').toLowerCase().split('%')[0].replace(/^::ffff:/,'');
 if(!addr||addr==='0.0.0.0'||addr==='::')return '';
 if(addr==='::1'||/\.local\.?$|^(?:f[cd][\da-f]{2}|fe[89ab][\da-f]):/.test(addr))return 'local';
 const p=addr.split('.');
 if(p.length===4&&p.every(x=>/^\d{1,3}$/.test(x)&&Number(x)<=255)){
  const [a,b]=p.map(Number);
  return a===10||a===127||a===192&&b===168||a===172&&b>=16&&b<=31||
   a===169&&b===254||a===100&&b>=64&&b<=127?'local':'public';
 }
 return addr.includes(':')&&/^[\da-f:]+$/.test(addr)?'public':'';
}
function readRoute(stats){
 const reports=[...stats.values()];
 let ids=new Set(reports.filter(s=>s.type==='transport'&&s.selectedCandidatePairId).map(s=>s.selectedCandidatePairId));
 if(!ids.size)ids=new Set(reports.filter(s=>s.type==='candidate-pair'&&s.state==='succeeded'&&(s.selected||s.nominated)).map(s=>s.id));
 const routes=new Set();
 for(const id of ids){
  const pair=stats.get(id),a=stats.get(pair?.localCandidateId),b=stats.get(pair?.remoteCandidateId);
  if([a,b].some(c=>c?.candidateType==='relay')){routes.add('relay');continue;}
  const scope=[a,b].map(c=>addressScope(c?.address??c?.ip));
  if(scope.includes('public'))routes.add('public');
  else if(scope.every(s=>s==='local'))routes.add('local');
  else routes.add('unknown');
 }
 return routes.size===1?[...routes][0]:'unknown';
}
function create({token,id,send}){
 const tracks=new Map(),pending=new Map(),captureProblems=new Map(),remote=new Map(),links=new Map(),earlyIce=new Map(),earlyOffers=new Map(),retiredLinks=new Map();
 const startingPlayback=new WeakMap();
 const resumeKey='cue-play-media-resume:'+token,d=root.document;
 const saved=C.load('localStorage',settingsKey);
 const android=/android/i.test((root.navigator.userAgentData?.platform||'')+' '+(root.navigator.userAgent||''));
 let facing=saved?.facing==='environment'?'environment':'user',volume=Number.isFinite(saved?.volume)?Math.max(0,Math.min(100,saved.volume)):100,muted=saved?.muted===true;
 let view,scene='',call='',panel,tiles,controls,summary,captureStatus,routes,viewer,timer,activating=false,handoff=false,closed=false;
 let localTile,localPreview,indicator,corner,sidebarOpen=false,cornerEnabled=false,notice='',lastState=0,noteHolds=0;
 const seats=()=>view?.mine&&view.state?.phase!=='ended'?(view.state?.seats||[]).filter(p=>p.id!==id):[];
 const seat=peer=>seats().find(p=>p.id===peer);
 const files=root.BilliardsCueFiles?.create({
  seat:peer=>seat(peer)?.name||'Player',busy:()=>tracks.size>0||[...remote.values()].some(p=>p.mic||p.camera),
  layout:()=>view?.state?.snapshot?.layout||null,
  fullscreen:fullscreenAsset,dismiss:element=>{if(viewer?.asset===element)closeViewer();}
 });
 const forget=()=>{try{root.sessionStorage.removeItem(resumeKey);}catch{}};
 const tx=(to,data,redundant=false)=>Promise.resolve(send(to,data,{redundant})).catch(()=>false);
 const micOn=()=>{const track=tracks.get('audio');return track?.enabled===true&&track.readyState!=='ended'&&!track.muted;};
 const cameraOn=()=>tracks.has('video')||!!pending.get('video')?.previous;
 const storeSettings=()=>C.store('localStorage',settingsKey,{facing,volume,muted});
 function soundSettings(){
  for(const p of links.values()){p.sound.volume=volume/100;p.sound.muted=muted||volume===0;}
 }
 function notify(value){notice=value;paint();}
 function announce(joined=!!call,stamp=call,to){
  lastState=Date.now();if(!stamp)return;
  for(const p of seats())if(!to||p.id===to)void tx(p.id,{kind:'state',call:stamp,joined,fastIce:true,files:!!files,mic:joined&&micOn(),camera:joined&&cameraOn()});
 }
 function closeLink(peer){
  const p=links.get(peer);if(!p)return;
  links.delete(peer);files?.closePeer(peer);p.pc.ontrack=p.pc.onconnectionstatechange=p.pc.onicecandidate=p.pc.ondatachannel=null;p.pc.close();
  p.video.srcObject=null;p.sound.srcObject=null;p.tile.remove();
 }
 function makeTile(name,local=false){
  const tile=U.node('div','','cue-media-tile'),video=U.node('video'),sound=U.node('audio'),caption=U.node('span',name);
  const full=U.button('',()=>fullscreen(video,local?'Your camera':name+'’s camera'));
  full.innerHTML=fullscreenIcon;full.className='cue-media-full';full.hidden=true;
  full.title=local?'Full screen for your video':'Full screen for '+name+'’s video';
  full.setAttribute('aria-label',full.title);
  video.autoplay=true;video.playsInline=true;video.muted=true;sound.autoplay=true;sound.muted=local;
  video.hidden=true;sound.hidden=true;tile.append(video,sound,caption,full);
  return {tile,video,sound,caption,full};
 }
 function closeViewer(){
  const v=viewer;if(!v)return;viewer=null;
  if(v.video)v.video.srcObject=null;
  if(v.asset)v.place.replaceWith(v.asset);
  v.d.close();v.d.remove();
 }
 function paintViewer(){
  if(!viewer?.video)return;
  const v=viewer,feed=v.source.hidden?null:v.source.srcObject;
  if(v.video.srcObject!==feed)v.video.srcObject=feed;
  v.video.hidden=!feed;v.status.hidden=!!feed;
  if(feed)playFeed(v.video);
 }
 function fullscreen(source,title){
  if(!source.srcObject)return;
  closeViewer();
  const dialog=viewerDialog(title);
  const video=U.node('video'),status=U.node('p','Waiting for video');
  video.autoplay=true;video.playsInline=true;video.muted=true;
  dialog.append(video,status);
  viewer={d:dialog,video,status,source};dialog.showModal();paintViewer();
 }
 function fullscreenAsset(asset,title){
  closeViewer();
  const place=d.createComment('return shared media here'),dialog=viewerDialog(title);
  asset.replaceWith(place);dialog.append(asset);
  viewer={d:dialog,asset,place};dialog.showModal();
 }
 function viewerDialog(title){
  const dialog=U.node('dialog','','cue-media-viewer'),top=U.node('div','','cue-media-viewer-bar');
  dialog.setAttribute('aria-label',title);dialog.dataset.btgAllow='';
  top.append(U.node('strong',title),U.button('Exit full screen',closeViewer));
  dialog.append(top);d.body.append(dialog);
  dialog.addEventListener('close',()=>{if(viewer?.d===dialog)closeViewer();});
  return dialog;
 }
 function paintRoutes(){
  if(!routes)return;
  const text=[];
  for(const [peer,p] of links)if(p.pc.connectionState==='connected'){
   const r=p.report;
   const [kind,tip]=routeLabels[r?.route||'unknown'];
   const feeds=['audio','video'].filter(k=>r?.received.has(k));
   text.push({kind,tip,value:(links.size>1?(seat(peer)?.name||'Player')+' · ':'')+kind+
    (feeds.length?' · '+feeds.join(' and ')+' received':'')});
  }
  routes.hidden=!text.length;
  const stamp=JSON.stringify(text);
  if(routes.dataset.routes===stamp)return;
  routes.dataset.routes=stamp;routes.replaceChildren(...text.map(({tip,value})=>{
   const badge=U.node('span',value,'cue-media-route-badge');badge.title=tip;return badge;
  }));
 }
 async function sampleRoute(peer,p){
  if(!panel?.d.open||p.sampling||p.pc.connectionState!=='connected'||!p.pc.getStats)return;
  p.sampling=true;
  try{
   const stats=await p.pc.getStats();
   if(links.get(peer)!==p||p.pc.connectionState!=='connected')return;
   p.report={route:readRoute(stats),received:new Set([...stats.values()].filter(r=>r.type==='inbound-rtp'&&r.packetsReceived>0).map(r=>r.kind||r.mediaType))};
   paintRoutes();
  }catch{}
  finally{p.sampling=false;}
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
   const paused=kind==='audio'&&noteHolds>0,on=kind==='video'?cameraOn():tracks.has(kind),starting=pending.has(kind);
   const text=paused?'Microphone paused for note':pending.get(kind)?.previous?'Switching camera':starting?'Starting '+label(kind).toLowerCase():'Turn '+label(kind).toLowerCase()+(on?' off':' on');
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
  files?.active(!!call);
  controls.leave.hidden=!call;controls.mic.hidden=controls.camera.hidden=controls.audio.hidden=!call;
  controls.soundRow.hidden=!call;controls.switchCamera.hidden=!call||!android;
  controls.speaker.textContent=muted?'Unmute speakers':'Mute speakers';
  controls.speaker.setAttribute('aria-pressed',String(muted));
  if(Number(controls.volume.value)!==volume)controls.volume.value=String(volume);
  controls.level.textContent=volume+'%';
  controls.switchCamera.disabled=pending.has('video')||!root.navigator.mediaDevices?.getUserMedia;
  controls.switchCamera.textContent=pending.get('video')?.previous?'Switching camera…':'Switch to '+cameraName(facing==='user'?'environment':'user')+' camera';
  controls.cameraSource.textContent=android&&call?cameraName(facing).replace(/^./,s=>s.toUpperCase())+' camera selected':'';
  for(const [k,button] of [['audio',controls.mic],['video',controls.camera]]){
   const paused=k==='audio'&&noteHolds>0,on=k==='video'?cameraOn():tracks.has(k);
   button.textContent=paused?'Mic paused for note':pending.get(k)?.previous?'Switching camera…':pending.has(k)?'Starting '+label(k).toLowerCase()+'…':label(k)+(on?' off':' on');
   button.disabled=paused||pending.has(k)||!root.navigator.mediaDevices?.getUserMedia;button.setAttribute('aria-pressed',String(on));
  }
  localTile.full.hidden=localTile.video.hidden=!camera;
  const preview=cameraPreview();if(localTile.video.srcObject!==preview)localTile.video.srcObject=preview;
  if(panel.d.open&&!localTile.video.hidden)playFeed(localTile.video);
  localTile.tile.hidden=!call;
  localTile.caption.textContent='You'+(pending.has('audio')?' · Starting mic':tracks.get('audio')?.muted?' · Mic muted by device':micOn()?' · Mic on':' · Mic off');
  for(const [peer,p] of links){
   const status=remote.get(peer),name=seat(peer)?.name||'Player';
   p.caption.textContent=name+(status?.mic?' · Mic on':' · Mic off');
   p.full.hidden=p.video.hidden=!status?.camera||!p.video.srcObject;
   if(p.tile.parentNode!==tiles)tiles.append(p.tile);
   if(panel.d.open&&!p.video.hidden)playFeed(p.video);
   if(status?.mic)playFeed(p.sound);
  }
  paintRoutes();paintViewer();paintCorner();
 }
 function makePanel(){
  panel=U.panel('Cue Play voice and video',{dock:'call'});panel.d.classList.add('cue-media-panel');
  summary=U.node('p','','cue-media-status');summary.setAttribute('role','status');
  captureStatus=U.node('p','','cue-media-capture-status');captureStatus.setAttribute('role','status');captureStatus.hidden=true;
  const row=U.node('div','','cue-media-actions');
  controls={join:U.button('Join call',()=>join(sidebarOpen)),mic:U.button('Microphone on',()=>toggle('audio')),camera:U.button('Camera on',()=>toggle('video')),
   audio:U.button('Play call audio',()=>{for(const p of links.values())if(p.sound.srcObject)void p.sound.play().catch(()=>{});}),leave:U.button('Leave call',()=>leave())};
  controls.switchCamera=U.button('Switch to rear camera',switchCamera);
  controls.cameraSource=U.node('span','','cue-media-camera-source');
  controls.speaker=U.button('Mute speakers',()=>{
   muted=!muted;storeSettings();soundSettings();paint();
   if(!muted)for(const p of links.values())playFeed(p.sound);
  });
  controls.soundRow=U.node('div','','cue-media-sound');
  const volumeLabel=U.node('label','Call volume');controls.volume=U.node('input');controls.level=U.node('output');
  controls.volume.type='range';controls.volume.min='0';controls.volume.max='100';controls.volume.step='1';
  controls.volume.setAttribute('aria-label','Call volume');
  controls.volume.addEventListener('input',()=>{volume=Number(controls.volume.value);soundSettings();paint();});
  controls.volume.addEventListener('change',storeSettings);
  volumeLabel.append(controls.volume,controls.level);controls.soundRow.append(controls.speaker,controls.audio,volumeLabel);
  row.append(controls.join,controls.mic,controls.camera,controls.switchCamera,controls.leave);
  routes=U.node('div','','cue-media-routes');routes.setAttribute('aria-label','Call connection route');
  tiles=U.node('div','','cue-media-tiles');localTile=makeTile('You',true);tiles.append(localTile.tile);
  panel.body.append(summary,routes,row,controls.cameraSource,controls.soundRow,captureStatus,tiles);
  files?.mount(panel.body);
  panel.d.addEventListener('close',paintCorner);
 }
 function open(trigger,{trainerSidebar=false}={}){
  if(!panel)makePanel();
  if(!panel.d.open||trainerSidebar)sidebarOpen=trainerSidebar;
  if(call&&trainerSidebar)cornerEnabled=true;
  panel.open({trigger,container:trigger?.closest('dialog:modal')});paint();
  for(const [peer,p] of links)void sampleRoute(peer,p);
 }
 function installIndicator(){
  if(indicator)return;
  indicator=U.button('In call',e=>open(e.currentTarget));indicator.className='cue-media-indicator';
  indicator.title='Open Cue Play voice and video';
 }
 function link(peer,linkId,offerer){
  const previous=links.get(peer);
  if(previous&&previous.linkId!==linkId){
   const retired=retiredLinks.get(peer)||new Set();
   retired.add(previous.linkId);
   if(retired.size>4)retired.delete(retired.values().next().value);
   retiredLinks.set(peer,retired);
  }
  closeLink(peer);
  const pc=new root.RTCPeerConnection({iceServers:root.BILLIARDS_TOGETHER_CONFIG?.iceServers||[]});
  const buffered=earlyIce.get(peer),ice=buffered?.get(linkId)||new Map();
  buffered?.delete(linkId);
  if(!buffered?.size)earlyIce.delete(peer);
  const p={pc,...makeTile(seat(peer)?.name||'Player'),linkId,offerer,other:remote.get(peer).call,last:Date.now(),lastSdpSent:0,
   local:null,fastIce:remote.get(peer).fastIce,retries:0,outgoingIce:new Map(),
   answerPending:false,iceSeen:new Set(ice.keys()),pendingIce:[...ice.values()],wasConnected:false,lostAt:null,lastRecovery:0};
  if(offerer){pc.addTransceiver('audio',{direction:'sendrecv'});pc.addTransceiver('video',{direction:'sendrecv'});}
  if(files&&remote.get(peer).files){
   const channelLabel=root.BilliardsCueFiles.channelLabel;
   // Negotiate the file channel with this call's first offer. Neither the
   // existing game data channel nor a cloud relay carries shared files.
   if(offerer&&pc.createDataChannel)files.bind(peer,pc.createDataChannel(channelLabel,{ordered:true}));
   else pc.ondatachannel=({channel})=>{
    if(links.get(peer)===p&&channel.label===channelLabel)files.bind(peer,channel);else channel.close();
   };
  }
  pc.onicecandidate=e=>{
   if(links.get(peer)!==p||!call||!e.candidate)return;
   const ice=cleanIce(e.candidate.toJSON?.()??e.candidate);
   if(!ice)return;
   if(p.fastIce){
    const key=iceKey(ice);
    if(p.outgoingIce.has(key)||p.outgoingIce.size>=maxIce)return;
    p.outgoingIce.set(key,ice);
   }
   if(p.local)void tx(peer,{kind:'ice',call,forCall:p.other,link:p.linkId,ice});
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
   if(pc.connectionState==='connected'){p.wasConnected=true;p.lostAt=null;p.lastRecovery=0;notice='';void sampleRoute(peer,p);}
   else{p.report=null;if(p.wasConnected&&p.lostAt===null)p.lostAt=p.last;}
   paint();
  };
  links.set(peer,p);soundSettings();paint();return p;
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
  await p.pc.setLocalDescription(desc);
  // Only older peers need a bundled first description. Updated peers can
  // start connectivity checks immediately and add more routes as they arrive.
  if(!p.fastIce)await completeIce(p.pc);
  if(links.get(peer)!==p||!call)return;
  const local=p.pc.localDescription;
  p.local={kind:local.type,call,forCall:p.other,link:p.linkId,fastIce:p.fastIce===true,desc:{type:local.type,sdp:local.sdp}};
  p.last=p.lastSdpSent=Date.now();void tx(peer,p.local);
  for(const ice of p.outgoingIce.values())void tx(peer,{kind:'ice',call,forCall:p.other,link:p.linkId,ice});
 }
 function retrySetup(peer,p,now){
  p.retries++;
  p.lastSdpSent=now;
  const local=p.pc.localDescription;
  const snapshot=local?.type===p.local.kind?{...p.local,desc:{type:local.type,sdp:local.sdp}}:p.local;
  void tx(peer,snapshot,p.fastIce);
  if(p.fastIce){
   const candidates=[...p.outgoingIce.values()];
   for(let at=0;at<candidates.length;at+=iceBatchSize)
    void tx(peer,{kind:'ice-batch',call,forCall:p.other,link:p.linkId,ice:candidates.slice(at,at+iceBatchSize)},true);
  }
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
   const old=remote.get(peer),queued=earlyOffers.get(peer);
   if(!m.joined){
    if(queued?.call===m.call||old?.call===m.call){earlyIce.delete(peer);earlyOffers.delete(peer);}
    if(old?.call===m.call){remote.delete(peer);retiredLinks.delete(peer);closeLink(peer);}
    paint();return;
   }
   if(old?.call!==m.call){if(queued?.call!==m.call)earlyIce.delete(peer);retiredLinks.delete(peer);closeLink(peer);}
   remote.set(peer,{call:m.call,mic:m.mic===true,camera:m.camera===true,fastIce:m.fastIce===true,files:m.files===true});
   earlyOffers.delete(peer);
   if(call&&old?.call!==m.call)announce(true,call,peer);
   if(queued?.call===m.call&&m.fastIce===true)void receive(peer,queued);
   if(call)void offer(peer);
   paint();return;
  }
  if(!call||m.forCall!==call||!C.fmt(m.link)||retiredLinks.get(peer)?.has(m.link))return;
  const batch=m.kind==='ice'?[m.ice]:m.kind==='ice-batch'&&Array.isArray(m.ice)&&m.ice.length<=iceBatchSize?m.ice:null;
  if(remote.get(peer)?.call!==m.call){
   // The signed offer and joined status can arrive in either order, because
   // the room can deliver them over multiple paths. Keep just one pending
   // offer per seat and accept it only if the matching joined status arrives.
   if(peer<id&&m.kind==='offer'&&m.fastIce===true&&validDescription(m.desc)&&m.desc.type==='offer'){
    earlyOffers.set(peer,m);
   }else if(batch&&earlyOffers.get(peer)?.call===m.call&&earlyOffers.get(peer)?.link===m.link){
    for(const data of batch){const ice=cleanIce(data);if(ice)keepEarlyIce(peer,m.link,ice);}
   }
   return;
  }
  if(m.kind==='recover'){
   const p=links.get(peer);
   if(p?.linkId===m.link&&p.offerer&&p.wasConnected)reconnectPeer(peer);
   return;
  }
  if(batch){
   const p=links.get(peer);
   for(const data of batch){
    const ice=cleanIce(data);
    if(!ice)continue;
    if(p?.linkId===m.link){
     const key=iceKey(ice);
     if(p.iceSeen.size>=maxIce||p.iceSeen.has(key))continue;
     p.iceSeen.add(key);
     if(p.pc.remoteDescription)await addIce(p,ice);else p.pendingIce.push(ice);
    }else if(peer<id)keepEarlyIce(peer,m.link,ice);
   }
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
   if(connected.pc.connectionState==='connected'){void sampleRoute(p.id,connected);continue;}
   if(connected.lostAt!==null&&now-connected.lostAt>=3500){
    if(connected.offerer)reconnectPeer(p.id);
    else if(now-connected.lastRecovery>=4500){
     connected.lastRecovery=now;notice='Reconnecting voice and video…';
     void tx(p.id,{kind:'recover',call,forCall:connected.other,link:connected.linkId});
    }
   }else if(connected.offerer&&(connected.pc.connectionState==='failed'&&now-connected.last>2500||now-connected.last>15000)){
    reconnectPeer(p.id);
   }else if(!connected.wasConnected&&connected.local&&
     (connected.fastIce?connected.retries<2&&now-connected.lastSdpSent>=1800:
      connected.offerer&&connected.pc.signalingState==='have-local-offer'&&now-connected.lastSdpSent>3600)){
    retrySetup(p.id,connected,now);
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
  call='';handoff=false;cornerEnabled=false;notice='';clearInterval(timer);closeViewer();files?.reset();
  for(const peer of [...links.keys()])closeLink(peer);
  earlyIce.clear();earlyOffers.clear();retiredLinks.clear();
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
 async function capture(kind,current,which=facing,strict=false){
  const devices=root.navigator.mediaDevices;
  // Keep camera and microphone permission requests independent on Android.
  try{return await devices.getUserMedia(kind==='audio'?{audio:true}:{video:{facingMode:android&&strict?{exact:which}:which}});}
  catch(e){
   if(kind!=='audio'||!current()||!audioStartFailures.includes(e?.name))throw e;
   // A capture startup error can occur after permission has been granted.
   // Retry the microphone only, without the browser's audio processing.
   return devices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  }
 }
 function toggle(kind){
  if(!call||pending.has(kind)||kind==='audio'&&noteHolds)return;
  captureProblems.delete(kind);
  if(tracks.has(kind)){
   const track=tracks.get(kind);tracks.delete(kind);track.stop();applyTrack(kind);return;
  }
  return startCapture(kind);
 }
 function switchCamera(){
  if(!android||!call||pending.has('video'))return;
  const target=facing==='user'?'environment':'user';
  captureProblems.delete('video');
  if(!tracks.has('video')){facing=target;storeSettings();paint();return;}
  return startCapture('video',target,facing);
 }
 async function firstTrack(kind,current,which,strict){
  const all=(await capture(kind,current,which,strict)).getTracks();
  const result=current()?all.find(t=>t.kind===kind&&t.readyState==='live'):null;
  for(const track of all)if(track!==result)track.stop();
  const actual=result&&kind==='video'?result.getSettings?.().facingMode:null;
  if(result&&actual&&strict&&actual!==which){
   result.stop();throw new Error('Different camera returned');
  }
  return result;
 }
 function installTrack(kind,track){
  if(kind==='audio'&&noteHolds)track.enabled=false;
  tracks.set(kind,track);
  track.onmute=track.onunmute=()=>{if(tracks.get(kind)===track){announce();paint();}};
  track.onended=()=>{
   if(tracks.get(kind)!==track)return;
   tracks.delete(kind);captureProblems.set(kind,label(kind)+' stopped on this device. Turn it on again when ready.');applyTrack(kind);
  };
 }
 async function startCapture(kind,which=facing,previous=''){
  const stamp=call,request={timer:0,previous},current=()=>!closed&&call===stamp&&pending.get(kind)===request;
  pending.set(kind,request);paint();
  if(previous){
   // Mobile hardware may only open one camera at a time. Keep the same
   // sender and call, but release the old hardware before opening the new one.
   const old=tracks.get('video');tracks.delete('video');old.stop();paint();
  }
  request.timer=setTimeout(()=>{
   if(!current())return;
   pending.delete(kind);captureProblems.set(kind,label(kind)+' did not start in time. Check for a permission prompt, then try again.');
   if(previous)applyTrack(kind);else paint();
  },15000);
  try{
   const track=await firstTrack(kind,current,which,!!previous||kind==='video'&&which==='environment');
   if(!current()){track?.stop();return;}
   if(!track)throw new Error('No live input');
   installTrack(kind,track);
   if(kind==='video'&&facing!==which){facing=which;storeSettings();}
  }catch(e){
   if(!current())return;
   if(previous){
    let restored;
    try{restored=await firstTrack(kind,current,previous,true);}catch{}
    if(!current()){restored?.stop();return;}
    if(restored)installTrack(kind,restored);
    const requested=cameraName(which);
    captureProblems.set(kind,'Could not open the '+requested+' camera.'+(restored?' Switched back to the '+cameraName(previous)+' camera.':' Turn the camera on to try again.'));
   }else captureProblems.set(kind,kind==='video'&&which==='environment'&&e?.name==='OverconstrainedError'?
    'No rear camera is available. Switch to the front camera to try again.':captureError(kind,e));
  }finally{
   clearTimeout(request.timer);
   if(current()){pending.delete(kind);applyTrack(kind);}
   else paint();
  }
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
  handoff=C.store('sessionStorage',resumeKey,{scene:next,expires:Date.now()+35000,audio:tracks.has('audio'),video:cameraOn(),corner:cornerEnabled});
  return handoff;
 }
 function update(data){
  if(closed)return;
  view=data;
  if(!data.mine||data.state?.phase==='ended'){if(call)leave();return;}
  const next=(data.state.scene?.kind||'trainer')+':'+(data.state.scene?.key||'');
  if(scene&&scene!==next&&call)prepareNavigation(next);
  scene=next;
  for(const peer of new Set([...remote.keys(),...earlyOffers.keys()]))if(!seat(peer)){
   remote.delete(peer);earlyIce.delete(peer);earlyOffers.delete(peer);retiredLinks.delete(peer);closeLink(peer);
  }
  const rec=call?null:C.load('sessionStorage',resumeKey);
  if(!call&&!activating&&rec&&rec.scene===next&&rec.expires>Date.now())void resume(rec);
  paint();
 }
 function close(){if(closed)return;closed=true;leave({keep:handoff,signal:false});panel?.d.close();panel?.d.remove();indicator?.remove();corner?.node.remove();}
 return {open,receive,update,close,pauseMicForNote,prepareNavigation};
}
root.BilliardsCueMedia={create,supported};
})(globalThis);
