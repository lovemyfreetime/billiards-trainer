(function(){'use strict';
const C=globalThis.BilliardsTogether,status=document.getElementById('invite-status');
const [fragment,grant]=location.hash.split('.'),token=C?.readInvite(fragment);
if(!token){status.textContent='This invite is incomplete. Ask the host to send it again.';return;}
const route=C.inviteURL(token,new URL('../',location.href),grant);
location.replace(route);
})();
