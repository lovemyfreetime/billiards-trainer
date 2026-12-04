/* Each invite is a different encrypted capability for one Play seat. */
(function(root){'use strict';
const C=root.BilliardsTogether,N=root.BilliardsTogetherNetwork;
const enabled=()=>N.enabled();
async function pair(o){
 const host=o.role==='host',made=host?await C.makeInvite('play',o.name,2,o.continued,o.game):null;
 const token=made?.token||o.token,key='bpt-seat-'+token,previous=C.load('sessionStorage',key);
 let member=previous?.member,owner=made?.manifest?JSON.parse(made.manifest.m).from:null,manifest=made?.manifest,accepted=false,up=false,now,last=0,timer;
 function status(s){
  if(s==='relay'||s==='direct'){if(up)return;up=true;}else up=false;
  o.status?.(s);
 }
 const read=()=>{if((host||accepted)&&hasPeer()&&Date.now()-last>7000)status('reconnecting');};
 const hasPeer=()=>host?member:owner;
 async function ask(){
  if(host)return;
  if(!manifest)await n.send('peek',{}, {cloud:true,both:true});
  else if(accepted)await n.send('seat-ask',{}, {to:owner,both:true});
 }
 const n=await N.open(token,{ready(){void ask().catch(()=>{});},async message(m){
  if(host){
   if(m.type==='peek'){await n.send('intro',{to:m.from,manifest},{to:m.from,both:true});return;}
   if(m.type==='seat-ask'){
    if(member&&member!==m.from){await n.send('seat-taken',{to:m.from},{to:m.from});return;}
    member=m.from;last=Date.now();C.store('sessionStorage',key,{member});
    await n.send('seat-ready',{to:member},{to:member,both:true});
    status('relay');o.message?.({kind:'hello'});return;
   }
   if(m.type==='seat-msg'&&m.from===member){last=Date.now();o.message?.(m.data);}
   return;
  }
  if(m.type==='intro'&&!manifest){
   const x=await C.validateInvite(token,m.manifest);
   if(x.mode!=='play')return;
   owner=x.from;manifest=m.manifest;o.preview?.(x);return;
  }
  if(m.from!==owner||!accepted)return;
  if(m.type==='seat-taken'){status('unavailable');o.taken?.();return;}
  if(m.type==='seat-ready'){last=Date.now();status('relay');return;}
  if(m.type==='seat-msg'){last=Date.now();status('relay');o.message?.(m.data);}
 }},{host,direct:true});
 return {token,start(){status(host?'waiting':'connecting');n.start();timer=setInterval(()=>{read();if(!host&&(!up||Date.now()-now>4300)){now=Date.now();void ask().catch(()=>{});}},2250);},
  accept(){accepted=true;now=last=Date.now();void ask().catch(()=>{});},connected:()=>up,
  reconnect(){n.reconnect();if(!host&&accepted)void ask().catch(()=>{});},
  send(data){const to=hasPeer();return to?n.send('seat-msg',{to,data},{to}):Promise.reject(Error('Waiting for player.'));},
  close(){clearInterval(timer);n.close();}
 };
}
root.BilliardsTogetherPlay={enabled,pair};
})(globalThis);
