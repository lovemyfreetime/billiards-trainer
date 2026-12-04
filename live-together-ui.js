(function(root){'use strict';
const C=root.BilliardsTogether,N=root.BilliardsTogetherNetwork,M=root.BilliardsTogetherMatch,U=root.BilliardsLiveUI,S=root.BilliardsCuePlayStatus;
let bridge,active,view,dialog,status='',waitForInvite,busy=false,replaying=false,deferred=null,solo=null,preparing=false,editingInvite=false,layoutKey='',aimKey='',page='home',previewing=false;
let lobby,loadingLobby,lobbyLaunchTimeout,loadGeneration=0;
const lobbyLabels={eight:'8-ball practice',nine:'9-ball practice',open:'Open table',learning:'Learning Lobby'};
const PROFILE='cue-play-player-name-v1';
const playerName=()=>C.cleanName(C.load('localStorage',PROFILE),'');
function saveName(value){C.store('localStorage',PROFILE,C.cleanName(value,''));}
const RESUME='cue-play-resume-current-tab';
const resumeArea=()=>root.BilliardsBundledAndroid?'localStorage':'sessionStorage';
function retain(token,nearby=false){C.store(resumeArea(),RESUME,{token,nearby,at:Date.now()});}
function forget(){try{root[resumeArea()].removeItem(RESUME);}catch{}}
function reconnect(show=false,force=false){
 if(!active)return;
 if(show&&(!view?.state||!view.quorum||!view.hostOnline))setStatus('Reconnecting…');
 if(show||force||!view?.state||!view.quorum||!view.hostOnline)active.reconnect();
}
const enabled=()=>!!N?.enabled();
const label=k=>k==='lesson'?'Lesson':'Match';
const input=(text,value)=>{const group=U.node('label',text),field=U.node('input');field.maxLength=28;field.value=value;group.append(field);return {group,field};};
function url(token,nearby){return C.inviteLink(token,new URL('./',location.href),nearby?C.nearbyRelay:C.relayTag());}
function shareBox(token,mode,continued=false,game='',showLink=false,nearby=false){
 const href=url(token,nearby),words=C.uiText(mode,continued,game),box=U.node('section','','live-share-box'),actions=U.node('div','','live-share-actions');
 const display=U.node('div','','live-qr-display'),link=U.node('input'),hint=U.node('p','','live-invite-hint');
 link.type='url';link.readOnly=true;link.value=href;link.setAttribute('aria-label','Private invite link');
 display.hidden=true;link.hidden=!showLink;
 const show=U.button('Show QR',()=>{display.hidden=!display.hidden;if(!display.hidden&&!display.firstChild)display.append(U.qr(href));show.textContent=display.hidden?'Show QR':'Hide QR';});
 const copy=async()=>{try{await navigator.clipboard.writeText(words.text+'\n'+href);hint.textContent='Invite copied.';}catch{link.hidden=false;link.select();hint.textContent='Select and copy this invite link.';}};
 const {share,options}=U.shareActions(words.title,words.text,()=>href,hint);
 const copyButton=U.button('Copy Invite',copy);
 actions.append(show,share,copyButton);box.append(U.node('p',words.text),actions,options,display,link,hint);
 if(nearby)box.prepend(U.node('p','Nearby · On the other Android device, open Cue Play and tap Scan nearby invite QR. Both players confirm the matching code.'));
 let state='';
 const paint=s=>{if(s===state)return;state=s;const blocked=['unavailable','connecting','reconnecting'].includes(s);
  show.disabled=share.disabled=copyButton.disabled=blocked;
  hint.textContent=blocked?'Connecting to Cue Play…':s==='relay'||s==='direct'?'Player connected.':'Invite ready.';
 };
 return {box,paint};
}
function trainerPanel(host){
 const target=document.getElementById('savedBody');
 if(!target){const panel=U.panel('Cue Play');return {...panel,close:()=>panel.d.close()};}
 let region=document.getElementById('trainerCuePlay');
 if(!region){region=U.node('div');region.id='trainerCuePlay';region.dataset.btgAllow='1';target.prepend(region);}
 const body=U.node('div','','live-session-body'),actions=U.node('div','','live-footer-actions');
 const close=()=>{root.BilliardsTrainerMenu?.close();if(host&&!preparing)home(false);};
 const back=U.button('← Back',()=>home(false));back.className='cue-play-back';back.setAttribute('aria-label','Back to Cue Play choices');
 const join=U.cuePlayInviteEntry(false,{hostHint:!host,compact:true,canJoin:()=>!preparing&&(!active||active.state()?.phase==='ended')});
 region.replaceChildren(...(host?[back]:[]),body,actions,join,U.button('Back to table',close));
 function open(){
  if(root.BilliardsTrainerMenu)root.BilliardsTrainerMenu.reveal('menuCuePlay');
  else root.addEventListener('billiards:trainer-menu-ready',open,{once:true});
 }
 return {body,actions,open,close,inline:true,join,back};
}
function setStatus(value){status=value;const e=dialog?.body.querySelector('[data-live-note]');if(e)e.textContent=value;}
function note(){const e=U.node('p',status);e.dataset.liveNote='';e.setAttribute('aria-live','polite');return e;}
const layoutID=cp=>JSON.stringify([cp?.layout?.balls,cp?.layout?.annotations,cp?.layout?.tableType,cp?.layout?.tableL,cp?.layout?.tableW]);
function table(cp,{preview=false}={}){
 if(!cp||previewing&&!preview)return;
 if(replaying||bridge.frame().moving){deferred=cp;return;}
 layoutKey=layoutID(cp);bridge.restore(cp);
}
function prepare(mode,saved,replace=null,nearby=false){
 page='settings';editingInvite=!!replace;if(dialog.back)dialog.back.hidden=false;if(dialog.join)dialog.join.hidden=true;
 dialog.actions.replaceChildren();
 const body=dialog.body,name=input('Your name ',replace?.seats[0]?.name||playerName()||saved?.name||(mode==='lesson'?'Instructor':'Player 1'));body.replaceChildren(U.node('h3',replace?'Invite Settings':nearby?'Nearby · Wi-Fi / Bluetooth':mode==='lesson'?'Share an Invite':'Match Settings'),name.group);
 const field=U.node('select'),counter=U.node('label','Players ');
 for(let n=2;n<=C.maxMatchSeats;n++){const x=U.node('option',String(n));x.value=n;field.append(x);}
 field.value=String(replace?.capacity??(saved?.manifest?JSON.parse(saved.manifest.m).capacity||2:2));counter.append(field);
 if(mode==='match')body.append(counter);
 function submit(){
  editingInvite=false;saveName(name.field.value);
  const args={host:true,mode,nearby,name:name.field.value,capacity:mode==='lesson'?2:+field.value,snapshot:saved?.snapshot||bridge.checkpoint(),score:saved?.score,carry:saved?.seats?.map((p,i)=>({id:p.id,score:saved.score?.[i]})),snapshotFromSave:!!saved};
  if(!replace){void open(args);return;}
  page='room';
  if(active?.state()?.phase!=='waiting'||active.state().seats.length!==1){if(view)paint(view);setStatus('Your friends have started joining this invite.');return;}
  const previous=active;active=null;void previous.leave().then(()=>open(args));
 }
 body.append(U.button(replace?'Update Invite':saved?'Create continuation':'Create Invite',submit),note());
 if(replace)dialog.actions.append(U.button('Keep current invite',()=>{page='room';editingInvite=false;delete body.dataset.livePaint;if(view)paint(view);}));
}
function saved(){
 const s=M.recent();
 if(!s?.genesis||!s.manifest)return null;
 try{
  const last=s.list?.at(-1)?.proposal,op=last?JSON.parse(last.m).op:null,meta=JSON.parse(s.manifest.m);
  return {...s,...(s.confirmed||{snapshot:op?.snapshot||JSON.parse(s.genesis.m).snapshot,score:[],phase:op?.type==='end'?'ended':'waiting'}),mode:meta.mode};
 }catch{return null;}
}
function room(){
 page='room';editingInvite=false;delete dialog.body.dataset.livePaint;
 if(dialog.join)dialog.join.hidden=true;
 if(dialog.back)dialog.back.hidden=false;
 if(view?.mine)paint(view);
 else if(active)dialog.body.replaceChildren(U.node('h3','Connecting to the group'),note(),U.button('Reconnect',()=>reconnect(true)),U.button('Cancel',()=>{active.close();active=null;forget();clearTimeout(waitForInvite);home(false);}));
 dialog.open();
}
function stopLobby(){
 loadGeneration++;clearTimeout(lobbyLaunchTimeout);lobby?.close();lobby=null;
}
async function showLobby(kind='eight'){
 if(active||preparing||!N.lobbyEnabled())return;
 stopLobby();page='lobby';
 if(dialog.join)dialog.join.hidden=true;
 if(dialog.back)dialog.back.hidden=false;
 dialog.actions.replaceChildren();dialog.open();
 const body=dialog.body,version=loadGeneration,learning=kind==='learning';
 const profile=input('Display name ',playerName()),pick=U.node('select'),label=U.node('label',learning?'Join as ':'Choose a table ');
 const choices=learning?{student:'Student · looking for an instructor',instructor:'Instructor · looking for a student'}:{eight:lobbyLabels.eight,nine:lobbyLabels.nine,open:lobbyLabels.open};
 for(const [id,title] of Object.entries(choices)){const option=U.node('option',title);option.value=id;pick.append(option);}
 label.append(pick);
 const hint=U.node('p',learning?'Choose the role you want for this session. Students and instructors are matched one-on-one.':'Choose the same table as the person you want to play. Practice tables use Trainer scoring, with the selected rack.');
 const privacy=U.node('p','Your display name is visible while you’re waiting. A private table opens only after both people agree.');
 const roster=U.node('section','','cue-lobby-roster');
 const status=U.node('p');status.setAttribute('role','status');
 const controls=U.node('div','','cue-lobby-actions');
 const join=U.button('Join waiting list',()=>void begin());
 const title=learning?'Learning Lobby':'Game Lobby';
 let state='',start=0,lib;
 body.replaceChildren(U.node('h3',title),hint,profile.group,label,privacy,join,status,roster,controls);
 profile.field.addEventListener('change',()=>saveName(profile.field.value));
 function draw(data){
  if(version!==loadGeneration||page!=='lobby')return;
  const pending=data.pending,expired=data.expired;
  const ready=data.players.map(p=>[p.id,p.name,p.role]);
  const key=JSON.stringify([data.online,data.note,pending?.id,pending?.stage,ready,expired]);
  if(key===state)return;state=key;
  status.textContent=data.note||(!data.online?'Connecting to the lobby…':pending?.stage==='received'?pending.peer+' wants to '+(learning?'practice together.':'play.'):pending?'Waiting for '+pending.peer+' to accept…':ready.length?(ready.length===1?'1 compatible player is waiting.':ready.length+' compatible players are waiting.'):'You’re waiting. No compatible players are here yet.');
  roster.replaceChildren();controls.replaceChildren();
  if(pending){
   if(pending.stage==='received')controls.append(U.button('Accept match',()=>lobby?.accept()),U.button('Decline',()=>lobby?.decline()));
   else if(pending.stage==='sent')controls.append(U.button('Cancel request',()=>lobby?.decline()));
  }else if(data.online){
   for(const [id,name,role] of ready){
    const row=U.node('div','','cue-lobby-player'),description=U.node('span',name+(learning?' · '+(role==='student'?'Student':'Instructor'):''));
    const request=U.button('Request match',()=>lobby?.request(id));request.setAttribute('aria-label','Request match with '+name);
    row.append(description,request);roster.append(row);
   }
  }else controls.append(U.button(expired?'Rejoin waiting list':'Reconnect lobby',()=>expired?void begin():lobby?.reconnect()));
  if(!expired)controls.append(U.button('Leave waiting list',()=>void showLobby(kind)));
 }
 async function begin(){
  if(page!=='lobby'||version!==loadGeneration||start)return;
  start=1;join.disabled=true;profile.field.disabled=true;pick.disabled=true;state='';status.textContent='Connecting to the lobby…';
  saveName(profile.field.value);
  try{
   loadingLobby ||= import('./cue-play-lobby.mjs').catch(e=>{loadingLobby=null;throw e;});
   lib=await loadingLobby;
   if(version!==loadGeneration)return;
   lobby?.close();
   const session=await lib.open({queue:learning?'learning':pick.value,role:learning?pick.value:'player',name:profile.field.value,change:draw,async match(found){
    if(version!==loadGeneration||active||preparing)throw Error('Leave the current room before taking another match.');
    const mode=learning?'lesson':'match',snapshot=found.host?lib.rack(bridge.checkpoint(),found.queue):null;
    if(found.host&&!snapshot)throw Error('Finish the current shot, then request the match again.');
    lobbyLaunchTimeout=setTimeout(()=>stopLobby(),20000);
    const room=await open({...found,publicRoom:true,mode,capacity:2,snapshot,guest:found.name});
    if(!room){stopLobby();home(false);setStatus('The lobby table could not open. Find a match again.');}
   }});
   if(version!==loadGeneration)session.close();else{lobby=session;join.hidden=true;}
  }catch(e){status.textContent=e.message||'Could not connect to Cue Play. Try again.';join.hidden=false;join.disabled=profile.field.disabled=pick.disabled=false;}
  finally{start=0;}
 }
}
function home(show=true){
 if(preparing){if(show)dialog.open();return;}
 stopLobby();page='home';editingInvite=false;dialog.actions.replaceChildren();
 if(dialog.join)dialog.join.hidden=!!active;
 if(dialog.back)dialog.back.hidden=true;
 const body=dialog.body;delete body.dataset.livePaint;
 const profile=input('Player name ',playerName());profile.field.placeholder='Optional';
 profile.field.addEventListener('change',()=>saveName(profile.field.value));
 body.replaceChildren(U.node('h3','Cue Play'),profile.group,U.node('p','Your name is saved on this device for future invites.'));
 if(active){
  body.append(U.button('Return to room',room),U.node('p','You stay in the group when you go back to the table.'));
 }else{
  if(N.lobbyEnabled()){
   const find=U.button('Find a match',()=>void showLobby());find.className='cue-lobby-primary';
   body.append(find,U.button('Learning Lobby',()=>void showLobby('learning')),U.node('h4','Private invites'));
  }
  body.append(U.button('Play with Friends',()=>open({host:true,mode:'match',name:profile.field.value||'Player 1',capacity:2,snapshot:bridge.checkpoint()})),U.button('Start a Lesson',()=>prepare('lesson')));
  if(N.nearby())body.append(U.button('Nearby · Wi-Fi / Bluetooth',()=>prepare('match',null,null,true)));
  const data=saved();
  if(data?.token){
   if(data.phase!=='ended')body.append(U.button('Rejoin '+label(data.mode),()=>open({token:data.token})));
   if(data.snapshot)body.append(U.button('Continue '+label(data.mode),()=>prepare(data.mode,data,null,!!data.nearby)));
  }
  if(!dialog.inline)body.append(U.cuePlayInviteEntry(false,{hostHint:false}));
 }
 body.append(note());if(show)dialog.open();
}
function preview(value){
 if(!active?.state()?.roomUx||previewing===value)return;
 previewing=value;
 if(!value)table(active.state().snapshot,{preview:true});
 if(view)paint(view);
}
function refresh(){
 const cp=bridge.checkpoint();
 if(!cp||previewing||!active?.canEdit())return;
 void Promise.resolve(active.refresh(cp)).catch(e=>setStatus(e.message||'Could not share this table.'));
}
function historyAction(direction){
 if(previewing||!active?.canEdit()||bridge.frame().moving)return;
 void Promise.resolve(active.history(direction)).catch(e=>setStatus(e.message||'Could not restore table history.'));
}
let paintShare;
function paint(data){
 const old=view;
 view=data;
 const modern=data.state?.roomUx===1;
 if(previewing&&data.state?.turn===data.id&&old?.state?.turn!==data.id){
  previewing=false;table(data.state.snapshot,{preview:true});
 }
 S?.setTrainer(data);
 const h=api.historyButtons();
 if(h){for(const [id,available] of [['undoShot',h.undo],['redoShot',h.redo]]){
  const button=document.getElementById(id);
  if(button){button.disabled=!available;button.textContent=id==='undoShot'?'Undo Shared Change':'Redo Shared Change';}
 }}
 const s=data.state,meta=data.meta;
 if(!s||!data.mine||!active)return;
 root.BilliardsCueGroup?.navigate(active,s);
 if(s.phase==='ended')forget();else retain(active.token,active.nearby);
 if(page!=='room'||editingInvite)return;
 const type=label(s.mode),instructor=s.chair===data.id,mine=s.seats.find(p=>p.id===data.id),turn=s.seats.find(p=>p.id===s.turn);
 const line=s.phase==='ended'?type+' ended · table saved':s.phase==='waiting'?`${s.seats.length} of ${s.capacity} seats joined`:(!data.quorum||!data.hostOnline)?'Waiting for players to reconnect':turn?.name+' has '+(s.mode==='lesson'?'table control':'the shot');
 const body=dialog.body,actions=[];
 if(s.lobbyQueue&&s.seats.length>=2&&lobby)stopLobby();
 const moreSeats=s.mode==='match'&&s.turnRules===1&&s.phase==='playing'&&s.seats.length<s.capacity;
 const showInvite=!s.lobbyQueue&&data.leader&&(s.phase==='waiting'||moreSeats);
 if(showInvite&&!paintShare)paintShare=shareBox(active.token,s.mode,meta.continued,'',true,active.nearby);
 if(showInvite)paintShare.paint(data.network?.primary||data.network?.backup||data.network?.direct?.length?'waiting':'connecting');
 const heading=U.node('div','','cue-play-room-heading');
 heading.append(U.node('h3',s.lobbyQueue?lobbyLabels[s.lobbyQueue]:s.phase==='waiting'&&data.leader?'Share an Invite':type),U.node('p',line,'live-roster-status'));
 const items=[heading,U.node('p','Your seat · '+mine?.name)];
 if(s.phase==='waiting'&&data.leader&&s.mode==='match'&&s.seats.length<s.capacity){
  const count=(s.turnRules===1?2:s.capacity)-s.seats.length;
  if(modern)items.push(U.node('p',s.lobbyQueue?'Connecting the other player to your private table…':'Play begins automatically when a friend joins.'));
  else if(count>0)items.push(U.node('p','Start Playing becomes available when '+(count===1?'1 more player joins':count+' more players join')+'.'));
  else items.push(U.node('p','You can start now. Open seats can join after a shot settles.'));
 }
 if(showInvite&&paintShare)items.push(paintShare.box);
 if(s.mode==='match'&&s.phase==='playing'){
  const scores=U.node('ul','','live-scores');
  s.seats.forEach((seat,i)=>scores.append(U.node('li',seat.name+' · '+s.score[i],seat.id===s.turn?'active':'')));
  items.push(scores);
  if(s.lastOutcome)items.push(U.node('p',s.lastOutcome==='made'?'Legal pot · same player continues.':s.lastOutcome==='foul'?'Foul · turn passed.':'Miss · turn passed.'));
 }
 if(s.phase==='waiting'){
  if(!modern&&s.mode==='match'&&data.leader){
   const start=U.button('Start Playing',()=>{const snapshot=bridge.checkpoint();if(snapshot)active.control({type:'start',snapshot});});
   const required=s.turnRules===1?2:s.capacity;
   start.disabled=!data.can||s.seats.length<required||data.peerCount!==s.seats.length;
   if(start.disabled)start.title=s.seats.length<required?'Waiting for '+(required-s.seats.length)+' more players.':'Waiting for all seated players to connect.';
   actions.push(start);
  }
 }else if(s.phase==='playing'){
  if(modern&&s.scene?.kind!=='play'){
   const can=active.canEdit()&&!previewing;
   const row=U.node('div','','cue-play-room-actions');
   const share=U.button('Refresh for everyone',refresh),undo=U.button('Undo shared change',()=>historyAction('undo')),redo=U.button('Redo shared change',()=>historyAction('redo'));
   share.disabled=!can;undo.disabled=!can||!s.undo.length;redo.disabled=!can||!s.redo.length;
   row.append(share,undo,redo);items.push(row);
   items.push(U.node('p',previewing?'Local preview · changes are not sent to the group.':s.turn===data.id?'Your edits stay on this device until you refresh or shoot.':'Table controls are locked while another player is up.'));
  }
  if(modern&&s.scene?.kind!=='play'&&s.turn!==data.id){
   const local=U.button(previewing?'Exit local preview':'Bypass controls · local only',()=>preview(!previewing));
   items.push(local);
  }
  if(s.scene?.kind==='trainer'&&data.leader){
   const change=U.button('Take group to Billiards Play',()=>{const cp=modern?s.snapshot:bridge.checkpoint();if(cp)void active.go('play',cp).catch(e=>setStatus(e.message));});
   change.disabled=!data.can||!!data.shot;items.push(change);
  }
  if(s.mode==='lesson'&&instructor){
   const give=s.turn===s.chair,other=s.seats.find(p=>p.id!==s.chair),b=U.button(give?'Pass Control':'Take Control',()=>{
    const snapshot=modern?s.snapshot:bridge.checkpoint();if(snapshot)active.lessonControl(give?other.id:s.chair,snapshot);
   });
   b.disabled=!data.quorum||!!data.shot||!other;items.push(b);
  }
  if(s.mode==='match'&&s.turn===data.id){
   const b=U.button('Pass Turn',()=>active.pass());b.disabled=!active.canShoot();items.push(b);
  }
 }
 const leave=U.button(s.phase==='ended'?'Back to solo table':'Leave',async()=>{
  if(busy)return;
  busy=true;leave.disabled=true;forget();
  try{await active.leave();}finally{active=null;paintShare=null;replaying=false;previewing=false;
  const undo=document.getElementById('undoShot'),redo=document.getElementById('redoShot');
  if(undo)undo.textContent='Undo Last Shot';if(redo)redo.textContent='Redo Last Shot';deferred=null;busy=false;S?.setTrainer(null);if(solo){bridge.restore(solo);solo=null;}home(false);dialog.close();}
 });
 const options=U.node('div','','cue-play-room-actions');options.append(leave);items.push(options);
 if(!s.lobbyQueue&&data.leader&&s.mode==='match'&&s.phase==='waiting'&&s.seats.length===1)options.append(U.button('Invite Settings',()=>{delete body.dataset.livePaint;prepare('match',null,s,active.nearby);}));
 if((!data.quorum||!data.hostOnline)&&s.phase!=='ended')options.append(U.button('Reconnect',()=>reconnect(true)));
 if(data.leader&&s.phase!=='ended'){
  const end=U.button('End for Everyone',()=>{if(!root.confirm('End this '+type.toLowerCase()+' for everyone? The current table will stay saved.'))return;active.control({type:'end'});});
  end.disabled=!data.can||!!data.shot;options.append(end);
 }
 items.push(note());
 // Keep the same QR and controls in place while the heartbeat runs.
 const key=[s.seq,s.phase,data.can,data.quorum,data.hostOnline,data.peerCount,!!data.shot,previewing].join(':');
 if(body.dataset.livePaint===key)return;
 body.dataset.livePaint=key;body.replaceChildren(...items);dialog.actions.replaceChildren(...actions);
}
async function open(args){
 if(active||preparing)return;
 if(args.host&&!args.snapshot){setStatus('Wait for the shot to finish before hosting.');return;}
 if(args.host&&!args.lobby&&args.name!=='Player 1')saveName(args.name);
 page='room';previewing=false;
 if(dialog.join)dialog.join.hidden=true;
 if(dialog.back)dialog.back.hidden=false;
 preparing=true;editingInvite=false;dialog.actions.replaceChildren();solo=bridge.checkpoint();paintShare=null;view=null;delete dialog.body.dataset.livePaint;
 const cancel=()=>{forget();active?.close();active=null;preparing=false;clearTimeout(waitForInvite);home(false);dialog.close();};
 dialog.body.replaceChildren(...(args.host?[U.node('h3',args.lobby?lobbyLabels[args.lobby.queue]:'Share an Invite')]:[]),note(),U.button('Reconnect',()=>reconnect(true)),U.button('Cancel',cancel));setStatus(args.lobby?'Opening your private table…':args.host?'Preparing your invitation…':'Opening your invitation…');if(!args.quiet)dialog.open();
 if(args.token)retain(args.token,args.nearby||M.recent()?.token===args.token&&M.recent().nearby);
 try{
  active=await M.open({...args,guest:args.guest||playerName()||undefined,autoJoin:true,change:paint,status:setStatus,table,aim:bridge.aim,animate(stroke,{before}){
   if(previewing)return;
   if(before)table(before);
   replaying=!!bridge.shoot(stroke);
  },
   play(){forget();const to=new URL('live-join.html',location.href),tag=C.relayTag();to.hash='together='+args.token+(tag?'.'+tag:'');location.replace(to.href);},
   preview(meta){
    clearTimeout(waitForInvite);
    if(args.host||args.quiet)return;
    setStatus(args.lobby?'Connecting to your lobby match…':meta.name+' invited you. Connecting automatically…');
   },
   joined(){clearTimeout(waitForInvite);setStatus('Connected.');}
  });
  if(!preparing){active.close();active=null;return;}
  if(args.host)setStatus('');
  else if(!active.mine()&&!active.meta())waitForInvite=setTimeout(()=>{if(active&&!active.mine())setStatus('Waiting for the host. Cue Play will keep trying while this page is open.');},12000);
  if(view)paint(view);
  return active;
 }catch(e){forget();setStatus(e.message||'Could not open this session.');}
 finally{preparing=false;}
}
function addLaunch(target,open){
 const launch=U.button('Cue Play',open);launch.id='trainerLiveTogether';
 launch.dataset.cuePlayLaunch='';
 launch.setAttribute('aria-label','Open Cue Play');launch.setAttribute('aria-controls','trainerCuePlay');launch.className='trainer-live-launch';target.append(launch);
 const place=()=>{if(root.BilliardsCueArtwork){launch.innerHTML=root.BilliardsCueArtwork();launch.classList.add('cue-play-icon-only');}launch.title='Cue Play';document.getElementById('workspaceTopActions')?.prepend(launch);};
 if(document.readyState==='loading')addEventListener('DOMContentLoaded',place,{once:true});else place();
}
function mountGuest(target){
 if(!target||enabled()||document.querySelector('.trainer-live-launch'))return;
 const guest=trainerPanel(false);
 if(!guest.inline)guest.body.append(U.cuePlayInviteEntry());
 addLaunch(target,()=>guest.open());
}
function mount(adapter,target){
 if(!target||!enabled())return;
 bridge=adapter;dialog=trainerPanel(true);home(false);
 S?.mount({takeControl(turn){const s=active?.state(),cp=s?.roomUx?s.snapshot:bridge.checkpoint();if(active&&cp)void active.lessonControl(turn,cp);},
  reconnect:()=>reconnect(true),openRoom:room,refresh,chat:text=>active?.chat(text)});
 addLaunch(target,()=>home());
 const blocked='#canvas,#table3DCanvas,#markerRailControls,#scoreBoard,#pocketTray,#bottomSpeedControls,#bottomSpin1,#bottomSpin2,#cuePopup,#layoutQuickLoad,#rackSection,#workspaceBalls,#workspaceClearBalls,#table3DRackToggle,#table3DShotOrder,#table3DLock,#phoneAimRail,#aimControls,#aimControls2,#phoneSpeedRail,#phoneTip1,#phoneTip2,#workspaceAimTools';
 const blockedControl='input,select,button,textarea,canvas,label,[role=slider],[role=button]';
 for(const type of ['pointerdown','click','input','change','keydown','wheel']){
  document.addEventListener(type,e=>{
   const s=active?.state(),el=e.target;
   if(s?.roomUx!==1||s.phase==='ended'||s.scene?.kind==='play'||!el?.closest||el.closest('#trainerCuePlay,.cue-play-session,[data-btg-allow]'))return;
   if(allowTableEdit())return;
   if(type==='keydown'&&e.key==='Tab')return;
   const control=el.closest(blockedControl);
   if(control&&(el.closest(blocked)||el.closest('#panel')&&!el.closest('.sectionToggle,summary,#menuHeaderActions'))){
    if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();
   }
  },{capture:true,passive:false});
 }
 document.addEventListener('click',e=>{
  const button=e.target?.closest?.('#undoShot,#redoShot');
  if(!button||active?.state()?.roomUx!==1||previewing)return;
  e.preventDefault();e.stopImmediatePropagation();historyAction(button.id==='undoShot'?'undo':'redo');
 },true);
 const shareTimer=setInterval(()=>{
  const s=active?.state();
  if(!s||s.mode!=='lesson'||s.roomUx===1||replaying||deferred||!active.canShoot())return;
  const cp=bridge.checkpoint();if(!cp)return;
  const next=layoutID(cp);
  if(next!==layoutKey){layoutKey=next;void active.lessonLayout(cp);return;}
  const a=bridge.frame().aim,stroke={...a,speed:cp.state.speed,follow:cp.state.follow,spin:cp.state.sideSpin},key=JSON.stringify(stroke);
  if(key!==aimKey){aimKey=key;active.aim(stroke);}
 },690);
 addEventListener('billiards:shot-start',e=>{if(active&&!replaying&&active.canShoot())void active.shotStart(e.detail,bridge.checkpoint());});
 addEventListener('billiards:shot-complete',e=>{
  if(!active)return;
  if(replaying)replaying=false;
  else if(active.state()?.turn===active.id){const cp=bridge.checkpoint();if(cp)void active.shotEnd(cp,e.detail?.removed,e.detail?.cuePlayReport);}
  if(deferred){const cp=deferred;deferred=null;table(cp);}
 });
 addEventListener('pagehide',e=>{stopLobby();if(!e.persisted){clearInterval(shareTimer);active?.close();}});
 addEventListener('pageshow',e=>{if(e.persisted){if(page==='lobby')home(false);reconnect(false,true);}});
 addEventListener('online',()=>reconnect(false,true));
 let hiddenAt=0;
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=Date.now();else{reconnect(false,hiddenAt>0&&Date.now()-hiddenAt>8000);hiddenAt=0;}});
 const token=location.hash.startsWith('#invite=')&&C.readInvite(location.hash);
 if(token){const field=dialog.join?.querySelector('[data-cue-play-invite-link]');if(field)field.value=new URL(location.href).href;const nearby=location.hash.split('.')[1]===C.nearbyRelay;retain(token,nearby);history.replaceState(history.state,'',location.pathname+location.search);void open({token,nearby});}
 else if(root.BilliardsCuePlayEntry?.takeHostLaunch())home();
 else if(!location.hash){
  const pending=C.load(resumeArea(),RESUME),saved=M.recent();
  if(C.fmt(pending?.token)&&Date.now()-pending.at<C.retain){
   if(saved?.token!==pending.token||saved.confirmed?.phase!=='ended')void open({token:pending.token,nearby:pending.nearby,quiet:saved?.token===pending.token&&saved.accepted});
   else forget();
  }else if(new URL(location.href).searchParams.has('cueLobby'))home();
 }
}
function allowTableEdit(){
 const s=active?.state();
 return s?.roomUx!==1||s.phase==='ended'||previewing||s.phase==='playing'&&s.turn===active.id;
}
const api=root.BilliardsTogetherUI={enabled,mount,mountGuest,shareBox,allowTableEdit,playing:()=>!!active||preparing,allowHostShot:()=>!preparing&&!previewing&&(!active||active.canShoot()),historyButtons:()=>{const s=active?.state();return s?.roomUx===1&&!previewing?{undo:!!s.undo.length&&active.canEdit(),redo:!!s.redo.length&&active.canEdit()}:null;}};
})(globalThis);
