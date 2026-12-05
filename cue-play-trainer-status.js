/* Visible only during Cue Play. Only public session metadata crosses app tabs. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BilliardsCuePlayStatus=api;})(globalThis,function(root){'use strict';
const KEY='billiards-cue-play-active-v1',LIFE=30000,owner=Math.random().toString(36).slice(2)+Date.now();
let trainer=null,lobby=null,play=null,render=null,last='',wrote=0;
const tidy=(x,fallback='')=>typeof x==='string'&&x.trim()?x.trim().slice(0,64):fallback;
const matchHost=s=>tidy(s.seats.find(seat=>seat.id===s.leader)?.name,'The host');
const rulingNames={foul:'foul on the last shot',stalemate:'stalemate',frozen:'frozen ball declaration',defensive:'defensive shot on the last turn'};
function decisionState(s,id){
 const a=s?.apa;
 if(s?.phase!=='playing'||!a||s.seats.length!==2)return null;
 const unmarked=!a.ruling&&a.stage==='unmarked'&&a.review;
 const source=a.ruling?.by??(unmarked?a.review.shooter:null);
 if(source!==0&&source!==1)return null;
 const sourceName=tidy(s.seats[source].name,'The other player'),decider=s.seats[1-source],theirs=tidy(decider.name,'The opponent'),mine=decider.id===id;
 if(unmarked)return {kind:'unmarked',mine,title:'8-ball pocket not marked',turn:mine?'Your call on the 8-ball':'Waiting for '+theirs+' to rule on the 8-ball',
  detail:mine?sourceName+' made the 8-ball without marking the pocket. You can claim the rack or let their win stand.':
   'The 8-ball was pocketed without a marker. '+theirs+' can claim the rack or let the shooter’s win stand.'};
 const r=a.ruling,subject=rulingNames[r.kind]||'ruling',extra=r.kind==='frozen'?' for ball '+r.ball+' at the '+r.rail:'';
 return {kind:'decide',mine,title:'Ruling on '+subject,turn:mine?'Your ruling to review':'Waiting for '+theirs+' to review the ruling',
  detail:sourceName+' proposed a '+subject+extra+'. '+(mine?'Accept or decline below.':theirs+' must respond before play resumes.')};
}
const practiceLeagues=Object.freeze({bcapl:'BCA Pool League',usapl:'USAPL',ultimate:'Ultimate Pool'});
function leagueState(s){
 const apa=s?.apa?.game||(s?.lobbyQueue==='apa8'?'eight':s?.lobbyQueue==='apa9'?'nine':null);
 if(apa)return {id:'apa',title:apa==='eight'?'APA 8-ball':'APA 9-ball',practice:false};
 if(Object.hasOwn(practiceLeagues,s?.lobbyQueue))return {id:s.lobbyQueue,title:practiceLeagues[s.lobbyQueue],practice:true};
 return null;
}
function scoreState(s,reconnecting=false,onlineSeats){
 if(s?.mode!=='match'||!Array.isArray(s.seats)||s.seats.length<2||!Array.isArray(s.score))return null;
 const a=s.apa,league=leagueState(s),online=seat=>!onlineSeats||onlineSeats.includes(seat.id);
 const live=s.phase==='playing'&&!reconnecting&&(!a||!a.ruling&&!a.clock&&['break','play'].includes(a.stage));
 const shared=(seat,i)=>({name:tidy(seat.name,'Player '+(i+1)),score:s.score[i]||0,online:online(seat),active:live&&seat.id===s.turn&&online(seat)});
 if(!a)return {kind:'practice',title:league?.title||'Match',units:'points',winner:null,
  players:s.seats.map((seat,i)=>({...shared(seat,i),stats:s.stats?.[seat.id]||{shots:0,potted:0,fouls:0}}))};
 return {kind:'apa',title:league.title,units:a.game==='eight'?'games':'points',rack:a.rack,innings:a.innings,dead:a.game==='nine'?a.dead:null,winner:a.stage==='done'?a.winner:null,
  players:s.seats.map((seat,i)=>({...shared(seat,i),level:a.levels[i],target:a.targets[i],defense:a.defenses[i],group:a.groups[i],matchPoints:a.matchPoints?.[i]??null}))};
}
function trainerState(data){
 const s=data?.state;
 if(!s||!data.mine||s.phase==='ended'||s.phase==='waiting'&&s.seats.length<2&&!s.lobbyQueue)return null;
 const player=s.seats.find(p=>p.id===s.turn),self=player?.id===data.id;
 const waiting=s.phase==='waiting',reconnecting=!waiting&&(!data.quorum||data.hostOnline===false);
 const tone=reconnecting?'lost':waiting||s.phase!=='playing'?'waiting':self?'mine':'other';
 const scoreboard=scoreState(s,reconnecting,data.onlineSeats);
 const ready=s.lobbyQueue&&s.phase==='waiting';
 if(ready)return {kind:s.mode,title:s.mode==='lesson'?'Learning Lobby':'Cue Play',turn:'Connecting the other player…',room:data.room,tone:'waiting',refresh:true,control:{label:'Open match',open:true}};
 const extras={scoreboard,tone,turnKey:[s.phase,s.turn,s.lastShot||'',!!data.shot].join(':'),moving:!!data.shot,room:data.room,refresh:true,chatReady:!reconnecting,chat:s.roomUx===1?data.chat||[]:null};
 if(s.apa&&!waiting&&!reconnecting){
  const decision=decisionState(s,data.id),title=s.apa.game==='eight'?'APA 8-ball':'APA 9-ball';
  if(decision)return {...extras,tone:'decision',kind:'match',title,turn:decision.turn,decision:true,control:{label:decision.mine?'Make ruling':'View ruling',decision:true}};
  const a=s.apa,lag=a.stage==='lag',turn=lag?(a.lagPlay?(self?'Your lag for the break':tidy(player?.name,'Player')+' lags next'):data.leader?'You’re the host':'Waiting for '+matchHost(s)+' to pick the breaker'):a.stage==='done'?'Match complete':a.stage==='unmarked'||a.ruling?'Ruling needed':a.clock?'Coaching time-out':self?'Your shot':tidy(player?.name,'Player')+' to shoot';
  const marked=a.marker!==null&&a.game==='eight'&&root.BilliardsApa?.pockets[a.marker];
  return {...extras,tone:lag&&!a.lagPlay?'waiting':extras.tone,kind:'match',title,turn:turn+(marked?' · '+marked:''),control:lag&&data.leader&&!a.lagPlay?{label:'Choose first breaker',breaker:true}:null};
 }
 if(s.mode==='lesson'){
  const coach=s.chair===data.id,other=s.seats.find(p=>p.id!==s.chair);
  const control=reconnecting?{label:'Reconnect',retry:true}:coach&&other&&!waiting&&s.phase==='playing'
   ?{target:s.turn===s.chair?other.id:s.chair,label:s.turn===s.chair?'Pass Control':'Take Control',disabled:!!data.shot}:null;
  return {...extras,kind:'lesson',title:'Lesson · '+(coach?'Instructor':'Student'),turn:waiting?'Getting ready':reconnecting?'Reconnecting…':s.phase==='paused'?'Paused':self?'You have control':tidy(player?.name,'Instructor')+' has control',control};
 }
 return {...extras,kind:'match',title:leagueState(s)?.title||'Match',turn:waiting?'Getting ready':reconnecting?'Reconnecting…':s.phase==='paused'?'Paused':self?'Your shot':tidy(player?.name,'Player')+' to shoot',control:reconnecting?{label:'Reconnect',retry:true}:null};
}
function playState(x){
 if(!x?.name||x.result)return null;
 const turn=x.players?.[x.active];
 return {kind:'play',title:tidy(x.name,'Billiards Play'),turn:x.paused?'Paused':x.active===x.you?'Your turn':tidy(turn?.name,'Player')+' is up'};
}
function readPlay(now=Date.now()){
 try{
  const x=JSON.parse(root.localStorage.getItem(KEY)||'null');
  return x&&x.until>now&&x.until-now<=LIFE&&x.status?.kind==='play'?{kind:'play',title:tidy(x.status.title,'Billiards Play'),turn:tidy(x.status.turn)}:null;
 }catch{return null;}
}
function setPlay(view){
 const next=playState(view);play=next;
 const json=JSON.stringify(next),now=Date.now();
 if(next&&json===last&&now-wrote<3500)return;
 last=json;wrote=now;
 try{
  if(next)root.localStorage.setItem(KEY,JSON.stringify({owner,until:now+LIFE,status:next}));
  else if(JSON.parse(root.localStorage.getItem(KEY)||'null')?.owner===owner)root.localStorage.removeItem(KEY);
 }catch{}
 render?.();
}
function setTrainer(view){trainer=trainerState(view);render?.();}
function setLobby(next){lobby=next?{...next,kind:'lobby'}:null;render?.();}
function chatDrawer(send,{inline=false}={}){
 const d=root.document,container=d.createElement('section'),messages=d.createElement('ol'),form=d.createElement('form'),input=d.createElement('input'),submit=d.createElement('button'),hint=d.createElement('p');
 container.className='cue-play-chat';container.hidden=true;container.setAttribute('aria-label','Cue Play group chat');
 messages.setAttribute('role','log');messages.setAttribute('aria-label','Group messages');
 input.type='text';input.placeholder='Message the group';input.setAttribute('aria-label','Group message');input.maxLength=300;input.required=true;
 submit.textContent='Send';submit.type='submit';hint.setAttribute('role','status');
 form.append(input,submit);container.append(...(inline?[form,messages,hint]:[messages,form,hint]));
 let room,seen='',unread=0,enabled=true;
 form.onsubmit=async e=>{
  e.preventDefault();
  if(!enabled||submit.disabled||!input.value.trim())return;
  submit.disabled=true;
  let sent=false;
  try{sent=await send?.(input.value);}catch{}
  if(sent)input.value='';
  hint.textContent=sent?'':'Not sent. Check the connection or wait a moment and try again.';
  submit.disabled=!enabled;
 };
 function paint(nextRoom,lines,online){
  if(room!==nextRoom){room=nextRoom;seen='';unread=0;input.value='';hint.textContent='';container.hidden=true;}
  if(enabled!==online){enabled=online;submit.disabled=!online;}
  const key=lines.map(x=>x.id).join(',');
  if(key!==seen){
   if(container.hidden&&lines.length&&!lines.at(-1)?.yours)unread++;
   seen=key;messages.replaceChildren(...lines.map(line=>{
    const li=d.createElement('li'),who=d.createElement('strong'),body=d.createElement('span');
    who.textContent=line.yours?'You':line.name;body.textContent=line.text;li.append(who,body);return li;
   }));
   if(!container.hidden)messages.scrollTop=messages.scrollHeight;
  }
 }
 return {container,paint,unread:()=>unread,toggle(){container.hidden=!container.hidden;if(!container.hidden){unread=0;messages.scrollTop=messages.scrollHeight;}}};
}
function mountScoreboard(d){
 const make=(tag,cls,text='')=>{const e=d.createElement(tag);e.className=cls;if(text)e.textContent=text;return e;};
 const board=make('section','cue-apa-tv-board');board.setAttribute('aria-label','APA match scoreboard');board.hidden=true;
 const cards=make('div','cue-apa-tv-cards'),center=make('div','cue-apa-tv-center'),meta=make('p','cue-apa-tv-meta'),announcer=make('div','cue-apa-tv-announcer');
 announcer.setAttribute('role','status');announcer.setAttribute('aria-live','polite');announcer.setAttribute('aria-atomic','true');
 const makePlayer=(i)=>{
  const card=make('div','cue-apa-tv-player'),who=make('div','cue-apa-tv-identity'),name=make('strong','cue-apa-tv-name'),rank=make('span','cue-apa-tv-rank'),
   score=make('strong','cue-apa-tv-score'),target=make('span','cue-apa-tv-target'),support=make('span','cue-apa-tv-support');
  card.dataset.side=i===0?'home':'away';who.append(name,rank);card.append(who,score,support,target);
  return {card,name,rank,score,target,support};
 };
 let slots=[];
 const versus=make('span','cue-apa-tv-vs','VS');versus.setAttribute('aria-hidden','true');
 center.append(versus,meta);board.append(cards,announcer);
 let key='';
 return {board,paint(value){
  board.hidden=!value;const next=value?JSON.stringify(value):'';
  if(next===key)return;key=next;
  if(!value){announcer.textContent='';return;}
  const apa=value.kind==='apa';
  board.setAttribute('aria-label',apa?'APA match scoreboard':'Cue Play scoreboard');
  if(slots.length!==value.players.length){
   slots=value.players.map((_,i)=>makePlayer(i));
   cards.replaceChildren(slots[0].card,center,...slots.slice(1).map(p=>p.card));
  }
  board.toggleAttribute('data-many',slots.length>2);
  const descriptions=value.players.map((p,i)=>{
   const slot=slots[i],won=value.winner===i,group=p.group?p.group[0].toUpperCase()+p.group.slice(1):'';
   slot.card.toggleAttribute('data-active',p.active);slot.card.toggleAttribute('data-winner',won);
   slot.name.textContent=p.name;slot.name.title=p.name;
   slot.rank.hidden=!apa;slot.target.hidden=!apa;
   slot.rank.textContent=apa?'SL '+p.level:'';
   slot.rank.title=apa?'APA skill level '+p.level:'';
   slot.score.textContent=String(p.score);
   slot.target.textContent=apa?'Race to '+p.target:'';
   slot.target.title=apa?'Race to '+p.target+' '+value.units:'';
   const status=!p.online?'Reconnecting':won?'Winner':p.active?'At table':'';
   const count=(n,unit)=>n+' '+unit+(n===1?'':'s');
   const detail=apa?[group,p.defense+' DS',p.matchPoints===null?'':p.matchPoints+' MP']:
    [count(p.stats.shots,'shot'),p.stats.potted+' potted',count(p.stats.fouls,'foul')];
   slot.support.textContent=[status,...detail].filter(Boolean).join(' · ');
   slot.support.title=apa?[status,p.defense+' defensive shots',p.matchPoints===null?'':p.matchPoints+' league match points'].filter(Boolean).join(', '):slot.support.textContent;
   return [p.name,p.score+' '+value.units,apa?'skill level '+p.level+', race to '+p.target:'',status,...(!apa?detail:[])].filter(Boolean).join(', ')+'.';
  });
  meta.textContent=(apa?[value.title,'Rack '+value.rack,value.innings+' innings',value.dead===null?'':value.dead+' dead']:[value.title,'Practice points']).filter(Boolean).join(' · ');
  announcer.textContent=descriptions.join(' ');
 }};
}
function mount({takeControl,reconnect,chat,openRoom,openBreaker,openRuling,openLobby,lobbyAction,refresh}={}){
 if(render||!root.document?.body)return;
 const d=root.document,el=(tag,klass)=>{const n=d.createElement(tag);n.className=klass;return n;};
 const box=el('aside','cue-play-session'),header=el('div','cue-play-session-header'),tools=el('div','cue-play-session-tools'),next=el('div','cue-play-session-next'),brand=el('strong','cue-play-session-brand'),context=el('span','cue-play-session-context');
 const details=el('span','cue-play-session-details'),control=el('button','cue-play-session-control'),chatButton=el('button','cue-play-session-control cue-play-chat-toggle'),chatUI=chatDrawer(chat,{inline:true});
 const preview=el('button','cue-play-chat-preview'),previewName=el('strong','cue-play-chat-preview-who'),previewText=el('span','cue-play-chat-preview-text');
 preview.type='button';preview.hidden=true;preview.append(previewName,previewText);
 chatUI.container.classList.add('cue-play-chat-inline');
 const scoreboard=mountScoreboard(d);
 const refreshButton=el('button','cue-play-session-control cue-play-status-refresh');
 refreshButton.hidden=true;refreshButton.type='button';refreshButton.textContent='Refresh';
 refreshButton.setAttribute('aria-label','Refresh');refreshButton.title='Reconnect and refresh your table';refreshButton.onclick=()=>refresh?.();
 chatUI.container.id='cue-play-full-chat';preview.setAttribute('aria-controls',chatUI.container.id);
 chatButton.type='button';chatButton.setAttribute('aria-controls',chatUI.container.id);chatButton.setAttribute('aria-expanded','false');chatButton.textContent='Chat';
 brand.textContent='Cue Play';control.type='button';box.hidden=true;box.setAttribute('aria-label','Active Cue Play session');details.setAttribute('role','status');
 tools.append(refreshButton,chatButton);header.append(brand,details,tools);next.append(context,control);
 box.append(header,chatUI.container,preview,next);d.body.append(box,scoreboard.board);
 const openStatus=()=>projected?.kind==='lobby'?openLobby?.():openRoom?.();
 if(openRoom||openLobby){brand.tabIndex=0;brand.setAttribute('role','button');brand.onclick=openStatus;brand.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openStatus();}};}
 chatButton.onclick=()=>{chatUI.toggle();update();};
 preview.onclick=()=>{if(chatUI.container.hidden){chatUI.toggle();update();chatButton.focus({preventScroll:true});}};
 d.addEventListener('keydown',e=>{if(e.key==='Escape'&&!chatUI.container.hidden){
  e.preventDefault();e.stopImmediatePropagation();chatUI.toggle();chatButton.focus({preventScroll:true});update();
 }},true);
 d.addEventListener('pointerdown',e=>{if(!chatUI.container.hidden&&!box.contains(e.target)){chatUI.toggle();update();}},true);
 let projected,raf=0,markObserver,turnKey='',idleFrom=0;
 function reserveHeader(bottom=0){
  const key='--cue-play-header-bottom',style=d.body.style,value=bottom?Math.ceil(bottom+5)+'px':'';
  if(style.getPropertyValue(key)===value)return;
  if(value)style.setProperty(key,value);else style.removeProperty(key);
 }
 function resize(){
  if(box.hidden)return;
  const toolbar=d.getElementById('workspaceTools'),bar=toolbar?.getBoundingClientRect(),actions=d.getElementById('workspaceTopActions');
  const rect=e=>{if(!e||getComputedStyle(e).visibility==='hidden')return null;const r=e.getBoundingClientRect();return r.width&&r.height?r:null;};
  const title=rect(d.getElementById('cue-chat-trainer-wordmark')),stage=d.getElementById('stageWrap');
  const panel=d.body.classList.contains('phone-controls-open')?rect(d.getElementById('panel')):null;
  const board=scoreboard.board,overlay=!!panel&&panel.left<164;
  box.toggleAttribute('data-panel-overlay',overlay);board.toggleAttribute('data-panel-overlay',overlay);
  if(overlay){reserveHeader();d.body.style.removeProperty('--cue-apa-tv-space');return;}
  const safeRight=Math.min(innerWidth-8,panel?panel.left-8:innerWidth-8);
  const actionRect=rect(actions);
  const right=Math.min(safeRight,actionRect&&bar&&actionRect.top<bar.bottom?actionRect.left-8:innerWidth-8);
  const leftEdge=Math.max(8,...[...(toolbar?.children||[])].filter(el=>el!==actions).map(el=>rect(el)).filter(r=>r&&r.top<(bar?.bottom||80)&&r.right<=right).map(r=>r.right+8));
  const titleEdge=title&&bar&&title.top<bar.bottom&&title.right>=leftEdge?title.right+8:0;
  const beside=titleEdge&&right-titleEdge>=156;
  const end=!beside&&title&&title.left>leftEdge+120?Math.min(right,title.left-8):right;
  const start=beside?titleEdge:leftEdge,width=Math.floor(end-start),inRow=!!bar?.height&&width>=148;
  const limit=Math.min(beside?286:258,inRow?width:Math.max(1,safeRight-8));
  const max=limit+'px';if(box.style.getPropertyValue('--cue-status-width')!==max)box.style.setProperty('--cue-status-width',max);
  box.dataset.position=inRow?(beside?'beside-title':'in-toolbar'):'below-toolbar';
  box.toggleAttribute('data-compact',limit<210);
  const x=inRow?(beside?start:start+(width-box.offsetWidth)/2):Math.max(8,(safeRight+8-box.offsetWidth)/2);
  const y=inRow?bar.top+Math.max(0,(bar.height-box.offsetHeight)/2):Math.max(bar?.bottom||0,8)+3;
  const left=Math.max(8,Math.min(safeRight-box.offsetWidth,x))+'px',top=Math.max(4,y)+'px';
  if(box.style.left!==left)box.style.left=left;
  if(box.style.top!==top)box.style.top=top;
  const bottom=box.getBoundingClientRect().bottom;
  const workspace=!!stage&&d.body.classList.contains('trainer-workspace')&&d.body.classList.contains('phone-focus');
  reserveHeader(workspace?bottom:0);
  if(board.hidden){d.body.style.removeProperty('--cue-apa-tv-space');return;}
  if(workspace){
   const r=stage.getBoundingClientRect(),edge=Math.max(8,r.left),right=Math.max(edge+1,Math.min(safeRight,r.right));
   const strip=Math.min(740,right-edge),left=edge+(right-edge-strip)/2,w=strip+'px';
   if(board.style.width!==w)board.style.width=w;
   const room=Math.ceil(board.getBoundingClientRect().height)+8+'px';
   if(d.body.style.getPropertyValue('--cue-apa-tv-space')!==room)d.body.style.setProperty('--cue-apa-tv-space',room);
   board.style.left=left+'px';board.style.top=(r.bottom+4)+'px';board.dataset.dock='below-table';
  }else{
   d.body.style.removeProperty('--cue-apa-tv-space');
   board.style.width=Math.min(470,innerWidth-16)+'px';
   board.style.left=Math.max(8,(innerWidth-board.offsetWidth)/2)+'px';
   board.style.top=(bottom+5)+'px';board.dataset.dock='below-status';
  }
 }
 function soon(){if(!raf)raf=root.requestAnimationFrame(()=>{raf=0;resize();});}
 function update(){
  projected=trainer||lobby||play||readPlay();
  box.hidden=!projected;
  const board=projected?.scoreboard;
  scoreboard.paint(board);box.toggleAttribute('data-scoreboard',!!board);
  d.body.toggleAttribute('data-cue-apa-ruling',!!projected?.decision);
  if(!projected){chatUI.paint(null,[],false);preview.hidden=true;turnKey='';reserveHeader();d.body.style.removeProperty('--cue-apa-tv-space');return;}
  const key=(projected.room||'')+'|'+(projected.turnKey||'');
  if(turnKey!==key){turnKey=key;idleFrom=Date.now();}
  brand.setAttribute('aria-label',projected.kind==='lobby'?'Open Cue Play waiting list':'Open active Cue Play room');
  box.dataset.tone=projected.tone||'waiting';
  box.toggleAttribute('data-idle',!projected.moving&&['mine','other'].includes(projected.tone)&&Date.now()-idleFrom>=12000);
  refreshButton.hidden=!projected.refresh;chatButton.hidden=!projected.chat;
  if(projected.chat){
   chatUI.paint(projected.room,projected.chat,projected.chatReady);
   const unread=chatUI.unread();chatButton.textContent=unread?'Chat ('+unread+')':'Chat';
   chatButton.setAttribute('aria-expanded',String(!chatUI.container.hidden));
  }else chatUI.paint(null,[],false);
  const latest=projected.chat?.at(-1);
  preview.hidden=!latest||!chatUI.container.hidden;
  if(latest){
   const name=latest.yours?'You':tidy(latest.name,'Player');
   if(previewName.textContent!==name)previewName.textContent=name;
   if(previewText.textContent!==latest.text)previewText.textContent=latest.text;
   preview.setAttribute('aria-label','Open chat. Latest message from '+name+': '+latest.text);
  }
  const lens=d.body.classList.contains('table-3d')?'3D':'2D';
  const ctx=[lens,projected.title].filter(Boolean).join(' · ');
  if(context.textContent!==ctx)context.textContent=ctx;
  if(details.textContent!==projected.turn)details.textContent=details.title=projected.turn||'';
  details.hidden=!projected.turn;
  box.dataset.kind=projected.kind;box.dataset.view=lens;
  const action=projected.control?.retry&&projected.refresh?null:projected.control;
  context.hidden=!chatUI.container.hidden;next.hidden=context.hidden&&!action;
  control.hidden=!action;
  if(action){control.textContent=action.label;control.disabled=!!action.disabled;if(action.aria)control.setAttribute('aria-label',action.aria);else control.removeAttribute('aria-label');}
  soon();
 }
 control.onclick=()=>{const action=projected?.control;if(action&&!control.disabled){if(projected?.kind==='lobby')lobbyAction?.(action);else if(action.decision)openRuling?.();else if(action.breaker)openBreaker?.();else if(action.open)openRoom?.();else if(action.retry)reconnect?.();else takeControl?.(action.target);}};
 render=update;
 const observer=new MutationObserver(update);
 const sizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(soon):null;
 const stage=d.getElementById('stageWrap');if(stage)sizeObserver?.observe(stage);
 sizeObserver?.observe(box);
 sizeObserver?.observe(scoreboard.board);
 observer.observe(d.body,{attributes:true,attributeFilter:['class']});
 const observeMark=()=>{
  const mark=d.getElementById('cue-chat-trainer-wordmark');
  if(mark){markObserver=new MutationObserver(soon);markObserver.observe(mark,{attributes:true,attributeFilter:['style']});}
  update();
 };
 if(d.readyState==='loading')root.addEventListener('DOMContentLoaded',observeMark,{once:true});else observeMark();
 const storage=e=>{if(e.key===KEY)update();};
 root.addEventListener('storage',storage);root.addEventListener('resize',soon);
 const clock=root.setInterval(update,3500);
 root.addEventListener('pagehide',()=>{root.clearInterval(clock);observer.disconnect();sizeObserver?.disconnect();markObserver?.disconnect();root.removeEventListener('storage',storage);root.removeEventListener('resize',soon);},{once:true});
 update();
}
return {trainerState,scoreState,leagueState,decisionState,matchHost,playState,chatDrawer,mount,setPlay,setTrainer,setLobby,readPlay};
});
