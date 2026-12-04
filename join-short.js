(async function(){'use strict';
const C=globalThis.BilliardsTogether,N=globalThis.BilliardsTogetherNetwork,status=document.getElementById('invite-status');
const [fragment,grant]=location.hash.split('.'),token=C?.readInvite(fragment),tail=C?.fmt(grant)?'.'+grant:'';
if(!token){status.textContent='This invite is incomplete. Ask the person who invited you for a new link.';return;}
if(!N?.enabled()){status.textContent='Live invitations are not enabled on this copy of the Trainer.';return;}
let n,opening=false,knock;
try{
 const ask=()=>knock||=(n.send('peek',{}, {cloud:true,both:true}).catch(()=>{}).finally(()=>{knock=null;}));
 n=await N.open(token,{ready:ask,async message(m){
  if(opening||m.type!=='intro')return;
  const x=await C.validateInvite(token,m.manifest);
  if(opening)return;opening=true;
  const route=new URL(x.mode==='play'?'../live-join.html':'../index.html',location.href);
  if(x.mode!=='play')route.searchParams.set('train','1');
  route.hash=(x.mode==='play'?'together=':'invite=')+token+tail;
  n.close();location.replace(route.href);
 }});
 n.start();
 const interval=setInterval(ask,1800);
 setTimeout(()=>{if(!opening)status.textContent='Waiting for the person who invited you. Keep this page open or try the link again when they’re online.';},7000);
 addEventListener('pagehide',()=>{clearInterval(interval);n.close();});
}catch{status.textContent='Could not open the invitation. Try the link again.';}
})();
