'use strict';
const {test}=require('node:test'),{chromium}=require('playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const mimes={'.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.wasm':'application/wasm'};
const sessionKey='billiardsTogetherState-v2';
const button=(p,name)=>p.getByRole('button',{name,exact:true}).filter({visible:true}).first();
const current=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),sessionKey);
const phase=(p,expected)=>p.waitForFunction(([key,value])=>JSON.parse(localStorage.getItem(key)||'null')?.confirmed?.phase===value,[sessionKey,expected]);

function relay({mediaFixture=false}={}){
 const subscribers=new Map(),traffic={primary:0,backup:0};
 const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost'),route=/^\/test\/(primary|backup)\/([\w-]{43})$/.exec(url.pathname);
  if(mediaFixture&&url.pathname==='/test-media-fixture'){
   res.setHeader('Content-Type','text/html; charset=utf-8');
   res.end('<!doctype html><title>Shared media test</title><link rel="stylesheet" href="/live-session.css"><script src="/live-together-core.js" defer></script><script src="/live-session-ui.js" defer></script><script src="/trainer-layout-files.js" defer></script><script src="/cue-play-shared-media.js" defer></script>');
   return;
  }
  if(route){
   let room=subscribers.get(url.pathname);
   if(!room){room=new Set();subscribers.set(url.pathname,room);}
   if(req.method==='GET'){
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store','Connection':'keep-alive'});
    room.add(res);res.write('event: ready\ndata: ready\n\n');res.on('close',()=>room.delete(res));return;
   }
   if(req.method==='POST'){
    let wire='';req.on('data',b=>{wire+=b;});req.on('end',()=>{
     if(!/^[pz][\w-]{16}\.[\w-]+$/.test(wire)||wire.length>56000){res.writeHead(400).end();return;}
     traffic[route[1]]++;for(const client of room)client.write('data: '+wire+'\n\n');
     res.writeHead(204).end();
    });return;
   }
  }
  const file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){res.writeHead(404).end();return;}
  res.setHeader('Content-Type',mimes[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
 });
 return {traffic,listen:()=>new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve('http://127.0.0.1:'+server.address().port))),
  close(){for(const room of subscribers.values())for(const sub of room)sub.end();server.closeAllConnections();server.close();}};
}

