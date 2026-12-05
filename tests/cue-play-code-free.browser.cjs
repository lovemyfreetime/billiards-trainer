'use strict';
const {test}=require('node:test'),{chromium}=require('playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const mimes={'.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.wasm':'application/wasm'};
const sessionKey='billiardsTogetherState-v2';
const button=(p,name)=>p.getByRole('button',{name,exact:true}).filter({visible:true}).first();
const current=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),sessionKey);
const phase=(p,expected)=>p.waitForFunction(([key,value])=>JSON.parse(localStorage.getItem(key)||'null')?.confirmed?.phase===value,[sessionKey,expected]);

function relay(){
 const subscribers=new Map(),traffic={primary:0,backup:0};
 const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost'),route=/^\/test\/(primary|backup)\/([\w-]{43})$/.exec(url.pathname);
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
  window.BILLIARDS_TOGETHER_CONFIG={iceServers:[]};
  window.BILLIARDS_TOGETHER_LOCAL_PROVIDER=(name,params)=>{
   const path='/test/'+name+'/'+params.room;let source,ready=false;
   const start=()=>{
    source?.close();source=new EventSource(path);
    source.addEventListener('ready',()=>{ready=true;params.status(true);});
    source.onmessage=e=>params.receive(e.data);
    source.onerror=()=>{ready=false;params.status(false);};
   };
   return {start,restart:start,ready:()=>ready,
    async send(value){if(!ready||!(await fetch(path,{method:'POST',body:value})).ok)throw Error('Test path unavailable');},
    close(){source?.close();ready=false;}};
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
      send:wire=>void window.cueCarry(this.id,this.side,'data',wire).catch(()=>{}),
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
  return outer.width>0&&outer.bottom+3<=table.top&&brand.right<=turn.left&&turn.right<=toggle.left&&turn.bottom<=header.bottom+1&&
   (open?chat.height>0&&form.top>=header.bottom&&form.left>=outer.left&&form.right<=outer.right&&chat.bottom<=outer.bottom:chat.height===0);
 },open,{timeout:7000});
}
function clothText(page){
 return page.evaluate(()=>{
  const labels=[],ctx=document.createElement('canvas').getContext('2d');
  ctx.fillText=text=>labels.push(text);
  BilliardsLeagueCloth.paint(ctx,({x,y})=>({x:x*100,y:y*100}),2.54,1.27);
  return labels;
 });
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
    assert.deepEqual(await Promise.all([host,guest].map(clothText)),[['9-BALL','MATCH RULES'],['9-BALL','MATCH RULES']]);
    await Promise.all([host,guest].map(p=>button(p,'Back to table').click()));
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
    assert.deepEqual(await clothText(host),['9-BALL','MATCH RULES']);
    await host.locator(hud).getByRole('button',{name:'Chat',exact:true}).click();
    await inlineHeader(host,true);
    await host.locator(hud).getByRole('log',{name:'Group messages'}).getByText('Nice shot',{exact:true}).waitFor();
    await host.keyboard.press('Escape');
    console.log('PASS: docked chat and previews in 2D/3D and narrow landscape, with 9-ball rules on both players’ cloth.');
   }
   else{
    assert.deepEqual(await clothText(host),[],'no rules decal on Open Table');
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
   assert.deepEqual(await Promise.all([host,guest].map(clothText)),[[],[]]);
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
