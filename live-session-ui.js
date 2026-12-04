(function(root){'use strict';
const L=root.BilliardsLive;
function node(tag,value,cls){const e=document.createElement(tag);if(value)e.textContent=value;if(cls)e.className=cls;return e;}
function button(label,fn){const e=node('button',label);e.type='button';e.onclick=fn;return e;}
function qr(url){
 const code=root.qrcode(0,'M');code.addData(url,'Byte');code.make();
 const n=code.getModuleCount(),pad=4,c=node('canvas');c.width=c.height=(n+2*pad)*6;
 c.setAttribute('role','img');c.setAttribute('aria-label','Scan this QR code to join the private session');
 const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='black';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(code.isDark(y,x))ctx.fillRect((x+pad)*6,(y+pad)*6,6,6);
 return c;
}
function panel(title){
 const d=node('dialog','','live-session-panel'),h=node('h2',title),body=node('div','','live-session-body'),foot=node('footer','','live-session-footer'),actions=node('div','','live-footer-actions'),done=button('Back to table',()=>d.close());
 h.tabIndex=-1;h.autofocus=true;
 d.setAttribute('aria-label',title);d.dataset.ownWindowControls='';foot.append(actions,done);d.append(h,body,foot);document.body.append(d);
 return {d,body,actions,open(){if(!d.open)d.showModal();}};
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
root.BilliardsLiveUI={node,button,panel,qr,shareBox,hostSetup};
})(globalThis);