async function device(browser,direct,viewport,errors,virtual){
 const ctx=await browser.newContext({viewport,hasTouch:viewport.width<900,isMobile:viewport.width<900,serviceWorkers:'block'});
 const p=await ctx.newPage();p.setDefaultTimeout(25000);p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(({direct})=>{
  if(!direct)window.RTCPeerConnection=undefined;
  if(direct==='blocked-media'){
   // The adopted match still uses its real encrypted room transport. Only
   // the WebRTC media and game peer routes are replaced by an unavailable one.
   const links=[];let directRestored=false;
   window.cueFakeRestore=value=>{directRestored=value;for(const pc of links)pc.onconnectionstatechange?.();};
   const started=AudioBufferSourceNode.prototype.start;
   window.cueBackupPlayback=0;
   AudioBufferSourceNode.prototype.start=function(...args){window.cueBackupPlayback++;return started.apply(this,args);};
   window.RTCPeerConnection=class{
    constructor(){this.transceivers=[];this.closed=false;this.iceGatheringState='complete';this.signalingState='stable';this.rtp=0;links.push(this);}
    get connectionState(){return this.closed?'closed':directRestored&&this.transceivers.length&&this.remoteDescription?'connected':'disconnected';}
    addTransceiver(kind){this.transceivers.push({receiver:{track:{kind}},sender:{track:null,async replaceTrack(track){this.track=track;}}});}
    getTransceivers(){return this.transceivers;}
    createDataChannel(label){return Object.assign(new EventTarget(),{label,readyState:'connecting',close(){this.readyState='closed';}});}
    async createOffer(){return {type:'offer',sdp:this.transceivers.length?'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n':'v=0\r\n'};}
    async createAnswer(){return {type:'answer',sdp:this.remoteDescription.sdp};}
    async setLocalDescription(desc){this.localDescription={...desc,toJSON:()=>desc};this.signalingState=desc.type==='offer'?'have-local-offer':'stable';}
    async setRemoteDescription(desc){
     this.remoteDescription=desc;
     if(desc.type==='offer'&&desc.sdp.includes('m=audio')&&!this.transceivers.length){this.addTransceiver('audio');this.addTransceiver('video');}
     this.signalingState=desc.type==='offer'?'have-remote-offer':'stable';
    }
    async getStats(){return new Map([
     ['transport',{type:'transport',selectedCandidatePairId:'pair'}],['pair',{localCandidateId:'here',remoteCandidateId:'there'}],
     ['here',{address:'192.168.50.1'}],['there',{address:'192.168.50.2'}],
     ['sound',{type:'inbound-rtp',kind:'audio',packetsReceived:++this.rtp}]
    ]);}
    async addIceCandidate(){}
    close(){this.closed=true;}
   };
  }
  window.BILLIARDS_TOGETHER_CONFIG={iceServers:[]};
  const channels=new Set();
  let offline=sessionStorage.getItem('cue-test-offline')==='1';
  window.setCueTestOffline=value=>{
   offline=value;sessionStorage.setItem('cue-test-offline',value?'1':'0');
   if(value)for(const shutdown of channels)shutdown();
  };
  window.BILLIARDS_TOGETHER_LOCAL_PROVIDER=(name,params)=>{
   const path='/test/'+name+'/'+params.room;let source,ready=false;
   const shutdown=()=>{source?.close();ready=false;params.status(false);};
   channels.add(shutdown);
   const start=()=>{
    source?.close();if(offline){shutdown();return;}
    source=new EventSource(path);
    source.addEventListener('ready',()=>{ready=true;params.status(true);});
    source.onmessage=e=>params.receive(e.data);
    source.onerror=()=>{ready=false;params.status(false);};
   };
   return {start,restart:start,ready:()=>ready,
    async send(value){if(!ready||!(await fetch(path,{method:'POST',body:value})).ok)throw Error('Test path unavailable');},
    close(){channels.delete(shutdown);source?.close();ready=false;}};
  };
  let match,ui;
  Object.defineProperty(window,'BilliardsTogetherMatch',{configurable:true,get:()=>match,set(value){
   match=value;const open=value.open;
   value.open=async args=>{
    const room=await open({...args,change(data){window.cueNetwork=data.network;args.change?.(data);}});
    window.cueMatch=room;return room;
   };
  }});
  Object.defineProperty(window,'BilliardsTogetherUI',{configurable:true,get:()=>ui,set(value){
   ui=value;const mount=value.mount;
   value.mount=(table,node)=>{window.cueTable=table;mount(table,node);};
  }});
 },{direct});
 if(direct==='virtual'){
  await p.exposeFunction('cueCarry',async (id,side,event,wire)=>{
   const peers=virtual.get(id)||new Map();virtual.set(id,peers);
   if(event==='ready'){
    peers.set(side,p);
    if(peers.size===2)for(const peer of peers.values())void peer.evaluate(id=>window.cuePeerData(id,'open'),id).catch(()=>{});
   }else{
    const other=peers.get(side==='offer'?'answer':'offer');
    if(other&&!other.isClosed())await other.evaluate(([id,wire])=>window.cuePeerData(id,'data',wire),[id,wire]);
   }
  });
  await p.addInitScript(()=>{
   const paths=new Map();window.cueTrace=[];
   window.cuePeerData=(id,event,wire)=>{
    const channel=paths.get(id);if(!channel)return;
    if(event==='open'){channel.readyState='open';channel.onopen?.();}
    else channel.onmessage?.({data:wire});
   };
   window.RTCPeerConnection=class{
    pipe(label){
     const channel={label,readyState:'connecting',bufferedAmount:0,
     send:wire=>{if(!window.cueMuteDirect)void window.cueCarry(this.id,this.side,'data',wire).catch(()=>{});},
      close:()=>{channel.readyState='closed';paths.delete(this.id);}};
     paths.set(this.id,channel);window.cueTrace.push(this.side+' channel');void window.cueCarry(this.id,this.side,'ready').catch(e=>window.cueTrace.push(e.message));return this.channel=channel;
    }
    createDataChannel(label){this.id=crypto.randomUUID();this.side='offer';return this.pipe(label);}
    async createOffer(){return {type:'offer',sdp:this.id};}
    async createAnswer(){return {type:'answer',sdp:this.id};}
    async setLocalDescription(d){this.localDescription={...d,toJSON:()=>d};}
    async setRemoteDescription(d){
     window.cueTrace.push('received '+d.type);
     if(d.type==='offer'){this.id=d.sdp;this.side='answer';this.ondatachannel?.({channel:this.pipe('btg-data')});}
    }
    close(){this.channel?.close();}
   };
  });
 }
 return p;
}
async function captureProbe(page,{dictation=false,simulateIce=false,blockVideoAutoplay=false}={}){
 await page.addInitScript(({dictation,simulateIce,blockVideoAutoplay})=>{
  window.cueCapture=[];window.cueTracks=[];window.cueCallLinks=[];
  if(blockVideoAutoplay){
   const attr=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'autoplay');
   Object.defineProperty(HTMLMediaElement.prototype,'autoplay',{...attr,set(value){
    attr.set.call(this,this instanceof HTMLVideoElement?false:value);
   }});
   const src=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'srcObject');
   Object.defineProperty(HTMLMediaElement.prototype,'srcObject',{...src,set(stream){
    src.set.call(this,stream);
    if(stream&&this instanceof HTMLVideoElement)this.pause();
   }});
  }
  const capture=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia=async constraints=>{
   cueCapture.push(Object.keys(constraints));const stream=await capture(constraints);cueTracks.push(...stream.getTracks());return stream;
  };
  if(window.RTCPeerConnection)window.RTCPeerConnection=class extends window.RTCPeerConnection{
   addTransceiver(...args){if(!cueCallLinks.includes(this))cueCallLinks.push(this);return super.addTransceiver(...args);}
   async setRemoteDescription(desc){if(desc.sdp?.includes('m=audio')&&!cueCallLinks.includes(this))cueCallLinks.push(this);return super.setRemoteDescription(desc);}
   // This runner cannot enumerate ICE interfaces. Keep real SDP, tracks and
   // permissions, but complete ICE in tests of the app's control flow.
   get iceGatheringState(){return simulateIce&&cueCallLinks.includes(this)&&this.localDescription?'complete':super.iceGatheringState;}
   get connectionState(){return simulateIce&&cueCallLinks.includes(this)&&this.localDescription&&this.remoteDescription&&this.signalingState==='stable'?'connected':super.connectionState;}
  };
  if(dictation)window.SpeechRecognition=class{
   start(){setTimeout(()=>{const result=[{transcript:'Keep the cue level.'}];result.isFinal=true;this.onresult({resultIndex:0,results:[result]});this.onend();},30);}
   stop(){this.onend();}
  };
 },{dictation,simulateIce,blockVideoAutoplay});
}
async function pairedRoom(host,guest,base,queue){
 await Promise.all([host,guest].map(p=>p.goto(base+'/?train=1',{waitUntil:'domcontentloaded'})));
 const h=await show(host),g=await show(guest);
 await h.getByRole('textbox',{name:'Player Name',exact:true}).fill('First Seat');
 await g.getByRole('textbox',{name:'Player Name',exact:true}).fill('Second Seat');
 await button(host,'Host a Match').click();
 if(queue)await h.locator('select:has(option[value="'+queue+'"])').selectOption(queue);
 await button(guest,'Join a Match').click();
 await g.getByRole('button',{name:'Join First Seat',exact:true}).click();
 if(queue?.startsWith('apa'))await button(guest,'Join Match').click();
 await Promise.all([host,guest].map(p=>phase(p,'playing')));
 return {h,g};
}
const captureArgs=['--no-sandbox','--disable-dev-shm-usage','--disable-features=WebRtcHideLocalIpsWithMdns','--allow-loopback-in-peer-connection','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required'];
const show=async p=>{
 const scope=p.locator('#trainerCuePlay');
 if(!await scope.isVisible())await button(p,'Open Cue Play').click();
 return scope;
};
const wordsToHide=/hybrid|native|p2p|wi-fi|bluetooth|invite|link|code|name is saved/i;
const hud='.cue-play-session';
async function inlineHeader(page,open){
 await page.waitForFunction(open=>{
  const hud=document.querySelector('.cue-play-session'),stage=document.getElementById('stageWrap');
  const rect=sel=>hud.querySelector(sel).getBoundingClientRect();
  const outer=hud.getBoundingClientRect(),table=stage.getBoundingClientRect(),header=rect('.cue-play-session-header');
  const brand=rect('.cue-play-session-brand'),turn=rect('.cue-play-session-details'),toggle=rect('.cue-play-chat-toggle');
  const chat=rect('.cue-play-chat'),form=rect('.cue-play-chat form');
  return outer.width>0&&outer.bottom+3<=table.top&&Math.abs(brand.left-turn.left)<1&&turn.top>=brand.bottom&&turn.right<=toggle.left&&turn.bottom<=header.bottom+1&&
   !hud.querySelector('.cue-play-session-context')&&
   (open?chat.height>0&&form.top>=header.bottom&&form.left>=outer.left&&form.right<=outer.right&&chat.bottom<=outer.bottom:chat.height===0);
 },open,{timeout:7000});
}
function clothText(page){
 return page.evaluate(()=>BilliardsLeagueCloth.mark(2.54,1.27)?.id||null);
}
async function leagueOverlay(page,id){
 const details=await page.waitForFunction(id=>{
  const mark=BilliardsLeagueCloth.mark(600,300);if(mark?.id!==id)return false;
  const c=document.createElement('canvas');c.width=600;c.height=300;
  const ctx=c.getContext('2d'),labels=[];
  ctx.fillText=label=>labels.push(label);
  BilliardsLeagueCloth.paint(ctx,p=>p,600,300);
  const data=ctx.getImageData(0,0,600,300).data;let minX=600,minY=300,maxX=0,maxY=0;
  let maxAlpha=0,tinted=0;
  for(let y=0;y<300;y++)for(let x=0;x<600;x++){
   const i=(y*600+x)*4,alpha=data[i+3];if(alpha<=25)continue;
   minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);maxAlpha=Math.max(maxAlpha,alpha);
   if(Math.abs(data[i]-data[i+1])>1||Math.abs(data[i+1]-data[i+2])>1||data[i]<249)tinted++;
  }
  return {labels,tinted,maxAlpha,actualWidth:maxX-minX,center:[(minX+maxX)/2,(minY+maxY)/2]};
 },id);
 const visible=await details.jsonValue();
 assert.deepEqual(visible.labels,[],'no separate brand badge');
 assert.equal(visible.tinted,0,'only white pixels are visible in the mark');
 assert(visible.maxAlpha>=160&&visible.maxAlpha<=165,'same opacity as the shot contact labels');
 if(id==='apa')assert(visible.actualWidth>=110,'APA itself is larger, not just its surrounding art');
 assert(Math.abs(visible.center[0]-300)<5&&Math.abs(visible.center[1]-150)<3,'the mark is centered on the felt');
}
async function verifyCameraMark(page,id){
 await page.waitForFunction(id=>Billiards3D.leagueClothState()?.id===id,id);
 const mark=await page.evaluate(()=>Billiards3D.leagueClothState());
 const heading=await page.evaluate(()=>{const camera=Billiards3D.camera(),azimuth=camera.azimuth+Math.PI;Billiards3D.restoreCamera({...camera,azimuth});return azimuth;});
 await page.waitForFunction(h=>Math.abs(Billiards3D.leagueClothState()?.heading-h)<.025,heading);
 const rotated=await page.evaluate(()=>{
  const m=Billiards3D.leagueClothState(),l=cueTable.checkpoint().layout;
  const p=k=>Billiards3D.project({x:l.tableL/2+k*Math.cos(m.heading)*m.width/2,y:l.tableW/2-k*Math.sin(m.heading)*m.width/2},m.center[1]);
  return {m,left:p(-1),right:p(1)};
 });
 assert.deepEqual(rotated.m.center,mark.center,'camera flip does not move the logo on the table');
 assert(rotated.right.x>rotated.left.x,'the logo still reads left to right from the opposite rail');
}
async function changePower(shooter,watcher,value,timeout){
 const start=Date.now();
 await shooter.evaluate(value=>{const el=document.getElementById('speed');el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));},value);
 await watcher.waitForFunction(value=>BilliardsTogetherUI.watchingAim()&&Math.abs(billiardsTourBridge.snapshot().speed-value)<.001,value,{timeout});
 return Date.now()-start;
}
function watchPaths(page){
 return page.evaluate(()=>{
  const ctx=document.getElementById('canvas').getContext('2d'),styles=new Set(['#ffffff','#ffd86b']);
  const {beginPath,moveTo,lineTo,stroke}=ctx;let points=[];
  window.cueTestPaths={};
  ctx.beginPath=function(){points=[];return beginPath.call(this);};
  ctx.moveTo=function(x,y){points.push([x,y]);return moveTo.call(this,x,y);};
  ctx.lineTo=function(x,y){points.push([x,y]);return lineTo.call(this,x,y);};
  ctx.stroke=function(){
   if(styles.has(this.strokeStyle)&&points.length>3&&Math.abs(this.lineWidth-2.2)<.01){
    let distance=0;for(let i=1;i<points.length;i++)distance+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
    if(distance>2)window.cueTestPaths[this.strokeStyle]=points;
   }
   return stroke.call(this);
  };
 });
}
async function changeAim(shooter,watcher,setup,previous=null){
 await watcher.evaluate(()=>{window.cueTestPaths={};});
 await shooter.evaluate(({aim,speed,follow,spin,elevation})=>{
  const info={aimShot:1,aimTap:true,pointerId:77};
  billiards3DTableInput('pointerdown',aim,info);billiards3DTableInput('pointerup',aim,info);
  for(const [id,value] of Object.entries({speed,follow,sideSpin:spin,cueElevation:elevation})){
   if(value===undefined)continue;
   const input=document.getElementById(id);input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));
  }
 },setup);
 await watcher.waitForFunction(({aim,speed,follow,spin})=>{
  const s=billiardsTourBridge.snapshot(),dir=cueTable.stroke(),cue=cueTable.checkpoint()?.layout.balls.find(b=>b.id===0);
  return !!cue&&BilliardsTogetherUI.watchingAim()&&Math.abs(dir.angle-Math.atan2(aim.y-cue.y,aim.x-cue.x))<.001&&
   Math.abs(s.speed-speed)<.001&&s.followPercent===Math.round(follow*100)&&s.sidePercent===Math.round(spin*100);
 },setup,{timeout:7000});
 const paths=await watcher.evaluate(()=>window.cueTestPaths);
 assert(paths['#ffffff']?.length>3&&paths['#ffd86b']?.length>3,'both moving traces were actually painted before the shot');
 if(previous)for(const color of Object.keys(paths))assert.notDeepEqual(paths[color],previous[color],'the preview changed for '+color);
 return paths;
}

