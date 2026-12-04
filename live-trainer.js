(function(root){'use strict';
const {node,button,panel,shareBox,hostSetup}=root.BilliardsLiveUI,L=root.BilliardsLive,H=root.BilliardsHandoff;
let ui,integration,room,launch;
function tell(text){if(room)room.note.textContent=text;}
function canAct(r){return !r||!r.handing&&!r.fenced&&!r.committing&&(!r.armed||r.peer.directAge()<4600);}
function checkpoints(r,data){
 if(data.moving||r.fenced||r.handing||r.restoring)return;
 const file=integration.checkpoint();
 if(!file)return;
 const signature=JSON.stringify([file,r.mode,r.rev,r.turn,r.score]);
 if(signature!==r.checkpointSignature){
  r.checkpointSignature=signature;
  r.cp={v:1,room:r.id,seq:++r.seq,rev:r.rev,mode:r.mode,turn:r.turn,score:[...r.score],file};
  H.remember(r.cp,'host');
 }
 if(!r.standby||!r.peer.direct()||r.sending||r.acked>=r.cp.seq||Date.now()-r.lastSent<330)return;
 const cp=r.cp;r.sending=true;r.lastSent=Date.now();
 H.pack(cp).then(payload=>{
  if(room===r&&r.peer.direct())return r.peer.sendDirect({kind:'checkpoint',payload});
 }).catch(()=>{}).finally(()=>{r.sending=false;});
}
function frame(force=false){
 const r=room;if(!r||r.handing||r.fenced)return;
 const data=integration.frame();
 if(!data)return;
 const signature=JSON.stringify([data,r.turn,r.score,r.rev]);
 if(force||signature!==r.last||r.standby&&r.acked<r.cp?.seq){checkpoints(r,data);}
 // Once backed up, announce a completed turn only after the successor saves it.
 if(r.committing)return;
 if(!r.peer.connected())return;
 if(!force&&signature===r.last)return;
 r.last=signature;
 const message={kind:'table',room:r.id,data,mode:r.mode,turn:r.turn,score:r.score,revision:r.rev,serial:++r.serial};
 r.peer.send(message).catch(()=>{});
}
function closeRoom(r){
 if(!r)return;
 if(room===r){room=null;launch.textContent='Live Session';}
 clearInterval(r.timer);clearInterval(r.heartbeat);r.peer.close();
}
function end(){
 const r=room;if(!r)return;
 H.forgetRoute(r.id);r.handing=true;room=null;launch.textContent='Live Session';
 if(r.peer.connected())r.peer.send({kind:'ended'}).catch(()=>{}).finally(()=>closeRoom(r));else closeRoom(r);
}
function open(){
 if(!ui)ui=panel('Live Session');
 ui.body.replaceChildren();
 if(room)ui.body.append(room.box);
 else{
  const entry=H.rejoin(),saved=H.saved();
  if(entry&&(entry.seat==='guest'||entry.alternate||saved?.cp.room===entry.room&&entry.current.relay===L.hostEndpoint()?.href)){
   ui.body.append(button('Rejoin Live Session',()=>{
    if(entry.alternate||entry.seat==='guest'){
     const route=entry.alternate||entry.current;location.assign(L.invite(route.token,location.href,route.relay));return;
    }
    resume({...saved,sameRoom:entry.current});
   }));
  }
  if(!L.available())hostSetup(ui.body);
  else{
   ui.body.append(node('p','Use your own relay to share this table. Your guest joins by link or QR.'),button('Start Lesson',()=>start('lesson')),button('Start Casual Match',()=>start('match')));
   if(saved)ui.body.append(button('Resume Saved Live Session',()=>resume(saved)));
  }
 }
 ui.open();
}
function resume(saved){
 if(room||!L.available()||!saved)return;
 try{
  const state=H.adopt(saved.cp,saved.seat);
  integration.restore(saved.cp.file);
  if(!ui)ui=panel('Live Session');
  const next=H.route(saved.alternate),same=H.route(saved.sameRoom),own=L.hostEndpoint()?.href;
  if((next&&next.relay!==own)||(same&&same.relay!==own))throw Error('This device’s relay changed.');
  start(state.mode,{...state,savedRoom:saved.cp.room,seq:saved.cp.seq,
   connection:same||next&&{relay:next.relay,token:next.token,reservedGuest:next.claim}});
 }catch(e){
  if(!ui)ui=panel('Live Session');
  ui.body.replaceChildren(node('p','The live table could not be restored. Your saved copy is still on this device.'));
  ui.open();
 }
}
async function handOff(){
 const r=room;
 if(!r||!canAct(r)||!r.peer.direct()||integration.frame()?.moving)return;
 frame(true);
 if(!r.armed||r.acked!==r.cp?.seq){tell('Saving this table to the other phone. Try again in a moment.');return;}
 r.handing=true;refresh();tell('Handing the saved table to the other phone…');
 try{
  await r.peer.sendDirect({kind:'host-leaving',room:r.id,seq:r.acked});
  setTimeout(()=>{if(room===r){closeRoom(r);open();}},1800);
 }catch{
  r.handing=false;refresh();tell('The direct connection was interrupted. The game is saved.');
 }
}
function refresh(){
 const r=room;if(!r)return;
 r.pass.disabled=!canAct(r);
 r.leave.hidden=!r.armed;
 r.stepOut.hidden=!!r.armed;
 r.leave.disabled=!canAct(r)||!r.peer.direct()||r.acked!==r.cp?.seq||!!integration.frame()?.moving;
}
function start(mode,prior=null){
 if(room||!L.available())return;
 let share;
 const peer=L.pair({role:'host',...prior?.connection,status(s){
  share.paint(s);
  if(s==='relay'||s==='direct')frame(true);
  refresh();
 },directLost(){
  if(room?.peer!==peer||!room.armed)return;
  room.fenced=true;refresh();tell('Player disconnected. The table is saved. They can rejoin their seat.');
 },rejoined(){
  const r=room;if(r?.peer!==peer)return;
  r.fenced=false;r.standby=false;r.armed=false;r.acked=0;r.lastSent=0;
  H.rememberRoute(r.id,'host',peer);
  tell('Player rejoined. The table, score, and turn are unchanged.');
 },message(msg,via){
  const r=room;if(!r||r.peer!==peer)return;
  if(via.direct&&msg?.kind==='standby'){
   const alternate=msg.canHost===true?H.route(msg.returnTo):null;
   const canTakeOver=!!alternate&&H.rememberRoute(r.id,'host',peer,alternate);
   const wasReady=r.standby&&r.canTakeOver===canTakeOver;
   r.standby=true;r.canTakeOver=canTakeOver;
   if(!wasReady){r.acked=0;r.armed=false;frame(true);}return;
  }
  if(via.direct&&msg?.kind==='checkpoint-ack'&&msg.room===r.id&&Number.isSafeInteger(msg.seq)&&msg.seq<=r.cp?.seq&&msg.seq>r.acked&&r.standby){
   r.acked=msg.seq;r.armed=r.canTakeOver;
   if(r.committing&&r.acked===r.cp.seq){r.committing=false;if(r.commitNote)tell(r.commitNote);frame(true);}
   refresh();return;
  }
  if(via.direct&&msg?.kind==='handoff-received'&&msg.room===r.id&&msg.seq===r.acked&&r.handing){closeRoom(r);open();return;}
  if(msg?.kind==='hello'){frame(true);return;}
  if(msg?.kind==='aim'||msg?.kind==='shoot'){
   const shot=msg.shot;
   if(!canAct(r)||r.turn!=='guest'||msg.revision!==r.rev||!validShot(shot)||integration.frame()?.moving){
    if(msg.kind==='shoot')peer.send({kind:'error',message:'The table is not ready for that shot.'}).catch(()=>{});return;
   }
   if(msg.kind==='aim'){integration.aim(shot);return;}
   if(!integration.shoot(shot)){peer.send({kind:'error',message:'The cue can’t make that shot.'}).catch(()=>{});return;}
   r.rev++;frame(true);
  }
 }});
 const box=node('section'),note=node('p',prior?'Table and score restored · '+prior.score.join(' – '):mode==='lesson'?'You control the table. Pass control when the student is ready.':'You break. Players alternate shots and earn one point per object ball.');
 const pass=button(mode==='lesson'?'Pass / Take Control':'Return Turn to Host',()=>{
  const r=room;if(!r||!canAct(r)||!r.peer.connected()||integration.frame()?.moving)return;
  r.turn=r.mode==='lesson'&&r.turn==='host'?'guest':'host';r.rev++;
  const note=r.turn==='host'?'You control the table.':'Guest controls the table.';
  if(r.armed){r.committing=true;r.commitNote=note;}else tell(note);
  frame(true);refresh();
 });
 const leave=button('Leave & hand off',handOff);leave.hidden=true;
 const stepOut=button('Leave Session',()=>{closeRoom(room);open();});
 share=shareBox(peer,mode==='lesson'?'Join my Billiards Trainer lesson':'Join my Billiards Trainer match');
 box.append(note,share.box,pass,stepOut,leave,button('End Session',()=>{end();open();}));
 room={peer,box,note,pass,leave,stepOut,id:prior?.savedRoom||L.random(12),seq:prior?.seq||0,mode,turn:prior?.turn||'host',rev:prior?.rev||1,
  serial:0,score:prior?.score||[0,0],last:null,acked:0,lastSent:0,
  timer:setInterval(()=>{frame();refresh();},115),
  heartbeat:setInterval(()=>{
   if(room?.peer===peer&&peer.connected())peer.send({kind:'host-alive',paused:!canAct(room)}).catch(()=>{});
  },1600)};
 // A restored game is already running, so keep the table unobstructed.
 ui.body.replaceChildren(box);
 H.rememberRoute(room.id,'host',peer);
 launch.textContent=mode==='lesson'?'Live Lesson':'Live Match';
 peer.start();frame(true);refresh();
}
function validShot(v){return !!v&&['x','y','speed','follow','spin'].every(k=>typeof v[k]==='number'&&Number.isFinite(v[k]))
 &&v.x>=0&&v.x<=1&&v.y>=0&&v.y<=1&&v.speed>0&&v.speed<=7&&Math.abs(v.follow)<=1&&Math.abs(v.spin)<=1;}
function complete(detail){
 const r=room;if(!r)return;
 if(r.mode==='match'){
  r.score[r.turn==='host'?0:1]+=(detail?.removed||[]).filter(id=>Number.isInteger(id)&&id>0).length;
  r.turn=r.turn==='host'&&r.peer.connected()?'guest':'host';
  r.commitNote=(r.turn==='host'?'Your shot':'Guest’s shot')+' · '+r.score.join(' – ');
 }
 if(r.armed)r.committing=true;
 else if(r.mode==='match')tell(r.commitNote);
 r.rev++;frame(true);refresh();
}
function mount(adapter,target){
 if(integration||!target)return;integration=adapter;
 launch=button('Live Session',open);launch.className='trainer-live-launch';target.append(launch);
 root.addEventListener('billiards:shot-complete',e=>complete(e.detail));
 root.addEventListener('pagehide',()=>closeRoom(room));
 root.addEventListener('pageshow',e=>{if(e.persisted&&H.rejoin())location.reload();});
 if(new URLSearchParams(location.search).get('liveResume')==='1'){
  const u=new URL(location.href);u.searchParams.delete('liveResume');history.replaceState(null,'',u.href);
  setTimeout(()=>resume(H.take()),0);
 }
}
root.BilliardsLiveTrainer={mount,allowHostShot:()=>!room||canAct(room)&&room.turn==='host'};
})(globalThis);
