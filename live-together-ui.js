(function(root){'use strict';
const C=root.BilliardsTogether,N=root.BilliardsTogetherNetwork,M=root.BilliardsTogetherMatch,U=root.BilliardsLiveUI,S=root.BilliardsCuePlayStatus;
let bridge,active,view,dialog,status='',waitForInvite,busy=false,replaying=false,deferred=null,solo=null,preparing=false,editingInvite=false,layoutKey='',aimKey='';
const RESUME='cue-play-resume-current-tab';
const resumeArea=()=>root.BilliardsBundledAndroid?'localStorage':'sessionStorage';
function retain(token,nearby=false){C.store(resumeArea(),RESUME,{token,nearby,at:Date.now()});}
function forget(){try{root[resumeArea()].removeItem(RESUME);}catch{}}
function reconnect(show=false,force=false){
 if(!active)return;
 if(show&&(!view?.state||!view.quorum))setStatus('Reconnecting…');
 if(show||force||!view?.state||!view.quorum)active.reconnect();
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
 const close=()=>root.BilliardsTrainerMenu?.close();
 const join=U.cuePlayInviteEntry(false,{hostHint:!host,compact:true,canJoin:()=>!preparing&&(!active||active.state()?.phase==='ended')});
 region.replaceChildren(body,actions,join,U.button('Back to table',close));
 function open(){
  if(root.BilliardsTrainerMenu)root.BilliardsTrainerMenu.reveal('menuCuePlay');
  else root.addEventListener('billiards:trainer-menu-ready',open,{once:true});
 }
 return {body,actions,open,close,inline:true};
}
function setStatus(value){status=value;const e=dialog?.body.querySelector('[data-live-note]');if(e)e.textContent=value;}
function note(){const e=U.node('p',status);e.dataset.liveNote='';e.setAttribute('aria-live','polite');return e;}
const layoutID=cp=>JSON.stringify([cp?.layout?.balls,cp?.layout?.annotations,cp?.layout?.tableType,cp?.layout?.tableL,cp?.layout?.tableW]);
function table(cp){
 if(!cp)return;
 if(replaying||bridge.frame().moving){deferred=cp;return;}
 layoutKey=layoutID(cp);bridge.restore(cp);
}
function prepare(mode,saved,replace=null,nearby=false){
 editingInvite=!!replace;
 dialog.actions.replaceChildren();
 const body=dialog.body,name=input('Your name ',replace?.seats[0]?.name||saved?.name|| (mode==='lesson'?'Instructor':'Player 1'));body.replaceChildren(U.node('h3',replace?'Invite Settings':nearby?'Nearby · Wi-Fi / Bluetooth':mode==='lesson'?'Share an Invite':'Match Settings'),name.group);
 const field=U.node('select'),counter=U.node('label','Players ');
 for(let n=2;n<=C.maxMatchSeats;n++){const x=U.node('option',String(n));x.value=n;field.append(x);}
 field.value=String(replace?.capacity??(saved?.manifest?JSON.parse(saved.manifest.m).capacity||2:2));counter.append(field);
 if(mode==='match')body.append(counter);
 function submit(){
  editingInvite=false;
  const args={host:true,mode,nearby,name:name.field.value,capacity:mode==='lesson'?2:+field.value,snapshot:saved?.snapshot||bridge.checkpoint(),score:saved?.score,carry:saved?.seats?.map((p,i)=>({id:p.id,score:saved.score?.[i]})),snapshotFromSave:!!saved};
  if(!replace){void open(args);return;}
  if(active?.state()?.phase!=='waiting'||active.state().seats.length!==1){if(view)paint(view);setStatus('Your friends have started joining this invite.');return;}
  const previous=active;active=null;void previous.leave().then(()=>open(args));
 }
 body.append(U.button(replace?'Update Invite':saved?'Create continuation':'Create Invite',submit),note());
 if(replace)dialog.actions.append(U.button('Keep current invite',()=>{editingInvite=false;delete body.dataset.livePaint;if(view)paint(view);}));
}
function saved(){
 const s=M.recent();
 if(!s?.genesis||!s.manifest)return null;
 try{
  const last=s.list?.at(-1)?.proposal,op=last?JSON.parse(last.m).op:null,meta=JSON.parse(s.manifest.m);
  return {...s,...(s.confirmed||{snapshot:op?.snapshot||JSON.parse(s.genesis.m).snapshot,score:[],phase:op?.type==='end'?'ended':'waiting'}),mode:meta.mode};
 }catch{return null;}
}
function home(show=true){
 if(active||preparing){dialog.open();return;}
 view=null;status='';dialog.actions.replaceChildren();
 const body=dialog.body;body.replaceChildren(U.node('h3','Host a session'),U.node('p','Start a match or lesson, then share its link or QR. Keep this table open while guests join.'),U.button('Play with Friends',()=>open({host:true,mode:'match',name:'Player 1',capacity:2,snapshot:bridge.checkpoint()})),U.button('Start a Lesson',()=>prepare('lesson')));
 if(N.nearby())body.append(U.button('Nearby · Wi-Fi / Bluetooth',()=>prepare('match',null,null,true)));
 const data=saved();
 if(data?.token){
  if(data.phase!=='ended')body.append(U.button('Rejoin '+label(data.mode),()=>open({token:data.token})));
  if(data.snapshot)body.append(U.button('Continue '+label(data.mode),()=>prepare(data.mode,data,null,!!data.nearby)));
 }
 if(!dialog.inline)body.append(U.button('Join with a Link',()=>{dialog.body.replaceChildren(U.cuePlayInviteEntry(false,{hostHint:false}));}));
 body.append(note());if(show)dialog.open();
}
let paintShare;
function paint(data){
 view=data;S?.setTrainer(data);
 const s=data.state,meta=data.meta;
 if(!s||!data.mine||!active||editingInvite)return;
 root.BilliardsCueGroup?.navigate(active,s);
 if(s.phase==='ended')forget();else retain(active.token,active.nearby);
 const type=label(s.mode),instructor=s.chair===data.id,mine=s.seats.find(p=>p.id===data.id),turn=s.seats.find(p=>p.id===s.turn);
 const line=s.phase==='ended'?type+' ended · table saved':s.phase==='waiting'?`${s.seats.length} of ${s.capacity} seats joined`:!data.quorum?'Waiting for players to reconnect':turn?.name+' has '+(s.mode==='lesson'?'table control':'the shot');
 const body=dialog.body,actions=[];
 const moreSeats=s.mode==='match'&&s.turnRules===1&&s.phase==='playing'&&s.seats.length<s.capacity;
 const showInvite=data.leader&&(s.phase==='waiting'||moreSeats);
 if(showInvite&&!paintShare)paintShare=shareBox(active.token,s.mode,meta.continued,'',true,active.nearby);
 if(showInvite)paintShare.paint(data.network?.primary||data.network?.backup||data.network?.direct?.length?'waiting':'connecting');
 const heading=U.node('div','','cue-play-room-heading');
 heading.append(U.node('h3',s.phase==='waiting'&&data.leader?'Share an Invite':type),U.node('p',line,'live-roster-status'));
 const items=[heading,U.node('p','Your seat · '+mine?.name)];
 if(s.phase==='waiting'&&data.leader&&s.mode==='match'&&s.seats.length<s.capacity){
  const count=(s.turnRules===1?2:s.capacity)-s.seats.length;
  if(count>0)items.push(U.node('p','Start Playing becomes available when '+(count===1?'1 more player joins':count+' more players join')+'.'));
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
  if(s.mode==='match'&&data.leader){
   const start=U.button('Start Playing',()=>{const snapshot=bridge.checkpoint();if(snapshot)active.control({type:'start',snapshot});});
   const required=s.turnRules===1?2:s.capacity;
   start.disabled=!data.can||s.seats.length<required||data.peerCount!==s.seats.length;
   if(start.disabled)start.title=s.seats.length<required?'Waiting for '+(required-s.seats.length)+' more players.':'Waiting for all seated players to connect.';
   actions.push(start);
  }
 }else if(s.phase==='playing'){
  if(s.scene?.kind==='trainer'&&data.leader){
   const change=U.button('Take group to Billiards Play',()=>{const cp=bridge.checkpoint();if(cp)void active.go('play',cp).catch(e=>setStatus(e.message));});
   change.disabled=!data.can||!!data.shot;items.push(change);
  }
  if(s.mode==='lesson'&&instructor){
   const give=s.turn===s.chair,other=s.seats.find(p=>p.id!==s.chair),b=U.button(give?'Pass Control':'Take Control',()=>{
    const snapshot=bridge.checkpoint();if(snapshot)active.lessonControl(give?other.id:s.chair,snapshot);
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
  try{await active.leave();}finally{active=null;paintShare=null;replaying=false;deferred=null;busy=false;S?.setTrainer(null);if(solo){bridge.restore(solo);solo=null;}home(false);dialog.close();}
 });
 const options=U.node('div','','cue-play-room-actions');options.append(leave);items.push(options);
 if(data.leader&&s.mode==='match'&&s.phase==='waiting'&&s.seats.length===1)options.append(U.button('Invite Settings',()=>{delete body.dataset.livePaint;prepare('match',null,s,active.nearby);}));
 if(!data.quorum&&s.phase!=='ended')options.append(U.button('Reconnect',()=>reconnect(true)));
 if(data.leader&&s.phase!=='ended'){
  const end=U.button('End for Everyone',()=>{if(!root.confirm('End this '+type.toLowerCase()+' for everyone? The current table will stay saved.'))return;active.control({type:'end'});});
  end.disabled=!data.can||!!data.shot;options.append(end);
 }
 items.push(note());
 // Keep the same QR and controls in place while the heartbeat runs.
 const key=[s.seq,s.phase,data.can,data.quorum,data.peerCount,!!data.shot].join(':');
 if(body.dataset.livePaint===key)return;
 body.dataset.livePaint=key;body.replaceChildren(...items);dialog.actions.replaceChildren(...actions);
}
async function open(args){
 if(active||preparing)return;
 preparing=true;editingInvite=false;dialog.actions.replaceChildren();solo=bridge.checkpoint();paintShare=null;view=null;delete dialog.body.dataset.livePaint;
 const cancel=()=>{forget();active?.close();active=null;preparing=false;home(false);dialog.close();};
 dialog.body.replaceChildren(...(args.host?[U.node('h3','Share an Invite')]:[]),note(),U.button('Reconnect',()=>reconnect(true)),U.button('Cancel',cancel));setStatus(args.host?'Preparing your invitation…':'Opening your invitation…');if(!args.quiet)dialog.open();
 if(args.token)retain(args.token,args.nearby||M.recent()?.token===args.token&&M.recent().nearby);
 try{
  active=await M.open({...args,change:paint,status:setStatus,table,aim:bridge.aim,animate(stroke){replaying=!!bridge.shoot(stroke);},
   play(){forget();const to=new URL('live-join.html',location.href),tag=C.relayTag();to.hash='together='+args.token+(tag?'.'+tag:'');location.replace(to.href);},
   preview(meta){
    clearTimeout(waitForInvite);
    if(args.host||M.recent()?.token===args.token&&M.recent().accepted)return;
    const words=C.uiText(meta.mode,meta.continued),name=input('Your name ','');
    setStatus('');
    dialog.body.replaceChildren(U.node('h3',words.join),U.node('p',meta.name+' invited you to '+(meta.mode==='lesson'?'a billiards lesson.':'a billiards match.')),name.group,
     U.button(words.join,()=>{active?.accept(name.field.value);setStatus('Joining…');}),note(),
     U.button('Cancel',cancel));
   },
   joined(){clearTimeout(waitForInvite);setStatus('Connected.');}
  });
  if(!preparing){active.close();active=null;return;}
  if(args.host)setStatus('');
  else if(!active.mine()&&!active.meta())waitForInvite=setTimeout(()=>{if(active&&!active.mine()&&!active.meta())setStatus('Waiting for the host to connect. Keep this page open or ask for a fresh invite.');},12000);
  if(view)paint(view);
 }catch(e){setStatus(e.message||'Could not open this session.');}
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
 S?.mount({takeControl(turn){const cp=bridge.checkpoint();if(active&&cp)void active.lessonControl(turn,cp);},reconnect:()=>reconnect(true)});
 addLaunch(target,home);
 const shareTimer=setInterval(()=>{
  const s=active?.state();
  if(!s||s.mode!=='lesson'||replaying||deferred||!active.canShoot())return;
  const cp=bridge.checkpoint();if(!cp)return;
  const next=layoutID(cp);
  if(next!==layoutKey){layoutKey=next;void active.lessonLayout(cp);return;}
  const a=bridge.frame().aim,stroke={...a,speed:cp.state.speed,follow:cp.state.follow,spin:cp.state.sideSpin},key=JSON.stringify(stroke);
  if(key!==aimKey){aimKey=key;active.aim(stroke);}
 },690);
 addEventListener('billiards:shot-start',e=>{if(active&&!replaying&&active.canShoot())void active.shotStart(e.detail);});
 addEventListener('billiards:shot-complete',e=>{
  if(!active)return;
  if(replaying)replaying=false;
  else if(active.state()?.turn===active.id){const cp=bridge.checkpoint();if(cp)void active.shotEnd(cp,e.detail?.removed,e.detail?.cuePlayReport);}
  if(deferred){const cp=deferred;deferred=null;table(cp);}
 });
 addEventListener('pagehide',e=>{if(!e.persisted){clearInterval(shareTimer);active?.close();}});
 addEventListener('pageshow',e=>{if(e.persisted)reconnect(false,true);});
 addEventListener('online',()=>reconnect(false,true));
 let hiddenAt=0;
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=Date.now();else{reconnect(false,hiddenAt>0&&Date.now()-hiddenAt>8000);hiddenAt=0;}});
 const token=location.hash.startsWith('#invite=')&&C.readInvite(location.hash);
 if(token){const nearby=location.hash.split('.')[1]===C.nearbyRelay;retain(token,nearby);history.replaceState(history.state,'',location.pathname+location.search);void open({token,nearby});}
 else if(root.BilliardsCuePlayEntry?.takeHostLaunch())home();
 else if(!location.hash){
  const pending=C.load(resumeArea(),RESUME),saved=M.recent();
  if(C.fmt(pending?.token)&&Date.now()-pending.at<C.retain){
   if(saved?.token!==pending.token||saved.confirmed?.phase!=='ended')void open({token:pending.token,nearby:pending.nearby,quiet:saved?.token===pending.token&&saved.accepted});
   else forget();
  }
 }
}
root.BilliardsTogetherUI={enabled,mount,mountGuest,shareBox,playing:()=>!!active||preparing,allowHostShot:()=>!preparing&&(!active||active.canShoot())};
})(globalThis);
