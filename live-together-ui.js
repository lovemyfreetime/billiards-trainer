(function(root){'use strict';
const C=root.BilliardsTogether,N=root.BilliardsTogetherNetwork,M=root.BilliardsTogetherMatch,U=root.BilliardsLiveUI,S=root.BilliardsCuePlayStatus;
let bridge,active,view,dialog,status='',waitForInvite,busy=false,replaying=false,deferred=null,solo=null,preparing=false,layoutKey='',page='home',previewing=false,roomGeneration=0,playOnConnect=false;
const leagueCloth=root.BilliardsLeagueCloth;
let lobby,loadingLobby,lobbyLaunchTimeout,loadGeneration=0,renderedLagFaces=null;
let pendingAim,drawnAim,aimFrame=0;
const Apa=root.BilliardsApa;
const lobbyLabels={open:'Open Table',eight:'8-ball',nine:'9-ball',apa8:'APA 8-ball',apa9:'APA 9-ball',bcapl:'BCA Pool League',usapl:'USAPL',ultimate:'Ultimate Pool',learning:'Lessons'};
const setRules=(queue,state={lobbyQueue:queue})=>leagueCloth?.setMatch(S?.leagueState(state)?.id||queue||null);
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
 const back=U.button('← Back',()=>home(false));back.className='cue-play-back';back.setAttribute('aria-label','Back to Cue Play choices');
 region.replaceChildren(...(host?[back]:[]),body,actions,U.button('Back to table',close));
 function open(){
  if(root.BilliardsTrainerMenu)root.BilliardsTrainerMenu.reveal('menuCuePlay');
  else root.addEventListener('billiards:trainer-menu-ready',open,{once:true});
 }
 return {body,actions,open,close,back};
}
function setStatus(value){status=value;const e=dialog?.body.querySelector('[data-live-note]');if(e)e.textContent=value;}
function note(){const e=U.node('p',status);e.dataset.liveNote='';e.setAttribute('aria-live','polite');return e;}
const layoutID=cp=>JSON.stringify([cp?.layout?.balls,cp?.layout?.annotations,cp?.layout?.tableType,cp?.layout?.tableL,cp?.layout?.tableW]);
function table(cp,{preview=false,preserveSettledBalls=!!(active?.state()||view?.state)?.apa}={}){
 if(!cp||previewing&&!preview)return;
 if(replaying||bridge.frame().moving){deferred=cp;return;}
 drawnAim=null;
 renderedLagFaces=Apa?.lagFaces(active?.state()||view?.state)||null;
 layoutKey=layoutID(cp);bridge.restore(cp,{preserveSettledBalls});
 paintAimSoon();
}
function watchingAim(){
 const s=view?.state;
 return !!drawnAim&&!replaying&&!previewing&&!view?.shot&&view?.quorum&&view.hostOnline&&s?.phase==='playing'&&s.seq===drawnAim.seq&&s.turn===drawnAim.player;
}
function showAim(stroke,{seq,player}){
 if(previewing)return;
 pendingAim={stroke,seq,player,key:JSON.stringify(stroke)};
 paintAimSoon();
}
function paintAimSoon(){
 if(aimFrame||!pendingAim)return;
 aimFrame=root.requestAnimationFrame(()=>{
  aimFrame=0;
  const sample=pendingAim,s=active?.state();
  if(!sample)return;
  if(!s||s.phase!=='playing'||s.seq!==sample.seq||s.turn!==sample.player||s.turn===active.id||previewing){
   pendingAim=null;return;
  }
  // Keep the newest sample if a replay or layout restore briefly blocks drawing.
  if(replaying||deferred||!view?.mine||view.shot||!view.quorum||!view.hostOnline)return;
  pendingAim=null;
  if(drawnAim?.seq===sample.seq&&drawnAim.key===sample.key)return;
  drawnAim=sample;
  if(!bridge.aim(sample.stroke))drawnAim=null;
 });
}
function room(){
 page='room';delete dialog.body.dataset.livePaint;
 if(dialog.back)dialog.back.hidden=false;
 if(view?.mine)paint(view);
 else if(active)dialog.body.replaceChildren(U.node('h3','Connecting to the group'),note(),U.button('Reconnect',()=>reconnect(true)),U.button('Cancel',()=>{active.close();active=null;roomGeneration++;forget();clearTimeout(waitForInvite);home(false);}));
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
 if(!active&&!preparing)setRules(null);
}
function populateLevels(select,game,value){
 select.replaceChildren();
 for(let i=1;i<=9;i++)if(Apa.levelValid(game,i)){
  const option=U.node('option','SL '+i);option.value=i;select.append(option);
 }
 select.value=String(Apa.levelValid(game,value)?value:3);
}
async function showLobby(intent,name,{queue='open',fromPlay=false}={}){
 if(active||preparing)return;
 if(!N.lobbyEnabled()){setStatus('Cue Play is unavailable right now.');dialog.open();return;}
 stopLobby();page='lobby';status='';
 if(dialog.back)dialog.back.hidden=false;
 dialog.actions.replaceChildren();dialog.open();
 const body=dialog.body,version=loadGeneration,hosting=intent==='host',title=hosting?'Host a Match':'Join a Match';
 const formats=Object.entries(lobbyLabels).filter(([id])=>Apa||!id.startsWith('apa'));
 const pick=U.node('select'),label=U.node('label',hosting?'Game':'Game filter'),levelField=U.node('select');
 const levelLabel=U.node('label','Your APA skill level');levelLabel.append(levelField);
 levelField.setAttribute('aria-label','Your APA skill level');
 const choice=(value,title)=>{const option=U.node('option',title);option.value=value;return option;};
 if(!hosting)pick.append(choice('all','All Matches'));
 for(const [id,text] of formats)pick.append(choice(id,text));
 pick.value=hosting?queue:'all';label.append(pick);
 const notice=U.node('p','Opening Cue Play…');notice.setAttribute('role','status');
 const rows=U.node('div','','cue-lobby-roster'),buttons=U.node('div','','cue-lobby-actions');
 const game=Apa?.queues[queue],skill=type=>Number(C.load('localStorage','cue-apa-level-'+type)||3);
 levelLabel.hidden=!hosting||!game;if(hosting&&game)populateLevels(levelField,game,skill(game));
 const formatNote=hosting&&['bcapl','usapl','ultimate'].includes(queue)?U.node('p','Practice scoring'):null;
 body.replaceChildren(U.node('h3',title),label,levelLabel,...(formatNote?[formatNote]:[]),notice,rows,buttons);
 let latest,selecting=null,key='';
 const showRules=()=>setRules(hosting?queue:latest?.pending?.queue||selecting?.queue||pick.value);
 showRules();
 const current=()=>version===loadGeneration&&page==='lobby';
 function draw(data){
  if(!current())return;
  latest=data;
  const visible=data.matches.filter(p=>pick.value==='all'||p.queue===pick.value);
  if(selecting&&!visible.some(p=>p.id===selecting.id))selecting=null;
  const pending=data.pending;
  showRules();
  const nextKey=JSON.stringify([data.online,data.expired,data.note,pending?.id,pending?.starting,visible.map(p=>[p.id,p.name,p.queue,p.ticket]),selecting?.id]);
  if(nextKey===key)return;key=nextKey;
  const line=data.note||(data.expired?'':pending?'Joining '+pending.name+'…':!data.online?'Opening Cue Play…':hosting?'Waiting for a player…':visible.length?'':'No matches available yet.');
  notice.textContent=line;
  S?.setLobby({title,turn:line||(hosting?'Waiting for a player…':'Choose a match'),tone:data.online?'waiting':'lost',control:{label:'Open Lobby',open:true}});
  pick.disabled=!!pending;rows.replaceChildren();buttons.replaceChildren();
  levelLabel.hidden=hosting?!game:!selecting;
  if(pending&&!pending.starting&&!hosting)buttons.append(U.button('Cancel',()=>lobby?.cancel()));
  if(data.expired)buttons.append(U.button('Open Lobby',()=>void showLobby(intent,name,{queue,fromPlay})));
  else if(!data.online&&data.note)buttons.append(U.button('Try Again',()=>lobby?.reconnect()));
  if(hosting||pending||!data.online)return;
  function join(p,level){
   if(!lobby?.join(p.id,level)){selecting=null;key='';draw(data);notice.textContent='That match is no longer available.';}
  }
  if(selecting){
   const peer=selecting,type=Apa.queues[peer.queue];
   populateLevels(levelField,type,skill(type));levelLabel.hidden=false;
   rows.append(U.node('p',peer.name+' · '+lobbyLabels[peer.queue]));
   buttons.append(U.button('Join Match',()=>{const level=Number(levelField.value);C.store('localStorage','cue-apa-level-'+type,level);selecting=null;join(peer,level);}),
    U.button('Cancel',()=>{selecting=null;key='';draw(data);}));
   return;
  }
  for(const p of visible){
   const row=U.node('div','','cue-lobby-player'),joinMatch=U.button('Join',()=>{
    if(Apa?.queues[p.queue]){selecting=p;key='';draw(data);levelField.focus();}
    else join(p);
   });
   joinMatch.setAttribute('aria-label','Join '+p.name);joinMatch.className='cue-lobby-primary';
   row.append(U.node('span',p.name+' · '+lobbyLabels[p.queue]),joinMatch);rows.append(row);
  }
 }
 pick.onchange=()=>{
  if(hosting)void showLobby(intent,name,{queue:pick.value,fromPlay});
  else{selecting=null;key='';showRules();if(latest)draw(latest);}
 };
 levelField.onchange=()=>{if(hosting&&game){C.store('localStorage','cue-apa-level-'+game,Number(levelField.value));void showLobby(intent,name,{queue,fromPlay});}};
 try{
  loadingLobby ||= import('./cue-play-lobby.mjs').catch(e=>{loadingLobby=null;throw e;});
  const lib=await loadingLobby;if(!current())return;
  const session=await lib.open({intent,queue,name,level:hosting&&game?Number(levelField.value):undefined,change:draw,async match(found){
   if(!current()||active||preparing)throw Error('Match unavailable.');
   let snapshot=found.host?bridge.checkpoint():null;
   if(found.host&&!snapshot&&bridge.frame().moving){
    const deadline=Date.now()+22000;notice.textContent='Starting after this shot…';
    while(!snapshot&&bridge.frame().moving&&Date.now()<deadline&&current()){
     await new Promise(resolve=>setTimeout(resolve,200));snapshot=bridge.checkpoint();
    }
   }
   if(!current())return;
   if(found.host&&!snapshot)throw Error('Finish the current shot.');
   if(snapshot)snapshot=lib.rack(snapshot,found.queue);
   lobbyLaunchTimeout=setTimeout(()=>stopLobby(),25000);
   const room=await open({...found,publicRoom:true,mode:found.queue==='learning'?'lesson':'match',capacity:2,snapshot,guest:found.name,
    playOnConnect:found.host&&fromPlay&&found.queue==='open'});
   if(!room){stopLobby();home(false);setStatus('Could not open the match. Try again.');}
  }});
  if(!current())session.close();else lobby=session;
 }catch{
  if(current()){notice.textContent='Could not open Cue Play.';buttons.replaceChildren(U.button('Try Again',()=>void showLobby(intent,name,{queue,fromPlay})));}
 }
}
function home(show=true){
 if(preparing){if(show)dialog.open();return;}
 stopLobby();page='home';status='';dialog.actions.replaceChildren();
 if(dialog.back)dialog.back.hidden=true;
 const body=dialog.body;delete body.dataset.livePaint;
 body.replaceChildren(U.node('h3','Cue Play'),
  active?U.button('Return to Match',room):U.cuePlayChoices((intent,name)=>void showLobby(intent,name)),note());
 if(show)dialog.open();
}
function preview(value){
 if(!active?.state()?.roomUx||previewing===value)return;
 previewing=value;
 if(!value)table(active.state().snapshot,{preview:true});
 if(view)paint(view);
}
function refreshMine(){
 if(!active)return;
 previewing=false;active.resync();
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
 if(!data.quorum||!data.hostOnline||data.shot||data.state?.seq!==drawnAim?.seq)drawnAim=null;
 paintAimSoon();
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
 const s=data.state,faces=data.mine?(Apa?.lagFaces(s)||null):null;
 if(faces!==renderedLagFaces&&!replaying&&!deferred&&!bridge.frame().moving){
  renderedLagFaces=faces;root.billiardsTourBridge?.redrawLessonAids();
 }
 if(data.mine&&s){
  if(s.mode==='match'&&s.phase!=='ended')setRules(s.lobbyQueue,s);
  else setRules(null);
 }
 if(!s||!data.mine||!active||s.phase==='ended')return;
 retain(active.token,active.nearby);
 root.BilliardsCueGroup?.navigate(active,s);
 if(s.lobbyQueue&&s.seats.length>=2&&lobby)stopLobby();
 if(playOnConnect&&s.phase==='playing'&&data.can&&data.leader){
  playOnConnect=false;void active.go('play',s.snapshot).catch(()=>{});
 }
 if(page!=='room')return;
 const type=s.lobbyQueue?lobbyLabels[s.lobbyQueue]:s.apa?Apa.names[s.apa.game]:label(s.mode);
 const instructor=s.chair===data.id,turn=s.seats.find(p=>p.id===s.turn),decision=S?.decisionState(s,data.id);
 const line=s.phase==='waiting'?'Waiting for players…':!data.quorum||!data.hostOnline?'Reconnecting…':decision?.turn|| (s.apa?.stage==='lag'?(s.apa.lagPlay?'Lag for the first break':'Match not started'):turn?.name+' has '+(s.mode==='lesson'?'table control':'the shot'));
 const body=dialog.body,actions=[],heading=U.node('div','','cue-play-room-heading');
 heading.append(U.node('h3',type),U.node('p',line,'live-roster-status'));
 const items=[heading];
 if(s.apa)items.push(apaPanel(s,data));
 if(!s.apa&&s.mode==='match'&&s.phase==='playing'){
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
  if(modern&&!s.apa&&s.scene?.kind!=='play'){
   const can=active.canEdit()&&!previewing;
   const row=U.node('div','','cue-play-room-actions');
   const share=U.button('Share table changes',refresh),undo=U.button('Undo shared change',()=>historyAction('undo')),redo=U.button('Redo shared change',()=>historyAction('redo'));
   share.disabled=!can;undo.disabled=!can||!s.undo.length;redo.disabled=!can||!s.redo.length;
   row.append(share,undo,redo);items.push(row);
  }
  if(modern&&!s.apa&&s.scene?.kind!=='play'&&s.turn!==data.id){
   const local=U.button(previewing?'Exit local preview':'Preview Table',()=>preview(!previewing));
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
 const leave=U.button('Leave Match',async()=>{
  if(busy)return;
  busy=true;leave.disabled=true;
  const session=active;
  try{await session.leave();}finally{if(active===session)resetRoom(solo);}
 });
 const options=U.node('div','','cue-play-room-actions');options.append(leave);items.push(options);
 options.append(U.button('Refresh',refreshMine));
 if(active.media)options.append(U.button('Voice and video',e=>active?.media?.open(e.currentTarget,{trainerSidebar:true})));
 if(data.leader){
  const end=U.button('End Match',()=>{end.disabled=true;void active.control({type:'end'}).then(ok=>{if(!ok)end.disabled=false;},()=>{end.disabled=false;});});
  end.disabled=!data.can||!!data.shot;options.append(end);
 }
 items.push(note());
 const key=[s.seq,s.phase,data.can,data.canLeague,data.quorum,data.hostOnline,data.peerCount,!!data.shot,previewing,!!s.apa&&bridge.frame().moving].join(':');
 if(body.dataset.livePaint===key)return;
 body.dataset.livePaint=key;body.replaceChildren(...items);dialog.actions.replaceChildren(...actions);
}
function resetRoom(snapshot){
 roomGeneration++;clearTimeout(waitForInvite);forget();
 drawnAim=pendingAim=null;
 if(aimFrame){root.cancelAnimationFrame(aimFrame);aimFrame=0;}
 active=null;view=null;solo=null;preparing=busy=replaying=previewing=playOnConnect=false;deferred=null;renderedLagFaces=null;
 S?.setTrainer(null);setRules(null);
 const undo=document.getElementById('undoShot'),redo=document.getElementById('redoShot');
 if(undo)undo.textContent='Undo Last Shot';if(redo)redo.textContent='Redo Last Shot';
 if(snapshot)bridge.restore(snapshot);
 home(false);dialog.close();
}
async function open(args){
 if(active||preparing)return;
 if(args.host&&!args.snapshot){setStatus('Wait for the shot to finish before hosting.');return;}
 const generation=++roomGeneration,valid=()=>generation===roomGeneration;
 page='room';previewing=false;playOnConnect=!!args.playOnConnect;S?.setLobby(null);
 setRules(args.lobby?.queue);
 if(dialog.back)dialog.back.hidden=false;
 preparing=true;dialog.actions.replaceChildren();solo=bridge.checkpoint();view=null;delete dialog.body.dataset.livePaint;
 const cancel=()=>{active?.close();resetRoom(solo);};
 dialog.body.replaceChildren(U.node('h3',args.lobby?lobbyLabels[args.lobby.queue]:'Cue Play'),note(),U.button('Cancel',cancel));
 setStatus('Opening match…');if(!args.quiet)dialog.open();
 if(args.token)retain(args.token,args.nearby||M.recent()?.token===args.token&&M.recent().nearby);
 try{
  const session=await M.open({...args,guest:args.guest||playerName()||undefined,autoJoin:true,
   change:data=>{if(valid())paint(data);},status:value=>{if(valid())setStatus(value);},
   table(cp,options){if(valid())table(cp,options);},
   aim: (stroke,context)=>{if(valid())showAim(stroke,context);},
   lessonMessage:(seat,data)=>{if(valid())void root.BilliardsLearningNotes?.receive(seat.id,seat.name,data).catch(()=>{});},
   animate(stroke,{before}){
    if(!valid()||previewing)return;
    if(before)table(before);
    replaying=!!bridge.shoot(stroke);
   },
   play(){if(valid()){forget();const to=new URL('live-join.html',location.href),tag=C.relayTag();to.hash='together='+args.token+(tag?'.'+tag:'');location.replace(to.href);}},
   preview(){if(valid())clearTimeout(waitForInvite);},
   joined(){if(valid()){clearTimeout(waitForInvite);setStatus('');}},
   ended(s){if(valid()){active?.close();resetRoom(s.snapshot);}}
  });
  if(!valid()){session.close();return;}
  active=session;
  if(session.state()?.phase==='ended'){session.close();resetRoom(session.state().snapshot);return session;}
  if(!active.mine()&&!active.meta())waitForInvite=setTimeout(()=>{if(valid()&&active&&!active.mine())setStatus('Waiting for the other player…');},12000);
  if(view)paint(view);
  return session;
 }catch{if(valid()){forget();setRules(null);setStatus('Could not open the match. Try again.');}}
 finally{if(valid())preparing=false;}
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
 guest.body.append(U.node('p','Cue Play is unavailable right now.'));
 addLaunch(target,()=>guest.open());
}
function mount(adapter,target){
 if(!target||!enabled())return;
 bridge=adapter;dialog=trainerPanel(true);home(false);
 leagueCloth?.mount(()=>root.billiardsTourBridge?.redrawLessonAids());
 S?.mount({takeControl(turn){const s=active?.state(),cp=s?.roomUx?s.snapshot:bridge.checkpoint();if(active&&cp)void active.lessonControl(turn,cp);},
  reconnect:()=>reconnect(true),openRoom:room,openBreaker:pickBreaker,openRuling,openLobby:()=>dialog.open(),
  lobbyAction:()=>dialog.open(),
  refresh:refreshMine,chat:text=>active?.chat(text)});
 addLaunch(target,()=>{if(page==='lobby'||preparing)dialog.open();else if(active)room();else home();});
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
 },690);
 const aimTimer=setInterval(()=>{
  if(!active||replaying||previewing||deferred||!active.canShoot())return;
  const stroke=bridge.stroke?.();if(stroke)void active.aim(stroke);
 },45);
 addEventListener('billiards:shot-start',e=>{if(active&&!replaying&&active.canShoot())void active.shotStart(e.detail,bridge.checkpoint());});
 addEventListener('billiards:shot-complete',e=>{
  if(!active)return;
  if(replaying)replaying=false;
  else if(active.state()?.turn===active.id){const cp=bridge.checkpoint();if(cp)void active.shotEnd(cp,e.detail?.removed,e.detail?.cuePlayReport);}
  if(deferred){const cp=deferred;deferred=null;table(cp);}
  paintAimSoon();
  if(view?.state?.apa)paint(view);
 });
 addEventListener('pagehide',e=>{stopLobby();if(!e.persisted){clearInterval(shareTimer);clearInterval(aimTimer);active?.close();}});
 addEventListener('pageshow',e=>{if(e.persisted){if(page==='lobby')home(false);reconnect(false,true);}});
 addEventListener('online',()=>{if(page==='lobby')lobby?.reconnect();else reconnect(false,true);});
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
  }else{
   const url=new URL(location.href),intent=url.searchParams.get('cueLobby'),fromPlay=url.searchParams.get('cueFrom')==='play';
   if(intent){
    url.searchParams.delete('cueLobby');url.searchParams.delete('cueFrom');history.replaceState(history.state,'',url.href);
    const name=playerName();
    if(name&&(intent==='host'||intent==='join'))void showLobby(intent,name,{fromPlay});else home();
   }
  }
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
function restoreBeforeShoot(){
 const s=active?.state();
 if(!s?.apa||preparing||replaying||previewing||deferred||!active.canShoot()||bridge.frame().moving)return '';
 const restored=Apa.recoverySnapshot(s,bridge.checkpoint());
 if(!restored)return '';
 let message='Couldn’t restore the saved APA table. Open Cue Play and tap Refresh.';
 try{
  table(restored,{preserveSettledBalls:true});
  if(!Apa.setupProblem(s,bridge.checkpoint()))message='Restored the saved APA layout. Check your aim, then shoot again.';
 }catch{}
 setStatus(message);return message;
}
const api=root.BilliardsTogetherUI={enabled,mount,mountGuest,shareBox,allowTableEdit,shotNotice,leagueActive:()=>!!active?.state()?.apa,
 lessonPartner(){const s=active?.state();return s?.mode==='lesson'&&s.phase==='playing'&&view?.mine&&s.seats.length===2?s.seats.find(p=>p.id!==active.id)||null:null;},
 sendLessonNote:(to,data)=>active?.lessonSend(to,data),
 pauseMicForNote:()=>active?.media?.pauseMicForNote(),
 lagFaces:()=>renderedLagFaces,
 watchingAim,
 lagActive:()=>{const a=active?.state()?.apa;return a?.stage==='lag'&&!!a.lagPlay;},
 playing:()=>!!active||preparing,allowHostShot:()=>!preparing&&!previewing&&(!active||active.canShoot()&&!shotNotice()),restoreBeforeShoot,
 historyButtons:()=>{const s=active?.state();if(s?.apa)return {undo:false,redo:false};return s?.roomUx===1&&!previewing?{undo:!!s.undo.length&&active.canEdit(),redo:!!s.redo.length&&active.canEdit()}:null;}
};
})(globalThis);
