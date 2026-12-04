(function(root){'use strict';
const C=root.BilliardsTogether,N=root.BilliardsTogetherNetwork,M=root.BilliardsTogetherMatch,U=root.BilliardsLiveUI,S=root.BilliardsCuePlayStatus;
let bridge,active,view,dialog,status='',busy=false,replaying=false,deferred=null,solo=null,preparing=false,layoutKey='',aimKey='';
const enabled=()=>!!N?.enabled();
const label=k=>k==='lesson'?'Lesson':'Match';
const input=(text,value)=>{const group=U.node('label',text),field=U.node('input');field.maxLength=28;field.value=value;group.append(field);return {group,field};};
function url(token){
 const link=new URL(C.inviteURL(token,new URL('./',location.href))),grant=root.BILLIARDS_TOGETHER_CONFIG?.firebase?.pilot;
 if(C.fmt(grant))link.hash=token+'.'+grant;
 return link.href;
}
function shareBox(token,mode,continued=false,game=''){
 const href=url(token),words=C.uiText(mode,continued,game),box=U.node('section','','live-share-box'),actions=U.node('div','','live-share-actions');
 const display=U.node('div','','live-qr-display'),link=U.node('input'),hint=U.node('p');
 link.type='url';link.readOnly=true;link.value=href;link.setAttribute('aria-label','Private invite link');
 display.hidden=true;
 const show=U.button('Show QR',()=>{display.hidden=!display.hidden;if(!display.hidden&&!display.firstChild)display.append(U.qr(href));show.textContent=display.hidden?'Show QR':'Hide QR';});
 const copy=async()=>{try{await navigator.clipboard.writeText(words.text+'\n'+href);hint.textContent='Invite copied.';}catch{link.select();hint.textContent='Select and copy this invite link.';}};
 const share=U.button('Share Invite',async()=>{if(navigator.share){try{await navigator.share({text:words.text,url:href});return;}catch(e){if(e.name==='AbortError')return;}}await copy();});
 actions.append(show,share,U.button('Copy Invite',copy));box.append(U.node('p',words.text),actions,display,link,hint);
 return {box,paint(s){hint.textContent=s==='relay'||s==='direct'?'Player connected.':s==='unavailable'?'Waiting for a connection.':'';}};
}
function setStatus(value){status=value;const e=dialog?.body.querySelector('[data-live-note]');if(e)e.textContent=value;}
function note(){const e=U.node('p',status);e.dataset.liveNote='';e.setAttribute('aria-live','polite');return e;}
const layoutID=cp=>JSON.stringify([cp?.layout?.balls,cp?.layout?.annotations,cp?.layout?.tableType,cp?.layout?.tableL,cp?.layout?.tableW]);
function table(cp){
 if(!cp)return;
 if(replaying||bridge.frame().moving){deferred=cp;return;}
 layoutKey=layoutID(cp);bridge.restore(cp);
}
function prepare(mode,saved){
 const body=dialog.body,name=input('Your name ',saved?.name|| (mode==='lesson'?'Instructor':'Player 1'));body.replaceChildren(name.group);
 const field=U.node('select'),counter=U.node('label','Players ');
 for(const n of [2,3,4]){const x=U.node('option',String(n));x.value=n;field.append(x);}
 field.value=saved?.manifest?JSON.parse(saved.manifest.m).capacity||'2':'2';counter.append(field);
 if(mode==='match')body.append(counter);
 body.append(U.button(saved?'Create continuation':'Create Invite',()=>open({host:true,mode,name:name.field.value,capacity:mode==='lesson'?2:+field.value,snapshot:saved?.snapshot||bridge.checkpoint(),score:saved?.score,carry:saved?.seats?.map((p,i)=>({id:p.id,score:saved.score?.[i]})),snapshotFromSave:!!saved})),note());
}
function saved(){
 const s=M.recent();
 if(!s?.genesis||!s.manifest)return null;
 try{
  const last=s.list?.at(-1)?.proposal,op=last?JSON.parse(last.m).op:null,meta=JSON.parse(s.manifest.m);
  return {...s,...(s.confirmed||{snapshot:op?.snapshot||JSON.parse(s.genesis.m).snapshot,score:[],phase:op?.type==='end'?'ended':'waiting'}),mode:meta.mode};
 }catch{return null;}
}
function home(){
 if(active||preparing){dialog.open();return;}
 view=null;status='';
 const body=dialog.body;body.replaceChildren(U.button('Play a Match',()=>prepare('match')),U.button('Start a Lesson',()=>prepare('lesson')));
 const data=saved();
 if(data?.token){
  if(data.phase!=='ended')body.append(U.button('Rejoin '+label(data.mode),()=>open({token:data.token})));
  if(data.snapshot)body.append(U.button('Continue '+label(data.mode),()=>prepare(data.mode,data)));
 }
 body.append(note());dialog.open();
}
let paintShare;
function paint(data){
 view=data;S?.setTrainer(data);
 const s=data.state,meta=data.meta;
 if(!s||!data.mine||!active)return;
 const type=label(s.mode),instructor=s.chair===data.id,mine=s.seats.find(p=>p.id===data.id),turn=s.seats.find(p=>p.id===s.turn);
 const line=s.phase==='ended'?type+' ended · table saved':s.phase==='waiting'?`${s.seats.length} of ${s.capacity} seats joined`:!data.quorum?'Waiting for players to reconnect':turn?.name+' has '+(s.mode==='lesson'?'table control':'the shot');
 const body=dialog.body;
 if(s.phase==='waiting'&&data.leader&&!paintShare)paintShare=shareBox(active.token,s.mode,meta.continued);
 const items=[U.node('h3',type),U.node('p',line),U.node('p','Your seat · '+mine?.name)];
 if(s.phase==='waiting'){
  if(data.leader&&paintShare)items.push(paintShare.box);
  if(s.mode==='match'&&data.leader){
   const start=U.button('Start Match',()=>{const snapshot=bridge.checkpoint();if(snapshot)active.control({type:'start',snapshot});});
   start.disabled=!data.can||s.seats.length!==s.capacity||data.peerCount!==s.seats.length;items.push(start);
  }
 }else if(s.phase==='playing'){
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
  busy=true;leave.disabled=true;
  try{await active.leave();}finally{active=null;paintShare=null;replaying=false;deferred=null;busy=false;S?.setTrainer(null);if(solo){bridge.restore(solo);solo=null;}dialog.d.close();}
 });items.push(leave);
 if(data.leader&&s.phase!=='ended'){
  const end=U.button('End for Everyone',()=>{if(!root.confirm('End this '+type.toLowerCase()+' for everyone? The current table will stay saved.'))return;active.control({type:'end'});});
  end.disabled=!data.can||!!data.shot;items.push(end);
 }
 items.push(note());
 // Keep the same QR and controls in place while the heartbeat runs.
 const key=[s.seq,s.phase,data.can,data.quorum,data.peerCount,!!data.shot].join(':');
 if(body.dataset.livePaint===key)return;
 body.dataset.livePaint=key;body.replaceChildren(...items);
}
async function open(args){
 if(active||preparing)return;
 preparing=true;solo=bridge.checkpoint();paintShare=null;view=null;delete dialog.body.dataset.livePaint;
 dialog.body.replaceChildren(note(),U.button('Cancel',()=>{if(active){active.close();active=null;}preparing=false;dialog.d.close();}));setStatus(args.host?'Preparing your invitation…':'Opening your invitation…');dialog.open();
 try{
  active=await M.open({...args,change:paint,status:setStatus,table,aim:bridge.aim,animate(stroke){replaying=!!bridge.shoot(stroke);},
   play(){const to=new URL('live-join.html',location.href);to.hash='together='+args.token;location.replace(to.href);},
   preview(meta){
    if(args.host||M.recent()?.token===args.token&&M.recent().accepted)return;
    const words=C.uiText(meta.mode,meta.continued),name=input('Your name ','');
    dialog.body.replaceChildren(U.node('p',meta.name+' invited you to '+(meta.mode==='lesson'?'a billiards lesson.':'a billiards match.')),name.group,
     U.button(words.join,()=>{active?.accept(name.field.value);setStatus('Joining…');}),note(),
     U.button('Cancel',()=>{active?.close();active=null;dialog.d.close();}));
   },
   joined(){setStatus('Connected.');}
  });
  if(!preparing){active.close();active=null;return;}
  if(view)paint(view);
 }catch(e){setStatus(e.message||'Could not open this session.');}
 finally{preparing=false;}
}
function mount(adapter,target){
 if(!target||!enabled())return;
 bridge=adapter;dialog=U.panel('Cue Play');
 S?.mount({takeControl(turn){const cp=bridge.checkpoint();if(active&&cp)void active.lessonControl(turn,cp);}});
 const launch=U.button('Cue Play',home);launch.id='trainerLiveTogether';
 launch.setAttribute('aria-label','Open Cue Play');launch.className='trainer-live-launch';target.append(launch);
 const place=()=>{if(root.BilliardsCueArtwork)launch.insertAdjacentHTML('afterbegin',root.BilliardsCueArtwork());document.getElementById('workspaceTopActions')?.prepend(launch);};
 if(document.readyState==='loading')addEventListener('DOMContentLoaded',place,{once:true});else place();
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
  else if(active.state()?.turn===active.id){const cp=bridge.checkpoint();if(cp)void active.shotEnd(cp,e.detail?.removed);}
  if(deferred){const cp=deferred;deferred=null;table(cp);}
 });
 addEventListener('pagehide',()=>{clearInterval(shareTimer);active?.close();});
 addEventListener('pageshow',e=>{if(e.persisted&&active)location.reload();});
 const token=location.hash.startsWith('#invite=')&&C.readInvite(location.hash.slice(8).split('.')[0]);
 if(token){history.replaceState(history.state,'',location.pathname+location.search);void open({token});}
}
root.BilliardsTogetherUI={enabled,mount,shareBox,playing:()=>!!active||preparing,allowHostShot:()=>!preparing&&(!active||active.canShoot())};
})(globalThis);
