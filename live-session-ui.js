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
function pastedInvite(text){
 return String(text||'').match(/https?:\/\/[^\s<>"'​]+/i)?.[0]?.replace(/[.,!?;:)\]}>]+$/,'')||'';
}
function cuePlayInviteEntry(play=false,{hostHint=true,canJoin,compact=false,onJoin,initialLink=''}={}){
 const form=node('form','','cue-play-join'+(play?' play-cue-invite-entry':'')+(compact?' cue-play-join--compact':'')),label=node('label'),field=node('input'),status=node('p');
 const guide=node('div','','cue-play-invite-guide');
 guide.append(node('h3','Join a game'),node('p','Open your host’s link, scan their QR code, or paste the invite.'));
 const host=node('p',root.BILLIARDS_TOGETHER_CONFIG?.firebase?.public
  ?'Anyone can host. Only people with the game invite can join.'
  :play?'To host online, open your private Cue Play tester link on this device. Start or resume a game, then use Cue Play to invite each seat.':'To host online, open your private Cue Play tester link on this device first. Then choose Play with Friends or Start a Lesson here. Share the game invite, not your tester link.');
 field.value=initialLink;field.dataset.cuePlayInviteLink='';field.addEventListener('change',()=>{const href=pastedInvite(field.value);if(href)field.value=href;});
 field.type='text';field.required=true;field.inputMode='url';field.autocomplete='off';
 if(compact){field.placeholder='Paste invite link';field.setAttribute('aria-label','Invitation link');}
 else label.append(document.createTextNode('Invitation link '));
 label.append(field);
 status.setAttribute('role','alert');const join=button('Open Invite',()=>{});join.type='submit';
 form.onsubmit=e=>{e.preventDefault();try{
  const base=new URL('./',location.href),href=pastedInvite(field.value),u=new URL(href),C=root.BilliardsTogether;
  field.value=href;
  if(u.origin!==base.origin)throw Error();
  if([base.pathname,base.pathname+'index.html'].includes(u.pathname)&&/^#cueplay=[\w-]{22}$/.test(u.hash)){
   status.textContent=root.BILLIARDS_TOGETHER_CONFIG?.firebase?.public?'That’s an old tester link, not a game invite. You can host here without it.':'That’s a tester link. Open it directly in this browser to host a game.';return;
  }
  if(![base.pathname,base.pathname+'j/',base.pathname+'j/index.html',base.pathname+'index.html'].includes(u.pathname))throw Error();
  const token=C.readInvite(u.hash),grant=u.hash.split('.')[1];if(!token)throw Error();
  if(canJoin&&!canJoin()){status.textContent='Leave the current session before opening another invite.';return;}
  if(onJoin)onJoin(token,grant,href);
  else {
   const dest=new URL(C.inviteURL(token,base,grant));
   if(dest.pathname===location.pathname&&dest.search===location.search){history.replaceState(history.state,'',dest.href);location.reload();}
   else location.assign(dest.href);
  }
 }catch{status.textContent='Paste a Cue Play invitation from your host.';}};
 if(!compact)form.append(guide);
 form.append(label,join,status);
 if(typeof root.BilliardsAndroid?.decodeCuePlayQr==='function'){
  const camera=node('input');camera.type='file';camera.accept='image/*';camera.setAttribute('capture','environment');camera.hidden=true;
  const scan=button('Scan nearby invite QR',()=>camera.click());
  camera.onchange=async()=>{
   const file=camera.files?.[0];camera.value='';if(!file)return;
   try{
    const image=await createImageBitmap(file);
    const fit=Math.min(1,1400/Math.max(image.width,image.height)),c=node('canvas');
    c.width=Math.max(1,Math.round(image.width*fit));c.height=Math.max(1,Math.round(image.height*fit));
    c.getContext('2d').drawImage(image,0,0,c.width,c.height);image.close();
    const url=root.BilliardsAndroid.decodeCuePlayQr(c.toDataURL('image/jpeg',.95).split(',')[1]);
    if(!url)throw Error();
    field.value=url;form.requestSubmit();
   }catch{status.textContent='No Cue Play QR code found. Hold the full code in view and try again.';}
  };
  form.append(scan,camera);
 }
 if(hostHint)form.append(host);return form;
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
root.BilliardsLiveUI={lobbyLink,node,button,panel,qr,shareBox,shareActions,hostSetup,cuePlayInviteEntry,gameShare};
})(globalThis);