test('Cue Play matches without codes, uses direct or relayed traffic, and closes with the table saved',{timeout:130_000},async()=>{
 const lab=relay(),base=await lab.listen(),errors=[],virtual=new Map();
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--disable-features=WebRtcHideLocalIpsWithMdns']});
  const route=process.env.CUE_PLAY_REAL_DIRECT==='1'?'real':'virtual';
  for(const direct of process.env.CUE_TEST_DIRECT_ONLY==='1'?[route]:[false,route]){
   const [host,guest]=await Promise.all([device(browser,direct,{width:1366,height:768},errors,virtual),device(browser,direct,{width:844,height:390},errors,virtual)]);
   await Promise.all([host,guest].map(p=>p.goto(base+'/?train=1',{waitUntil:'domcontentloaded'})));
   await host.waitForFunction(()=>window.cueTable?.checkpoint());
   await host.evaluate(()=>{
    const t=cueTable.checkpoint(),l=t.layout;
    l.tableType='pool';l.tableL=2.54;l.tableW=1.27;l.ballR=.028575;
    l.balls=[{id:0,n:'CB',x:.63,y:.55,active:true},{id:1,n:'1',x:1.28,y:.57,active:true}];l.freeAim={x:1.72,y:.63};
    Object.assign(t.state,{speed:1.25,follow:0,sideSpin:0});cueTable.restore(t);
   });
   const h=await show(host),g=await show(guest);
   assert.equal(await h.locator('input').count(),1);assert.equal(await g.locator('input').count(),1);
   assert.doesNotMatch(await h.innerText(),wordsToHide);assert.doesNotMatch(await g.innerText(),wordsToHide);
   await h.getByRole('textbox',{name:'Player Name',exact:true}).fill('Open Table Host');
   await g.getByRole('textbox',{name:'Player Name',exact:true}).fill('Visiting Player');
   await button(host,'Host a Match').click();
   if(direct)await h.locator('select:has(option[value="nine"])').selectOption('nine');
   await button(guest,'Join a Match').click();
   {
    const target=g.getByRole('button',{name:'Join Open Table Host',exact:true});
    await target.waitFor();assert.match(await g.innerText(),/Open Table Host/);await target.click();
   }
   await Promise.all([host,guest].map(p=>phase(p,'playing')));
   const players=(await current(host)).confirmed.seats.map(p=>p.name);
   assert.deepEqual(players,['Open Table Host','Visiting Player']);
   assert.doesNotMatch(await h.innerText(),wordsToHide);assert.doesNotMatch(await g.innerText(),wordsToHide);
   if(direct){
    try{await Promise.all([host,guest].map(p=>p.waitForFunction(()=>window.cueNetwork?.direct?.length===1,null,{timeout:18000})));}
    catch(error){console.log('Peer path diagnostic',await Promise.all([host,guest].map(p=>p.evaluate(()=>({path:window.cueNetwork,trace:window.cueTrace})))));throw error;}
    assert.deepEqual(await Promise.all([host,guest].map(clothText)),['nine','nine']);
    await Promise.all([host,guest].map(p=>button(p,'Back to table').click()));
    const fast=await changePower(host,guest,1.64,1400);
    if(direct==='virtual'){
     await host.evaluate(()=>{window.cueMuteDirect=true;});
     const repaired=await changePower(host,guest,2.17,3400);
     assert.equal(await host.evaluate(()=>cueNetwork.direct.length),1,'the peer channel still reports as open');
     await host.evaluate(()=>{window.cueMuteDirect=false;});
     console.log(`PASS: peer aim ${fast} ms, relay repair ${repaired} ms with an open but silent peer channel.`);
    }
    await host.setViewportSize({width:2048,height:1280});
    await host.locator(hud).getByText('Your shot',{exact:true}).waitFor();
    await Promise.all([host,guest].map(p=>inlineHeader(p,false)));
    await host.locator(hud).getByRole('button',{name:'Chat',exact:true}).click();
    await inlineHeader(host,true);
    await host.locator(hud).getByLabel('Group message',{exact:true}).fill('Nice shot');
    await host.locator(hud).getByRole('button',{name:'Send',exact:true}).click();
    const preview=guest.locator(hud).getByRole('button',{name:'Open chat. Latest message from Open Table Host: Nice shot'});
    await preview.click();
    await guest.locator(hud).getByRole('log',{name:'Group messages'}).getByText('Nice shot',{exact:true}).waitFor();
    await inlineHeader(guest,true);
    await guest.keyboard.press('Escape');
    await inlineHeader(guest,false);
    await preview.waitFor();
    await host.locator('#table3DToggle').click();
    await host.locator('#table3DCanvas').waitFor();
    await host.waitForFunction(()=>document.body.classList.contains('table-3d'));
    await host.locator(hud).getByText('Your shot',{exact:true}).waitFor();
    await inlineHeader(host,false);
    assert.equal(await clothText(host),'nine');
    await host.locator(hud).getByRole('button',{name:'Chat',exact:true}).click();
    await inlineHeader(host,true);
    await host.locator(hud).getByRole('log',{name:'Group messages'}).getByText('Nice shot',{exact:true}).waitFor();
    await host.keyboard.press('Escape');
    console.log('PASS: docked chat in 2D/3D and narrow landscape, with 9-ball rules on both players’ cloth.');
   }
   else{
    assert.equal(await clothText(host),null,'no rules decal on Open Table');
    assert.equal(await host.evaluate(()=>window.cueNetwork.direct.length),0);
    assert.ok(lab.traffic.primary>0);
    await button(host,'Back to table').click();
    await host.waitForFunction(()=>window.cueMatch?.canShoot());
    await host.locator('#animate').evaluate(el=>{if(el.disabled)throw Error('Shoot is disabled');el.click();});
    const settled=p=>p.waitForFunction(()=>window.cueMatch.state()?.lastShot,null,{timeout:38000});
    await Promise.all([host,guest].map(settled));
    assert.deepEqual((await current(host)).confirmed.snapshot,(await current(guest)).confirmed.snapshot);
   }
   await show(host);
   await button(host,'End Match').click();
   await Promise.all([host,guest].map(p=>phase(p,'ended')));
   await Promise.all([host,guest].map(p=>p.waitForFunction(()=>!window.BilliardsTogetherUI.playing())));
   assert.deepEqual(await Promise.all([host,guest].map(clothText)),[null,null]);
   const ended=[await current(host),await current(guest)];
   assert.deepEqual(ended[0].confirmed.snapshot,ended[1].confirmed.snapshot);
   assert.equal(await host.locator('#trainerCuePlay').getByText(/session ended|table saved/i).count(),0);
   assert.equal(await guest.locator('#trainerCuePlay').getByText(/session ended|table saved/i).count(),0);
   assert.equal(await host.evaluate(()=>JSON.parse(localStorage.getItem('cue-play-player-name-v1'))),'Open Table Host');
   console.log('PASS: '+(direct?direct+' peer path':'encrypted relay and a settled shot')+', code-free entry and a quiet saved end.');
   await Promise.all([host.context().close(),guest.context().close()]);
  }
  const play=await device(browser,false,{width:1000,height:600},errors);
  await play.goto(base+'/play.html');
  await play.locator('.play-home-footer').getByRole('button',{name:'Cue Play',exact:true}).click();
  const dock=play.getByRole('dialog',{name:'Cue Play',exact:true});await dock.waitFor();
  assert.doesNotMatch(await dock.innerText(),wordsToHide);
  await dock.getByRole('textbox',{name:'Player Name',exact:true}).fill('Play Visitor');
  await dock.getByRole('button',{name:'Join a Match',exact:true}).click();
  await play.locator('#trainerCuePlay').getByRole('heading',{name:'Join a Match',exact:true}).waitFor();
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();lab.close();}
});

