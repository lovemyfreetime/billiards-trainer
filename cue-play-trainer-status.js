/* Visible only during Cue Play. Only public session metadata crosses app tabs. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BilliardsCuePlayStatus=api;})(globalThis,function(root){'use strict';
const KEY='billiards-cue-play-active-v1',LIFE=30000,owner=Math.random().toString(36).slice(2)+Date.now();
let trainer=null,play=null,render=null,last='',wrote=0;
const tidy=(x,fallback='')=>typeof x==='string'&&x.trim()?x.trim().slice(0,64):fallback;
function trainerState(data){
 const s=data?.state;
 if(!s||!data.mine||s.phase==='ended'||s.phase==='waiting'&&s.seats.length<2)return null;
 const player=s.seats.find(p=>p.id===s.turn),self=player?.id===data.id;
 const waiting=s.phase==='waiting',reconnecting=!waiting&&!data.quorum;
 if(s.mode==='lesson'){
  const coach=s.chair===data.id,other=s.seats.find(p=>p.id!==s.chair);
  const control=reconnecting?{label:'Reconnect',retry:true}:coach&&other&&!waiting&&s.phase==='playing'
   ?{target:s.turn===s.chair?other.id:s.chair,label:s.turn===s.chair?'Pass Control':'Take Control',disabled:!!data.shot}:null;
  return {kind:'lesson',title:'Lesson · '+(coach?'Instructor':'Student'),turn:waiting?'Getting ready':reconnecting?'Reconnecting…':s.phase==='paused'?'Paused':self?'You have control':tidy(player?.name,'Instructor')+' has control',control};
 }
 return {kind:'match',title:'Match',turn:waiting?'Getting ready':reconnecting?'Reconnecting…':s.phase==='paused'?'Paused':self?'Your shot':tidy(player?.name,'Player')+' to shoot',control:reconnecting?{label:'Reconnect',retry:true}:null};
}
function playState(x){
 if(!x?.name||x.result)return null;
 const turn=x.players?.[x.active];
 return {kind:'play',title:tidy(x.name,'Billiards Play'),turn:x.paused?'Paused':x.active===x.you?'Your turn':tidy(turn?.name,'Player')+' is up'};
}
function readPlay(now=Date.now()){
 try{
  const x=JSON.parse(root.localStorage.getItem(KEY)||'null');
  return x&&x.until>now&&x.until-now<=LIFE&&x.status?.kind==='play'?{kind:'play',title:tidy(x.status.title,'Billiards Play'),turn:tidy(x.status.turn)}:null;
 }catch{return null;}
}
function setPlay(view){
 const next=playState(view);play=next;
 const json=JSON.stringify(next),now=Date.now();
 if(next&&json===last&&now-wrote<3500)return;
 last=json;wrote=now;
 try{
  if(next)root.localStorage.setItem(KEY,JSON.stringify({owner,until:now+LIFE,status:next}));
  else if(JSON.parse(root.localStorage.getItem(KEY)||'null')?.owner===owner)root.localStorage.removeItem(KEY);
 }catch{}
 render?.();
}
function setTrainer(view){trainer=trainerState(view);render?.();}
function mount({takeControl,reconnect}={}){
 if(render||!root.document?.body)return;
 const d=root.document,el=(tag,klass)=>{const n=d.createElement(tag);n.className=klass;return n;};
 const box=el('aside','cue-play-session'),info=el('span','cue-play-session-info'),brand=el('strong','cue-play-session-brand');
 const details=el('span','cue-play-session-details'),control=el('button','cue-play-session-control');
 brand.textContent='Cue Play';control.type='button';box.hidden=true;box.setAttribute('aria-label','Active Cue Play session');details.setAttribute('role','status');
 info.append(brand,details);box.append(info,control);d.body.append(box);
 let projected,raf=0,markObserver;
 function resize(){
  if(box.hidden)return;
  const toolbar=d.getElementById('workspaceTools'),bar=toolbar?.getBoundingClientRect(),actions=d.getElementById('workspaceTopActions');
  const rect=e=>{if(!e||getComputedStyle(e).visibility==='hidden')return null;const r=e.getBoundingClientRect();return r.width&&r.height?r:null;};
  const title=rect(d.getElementById('cue-chat-trainer-wordmark'));
  const right=Math.min(innerWidth-8,(rect(actions)?.left??innerWidth)-8);
  const leftEdge=Math.max(8,...[...(toolbar?.children||[])].filter(el=>el!==actions).map(el=>rect(el)).filter(r=>r&&r.top<(bar?.bottom||80)&&r.right<=right).map(r=>r.right+8));
  const titleEdge=title&&bar&&title.top<bar.bottom&&title.right>=leftEdge?title.right+8:0;
  const beside=titleEdge&&right-titleEdge>=150;
  const end=!beside&&title&&title.left>leftEdge+120?Math.min(right,title.left-8):right;
  const start=beside?titleEdge:leftEdge,width=Math.floor(end-start),inRow=!!bar?.height&&width>=118;
  const limit=Math.max(105,inRow?width:Math.min(innerWidth-16,300));
  const max=limit+'px';if(box.style.getPropertyValue('--cue-status-width')!==max)box.style.setProperty('--cue-status-width',max);
  box.toggleAttribute('data-compact',limit<270);
  const x=inRow?(beside?start:start+(width-box.offsetWidth)/2):Math.max(8,(innerWidth-box.offsetWidth)/2);
  const y=inRow?bar.top+(bar.height-box.offsetHeight)/2:Math.max(bar?.bottom||0,8)+3;
  const left=Math.max(8,Math.min(innerWidth-box.offsetWidth-8,x))+'px',top=Math.max(4,y)+'px';
  if(box.style.left!==left)box.style.left=left;
  if(box.style.top!==top)box.style.top=top;
  box.dataset.position=inRow?(beside?'beside-title':'in-toolbar'):'below-toolbar';
 }
 function soon(){if(!raf)raf=root.requestAnimationFrame(()=>{raf=0;resize();});}
 function update(){
  projected=trainer||play||readPlay();
  box.hidden=!projected;
  if(!projected)return;
  const lens=d.body.classList.contains('table-3d')?'3D':'2D';
  const ctx=[lens,projected.title,projected.turn].filter(Boolean).join(' · ');
  if(details.textContent!==ctx){details.textContent=ctx;details.title=ctx;}
  box.dataset.kind=projected.kind;box.dataset.view=lens;
  const action=projected.control;
  control.hidden=!action;
  if(action){control.textContent=action.label;control.disabled=!!action.disabled;}
  soon();
 }
 control.onclick=()=>{const action=projected?.control;if(action&&!control.disabled){if(action.retry)reconnect?.();else takeControl?.(action.target);}};
 render=update;
 const observer=new MutationObserver(update);
 observer.observe(d.body,{attributes:true,attributeFilter:['class']});
 const observeMark=()=>{
  const mark=d.getElementById('cue-chat-trainer-wordmark');
  if(mark){markObserver=new MutationObserver(soon);markObserver.observe(mark,{attributes:true,attributeFilter:['style']});}
  update();
 };
 if(d.readyState==='loading')root.addEventListener('DOMContentLoaded',observeMark,{once:true});else observeMark();
 const storage=e=>{if(e.key===KEY)update();};
 root.addEventListener('storage',storage);root.addEventListener('resize',soon);
 const clock=root.setInterval(update,3500);
 root.addEventListener('pagehide',()=>{root.clearInterval(clock);observer.disconnect();markObserver?.disconnect();root.removeEventListener('storage',storage);root.removeEventListener('resize',soon);},{once:true});
 update();
}
return {trainerState,playState,mount,setPlay,setTrainer,readPlay};
});
