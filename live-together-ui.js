(function(root){'use strict';
const C=root.BilliardsTogether,N=root.BilliardsTogetherNetwork,M=root.BilliardsTogetherMatch,U=root.BilliardsLiveUI,S=root.BilliardsCuePlayStatus;
let bridge,active,view,dialog,status='',waitForInvite,busy=false,replaying=false,deferred=null,solo=null,preparing=false,editingInvite=false,layoutKey='',aimKey='',page='home',previewing=false;
const leagueCloth=root.BilliardsLeagueCloth;
let lobby,loadingLobby,lobbyLaunchTimeout,loadGeneration=0,renderedLagFaces=null;
const Apa=root.BilliardsApa;
const lobbyLabels={apa8:'APA 8-ball',apa9:'APA 9-ball',eight:'8-ball practice',nine:'9-ball practice',open:'Open table',learning:'Learning Lobby'};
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
 const close=()=>{root.BilliardsTrainerMenu?.close();if(host&&!preparing&&page!=='lobby')home(false);};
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
 renderedLagFaces=Apa?.lagFaces(active?.state()||view?.state)||null;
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
function focusRoomChoice(selector){
 room();
 const choices=dialog.body.querySelector(selector);
 if(!choices)return;
 requestAnimationFrame(()=>{
  choices.scrollIntoView({block:'nearest',inline:'nearest'});
  (choices.querySelector('button:not(:disabled)')||choices).focus({preventScroll:true});
 });
}
const pickBreaker=()=>focusRoomChoice('.cue-apa-first-breaker');
const openRuling=()=>focusRoomChoice('.cue-apa-ruling');
function stopLobby(){
 loadGeneration++;clearTimeout(lobbyLaunchTimeout);lobby?.close();lobby=null;S?.setLobby(null);
}
function populateLevels(select,game,value){
 select.replaceChildren();
 for(let i=1;i<=9;i++)if(Apa.levelValid(game,i)){
  const option=U.node('option','SL '+i);option.value=i;select.append(option);
 }
 select.value=String(Apa.levelValid(game,value)?value:3);
}
function privateApa(){
 stopLobby();page='settings';dialog.actions.replaceChildren();dialog.join.hidden=true;dialog.back.hidden=false;
 const name=input('Your name ',playerName()),type=U.node('select'),a=U.node('select'),b=U.node('select');
 const field=(label,el)=>{const n=U.node('label',label);el.setAttribute('aria-label',label.trim());n.append(el);return n;};
 for(const id of ['eight','nine']){const x=U.node('option',Apa.names[id]);x.value=id;type.append(x);}
 const update=()=>{populateLevels(a,type.value,C.load('localStorage','cue-apa-level-'+type.value)||3);populateLevels(b,type.value,3);};type.onchange=update;update();
 dialog.body.replaceChildren(U.node('h3','Private APA match'),name.group,field('Format ',type),field('Your skill level ',a),field('Guest skill level ',b),
  U.node('p','Enter the players’ APA skill levels. Once both join, the Trainer sets up the lag and gives the winner the break.'),
  U.button('Create APA invite',()=>{
   const snapshot=bridge.checkpoint();if(!snapshot){setStatus('Finish the current shot first.');return;}
   const league=Apa.configure(type.value,[Number(a.value),Number(b.value)],2);
   C.store('localStorage','cue-apa-level-'+type.value,league.levels[0]);saveName(name.field.value);
   void open({host:true,mode:'match',name:name.field.value||'Player 1',capacity:2,snapshot,league});
  }),note());
}
async function showLobby(kind=Apa?'apa8':'eight'){
 if(active||preparing||!N.lobbyEnabled())return;
 stopLobby();page='lobby';
 if(dialog.join)dialog.join.hidden=true;
 if(dialog.back)dialog.back.hidden=false;
 dialog.actions.replaceChildren();dialog.open();
 const body=dialog.body,version=loadGeneration,learning=kind==='learning';
 const profile=input('Display name ',playerName()),pick=U.node('select'),label=U.node('label',learning?'Join as ':'Choose a table ');
 const choices=learning?{student:'Student · looking for an instructor',instructor:'Instructor · looking for a student'}:{...(Apa?{apa8:lobbyLabels.apa8,apa9:lobbyLabels.apa9}:{}),eight:lobbyLabels.eight,nine:lobbyLabels.nine,open:lobbyLabels.open};
 for(const [id,title] of Object.entries(choices)){const option=U.node('option',title);option.value=id;pick.append(option);}
 label.append(pick);
 const levelField=U.node('select'),levelLabel=U.node('label','Your APA skill level ');levelLabel.append(levelField);levelField.setAttribute('aria-label','Your APA skill level');
 function updateLevels(){
  const game=Apa?.queues[pick.value];levelLabel.hidden=!game;if(!game)return;
  populateLevels(levelField,game,C.load('localStorage','cue-apa-level-'+game)||3);
 }
 updateLevels();pick.onchange=updateLevels;
 const hint=U.node('p',learning?'Choose the role you want for this session. Students and instructors are matched one-on-one.':'Choose APA for a handicapped league match, or pick a practice table for Trainer scoring.');
 const privacy=U.node('p','Your display name is visible while you’re waiting.');
 const setup=U.node('div','','cue-lobby-setup');
 setup.append(hint,profile.group,label,levelLabel,privacy);
 const nextStep=U.node('section','','cue-lobby-next');nextStep.hidden=true;
 const roster=U.node('section','','cue-lobby-roster');
 const status=U.node('p');status.setAttribute('role','status');
 const controls=U.node('div','','cue-lobby-actions');
 const join=U.button('Join waiting list',()=>void begin());
 const title=learning?'Learning Lobby':'Game Lobby';
 let state='',start=0,lib;
 body.replaceChildren(U.node('h3',title),setup,join,nextStep,status,roster,controls);
 const kindName=learning?'lesson':'match',requestLabel=learning?'Request lesson':'Request match',acceptLabel=learning?'Accept & start lesson':'Accept & start match';
 profile.field.addEventListener('change',()=>saveName(profile.field.value));
 function draw(data){
  if(version!==loadGeneration||page!=='lobby')return;
  const pending=data.pending,expired=data.expired;
  const ready=data.players.map(p=>[p.id,p.name,p.role,p.level]);
  const key=JSON.stringify([data.online,data.note,pending?.id,pending?.stage,ready,expired]);
  if(key===state)return;state=key;
  const chosen=learning?(pick.value==='student'?'Looking for an instructor':'Looking for a student'):lobbyLabels[pick.value];
  const line=pending?.stage==='received'?pending.peer+' wants to start a '+kindName+'.':pending?.stage==='sent'?'Request sent to '+pending.peer+'.':pending?'Connecting to '+pending.peer+'…':data.online?chosen+' · '+ready.length+' waiting':expired?'Waiting list timed out':'Connecting to the waiting list…';
  let quick={label:'Open waiting list',open:true};
  if(!data.online&&!expired)quick={label:'Reconnect lobby',retry:true};
  else if(pending?.stage==='received')quick={label:acceptLabel,aria:'Accept incoming '+kindName,accept:true};
  else if(!pending&&ready.length===1&&data.online)quick={label:requestLabel,target:ready[0][0],aria:'Request available '+kindName};
  S?.setLobby({title,turn:line,tone:pending?.stage==='received'?'mine':data.online?'waiting':'lost',turnKey:pending?.id,control:quick});
  nextStep.replaceChildren();roster.replaceChildren();controls.replaceChildren();
  status.textContent=data.note||'';
  nextStep.hidden=false;
  nextStep.append(U.node('strong',line));
  if(pending?.stage==='received'){
   nextStep.append(U.node('p',learning?'Accept and the instructor’s table will open automatically.':'Accept to open a private table. APA matches start with a lag for the first break.'));
   const ok=U.button(acceptLabel,()=>lobby?.accept());ok.className='cue-lobby-primary';nextStep.append(ok,U.button('Decline',()=>lobby?.decline()));
  }else if(pending?.stage==='sent'){
   nextStep.append(U.node('p','The other player should tap '+acceptLabel+' on their screen. You don’t need to start it again.'));
   controls.append(U.button('Cancel request',()=>lobby?.decline()));
  }else if(pending)nextStep.append(U.node('p','The private table will open when both devices connect.'));
  else if(data.online){
   nextStep.append(U.node('p',ready.length?'Tap '+requestLabel+' next to a name. The other player accepts on their device.':learning?'Leave this waiting list open, or tap Back to table. You’ll stay available for a '+(pick.value==='student'?'lesson with an instructor':'student')+'.':'Both players need to join the same queue. You can go back to the table while you wait.'));
   for(const [id,name,role,level] of ready){
    const row=U.node('div','','cue-lobby-player'),description=U.node('span',name+(learning?' · '+(role==='student'?'Student':'Instructor'):level?' · SL '+level:''));
    const request=U.button(requestLabel,()=>lobby?.request(id));request.className='cue-lobby-primary';request.setAttribute('aria-label',requestLabel+' with '+name);
    row.append(description,request);roster.append(row);
   }
  }else controls.append(U.button(expired?'Rejoin waiting list':'Reconnect lobby',()=>expired?void begin():lobby?.reconnect()));
  if(!expired)controls.append(U.button('Leave waiting list',()=>void showLobby(kind)));
 }
 async function begin(){
  if(page!=='lobby'||version!==loadGeneration||start)return;
  start=1;join.disabled=true;profile.field.disabled=true;pick.disabled=true;levelField.disabled=true;state='';status.textContent='Connecting to the lobby…';
  saveName(profile.field.value);
  if(!levelLabel.hidden)C.store('localStorage','cue-apa-level-'+Apa.queues[pick.value],Number(levelField.value));
  try{
   loadingLobby ||= import('./cue-play-lobby.mjs').catch(e=>{loadingLobby=null;throw e;});
   lib=await loadingLobby;
   if(version!==loadGeneration)return;
   lobby?.close();
   const session=await lib.open({queue:learning?'learning':pick.value,role:learning?pick.value:'player',level:levelLabel.hidden?undefined:Number(levelField.value),name:profile.field.value,change:draw,async match(found){
    if(version!==loadGeneration||active||preparing)throw Error('Leave the current room before taking another match.');
    const mode=learning?'lesson':'match';
    let snapshot=found.host?bridge.checkpoint():null;
    if(found.host&&!snapshot&&bridge.frame().moving){
     const deadline=Date.now()+22000;
     status.textContent='The match is accepted. Your table will open when this shot finishes.';
     S?.setLobby({title,turn:'Accepted · waiting for this shot',tone:'waiting',control:{label:'Open waiting list',open:true}});
     while(!snapshot&&bridge.frame().moving&&Date.now()<deadline&&version===loadGeneration){
      await new Promise(resolve=>setTimeout(resolve,200));snapshot=bridge.checkpoint();
     }
    }
    if(version!==loadGeneration)return;
    if(found.host&&!snapshot)throw Error('Finish the current shot, then request the match again.');
    if(snapshot)snapshot=lib.rack(snapshot,found.queue);
    lobbyLaunchTimeout=setTimeout(()=>stopLobby(),20000);
    const room=await open({...found,publicRoom:true,mode,capacity:2,snapshot,guest:found.name});
    if(!room){stopLobby();home(false);setStatus('The lobby table could not open. Find a match again.');}
   }});
   if(version!==loadGeneration)session.close();else{lobby=session;join.hidden=true;setup.hidden=true;}
  }catch(e){status.textContent=e.message||'Could not connect to Cue Play. Try again.';join.hidden=false;setup.hidden=false;join.disabled=profile.field.disabled=pick.disabled=levelField.disabled=false;}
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
  if(Apa)body.append(U.button('Private APA match',privateApa));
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
function apaPanel(s,data){
 const a=s.apa,i=s.seats.findIndex(p=>p.id===data.id),mine=s.turn===data.id,ready=data.canLeague&&!bridge.frame().moving;
 const decision=S?.decisionState(s,data.id);
 const section=U.node('section','','cue-apa-match'),score=U.node('ul','','live-scores');
 const change=(kind,value={})=>Promise.resolve(active?.apa(kind,value)).then(sent=>{if(sent===false)setStatus('Waiting for both devices. Try again in a moment.');}).catch(e=>setStatus(e.message||'Could not record the APA action.'));
 const button=(label,kind,value={},on=ready)=>{const b=U.button(label,()=>void change(kind,kind==='timeout'?{...value,at:Date.now()}:value));b.disabled=!on;return b;};
 const details=(label,...items)=>{const d=U.node('details');d.append(U.node('summary',label),...items);return d;};
 const labeled=(label,el)=>{const n=U.node('label',label);n.append(el);return n;};
 const option=(value,label)=>{const e=U.node('option',label);e.value=value;return e;};
 s.seats.forEach((seat,n)=>score.append(U.node('li',seat.name+' · SL '+a.levels[n]+' · '+s.score[n]+' / '+a.targets[n]+(a.groups[n]?' · '+a.groups[n]:''),!decision&&!a.clock&&['break','play'].includes(a.stage)&&seat.id===s.turn?'active':'')));
 if(s.phase==='playing'&&a.stage==='lag'){
  const setup=U.node('div','','cue-apa-first-breaker'),choices=U.node('div','','cue-play-room-actions');
  setup.tabIndex=-1;
  const shooter=s.seats.find(seat=>seat.id===s.turn)?.name;
  if(a.lagPlay){
   const n=s.seats.findIndex(seat=>seat.id===s.turn)+1;
   setup.append(U.node('h4',mine?'Your lag':'Waiting for '+shooter+' to lag'),U.node('p',a.message),
    U.node('p',(mine?'Lag the '+n+'-ball. ':shooter+' lags the '+n+'-ball. ')+'Send it to the far cushion and back. The legal ball closest to the head cushion gets the break.'));
   for(const [n,result] of a.lagPlay.results.entries())if(result)setup.append(U.node('p',s.seats[n].name+' · '+(result.reason||Math.round(result.distance*1000)+' mm from the head rail')));
  }else setup.append(U.node('h4',data.leader?'Choose the first breaker':'Waiting for '+S.matchHost(s)+' to choose the breaker'),
    U.node('p',data.leader?'Tap the player who won the lag. The match starts on both devices.':'Only the host can choose. Your table will start automatically once they do.'));
  if(data.leader)for(const [n,seat] of s.seats.entries())choices.append(button(seat.name+' won the lag','lag',{winner:n}));
  if(data.leader)setup.append(a.lagPlay?details('Record a lag played in person',choices):choices);
  section.append(setup,score);return section;
 }
 if(decision){
  const pending=U.node('div','','cue-apa-ruling'),choices=U.node('div','','cue-play-room-actions');
  pending.tabIndex=-1;
  pending.append(U.node('h4',decision.title),U.node('p',decision.detail));
  if(decision.mine){
   if(decision.kind==='unmarked')choices.append(button('Claim the rack','unmarked',{waive:false}),button('Let their win stand','unmarked',{waive:true}));
   else choices.append(button('Agree with ruling','decide',{agree:true}),button('Decline ruling','decide',{agree:false}));
   pending.append(choices);
   if(!ready)pending.append(U.node('p','Waiting for both devices to be ready.'));
  }
  section.append(pending);
 }
 section.append(score);
 if(!decision)section.append(U.node('p',a.stage==='done'?s.seats[a.winner].name+' wins the match.':a.message,'cue-apa-notice'));
 if(s.phase!=='playing')return section;
 section.append(U.node('p','Rack '+a.rack+' · '+a.innings+' innings'+(a.game==='nine'?' · '+a.dead+' dead points':'')+' · defensive shots '+a.defenses.join(' / ')));
 if(a.matchPoints)section.append(U.node('p','League match points · '+s.seats.map((seat,n)=>seat.name+' '+a.matchPoints[n]).join(' · ')));
 if(a.finished.length){
  const scoresheet=U.node('table','','cue-apa-scoresheet'),head=U.node('tr');
  for(const title of ['Rack','Result',...(a.game==='nine'?['Points','Dead']:[]),'Total innings']){const th=U.node('th',title);th.scope='col';head.append(th);}
  const header=U.node('thead');header.append(head);scoresheet.append(header);
  const rows=U.node('tbody');
  for(const r of a.finished){
   const row=U.node('tr');for(const value of [String(r.rack),(r.winner===null?'':s.seats[r.winner].name+' · ')+r.detail,
     ...(a.game==='nine'?[r.points.join(' – '),String(r.dead)]:[]),String(r.innings)])row.append(U.node('td',value));
   rows.append(row);
  }
  scoresheet.append(rows);section.append(details('Match scoresheet',scoresheet));
 }
 if(a.hand&&['break','play'].includes(a.stage))section.append(U.node('p',a.hand==='kitchen'?'Ball in hand behind the head string.':'Ball in hand anywhere.'));
 if(a.clock){
  const time=U.node('output',Math.max(0,Math.ceil((a.clock.until-Date.now())/1000))+' s');time.id='cue-apa-timeout';time.setAttribute('aria-label','Coaching time-out remaining');
  section.append(time);if(i===a.clock.player)section.append(button('End time-out','end-timeout'));
  return section;
 }
 if(decision)return section;
 if(mine&&['break','play'].includes(a.stage)){
  const row=U.node('div','','cue-play-room-actions'),hand=a.hand;
  if(hand){
   const l=s.snapshot.layout,r=l.ballR,c=l.balls.find(b=>b.id===0),x=U.node('input'),y=U.node('input');
   for(const [field,min,max,val] of [[x,r,hand==='kitchen'?l.tableL*.25-.0001:l.tableL-r,c.x],[y,r,l.tableW-r,c.y]]){
    field.type='range';field.min=String(min);field.max=String(max);field.step='any';field.value=String(val);
   }
   const move=U.button('Place cue ball',()=>{
    const cp=bridge.checkpoint();if(!cp)return;
    const balls=s.snapshot.layout.balls.map(b=>b.id===0?{...b,x:+x.value,y:+y.value}:b);
    const next={...cp,layout:{...s.snapshot.layout,balls,freeAim:cp.layout.freeAim}};
    const issue=Apa.setupProblem(s,next);if(issue){setStatus(issue);return;}
    table(next);setStatus('Cue ball placed.');
   });move.disabled=!ready;
   section.append(details('Place the cue ball',labeled('Along the table ',x),labeled('Across the table ',y),move));
  }
  if(a.game==='eight'&&a.stage==='play'){
   const tableMap=U.node('div','','cue-apa-pocket-map');
   for(const n of [0,2,4,1,3,5]){
    const b=button(Apa.pockets[n],'pocket',{pocket:n});b.setAttribute('aria-pressed',String(a.marker===n));tableMap.append(b);
   }
   section.append(details(a.marker===null?'Mark the 8-ball pocket':'8-ball marker · '+Apa.pockets[a.marker],tableMap,button('Clear pocket marker','pocket',{pocket:null})));
  }
  row.append(button(a.defensive?'Clear defensive mark':'Mark next shot defensive','defense',{marked:!a.defensive}),
   button('Call 1-minute time-out','timeout',{at:Date.now()},ready&&a.timeouts[i]<(a.levels[i]<=3?2:1)));
  const restore=U.button('Restore league layout',()=>table(s.snapshot));restore.disabled=bridge.frame().moving;row.append(restore);section.append(row);
 }
 if(a.stage!=='lag'){
  const ruling=U.node('div','','cue-play-room-actions');
  if(s.apaLast){
   if(!s.apaLast.manual)ruling.append(button('Propose foul on last shot','ruling',{kind:'foul'}));
   if(!s.apaLast.defensiveMarked)ruling.append(button('Propose defensive mark','ruling',{kind:'defensive'}));
  }
  if(['break','play'].includes(a.stage))ruling.append(button('Propose stalemate','ruling',{kind:'stalemate'}));
  if(a.stage==='play'){
   const ball=U.node('select'),rail=U.node('select');
   s.snapshot.layout.balls.filter(b=>b.id>0&&b.active!==false).map(b=>b.id).sort((x,y)=>x-y).forEach(n=>ball.append(option(n,'Ball '+n)));
   for(const name of Apa.railNames)rail.append(option(name,name));
   const frozen=U.button('Propose frozen ball',()=>void change('ruling',{kind:'frozen',ball:Number(ball.value),rail:rail.value}));frozen.disabled=!ready;
   if(ball.options.length)ruling.append(labeled('Object ball ',ball),labeled('Cushion ',rail),frozen);
  }
  if(ruling.childNodes.length)section.append(details('Rulings and scorekeeping',ruling));
 }
 const source=U.node('a','Official APA/CPA rules');source.href='https://rules.poolplayers.com/';source.target='_blank';source.rel='noopener';
 section.append(source);return section;
}
function paint(data){
 const old=view;
 view=data;
 const modern=data.state?.roomUx===1;
 if(previewing&&data.state?.turn===data.id&&old?.state?.turn!==data.id){
  previewing=false;table(data.state.snapshot,{preview:true});
 }
 S?.setTrainer(data);
 const clock=document.getElementById('cue-apa-timeout'),until=data.state?.apa?.clock?.until;
 if(clock&&until)clock.textContent=Math.max(0,Math.ceil((until-Date.now())/1000))+' s';
 const h=api.historyButtons();
 if(h){for(const [id,available] of [['undoShot',h.undo],['redoShot',h.redo]]){
  const button=document.getElementById(id);
  if(button){button.disabled=!available;button.textContent=id==='undoShot'?'Undo Shared Change':'Redo Shared Change';}
 }}
 const s=data.state,meta=data.meta;
 const faces=data.mine?(Apa?.lagFaces(s)||null):null;
 if(faces!==renderedLagFaces&&!replaying&&!deferred&&!bridge.frame().moving){
  renderedLagFaces=faces;root.billiardsTourBridge?.redrawLessonAids();
 }
 leagueCloth?.setMatch(data.mine&&s?.apa&&s.phase==='playing'?'apa':null,s?.apa?Apa.names[s.apa.game]:'');
 if(!s||!data.mine||!active)return;
 root.BilliardsCueGroup?.navigate(active,s);
 if(s.phase==='ended')forget();else retain(active.token,active.nearby);
 if(page!=='room'||editingInvite)return;
 if(data.mine&&s.phase==='playing')S?.setLobby(null);
 const type=s.apa?Apa.names[s.apa.game]:label(s.mode),instructor=s.chair===data.id,mine=s.seats.find(p=>p.id===data.id),turn=s.seats.find(p=>p.id===s.turn);
 const decision=S?.decisionState(s,data.id);
 const line=s.phase==='ended'?type+' ended · table saved':s.phase==='waiting'?`${s.seats.length} of ${s.capacity} seats joined`:(!data.quorum||!data.hostOnline)?'Waiting for players to reconnect':decision?.turn|| (s.apa?.stage==='lag'?(s.apa.lagPlay?'Lag for the first break':'Match not started'):turn?.name+' has '+(s.mode==='lesson'?'table control':'the shot'));
 const body=dialog.body,actions=[];
 if(s.lobbyQueue&&s.seats.length>=2&&lobby)stopLobby();
 const moreSeats=s.mode==='match'&&s.turnRules===1&&s.phase==='playing'&&s.seats.length<s.capacity;
 const showInvite=!s.lobbyQueue&&data.leader&&(s.phase==='waiting'||moreSeats);
 if(showInvite&&!paintShare)paintShare=shareBox(active.token,s.mode,meta.continued,'',true,active.nearby);
 if(showInvite)paintShare.paint(data.network?.primary||data.network?.backup||data.network?.direct?.length?'waiting':'connecting');
 const heading=U.node('div','','cue-play-room-heading');
 heading.append(U.node('h3',s.lobbyQueue?lobbyLabels[s.lobbyQueue]:s.phase==='waiting'&&data.leader?'Share an Invite':type),U.node('p',line,'live-roster-status'));
 const items=[heading,U.node('p','Your seat · '+mine?.name)];
 if(s.apa)items.push(apaPanel(s,data));
 if(s.phase==='waiting'&&data.leader&&s.mode==='match'&&s.seats.length<s.capacity){
  const count=(s.turnRules===1?2:s.capacity)-s.seats.length;
  if(modern)items.push(U.node('p',s.lobbyQueue?'Connecting the other player. The table starts automatically when both devices join.':'Play begins automatically when a friend joins.'));
  else if(count>0)items.push(U.node('p','Start Playing becomes available when '+(count===1?'1 more player joins':count+' more players join')+'.'));
  else items.push(U.node('p','You can start now. Open seats can join after a shot settles.'));
 }
 if(showInvite&&paintShare)items.push(paintShare.box);
 if(!s.apa&&s.mode==='match'&&s.phase==='playing'){
  const scores=U.node('ul','','live-scores');
  s.seats.forEach((seat,i)=>scores.append(U.node('li',seat.name+' · '+s.score[i],seat.id===s.turn?'active':'')));
  items.push(scores);
  if(s.lastOutcome)items.push(U.node('p',s.lastOutcome==='made'?'Legal pot · same player continues.':s.lastOutcome==='foul'?'Foul · turn passed.':'Miss · turn passed.'));
 }
 if(s.phase==='waiting'){
  if(s.lobbyQueue&&s.seats.length<2)actions.push(U.button('Reconnect table',()=>reconnect(true)));
  if(!modern&&s.mode==='match'&&data.leader){
   const start=U.button('Start Playing',()=>{const snapshot=bridge.checkpoint();if(snapshot)active.control({type:'start',snapshot});});
   const required=s.turnRules===1?2:s.capacity;
   start.disabled=!data.can||s.seats.length<required||data.peerCount!==s.seats.length;
   if(start.disabled)start.title=s.seats.length<required?'Waiting for '+(required-s.seats.length)+' more players.':'Waiting for all seated players to connect.';
   actions.push(start);
  }
 }else if(s.phase==='playing'){
  if(modern&&!s.apa&&s.scene?.kind!=='play'){
   const can=active.canEdit()&&!previewing;
   const row=U.node('div','','cue-play-room-actions');
   const share=U.button('Refresh for everyone',refresh),undo=U.button('Undo shared change',()=>historyAction('undo')),redo=U.button('Redo shared change',()=>historyAction('redo'));
   share.disabled=!can;undo.disabled=!can||!s.undo.length;redo.disabled=!can||!s.redo.length;
   row.append(share,undo,redo);items.push(row);
   items.push(U.node('p',previewing?'Local preview · changes are not sent to the group.':s.turn===data.id?'Your edits stay on this device until you refresh or shoot.':'Table controls are locked while another player is up.'));
  }
  if(modern&&!s.apa&&s.scene?.kind!=='play'&&s.turn!==data.id){
   const local=U.button(previewing?'Exit local preview':'Bypass controls · local only',()=>preview(!previewing));
   items.push(local);
  }
  if(!s.apa&&s.scene?.kind==='trainer'&&data.leader){
   const change=U.button('Take group to Billiards Play',()=>{const cp=modern?s.snapshot:bridge.checkpoint();if(cp)void active.go('play',cp).catch(e=>setStatus(e.message));});
   change.disabled=!data.can||!!data.shot;items.push(change);
  }
  if(s.mode==='lesson'&&instructor){
   const give=s.turn===s.chair,other=s.seats.find(p=>p.id!==s.chair),b=U.button(give?'Pass Control':'Take Control',()=>{
    const snapshot=modern?s.snapshot:bridge.checkpoint();if(snapshot)active.lessonControl(give?other.id:s.chair,snapshot);
   });
   b.disabled=!data.quorum||!!data.shot||!other;items.push(b);
  }
  if(!s.apa&&s.mode==='match'&&s.turn===data.id){
   const b=U.button('Pass Turn',()=>active.pass());b.disabled=!active.canShoot();items.push(b);
  }
 }
 const leave=U.button(s.phase==='ended'?'Back to solo table':'Leave',async()=>{
  if(busy)return;
  busy=true;leave.disabled=true;forget();
  try{await active.leave();}finally{active=null;paintShare=null;replaying=false;previewing=false;
  const undo=document.getElementById('undoShot'),redo=document.getElementById('redoShot');
  if(undo)undo.textContent='Undo Last Shot';if(redo)redo.textContent='Redo Last Shot';deferred=null;renderedLagFaces=null;busy=false;S?.setTrainer(null);leagueCloth?.setMatch(null);if(solo){bridge.restore(solo);solo=null;}home(false);dialog.close();}
 });
 const options=U.node('div','','cue-play-room-actions');options.append(leave);items.push(options);
 if(!s.lobbyQueue&&data.leader&&!s.apa&&s.mode==='match'&&s.phase==='waiting'&&s.seats.length===1)options.append(U.button('Invite Settings',()=>{delete body.dataset.livePaint;prepare('match',null,s,active.nearby);}));
 if((!data.quorum||!data.hostOnline)&&s.phase!=='ended')options.append(U.button('Reconnect',()=>reconnect(true)));
 if(data.leader&&s.phase!=='ended'){
  const end=U.button('End for Everyone',()=>{if(!root.confirm('End this '+type.toLowerCase()+' for everyone? The current table will stay saved.'))return;active.control({type:'end'});});
  end.disabled=!data.can||!!data.shot;options.append(end);
 }
 items.push(note());
 // Keep the same QR and controls in place while the heartbeat runs.
 const key=[s.seq,s.phase,data.can,data.canLeague,data.quorum,data.hostOnline,data.peerCount,!!data.shot,previewing,!!s.apa&&bridge.frame().moving].join(':');
 if(body.dataset.livePaint===key)return;
 body.dataset.livePaint=key;body.replaceChildren(...items);dialog.actions.replaceChildren(...actions);
}
async function open(args){
 if(active||preparing)return;
 if(args.host&&!args.snapshot){setStatus('Wait for the shot to finish before hosting.');return;}
 if(args.host&&!args.lobby&&args.name!=='Player 1')saveName(args.name);
 page='room';previewing=false;S?.setLobby(null);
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
 leagueCloth?.mount(()=>root.billiardsTourBridge?.redrawLessonAids());
 S?.mount({takeControl(turn){const s=active?.state(),cp=s?.roomUx?s.snapshot:bridge.checkpoint();if(active&&cp)void active.lessonControl(turn,cp);},
  reconnect:()=>reconnect(true),openRoom:room,openBreaker:pickBreaker,openRuling,openLobby:()=>dialog.open(),
  lobbyAction(a){if(a.accept)lobby?.accept();else if(a.retry)lobby?.reconnect();else if(a.target)lobby?.request(a.target);else dialog.open();},
  refresh,chat:text=>active?.chat(text)});
 addLaunch(target,()=>page==='lobby'?dialog.open():home());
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
  if(view?.state?.apa)paint(view);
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
function shotNotice(){
 const s=active?.state(),a=s?.apa;
 if(!a)return '';
 const decision=S?.decisionState(s,active.id);
 if(decision)return decision.mine?'Tap Make ruling in the Cue Play banner before shooting.':decision.turn+'.';
 if(s.turn!==active.id)return 'Wait for your APA turn.';
 if(a.stage==='lag'&&!a.lagPlay)return 'Record the lag winner in Cue Play first.';
 if(a.stage==='done')return 'The APA match is complete.';
 if(a.stage==='unmarked'||a.ruling)return 'Resolve the scoring decision in Cue Play first.';
 if(a.clock)return 'Coaching time-out is active.';
 if(!active.canShoot())return 'Wait for both players and the table to be ready.';
 return Apa.setupProblem(s,bridge.checkpoint())||'';
}
const api=root.BilliardsTogetherUI={enabled,mount,mountGuest,shareBox,allowTableEdit,shotNotice,leagueActive:()=>!!active?.state()?.apa,
 lagFaces:()=>renderedLagFaces,
 lagActive:()=>{const a=active?.state()?.apa;return a?.stage==='lag'&&!!a.lagPlay;},
 playing:()=>!!active||preparing,allowHostShot:()=>!preparing&&!previewing&&(!active||active.canShoot()&&!shotNotice()),
 historyButtons:()=>{const s=active?.state();if(s?.apa)return {undo:false,redo:false};return s?.roomUx===1&&!previewing?{undo:!!s.undo.length&&active.canEdit(),redo:!!s.redo.length&&active.canEdit()}:null;}
};
})(globalThis);