test('moving the cue ball on the break previews the new origin without saving a move',{timeout:75000},async()=>{
 const lab=relay(),base=await lab.listen(),errors=[];
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
  const [host,guest]=await Promise.all([device(browser,false,{width:1260,height:752},errors),device(browser,false,{width:1060,height:632},errors)]);
  await Promise.all([host,guest].map(p=>p.goto(base+'/?train=1',{waitUntil:'domcontentloaded'})));
  const h=await show(host),g=await show(guest);
  await h.getByRole('textbox',{name:'Player Name',exact:true}).fill('Break player');
  await g.getByRole('textbox',{name:'Player Name',exact:true}).fill('Break viewer');
  await button(host,'Host a Match').click();
  await h.locator('select:has(option[value="nine"])').selectOption('nine');
  await button(guest,'Join a Match').click();
  await g.getByRole('button',{name:'Join Break player',exact:true}).click();
  await Promise.all([host,guest].map(p=>phase(p,'playing')));
  await Promise.all([host,guest].map(p=>button(p,'Back to table').click()));
  await host.waitForFunction(()=>cueMatch.canShoot());
  await Promise.all([host,guest].map(p=>inlineHeader(p,false)));
  await host.locator('.cue-play-session-heading').getByText('Your shot',{exact:true}).waitFor();
  await guest.locator('.cue-play-session-heading').getByText('Break player to shoot',{exact:true}).waitFor();
  const confirmed=(await current(guest)).confirmed;
  const original=confirmed.snapshot.layout.balls.find(b=>b.id===0);
  assert.equal(confirmed.snapshot.layout.balls.length,10,'first break on a full nine-ball rack');
  await guest.evaluate(()=>billiardsTableGuides.set(false));
  await watchPaths(guest);
  await guest.evaluate(()=>{
   const ctx=document.getElementById('canvas').getContext('2d');
   const sprite=BilliardsBallArt.image(0,cueTable.checkpoint().layout.ballSet),draw=ctx.drawImage;
   ctx.drawImage=function(img,...args){
    if(img===sprite&&args.length===2){const t=this.getTransform();window.breakCuePaint=[t.e,t.f];}
    return draw.call(this,img,...args);
   };
  });
  // Go through the regular shared 2D/3D pointer handlers, not a direct state edit.
  const position=await host.evaluate(()=>{
   const {layout}=cueTable.checkpoint(),cue=layout.balls.find(b=>b.id===0);
   const apex=layout.balls.filter(b=>b.id>0).sort((a,b)=>a.x-b.x)[0];
   const move={x:layout.tableL*.17,y:layout.tableW*.28},pointer={pointerId:86,pointerType:'mouse'};
   billiards3DTableInput('pointerdown',cue,pointer);
   billiards3DTableInput('pointermove',move,{...pointer,buttons:1});
   billiards3DTableInput('pointerup',move,pointer);
   const aim={aimShot:1,aimTap:true,pointerId:87};
   billiards3DTableInput('pointerdown',apex,aim);billiards3DTableInput('pointerup',apex,aim);
   return cueTable.checkpoint().layout.balls.find(b=>b.id===0);
  });
  assert(Math.hypot(position.x-original.x,position.y-original.y)>.1,'the shooter dragged the cue ball behind the head string');
  await guest.waitForFunction(p=>{
   const shown=window.breakCuePaint,point=billiardsCompassControls.project(p),r=document.getElementById('canvas').getBoundingClientRect();
   const path=cueTestPaths['#ffffff']?.[0];
   return BilliardsTogetherUI.watchingAim()&&shown&&path&&cueTestPaths['#ffd86b']?.length>3&&
    Math.hypot(shown[0]-point.x+r.left,shown[1]-point.y+r.top)<2&&Math.hypot(shown[0]-path[0],shown[1]-path[1])<2;
  },position,{timeout:8000});
  await guest.locator('#table3DToggle').click();
  await guest.waitForFunction(p=>{
   const b=Billiards3D.renderedBalls().find(b=>b.id===0),l=cueTable.checkpoint()?.layout;
   return Billiards3D.active&&l&&b&&Math.hypot(b.x+l.tableL/2-p.x,b.z+l.tableW/2-p.y)<.002;
  },position,{timeout:8000});
  assert.deepEqual((await current(guest)).confirmed,confirmed,'relocation is not saved before Shoot');
  const underlying=await guest.evaluate(()=>cueTable.checkpoint().layout.balls.find(b=>b.id===0));
  assert.deepEqual([underlying.x,underlying.y],[original.x,original.y],'viewer layout stays unchanged before Shoot');
  await guest.evaluate(()=>window.addEventListener('billiards:shot-start',()=>{window.breakReplayCue=cueTable.checkpoint()?.layout.balls.find(b=>b.id===0);},{once:true}));
  await host.locator('#animate').evaluate(el=>el.click());
  await guest.waitForFunction(p=>window.breakReplayCue&&Math.hypot(window.breakReplayCue.x-p.x,window.breakReplayCue.y-p.y)<.002,position);
  await Promise.all([host,guest].map(p=>p.waitForFunction(()=>cueMatch.state()?.lastShot,null,{timeout:38000})));
  assert.deepEqual((await current(guest)).confirmed.snapshot,(await current(host)).confirmed.snapshot);
  assert.deepEqual(errors,[]);
  console.log('PASS: the 2D cue ball and both paths move before the break, 3D agrees, and the break plays and settles from that same placement.');
 }finally{await browser?.close();lab.close();}
});

test('every player can refresh and a stale returning host catches up from a guest',{timeout:115_000},async()=>{
 const lab=relay(),base=await lab.listen(),errors=[];
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
  const [host,guest]=await Promise.all([device(browser,false,{width:1230,height:750},errors),device(browser,false,{width:844,height:390},errors)]);
  await Promise.all([host,guest].map(p=>p.goto(base+'/?train=1',{waitUntil:'domcontentloaded'})));
  await host.waitForFunction(()=>window.cueTable?.checkpoint());
  await host.evaluate(()=>{
   const t=cueTable.checkpoint(),l=t.layout;
   l.tableType='pool';l.tableL=2.54;l.tableW=1.27;l.ballR=.028575;l.allowMissingCueBall=false;
   l.balls=[{id:0,n:'CB',x:.63,y:.55,active:true},{id:1,n:'1',x:1.28,y:.57,active:true}];l.freeAim={x:1.72,y:.63};
   Object.assign(t.state,{speed:1.25,follow:0,sideSpin:0});cueTable.restore(t);
  });
  const h=await show(host),g=await show(guest);
  await h.getByRole('textbox',{name:'Player Name',exact:true}).fill('Recovering Host');
  await g.getByRole('textbox',{name:'Player Name',exact:true}).fill('Ready Guest');
  await button(host,'Host a Match').click();
  const formats=h.locator('select').first();
  assert.match(await formats.textContent(),/APA 8-ball.*BCA Pool League.*USAPL.*Ultimate Pool/s);
  for(const [queue,id] of [['apa8','apa'],['apa9','apa'],['usapl','usapl'],['ultimate','ultimate'],['bcapl','bcapl']]){
   await formats.selectOption(queue);await leagueOverlay(host,id);
  }
  for(const p of [host,guest])assert.equal(await p.locator('.cue-league-cloth-controls').count(),0);
  await button(guest,'Join a Match').click();
  await g.locator('select').first().selectOption('bcapl');
  await leagueOverlay(guest,'bcapl');
  await g.getByRole('button',{name:'Join Recovering Host',exact:true}).click();
  await Promise.all([host,guest].map(p=>phase(p,'playing')));
  await Promise.all([host,guest].map(p=>leagueOverlay(p,'bcapl')));
  assert.equal((await current(host)).confirmed.seats.length,2);
  const previous=await current(host);
  await Promise.all([host,guest].map(p=>button(p,'Back to table').click()));

  const hBar=host.locator('.cue-play-session'),gBar=guest.locator('.cue-play-session');
  await hBar.locator('.cue-play-session-header').getByText('Your shot',{exact:true}).waitFor();
  await Promise.all([hBar,gBar].map(b=>b.getByRole('button',{name:'Refresh',exact:true}).waitFor()));
  await hBar.getByRole('button',{name:'Chat',exact:true}).click();
  await hBar.locator(':scope > .cue-play-chat-inline').getByRole('textbox',{name:'Group message'}).waitFor();
  await host.waitForFunction(()=>{
   const box=document.querySelector('.cue-play-session'),form=box?.querySelector('.cue-play-chat-inline form'),stage=document.getElementById('stageWrap');
   return form&&stage&&form.getBoundingClientRect().bottom<=box.getBoundingClientRect().bottom+.5&&
     box.getBoundingClientRect().bottom<=stage.getBoundingClientRect().top+.5;
  });
  await hBar.getByRole('button',{name:'Chat',exact:true}).click();

  // Draw the shooter's cue-ball and object-ball predictions on the other
  // screen. The confirmed table and turn must not change as they aim.
  await guest.evaluate(()=>billiardsTableGuides.set(false));
  await watchPaths(guest);
  const beforeAim=await guest.evaluate(()=>cueMatch.state().seq);
  const first=await changeAim(host,guest,{aim:{x:1.28,y:.565},speed:1.65,follow:-.24,spin:.20,elevation:0});
  await guest.locator('#table3DToggle').click();
  await guest.waitForFunction(()=>document.body.classList.contains('table-3d'));
  await verifyCameraMark(guest,'bcapl');
  await changeAim(host,guest,{aim:{x:1.28,y:.582},speed:2.31,follow:.34,spin:-.18},first);
  assert.equal(await guest.evaluate(()=>cueMatch.state().seq),beforeAim);
  assert.equal(await guest.evaluate(()=>cueMatch.aim(cueTable.stroke())),false,'the waiting seat cannot send aim');
  assert.deepEqual((await current(guest)).confirmed,previous.confirmed);
  console.log('PASS: white logos without a badge, camera-facing 3D logo, and live cue/object paths with guides off.');

  await host.waitForFunction(()=>window.cueMatch?.canShoot());
  await host.locator('#animate').evaluate(el=>{if(el.disabled)throw Error('Shoot is disabled');el.click();});
  await Promise.all([host,guest].map(p=>p.waitForFunction(()=>window.cueMatch.state()?.lastShot,null,{timeout:38000})));
  const settled=(await current(guest)).confirmed;
  const committed=await guest.evaluate(()=>cueMatch.state().seq);
  assert.deepEqual((await current(host)).confirmed,settled);
  assert.equal(Object.values(settled.stats)[0].shots,1);
  const board=guest.getByRole('region',{name:'Cue Play scoreboard'});
  await board.waitFor();
  assert.match(await board.innerText(),/Recovering Host.*?1 shot\b/s);
  assert.match(await board.innerText(),/BCA Pool League.*Practice points/s);

  // Model a host losing the connection and restarting with only the earlier
  // verified journal. The guest must keep its settled state and repair the host.
  await host.evaluate(([k,value])=>{window.setCueTestOffline(true);localStorage.setItem(k,JSON.stringify(value));},[sessionKey,previous]);
  await gBar.getByText('Reconnecting…',{exact:true}).waitFor({timeout:20000});
  assert.match(await board.innerText(),/Reconnecting/);
  await gBar.getByRole('button',{name:'Refresh',exact:true}).click();
  assert.equal(await guest.evaluate(()=>cueMatch.state().seq),committed,'personal refresh must not add a shared table edit');
  assert.deepEqual((await current(guest)).confirmed,settled);
  await host.evaluate(()=>window.setCueTestOffline(false));
  await host.reload({waitUntil:'domcontentloaded'});
  await host.waitForFunction(seq=>window.cueMatch?.state()?.seq===seq&&window.cueMatch.quorum(),committed,{timeout:23000});
  assert.deepEqual((await current(host)).confirmed,settled,'guest replayed the confirmed results into the returning host');
  await guest.waitForFunction(()=>window.cueMatch.quorum());

  // A guest that comes back without touching the UI also gets reconnected.
  await guest.evaluate(()=>window.setCueTestOffline(true));
  await hBar.getByText('Reconnecting…',{exact:true}).waitFor({timeout:20000});
  await guest.evaluate(()=>window.setCueTestOffline(false));
  await Promise.all([host,guest].map(p=>p.waitForFunction(()=>window.cueMatch.quorum(),null,{timeout:20000})));
  assert.deepEqual((await current(host)).confirmed,(await current(guest)).confirmed);
  assert.deepEqual(errors,[]);
  console.log('PASS: per-player refresh, inline chat clear of the table, league overlay, scoreboard stats, stale host catch-up and automatic guest recovery.');
 }finally{await browser?.close();lab.close();}
});

