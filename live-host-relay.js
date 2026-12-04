(function(root){'use strict';
const L=root.BilliardsLive,hostKey='billiardsLivePersonalRelay-v1',pendingKey='billiardsLiveOAuth-v1';
const cfg=()=>root.BILLIARDS_LIVE_CONFIG||{},clientId=()=>String(cfg().cloudflareClientId||'');
const scopes='account-settings.read workers-platform.read workers-platform.write';
const auth='https://dash.cloudflare.com/oauth2/auth',tokenUrl='https://dash.cloudflare.com/oauth2/token',api='https://api.cloudflare.com/client/v4';
const encode=arr=>btoa(String.fromCharCode(...arr)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const enabled=()=>/^[a-z0-9_-]{8,120}$/i.test(clientId())&&root.location.protocol==='https:';
function current(){
 try{
  const value=JSON.parse(localStorage.getItem(hostKey));
  return /^[a-f0-9]{32}$/i.test(value?.account)&&L.endpoint(value.endpoint)?value:null;
 }catch{return null;}
}
function selectReturn(value){
 const u=new URL(value,root.location.href),base=new URL('./',root.location.href);
 if(u.origin!==base.origin||![base.pathname, ...['index.html','play.html','live-join.html'].map(p=>base.pathname+p)].includes(u.pathname))return base.href;
 return u.href;
}
function callback(){return new URL('./live-connect.html',root.location.href).href;}
async function begin(){
 if(!enabled())throw Error('Personal relay setup isn’t available on this app address yet.');
 const state=L.random(),verifier=L.random(48),
  challenge=encode(new Uint8Array(await root.crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
 sessionStorage.setItem(pendingKey,JSON.stringify({state,verifier,returnTo:selectReturn(root.location.href),at:Date.now()}));
 const u=new URL(auth);
 u.search=new URLSearchParams({client_id:clientId(),redirect_uri:callback(),response_type:'code',scope:scopes,state,code_challenge:challenge,code_challenge_method:'S256'});
 root.location.assign(u.href);
}
function cf(token){
 return async (resource,{method='GET',body}={})=>{
  if(!/^\/(accounts)(\/|\?|$)/.test(resource))throw Error('Invalid provisioning route.');
  const headers={Authorization:'Bearer '+token,Accept:'application/json'};
  if(body!==undefined&&!(body instanceof FormData)){headers['Content-Type']='application/json';body=JSON.stringify(body);}
  const response=await fetch(api+resource,{method,headers,body,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(25000)});
  const data=await response.json();
  if(!response.ok||data.success!==true){
   const error=Error('Cloudflare couldn’t complete this step. Check that you authorized your Workers account and try again.');
   error.cfCode=data.errors?.[0]?.code;throw error;
  }
  return data.result;
 };
}
async function provision(call,account){
 if(!/^[a-f0-9]{32}$/i.test(account))throw Error('Choose a valid Cloudflare account.');
 const base='/accounts/'+account+'/workers',existing=current();
 let ownership;
 try{ownership=await call(base+'/subdomain');}catch(e){
  if(e.cfCode!==10007)throw e;
  const name='pool-'+crypto.randomUUID().slice(0,18);
  ownership=await call(base+'/subdomain',{method:'PUT',body:{subdomain:name}});
 }
 const sub=ownership?.subdomain;
 if(!/^[a-z0-9-]{1,63}$/.test(sub||''))throw Error('Cloudflare did not return a usable relay address.');
 if(existing?.account===account&&new URL(existing.endpoint).hostname.endsWith('.'+sub+'.workers.dev')){
  const health=await fetch(existing.endpoint.replace(/^ws/,'http')+'v1/health',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)}).catch(()=>null);
  if(health?.ok&&await health.text()==='billiards-personal-relay-v1')return existing;
 }
 const script='billiards-live-'+crypto.randomUUID().replace(/-/g,'').slice(0,18);
 const source=await fetch(new URL('./live-session-worker/worker.mjs',root.location.href),{credentials:'same-origin',redirect:'error',signal:AbortSignal.timeout(10000)});
 if(!source.ok)throw Error('The Trainer relay file could not be loaded.');
 const form=new FormData(),metadata={main_module:'worker.mjs',compatibility_date:'2026-11-01',
  bindings:[{name:'ROOMS',type:'durable_object_namespace',class_name:'LiveRoom'},{name:'CLIENT_ORIGINS',type:'plain_text',text:root.location.origin}],
  migrations:{new_tag:'v1',new_sqlite_classes:['LiveRoom']}};
 form.set('metadata',new Blob([JSON.stringify(metadata)],{type:'application/json'}));
 form.set('worker.mjs',new Blob([await source.text()],{type:'application/javascript+module'}),'worker.mjs');
 const target=base+'/scripts/'+script;
 await call(target,{method:'PUT',body:form});
 await call(target+'/subdomain',{method:'POST',body:{enabled:true,previews_enabled:false}});
 const endpoint=L.endpoint('wss://'+script+'.'+sub+'.workers.dev/');
 if(!endpoint)throw Error('Cloudflare returned an invalid relay address.');
 for(let i=0;i<5;i++){
  const check=await fetch(endpoint.href.replace(/^wss:/,'https:')+'v1/health',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)}).catch(()=>null);
  if(check?.ok&&await check.text()==='billiards-personal-relay-v1'){
   const value={account,endpoint:endpoint.href};localStorage.setItem(hostKey,JSON.stringify(value));return value;
  }
  if(i<4)await new Promise(ok=>setTimeout(ok,1000));
 }
 throw Error('The relay was created but is not reachable yet. Try connecting again shortly.');
}
async function complete(){
 const q=new URLSearchParams(root.location.search),state=q.get('state'),code=q.get('code');
 history.replaceState(null,'',root.location.pathname);
 let saved;try{saved=JSON.parse(sessionStorage.getItem(pendingKey));}catch{}
 sessionStorage.removeItem(pendingKey);
 if(!enabled()||!saved||saved.state!==state||Date.now()-saved.at>15*60*1000||!code)
  throw Error('The connection was canceled or expired. Go back to the Trainer and try again.');
 const tokenResponse=await fetch(tokenUrl,{method:'POST',redirect:'error',cache:'no-store',body:new URLSearchParams({
  grant_type:'authorization_code',client_id:clientId(),redirect_uri:callback(),code,code_verifier:saved.verifier
 }),signal:AbortSignal.timeout(25000)});
 const tokenData=await tokenResponse.json();
 if(!tokenResponse.ok||typeof tokenData.access_token!=='string')throw Error('Cloudflare did not authorize the connection. Please try again.');
 const call=cf(tokenData.access_token),accounts=(await call('/accounts?per_page=50')).filter(a=>/^[a-f0-9]{32}$/i.test(a.id));
 if(!accounts.length)throw Error('No authorized Cloudflare account found. Create or choose your Workers Free account and try again.');
 return {accounts,returnTo:selectReturn(saved.returnTo),deploy:account=>{
  if(!accounts.some(a=>a.id===account))throw Error('This account wasn’t authorized.');
  return provision(call,account);
 }};
}
root.BilliardsHostRelay={current,enabled,begin,complete};
})(globalThis);
