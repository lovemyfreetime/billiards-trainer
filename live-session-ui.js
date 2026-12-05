(function(root){'use strict';
const L=root.BilliardsLive;
function node(tag,value,cls){const e=document.createElement(tag);if(value)e.textContent=value;if(cls)e.className=cls;return e;}
function button(label,fn){const e=node('button',label);e.type='button';e.onclick=fn;return e;}
function qr(url,label='Scan this QR code to join the private session'){
 const code=root.qrcode(0,'M');code.addData(url,'Byte');code.make();
 const n=code.getModuleCount(),pad=4,c=node('canvas');c.width=c.height=(n+2*pad)*6;
 c.setAttribute('role','img');c.setAttribute('aria-label',label);
 const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='black';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(code.isDark(y,x))ctx.fillRect((x+pad)*6,(y+pad)*6,6,6);
 return c;
}
let dockId=0;
function panel(title,{dock}={}){
 const d=node('dialog','','live-session-panel'),h=node('h2',title),body=node('div','','live-session-body'),foot=node('footer','','live-session-footer'),actions=node('div','','live-footer-actions'),done=button('Back to table',()=>d.close());
 h.tabIndex=-1;h.autofocus=true;
 d.setAttribute('aria-label',title);d.dataset.ownWindowControls='';foot.append(actions,done);d.append(h,body,foot);document.body.append(d);
 if(!dock)return {d,body,actions,open(){if(!d.open)d.showModal();}};
 d.classList.add('cue-play-panel','cue-play-dock');d.dataset.cueDock=dock;d.id='cuePlayDock'+(++dockId);
 let anchor,startedOutside=false;
 const isOpen=()=>d.open&&d.isConnected;
 const heading=node('div','','cue-play-dock-heading');
 done.textContent='Close';done.setAttribute('aria-label','Close Cue Play');
 heading.append(h,done);d.prepend(heading);
 const outside=e=>isOpen()&&!d.contains(e.target)&&!anchor?.contains(e.target);
 document.addEventListener('pointerdown',e=>{startedOutside=outside(e);},true);
 document.addEventListener('click',e=>{if(startedOutside&&outside(e))d.close();startedOutside=false;},true);
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||!isOpen())return;
  e.preventDefault();e.stopPropagation();d.close();anchor?.focus({preventScroll:true});
 },true);
 d.addEventListener('close',()=>{if(!d.open)anchor?.setAttribute('aria-expanded','false');});
 return {d,body,actions,open({trigger,container}={}){
  if(isOpen())return;
  if(d.open)d.close();
  anchor=trigger;
  const target=container?.isConnected?container:document.body;
  d.toggleAttribute('data-cue-nested',target!==document.body);
  if(d.parentElement!==target)target.append(d);
  if(anchor){anchor.setAttribute('aria-expanded','true');anchor.setAttribute('aria-controls',d.id);}
  d.show();h.focus({preventScroll:true});
 }};
}
function cuePlayChoices(launch=(intent)=>{
 const page=new URL('index.html',location.href);
 page.searchParams.set('train','1');page.searchParams.set('cueLobby',intent);page.searchParams.set('cueFrom','play');
 location.assign(page.href);
}){
 const C=root.BilliardsTogether,key='cue-play-player-name-v1';
 const form=node('form','','cue-play-choices'),label=node('label','Player Name'),field=node('input'),actions=node('div','','cue-play-choice-actions');
 field.maxLength=28;field.required=true;field.autocomplete='nickname';field.setAttribute('aria-label','Player Name');
 field.value=C.cleanName(C.load('localStorage',key),'');
 const remember=()=>C.store('localStorage',key,C.cleanName(field.value,''));
 field.addEventListener('change',remember);
 const go=intent=>{
  const name=C.cleanName(field.value,'');field.value=name;
  if(!name){field.reportValidity();field.focus();return;}
  remember();launch(intent,name);
 };
 form.onsubmit=e=>{e.preventDefault();go('join');};
 const host=button('Host a Match',()=>go('host'));host.className='cue-lobby-primary';
 actions.append(host,button('Join a Match',()=>go('join')));
 label.append(field);form.append(label,actions);return form;
}
function shareActions(title,message,getUrl,feedback){
 const options=node('div','','live-share-actions live-share-options');
 const canShare=typeof root.BilliardsAndroid?.shareCuePlayInvite==='function'||typeof navigator.share==='function';
 async function chooseApps(){
  const url=getUrl(),text=message?message+'\n'+url:url;
  try{
   if(root.BilliardsAndroid?.shareCuePlayInvite?.(title,text))return;
   if(typeof navigator.share==='function'){await navigator.share({title,text:message||undefined,url});return;}
  }catch(e){if(e.name==='AbortError')return;}
  options.hidden=false;share.setAttribute('aria-expanded','true');
  feedback.textContent='Pick Email or Default SMS, or copy the link into your messaging app.';
 }
 const share=button('Share Invite',()=>{
  if(canShare){void chooseApps();return;}
  options.hidden=!options.hidden;share.setAttribute('aria-expanded',String(!options.hidden));
 });
 options.hidden=true;share.setAttribute('aria-expanded','false');
 const mail=node('a','Email'),sms=node('a','Default SMS'),url=getUrl(),encode=encodeURIComponent,messageText=message?message+'\n'+url:url;
 mail.href='mailto:?subject='+encode(title)+'&body='+encode(messageText);
 sms.href='sms:?body='+encode(messageText);
 if(canShare)options.append(button('Text or messaging apps',chooseApps));
 options.append(sms,mail);
 return {share,options};
}
function gameShare(game,name){
 const url=new URL('./play.html',location.href);url.searchParams.set('game',game);
 const box=node('section','','live-share-box'),actions=node('div','','live-share-actions'),link=node('input'),feedback=node('p','','live-invite-hint'),display=node('div','','live-qr-display');
 link.type='url';link.readOnly=true;link.value=url.href;link.setAttribute('aria-label','Game setup link');display.hidden=true;
 feedback.setAttribute('aria-live','polite');
 const show=button('Show game QR',()=>{display.hidden=!display.hidden;if(!display.hidden&&!display.firstChild)display.append(qr(url.href,'Scan to open '+name+' setup'));show.textContent=display.hidden?'Show game QR':'Hide game QR';});
 const copy=async()=>{try{await navigator.clipboard.writeText(url.href);feedback.textContent='Game setup link copied.';}catch{link.focus();link.select();feedback.textContent='Select and copy the game setup link.';}};
 const {share,options}=shareActions(name,'',()=>url.href,feedback);share.textContent='Share game';
 actions.append(show,share,button('Copy game link',copy));
 box.append(node('h3','Share '+name+' setup'),node('p','This link opens game setup. It does not join a live session.'),link,actions,options,display,feedback);
 return box;
}
function shareBox(peer,title){
 const box=node('section','','live-share-box'),feedback=node('p','Preparing your private invite…'),controls=node('div','','live-share-actions'),display=node('div','','live-qr-display');
 const url=L.invite(peer.token,location.href,peer.relay),link=node('input');link.type='url';link.readOnly=true;link.value=url;link.setAttribute('aria-label','Private invite link');
 const show=button('Show QR',()=>{display.hidden=!display.hidden;if(!display.hidden&&!display.firstChild)display.append(qr(url));show.textContent=display.hidden?'Show QR':'Hide QR';});
 const share=button('Share Link',async()=>{
  if(navigator.share){try{await navigator.share({title,url});return;}catch(e){if(e.name==='AbortError')return;}}
  try{await navigator.clipboard.writeText(url);feedback.textContent='Invite link copied.';}catch{link.hidden=false;link.select();feedback.textContent='Copy the private invite link.';}
 });
 display.hidden=link.hidden=true;controls.append(show,share);box.append(feedback,controls,display,link);
 let previouslyConnected=false;
 function paint(s){
  const connected=s==='relay'||s==='direct';
  if(connected&&!previouslyConnected){display.hidden=true;show.textContent='Show QR';}
  previouslyConnected=connected;
  const connecting=['connecting','reconnecting'].includes(s),unavailable=s==='unavailable';
  show.disabled=share.disabled=connecting||unavailable;
  feedback.textContent=({connecting:'Preparing your private invite…',waiting:'Ready to invite. Keep this table open.',relay:'Player connected.',direct:'Player connected directly.',reconnecting:'Reconnecting…',unavailable:'Invite unavailable. Create a new invite and try again.'})[s]||'';
 }
 paint('connecting');return {box,paint};
}
function hostSetup(target){
 const hosts=root.BilliardsHostRelay;
 target.append(node('p',hosts?.enabled()?'Connect your own Cloudflare Workers Free account once to host online. Guests don’t need an account.':'Personal relay connection isn’t enabled in this build. You can still join a room by invite.'));
 if(hosts?.enabled()){
  const status=node('p'),connect=button('Connect Cloudflare',()=>hosts.begin().catch(e=>{status.textContent=e.message;}));
  target.append(connect,status);
 }
}
function lobbyLink(){
 const link=node('a','Find a match or lesson','live-lobby-link');link.href=root.BilliardsOfflinePlay?'https://lovemyfreetime.github.io/billiards-trainer/index.html?train=1&cueLobby=1':'./index.html?train=1&cueLobby=1';return link;
}
root.BilliardsLiveUI={lobbyLink,node,button,panel,qr,shareBox,shareActions,hostSetup,cuePlayChoices,cuePlayInviteEntry:()=>cuePlayChoices(),gameShare};
})(globalThis);