const callPanel=p=>p.locator('.cue-media-panel');
const cl=(p,name)=>callPanel(p).getByRole('button',{name,exact:true});
test('Cue Play sends photos and layouts and plays backup voice with the direct path blocked, then switches back',{timeout:55000},async()=>{
 const lab=relay(),base=await lab.listen(),errors=[];let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:captureArgs});
  const [pc,tablet]=await Promise.all([device(browser,'blocked-media',{width:1280,height:800},errors),device(browser,'blocked-media',{width:844,height:390},errors)]);
  await pairedRoom(pc,tablet,base,'open');
  const beforeSharing=(await current(pc)).confirmed.snapshot;
  for(const p of [pc,tablet]){
   await button(p,'Voice and video').click();
   await cl(p,'Join call').click();
  }
  const read=(p,value,timeout=10000)=>p.waitForFunction(s=>document.querySelector('.cue-media-routes')?.textContent.includes(s),value,{timeout});
  await Promise.all([pc,tablet].map(p=>read(p,'Standby · Internet / match relay verified')));
  await cl(tablet,'Camera on').click();
  await cl(tablet,'Microphone on').click();
  await read(pc,'Audio · Backup · Internet / match relay');
  await read(pc,'Video · Waiting for video');
  assert.ok(await pc.evaluate(()=>cueBackupPlayback>0),'the backup decoded and scheduled actual audio bytes');
  if(!await callPanel(tablet).isVisible())await tablet.locator('.cue-media-indicator').click();
  await cl(tablet,'Photos, videos and layouts').click();
  const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jlrkAAAAASUVORK5CYII=','base64');
  await callPanel(tablet).locator('input[type=file]').setInputFiles({name:'Test photo.png',mimeType:'image/png',buffer:image});
  assert.ok(await cl(tablet,'Send file').isEnabled(),'voice and video do not have to connect to send a photo');
  await cl(tablet,'Send file').click();
  await pc.waitForFunction(()=>document.querySelector('.cue-media-shared-card img')?.naturalWidth===1,null,{timeout:8500});
  const size=await tablet.evaluate(async ()=>{
   const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=850;
   const ctx=canvas.getContext('2d'),data=ctx.createImageData(canvas.width,canvas.height);
   let seed=42;
   for(let i=0;i<data.data.length;i+=4){
    for(let c=0;c<3;c++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data.data[i+c]=seed>>>24;}
    data.data[i+3]=255;
   }
   ctx.putImageData(data,0,0);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.97));
   const input=document.querySelector('.cue-media-share input[type=file]'),d=new DataTransfer();
   d.items.add(new File([blob],'Large photo.jpg',{type:'image/jpeg'}));
   input.files=d.files;input.dispatchEvent(new Event('change',{bubbles:true}));return blob.size;
  });
  assert.ok(size>256*1024,'exercise the large-JPEG fallback on the device that sends it');
  await cl(tablet,'Send file').click();
  await pc.waitForFunction(()=>{const img=document.querySelector('.cue-media-shared-card img');return img?.alt==='Large photo.jpg'&&img.naturalWidth>100;},null,{timeout:15000});
  await cl(tablet,'Send current table layout').click();
  await pc.waitForFunction(()=>[...document.querySelectorAll('.cue-media-shared-card strong')].some(el=>el.textContent.startsWith('Table layout from')),null,{timeout:8500});
  await cl(tablet,'Send file').evaluate(el=>{if(el.disabled)throw Error('Photos not available after layout');});
  await pc.evaluate(()=>cueFakeRestore(true));
  await read(pc,'Audio · Receiving · Local / private network');
  const before=await pc.evaluate(()=>cueBackupPlayback);
  await new Promise(resolve=>setTimeout(resolve,1100));
  assert.equal(await pc.evaluate(()=>cueBackupPlayback),before,'backup playback stopped when direct audio was verified');
  await pc.evaluate(()=>cueFakeRestore(false));
  await read(pc,'Audio · Backup · Internet / match relay');
  await pc.evaluate(()=>window.setCueTestOffline(true));
  await pc.waitForFunction(()=>cueNetwork&&!cueNetwork.primary);
  await pc.evaluate(()=>{window.setCueTestOffline(false);window.dispatchEvent(new Event('online'));});
  await pc.waitForFunction(()=>cueNetwork?.primary&&cueMatch?.quorum(),null,{timeout:8500});
  assert.deepEqual((await current(pc)).confirmed.snapshot,beforeSharing,'sharing must not apply a layout or change the table');
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();lab.close();}
});
async function directMedia(p,kind){
 if(kind!=='video'&&kind!=='audio')return p.waitForFunction(()=>cueCallLinks.some(x=>x.connectionState==='connected'),null,{timeout:14000});
 // evaluate awaits the stats poll. An async predicate in waitForFunction
 // would accept the Promise itself without checking whether it is true.
 assert.ok(await p.evaluate(async kind=>{
  const until=performance.now()+14000;
  do{
   const pc=cueCallLinks.find(x=>x.connectionState==='connected');
   if(pc){
    const remote=pc.getReceivers().map(r=>r.track);
    const playing=[...document.querySelectorAll('.cue-media-tile '+kind)].some(out=>
     out.srcObject?.getTracks().some(t=>remote.includes(t))&&!out.paused&&
     (kind==='video'?out.videoWidth>0:out.readyState>=2));
    if(playing&&[...(await pc.getStats()).values()].some(s=>s.type==='inbound-rtp'&&s.kind===kind&&s.packetsReceived>0))return true;
   }
   await new Promise(resolve=>setTimeout(resolve,150));
  }while(performance.now()<until);
  return false;
 },kind),`No incoming ${kind} packets reached the player`);
}
test('Cue Play plays a remote source in the corner with autoplay off and restarts its audio when the mic comes back',{timeout:50000},async()=>{
 const lab=relay(),base=await lab.listen(),errors=[];let browser,pc,tablet;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:captureArgs});
  [pc,tablet]=await Promise.all([device(browser,true,{width:1280,height:720},errors),device(browser,true,{width:844,height:390},errors)]);
  await captureProbe(pc,{simulateIce:true,blockVideoAutoplay:true});
  await captureProbe(tablet,{simulateIce:true});
  await pairedRoom(pc,tablet,base,'open');
  const quick=(p,name)=>p.locator('.cue-media-corner').getByRole('button',{name,exact:true});
  for(const p of [pc,tablet]){
   await button(p,'Voice and video').click();
   await cl(p,'Join call').click();
   await cl(p,'Close Cue Play').click();
   await button(p,'Back to table').click();
  }
  await Promise.all([pc,tablet].map(p=>directMedia(p,'connection')));
  // Feed real media elements a deterministic received stream. The loopback
  // test environment cannot enumerate network interfaces for real ICE.
  await pc.evaluate(async ()=>{
   const link=cueCallLinks.find(x=>x.connectionState==='connected');
   const canvas=document.createElement('canvas');canvas.width=32;canvas.height=18;
   const ctx=canvas.getContext('2d');ctx.fillStyle='#28d97d';ctx.fillRect(0,0,32,18);
   const [video]=canvas.captureStream(10).getVideoTracks();
   setInterval(()=>ctx.fillRect(0,0,32,18),100);
   const ac=new AudioContext(),sink=ac.createMediaStreamDestination(),osc=ac.createOscillator(),vol=ac.createGain();
   vol.gain.value=.01;osc.connect(vol).connect(sink);osc.start();await ac.resume();
   const [audio]=sink.stream.getAudioTracks();
   window.cueReceivedVideo=video;
   link.ontrack({track:video});link.ontrack({track:audio});
  });
  await quick(tablet,'Turn microphone on').click();
  await quick(tablet,'Turn camera on').click();
  await callPanel(pc).getByText('Second Seat · Mic on',{exact:true}).waitFor({state:'attached'});
  await quick(tablet,'Turn microphone off').click();
  await pc.waitForFunction(()=>{
   const tile=[...document.querySelectorAll('.cue-media-tile')].find(x=>x.textContent==='Second Seat · Mic off');
   const audio=tile?.querySelector('audio');if(!audio?.srcObject)return false;
   audio.autoplay=false;audio.pause();return true;
  },null,{timeout:7000});
  await quick(tablet,'Turn microphone on').click();
  await pc.waitForFunction(()=>{
   const tile=[...document.querySelectorAll('.cue-media-tile')].find(x=>x.textContent==='Second Seat · Mic on');
   const audio=tile?.querySelector('audio');return audio?.srcObject&&!audio.paused&&audio.readyState>=2;
  });
  await pc.waitForFunction(()=>{
   const corner=document.querySelector('.cue-media-corner:not([hidden])');
   const video=corner?.querySelector('video');
   const track=video?.srcObject?.getVideoTracks()[0];
   if(!track||!video.videoWidth||video.paused||corner.querySelector('figcaption')?.textContent!=='Second Seat')return false;
   if(track!==cueReceivedVideo)return false;
   const sample=document.createElement('canvas');sample.width=32;sample.height=18;
   const ctx=sample.getContext('2d',{willReadFrequently:true});ctx.drawImage(video,0,0,32,18);
   return ctx.getImageData(0,0,32,18).data.some((n,i)=>i%4!==3&&n>10);
  },null,{timeout:12000});
  assert.deepEqual(errors,[]);
 }catch(e){
  if(pc&&tablet)console.log('Media diagnostic',JSON.stringify(await Promise.all([pc,tablet].map(p=>p.evaluate(()=>({
   call:document.querySelector('.cue-media-status')?.textContent,
   linkStates:cueCallLinks.map(c=>[c.connectionState,c.iceGatheringState,c.signalingState]),
   tiles:[...document.querySelectorAll('.cue-media-tile')].map(t=>({
    label:t.textContent,
    feeds:[...t.querySelectorAll('video,audio')].map(x=>[x.tagName,!!x.srcObject,x.paused,x.readyState])
   }))
  })).catch(()=>null))),null,2));
  throw e;
 }finally{await browser?.close();lab.close();}
});

