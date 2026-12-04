'use strict';
const {chromium}=require('playwright'),{wsServer}=require('playwright-core/lib/utilsBundle');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),E=require('../play-engine');
const root=path.join(__dirname,'..'),decodePath=process.env.BILLIARDS_QR_TEST_DECODER;
const content={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json'};
function fixture(LiveRoom){
 const sockets=new wsServer({noServer:true}),rooms=new Map(),packetCounts=new Map();
 const audit=[];
 let accepts=true,connectionsMade=0,incomingBytes=0,incomingPackets=0;
 const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname,local=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  if(!local.startsWith(root+path.sep)||!fs.existsSync(local)||!fs.statSync(local).isFile()){res.writeHead(404);return res.end();}
  res.setHeader('Content-Type',content[path.extname(local)]||'application/octet-stream');fs.createReadStream(local).pipe(res);
 });
 server.on('upgrade',(request,socket,head)=>{
  const match=new URL(request.url,'http://localhost').pathname.match(/^\/v1\/room\/([A-Za-z0-9_-]{43})$/);
  if(!match||!accepts){socket.destroy();return;}
  const key=match[1];
  if(!rooms.has(key)){
   const connections=new Set(),storage=new Map();let previous=Promise.resolve();
   const ctx={getWebSockets:()=>[...connections],storage:{get:k=>storage.get(k),put:(k,v)=>storage.set(k,v),setAlarm:()=>{},deleteAll:()=>storage.clear()},blockConcurrencyWhile:fn=>{previous=previous.then(fn);return previous;}};
   rooms.set(key,{connections,api:new LiveRoom(ctx)});
  }
  const {connections,api}=rooms.get(key);
  sockets.handleUpgrade(request,socket,head,ws=>{
   connectionsMade++;
   let attached={role:null,time:Date.now(),n:0};
   ws.serializeAttachment=v=>{attached=structuredClone(v);};ws.deserializeAttachment=()=>attached;
   connections.add(ws);
   ws.on('message',bytes=>{const msg=bytes.toString(),m=JSON.parse(msg);if(m.t==='packet'){
    incomingPackets++;incomingBytes+=bytes.length;
    packetCounts.set(key,(packetCounts.get(key)||0)+1);
    if(process.env.BILLIARDS_TRACE==='1')audit.push([attached.role,m.value]);}
    Promise.resolve(api.webSocketMessage(ws,msg)).catch(()=>ws.close());});
   ws.on('close',()=>{connections.delete(ws);api.webSocketClose(ws);});
  });
 });
 return {listen:()=>new Promise(ok=>server.listen(0,'127.0.0.1',()=>ok(server.address().port))),
  stopRelay:()=>{accepts=false;for(const c of sockets.clients)c.terminate();},connections:()=>connectionsMade,
  usage:()=>({connections:connectionsMade,packets:incomingPackets,bytes:incomingBytes}),
  close:()=>{for(const c of sockets.clients)c.terminate();server.close();},packets:packetCounts,audit};
}
// Deterministic DataChannel stand-in for runners where Chromium cannot gather
// ICE candidates. Application encryption and both signaling relays stay real.
async function simulatedDirect(page,wires){
 await page.exposeBinding('__testRtcWire',async ({page:sender},link,side,op,payload)=>{
  const entry=wires.get(link)||{};wires.set(link,entry);
  if(op==='ready'){
   entry[side]=sender;
   if(entry.h&&entry.g)await Promise.all([entry.h,entry.g].map(p=>p.evaluate(l=>window.__testRtcRead(l,'open'),link)));
  }
  if(op==='data'){
   const target=entry[side==='h'?'g':'h'];
   if(target&&!target.isClosed())await target.evaluate(([id,data])=>window.__testRtcRead(id,'data',data),[link,payload]);
  }
 });
}
function rtcInit(){
 const trace=window.__rtcTestTrace=['init'];
 const peers=new Map();window.__testRtcRead=(id,event,payload)=>peers.get(id)?.notify(event,payload);
 window.RTCPeerConnection=class {
  connectionState='new';
  createDataChannel(){trace.push('create');this.id=crypto.randomUUID();this.side='h';return this.make();}
  make(){
   peers.set(this.id,this);
   return this.channel={label:'billiards-live',bufferedAmount:0,readyState:'connecting',
    send:packet=>{if(this.channel.readyState!=='open')throw Error('closed');window.__testRtcWire(this.id,this.side,'data',packet).catch(()=>{});},
    close:()=>{this.channel.readyState='closed';peers.delete(this.id);}};
  }
  notify(event,payload){
   if(event==='open'){this.connectionState='connected';this.channel.readyState='open';this.channel.onopen?.();}
   if(event==='data'&&this.channel.readyState==='open')this.channel.onmessage?.({data:payload});
  }
  async createOffer(){return {type:'offer',sdp:this.id};}
  async createAnswer(){return {type:'answer',sdp:this.id};}
  async setRemoteDescription(d){
   trace.push('remote:'+d.type);
   this.remoteDescription=d;
   if(d.type==='offer'){this.id=d.sdp;this.side='g';this.ondatachannel?.({channel:this.make()});}
   if(d.type==='answer')void window.__testRtcWire(this.id,this.side,'ready');
  }
  async setLocalDescription(d){trace.push('local:'+d.type);this.localDescription={...d,toJSON:()=>d};if(d.type==='answer')void window.__testRtcWire(this.id,this.side,'ready');}
  close(){this.channel?.close();this.connectionState='closed';}
 }
}
async function qrLink(page){
 await page.getByRole('button',{name:'Show QR',exact:true}).click();
 const locator=page.getByRole('img',{name:'Scan this QR code to join the private session'});
 assert(await locator.isVisible());
 const expected=await page.getByLabel('Private invite link',{exact:true}).inputValue();
 assert(new URL(expected).hash.startsWith('#live='));
 if(decodePath){await page.addScriptTag({path:decodePath});const actual=await locator.evaluate(c=>window.jsQR(c.getContext('2d').getImageData(0,0,c.width,c.height).data,c.width,c.height)?.data);assert.equal(actual,expected,'QR scan resolves to exactly the share link');}
 return expected;
}
async function main(){
 const {LiveRoom}=await import('../live-session-worker/worker.mjs'),f=fixture(LiveRoom),port=await f.listen();
 let browser;try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--disable-features=WebRtcHideLocalIpsWithMdns']});}catch(error){f.close();throw error;}
 const base='http://127.0.0.1:'+port;
 async function mobile({relay=false,saved=null,width=900,height=500}={}){
  const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width,height},serviceWorkers:'block'});
  await ctx.addInitScript(({endpoint,relay,saved})=>{
   window.BILLIARDS_LIVE_CONFIG={endpoint,iceServers:[]};
   if(relay)window.RTCPeerConnection=undefined;
   else {
    window.__ice=[];
    const Impl=window.RTCPeerConnection;
    window.RTCPeerConnection=class extends Impl {
     constructor(...args){super(...args);for(const e of ['connectionstatechange','icegatheringstatechange','iceconnectionstatechange','signalingstatechange'])this.addEventListener(e,()=>window.__ice.push(e+':'+[this.connectionState,this.iceGatheringState,this.iceConnectionState,this.signalingState].join('/')));this.addEventListener('icecandidate',e=>window.__ice.push('candidate:'+(e.candidate?.type||'complete')));}
    };
   }
   if(saved&&!localStorage.getItem('billiardsPlaySession-v1'))localStorage.setItem('billiardsPlaySession-v1',JSON.stringify(saved));
  },{endpoint:'ws://127.0.0.1:'+port,relay,saved});
  return ctx;
 }
 try{
  const errors=[];
  if(process.env.BILLIARDS_HANDOFF_ONLY!=='1'){
  let state=E.create({game:'poker',names:['Guest','Host'],mode:'real',seed:42});
  state=E.reduce(state,{type:'ready'});state=E.reduce(state,{type:'shot',potted:[1],made:true});
  const chosen=E.cardLabel(state.pending[0]);
  const hostCtx=await mobile({relay:true,saved:{version:2,state,history:[]}}),guestCtx=await mobile({relay:true,width:430,height:850});
  const host=await hostCtx.newPage(),guest=await guestCtx.newPage();host.setDefaultTimeout(12000);guest.setDefaultTimeout(12000);
  host.on('pageerror',e=>errors.push(e.message));guest.on('pageerror',e=>errors.push(e.message));
  await host.goto(base+'/play.html?catalog=all',{waitUntil:'domcontentloaded'});
  await host.locator('#playResume').evaluate(e=>e.click());
  await host.getByRole('button',{name:'Invite Player',exact:true}).filter({visible:true}).click();
  await host.locator('.live-seat').filter({hasText:'Guest'}).getByRole('button',{name:'Invite',exact:true}).click();
  const invite=await qrLink(host);await guest.goto(invite);
  await guest.getByText('Your seat · Guest',{exact:false}).waitFor();
  assert.equal(await guest.getByText('Keep '+chosen,{exact:true}).count(),0);
  await guest.getByRole('button',{name:'Show my private view'}).click();
  await guest.getByRole('button',{name:'Keep '+chosen,exact:true}).click();
  await host.waitForFunction(()=>billiardsPlayStatus().phase!=='choose');
  const kept=await host.evaluate(()=>JSON.parse(localStorage.getItem('billiardsPlaySession-v1')).state.players[0].hand.length);
  assert.equal(kept,1);
  await host.getByRole('button',{name:'Revoke invite',exact:true}).click();
  await guest.getByText('The host ended this session.',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS: tablet/phone Play over encrypted relay, QR'+(decodePath?' decoded':' canvas rendered')+', concealed hand, authorized Poker choice, revoke.');
  await hostCtx.close();await guestCtx.close();
  const a=await mobile(),b=await mobile({width:430,height:850}),p=await a.newPage(),q=await b.newPage();
  p.setDefaultTimeout(12000);q.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message));q.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/?train=1',{waitUntil:'domcontentloaded'});
  await p.locator('#startFullRack').evaluate(e=>e.click());
  await p.locator('.trainer-live-launch').evaluate(e=>e.click());
  await p.getByRole('button',{name:'Start Lesson'}).click();
  const tableInvite=await qrLink(p);await q.goto(tableInvite);

  await q.getByRole('heading',{name:'Live Lesson'}).waitFor();
  let usedDirect=false;
  try{await p.getByText('Player connected directly.',{exact:true}).waitFor({timeout:6500});usedDirect=true;}
  catch(error){console.log('Direct attempt states:',await p.evaluate(()=>window.__ice),await q.evaluate(()=>window.__ice));if(process.env.BILLIARDS_REQUIRE_DIRECT)throw error;await p.getByText('Player connected.',{exact:true}).waitFor();}
  console.log('Trainer transport:',usedDirect?'direct RTCDataChannel':'encrypted relay');
  assert(await q.locator('svg text').count()>=8,'guest sees the host rack');
  await p.getByRole('button',{name:'Pass / Take Control'}).click();
  await q.waitForFunction(()=>[...document.querySelectorAll('button')].find(e=>e.textContent==='Shoot')?.disabled===false);
  const table=q.locator('svg[aria-label]').first();
  await table.click({position:{x:185,y:80}});
  await q.getByRole('button',{name:'Shoot',exact:true}).click();
  await q.getByText('Shot running',{exact:true}).waitFor({timeout:10000});
  await q.getByText('Your shot',{exact:false}).waitFor({timeout:20000});
  assert.deepEqual(errors,[]);
  console.log('PASS: tablet/phone Trainer, live table, coaching handoff and authoritative shot.');
  await p.getByRole('button',{name:'End Session',exact:true}).click();
  await q.getByText('The host ended this session.',{exact:true}).waitFor();
  await p.getByRole('button',{name:'Start Casual Match',exact:true}).click();
  const matchInvite=await qrLink(p);
  await q.goto(matchInvite);
  await q.getByRole('heading',{name:'Casual Match'}).waitFor();
  const meterStart=f.usage(),sampleStarted=Date.now();
  assert(await q.getByRole('button',{name:'Shoot',exact:true}).isDisabled(),'guest cannot shoot out of turn');
  await p.locator('.live-session-panel').getByRole('button',{name:'Back to table',exact:true}).click();
  await p.locator('#animate').evaluate(e=>e.click());
  await q.getByText('Your shot',{exact:false}).waitFor({timeout:20000});
  await q.locator('svg[aria-label]').first().click({position:{x:185,y:80}});
  await q.getByRole('button',{name:'Shoot',exact:true}).click();
  await q.getByText('Host controls the table',{exact:false}).waitFor({timeout:20000});
  assert(await q.getByRole('button',{name:'Shoot',exact:true}).isDisabled());
  assert.deepEqual(errors,[]);
  if(process.env.BILLIARDS_USAGE==='1'){
   const end=f.usage();
   console.log('Relay-only match sample:',{seconds:((Date.now()-sampleStarted)/1000).toFixed(2),
    incomingFrames:end.packets-meterStart.packets,incomingPayloadBytes:end.bytes-meterStart.bytes,
    additionalConnections:end.connections-meterStart.connections,completedShots:2});
  }
  console.log('PASS: phone/tablet Casual Match lets the host and guest take consecutive turns.');
  await a.close();await b.close();
  }
  const second=fixture(LiveRoom);const secondPort=await second.listen(),wires=new Map();
  try{
   const firstEndpoint='ws://127.0.0.1:'+port+'/',secondEndpoint='ws://127.0.0.1:'+secondPort+'/';
   async function own(endpoint,account){
    const context=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:900,height:500},serviceWorkers:'block'});
    await context.addInitScript(rtcInit);
    await context.addInitScript(({endpoint,account})=>{
     window.BILLIARDS_LIVE_CONFIG={iceServers:[]};
     localStorage.setItem('billiardsLivePersonalRelay-v1',JSON.stringify({endpoint,account}));
    },{endpoint,account});
    const page=await context.newPage();await simulatedDirect(page,wires);
    page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(13000);
    return [context,page];
   }
   const [hc,h]=await own(firstEndpoint,'1'.repeat(32)),[gc,g]=await own(secondEndpoint,'2'.repeat(32));
   await h.goto(base+'/?train=1',{waitUntil:'domcontentloaded'});
   await h.evaluate(()=>billiardsTourBridge.apply({id:'handoff-spec',title:'Handoff QA',
    balls:[[0,.28,.5],[1,.44,.5],[2,.63,.74]],target:1,pocket:[.5,0],speed:1.12,followPercent:0,sidePercent:0},{tableL:2.54,tableW:1.27}));
   await h.locator('.trainer-live-launch').evaluate(e=>e.click());
   await h.getByRole('button',{name:'Start Casual Match'}).click();
   const link=await qrLink(h);
   assert.equal(new URLSearchParams(new URL(link).hash.slice(1)).get('relay'),'127.0.0.1:'+port);
   await g.goto(link);
   await g.getByRole('heading',{name:'Casual Match'}).waitFor();
   const leave=h.getByRole('button',{name:'Leave & hand off'});
   try{await h.waitForFunction(()=>[...document.querySelectorAll('button')].some(e=>e.textContent==='Leave & hand off'&&!e.hidden&&!e.disabled));}
   catch(error){
    const diag=await Promise.all([h,g].map(page=>page.evaluate(()=>({
     status:document.querySelector('.live-share-box p,#liveStatus')?.textContent,
     saved:JSON.parse(localStorage.getItem('billiardsLiveTableSave-v1'))?.seat||null,
     personal:!!window.BilliardsHostRelay.current(),
     trace:window.__rtcTestTrace,binding:typeof window.__testRtcWire,
     handoffButton:[...document.querySelectorAll('button')].find(e=>e.textContent==='Leave & hand off')?.outerHTML
    }))));
    console.error('Handoff readiness:',diag,'paired wire entries:',[...wires.values()].map(w=>Object.keys(w)),'page errors:',errors);
    if(f.audit.length){
     const L=require('../live-session'),{key}=await L.keys(new URLSearchParams(new URL(link).hash.slice(1)).get('live'));
     const types=await Promise.all(f.audit.slice(0,30).map(async([role,packet])=>{
      try{const item=await L.unseal(key,role,packet);return [role,item.t,item.d?.type||item.value?.kind];}catch{return [role,'cannot decode'];}
     }));
     console.error('Fixture relay packet types:',types);
    }
    throw error;
   }
   // Deterministic score event, preserving a non-default full-precision table.
   await h.evaluate(()=>dispatchEvent(new CustomEvent('billiards:shot-complete',{detail:{removed:[3,4,5]}})));
   await g.waitForFunction(()=>JSON.parse(localStorage.getItem('billiardsLiveTableSave-v1'))?.cp?.score[0]===3);
   await g.getByText('Your shot · tap the cloth to aim · Host 3 – 0 You').waitFor();
   await g.goto(base+'/?train=1',{waitUntil:'domcontentloaded'});
   await g.locator('.trainer-live-launch').evaluate(e=>e.click());
   await g.getByRole('button',{name:'Rejoin Live Session',exact:true}).click();
   await g.getByText('Your shot · tap the cloth to aim · Host 3 – 0 You').waitFor();
   await h.getByText('Player rejoined. The table, score, and turn are unchanged.').waitFor();
   await h.waitForFunction(()=>[...document.querySelectorAll('button')].some(e=>e.textContent==='Leave & hand off'&&!e.hidden&&!e.disabled));
   const before=await g.evaluate(()=>JSON.parse(localStorage.getItem('billiardsLiveTableSave-v1')).cp);
   assert.equal(before.turn,'guest');
   assert.equal(second.connections(),0,'guest cloud account does not get gameplay traffic before takeover');
   f.stopRelay();
   // A real WebSocket drop must not close the established direct DataChannel.
   await h.waitForFunction(()=>[...document.querySelectorAll('button')].some(e=>e.textContent==='Leave & hand off'&&!e.hidden&&!e.disabled));
   if(process.env.BILLIARDS_ABRUPT_HANDOFF==='1')await h.close();
   else await leave.click();
   try{await g.waitForFunction(()=>document.querySelector('.trainer-live-launch')?.textContent==='Live Match');}
   catch(e){
    console.error('Takeover stage:',new URL(g.url()).pathname,new URL(g.url()).search,await g.evaluate(()=>({
     launcher:document.querySelector('.trainer-live-launch')?.outerHTML,
     pending:!!sessionStorage.getItem('billiardsLiveTakeover-v1'),
     notify:document.querySelector('.live-session-panel')?.textContent
    })),errors);
    throw e;
   }
   await g.locator('.trainer-live-launch').evaluate(e=>e.click());
   await g.getByText('Table and score restored · 0 – 3',{exact:true}).waitFor();
   const after=await g.evaluate(()=>JSON.parse(localStorage.getItem('billiardsLiveTableSave-v1')).cp);
   assert.deepEqual(after.file.layout.balls.map(({id,x,y})=>[id,x,y]),before.file.layout.balls.map(({id,x,y})=>[id,x,y]));
   assert.deepEqual(after.score,[0,3]);assert.equal(after.turn,'host');
   const next=await qrLink(g);
   assert.equal(new URLSearchParams(new URL(next).hash.slice(1)).get('relay'),'127.0.0.1:'+secondPort);
   const spectator=await mobile({relay:true});const nextGuest=await spectator.newPage();
   await nextGuest.goto(next);
   await nextGuest.getByText('The session isn’t available right now.',{exact:false}).waitFor();
   assert.equal(await nextGuest.locator('#liveView').isVisible(),false,'unrelated browser cannot take the reserved seat');
   const returning=h.isClosed()?await hc.newPage():h;
   if(h.isClosed())await simulatedDirect(returning,wires);
   await returning.goto(base+'/?train=1',{waitUntil:'domcontentloaded'});
   await returning.locator('.trainer-live-launch').evaluate(e=>e.click());
   await returning.getByRole('button',{name:'Rejoin Live Session',exact:true}).click();
   await returning.getByText('Host controls the table · Host 0 – 3 You',{exact:true}).waitFor();
   assert(second.connections()>=3);
   await g.locator('.live-session-panel').getByRole('button',{name:'Back to table',exact:true}).click();
   await g.locator('#animate').evaluate(e=>e.click());
   await returning.getByText('Your shot',{exact:false}).waitFor({timeout:21000});
   assert.deepEqual(errors,[]);
   console.log('PASS: guest rejoin on original relay; '+(process.env.BILLIARDS_ABRUPT_HANDOFF==='1'?'automatic departure':'graceful')+' handoff after old relay loss; original host rejoined reserved seat on new relay and played on. Exact layout, score and turn preserved. Direct channel simulated.');
   await spectator.close();await gc.close();await hc.close();
  }finally{second.close();}
 }finally{await browser.close();f.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
