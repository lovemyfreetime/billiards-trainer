'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm');
const read=n=>fs.readFileSync(n,'utf-8');
test('the public Companion URL only forwards to the original Play home',()=>{
 const html=read('companion.html');
 assert.match(html,/http-equiv="refresh" content="0; url=\.\/play\.html"/);
 assert.doesNotMatch(html,/<script|companion\.webmanifest|Companion Play|localStorage|indexedDB/);
 for(const name of ['play-mode.js','play.html','cue-chat-entry.js','experience-menu.js','trainer-layout-files.js','play-glass.css','play-mode.css']){
  assert.doesNotMatch(read(name),/play-home-companion|play-companion-link|companionLink\(|companion\.html|companion-trainer\.js|Companion Play/i,name);
 }
 assert.match(read('play-mode.js'),/All 20 games/);
 assert.match(read('play-mode.js'),/\.play-footer nav'\)\.append\(cuePlayButton\(/);
 assert.match(read('play-mode.js'),/BilliardsLocalSession\.open\(/);
});
test('the installed-content inventory excludes Companion code, assets and narration',()=>{
 const excluded=/^(?:play-audio\/companion\/|companion[^/]*\.(?:js|css|webmanifest)$|icons\/companion-shot-paths\.svg$)/;
 for(const name of ['offline-assets.json','native-updates.json']){
  const files=JSON.parse(read(name)).files;
  assert(files['companion.html']&&files['play.html']&&files['shot-clock.html']&&files['tournament.html']);
  assert.deepEqual(Object.keys(files).filter(n=>excluded.test(n)),[],name);
 }
});
test('offline fallback never serves removed Companion runtime from the previous cache',async()=>{
 let prior=0;
 const ctx={self:{addEventListener(){}},URL,Response,caches:{open:async()=>({match:async()=>null}),match:async()=>{prior++;return 'previous';}}};
 vm.createContext(ctx);vm.runInContext(read('service-worker.js'),ctx);
 for(const path of ['companion-core.js','companion.css','companion.webmanifest','play-audio/companion/home.mp3','icons/companion-shot-paths.svg']){
  const reply=await ctx.respond({url:'https://example.org/billiards-trainer/'+path,mode:'same-origin'});
  assert.equal(reply.status,410);
 }
 assert.equal(prior,0);
 assert.equal(await ctx.respond({url:'https://example.org/billiards-trainer/play-mode.js',mode:'same-origin'}),'previous');
 assert.equal(prior,1);
 assert.equal(ctx.navigationShell('https://example.org/billiards-trainer/companion.html'),'./companion.html');
});

test('the service worker never substitutes the main Trainer shell for a guest or unknown page',()=>{
 const ctx={self:{addEventListener(){},registration:{scope:'https://example.org/billiards-trainer/'}},URL};
 vm.createContext(ctx);vm.runInContext(read('service-worker.js'),ctx);
 for(const [path,expected] of [
  ['','./index.html'],['index.html?train=1','./index.html'],['j/','./j/index.html'],
  ['live-join.html','./live-join.html'],['unknown-room/','unused']
 ]) assert.equal(ctx.navigationShell('https://example.org/billiards-trainer/'+path),expected==='unused'?null:expected);
});