test('Cue Play photos, layouts and sender-led video playback work in the browser, with takeover and local replay',{timeout:45000},async()=>{
 const lab=relay({mediaFixture:true}),base=await lab.listen(),errors=[];let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:captureArgs});
  const p=await device(browser,false,{width:1280,height:800},errors);
  await p.goto(base+'/test-media-fixture',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.BilliardsCueFiles);
  await p.evaluate(()=>{
   const area=document.createElement('main');
   Object.assign(area.style,{position:'fixed',inset:'0',zIndex:'9000',background:'#152830',color:'#fff',padding:'20px',display:'grid',gridTemplateColumns:'1fr 1fr',overflow:'auto'});
   document.body.append(area);
   const [first,second]=['Alice','Bob'].map(name=>{
    const section=document.createElement('section');section.id='testMedia'+name;area.append(section);
    const layout=()=>({name:'Break practice',tableL:2.54,tableW:1.27,ballR:.028575,balls:[{id:0,x:.4,y:.6},{id:1,x:1.8,y:.4}]});
    return {name,section,files:BilliardsCueFiles.create({seat:other=>other,busy:()=>false,fullscreen(){},layout})};
   });
   const pair=new MessageChannel();
   function link(port){
    const channel=new EventTarget();
    channel.readyState='open';channel.bufferedAmount=0;channel.send=data=>port.postMessage(data);
    channel.close=()=>{channel.readyState='closed';port.close();channel.dispatchEvent(new Event('close'));};
    port.onmessage=e=>channel.dispatchEvent(new MessageEvent('message',{data:e.data}));
    return channel;
   }
   first.files.mount(first.section);second.files.mount(second.section);
   first.files.bind(second.name,link(pair.port1));second.files.bind(first.name,link(pair.port2));
  });
  const first=p.locator('#testMediaAlice'),second=p.locator('#testMediaBob');
  for(const participant of [first,second])await participant.getByRole('button',{name:'Photos, videos and layouts',exact:true}).click();
  await p.evaluate(()=>{window.BilliardsSavedFiles={async remember(file){window.cueSavedTestLayout=file;}};});
  await first.getByRole('button',{name:'Send current table layout'}).click();
  await second.getByText('Table layout from Alice · Break practice',{exact:true}).waitFor({timeout:8000});
  assert.equal(await p.evaluate(()=>window.cueSavedTestLayout??null),null,'receiving it must not save or load the layout');
  await second.getByRole('button',{name:'Save table layout'}).click();
  await second.getByText('Saved under Saved Files on This Device.',{exact:true}).waitFor();
  assert.deepEqual(await p.evaluate(()=>cueSavedTestLayout.layout.balls.map(b=>b.x)),[.4,1.8]);
  const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jlrkAAAAASUVORK5CYII=','base64');
  await second.locator('input[type=file]').setInputFiles({name:'table.png',mimeType:'image/png',buffer:pixel});
  await second.getByRole('button',{name:'Send file'}).click();
  await first.getByText(/Received table\.png\./).waitFor({timeout:5000});
  await p.waitForFunction(()=>document.querySelector('#testMediaAlice img')?.naturalWidth===1);

  await p.evaluate(async ()=>{
   const canvas=document.createElement('canvas');canvas.width=64;canvas.height=36;
   const ctx=canvas.getContext('2d'),stream=canvas.captureStream(12);
   const recorder=new MediaRecorder(stream,{mimeType:'video/webm'}),parts=[];
   recorder.ondataavailable=e=>parts.push(e.data);
   const complete=new Promise(resolve=>recorder.onstop=resolve);
   recorder.start();
   const timer=setInterval(()=>{ctx.fillStyle=ctx.fillStyle==='#1455aa'?'#19846c':'#1455aa';ctx.fillRect(0,0,64,36);},50);
   await new Promise(resolve=>setTimeout(resolve,3800));
   recorder.stop();await complete;clearInterval(timer);stream.getTracks().forEach(t=>t.stop());
   const transfer=new DataTransfer();
   transfer.items.add(new File(parts,'cue drill.webm',{type:'video/webm'}));
   const input=document.querySelector('#testMediaAlice input[type=file]');input.files=transfer.files;
   input.dispatchEvent(new Event('change',{bubbles:true}));
  });
  await first.getByRole('button',{name:'Send file'}).click();
  await first.getByText(/Sent cue drill\.webm\./).waitFor({timeout:8000});
  await second.getByRole('button',{name:'Open video'}).click();
  await first.getByText('You control both players’ playback',{exact:true}).waitFor();
  await second.getByText('Following Alice',{exact:true}).waitFor();
  const firstVideo=first.locator('video'),secondVideo=second.locator('video');
  await firstVideo.evaluate(v=>{v.loop=true;return v.play();});
  await p.waitForFunction(()=>{const v=document.querySelector('#testMediaBob video');return v&&!v.paused&&v.videoWidth===64;});
  await second.getByRole('button',{name:'Take playback control'}).click();
  await first.getByText('Following Bob',{exact:true}).waitFor();
  await second.getByText('You control both players’ playback',{exact:true}).waitFor();
  await secondVideo.evaluate(v=>v.pause());
  await p.waitForFunction(()=>document.querySelector('#testMediaAlice video').paused);
  await first.getByRole('button',{name:'Play independently'}).click();
  await firstVideo.evaluate(v=>v.play());
  assert.ok(await secondVideo.evaluate(v=>v.paused));
  await first.getByRole('button',{name:'Follow shared playback'}).click();
  await p.waitForFunction(()=>document.querySelector('#testMediaAlice video').paused);
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();lab.close();}
});

