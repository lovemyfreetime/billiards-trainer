'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('live-together-config.js','utf8'),gate='G'.repeat(22),room='X'.repeat(22),state=new Map(),device=new Map();
function boot(hash){
 let redirect;
 const ctx=vm.createContext({location:{hash,pathname:'/index.html',search:'?train=1'},history:{replaceState(...args){redirect=args[2];}},sessionStorage:{
  getItem:k=>state.get(k),setItem:(k,v)=>state.set(k,v),
 },localStorage:{getItem:k=>device.get(k),setItem:(k,v)=>device.set(k,v)}});
 vm.runInContext(source,ctx);
 return {cfg:ctx.BILLIARDS_TOGETHER_CONFIG,redirect};
}
test('the relay is disabled without a pilot grant or on unrelated fragments',()=>{
 state.clear();assert.equal(boot('').cfg.firebase,null);
 assert.equal(boot('#' + room).cfg.firebase,null);
 assert.equal(boot('#cueplay=not-a-valid-key').cfg.firebase,null);
});
test('the host pilot link is scrubbed and the device keeps the grant across app views',()=>{
 state.clear();const s=boot('#cueplay='+gate);
 assert.equal(s.redirect,'/index.html?train=1');
 assert.equal(s.cfg.firebase.pilot,gate);assert.equal(boot('').cfg.firebase.pilot,gate);
 state.clear();assert.equal(boot('').cfg.firebase.pilot,gate);
 device.clear();assert.equal(boot('').cfg.firebase,null);
});
test('a short invite can activate the public guest route without a separate setup step',()=>{
 for(const fragment of ['#', '#invite=', '#together=']){
  state.clear();const s=boot(fragment+room+'.'+gate);
  assert.equal(s.cfg.firebase.pilot,gate);
  assert.equal(s.redirect,undefined);
  assert.equal(boot('').cfg.firebase.pilot,gate);
 }
 state.clear();device.clear();
});
