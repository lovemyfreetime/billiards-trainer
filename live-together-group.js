/* A Cue Play roster stays in the same signed room while its activity changes. */
(function(root){'use strict';
const C=root.BilliardsTogether,M=root.BilliardsTogetherMatch,U=root.BilliardsLiveUI;
const flag=new URLSearchParams(location.search).get('cueGroup')==='1',RESUME='cue-play-resume-current-tab';
const area=()=>root.BilliardsBundledAndroid?'localStorage':'sessionStorage';
const load=()=>C.load(area(),RESUME);
const save=(token,nearby)=>C.store(area(),RESUME,{token,nearby,at:Date.now()});
let room,view,timer,redirect,adapter,guest,roomPanel,chat,run,revision=0,stateKey='',notice='';
function note(text){notice=text;if(roomPanel?.d.open)drawPanel();guest?.status?.(text);}
function navigate(api,s){
 if(!api||!s?.scene||s.phase==='ended'||!api.mine())return;
 const kind=s.scene.kind,host=s.leader===api.id,p=location.pathname;
 const atPlay=p.endsWith('/play.html'),atGuest=p.endsWith('/live-join.html');
 if(kind==='trainer'?!atPlay&&!atGuest:host?atPlay&&flag:atGuest&&flag){if(redirect){clearTimeout(redirect.timer);redirect=null;}return;}
 const path=kind==='trainer'?'index.html?train=1&cueGroup=1':host?'play.html?cueGroup=1':'live-join.html?cueGroup=1';
 if(redirect?.path===path)return;
 if(redirect)clearTimeout(redirect.timer);
 save(api.token,api.nearby);
 // An elected/returning coordinator can finish sending the signed scene
 // commit before its page closes. Other members recover it from the journal.
 redirect={path,timer:setTimeout(()=>{location.replace(new URL(path,location.href).href);},700)};
}
function roster(){
 if(!flag)return null;
 const seats=view?.state?.seats||M.recent()?.confirmed?.seats;
 return Array.isArray(seats)?seats:null;
}
function names(game){
 const seats=roster();if(!seats||seats.length<game.min)return null;
 return seats.slice(0,game.max).map(p=>p.name.slice(0,28));
}
function storeKey(){return 'cue-play-group-game:'+room.token;}
function prepareGame(next){
 if(!flag)return;
 const s=view?.state;
 if(!room||!view?.leader||!view.quorum||s.scene?.kind!=='play')throw Error('Wait for the Cue Play group to reconnect.');
 const unused=[...s.seats],ids=next.players.map(p=>{
  const i=unused.findIndex(x=>x.name.slice(0,28)===p.name);
  if(i===-1)throw Error('Use names from this Cue Play group. Extra group members can watch.');
  return unused.splice(i,1)[0].id;
 });
 run={scene:s.scene.key,game:next.game,ids,rev:Math.max(revision+1,Date.now())};
 C.store(area(),storeKey(),run);stateKey='';
}
function playerView(state,id){
 const L=root.BilliardsLivePlay,i=run.ids.indexOf(id);
 if(i>=0)return L.view(state,i);
 const first=state.players.map((_p,n)=>L.view(state,n)).find(Boolean);
 return first?{...first,you:-1,private:{},actions:[]}:null;
}
function publish(only){
 if(!flag||!room||!view?.leader||!view.quorum)return;
 const state=adapter?.getState?.();
 if(!state||!run||state.game!==run.game||run.scene!==view.state.scene?.key)return;
 const value=JSON.stringify(state);
 if(value!==stateKey){
  stateKey=value;revision=Math.max(run.rev||0,revision+1,Date.now());run.rev=revision;C.store(area(),storeKey(),run);
 }else if(!only)return;
 for(const {id} of view.state.seats){
  if(id===room.id||only&&id!==only)continue;
  const data=playerView(state,id);
  if(data)void room.gameSend(id,{kind:'play',revision,data}).catch(()=>{});
 }
}
function drawPanel(){
 if(!roomPanel)return;
 const s=view?.state,body=roomPanel.body,actions=roomPanel.actions;
 body.replaceChildren(U.node('p',notice||'The same group is connected in Billiards Play.'));
 if(s)body.append(U.node('p',s.seats.map(x=>x.name).join(' · ')));
 actions.replaceChildren();
 if(room)actions.append(U.button('Refresh',reconnect));
 if(room?.media)actions.append(U.button('Voice and video',e=>room.media.open(e.currentTarget)));
 if(s?.roomUx===1&&view?.mine){
  chat ||= root.BilliardsCuePlayStatus?.chatDrawer(text=>room?.chat(text));
  if(chat){
   chat.container.classList.add('cue-play-chat-in-panel');
   chat.paint(view.room,view.chat||[],view.quorum);
   const toggle=U.button('Group chat',()=>{chat.toggle();toggle.setAttribute('aria-expanded',String(!chat.container.hidden));});
   toggle.setAttribute('aria-expanded',String(!chat.container.hidden));
   body.append(toggle,chat.container);
  }
 }
 if(view?.leader&&s?.scene?.kind==='play'){
  const back=U.button('Return group to Trainer',()=>void room.go('trainer').catch(e=>note(e.message)));
  back.disabled=!view.can;actions.append(back);
 }
}
function openPanel(opts){
 if(!flag)return false;
 roomPanel ||=U.panel('Cue Play group',{dock:'play'});
 drawPanel();roomPanel.open(opts);return true;
}
function hello(){
 const s=view?.state;if(!room||!view?.mine||s.scene?.kind!=='play')return;
 const others=view.leader?s.seats.filter(x=>x.id!==room.id).map(x=>x.id):[s.leader];
 for(const id of others)void room.gameHello(id).catch(()=>{});
}
async function connect(){
 if(!flag||room)return;
 const pending=load();
 if(!C.fmt(pending?.token)||Date.now()-pending.at>C.retain){note('Open Cue Play to join a match.');return;}
 try{
  room=await M.open({token:pending.token,nearby:pending.nearby,status:note,change(value){
   const old=view;view=value;
   if(room&&value.mine)navigate(room,value.state);
   if(old?.quorum!==value.quorum||old?.hostOnline!==value.hostOnline||old?.state?.seq!==value.state?.seq){hello();if(roomPanel?.d.open)drawPanel();}
   else if(chat&&roomPanel?.d.open)chat.paint(value.room,value.chat||[],value.quorum);
  },gameReady(id){if(view?.leader)publish(id);},gameMessage(id,m){
   if(view?.leader){
    if(m?.kind==='refresh'){publish(id);return;}
    const s=adapter?.getState?.(),seat=run?.ids.indexOf(id)??-1;
    if(seat<0||m?.kind!=='playAction'||m.revision!==revision)return;
    const event=root.BilliardsLivePlay.action(s,seat,m,revision);
    if(!event)return;
    const result=adapter.applyAction(event,seat,{id:m.id});
    if(!result?.ok)void room.gameSend(id,{kind:'error',message:result?.message||'That choice is no longer available.'}).catch(()=>{});
    publish(id);
   }else guest?.message?.(m);
  }});
  if(view?.mine){
   run=C.load(area(),storeKey());
   if(run?.scene!==view.state.scene?.key)run=null;
   navigate(room,view.state);
  }
  hello();
  timer ||= setInterval(()=>{hello();if(!view?.leader&&view?.state?.leader)void room?.gameSend(view.state.leader,{kind:'refresh'}).catch(()=>{});},4500);
 }catch(e){note(e.message||'Could not reconnect to the group.');}
}
function mountHost(value){if(flag){adapter=value;void connect();}}
function mountGuest(value){if(flag){guest=value;void connect();return true;}return false;}
async function action(data){
 const to=view?.state?.leader;
 if(!room||!to||!await room.gameSend(to,data))throw Error('The group host is reconnecting.');
}
function reconnect(){
 room?.resync();hello();
 if(room&&view?.state?.leader&&!view.leader)void room.gameSend(view.state.leader,{kind:'refresh'}).catch(()=>{});
}
addEventListener('pagehide',e=>{if(!e.persisted){clearInterval(timer);room?.close();}});
addEventListener('pageshow',e=>{if(e.persisted)reconnect();});
addEventListener('online',reconnect);
root.BilliardsCueGroup={active:()=>flag,ready:()=>!!view?.mine&&!!view.quorum,navigate,roster,names,prepareGame,publish,openPanel,mountHost,mountGuest,action,reconnect,
 keepCallForNavigation:()=>room?.media?.prepareNavigation()};
})(globalThis);