test('Cue Play voice and video resume with the same group across Billiards Play games',{timeout:90000},async()=>{
 const lab=relay(),base=await lab.listen(),errors=[];let browser,devices;
 const real=process.env.CUE_PLAY_REAL_MEDIA==='1';
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:captureArgs});
  devices=await Promise.all([device(browser,true,{width:1280,height:720},errors),device(browser,true,{width:844,height:390},errors)]);
  const [host,guest]=devices;
  await Promise.all(devices.map(p=>captureProbe(p,{simulateIce:!real})));
  await pairedRoom(host,guest,base,'open');
  const token=(await current(host)).token;
  for(const p of devices){
   await button(p,'Voice and video').click();
   await cl(p,'Join call').click();
  }
  assert.deepEqual(await Promise.all(devices.map(p=>p.evaluate(()=>cueCapture))),[[],[]]);
  await directMedia(host,'connection');
  for(const p of devices){await cl(p,'Microphone on').click();await cl(p,'Camera on').click();}
  for(const [i,p] of devices.entries()){
   await p.waitForFunction(label=>[...document.querySelectorAll('.cue-media-tile')].some(x=>x.textContent===label&&x.querySelector('video').srcObject),i===0?'Second Seat · Mic on':'First Seat · Mic on');
   await p.waitForFunction(()=>cueCallLinks.some(pc=>pc.getTransceivers().filter(t=>t.currentDirection==='sendrecv'&&cueTracks.includes(t.sender.track)&&t.sender.track.readyState==='live').length===2));
   if(real){await directMedia(p,'video');await directMedia(p,'audio');}
   assert.deepEqual(await p.evaluate(()=>cueCapture),[['audio'],['video']]);
  }
  console.log('PASS: receive-only join, separate camera and mic toggles, and both tracks attached '+(real?'with live playback.':'(ICE simulated).'));
  await cl(host,'Close Cue Play').click();
  await button(host,'Take group to Billiards Play').click();
  await Promise.all([host.waitForURL(/play\.html\?cueGroup=1/),guest.waitForURL(/live-join\.html\?cueGroup=1/)]);
  await Promise.all(devices.map(p=>p.locator('.cue-media-indicator:not([hidden])').waitFor()));
  await Promise.all(devices.map(p=>directMedia(p,'connection')));
  assert.deepEqual(await Promise.all(devices.map(async p=>(await current(p)).token)),[token,token]);
  console.log('PASS: same room and call restored after both Trainer pages changed.');
  const before=await host.evaluate(()=>cueCallLinks.length);
  await host.locator('#playDialog button[data-game="killer"]').click();
  await button(host,'Rack them up').click();
  await host.waitForFunction(()=>billiardsPlayStatus()?.game==='killer');
  await guest.getByRole('heading',{name:/killer/i}).first().waitFor();
  await button(host,'Games').click();
  await host.locator('#playDialog button[data-game="horse"]').click();
  await button(host,'Start new game').click();
  await host.waitForFunction(()=>billiardsPlayStatus()?.game==='horse');
  await guest.getByRole('heading',{name:'H-O-R-S-E',exact:true}).waitFor();
  assert.equal(await host.evaluate(()=>cueCallLinks.length),before,'game changes must not recreate the call');
  assert.equal(await host.locator('#learningWhisperNotes').count(),0);
  await button(host,'Games').click();
  await button(host,'Pub challenges').click();
  await host.waitForURL(/category=pub/);
  await host.locator('.cue-media-indicator:not([hidden])').waitFor();
  await directMedia(host,'connection');
  assert.equal((await current(host)).token,token);
  await host.locator('.cue-media-indicator:not([hidden])').click();
  await cl(host,'Leave call').click();
  await host.waitForFunction(()=>cueTracks.every(t=>t.readyState==='ended'));
  assert.deepEqual(errors,[]);
  console.log('PASS: Killer and H-O-R-S-E keep the call, the reloaded game catalog rejoins, and leaving stops capture.');
 }catch(e){
  if(devices)console.log('Call diagnostic',JSON.stringify(await Promise.all(devices.map(p=>p.evaluate(()=>({
    path:location.pathname,scene:window.cueMatch?.state()?.scene,call:document.querySelector('.cue-media-status')?.textContent,tiles:[...document.querySelectorAll('.cue-media-tile span')].map(x=>x.textContent),game:document.querySelector('#playTitle,#liveTitle')?.textContent,
    links:window.cueCallLinks?.map(pc=>({state:pc.connectionState,ice:pc.iceConnectionState,signaling:pc.signalingState,
     local:pc.localDescription?.sdp.match(/a=candidate:.+/g),remote:pc.remoteDescription?.sdp.match(/a=candidate:.+/g)}))
  })).catch(()=>null))),null,2));
  throw e;
 }finally{await browser?.close();lab.close();}
});

async function openWhisper(p){
 await p.locator('#phoneControls').click();
 const learning=p.locator('#learningSection > .sectionToggle');
 if(await learning.getAttribute('aria-expanded')!=='true')await learning.click();
 assert.equal(await p.locator('#learningLabTools + #learningWhisperNotes').count(),1);
 const notes=p.locator('#learningWhisperNotes');await notes.scrollIntoViewIfNeeded();
 if(p.viewportSize().width<900)await notes.tap();else await notes.click();
 return p.locator('.cue-learning-notes');
}

test('Cue Play side tab activates a corner call dock in 2D and 3D only for that call',{timeout:65000},async()=>{
 const lab=relay(),base=await lab.listen(),errors=[];let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:[...captureArgs,'--enable-unsafe-swiftshader']});
  const [host,tablet]=await Promise.all([device(browser,true,{width:2048,height:1280},errors),device(browser,true,{width:844,height:390},errors)]);
  await Promise.all([host,tablet].map(p=>captureProbe(p,{simulateIce:true})));
  await pairedRoom(host,tablet,base,'open');
  const dock=p=>p.getByRole('region',{name:'Cue Play call controls'});
  const quick=(p,name)=>dock(p).getByRole('button',{name,exact:true});
  const visibleInCorner=p=>p.waitForFunction(()=>{
   const node=document.querySelector('.cue-media-corner'),stage=document.getElementById('stageWrap'),speed=document.getElementById('phoneSpeedRail');
   if(!node||node.hidden)return false;
   const a=node.getBoundingClientRect(),b=stage.getBoundingClientRect(),c=speed.getBoundingClientRect();
   return a.width>0&&a.left>=b.right+4&&a.right<c.left-2&&a.top>=b.top&&a.top<b.top+18&&a.bottom<=innerHeight;
  });
  for(const p of [host,tablet])assert.equal(await dock(p).count(),0,'no corner controls just for joining a match');
  // A call opened by another entry point, such as the cross-mode call
  // panel, must not enable the Trainer dock without the sidebar action.
  await tablet.evaluate(()=>cueMatch.media.open());
  await cl(tablet,'Join call').click();
  await cl(tablet,'Close Cue Play').click();
  assert.equal(await dock(tablet).count(),0,'no corner dock without sidebar activation');
  await button(host,'Voice and video').click();
  assert.equal(await dock(host).count(),0,'opening the panel alone must not show the dock');
  await cl(host,'Join call').click();
  assert.equal(await dock(host).count(),0,'the mini controls do not duplicate an open full call panel');
  await cl(host,'Close Cue Play').click();
  await button(tablet,'Voice and video').click();
  await cl(tablet,'Close Cue Play').click();
  for(const p of [host,tablet]){
   await button(p,'Back to table').click();await dock(p).waitFor();
   assert.deepEqual(await p.evaluate(()=>cueCapture),[],'sidebar activation does not turn either device on');
   await quick(p,'Turn camera on').click();await quick(p,'Turn camera off').waitFor();
   await quick(p,'Turn microphone on').click();await quick(p,'Turn microphone off').waitFor();
   assert.equal(await p.locator('.cue-media-indicator').textContent(),'In call');
   const video=dock(p).locator('video');
   await p.waitForFunction(()=>document.querySelector('.cue-media-corner video')?.videoWidth>0);
   await visibleInCorner(p);
   const camera=await video.evaluate(v=>v.srcObject.getVideoTracks()[0].id);
   if(process.env.CUE_CORNER_CAPTURE_DIR&&p===host)await p.screenshot({path:path.join(process.env.CUE_CORNER_CAPTURE_DIR,'cue-play-corner-2d.png')});
   await p.locator('#table3DToggle').click();
   await p.waitForFunction(()=>Billiards3D.active);
   await visibleInCorner(p);
   await quick(p,'Turn microphone off').waitFor();
   assert.equal(await video.evaluate(v=>v.srcObject.getVideoTracks()[0].id),camera,'3D preserves the same camera capture');
   if(process.env.CUE_CORNER_CAPTURE_DIR&&p===host)await p.screenshot({path:path.join(process.env.CUE_CORNER_CAPTURE_DIR,'cue-play-corner-3d.png')});
   await quick(p,'Turn camera off').click();await dock(p).locator('figure').waitFor({state:'hidden'});
   await quick(p,'Turn microphone off').click();await quick(p,'Turn microphone on').waitFor();
   await p.locator('.cue-media-indicator').click();await cl(p,'Leave call').click();
   await dock(p).waitFor({state:'hidden'});
   await p.waitForFunction(()=>!document.body.classList.contains('cue-media-corner-active')&&cueTracks.every(t=>t.readyState==='ended'));
   assert.deepEqual(await p.evaluate(()=>cueCapture),[['video'],['audio']]);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: explicit sidebar activation only, independent mic and camera, visible 2D/3D corner with preserved video, and cleanup on leave.');
 }finally{await browser?.close();lab.close();}
});

