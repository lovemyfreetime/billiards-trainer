/* Netlify Function. Deploy separately from GitHub Pages. No Firebase dependency. */
'use strict';
const crypto=require('node:crypto');
const b64=s=>Buffer.from(s).toString('base64url');
const id=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{22}$/.test(s);
function headers(origin){
 return {'Cache-Control':'no-store','Content-Type':'application/json','Access-Control-Allow-Origin':origin,
  'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin'};
}
function issue(body,key,now=Math.floor(Date.now()/1000)){
 if(typeof body?.cap!=='string'||!/^[a-zA-Z0-9_-]{43}$/.test(body.cap)||!id(body.device))throw Error('Invalid invitation');
 const i=key.indexOf(':');if(i<1||i===key.length-1)throw Error('Invalid signing key');
 const room=crypto.createHash('sha256').update('room:'+body.cap).digest('base64url');
 const header={alg:'HS256',typ:'JWT',kid:key.slice(0,i)};
 const claims={iat:now,exp:now+30*60,'x-ably-clientId':body.device,'x-ably-capability':JSON.stringify({['btg:'+room]:['publish','subscribe']})};
 const prefix=b64(JSON.stringify(header))+'.'+b64(JSON.stringify(claims));
 return prefix+'.'+crypto.createHmac('sha256',key.slice(i+1)).update(prefix).digest('base64url');
}
async function handler(event){
 const origin=event.headers?.origin,allowed=(process.env.BTG_APP_ORIGINS||'').split(',').map(x=>x.trim());
 if(!origin||!allowed.includes(origin))return {statusCode:403,body:''};
 const h=headers(origin);
 if(event.httpMethod==='OPTIONS')return {statusCode:204,headers:h,body:''};
 if(event.httpMethod!=='POST')return {statusCode:405,headers:h,body:''};
 if(!event.body||event.body.length>256)return {statusCode:400,headers:h,body:''};
 if(!process.env.BTG_ABLY_KEY)return {statusCode:503,headers:h,body:''};
 try{return {statusCode:200,headers:h,body:JSON.stringify({token:issue(JSON.parse(event.body),process.env.BTG_ABLY_KEY)})};}
 catch{return {statusCode:400,headers:h,body:''};}
}
module.exports={handler,issue};
