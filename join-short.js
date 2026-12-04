(function(){'use strict';
const C=globalThis.BilliardsTogether,status=document.getElementById('invite-status');
const [fragment,grant]=location.hash.split('.'),token=C?.readInvite(fragment);
if(!token){status.textContent='This invite is incomplete. Ask the host to send it again.';return;}
const route=C.inviteURL(token,new URL('../',location.href),grant);
if(/Android/i.test(navigator.userAgent)&&!globalThis.BilliardsAndroid){
 const android=document.getElementById('invite-android'),browser=document.getElementById('invite-browser');
 const fallback=new URL(location.href);fallback.searchParams.set('app','not-installed');
 const capability=token+(C.validRelay(grant)?'.'+grant:'');
 android.href='intent://cue-play/'+capability+'#Intent;scheme=billiardstrainer;package=com.lovemyfreetime.billiardstrainer;S.browser_fallback_url='+encodeURIComponent(fallback.href)+';end';
 browser.href=route;
 status.textContent=fallback.href===location.href?'The installed app did not open. Update the Android app or continue in the browser.':'Open this invitation in the installed Billiards Trainer.';
 document.getElementById('invite-choices').hidden=false;
 return;
}
location.replace(route);
})();
