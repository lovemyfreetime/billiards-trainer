'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('live-together-config.js','utf8'),gate='G'.repeat(22),room='X'.repeat(22),state=new Map(),device=new Map();
function boot(hash){
 let redirect,reloads=0,hashchange;
 const location={hash,pathname:'/index.html',search:'?train=1',reload(){reloads++;}};
 const ctx=vm.createContext({location,history:{replaceState(...args){redirect=args[2];}},addEventListener:(type,cb)=>{if(type==='hashchange')hashchange=cb;},sessionStorage:{
  getItem:k=>state.get(k),setItem:(k,v)=>state.set(k,v),
 },localStorage:{getItem:k=>device.get(k),setItem:(k,v)=>device.set(k,v)}});
 vm.runInContext(source,ctx);
 return {cfg:ctx.BILLIARDS_TOGETHER_CONFIG,redirect,openHost:()=>ctx.BilliardsCuePlayEntry.takeHostLaunch(),navigate(value){location.hash=value;hashchange();return reloads;}};
}
test('the public relay is the default, including for unrelated fragments',()=>{
 state.clear();assert.equal(boot('').cfg.firebase.public,true);
 assert.equal(boot('#' + room).cfg.firebase.public,true);
 assert.equal(boot('#cueplay=not-a-valid-key').cfg.firebase.public,true);
 assert.equal(boot('#cueplay=not-a-valid-key').openHost(),false);
});
test('legacy tester links still work, but a normal visit defaults to public unless resuming a legacy game',()=>{
 state.clear();const s=boot('#cueplay='+gate);
 assert.equal(s.redirect,'/index.html?train=1');
 assert.equal(s.openHost(),true);assert.equal(s.openHost(),false);
 assert.equal(s.cfg.firebase.pilot,gate);assert.equal(boot('').cfg.firebase.public,true);
 state.set('cue-play-resume-current-tab',JSON.stringify({token:room,at:Date.now()}));
 assert.equal(boot('').cfg.firebase.pilot,gate);
 assert.equal(boot('').openHost(),false);
 state.clear();assert.equal(boot('').cfg.firebase.public,true);
 device.clear();assert.equal(boot('').cfg.firebase.pilot,'');
});
test('legacy invites stay on their original relay and a public invite switches a tester to public',()=>{
 for(const fragment of ['#', '#invite=', '#together=']){
  state.clear();const s=boot(fragment+room+'.'+gate);
  assert.equal(s.cfg.firebase.pilot,gate);
  assert.equal(s.redirect,undefined);
  assert.equal(s.openHost(),false);
  assert.equal(boot('').cfg.firebase.public,true);
  for(const format of ['#', '#invite=', '#together=']){
   boot('#cueplay='+gate);
   assert.equal(boot(format+room+'.public-v1').cfg.firebase.public,true);
   assert.equal(boot('').cfg.firebase.pilot,'');
  }
 }
 state.clear();device.clear();
});
test('same-tab host and guest fragment navigation is booted afresh, unrelated fragments are untouched',()=>{
 const s=boot('');
 assert.equal(s.navigate('#not-cue-play'),0);
 assert.equal(s.navigate('#cueplay='+gate),1);
 assert.equal(s.navigate('#invite='+room+'.'+gate),2);
 assert.equal(s.navigate('#invite='+room+'.public-v1'),3);
 assert.equal(s.navigate('#invite=bad'),3);
});
