/* Public Cue Play and the isolated legacy tester relay share Firebase Auth.
   Firebase's Web API key is public. No server credentials go here. */
(function(root){'use strict';
const hash=root.location.hash;
const hostLink=/^#cueplay=([\w-]{22})$/;
const guestLink=/^#(?:invite=|together=)?[\w-]{22}(?:\.([\w-]{22}|public-v1|nearby-v1))?$/;
let hostLaunch=hostLink.test(hash);
const guest=guestLink.exec(hash),tag=hostLink.exec(hash)?.[1]||guest?.[1];
const grant=/^[\w-]{22}$/.test(tag||'')?tag:'';
const pilotKey='cue-play-pilot-v1',routeKey='cue-play-relay-v1';
let pilot=grant;
try{
 const s=root.sessionStorage;
 if(grant){s.setItem(pilotKey,grant);s.setItem(routeKey,'pilot');}
 else if(guest)s.setItem(routeKey,'public');
 else if(!hash&&s.getItem(routeKey)!=='public'){
  const saved=JSON.parse(s.getItem('cue-play-resume-current-tab')||'null');
  if(/^[\w-]{22}$/.test(saved?.token||'')&&Date.now()-saved.at<43200000)pilot=s.getItem(pilotKey)||'';
 }
}catch{}
root.BILLIARDS_TOGETHER_CONFIG ||= Object.freeze({
 firebase:{
  apiKey:'AIzaSyB6EQu0yyFkhHDan5AYIqguox8J2xbS5GY',
  databaseURL:'https://billiards-trainer-cue-play-default-rtdb.firebaseio.com',
  firestoreProject:'billiards-trainer-cue-play',
  pilot,public:!pilot
 },
 ablyIssuer:'',
 iceServers:[{urls:'stun:global.stun.twilio.com:3478'}]
});
root.BilliardsCuePlayEntry=Object.freeze({takeHostLaunch(){const open=hostLaunch;hostLaunch=false;return open;}});
// Links pasted into an already-open Trainer can be fragment-only navigations.
root.addEventListener?.('hashchange',()=>{
 const next=root.location.hash;
 if(hostLink.test(next)||next.startsWith('#invite=')&&guestLink.test(next))root.location.reload();
});
if(hostLaunch){
 try{root.history.replaceState(root.history.state,'',root.location.pathname+root.location.search);}catch{}
}
})(globalThis);
