/* Seat-filtered Play views for live invitations. Real-table scoring remains host-owned. */
(function(root,factory){const common=typeof module==='object'&&module.exports;
const api=factory(root,common?require('./play-engine.js'):root.BilliardsPlay,common?require('./play-catalog.js'):root.BilliardsCatalog);
if(common)module.exports=api;else root.BilliardsLivePlay=api;
})(globalThis,function(root,E,C){'use strict';
function actions(s,seat){
 if(!s?.players[seat]||s.localPaused||seat===(s.localHostSeat??-1)||seat!==(s.phase==='vote'?s.voteSeat:s.active)||s.phase==='result')return [];
 if(s.game==='poker'&&s.phase==='choose')return ['choose'];
 if(s.game==='saboteur'&&s.phase==='vote')return ['vote'];
 if(s.game==='battleship'&&s.phase==='fleet')return ['fleet-shuffle','fleet-lock'];
 if(s.game==='blackjack'&&s.phase==='ready')return ['stand'];
 return [];
}
function view(s,seat){
 if(!s?.players[seat]||seat===(s.localHostSeat??-1))return null;
 const p=s.players[seat],personal={};
 if(['poker','blackjack'].includes(s.game))personal.hand=(p.hand||[]).map(E.cardLabel);
 if(s.game==='poker'&&s.active===seat&&s.phase==='choose')personal.choices=s.pending.map(E.cardLabel);
 if(['kelly','bounty'].includes(s.game))personal.target=p.target;
 if(s.game==='saboteur')personal.role=seat===s.saboteur?'Saboteur':'Crew';
 if(s.game==='battleship'){personal.fleet=[...p.fleet];personal.attacks=(p.attacks||[]).map(cell=>({cell,hit:s.players[1-seat].fleet.includes(cell)}));}
 if(s.game==='blackjack')personal.total=C.total(p.hand);
 return {game:s.game,name:E.games[s.game].name,phase:s.phase,round:s.round,rack:s.rack,shots:s.shots,active:s.phase==='vote'?s.voteSeat:s.active,paused:!!s.localPaused,
  players:s.players.map((p,i)=>({name:p.name,stat:C.games[s.game]?C.stat(s,i):s.game==='killer'?p.lives+' lives':s.game==='poker'?p.hand.length+' cards':s.game==='ghost'?(s.points||[0,0]).join(' – '):'Balls '+(i*5+1)+'–'+(i*5+5)})),
  you:seat,private:personal,actions:actions(s,seat),result:s.result?{winners:s.result.winners}:null};
}
function action(s,seat,actual,available){
 if(!actual||!actions(s,seat).includes(actual.type)||!available||!Number.isInteger(actual.revision)||actual.revision!==available||typeof actual.id!=='string'||!/^[\w-]{8,64}$/.test(actual.id))return null;
 if(actual.type==='choose'&&![0,1].includes(actual.index))return null;
 if(actual.type==='vote'&&(!Number.isInteger(actual.index)||actual.index< -1||actual.index>=s.players.length))return null;
 return {type:actual.type,...(['choose','vote'].includes(actual.type)?{index:actual.index}:{})};
}
let bridge,ui,now=null,revision=0,setupShare=null,epoch=0;
const peers=new Map(),creating=new Set();
const together=()=>root.BilliardsTogetherPlay?.enabled();
const roomKey='cue-play-host-room-v1',roster=s=>s&&JSON.stringify([s.localHostSeat??-1,s.players.map(p=>p.name)]);
const roomArea=()=>root.BilliardsBundledAndroid?'localStorage':'sessionStorage';
const rooms=()=>root.BilliardsTogether?.load(roomArea(),roomKey);
const keepRoom=(rosterId=roster(state()))=>root.BilliardsTogether?.store(roomArea(),roomKey,{roster:rosterId,revision,tokens:[...peers].map(([seat,{peer}])=>[seat,peer.token])});
let pulse;
function roomStatus(){
 const s=state(),seated=[...peers].find(([,m])=>m.peer.connected());
 const projected=s&&seated?view(s,seated[0]):null;
 root.BilliardsCuePlayStatus?.setPlay(projected?{...projected,you:s.localHostSeat}:null);
 if(seated&&!pulse)pulse=root.setInterval(roomStatus,5000);
 if(!seated&&pulse){root.clearInterval(pulse);pulse=null;}
}
function mount(value){bridge=value;resume();}
function state(){return bridge?.getState?.()||null;}
function closeOne(seat){
 const member=peers.get(seat);if(!member)return;
 if(member.peer.connected())member.peer.send({kind:'ended'}).catch(()=>{}).finally(()=>member.peer.close());
 else member.peer.close();
 member.share.box.remove();peers.delete(seat);roomStatus();
}
function end(){epoch++;creating.clear();for(const seat of [...peers.keys()])closeOne(seat);if(together())keepRoom(null);now=null;refresh();}
function changingGame(next){
 if(!together()||roster(state())!==roster(next)){end();return;}
 now=null;
}
function suspend(){
 if(!together()){end();return;}
 if(peers.size)keepRoom();
 epoch++;creating.clear();for(const {peer} of peers.values())peer.close();
 peers.clear();now=null;roomStatus();
}
async function resume(){
 const data=together()&&rooms(),s=state();
 if(!s||data?.roster!==roster(s)||!Array.isArray(data.tokens))return;
 if(Number.isSafeInteger(data.revision))revision=Math.max(revision,data.revision+1);
 const requested=epoch;
 await Promise.all(data.tokens.filter(([seat,token])=>view(s,seat)&&root.BilliardsTogether.fmt(token)).map(([seat,token])=>make(seat,s.players[seat].name,true,token)));
 if(epoch===requested&&peers.size)keepRoom();
}
function publish(){
 const current=state();roomStatus();if(!current)return;
 const key=JSON.stringify(current);if(key===now)return;now=key;revision++;
 for(const [seat,item] of peers){
  if(!view(current,seat)){closeOne(seat);continue;}
  if(item.peer.connected())item.peer.send({kind:'play',revision,data:view(current,seat)}).catch(()=>{});
 }
 if(peers.size&&together()&&!creating.size)keepRoom();
}
function refresh(){
 if(!ui)return;
 const {node,button}=root.BilliardsLiveUI,s=state();ui.body.replaceChildren();
 if(root.BilliardsTogetherNetwork?.lobbyEnabled())ui.body.append(root.BilliardsLiveUI.lobbyLink());
 if(!together()&&!root.BilliardsLive?.available()){ui.body.append(node('p','Online invites aren’t enabled in this build.'));return;}
 if(!s){
  ui.body.append(node('p',root.BILLIARDS_TOGETHER_CONFIG?.firebase?.public
   ?'Anyone can host. Choose a game, then send each player their own link or QR.'
   :'Start a Billiards Play game first. Then open Cue Play to send each player their own link or QR.'));
  if(bridge?.chooseGame)ui.body.append(button('Choose a game',()=>{ui.d.close();bridge.chooseGame();}));
  if(together())ui.body.append(root.BilliardsLiveUI.cuePlayInviteEntry(true,{hostHint:false}));
  return;
 }
 if(!together()&&!root.BilliardsLive.available()){root.BilliardsLiveUI.hostSetup(ui.body);return;}
 const seats=s.players.length-(Number.isInteger(s.localHostSeat)?1:0);
 ui.body.append(node('h3','Invite players'),node('p',seats?'Tap Invite next to a name, then share its link or QR with that player. They get their own view. You record the shots and score here.':'There are no guest seats in this game. Start a game with more players to send live invites.'));
 s.players.forEach((player,seat)=>{
  if(seat===(s.localHostSeat??-1))return;
  const entry=node('div','','live-seat');entry.append(node('strong',player.name));const item=peers.get(seat);
  if(item)entry.append(item.share.box,button('Revoke invite',()=>{closeOne(seat);if(together())keepRoom();refresh();}));
  else if(creating.has(seat))entry.append(node('span','Preparing invite…'));
  else{entry.append(button('Invite',()=>void make(seat,player.name,false)));if(together()&&s.shots>0)entry.append(button('Invite to continue',()=>void make(seat,player.name,true)));}
  ui.body.append(entry);
 });
 if(!setupShare||setupShare.game!==s.game)setupShare={game:s.game,box:root.BilliardsLiveUI.gameShare(s.game,E.games[s.game].name)};
 ui.body.append(setupShare.box);
}
async function make(seat,name,continued,resumeToken){
 const U=root.BilliardsLiveUI,L=root.BilliardsLive;
 if(peers.has(seat)||creating.has(seat))return;
 const requested=epoch;creating.add(seat);refresh();
 publish();let share,peer;
 const sendView=()=>{const s=state(),data=view(s,seat);if(data&&peer.connected())peer.send({kind:'play',revision,data}).catch(()=>{});};
 const args={role:'host',name,continued,resumeToken,game:E.games[state().game].name,status(status){share?.paint(status);roomStatus();if(status==='relay'||status==='direct')sendView();},message(msg){
  if(msg?.kind==='hello'){sendView();return;}
  if(msg?.kind!=='playAction')return;
  const event=action(state(),seat,msg,revision),item=peers.get(seat);
  if(!event||!item||item.last===msg.id){peer.send({kind:'error',message:'That choice is no longer available.'}).catch(()=>{});sendView();return;}
  const result=bridge.applyAction(event,seat,{id:msg.id});item.last=msg.id;
  if(!result?.ok)peer.send({kind:'error',message:result?.message||'That choice could not be recorded.'}).catch(()=>{});
  sendView();
 }};
 try{
  peer=together()?await root.BilliardsTogetherPlay.pair(args):L.pair(args);
  if(requested!==epoch||!creating.has(seat)){peer.close();return;}
  share=together()?root.BilliardsTogetherUI.shareBox(peer.token,'play',continued,args.game):U.shareBox(peer,'Join '+name+' in Billiards Play');
  peers.set(seat,{peer,share});if(together()&&!resumeToken)keepRoom();peer.start();
 }catch{ui?.body.append(U.node('p','Could not create the invitation. Try again.'));}
 finally{if(requested===epoch){creating.delete(seat);refresh();}}
}
function open(panelOptions){
 if(!ui)ui=root.BilliardsLiveUI.panel(together()?'Cue Play':'Invite to Billiards Play',{dock:'play'});
 refresh();ui.open(panelOptions);
}
return {view,actions,action,mount,publish,end,changingGame,suspend,resume,open};
});
