(function(root){'use strict';
// A private lesson/match has two stable seats. Transport roles can change.
const saveKey='billiardsLiveTableSave-v1',resumeKey='billiardsLiveTakeover-v1',rejoinKey='billiardsLiveRejoin-v1',maxFile=480000,maxPayload=21000;
const roomID=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{16}$/.test(s);
const valid=cp=>cp?.v===1&&typeof cp.room==='string'&&/^[A-Za-z0-9_-]{16}$/.test(cp.room)&&
 Number.isSafeInteger(cp.seq)&&cp.seq>0&&Number.isSafeInteger(cp.rev)&&cp.rev>0&&
 ['lesson','match'].includes(cp.mode)&&['host','guest'].includes(cp.turn)&&Array.isArray(cp.score)&&
 cp.score.length===2&&cp.score.every(n=>Number.isSafeInteger(n)&&n>=0)&&
 cp.file?.format==='billiards-trainer'&&cp.file.kind==='session'&&Array.isArray(cp.file.layout?.balls);
function encode(bytes){
 let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return btoa(s);
}
async function pack(cp){
 if(!valid(cp))throw Error('Invalid game save.');
 const text=JSON.stringify(cp);
 if(text.length>maxFile)throw Error('This table is too large for a handoff.');
 if(!root.CompressionStream){
  if(text.length>maxPayload)throw Error('This table is too large for a handoff.');
  return {plain:cp};
 }
 const zip=await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
 const gzip=encode(new Uint8Array(zip));
 if(gzip.length>maxPayload)throw Error('This table is too large for a handoff.');
 return {gzip};
}
async function unpack(value){
 let cp=value?.plain;
 if(!cp&&typeof value?.gzip==='string'&&value.gzip.length<=maxPayload&&root.DecompressionStream){
  const bytes=Uint8Array.from(atob(value.gzip),c=>c.charCodeAt(0));
  const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(),parts=[];
  let size=0;
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   size+=value.byteLength;if(size>maxFile){await reader.cancel();throw Error('Game save is too large.');}
   parts.push(value);
  }
  cp=JSON.parse(await new Blob(parts).text());
 }
 if(!valid(cp)||JSON.stringify(cp).length>maxFile)throw Error('Invalid game save.');
 return cp;
}
function remember(cp,seat){
 if(!valid(cp)||!['host','guest'].includes(seat))return false;
 try{localStorage.setItem(saveKey,JSON.stringify({cp,seat,at:Date.now()}));return true;}catch{return false;}
}
function saved(){
 try{const d=JSON.parse(localStorage.getItem(saveKey));return valid(d?.cp)&&['host','guest'].includes(d.seat)?d:null;}catch{return null;}
}
function route(value){
 const L=root.BilliardsLive;
 if(!L?.valid(value?.token)||!L.valid(value?.claim))return null;
 const relay=L.endpoint(value.relay)?.href;
 return relay?{token:value.token,relay,claim:value.claim}:null;
}
function rememberRoute(room,seat,value,alternate=null){
 const current=route(value);
 if(!roomID(room)||!['host','guest'].includes(seat)||!current)return false;
 try{localStorage.setItem(rejoinKey,JSON.stringify({room,seat,current,alternate:route(alternate),at:Date.now()}));return true;}catch{return false;}
}
function rejoin(){
 try{
  const v=JSON.parse(localStorage.getItem(rejoinKey));
  return roomID(v?.room)&&['guest','host'].includes(v.seat)&&Date.now()-v.at<4*60*60*1000&&route(v.current)?v:null;
 }catch{return null;}
}
function forgetRoute(room,token){
 const v=rejoin();
 if((room&&v?.room===room)||(token&&(v?.alternate||v?.current)?.token===token)){
  try{localStorage.removeItem(rejoinKey);}catch{}
 }
}
function stage(cp,seat,alternate=null){
 if(!valid(cp)||!['host','guest'].includes(seat))return false;
 try{sessionStorage.setItem(resumeKey,JSON.stringify({cp,seat,alternate:route(alternate)}));return true;}catch{return false;}
}
function take(){
 try{
  const v=JSON.parse(sessionStorage.getItem(resumeKey));sessionStorage.removeItem(resumeKey);
  return valid(v?.cp)&&['host','guest'].includes(v.seat)?v:null;
 }catch{return null;}
}
function adopt(cp,seat){
 if(!valid(cp)||!['host','guest'].includes(seat))throw Error('Invalid game save.');
 return {mode:cp.mode,score:seat==='guest'?[cp.score[1],cp.score[0]]:[...cp.score],turn:cp.turn===seat?'host':'guest',rev:cp.rev+1};
}
const api={valid,pack,unpack,remember,saved,stage,take,adopt,route,rememberRoute,rejoin,forgetRoute};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BilliardsHandoff=api;
})(globalThis);
