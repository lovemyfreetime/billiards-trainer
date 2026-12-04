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
   const ctx=await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
   const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
   await p.goto(url);
   const launch=p.locator('.play-home-footer').getByRole('button',{name:'Cue Play',exact:true});
   assert(await launch.isVisible());assert.equal(await p.getByRole('button',{name:'Local share',exact:true}).count(),0);
   assert.equal(await launch.locator('[data-cue-chat-mark]').count(),1);
   assert.match(await launch.locator('[data-cue-chat-mark]').evaluate(e=>getComputedStyle(e).backgroundImage),/data:image\/webp;base64/);
   assert.equal(await p.locator('#cue-chat-launch').count(),0);
   const before=await p.evaluate(key=>localStorage.getItem(key),key);
   await launch.click();
   await p.getByRole('dialog',{name:'Cue Play',exact:true}).waitFor();
   assert(await p.getByText('Online invites aren’t enabled yet.',{exact:false}).isVisible());
   await p.getByRole('button',{name:'Preview guest screen',exact:true}).click();
   const d=p.getByRole('dialog',{name:'Cue Play · Guest preview'});
   await d.getByText('Your seat · Guest player',{exact:true}).waitFor();
   assert.equal(await d.getByText('Choices ·',{exact:false}).count(),0);
   await d.getByRole('button',{name:'Show private view'}).click();
   assert(await d.getByText('Choices ·',{exact:false}).isVisible());
   await d.getByRole('combobox',{name:'Player seat'}).selectOption('1');
   assert.equal(await d.getByText('Choices ·',{exact:false}).count(),0);
   await d.getByRole('button',{name:'Show private view'}).click();
   assert.equal(await d.getByText('Choices ·',{exact:false}).count(),0);
   await d.getByRole('button',{name:'Back to Cue Play'}).click();
   await p.getByRole('button',{name:'Back',exact:true}).click();
   assert(await launch.isVisible());
   assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),before);
   assert.deepEqual(errors,[]);await ctx.close();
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
  console.log('PASS: Cue Play footer and original badge on phone and desktop, isolated read-only preview, return navigation'+(service?', nearby sharing still reachable.':', on the public site.'));
 }finally{await browser?.close();service?.server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
