(function(root){'use strict';
const by=id=>document.getElementById(id),L=root.BilliardsLive,U=root.BilliardsLiveUI,H=root.BilliardsHandoff;
const ns='http://www.w3.org/2000/svg',section=by('liveView'),status=by('liveStatus'),join=by('liveJoin'),title=by('liveTitle');
const originalHash=location.hash,invitation=L.invitation(originalHash),token=originalHash.startsWith('#together=')&&root.BilliardsTogether?.readInvite(originalHash.slice(10).split('.')[0]);
let peer,kind,data,revision=0,serial=0,privateVisible=false,waiting=false,aimTimer,privateBox=null,shotButton=null,canvas=null,lastAim={x:.75,y:.5};
let checkpoint,lastHost=0,handoff=false,ended=false,paused=false,standbyAt=0,roomID;
const reserve=L.available()&&invitation?{token:L.random(),relay:L.hostEndpoint().href,claim:L.random()}:null;
const say=value=>{if(status.textContent!==value)status.textContent=value;};
const el=U.node,bt=U.button;
function svg(tag,attrs={},text){const e=document.createElementNS(ns,tag);for(const [key,val] of Object.entries(attrs))e.setAttribute(key,String(val));if(text)e.textContent=text;return e;}
function resetSecret(){privateVisible=false;if(privateBox){privateBox.hidden=true;privateBox.replaceChildren();}const toggle=by('livePrivateToggle');if(toggle)toggle.textContent='Show my private view';}
addEventListener('blur',resetSecret);
document.addEventListener('visibilitychange',()=>{if(document.hidden)resetSecret();});
function standby(){
 if(kind!=='table'||!peer?.direct()||Date.now()-standbyAt<1000)return;
 standbyAt=Date.now();peer.sendDirect({kind:'standby',canHost:!!reserve,returnTo:reserve}).catch(()=>{standbyAt=0;});
}
function takeOver(){
 if(handoff||ended||!checkpoint||!reserve||!H.stage(checkpoint,'guest',reserve))return;
 handoff=true;paused=true;updateShotButton();say('Restoring your table, score, and turn…');
 const u=new URL('./',location.href);u.searchParams.set('train','1');u.searchParams.set('liveResume','1');location.replace(u.href);
}
function connect(){
 if(peer&&!ended)return;
 if(!invitation){say('This invite is incomplete. Ask the host for a new link.');return;}
 if(!L.supported()){say('This browser can’t open live invites.');return;}
 join.hidden=true;
 const saved=H.rejoin(),entry=saved?.alternate||saved?.current,
  preferred=entry?.token===invitation.token&&entry.relay===invitation.relay?entry.claim:undefined;
 let failed=false;
 peer=L.pair({role:'guest',...invitation,claim:preferred,status(s){
  if(handoff||ended)return;
  if(s==='relay'||s==='direct'){paused=false;peer.send({kind:'hello'}).catch(()=>{});if(!data)say('Getting the table…');standby();return;}
  if(s==='unavailable'||s==='waiting'||s==='reconnecting'){
   if(s==='unavailable'){
    failed=true;join.hidden=false;join.textContent='Try to rejoin';
   }
   resetSecret();waiting=false;paused=true;updateShotButton();
   if(kind==='table'&&data){say(checkpoint?'Connection interrupted. The last settled table is saved.':'Connection interrupted. Waiting for the host…');return;}
   data=null;kind=null;revision=0;serial=0;section.hidden=true;
  }
  say(({connecting:'Connecting…',waiting:'Waiting for the host. Keep the Trainer open.',reconnecting:'Connection interrupted. Reconnecting…',unavailable:'The session isn’t available right now. Try again when the host is back.'})[s]);
 },rejoined(){
  serial=0;revision=0;waiting=false;paused=false;standbyAt=0;
 },directLost(){
  if(checkpoint&&Date.now()-lastHost>6700)takeOver();
 },message(m,via){
  if(handoff||ended)return;lastHost=Date.now();
  if(m?.kind==='ended'){ended=true;H.forgetRoute(roomID,invitation.token);resetSecret();section.hidden=true;peer.close();say('The host ended this session.');return;}
  if(m?.kind==='host-alive'){paused=m.paused===true;updateShotButton();standby();return;}
  if(via.direct&&m?.kind==='checkpoint'&&kind==='table'){
   H.unpack(m.payload).then(cp=>{
    if(handoff||ended||!peer.direct()||checkpoint&&(checkpoint.room!==cp.room||checkpoint.seq>cp.seq))return;
    if(H.remember(cp,'guest')){
     checkpoint=cp;peer.sendDirect({kind:'checkpoint-ack',room:cp.room,seq:cp.seq}).catch(()=>{});
    }
   }).catch(()=>{});
   return;
  }
  if(via.direct&&m?.kind==='host-leaving'&&checkpoint?.room===m.room&&checkpoint.seq===m.seq){
   peer.sendDirect({kind:'handoff-received',room:m.room,seq:m.seq}).catch(()=>{}).finally(takeOver);
   return;
  }
  if(m?.kind==='error'){waiting=false;updateShotButton();say(typeof m.message==='string'?m.message:'That action was not available.');if(kind==='play')paintPrivate();return;}
  if(m?.kind==='play'&&m.data?.players?.length&&Number.isInteger(m.revision)&&m.revision>=revision){
   if(kind!=='play'){kind='play';section.replaceChildren();}
   if(m.revision!==revision)waiting=false;revision=m.revision;data=m.data;paintPlay();return;
  }
  if(m?.kind==='table'&&Array.isArray(m.data?.balls)&&Number.isInteger(m.serial)&&m.serial>serial){
   if(roomID!==m.room&&H.rememberRoute(m.room,'guest',peer))roomID=m.room;
   paintTable(m);
  }
 }});
 join.onclick=()=>{if(failed){peer.close();peer=null;connect();}};
 peer.start();
}
join.onclick=connect;
addEventListener('hashchange',()=>{
 if(location.hash===originalHash)return;
 peer?.close();location.reload();
});
addEventListener('pagehide',e=>{root.BilliardsCuePlayStatus?.setPlay(null);if(!e.persisted||!token)peer?.close();});
addEventListener('pageshow',e=>{if(e.persisted&&token&&!ended)peer?.reconnect?.();else if(e.persisted&&invitation)location.reload();});
const group=root.BilliardsCueGroup;
if(group?.active()){
 const retry=bt('Reconnect',()=>{say('Reconnecting to your group…');group.reconnect();});status.after(retry);join.hidden=true;
 say('Reconnecting to your group…');
 group.mountGuest({status:say,message(m){
  if(m?.kind==='error'){waiting=false;say(m.message);if(data)paintPrivate();return;}
  if(m?.kind!=='play'||!m.data?.players?.length||!Number.isInteger(m.revision)||m.revision<revision)return;
  if(kind!=='play')section.replaceChildren();
  kind='play';if(m.revision!==revision)waiting=false;revision=m.revision;data=m.data;paintPlay();
 }});
 peer={send:group.action,reconnect:group.reconnect,close(){}};
}else if(token&&root.BilliardsTogetherPlay.enabled()){
 const retry=bt('Reconnect',()=>{if(!ended){say('Reconnecting…');peer?.reconnect?.();}});
 retry.hidden=true;status.after(retry);
 addEventListener('online',()=>{if(!ended)peer?.reconnect?.();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!ended&&waiting)peer?.reconnect?.();});
 join.hidden=true;say('Opening your invitation…');
 root.BilliardsTogetherPlay.pair({role:'guest',token,status(s){
  if(s==='reconnecting'){resetSecret();waiting=true;retry.hidden=false;say('Connection interrupted. Reconnecting…');}
 },preview(meta){
  const words=root.BilliardsTogether.uiText('play',meta.continued,meta.game);
  title.textContent=meta.game;say(words.text);join.hidden=false;join.textContent=words.join;
  join.onclick=()=>{join.hidden=true;say('Connecting…');peer.accept();};
 },taken(){say('This invite is already reserved for another device.');},
 message(m){
  if(m.kind==='ended'){ended=true;retry.hidden=true;root.BilliardsCuePlayStatus?.setPlay(null);resetSecret();section.hidden=true;peer.close();say('The host ended this game invite.');return;}
  if(m.kind==='error'){waiting=false;say(m.message);if(data)paintPrivate();return;}
  if(m.kind==='play'&&m.data?.players?.length&&Number.isInteger(m.revision)&&m.revision>=revision){
   if(kind!=='play'){kind='play';section.replaceChildren();}
   kind='play';waiting=false;retry.hidden=true;revision=m.revision;data=m.data;paintPlay();
  }
 }}).then(p=>{peer=p;if(p.accepted()){waiting=true;say('Reconnecting to your seat…');retry.hidden=false;}p.start();}).catch(()=>say('This game invite is unavailable.'));
}else if(invitation)connect();
if(!group?.active()&&!token&&!L.available()&&root.BilliardsHostRelay?.enabled()){
 const setup=bt('Set up hosting',()=>root.BilliardsHostRelay.begin().catch(e=>say(e.message)));
 document.querySelector('.live-guest header')?.append(setup);
}
function paintPlay(){
 if(token)root.BilliardsCuePlayStatus?.setPlay(data);
 const refocus=privateVisible&&privateBox?.contains(document.activeElement);
 section.hidden=false;title.textContent=data.name;say(data.paused?'Game paused':data.result?'Game finished':(data.players[data.active]?.name||'Player')+' is up');
 const info=el('p',(data.you>=0?'Your seat · '+data.players[data.you].name:'Watching with your Cue Play group')+' · Round '+data.round);
 const list=el('ul',null,'live-scores');
 data.players.forEach((p,i)=>list.append(el('li',p.name+' · '+p.stat,i===data.active?'active':'')));
 if(!Object.keys(data.private||{}).length&&!data.actions?.length){
  privateVisible=false;privateBox=null;section.replaceChildren(info,list);return;
 }
 const toggle=bt(privateVisible?'Hide my private view':'Show my private view',()=>{
  privateVisible=!privateVisible;toggle.textContent=privateVisible?'Hide my private view':'Show my private view';paintPrivate();
 });toggle.id='livePrivateToggle';
 privateBox=el('section',null,'live-private');section.replaceChildren(info,list,toggle,privateBox);paintPrivate();
 if(refocus)toggle.focus({preventScroll:true});
}
function paintPrivate(){
 if(!privateBox)return;
 privateBox.replaceChildren();privateBox.hidden=!privateVisible;if(!privateVisible||!data?.private)return;
 const p=data.private;privateBox.append(el('h2','Only your view'));
 if(p.hand)privateBox.append(el('p','Hand · '+(p.hand.join('  ')||'No cards yet')));
 if(p.total!==undefined)privateBox.append(el('p','Total · '+p.total));
 if(p.target!==undefined)privateBox.append(el('p','Secret ball · '+p.target));
 if(p.role)privateBox.append(el('p','Role · '+p.role));
 if(p.fleet)privateBox.append(el('p','Fleet · '+p.fleet.map(cell=>String.fromCharCode(65+Math.floor(cell/3))+(cell%3+1)).join(', ')));
 if(p.attacks?.length)privateBox.append(el('p','Attacks · '+p.attacks.map(a=>String.fromCharCode(65+Math.floor(a.cell/3))+(a.cell%3+1)+(a.hit?' hit':' miss')).join(', ')));
 if(!Object.keys(p).length)privateBox.append(el('p','No private information for this seat.'));
 function action(label,type,index){
  const b=bt(label,()=>{
   waiting=true;paintPrivate();
   peer.send({kind:'playAction',type,index,revision,id:L.random(12)}).catch(()=>{waiting=false;paintPrivate();say('Could not send that choice.');});
  });b.disabled=waiting;privateBox.append(b);
 }
 if(data.actions.includes('choose'))p.choices?.forEach((c,i)=>action('Keep '+c,'choose',i));
 if(data.actions.includes('vote')){data.players.forEach((p,i)=>action(p.name,'vote',i));action('Abstain','vote',-1);}
 if(data.actions.includes('stand'))action('Stand','stand');
 if(data.actions.includes('fleet-shuffle'))action('Shuffle my fleet','fleet-shuffle');
 if(data.actions.includes('fleet-lock'))action('Lock my fleet','fleet-lock');
}
const colors=['#f6faf3','#e7b735','#1c54bf','#d03739','#9b50a2','#cf7328','#18784e','#761d2b','#131b23'];
let speed,follow,spin;
function updateShotButton(){if(shotButton)shotButton.disabled=paused||!data||data.turn!=='guest'||data.data.moving||waiting;}
function stroke(){return {x:lastAim.x,y:lastAim.y,speed:+speed.value,follow:+follow.value,spin:+spin.value};}
function mountTable(){
 const controls=el('div',null,'live-controls');
 function slider(label,min,max,value){const l=el('label',label),i=el('input');i.type='range';i.min=min;i.max=max;i.step='.01';i.value=value;l.append(i);controls.append(l);i.oninput=sendAim;return i;}
 speed=slider('Speed',.1,7,1.5);follow=slider('Draw / Follow',-1,1,0);spin=slider('Left / Right',-1,1,0);
 shotButton=bt('Shoot',()=>{waiting=true;updateShotButton();peer.send({kind:'shoot',revision,shot:stroke()}).catch(()=>{waiting=false;updateShotButton();say('Could not send the shot.');});});controls.append(shotButton);
 canvas=svg('svg',{role:'img','aria-label':'Shared billiards table. Tap cloth to aim when it is your turn.'});
 canvas.addEventListener('pointerdown',e=>{
  if(paused||data.turn!=='guest'||data.data.moving)return;
  const point=canvas.createSVGPoint();point.x=e.clientX;point.y=e.clientY;const p=point.matrixTransform(canvas.getScreenCTM().inverse());
  const w=data.data.width;if(p.x<0||p.x>1000||p.y<0||p.y>w)return;
  lastAim={x:p.x/1000,y:p.y/w};drawTable(data.data);sendAim();
 });
 section.replaceChildren(canvas,controls);section.hidden=false;
}
function sendAim(){
 if(paused||data?.turn!=='guest'||data.data.moving)return;
 clearTimeout(aimTimer);aimTimer=setTimeout(()=>{if(!paused&&data?.turn==='guest'&&!data.data.moving)peer.send({kind:'aim',revision,shot:stroke()}).catch(()=>{});},100);
}
function paintTable(m){
 if(kind!=='table'){kind='table';mountTable();}
 if(m.revision!==revision){waiting=false;if(m.turn==='guest'&&data?.turn!=='guest')lastAim=m.data.aim||lastAim;}
 data=m;revision=m.revision;serial=m.serial;
 standby();
 title.textContent=m.mode==='lesson'?'Live Lesson':'Casual Match';
 say((m.data.moving?'Shot running':m.turn==='guest'?'Your shot · tap the cloth to aim':'Host controls the table')+(m.mode==='match'?' · Host '+m.score[0]+' – '+m.score[1]+' You':''));
 updateShotButton();drawTable(m.data);
}
function drawTable(table){
 const w=table.width;if(!Number.isFinite(w)||w<200||w>900)return;
 canvas.setAttribute('viewBox','-24 -24 1048 '+(w+48));
 const parts=[svg('rect',{x:-24,y:-24,width:1048,height:w+48,rx:24,fill:'#5d3d2b'}),svg('rect',{width:1000,height:w,rx:8,fill:'#1c675b'})];
 if(table.pockets)for(const x of [0,500,1000])for(const y of [0,w])parts.push(svg('circle',{cx:x,cy:y,r:17,fill:'#091817'}));
 const aim=data.turn==='guest'&&!table.moving?lastAim:table.aim,cue=table.balls.find(b=>b[0]===0);
 if(cue&&aim&&!table.moving)parts.push(svg('line',{x1:cue[1]*1000,y1:cue[2]*w,x2:aim.x*1000,y2:aim.y*w,stroke:'#b9ffe4','stroke-width':2,'stroke-dasharray':'10 5'}));
 for(const mark of table.marks||[]){
  const pts=mark.points.map(p=>[p.x*1000,p.y*w]),a=pts[0],b=pts.at(-1);
  if(!a)continue;
  if(mark.tool==='text')parts.push(svg('text',{x:a[0],y:a[1],fill:mark.color,'font-size':24},mark.text));
  else if(mark.tool==='circle')parts.push(svg('ellipse',{cx:(a[0]+b[0])/2,cy:(a[1]+b[1])/2,rx:Math.abs(a[0]-b[0])/2,ry:Math.abs(a[1]-b[1])/2,fill:'none',stroke:mark.color,'stroke-width':4}));
  else{
   parts.push(svg('polyline',{points:pts.map(p=>p.join(',')).join(' '),fill:'none',stroke:mark.color,'stroke-width':4}));
   if(mark.tool==='arrow'&&pts.length>1){const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,x=dx/l,y=dy/l;parts.push(svg('polygon',{points:[[b[0],b[1]],[b[0]-x*19-y*7,b[1]-y*19+x*7],[b[0]-x*19+y*7,b[1]-y*19-x*7]].map(p=>p.join(',')).join(' '),fill:mark.color}));}
  }
 }
 for(const [id,x,y] of table.balls){
  const cx=x*1000,cy=y*w,r=table.radius,c=colors[id>8?1+(id-9)%7:id]||'#e9ce61';
  parts.push(svg('circle',{cx,cy,r,fill:c,stroke:'#142321','stroke-width':1}));
  if(id){parts.push(svg('circle',{cx,cy,r:r*.6,fill:'#fff'}),svg('text',{x:cx,y:cy+2.8,'text-anchor':'middle','font-size':r*.9,fill:'#111'},String(id)));}
 }
 canvas.replaceChildren(...parts);
}
})(globalThis);
