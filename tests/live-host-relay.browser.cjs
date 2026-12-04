'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const app='https://trainer.example.test/billiards/',id='a'.repeat(32),other='b'.repeat(32),client='public-client-fixture';
const root=path.join(__dirname,'..');
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET,POST,PUT,OPTIONS'};
async function main(){
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
 const ctx=await browser.newContext({serviceWorkers:'block'}),writes=[],events=[];
 try{
  const page=await ctx.newPage(),failures=[];
  page.on('pageerror',e=>failures.push(e.message));
  page.on('requestfailed',r=>failures.push(new URL(r.url()).pathname+': '+r.failure()?.errorText));
  await ctx.addInitScript(cloudflareClientId=>{window.BILLIARDS_LIVE_CONFIG={cloudflareClientId};},client);
  await ctx.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url()),method=req.method();
   const json=(data,status=200)=>route.fulfill({status,headers:cors,json:data});
   if(method==='OPTIONS')return route.fulfill({status:204,headers:cors,body:''});
   if(u.href.startsWith(app)){
    if(u.pathname.endsWith('/index.html')){
     return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Fixture Trainer</title><script src="./live-session.js"></script><script src="./live-host-relay.js"></script><button onclick="BilliardsHostRelay.begin()">Connect Cloudflare</button>'});
    }
    const name=u.pathname.slice('/billiards/'.length),file=path.resolve(root,name);
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.fulfill({status:404,body:'missing'});
    return route.fulfill({contentType:name.endsWith('.html')?'text/html':name.endsWith('.css')?'text/css':'text/javascript',body:fs.readFileSync(file,'utf8')});
   }
   if(u.origin==='https://dash.cloudflare.com'&&u.pathname==='/oauth2/auth'){
    events.push('consent');
    assert.equal(u.searchParams.get('code_challenge_method'),'S256');
    assert.equal(u.searchParams.get('client_id'),client);
    const callback=new URL(u.searchParams.get('redirect_uri'));
    assert.equal(callback.href,app+'live-connect.html');
    callback.searchParams.set('code','test-auth-code');callback.searchParams.set('state',u.searchParams.get('state'));
    return route.fulfill({contentType:'text/html',body:'<script>location.replace('+JSON.stringify(callback.href)+')</script>'});
   }
   if(u.origin==='https://dash.cloudflare.com'&&u.pathname==='/oauth2/token'){
    const form=new URLSearchParams(req.postData());events.push('token');
    assert.equal(form.get('grant_type'),'authorization_code');
    assert(form.get('code_verifier').length>43);assert(!form.has('client_secret'));
    return json({access_token:'fixture-ephemeral-token'});
   }
   if(u.origin==='https://api.cloudflare.com'){
    const p=u.pathname.replace('/client/v4','');
    assert.equal(req.headers().authorization,'Bearer fixture-ephemeral-token');
    assert(!p.includes('/subscriptions'));
    if(p==='/accounts')return json({success:true,result:[{id,name:'My Workers Free'},{id:other,name:'Other Account'}]});
    assert(p.startsWith('/accounts/'+id+'/workers/'),'must use the explicitly selected host account');
    if(method==='GET'&&p.endsWith('/workers/subdomain'))return json({success:true,result:{subdomain:'host-one'}});
    writes.push([method,p]);
    if(method==='PUT'&&/\/scripts\/billiards-live-[a-f0-9]{18}$/.test(p)){
     assert(req.postData().includes('new_sqlite_classes'));
     assert(req.postData().includes('"class_name":"LiveRoom"'));
     assert(req.postData().includes('https://trainer.example.test'));
     return json({success:true,result:{}});
    }
    if(method==='POST'&&p.endsWith('/subdomain')){
     assert.deepEqual(req.postDataJSON(),{enabled:true,previews_enabled:false});
     return json({success:true,result:{enabled:true,previews_enabled:false}});
    }
    throw Error('Unexpected Cloudflare request '+method+' '+p);
   }
   if(u.hostname.endsWith('.host-one.workers.dev')&&u.pathname==='/v1/health'){
    return route.fulfill({status:200,headers:cors,body:'billiards-personal-relay-v1'});
   }
   return route.abort();
  });
  await page.goto(app+'live-connect.html?code=forged&state=forged');
  await page.getByText('The connection was canceled or expired.',{exact:false}).waitFor();
  assert.deepEqual(events,[]);
  await page.goto(app+'index.html?train=1');
  await page.getByRole('button',{name:'Connect Cloudflare'}).click();
  try{await page.getByRole('button',{name:'Use My Workers Free'}).click({timeout:6000});}
  catch(e){console.error('Setup stage:',new URL(page.url()).pathname,await page.locator('body').innerText(),events,failures);throw e;}
  await page.waitForURL(app+'index.html?train=1');
  const saved=await page.evaluate(()=>({relay:window.BilliardsHostRelay.current(),local:JSON.stringify(localStorage),session:JSON.stringify(sessionStorage)}));
  assert.equal(saved.relay.account,id);assert(saved.relay.endpoint.endsWith('.host-one.workers.dev/'));
  assert(!saved.local.includes('ephemeral-token'));assert(!saved.session.includes('code_verifier'));
  assert.deepEqual(events,['consent','token']);assert.equal(writes.length,2);
  console.log('PASS: mocked Cloudflare consent, state and PKCE validation, owner selection, free-only deployment routes, health check and no stored OAuth token.');
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
