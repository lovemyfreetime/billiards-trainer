/* Only an expiring, unlisted test link enables the online pilot.
   Firebase's Web API key is public. No server credentials go here. */
(function(root){'use strict';
const hash=root.location.hash;
const grant=(/^#cueplay=([\w-]{22})$/.exec(hash)||/^#(?:(?:invite|together)=)?[\w-]{22}\.([\w-]{22})$/.exec(hash))?.[1];
let pilot=grant;
try{
 if(grant)root.sessionStorage.setItem('cue-play-pilot-v1',grant);
 else pilot=root.sessionStorage.getItem('cue-play-pilot-v1');
}catch{}
try{
 const key='cue-play-pilot-v1', now=Date.now();
 if(grant)root.localStorage.setItem(key,JSON.stringify({grant,expires:now+7*24*60*60*1000}));
 else if(!pilot){const data=JSON.parse(root.localStorage.getItem(key)||'null');if(data?.expires>now)pilot=data.grant;}
}catch{}
root.BILLIARDS_TOGETHER_CONFIG ||= Object.freeze({
 firebase:/^[\w-]{22}$/.test(pilot||'')?{
  apiKey:'AIzaSyB6EQu0yyFkhHDan5AYIqguox8J2xbS5GY',
  databaseURL:'https://billiards-trainer-cue-play-default-rtdb.firebaseio.com',
  firestoreProject:'billiards-trainer-cue-play',
  pilot
 }:null,
 ablyIssuer:'',
 iceServers:[{urls:'stun:global.stun.twilio.com:3478'}]
});
if(grant&&hash.startsWith('#cueplay=')){
 try{root.history.replaceState(root.history.state,'',root.location.pathname+root.location.search);}catch{}
}
})(globalThis);