test('Cue Play separates tablet microphone capture from duplicate call answers',{timeout:55000},async()=>{
 const lab=relay(),base=await lab.listen(),errors=[];let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:captureArgs});
  const [host,tablet]=await Promise.all([device(browser,true,{width:1280,height:720},errors),device(browser,true,{width:844,height:390},errors)]);
  await Promise.all([host,tablet].map(p=>captureProbe(p,{simulateIce:true})));
  await pairedRoom(host,tablet,base,'open');
  for(const p of [host,tablet]){
   await button(p,'Voice and video').click();
   await p.evaluate(()=>{
    const panel=document.querySelector('.cue-media-panel'),summary=panel.querySelector('.cue-media-status');
    window.cueCallNotices=[];window.cueDuplicateAnswers=0;
    new MutationObserver(()=>cueCallNotices.push(summary.textContent)).observe(summary,{childList:true,subtree:true,characterData:true});
    const media=cueMatch.media,receive=media.receive;
    media.receive=(from,frame)=>{
     const first=receive(from,frame);
     if(frame.kind==='answer'&&cueDuplicateAnswers===0){cueDuplicateAnswers++;return Promise.all([first,receive(from,frame)]);}
     return first;
    };
   });
  }
  for(const p of [host,tablet])await cl(p,'Join call').click();
  await Promise.all([host,tablet].map(p=>directMedia(p,'connection')));
  const traces=await Promise.all([host,tablet].map(p=>p.evaluate(()=>({answers:cueDuplicateAnswers,notices:cueCallNotices}))));
  assert.equal(traces.reduce((n,x)=>n+x.answers,0),1,'delivered a duplicate answer during negotiation');
  assert(!traces.some(x=>x.notices.includes('Could not finish the direct call.')),'a duplicate answer must not tear down a successful call');
  await tablet.evaluate(()=>{
   const before=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices),reject=['NotAllowedError','NotReadableError'];
   window.cueAudioRequests=[];
   navigator.mediaDevices.getUserMedia=async constraints=>{
    if(constraints.audio){cueAudioRequests.push(constraints.audio);if(reject.length)throw new DOMException('Tablet audio fixture',reject.shift());}
    return before(constraints);
   };
  });
  await cl(tablet,'Camera on').click();
  await cl(tablet,'Camera off').waitFor();
  await cl(tablet,'Microphone on').click();
  await callPanel(tablet).getByText(/microphone access is blocked/i).waitFor();
  assert.deepEqual(await tablet.evaluate(()=>cueAudioRequests),[true],'a denial does not retry or change settings');
  await cl(tablet,'Microphone on').click();
  await callPanel(tablet).getByText('You · Mic on',{exact:true}).waitFor();
  await cl(tablet,'Camera off').waitFor();
  assert.deepEqual(await tablet.evaluate(()=>cueAudioRequests),[true,true,{echoCancellation:false,noiseSuppression:false,autoGainControl:false}]);
  assert.deepEqual(errors,[]);
  console.log('PASS: duplicate answer tolerated, denied microphone stays off, audio-only startup retries and working video stays on.');
 }finally{await browser?.close();lab.close();}
});
test('Learning Lab records self notes, dictates text, and delivers a private audio note to the lesson partner',{timeout:85000},async()=>{
 const lab=relay(),base=await lab.listen(),errors=[];let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:captureArgs});
  const host=await device(browser,false,{width:1280,height:720},errors),guest=await device(browser,false,{width:844,height:390},errors);
  await Promise.all([captureProbe(host,{dictation:true}),captureProbe(guest)]);
  await pairedRoom(host,guest,base,'learning');
  await Promise.all([host,guest].map(p=>button(p,'Back to table').click()));
  assert.equal(await host.evaluate(()=>cueMatch.state().mode),'lesson');
  const h=await openWhisper(host);
  await h.getByRole('button',{name:'Dictate text',exact:true}).click();
  await host.waitForFunction(()=>document.querySelector('.cue-learning-notes textarea').value==='Keep the cue level.');
  await h.getByRole('button',{name:'Save to myself',exact:true}).click();
  await h.getByText('Keep the cue level.',{exact:true}).waitFor();
  await h.getByRole('textbox',{name:'Note text'}).fill('Start the drill with a soft roll.');
  await h.getByRole('button',{name:'Record audio',exact:true}).click();
  await h.getByRole('button',{name:'Stop recording',exact:true}).waitFor();
  await new Promise(resolve=>setTimeout(resolve,350));
  await h.getByRole('button',{name:'Stop recording',exact:true}).click();
  await h.getByText('Audio ready to save or share.',{exact:true}).waitFor();
  assert.deepEqual(await host.evaluate(()=>cueCapture),[['audio']]);
  await h.getByRole('button',{name:'Send privately to Second Seat',exact:true}).click();
  await h.getByText('Second Seat received the private note.',{exact:true}).waitFor();
  await guest.waitForFunction(()=>document.querySelector('#learningWhisperNotes').textContent.includes('1 new'));
  await guest.evaluate(()=>{window.noteClicks=[];for(const name of ['pointerdown','pointerup','click'])document.addEventListener(name,e=>noteClicks.push([name,e.target.id,e.target.className]),true);});
  const g=await openWhisper(guest);
  try{await g.getByText('From First Seat',{exact:true}).waitFor({timeout:5000});}
  catch(e){console.log('Saved note diagnostic',errors,await guest.evaluate(()=>({clicks:noteClicks,dialogs:[...document.querySelectorAll('dialog[open]')].map(d=>d.getAttribute('aria-label')),after:document.querySelector('#learningWhisperNotes')?.textContent,content:document.querySelector('.cue-learning-notes')?.innerText})));throw e;}
  await g.getByText('Start the drill with a soft roll.',{exact:true}).waitFor();
  assert.equal(await g.locator('.cue-learning-note audio').count(),1);
  assert.equal(await g.getByText('Keep the cue level.',{exact:true}).count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS: dictation fills editable text, an on-device note stays off the other device, and an audio/text note arrives in the private lesson.');
 }finally{await browser?.close();lab.close();}
});

test('settled APA pocket jaw positions resume and a stale object ball cannot trap the match',{timeout:65000},async()=>{
 const lab=relay(),base=await lab.listen(),errors=[];let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
  const host=await device(browser,false,{width:1260,height:740},errors),guest=await device(browser,false,{width:1060,height:632},errors);
  await pairedRoom(host,guest,base,'apa9');
  await host.getByText('Record a lag played in person',{exact:true}).click();
  await button(host,'First Seat won the lag').click();
  await Promise.all([host,guest].map(p=>p.waitForFunction(()=>cueMatch.state()?.apa?.stage==='break')));
  await Promise.all([host,guest].map(p=>button(p,'Back to table').click()));
  // Deterministic fixture for a legal, dry break. The last frame has a
  // resting ball at each side pocket. The room, signatures and turn/vote
  // logic are real and the next player shoots through the actual UI.
  await host.waitForFunction(()=>cueMatch.canShoot());
  await host.evaluate(async()=>{
   const before=cueTable.checkpoint(),after=structuredClone(before),l=after.layout;
   Object.assign(l.balls.find(b=>b.id===0),{x:l.tableL*.5+.04,y:l.ballR*.75});
   Object.assign(l.balls.find(b=>b.id===2),{x:l.tableL*.5-.04,y:l.tableW-l.ballR*.78});
   await cueMatch.shotStart(cueTable.stroke(),before);
   await cueMatch.shotEnd(after,[],{first:1,scratch:false,railAfter:true,apa:{preRail:false,pots:[],off:[],rails:[1,2,3,4].map(id=>[id,'right rail'])}});
  });
  await guest.waitForFunction(()=>cueMatch.state()?.apa?.stage==='play'&&cueMatch.state()?.turn===cueMatch.id&&!cueTable.frame().moving);
  await guest.getByText('Your shot',{exact:true}).waitFor();
  await guest.getByRole('button',{name:'Chat',exact:true}).click();
  await host.getByRole('button',{name:'Chat',exact:true}).click();
  await guest.getByRole('textbox',{name:'Group message'}).fill('Chat works between shots.');
  await guest.locator('.cue-play-chat').getByRole('button',{name:'Send',exact:true}).click();
  await host.getByRole('log',{name:'Group messages'}).getByText('Chat works between shots.').waitFor();
  const check=p=>p.evaluate(()=>{
   const s=cueMatch.state(),local=cueTable.checkpoint();
   const two=l=>l.balls.filter(b=>b.id===0||b.id===2).map(b=>[b.id,b.x,b.y]);
   return {local:two(local.layout),signed:two(s.snapshot.layout),allowed:BilliardsTogetherUI.allowHostShot(),notice:BilliardsTogetherUI.shotNotice(),seq:s.seq};
  });
  const next=await check(guest),other=await check(host);
  console.log('APA jaw position check:',JSON.stringify(next));
  assert.deepEqual(next.local,next.signed);
  assert.deepEqual(other.local,next.signed);
  assert.equal(next.notice,'');assert.equal(next.allowed,true);assert.equal(other.allowed,false);
  const token=(await current(guest)).token;
  await guest.reload({waitUntil:'domcontentloaded'});
  await guest.waitForFunction(()=>window.cueMatch?.canShoot());
  assert.equal((await current(guest)).token,token,'resume the same match, not a new rack');
  assert.deepEqual(await check(guest),next);
  const stale=await guest.evaluate(()=>{
   const local=cueTable.checkpoint();
   local.layout.balls.find(b=>b.id===2).x+=.008;
   local.state.speed=1.25;
   cueTable.restore(local,{preserveSettledBalls:true});
   return BilliardsTogetherUI.shotNotice();
  });
  const drift=await check(guest);
  assert.deepEqual(drift.local[0],drift.signed[0],'the cue ball was never moved');
  assert.equal(drift.allowed,false,'an out-of-sync object ball may not be shot');
  console.log('Stale object-ball warning:',stale);
  const saved=(await current(guest)).confirmed;
  await guest.locator('#animate').evaluate(e=>e.click());
  assert.deepEqual(await check(guest),next,'the first Shoot press should recover the local layout');
  assert.deepEqual((await current(guest)).confirmed,saved,'local recovery must not change the match');
  assert.equal(await guest.evaluate(()=>cueTable.checkpoint().state.speed),1.25,'recovery keeps the power setting');
  await guest.evaluate(()=>{
   const s=cueTable.stroke(),angle=Math.PI/2;cueTable.aim({...s,angle,speed:1.25,follow:0,spin:0});
   document.getElementById('animate').click();
  });
  await Promise.all([host,guest].map(p=>p.waitForFunction(n=>cueMatch.state()?.seq===n+1,next.seq,{timeout:27000})));
  assert.deepEqual((await current(host)).confirmed,(await current(guest)).confirmed);
  assert.deepEqual(errors,[]);
  console.log('PASS: exact resting positions survived resume, Shoot recovered a stale object ball with an untouched cue ball, and both devices confirmed the next shot.');
 }finally{await browser?.close();lab.close();}
});
