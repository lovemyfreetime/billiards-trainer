'use strict';
const {chromium}=require('playwright'),{wsServer}=require('playwright-core/lib/utilsBundle');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),E=require('../play-engine');
const root=path.resolve(__dirname,'..');
const mimes={'.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp'};
function transport(){
 const comparison=process.env.CUE_PLAY_COMPARE_VERSION,overrides=new Map(comparison?['app-display.js','live-session-ui.js','live-session.css','live-together-ui.js','live-together-providers.js','play-mode.js'].map(f=>[f,execFileSync('git',['show',comparison+':'+f],{cwd:root})]):[]);
 const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost'),file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
  res.setHeader('Content-Type',mimes[path.extname(file)]||'application/octet-stream');const old=overrides.get(path.relative(root,file));if(old)res.end(old);else fs.createReadStream(file).pipe(res);
 });
 const relays={};
 for(const name of ['primary','backup'])relays[name]={s:new wsServer({noServer:true}),up:true,c:0};
 server.on('upgrade',(req,sock,head)=>{
  const route=/^\/test\/(primary|backup)\/([\w-]{43})$/.exec(req.url), r=route&&relays[route[1]];
  if(!r?.up){sock.destroy();return;}
  r.s.handleUpgrade(req,sock,head,ws=>{
   ws.room=route[2];ws.on('message',bytes=>{
    assert(/^[pz][\w-]{16}\./.test(bytes.toString()),'no plaintext through the services');
    r.c++;for(const client of r.s.clients)if(client!==ws&&client.room===ws.room&&client.readyState===1)client.send(bytes.toString());
   });
  });
 });
 return {listen:()=>new Promise(ok=>server.listen(0,'127.0.0.1',()=>ok('http://127.0.0.1:'+server.address().port))),
  count:name=>relays[name].c,stop(name){const r=relays[name];r.up=false;for(const c of r.s.clients)c.terminate();},
  close(){for(const name of Object.keys(relays))this.stop(name);server.close();}};
}
async function session(p){return p.evaluate(()=>JSON.parse(localStorage.getItem('billiardsTogetherState-v2')));}
async function phase(p,expected){
 await p.waitForFunction(phase=>JSON.parse(localStorage.getItem('billiardsTogetherState-v2')||'null')?.confirmed?.phase===phase,expected);
}
async function seq(p,op){
 await p.waitForFunction(op=>JSON.parse(localStorage.getItem('billiardsTogetherState-v2')||'null')?.list?.some(x=>JSON.parse(x.proposal.m).op.type===op),op,{timeout:45000});
}
const btn=(p,name)=>p.getByRole('button',{name,exact:true}).filter({visible:true}).first();
async function main(){
 const f=transport(),base=await f.listen();
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--disable-features=WebRtcHideLocalIpsWithMdns']});
  const errors=[],virtual=new Map();
  async function device(i,saved,direct=false,mobile=true){
   const ctx=await browser.newContext({viewport:i===0?{width:844,height:390}:i%2?{width:920,height:550}:{width:780,height:460},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
   await ctx.addInitScript(({saved,direct,nearby})=>{
    window.cueFullscreenRequests=0;
    const enter=Element.prototype.requestFullscreen;
    if(enter)Element.prototype.requestFullscreen=function(...args){window.cueFullscreenRequests++;return enter.apply(this,args);};
    if(!direct)window.RTCPeerConnection=undefined;
    else window.BILLIARDS_TOGETHER_CONFIG={iceServers:[]};
    if(nearby){
     let ws;window.nearbyPackets=0;
     window.BilliardsAndroid={
      cuePlayNearbyAvailable:()=>true,
      startCuePlayNearby(room){
       if(ws?.readyState===1)return true;
       const dispatch=(type,value='')=>window.dispatchEvent(new CustomEvent('billiards:nearby-frame',{detail:{room,type,value}}));
       ws=new WebSocket('ws://'+location.host+'/test/primary/'+room);
       ws.onopen=()=>dispatch('ready');ws.onmessage=e=>dispatch('frame',e.data);ws.onclose=()=>dispatch('down');return true;
      },
      sendCuePlayNearby(room,wire){window.nearbyPackets++;ws.send(wire);},
      releaseCuePlayNearby(){ws?.close();}
     };
    }
    window.BILLIARDS_TOGETHER_LOCAL_PROVIDER=(name,params)=>{
     if(nearby)throw Error('Nearby mode must not open a cloud relay');
     let ws,up=false;
     return {start(){ws=new WebSocket('ws://'+location.host+'/test/'+name+'/'+params.room);
      ws.onopen=()=>{up=true;params.status(true);};
      ws.onclose=()=>{up=false;params.status(false);};
      ws.onmessage=e=>params.receive(e.data);
     },ready:()=>up,async send(wire){if(name==='backup')await new Promise(ok=>setTimeout(ok,175));if(!up)throw Error('disabled');ws.send(wire);},close(){ws?.close();}};
    };
    if(saved&&!localStorage.getItem('billiardsPlaySession-v1'))localStorage.setItem('billiardsPlaySession-v1',JSON.stringify(saved));
   },{saved,direct,nearby:process.env.CUE_PLAY_NEARBY_ONLY==='1'});
   const p=await ctx.newPage();p.setDefaultTimeout(process.env.CUE_PLAY_GROUP_ONLY==='1'||process.env.CUE_PLAY_NEARBY_ONLY==='1'?45000:20000);p.on('pageerror',e=>errors.push(e.message));
   if(direct==='virtual'){
    await p.exposeBinding('__carry',async ({page},key,side,event,payload)=>{
     const ends=virtual.get(key)||{};virtual.set(key,ends);ends[side]=page;
     if(event==='ready'&&ends.offer&&ends.answer){
      await Promise.all(Object.values(ends).map(endpoint=>endpoint.evaluate(k=>window.__channel(k,'open'),key)));
     }
     if(event==='data'){const target=ends[side==='offer'?'answer':'offer'];if(target&&!target.isClosed())await target.evaluate(([k,v])=>window.__channel(k,'data',v),[key,payload]);}
    });
    await p.addInitScript(()=>{
     const bus=new Map();
     window.__channel=(key,event,payload)=>{const c=bus.get(key);if(!c)return;
      if(event==='open'){c.readyState='open';c.onopen?.();}
      if(event==='data')c.onmessage?.({data:payload});
     };
     window.RTCPeerConnection=class{
      make(label){const c={label,bufferedAmount:0,readyState:'connecting',
       send:data=>void window.__carry(this.key,this.side,'data',data),close:()=>{c.readyState='closed';bus.delete(this.key);}};
       bus.set(this.key,c);void window.__carry(this.key,this.side,'ready');
       return this.dc=c;
      }
      createDataChannel(label){this.side='offer';this.key=crypto.randomUUID();return this.make(label);}
      async createOffer(){return {type:'offer',sdp:this.key};}
      async createAnswer(){return {type:'answer',sdp:this.key};}
      async setLocalDescription(d){this.localDescription={...d,toJSON:()=>d};}
      async setRemoteDescription(d){if(d.type==='offer'){this.side='answer';this.key=d.sdp;this.ondatachannel?.({channel:this.make('btg-data')});}}
      close(){this.dc?.close();}
     };
    });
   }else if(direct){
    await p.addInitScript(()=>{
     const PC=window.RTCPeerConnection,trace=window.rtcTrace=[];
     window.RTCPeerConnection=class extends PC{
      constructor(...a){super(...a);for(const type of ['signalingstatechange','connectionstatechange','iceconnectionstatechange','icegatheringstatechange'])this.addEventListener(type,()=>trace.push([type,this.signalingState,this.connectionState,this.iceConnectionState,this.iceGatheringState]));this.addEventListener('icecandidate',e=>trace.push(['ice',e.candidate?.type||null]));}
     };
    });
   }
   return p;
  }
  async function start(p,mode,count=2){
   await p.goto(base+'/?train=1',{waitUntil:'domcontentloaded'});
   await p.locator('#startFullRack').evaluate(e=>e.click());
   assert.equal(await p.locator('.cue-play-session').isVisible(),false,'solo has no reserved status banner');
   const before=await p.locator('#stageWrap').boundingBox();
   const fullscreen=await p.evaluate(()=>window.cueFullscreenRequests);
   await btn(p,'Open Cue Play').click();
   await btn(p,mode==='match'?'Play with Friends':'Start a Lesson').click();
   if(!process.env.CUE_PLAY_COMPARE_VERSION){
    assert.equal(await p.evaluate(()=>window.cueFullscreenRequests),fullscreen,'Cue Play taps do not request fullscreen');
    await p.waitForFunction(()=>{
     const panel=document.querySelector('#panel'),table=document.getElementById('stageWrap');
     return document.querySelector('#savedSection.open #menuCuePlay[open]')&&table.getBoundingClientRect().right<=panel.getBoundingClientRect().left+1;
    });
    const after=await p.locator('#stageWrap').boundingBox();
    assert.equal(after.x,before.x,'Cue Play never shifts the table sideways');
    assert.equal(await p.locator('.cue-play-panel').count(),0,'Trainer Cue Play adds no floating or modal panel');
    assert.equal(await p.locator('#appViewHint').isVisible(),false,'the unrelated fullscreen hint stays out of Cue Play');
   }
   if(mode==='match'){
    await p.getByRole('heading',{name:'Share an Invite',exact:true}).waitFor();
    if(count!==2){
     await btn(p,'Invite Settings').click();
     await p.getByLabel('Players').selectOption(String(count));
     await btn(p,'Update Invite').click();
    }
   }else await btn(p,'Create Invite').click();
   if(!process.env.CUE_PLAY_COMPARE_VERSION)assert.equal(await p.evaluate(()=>window.cueFullscreenRequests),fullscreen,'creating an invite does not request fullscreen');
   return invite(p);
  }
  async function invite(p,withGrant=false){
   const url=await p.getByLabel('Private invite link').inputValue();
   assert.match(url,withGrant?/\/(?:j\/|index\.html\?train=1)#invite=[-_\w]{22}\.[-_\w]{22}$/:/\/(?:j\/|index\.html\?train=1)#invite=[-_\w]{22}(?:\.public-v1)?$/);
   await btn(p,'Show QR').click();
   const canvas=p.getByRole('img',{name:'Scan this QR code to join the private session'});
   assert(await canvas.isVisible());
   const close=p.locator('.cue-play-dock[open] .cue-play-dock-heading button,#phoneControls').filter({visible:true}).first();
   assert(await close.isVisible());
   const bounds=await close.boundingBox(),height=await p.evaluate(()=>visualViewport.height);
   assert(bounds.y>=0&&bounds.y+bounds.height<=height+2,'close control stays inside the viewport while QR is shown');
   const footer=p.locator('.cue-play-dock[open] .live-session-footer').filter({visible:true});
   if(await footer.count()){const r=await footer.boundingBox();assert(r.y+r.height<=height+2,'visible game actions stay in reach');}
   const code=process.env.BILLIARDS_QR_TEST_DECODER;
   if(code){await p.addScriptTag({path:code});const decoded=await canvas.evaluate(c=>window.jsQR(c.getContext('2d').getImageData(0,0,c.width,c.height).data,c.width,c.height)?.data);assert.equal(decoded,url);}
   return url;
  }
  async function join(p,url,what){
   await p.goto(url,{waitUntil:'domcontentloaded'});
   if(process.env.CUE_PLAY_COMPARE_VERSION)await btn(p,what).click();
   else await p.getByText('Your seat ·',{exact:false}).waitFor();
  }
  async function back(p){await btn(p,'Back to table').click();}
  if(process.env.CUE_PLAY_RULING_ONLY==='1'){
   const [host,guest]=await Promise.all([device(0),device(1)]);
   await host.goto(base+'/?train=1',{waitUntil:'domcontentloaded'});
   await host.evaluate(()=>{
    const engine=BilliardsTogetherMatch,open=engine.open;
    engine.open=async args=>window.rulingTestRoom=await open(args);
   });
   await btn(host,'Open Cue Play').click();
   await btn(host,'Private APA match').click();
   await btn(host,'Create APA invite').click();
   await host.getByLabel('Private invite link').waitFor();
   await join(guest,await host.getByLabel('Private invite link').inputValue(),'Join Game');
   await Promise.all([phase(host,'playing'),phase(guest,'playing')]);
   await host.getByText('Record a lag played in person',{exact:true}).click();
   await btn(host,'Player 1 won the lag').click();
   await Promise.all([seq(host,'apa-lag'),seq(guest,'apa-lag')]);
   await Promise.all([back(host),back(guest)]);
   async function score(pots,pocket){
    await host.waitForFunction(()=>window.rulingTestRoom?.canShoot());
    await host.evaluate(async ({pots,pocket})=>{
     const m=rulingTestRoom,s=m.state(),before=s.snapshot;
     const first=pots.includes(8)?8:before.layout.balls.filter(b=>b.id>0).sort((a,b)=>a.x-b.x)[0].id;
     const after={...before,layout:{...before.layout,balls:before.layout.balls.filter(b=>!pots.includes(b.id))}};
     await m.shotStart({x:.9,y:.51,speed:.7,follow:0,spin:0},before);
     await m.shotEnd(after,pots,{first,scratch:false,railAfter:false,apa:{pots:pots.map(id=>[id,pocket]),off:[],rails:[],preRail:false}});
    },{pots,pocket});
   }
   await score([1,2,3,4,5,6,7],0);
   const shots=(p,n)=>p.waitForFunction(n=>JSON.parse(localStorage.getItem('billiardsTogetherState-v2')||'null')?.list?.filter(x=>JSON.parse(x.proposal.m).op.type==='trainer-shot').length===n,n,{timeout:40000});
   await Promise.all([shots(host,1),shots(guest,1)]);
   await guest.waitForFunction(()=>!window.billiardsPlayback.state().running);
   await guest.evaluate(()=>window.addEventListener('billiards:shot-start',()=>{
    queueMicrotask(()=>{if(billiardsPlayback.state().running)billiardsPlayback.pause();});
   },{once:true}));
   await score([8],2);
   await Promise.all([shots(host,2),shots(guest,2)]);
   await host.getByText('Waiting for Player 2 to rule on the 8-ball',{exact:true}).waitFor();
   await guest.getByText('Your call on the 8-ball',{exact:true}).waitFor();
   assert.equal(await guest.locator('.cue-apa-tv-player[data-active]').count(),0);
   await btn(host,'View ruling').click();
   await host.getByRole('heading',{name:'8-ball pocket not marked'}).waitFor();
   assert.equal(await btn(host,'Claim the rack').count(),0);
   assert.equal(await btn(host,'Let their win stand').count(),0);
   await btn(guest,'Make ruling').click();
   const claim=btn(guest,'Claim the rack');
   await claim.waitFor();
   assert.equal(await guest.evaluate(()=>billiardsPlayback.state().paused),true);
   assert.equal(await claim.isDisabled(),true,'ruling cannot be made during the remote replay');
   await guest.evaluate(()=>billiardsPlayback.pause());
   await guest.waitForFunction(()=>document.querySelector('.cue-apa-ruling button')?.disabled===false);
   await btn(host,'Chat').click();
   await host.getByLabel('Group message',{exact:true}).fill('Which pocket was that?');
   await host.locator('.cue-play-chat').getByRole('button',{name:'Send'}).click();
   const preview=guest.getByRole('button',{name:'Open chat. Latest message from Player 1: Which pocket was that?'});
   await preview.waitFor();
   await guest.waitForFunction(()=>{
    const box=document.querySelector('.cue-play-session').getBoundingClientRect(),peek=document.querySelector('.cue-play-chat-preview').getBoundingClientRect(),panel=document.getElementById('panel').getBoundingClientRect();
    return peek.top>=box.top&&peek.bottom<=box.bottom&&peek.right<=panel.left-3;
   });
   await preview.click();
   await guest.getByRole('log',{name:'Group messages'}).getByText('Which pocket was that?').waitFor();
   assert.equal(await preview.isVisible(),false);
   await guest.keyboard.press('Escape');
   await preview.waitFor();
   assert.equal(await guest.locator('body').evaluate(el=>el.classList.contains('phone-controls-open')),true,'closing chat keeps the ruling sidebar open');
   await claim.click();
   await Promise.all([seq(host,'apa-unmarked'),seq(guest,'apa-unmarked')]);
   for(const p of [host,guest]){
    assert.deepEqual((await session(p)).confirmed.score,[0,1]);
    assert.equal((await session(p)).confirmed.snapshot.layout.balls.length,16);
    assert.equal(await p.locator('body').getAttribute('data-cue-apa-ruling'),null);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS: opponent-only unmarked 8-ball ruling, two-device resume, and latest-message chat preview.');
   return;
  }
  if(process.env.CUE_PLAY_START_ONLY==='1'){
   const [teacher,student]=await Promise.all([device(0),device(1)]);
   async function ready(p,name,role,drop){
    await p.goto(base+'/?train=1',{waitUntil:'domcontentloaded'});
    await btn(p,'Open Cue Play').click();
    await btn(p,'Learning Lobby').click();
    if(drop)await p.evaluate(drop=>{
     const N=window.BilliardsTogetherNetwork,open=N.open;
     window.lobbyTestDrops={};
     N.open=async (...args)=>{
      const net=await open(...args);
      if(!args[2]?.lobby)return net;
      const send=net.send;net.send=(type,...rest)=>{
       if((window.lobbyTestDrops[type]||0)<(drop[type]||0)){window.lobbyTestDrops[type]=(window.lobbyTestDrops[type]||0)+1;return Promise.resolve();}
       return send(type,...rest);
      };
      return net;
     };
    },drop);
    await p.getByLabel('Display name').fill(name);
    await p.getByLabel('Join as').selectOption(role);
    await btn(p,'Join waiting list').click();
   }
   await Promise.all([ready(teacher,'Mentor','instructor',{'lobby-accept':1}),ready(student,'Learner','student',{'lobby-presence':4,'lobby-request':1})]);
   await teacher.getByRole('button',{name:'Open Cue Play waiting list',exact:true}).waitFor();
   await back(teacher);
   await teacher.getByRole('button',{name:'Open Cue Play waiting list',exact:true}).waitFor();
   assert.equal(await teacher.getByRole('heading',{name:'Learning Lobby',exact:true}).isVisible(),false);
   await btn(student,'Request lesson with Mentor').click();
   await btn(teacher,'Accept incoming lesson').click();
   await Promise.all([phase(teacher,'playing'),phase(student,'playing')]);
   assert.equal(JSON.parse((await session(teacher)).manifest.m).mode,'lesson');
   assert.equal((await session(student)).confirmed.seats[0].name,'Mentor');
   assert.equal((await session(teacher)).token,(await session(student)).token);
   assert.equal(await teacher.evaluate(()=>lobbyTestDrops['lobby-accept']),1);
   assert.equal(await student.evaluate(()=>lobbyTestDrops['lobby-request']),1);
   await btn(teacher,'Pass Control').waitFor();
   assert.deepEqual(errors,[]);
   console.log('PASS: below-sidebar lobby remains active; teacher accepts at the table; lost request and acceptance retry; lesson starts automatically.');
   return;
  }
  if(process.env.CUE_PLAY_APA_LOBBY_ONLY==='1'){
   const [a,b]=await Promise.all([device(0),device(1)]);
   await Promise.all([[a,'Alba',5],[b,'Bree',7]].map(async ([p,name,level])=>{
    await p.goto(base+'/?train=1',{waitUntil:'domcontentloaded'});
    await btn(p,'Open Cue Play').click();await btn(p,'Find a match').click();
    await p.getByLabel('Display name').fill(name);
    await p.getByLabel('Choose a table').selectOption('apa8');
    await p.getByLabel('Your APA skill level').selectOption(String(level));
    await btn(p,'Join waiting list').click();
   }));
   await btn(b,'Request match with Alba').click();
   await btn(a,'Accept & start match').click();
   await Promise.all([phase(a,'playing'),phase(b,'playing')]);
   await a.getByText('Bree · SL 7 · 0 / 5',{exact:true}).waitFor();
   await b.getByText('Alba · SL 5 · 0 / 3',{exact:true}).waitFor();
   const board=p=>p.getByRole('region',{name:'APA match scoreboard'});
   for(const p of [a,b]){
    await board(p).getByText('Race to 5',{exact:true}).waitFor();
    assert.equal(await board(p).getByText('Race to 3',{exact:true}).count(),1);
    assert.equal(await board(p).getByText('SL 7',{exact:true}).count(),1);
    assert.equal(await board(p).getByText('8-ball · games',{exact:false}).count(),1);
   }
   async function below(p){
    await p.waitForFunction(()=>{
     const hud=document.querySelector('.cue-apa-tv-board[data-dock=below-table]'),table=document.querySelector('#stageWrap'),actions=document.querySelector('#phoneActions');
     if(!hud||!table||!actions)return false;
     const b=hud.getBoundingClientRect(),t=table.getBoundingClientRect(),a=actions.getBoundingClientRect();
     return b.height>20&&t.height>75&&b.top>=t.bottom+1&&b.bottom<=a.top+1&&b.left>=0&&b.right<=innerWidth;
    });
   }
   await below(a);await below(b);
   const [as,bs]=await Promise.all([session(a),session(b)]);
   assert.equal(as.token,bs.token);assert.deepEqual(JSON.parse(as.manifest.m).league.levels,[7,5]);
   assert.equal(await a.getByLabel('Private invite link').count(),0);
   await b.getByText('Record a lag played in person',{exact:true}).click();
   await btn(b,'Bree won the lag').click();
   await Promise.all([seq(a,'apa-lag'),seq(b,'apa-lag')]);
   await b.locator('.cue-apa-tv-player[data-active]').getByText('Bree',{exact:true}).waitFor();
   await b.setViewportSize({width:2048,height:1280});
   await below(b);
   await b.locator('#table3DToggle').evaluate(el=>el.click());
   await b.waitForFunction(()=>document.body.classList.contains('table-3d'));
   await below(b);
   await btn(b,'Open active Cue Play room').click();
   await btn(b,'Call 1-minute time-out').click();
   await Promise.all([seq(a,'apa-timeout'),seq(b,'apa-timeout')]);
   await a.getByLabel('Coaching time-out remaining').waitFor();
   await btn(b,'End time-out').click();
   await Promise.all([seq(a,'apa-end-timeout'),seq(b,'apa-end-timeout')]);
   assert.deepEqual(errors,[]);
   console.log('PASS: APA 8-ball lobby keeps the verified skill levels in seat order, private table, and shared coaching time-out.');
   return;
  }
  if(process.env.CUE_PLAY_APA_ONLY==='1'){
   const narrow=process.env.CUE_PLAY_NARROW_ONLY==='1';
   const [h,g]=await Promise.all([device(0),device(1,undefined,false,!narrow)]);
   await h.goto(base+'/?train=1',{waitUntil:'domcontentloaded'});
   await btn(h,'Open Cue Play').click();
   await btn(h,'Private APA match').click();
   await h.getByLabel('Format',{exact:true}).selectOption('nine');
   await h.getByLabel('Your skill level',{exact:true}).selectOption('4');
   await h.getByLabel('Guest skill level',{exact:true}).selectOption('2');
   await btn(h,'Create APA invite').click();
   await h.getByLabel('Private invite link').waitFor();
   await join(g,await h.getByLabel('Private invite link').inputValue(),'Join Game');
   await Promise.all([phase(h,'playing'),phase(g,'playing')]);
   await h.getByText('Player 1 · SL 4 · 0 / 31',{exact:true}).waitFor();
   await g.getByText('Player 2 · SL 2 · 0 / 19',{exact:true}).waitFor();
   assert.equal(await h.locator('.live-roster-status').textContent(),'Lag for the first break');
   assert.equal(await g.locator('.live-roster-status').textContent(),'Lag for the first break');
   await g.getByRole('heading',{name:'Waiting for Player 1 to lag'}).waitFor();
   assert.equal((await session(h)).confirmed.snapshot.layout.balls.length,2);
   assert.equal(await btn(g,'Choose first breaker').count(),0);
   async function faces(p,numbers){
    await p.waitForFunction(expected=>JSON.stringify(window.BilliardsTogetherUI.lagFaces())===JSON.stringify(expected),numbers);
    return p.evaluate(()=>{
     const ctx=document.getElementById('canvas').getContext('2d'),paint=ctx.drawImage,found=[];
     const set=billiardsTourBridge.capture().state.ballSet,art=[0,1,2].map(n=>BilliardsBallArt.image(n,set));
     ctx.drawImage=function(image,...args){const id=art.indexOf(image);if(id>=0)found.push(id);return paint.call(this,image,...args);};
     try{billiardsTourBridge.redrawLessonAids();}finally{ctx.drawImage=paint;}
     return found;
    });
   }
   await h.getByText(/Lag the 1-ball/).waitFor();
   for(const p of [h,g])assert.deepEqual(await faces(p,[1,2]),[1,2],'2D lag shows both assigned numbers, with no white cue ball');
   if(process.env.CUE_LEAGUE_CLOTH_ONLY==='1'){
    const controls=g.locator('.cue-league-cloth-controls'),storage='billiards-league-cloth-v1';
    const rulesPaint=()=>g.evaluate(()=>{
     const c=document.createElement('canvas');c.width=500;c.height=250;
     const ctx=c.getContext('2d');BilliardsLeagueCloth.paint(ctx,p=>({x:p.x*200,y:p.y*200}),2.5,1.25);
     const data=ctx.getImageData(0,0,c.width,c.height).data;
     let peak=0,red=0;for(let i=0;i<data.length;i+=4)if(data[i+3]){peak=Math.max(peak,data[i+3]);if(data[i]>170&&data[i+1]<70)red++;}
     return {peak,red};
    });
    assert((await rulesPaint()).peak>20,'active APA automatically paints the neutral rules label');
    assert.equal(await controls.locator('[data-league-cloth=size]').isDisabled(),true);
    const art=await g.evaluate(()=>{const c=document.createElement('canvas');c.width=90;c.height=50;const ctx=c.getContext('2d');ctx.fillStyle='red';ctx.fillRect(0,0,90,50);return c.toDataURL('image/png').split(',')[1];});
    await controls.locator('input[type=file]').setInputFiles({name:'test-logo.png',mimeType:'image/png',buffer:Buffer.from(art,'base64')});
    await controls.getByText('Logo saved for APA on this device.').evaluate(el=>el.textContent);
    await g.waitForFunction(()=>{
     const c=document.createElement('canvas');c.width=500;c.height=250;
     const ctx=c.getContext('2d');BilliardsLeagueCloth.paint(ctx,p=>({x:p.x*200,y:p.y*200}),2.5,1.25);
     const [r,green,,a]=ctx.getImageData(250,147,1,1).data;return r>170&&green<70&&a>=40&&a<=48;
    });
    await controls.locator('input[type=checkbox]').nth(1).evaluate(el=>el.click());
    assert.equal(await controls.locator('[data-league-cloth=size]').isDisabled(),false);
    await controls.locator('[data-league-cloth=size]').evaluate(el=>{el.value='54';el.dispatchEvent(new Event('input',{bubbles:true}));});
    assert.equal(await g.evaluate(key=>JSON.parse(localStorage.getItem(key)).apa.size,storage),54);
    await controls.locator('input[type=checkbox]').first().evaluate(el=>el.click());
    assert.equal((await rulesPaint()).peak,0,'hiding the personal overlay removes the paint');
    assert.equal(await h.evaluate(key=>localStorage.getItem(key),storage),null,'artwork is neither sent nor added to the group snapshot');
    assert.deepEqual(errors,[]);
    console.log('PASS: automatic cloth label, locally imported logo, size lock, and visibility.');
    return;
   }
   if(narrow){
    await g.setViewportSize({width:500,height:800});
    await g.locator('.cue-play-session').waitFor({state:'hidden'});
    await g.locator('.cue-apa-tv-board').waitFor({state:'hidden'});
    await g.getByRole('heading',{name:'Waiting for Player 1 to lag'}).waitFor();
    await back(g);
    await btn(g,'Chat').waitFor();
    await g.locator('.cue-apa-tv-board').waitFor();
    assert.deepEqual(errors,[]);
    console.log('PASS: narrow unscaled Tools overlay keeps start instructions and restores Cue Play and scoreboard on close.');
    return;
   }
   const sizes=[{width:920,height:550},{width:1366,height:854},{width:2048,height:1280}];
   for(const size of sizes){
    await g.setViewportSize(size);
    await g.waitForFunction(()=>{
     const rect=e=>e.getBoundingClientRect();
     const hud=document.querySelector('.cue-play-session'),panel=rect(document.querySelector('#panel')),table=rect(document.querySelector('#stageWrap'));
     const board=rect(document.querySelector('.cue-apa-tv-board')),s=rect(hud);
     const top=rect(hud.querySelector('.cue-play-session-header')),context=rect(hud.querySelector('.cue-play-session-context')),next=rect(hud.querySelector('.cue-play-session-next')), chat=rect(hud.querySelector('.cue-play-chat-toggle'));
     return s.width<=287&&s.right<=panel.left-3&&s.bottom>=next.bottom&&
      next.top>=top.bottom&&context.top>=next.top&&context.bottom<=next.bottom&&chat.left>=s.left&&chat.right<=s.right&&
      board.height>=24&&board.height<=64&&board.top>=table.bottom+1&&board.width<=741&&
      board.left>=table.left-1&&board.right<=table.right+1&&Math.abs((board.left+board.right)-(table.left+table.right))<3;
    },null,{timeout:8000});
   }
   await btn(g,'Chat').click();
   await g.waitForFunction(()=>{
    const r=document.querySelector('.cue-play-chat').getBoundingClientRect(),panel=document.querySelector('#panel').getBoundingClientRect();
    return r.width>0&&r.right<=panel.left-3;
   });
   await btn(g,'Chat').click();
   await back(h);
   await back(g);
   await h.setViewportSize({width:2048,height:1280});
   await h.locator('#table3DShotOrder').click();
   await h.waitForFunction(()=>{
    const menu=document.getElementById('table3DOrderMenu'),r=menu.getBoundingClientRect(),b=document.querySelector('.cue-apa-tv-board').getBoundingClientRect();
    return r.height>80&&(r.bottom<=b.top-3||r.right<=b.left||r.left>=b.right)&&
      menu.contains(document.elementFromPoint(r.left+r.width/2,r.bottom-9));
   });
   await h.keyboard.press('Escape');
   const shootCount=(p,n)=>p.waitForFunction(count=>JSON.parse(localStorage.getItem('billiardsTogetherState-v2')||'null')?.list?.filter(x=>JSON.parse(x.proposal.m).op.type==='trainer-shot').length===count,n,{timeout:55000});
   async function prepareLag(p,near){
    return p.evaluate(near=>{
     const speed=document.getElementById('tableSpeed1'),candidates=[];
     const set=v=>{speed.value=v;speed.dispatchEvent(new Event('input',{bubbles:true}));};
     for(let n=130;n<=330;n+=15){
      set(n/100);
      const result=billiardsTourBridge.predict(),cue=result.finalBalls.find(b=>b.id===0);
      if(cue?.active&&!result.firstBallContact&&result.railEvents.some(x=>x.id===0&&x.rail==='right rail')&&
       !result.railEvents.some(x=>x.id===0&&['top rail','bottom rail'].includes(x.rail)))candidates.push([n/100,cue.x]);
     }
     candidates.sort((a,b)=>a[1]-b[1]);const pick=near?candidates[0]:candidates.at(-1);
     if(!pick)throw Error('No legal test lag found');
     set(pick[0]);return pick[1];
    },near);
   }
   await h.getByText('Your lag for the break',{exact:true}).waitFor();
   const farther=await prepareLag(h,false);
   await h.locator('#animate').evaluate(el=>el.click());
   await Promise.all([shootCount(h,1),shootCount(g,1)]);
   await g.getByText('Your lag for the break',{exact:true}).waitFor();
   for(const p of [h,g])assert.deepEqual(await faces(p,[2,1]),[2,1],'the second shooter uses the 2, and the first player’s 1 remains at rest');
   await g.locator('#table3DToggle').evaluate(el=>el.click());
   await g.waitForFunction(()=>Billiards3D.active&&JSON.stringify(Billiards3D.renderedBalls().map(b=>b.face).sort())==='[1,2]',null,{timeout:16000});
   await g.locator('#table3DToggle').evaluate(el=>el.click());
   await g.waitForFunction(()=>!Billiards3D.active);
   const closer=await prepareLag(g,true);
   assert(closer+.001<farther,'the guest rolls closer in the physical simulation');
   await g.locator('#animate').evaluate(el=>el.click());
   await Promise.all([shootCount(g,2),shootCount(h,2)]);
   assert.equal((await session(g)).confirmed.snapshot.layout.balls.length,10,'automatic opening rack');
   for(const p of [h,g])assert((await faces(p,null)).includes(0),'white cue ball returns for the break');
   await g.getByText('Your shot',{exact:true}).waitFor();
   await g.locator('#tableSpeed1').evaluate(el=>{el.value='5.5';el.dispatchEvent(new Event('input',{bubbles:true}));});
   await g.locator('#animate').evaluate(el=>el.click());
   await Promise.all([shootCount(h,3),shootCount(g,3)]);
   const confirmed=(await session(h)).confirmed;
   assert.deepEqual(confirmed,(await session(g)).confirmed);
   for(const p of [h,g]){
    const board=p.getByRole('region',{name:'APA match scoreboard'});
    await board.getByText('9-ball · points',{exact:false}).waitFor();
    assert.deepEqual(await board.locator('.cue-apa-tv-score').allTextContents(),confirmed.score.map(String));
    assert.deepEqual(await board.locator('.cue-apa-tv-target').allTextContents(),['Race to 31','Race to 19']);
   }
   const op=(await session(h)).list.map(b=>JSON.parse(b.proposal.m).op).filter(x=>x.type==='trainer-shot').at(-1);
   assert(op.report.apa&&op.report.apa.rails.length>0&&op.report.first===1,'actual virtual break is scored with rail and first-contact evidence');
   await btn(h,'Chat').click();
   await btn(g,'Chat').click();
   await h.getByLabel('Group message',{exact:true}).fill('APA table test');
   await h.locator('.cue-play-chat').getByRole('button',{name:'Send'}).click();
   await g.getByRole('log',{name:'Group messages'}).getByText('APA table test',{exact:true}).waitFor();
   assert.deepEqual(errors,[]);
   console.log('PASS: private APA invitation, unequal handicap race, lag, real break with signed scoring, and chat.');
   return;
  }
  if(process.env.CUE_PLAY_LOBBY_ONLY==='1'){
   const [a,b,c]=await Promise.all([device(0),device(1),device(2)]);
   const ready=async(p,name,queue,role)=>{
    await p.goto(base+'/?train=1',{waitUntil:'domcontentloaded'});
    await btn(p,'Open Cue Play').click();
    await btn(p,role?'Learning Lobby':'Find a match').click();
    await p.getByLabel('Display name').fill(name);
    await p.getByLabel(role?'Join as':'Choose a table').selectOption(role||queue);
    await btn(p,'Join waiting list').click();
   };
   await Promise.all([ready(a,'Alba','nine'),ready(b,'Bree','nine'),ready(c,'Cam','eight')]);
   await btn(a,'Request match with Bree').waitFor();
   await btn(b,'Request match with Alba').waitFor();
   await c.locator('.cue-lobby-next').getByText('8-ball practice · 0 waiting',{exact:true}).waitFor();
   assert.equal(await btn(a,'Request match with Cam').count(),0);
   await btn(a,'Request match with Bree').click();
   await btn(b,'Decline').click();
   await a.getByText('That match request closed. You’re still in the lobby.',{exact:true}).waitFor();
   await btn(b,'Request match with Alba').click();
   await btn(a,'Accept & start match').click();
   await Promise.all([phase(a,'playing'),phase(b,'playing')]);
   const [x,y]=await Promise.all([session(a),session(b)]);
   assert.equal(x.token,y.token);
   assert.equal(JSON.parse(x.manifest.m).lobbyQueue,'nine');
   assert.equal(x.confirmed.snapshot.layout.balls.length,10,'9-ball starts with the cue ball and nine object balls');
   assert.equal(x.confirmed.seats[0].name,'Bree');
   await a.getByRole('heading',{name:'9-ball practice',exact:true}).waitFor();
   assert.equal(await a.getByLabel('Private invite link').count(),0,'matched seats do not expose their invite');
   await Promise.all([a.context().close(),b.context().close(),c.context().close()]);
   const [student,teacher,student2]=await Promise.all([device(3),device(4),device(5)]);
   await Promise.all([ready(student,'Learner',null,'student'),ready(student2,'Other Student',null,'student'),ready(teacher,'Mentor',null,'instructor')]);
   await btn(student,'Request lesson with Mentor').waitFor();
   assert.equal(await btn(student,'Request lesson with Other Student').count(),0);
   await btn(student,'Request lesson with Mentor').click();
   await btn(teacher,'Accept & start lesson').click();
   await Promise.all([phase(student,'playing'),phase(teacher,'playing')]);
   const studentRoom=await session(student),teacherRoom=await session(teacher);
   assert.equal(studentRoom.token,teacherRoom.token);
   assert.equal(JSON.parse(teacherRoom.manifest.m).mode,'lesson');
   assert.equal(teacherRoom.confirmed.seats[0].name,'Mentor','the instructor hosts even when the student initiates');
   await btn(teacher,'Pass Control').waitFor();
   assert.deepEqual(errors,[]);
   console.log('PASS: game filtering, decline and accept, reserved 9-ball table, two role types, instructor control.');
   return;
  }
  if(process.env.CUE_PLAY_REFRESH_ONLY==='1'){
   const [h,g]=await Promise.all([device(0),device(1)]);
   const url=await start(h,'match');
   await g.goto(base+'/index.html?train=1',{waitUntil:'domcontentloaded'});
   await btn(g,'Open Cue Play').click();
   await g.getByLabel('Player name').fill('Practice Partner');
   await g.getByLabel('Invitation link').fill('From email: Want to play a match? <'+url+'>');
   await btn(g,'Open Invite').click();
   await Promise.all([phase(h,'playing'),phase(g,'playing')]);
   await g.getByText('Your seat · Practice Partner',{exact:true}).waitFor();
   assert.match(await g.locator('[data-cue-play-invite-link]').inputValue(),/index\.html\?train=1#invite=/);
   assert.equal(await h.getByRole('button',{name:'Start Playing',exact:true}).count(),0);
   assert.equal(await h.locator('.cue-play-session').getAttribute('data-tone'),'mine');
   assert.equal(await g.locator('.cue-play-session').getAttribute('data-tone'),'other');
   const baseTable=(await session(h)).confirmed.snapshot;
   const speed=async(p,value)=>p.locator('#tableSpeed1').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));},value);
   await speed(h,2.4);
   assert.equal((await session(g)).confirmed.snapshot.state.speed,baseTable.state.speed);
   await btn(h,'Refresh for everyone').click();
   await Promise.all([seq(h,'refresh'),seq(g,'refresh')]);
   assert.equal((await session(g)).confirmed.snapshot.state.speed,2.4);
   await btn(h,'Undo shared change').click();
   await Promise.all([seq(h,'history'),seq(g,'history')]);
   assert.deepEqual((await session(g)).confirmed.snapshot,baseTable);
   await btn(h,'Redo shared change').click();
   await g.waitForFunction(()=>JSON.parse(localStorage.getItem('billiardsTogetherState-v2')).confirmed.snapshot.state.speed===2.4);
   await btn(g,'Bypass controls · local only').click();
   await speed(g,4.2);
   await g.locator('#animate').evaluate(el=>el.click());
   assert.equal((await session(h)).confirmed.snapshot.state.speed,2.4);
   await btn(g,'Exit local preview').click();
   assert.equal(await g.locator('#tableSpeed1').inputValue(),'2.4');
   await btn(h,'Chat').click();
   await btn(g,'Chat').click();
   await h.getByLabel('Group message',{exact:true}).fill('Try this <line> from here.');
   await h.locator('.cue-play-chat').getByRole('button',{name:'Send'}).click();
   await g.getByRole('log',{name:'Group messages'}).getByText('Try this <line> from here.',{exact:true}).waitFor();
   await g.getByLabel('Group message',{exact:true}).fill('Got it.');
   await g.locator('.cue-play-chat').getByRole('button',{name:'Send'}).click();
   await h.getByRole('log',{name:'Group messages'}).getByText('Got it.',{exact:true}).waitFor();
   await Promise.all([btn(h,'Chat').click(),btn(g,'Chat').click()]);
   await btn(g,'Back to Cue Play choices').click();
   await btn(g,'Return to room').click();
   await Promise.all([back(h),back(g)]);
   await btn(g,'Open Cue Play').click();
   assert.equal(await g.getByLabel('Player name').inputValue(),'Practice Partner');
   await back(g);
   await speed(h,1.8);
   assert.equal((await session(g)).confirmed.snapshot.state.speed,2.4);
   await h.locator('#animate').evaluate(e=>e.click());
   await Promise.all([seq(h,'trainer-shot'),seq(g,'trainer-shot')]);
   const last=(await session(g)).list.map(x=>JSON.parse(x.proposal.m).op).findLast(op=>op.type==='trainer-shot');
   assert.equal(last.before.state.speed,1.8);
   assert.deepEqual((await session(g)).confirmed,(await session(h)).confirmed);
   const saved=(await session(g)).confirmed;
   await g.reload({waitUntil:'domcontentloaded'});
   await seq(g,'trainer-shot');
   assert.deepEqual((await session(g)).confirmed,saved);
   assert.deepEqual(errors,[]);
   console.log('PASS: paste auto-joins, private edits publish via refresh or shot, undo/redo, read-only preview, group chat, back, name, reload.');
   return;
  }
  if(process.env.CUE_PLAY_PUBLIC_ONLY==='1'){
   const [host,guest]=await Promise.all([device(0),device(1)]);
   const url=await start(host,'match');
   assert.match(url,/\.public-v1$/,'public room uses the public relay tag, not a tester credential');
   await guest.addInitScript(()=>{
    if(!sessionStorage.getItem('cue-play-relay-v1')){
     sessionStorage.setItem('cue-play-relay-v1','pilot');sessionStorage.setItem('cue-play-pilot-v1','G'.repeat(22));
     sessionStorage.setItem('cue-play-resume-current-tab',JSON.stringify({token:'X'.repeat(22),at:Date.now()}));
    }
   });
   const short=new URL(url);short.pathname='/j/';short.search='';
   await guest.goto(short.href,{waitUntil:'domcontentloaded'});if(process.env.CUE_PLAY_COMPARE_VERSION)await btn(guest,'Join Game').click();
   await guest.getByText('Your seat ·',{exact:false}).waitFor();
   assert.equal(await guest.evaluate(()=>BILLIARDS_TOGETHER_CONFIG.firebase.public),true,'public invite overrides stale pilot scope');
   if(process.env.CUE_PLAY_COMPARE_VERSION)await btn(host,'Start Playing').click();await phase(host,'playing');await phase(guest,'playing');
   assert.deepEqual(errors,[]);
   console.log('PASS: ordinary Trainer hosts without a pilot, public QR joins from a prior tester browser, and the shared game starts.');
   return;
  }
  if(process.env.CUE_PLAY_DOCK_ONLY==='1'||process.env.CUE_PLAY_SIDEBAR_ONLY==='1'){
   for(const viewport of [{width:844,height:390},{width:2048,height:1280}]){
    const ctx=await browser.newContext({viewport,isMobile:viewport.width<900,hasTouch:viewport.width<900,serviceWorkers:'block'});
    const p=await ctx.newPage();p.setDefaultTimeout(25000);p.on('pageerror',e=>errors.push(e.message));
    await p.goto(base+'/?train=1',{waitUntil:'domcontentloaded'});
    await p.locator('#startFullRack').evaluate(e=>e.click());
    const tableBounds=()=>p.evaluate(()=>document.getElementById('stageWrap').getBoundingClientRect().toJSON());
    for(const three of [false,true]){
     if(three){await p.locator('#table3DToggle').evaluate(e=>e.click());await p.waitForFunction(()=>window.Billiards3D?.active);}
     const before=await tableBounds();
     const {toolsBounds,defaults}=await p.evaluate(()=>{
      const tools=document.getElementById('phoneControls');tools.click();
      const cue=document.getElementById('menuCuePlay'),share=document.getElementById('savedSection');
      const header=share.querySelector(':scope > .sectionToggle');
      const drawerCollapsed=!cue.open;
      if(share.classList.contains('open'))header.click();
      header.click();
      const manualCollapsed=share.classList.contains('open')&&!cue.open;
      cue.querySelector('summary').click();
      const manualCueOpens=cue.open;
      header.click();header.click();
      const reentryCollapsed=share.classList.contains('open')&&!cue.open;
      header.click();
      const toolsBounds=document.getElementById('stageWrap').getBoundingClientRect().toJSON();
      tools.click();document.getElementById('trainerLiveTogether').click();
      return {toolsBounds,defaults:{drawerCollapsed,manualCollapsed,manualCueOpens,reentryCollapsed}};
     });
     assert.deepEqual(defaults,{drawerCollapsed:true,manualCollapsed:true,manualCueOpens:true,reentryCollapsed:true},'Table Share and Tools open without expanding Cue Play');
     await p.waitForFunction(()=>{
      const panel=document.querySelector('#panel');
      return document.querySelector('#savedSection.open #menuCuePlay[open]')&&document.querySelector('#stageWrap').getBoundingClientRect().right<=panel.getBoundingClientRect().left+1;
     });
     assert(await p.locator('#trainerCuePlay').getByLabel('Invitation link').isVisible(),'the join field is inside Table Share');
     assert.equal(await p.locator('.cue-play-dock[open]').count(),0);
     assert.deepEqual(await tableBounds(),toolsBounds,'Cue Play uses regular sidebar geometry without pushing the table down');
     await p.evaluate(()=>document.querySelector('#trainerCuePlay > button').click());
     await p.waitForFunction(()=>!document.body.classList.contains('phone-controls-open'));
     const restored=await tableBounds();assert.deepEqual(restored,before,'closing restores the original table bounds');
    }
    await p.locator('#phoneControls').evaluate(e=>e.click());
    await p.locator('#optionsSection > .sectionToggle').evaluate(e=>e.click());
    assert(await p.locator('#optionsBody > #calibrationSection + #liveStatsSection + #menuPhysics').count(),'Live Shot is between Calibration and Advanced Physics');
    const live=p.locator('#liveStatsSection > .sectionToggle');
    assert.match(await live.evaluate(e=>getComputedStyle(e).backgroundImage),/^linear-gradient/);
    await live.evaluate(e=>e.click());
    const contact=p.locator('#shot1Metrics .menuMetricGroup').first();
    assert.equal(await p.locator('#liveStatsSection .menuMetricGroup[open]').count(),0);
    await contact.locator('summary').evaluate(e=>e.click());
    assert.equal(await contact.getAttribute('open'),'');
    await live.evaluate(e=>e.click());await live.evaluate(e=>e.click());
    assert.equal(await p.locator('#liveStatsSection .menuMetricGroup[open]').count(),0,'Live Shot starts with all inner tabs closed on reentry');
    await ctx.close();
   }
   assert.deepEqual(errors,[]);
   console.log('PASS: 2D/3D Table Share on phone and at 2048×1280, Cue Play stays collapsed on manual open and expands via the shortcut, and the sidebar keeps normal table geometry. Live Shot is nested, gradient, and resets its sub-tabs.');
   return;
  }
  if(process.env.CUE_PLAY_ONBOARDING_ONLY==='1'){
   for(const size of [{width:844,height:390},{width:1366,height:768}]){
    const ctx=await browser.newContext({viewport:size,isMobile:size.width<900,hasTouch:size.width<900,serviceWorkers:'block'});
    const pub=await ctx.newPage();pub.on('pageerror',e=>errors.push(e.message));
    await pub.goto(base+'/?train=1',{waitUntil:'domcontentloaded'});
    await pub.locator('#startFullRack').evaluate(e=>e.click());
    await btn(pub,'Open Cue Play').click();
    const dialog=pub.locator('#trainerCuePlay');
    assert.equal(await dialog.getByRole('heading',{name:'Join a game'}).count(),0);
    assert(await dialog.getByRole('button',{name:'Play with Friends',exact:true}).isVisible());
    assert(await dialog.getByLabel('Invitation link').isVisible());
    await ctx.close();
   }
   const [host,guest]=await Promise.all([device(0),device(1)]),gate='G'.repeat(22);
   await host.goto(base+'/?train=1#cueplay='+gate,{waitUntil:'domcontentloaded'});
   const hostMenu=host.locator('#trainerCuePlay');
   await hostMenu.getByRole('button',{name:'Play with Friends',exact:true}).waitFor();
   assert.equal(new URL(host.url()).hash,'','the host link grant is hidden after entry');
   assert.equal(await host.getByRole('heading',{name:'Share an Invite'}).count(),0,'no room was created behind the menu');
   await host.reload({waitUntil:'load'});
   assert.equal(await hostMenu.isVisible(),false,'a routine reload must not pop the host menu');
   await host.evaluate(g=>{location.hash='cueplay='+g;},gate);
   await hostMenu.getByRole('button',{name:'Play with Friends',exact:true}).waitFor();
   await hostMenu.getByRole('button',{name:'Play with Friends',exact:true}).click();
   await host.getByRole('heading',{name:'Share an Invite',exact:true}).waitFor();
   const url=await invite(host,true),short=new URL(url);
   short.pathname='/j/';short.search='';
   await guest.goto(short.href,{waitUntil:'domcontentloaded'});
   if(process.env.CUE_PLAY_COMPARE_VERSION)await btn(guest,'Join Game').click();
   await guest.getByText('Your seat ·',{exact:false}).waitFor();
   assert.equal(await guest.getByRole('button',{name:'Play with Friends',exact:true}).count(),0,'game invite did not show the host menu');
   assert.deepEqual(errors,[]);
   console.log('PASS: private link opens host menu, normal reload does not, same-tab tester link relaunches, public QR route opens Join Game and guest joins.');
   return;
  }
  if(process.env.CUE_PLAY_LAYOUT_ONLY==='1'){
   const h=await device(0);
   await start(h,'match');
   const layouts=async()=>h.evaluate(()=>['stageWrap','phoneAimRail','phoneSpeedRail','phoneActions'].map(id=>{
    const r=document.getElementById(id).getBoundingClientRect();return [r.left,r.top,r.width,r.height];
   }));
   const during=await layouts(),popup=h.locator('#trainerCuePlay');
   const original=await h.getByLabel('Private invite link').inputValue();
   if(!process.env.CUE_PLAY_COMPARE_VERSION){
    assert.match(original,/\/j\/#invite=/);
    await btn(h,'Share Invite').click();
    assert.match(await h.getByRole('link',{name:process.env.CUE_PLAY_COMPARE_VERSION?'Text message':'Default SMS'}).getAttribute('href'),/^sms:\?body=/);
    assert.match(await h.getByRole('link',{name:'Email'}).getAttribute('href'),/^mailto:\?subject=/);
    assert.equal(await h.getByText('Invite copied.',{exact:true}).count(),0,'Share Invite opens options without copying');
    await btn(h,'Share Invite').click();
    await h.context().grantPermissions(['clipboard-read','clipboard-write']);
    await btn(h,'Copy Invite').click();
    assert((await h.evaluate(()=>navigator.clipboard.readText())).endsWith(original),'Copy Invite writes the short link');
    const android=await browser.newContext({userAgent:'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/145.0 Mobile Safari/537.36'});
    const landing=await android.newPage();
    await landing.goto(original,{waitUntil:'domcontentloaded'});
    const nativeLink=await landing.getByRole('link',{name:'Open in Android app'}).getAttribute('href');
    assert.match(nativeLink,/^intent:\/\/cue-play\/[\w.-]+#Intent;scheme=billiardstrainer;package=com\.lovemyfreetime\.billiardstrainer;/);
    assert.match(await landing.getByRole('link',{name:'Continue in browser'}).getAttribute('href'),/\/index\.html\?train=1#invite=/);
    await android.close();
   }
   await popup.getByRole('button',{name:'Back to table'}).click();await popup.waitFor({state:'hidden'});
   await btn(h,'Open Cue Play').click();if(!process.env.CUE_PLAY_COMPARE_VERSION)await btn(h,'Return to room').click();assert.equal(await h.getByLabel('Private invite link').inputValue(),original,'closing the sidebar did not end the room');
   assert.deepEqual(await layouts(),during,'reopening the invite keeps the same compact table bounds');
   console.log('PASS: 844×390 sidebar invite, close and reopen preserves the room, no fullscreen.');
   return;
  }
  if(process.env.CUE_PLAY_RELIABILITY_ONLY==='1'){
   const state=E.create({game:'poker',names:['Guest','Host'],mode:'real',seed:42});
   const [play,player]=await Promise.all([device(7,{version:2,state,history:[]}),device(8)]);
   await play.goto(base+'/play.html?catalog=all',{waitUntil:'domcontentloaded'});
   await play.locator('#playResume').evaluate(e=>e.click());
   await btn(play,'Cue Play').click();
   await play.locator('.live-seat').filter({hasText:'Guest'}).getByRole('button',{name:'Invite',exact:true}).click();
   const link=await invite(play);
   await player.goto(link,{waitUntil:'domcontentloaded'});
   if(process.env.CUE_PLAY_COMPARE_VERSION)await btn(player,'Join Game').click();
   const seat=player.getByText('Your seat · Guest',{exact:false});
   await seat.waitFor();
   await player.reload({waitUntil:'domcontentloaded'});await seat.waitFor();
   assert.equal(await btn(player,'Join Game').count(),0,'guest keeps the previous acceptance on reload');
   await play.goto(base+'/play.html?game=killer',{waitUntil:'domcontentloaded'});
   assert.equal(await play.locator('#playSetupNames').inputValue(),'Guest, Host','compatible game keeps the same roster');
   await btn(play,'Start new game').click();
   await player.getByRole('heading',{name:'Killer',exact:true}).waitFor();
   await seat.waitFor();
   assert.deepEqual(errors,[]);
   console.log('PASS: same invited player reconnects after guest and host navigation, then keeps the seat through a same-roster game change.');
   return;
  }
  if(process.env.CUE_PLAY_GROUP_ONLY==='1'){
   const [h,b,c,d]=await Promise.all([1,2,3,4].map(i=>device(i)));
   const url=await start(h,'match',4);
   for(const p of [b,c,d]){await join(p,url,'Join Game');await p.getByText('Your seat ·',{exact:false}).waitFor();}
   if(process.env.CUE_PLAY_COMPARE_VERSION)await btn(h,'Start Playing').click();
   await Promise.all([h,b,c,d].map(p=>phase(p,'playing')));
   await btn(h,'Take group to Billiards Play').click();
   await h.waitForURL('**/play.html?cueGroup=1');
   for(const p of [b,c,d])await p.waitForURL('**/live-join.html?cueGroup=1');
   async function game(id,title){
    await h.goto(base+'/play.html?cueGroup=1&game='+id,{waitUntil:'domcontentloaded'});
    await h.waitForFunction(()=>BilliardsCueGroup.ready(),null,{timeout:30000});
    await h.locator('form button[type=submit]').click();
    for(const p of [b,c,d])await p.getByRole('heading',{name:title,exact:true}).waitFor();
   }
   await game('poker','Poker Pool');
   await game('cutthroat','Cutthroat');
   await d.getByText('Watching with your Cue Play group',{exact:false}).waitFor();
   await btn(h,'Cue Play').click();
   await btn(h,'Return group to Trainer').click();
   await Promise.all([h,b,c,d].map(p=>p.waitForURL('**/index.html?train=1&cueGroup=1')));
   for(const p of [h,b,c,d]){
    await p.getByRole('complementary',{name:'Active Cue Play session'}).waitFor();
    assert.equal((await session(p)).confirmed.seats.length,4);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS: four-person group, Trainer to Poker Pool to three-seat Cutthroat with a spectator, and Trainer return without new invites.');
   return;
  }
  if(process.env.CUE_PLAY_NEARBY_ONLY==='1'){
   const [h,b]=await Promise.all([device(1),device(2)]);
   await h.goto(base+'/?train=1',{waitUntil:'domcontentloaded'});
   await btn(h,'Open Cue Play').click();
   await btn(h,'Nearby · Wi-Fi / Bluetooth').click();
   await btn(h,'Create Invite').click();
   const link=await h.getByLabel('Private invite link').inputValue();
   assert.match(link,/\/j\/#invite=[\w-]{22}\.nearby-v1$/);
   await join(b,link,'Join Game');
   await b.getByText('Your seat ·',{exact:false}).waitFor();
   if(process.env.CUE_PLAY_COMPARE_VERSION)await btn(h,'Start Playing').click();
   await Promise.all([phase(h,'playing'),phase(b,'playing')]);
   for(const p of [h,b])assert(await p.evaluate(()=>nearbyPackets>0));
   assert.deepEqual(errors,[]);
   console.log('PASS: Nearby QR link, two approved seats, encrypted frames routed through a simulated native bridge with cloud providers disabled.');
   return;
  }
  if(process.env.BTG_DIRECT_ONLY!=='1'){
  const [h,b,c,d]=await Promise.all([1,2,3,4].map(i=>device(i)));
  const url=await start(h,'match',4);
  const focused=process.env.CUE_PLAY_TURN_ONLY==='1';
  for(const p of focused?[b]:[b,c,d]){await join(p,url,'Join Game');await p.getByText('Your seat ·',{exact:false}).waitFor();}
  if(process.env.CUE_PLAY_COMPARE_VERSION)await btn(h,'Start Playing').click();
  if(focused)for(const p of [c,d]){await join(p,url,'Join Game');await p.getByText('Your seat ·',{exact:false}).waitFor();}
  await Promise.all([h,b,c,d].map(p=>phase(p,'playing')));
  await Promise.all([h,b,c,d].map(back));
  const activeBar=p=>p.getByRole('complementary',{name:'Active Cue Play session'});
  await activeBar(h).getByText('2D · Match · Your shot',{exact:true}).waitFor();
  await b.locator('#table3DToggle').evaluate(e=>e.click());
  await activeBar(b).getByText('3D · Match · Player 1 to shoot',{exact:true}).waitFor();
  await h.locator('#animate').evaluate(e=>e.click());
  try{await Promise.all([h,b,c,d].map(p=>seq(p,'trainer-shot')));}catch(e){
   const log=await Promise.all([h,b,c,d].map(async p=>({ops:(await session(p))?.list.map(x=>JSON.parse(x.proposal.m).op.type),status:await p.locator('.cue-play-session-details').textContent()})));
   console.log('shot debug',JSON.stringify({log,errors}));throw e;
  }
  const shotOp=JSON.parse((await session(h)).list.find(x=>JSON.parse(x.proposal.m).op.type==='trainer-shot').proposal.m).op;
  if(shotOp.report.scratch||shotOp.report.first===null||!shotOp.removed.some(id=>id>0))await activeBar(b).getByText('3D · Match · Your shot',{exact:true}).waitFor();
  else await activeBar(h).getByText('2D · Match · Your shot',{exact:true}).waitFor();
  const finished=(await session(h)).confirmed;
  for(const p of [b,c,d])assert.deepEqual((await session(p)).confirmed,finished);
  if(focused){
   const before=await session(b);
   await b.goto(base+'/play.html',{waitUntil:'domcontentloaded'});
   await b.goto(base+'/?train=1',{waitUntil:'domcontentloaded'});
   await activeBar(b).waitFor();
   await seq(b,'trainer-shot');
   const after=await session(b);
   assert.equal(after.token,before.token,'returning to Trainer reopens the same invitation');
   assert.deepEqual(after.confirmed,finished,'rejoin restores the same roster and last confirmed table');
   assert.deepEqual(errors,[]);
   console.log('PASS: two start a four-seat Trainer room, two join late, one real shot settles across all four, and Trainer → Play → Trainer restores the same seat.');
   return;
  }
  const before=f.count('backup');
  f.stop('primary');
  await btn(h,'Open Cue Play').click();if(!process.env.CUE_PLAY_COMPARE_VERSION)await btn(h,'Return to room').click();await btn(h,'Leave').click();await seq(b,'handoff');
  assert(f.count('backup')>before,'backup carried handoff after primary fail');
  for(const p of [b,c,d])assert.deepEqual((await session(p)).confirmed,finished);
  await btn(h,'Open Cue Play').click();await btn(h,'Rejoin Match').click();
  await h.getByText('Your seat · Player 1',{exact:true}).waitFor();await seq(h,'handoff');
  assert.deepEqual((await session(h)).confirmed,finished);
  console.log('PASS: four independent browser devices, short URL and QR, actual Trainer shot, settled table and score, primary failure, backup handoff, same-seat rejoin.');
  const successor=JSON.parse((await session(h)).list.find(x=>JSON.parse(x.proposal.m).op.type==='handoff').proposal.m).op.to;
  const gs=[b,c,d],ids=await Promise.all(gs.map(p=>p.evaluate(async()=>(await BilliardsTogether.identity()).id)));
  const successorIndex=ids.indexOf(successor);assert(successorIndex>=0);
  const lost=gs[successorIndex],survivors=[h,...gs.filter(p=>p!==lost)];
  await lost.context().close();
  await Promise.all(survivors.map(p=>seq(p,'elect')));
  for(const p of survivors)assert.deepEqual((await session(p)).confirmed,finished);
  console.log('PASS: unexpected coordinator loss triggers an election with the remaining three devices and preserves the confirmed state.');
  await Promise.all(survivors.map(p=>p.context().close()));

  const teacher=await device(5),student=await device(6),lesson=await start(teacher,'lesson');
  await join(student,lesson,'Join Lesson');await phase(teacher,'playing');await phase(student,'playing');
  await back(teacher);await back(student);
  await activeBar(teacher).getByText('2D · Lesson · Instructor · You have control',{exact:true}).waitFor();
  assert.equal(await activeBar(student).locator('button:not([hidden])').count(),0);
  await activeBar(teacher).getByRole('button',{name:'Pass Control'}).click();await seq(student,'control');
  await activeBar(student).getByText('2D · Lesson · Student · You have control',{exact:true}).waitFor();
  const studentSeat=await student.evaluate(async()=>(await BilliardsTogether.identity()).id),beforeReload=(await session(student)).confirmed;
  await student.reload({waitUntil:'domcontentloaded'});
  await activeBar(student).getByText('2D · Lesson · Student · You have control',{exact:true}).waitFor();
  assert.equal(await student.evaluate(async()=>(await BilliardsTogether.identity()).id),studentSeat);
  assert.deepEqual((await session(student)).confirmed,beforeReload,'the same tab automatically restores the lesson and confirmed table');
  await teacher.locator('#table3DToggle').evaluate(e=>e.click());
  await teacher.waitForFunction(()=>window.Billiards3D?.active);
  const take=await activeBar(teacher).getByRole('button',{name:'Take Control',exact:true}).boundingBox();
  assert(take.height<=29&&take.width<100,'Take Control is a small toolbar button');
  await activeBar(teacher).getByRole('button',{name:'Take Control',exact:true}).click();
  await student.waitForFunction(()=>JSON.parse(localStorage.getItem('billiardsTogetherState-v2')).list.filter(x=>JSON.parse(x.proposal.m).op.type==='control').length===2);
  console.log('PASS: lesson starts on accept, same-seat reconnect restores it after reload, and instructor passes and takes back control.');
  await Promise.all([teacher,student].map(p=>p.context().close()));
  let s=E.create({game:'poker',names:['Guest','Host'],mode:'real',seed:42});
  s=E.reduce(s,{type:'ready'});s=E.reduce(s,{type:'shot',potted:[1],made:true});
  const play=await device(7,{version:2,state:s,history:[]}),player=await device(8);
  await play.goto(base+'/play.html?catalog=all',{waitUntil:'domcontentloaded'});
  await play.locator('#playResume').evaluate(e=>e.click());await btn(play,'Cue Play').click();
  await play.locator('.live-seat').filter({hasText:'Guest'}).getByRole('button',{name:'Invite',exact:true}).click();
  const playURL=await invite(play);
  await player.goto(playURL,{waitUntil:'domcontentloaded'});
  const title=E.games.poker.name,chosen=E.cardLabel(s.pending[0]);
  await player.getByRole('heading',{name:title,exact:true}).waitFor();
  if(process.env.CUE_PLAY_COMPARE_VERSION)await btn(player,'Join Game').click();
  await player.getByText('Your seat · Guest',{exact:false}).waitFor();
  const trainee=await play.context().newPage();trainee.setDefaultTimeout(15000);
  await trainee.goto(base+'/?train=1',{waitUntil:'domcontentloaded'});
  await activeBar(trainee).getByText('2D · '+title+' · Guest is up',{exact:true}).waitFor();
  await trainee.locator('#table3DToggle').evaluate(e=>e.click());
  await activeBar(trainee).getByText('3D · '+title+' · Guest is up',{exact:true}).waitFor();
  assert.equal(await btn(player,'Keep '+chosen).count(),0);
  await btn(player,'Show my private view').click();await btn(player,'Keep '+chosen).click();
  await play.waitForFunction(()=>billiardsPlayStatus().phase!=='choose');
  await play.locator('.live-seat').filter({hasText:'Guest'}).getByRole('button',{name:'Revoke invite',exact:true}).click();
  await player.getByText('The host ended this game invite.').waitFor();
  await activeBar(trainee).waitFor({state:'hidden'});
  console.log('PASS: active-only Trainer status in 2D and 3D, match turn, instructor-only control, active Play game and clear on leaving.');
  assert.deepEqual(errors,[]);
  console.log('PASS: Billiards Play game-specific link, private Poker choice, and revocation.');
  }else f.stop('primary');
  {
   const actual=process.env.BTG_REAL_DIRECT==='1',direct=actual?'real':'virtual';
   const [a,z]=await Promise.all([device(9,null,direct),device(10,null,direct)]);
   await Promise.all([a,z].map(p=>p.goto(base+'/j/',{waitUntil:'domcontentloaded'})));
   const t=await a.evaluate(()=>BilliardsTogether.random());
   await Promise.all([a,z].map(p=>p.evaluate(async token=>{
    window.probe=await BilliardsTogetherNetwork.open(token,{status:s=>window.route=s,message:m=>{window.lastProbe=m;}},{direct:true});
    probe.start();
   },t)));
   try{await Promise.all([a,z].map(p=>p.waitForFunction(()=>window.route?.direct.length===1,null,{timeout:12000})));}catch(e){console.log('Direct route diagnostic:',await Promise.all([a,z].map(p=>p.evaluate(()=>({route:window.route,ice:window.rtcTrace})))));throw e;}
   f.stop('backup');
   await a.evaluate(()=>probe.send('probe',{value:'peer only'}));
   await z.waitForFunction(()=>window.lastProbe?.value==='peer only');
   console.log('PASS: '+(actual?'native Chromium WebRTC':'simulated WebRTC data channel')+' carried an encrypted packet after both local test transports stopped.');
  }
 }finally{await browser?.close();f.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
