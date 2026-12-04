'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createHost}=require('../local-host/server.cjs');
const key='billiardsPlaySession-v1';
async function main(){
 const remote=process.env.CUE_PLAY_PUBLIC_URL;
 const service=remote?null:createHost({port:0,bind:'127.0.0.1',addressProvider:()=>['192.168.25.41']});
 const info=await service?.listen(),url=remote||'http://127.0.0.1:'+info.port+'/play.html';
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
  for(const mobile of [true,false]){
   const viewport=mobile?{width:844,height:390}:{width:2048,height:1280};
   const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
   const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
   await p.goto(url);
   const launch=p.locator('.play-home-footer').getByRole('button',{name:'Cue Play',exact:true});
   assert(await launch.isVisible());assert.equal(await p.getByRole('button',{name:'Local share',exact:true}).count(),0);
   assert.equal(await launch.locator('[data-cue-chat-mark]').count(),1);
   assert.match(await launch.locator('[data-cue-chat-mark]').evaluate(e=>getComputedStyle(e).backgroundImage),/data:image\/webp;base64/);
   assert.equal(await p.locator('#cue-chat-launch').count(),0);
   const before=await p.evaluate(key=>localStorage.getItem(key),key);
   await launch.click();
   const cue=p.getByRole('dialog',{name:'Cue Play',exact:true});await cue.waitFor();
   assert(await launch.isVisible(),'the Play home remains on screen');
   const rect=await cue.boundingBox();
   const page=await p.locator('#playDialog').boundingBox();
   assert(rect.x>page.x+page.width*.53&&rect.x+rect.width<=page.x+page.width+1,`Cue Play is docked inside the upper-right edge: ${JSON.stringify({rect,page})}`);
   assert(rect.y>=page.y&&rect.y<page.y+page.height*.18&&rect.y+rect.height<page.y+page.height,'Cue Play does not cover the whole page');
   assert.equal(await cue.evaluate(e=>e.matches(':modal')),false,'the dock adds no modal backdrop');
   if(!mobile){assert(rect.width>page.width*.28&&rect.width<page.width*.32);assert(rect.height<page.height*.28);}
   assert(await cue.getByRole('heading',{name:'Join a game'}).isVisible());
   assert(await cue.getByText('Anyone can host. Choose a game',{exact:false}).isVisible());
   assert(await cue.getByRole('button',{name:'Choose a game',exact:true}).isVisible());
   assert.equal(await cue.getByRole('button',{name:'Play with Friends'}).count(),0);
   assert.equal(await p.getByRole('button',{name:'Preview guest screen',exact:true}).count(),0);
   const field=p.getByLabel('Invitation link');
   assert(await field.isVisible());
   await field.fill('https://example.invalid/not-a-cue-play-invite');
   await p.getByRole('button',{name:'Open Invite',exact:true}).click();
   assert(await p.getByRole('alert').getByText('Paste a Cue Play invitation from your host.').isVisible());
   await field.fill(new URL('./?train=1#cueplay='+'G'.repeat(22),url).href);
   await p.getByRole('button',{name:'Open Invite',exact:true}).click();
   assert(await p.getByRole('alert').getByText('That’s an old tester link, not a game invite. You can host here without it.').isVisible());
   await cue.getByRole('button',{name:'Close Cue Play',exact:true}).click();
   assert(await launch.isVisible());
   await p.getByRole('button',{name:'All 20 games',exact:true}).click();
   await p.locator('.play-catalog-nav').getByRole('button',{name:'Cue Play',exact:true}).click();
   await cue.waitFor();
   assert(await cue.evaluate(e=>e.closest('#playDialog:modal')!==null),'the catalog does not cover the dock');
   await cue.getByRole('button',{name:'Close Cue Play',exact:true}).click();
   assert(await p.locator('.play-catalog-nav').isVisible(),'closing Cue Play leaves the catalog in place');
   assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),before);
   assert.deepEqual(errors,[]);await ctx.close();
  }
  if(process.env.CUE_PLAY_SETUP_SHARES==='1'){
   const p=await browser.newPage({viewport:{width:1366,height:768},serviceWorkers:'block'});
   p.setDefaultTimeout(10000);
   await p.goto(new URL('./play.html?game=ghost',url).href);
   const seen=new Set(),decoder=process.env.BILLIARDS_QR_TEST_DECODER;
   let lastLink;
   for(let i=0;i<20;i++){
    const game=await p.locator('#playDialog').getAttribute('data-game');seen.add(game);
    await p.getByRole('button',{name:'Share setup',exact:true}).click();
    const share=p.getByRole('dialog',{name:'Cue Play',exact:true});
    assert(await share.getByText('This link opens game setup. It does not join a live session.').isVisible());
    lastLink=await share.getByLabel('Game setup link').inputValue();
    assert.equal(new URL(lastLink).searchParams.get('game'),game);
    assert.equal(new URL(lastLink).hash,'');
    await share.getByRole('button',{name:'Show game QR',exact:true}).click();
    const qr=share.getByRole('img',{name:/Scan to open .* setup/});
    assert(await qr.isVisible());
    if(decoder){
     if(!i)await p.addScriptTag({path:decoder});
     assert.equal(await qr.evaluate(c=>window.jsQR(c.getContext('2d').getImageData(0,0,c.width,c.height).data,c.width,c.height)?.data),lastLink);
    }
    await share.getByRole('button',{name:'Close Cue Play',exact:true}).click();
    if(i<19)await p.getByRole('button',{name:'Next game',exact:true}).click();
   }
   assert.equal(seen.size,20,'all 20 setup pages expose the same sharing controls');
   await p.goto(lastLink);
   assert.equal(await p.locator('#playDialog').getAttribute('data-game'),new URL(lastLink).searchParams.get('game'));
   console.log('PASS: all 20 game setups have the shared link and QR, and the share link opens the intended setup.');
   await p.close();
  }
  if(service){
   const p=await browser.newPage({viewport:{width:920,height:500},serviceWorkers:'block'});p.setDefaultTimeout(10000);
   await p.goto(info.hostUrl);
   await p.locator('.play-home-footer').getByRole('button',{name:'Cue Play',exact:true}).click();
   await p.getByRole('button',{name:'Share nearby',exact:true}).click();
   await p.locator('#localRoomTitle').waitFor();
   assert.equal(await p.locator('#localRoomTitle').textContent(),'Local share');
   await p.close();
  }
  console.log('PASS: Cue Play footer and original badge on phone and desktop, invitation entry without a demo, return navigation'+(service?', nearby sharing still reachable.':', on the public site.'));
 }finally{await browser?.close();service?.server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
