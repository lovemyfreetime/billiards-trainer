/* Direct Cue Play sharing and a bounded match fallback for photos and layouts. */
(function(root){'use strict';
const C=root.BilliardsTogether,U=root.BilliardsLiveUI;
const channelLabel='cue-play-files-v1',chunkSize=16*1024,maxBytes=64*1024*1024;
const layoutType='application/vnd.billiards.layout+json',maxLayout=128*1024,titleText='Photos, videos and layouts';
const extensions={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',mp4:'video/mp4',webm:'video/webm',mov:'video/quicktime',m4v:'video/mp4'};
const types=new Set(Object.values(extensions));
const cleanName=value=>String(value||'Shared media').replace(/[\\/\u0000-\u001f\u007f]/g,'_').slice(0,130);
const validId=id=>typeof id==='string'&&/^[\w-]{1,80}$/.test(id);
const mediaType=file=>{
 if(file.type===layoutType||file.type==='application/json'||/\.json$/i.test(String(file.name)))return layoutType;
 const guessed=extensions[String(file.name).split('.').pop().toLowerCase()];
 return types.has(file.type)?file.type:types.has(guessed)&&(!file.type||file.type==='application/octet-stream')?guessed:null;
};
const mediaSize=(n,kind)=>Number.isSafeInteger(n)&&n>0&&n<=(kind===layoutType?maxLayout:maxBytes);
function layoutFile(layout){
 const api=root.BilliardsLayoutFiles;
 const file=api.create(layout);
 const name=(root.BilliardsLayoutSharing?.filename(file)||cleanName(file.name)+'.billiards.json');
 return new root.File([JSON.stringify(file)],name,{type:layoutType});
}
async function readLayout(blob){
 if(blob.size>maxLayout||!root.BilliardsLayoutFiles)throw Error('Unsupported table file.');
 const parsed=root.BilliardsLayoutFiles.parse(await blob.text());
 return root.BilliardsLayoutFiles.create(parsed.layout);
}

function wire(channel,{asset=()=>{},status=()=>{},message=()=>{},ready=()=>{},makeId=()=>C.random(),busy=()=>false,usable=()=>true,wait=ms=>new Promise(r=>setTimeout(r,ms))}={}){
 let incoming=null,outgoing=null,closed=false,preparing=false;
 channel.binaryType='arraybuffer';
 const open=()=>!closed&&channel.readyState==='open';
 const post=value=>{
  if(!open())return false;
  try{channel.send(JSON.stringify(value));return true;}catch{return false;}
 };
 function end(){
  if(closed)return;
  closed=true;
  if(incoming)status('received','Connection dropped. Ask for the file again.');
  if(outgoing){message({t:'asset-failed',id:outgoing.id});status('sent','The direct transfer stopped. Try Send again.');}
  incoming=outgoing=null;ready();
 }
 function cancel(){
  if(!outgoing)return;
  const {id}=outgoing;outgoing=null;post({t:'cancel',id});message({t:'asset-failed',id});status('sent','Transfer canceled.');ready();
 }
 function receive({data}){
  if(closed)return;
  if(typeof data!=='string'){
   if(!incoming||Object.prototype.toString.call(data)!=='[object ArrayBuffer]')return;
   const n=data.byteLength;
   if(!n||n>chunkSize||incoming.bytes+n>incoming.size){
    post({t:'reject',id:incoming.id});incoming=null;status('received','The transfer could not be read.');return;
   }
   incoming.parts.push(data);incoming.bytes+=n;
   const percent=Math.floor(incoming.bytes*100/incoming.size);
   if(percent-incoming.percent>=5){incoming.percent=percent;status('received','Receiving '+incoming.name+' · '+percent+'%');}
   return;
  }
  if(data.length>2048)return;
  let m;try{m=JSON.parse(data);}catch{return;}
  if(!validId(m?.id))return;
  if(m.t==='file'){
   if(incoming||!(types.has(m.kind)||m.kind===layoutType&&root.BilliardsLayoutFiles)||!mediaSize(m.size,m.kind)){post({t:'reject',id:m.id});return;}
   incoming={id:m.id,name:cleanName(m.name),kind:m.kind,size:m.size,parts:[],bytes:0,percent:0};
   status('received','Receiving '+incoming.name+'…');
  }else if(m.t==='end'&&incoming?.id===m.id){
   const item=incoming;incoming=null;
   if(item.bytes!==item.size){post({t:'reject',id:item.id});status('received','The file did not arrive in full.');return;}
   const blob=new root.Blob(item.parts,{type:item.kind});
   const deliver=layout=>{
    if(!open())return;
    asset({id:item.id,name:item.name,blob,layout,outgoing:false,isReady:true});
    post({t:'ack',id:item.id});status('received','Received '+item.name+'.');
   };
   if(item.kind===layoutType)void readLayout(blob).then(deliver,()=>{
    post({t:'reject',id:item.id});status('received','This is not a valid Billiards Trainer layout.');
   });else deliver(null);
  }else if(m.t==='ack'&&outgoing?.id===m.id&&outgoing.finished){
   const item=outgoing;outgoing=null;status('sent','Sent '+item.name+'.');ready();
   message({t:'asset-ready',id:m.id});
  }else if(m.t==='cancel'&&incoming?.id===m.id){
   incoming=null;status('received','The sender canceled the transfer.');
  }else if(m.t==='reject'&&outgoing?.id===m.id){
   outgoing=null;message({t:'asset-failed',id:m.id});status('sent','The other player could not receive this file.');ready();
  }else if(m.t==='playback'||m.t==='take')message(m);
 }
 async function sendFile(file){
  if(!open()||!usable()||outgoing||preparing)return false;
  const kind=mediaType(file);
  if(!kind||!mediaSize(file.size,kind)){status('sent','Choose a supported photo, clip or Billiards Trainer table layout.');return false;}
  let layout=null;
  if(kind===layoutType){
   preparing=true;ready();
   try{layout=await readLayout(file);file=layoutFile(layout.layout);}
   catch{status('sent','Choose a valid Billiards Trainer layout file.');return false;}
   finally{preparing=false;ready();}
   if(!open()||!mediaSize(file.size,kind))return false;
  }
  const item={id:makeId(),kind,name:cleanName(file.name),finished:false};outgoing=item;
  if(!post({t:'file',id:item.id,kind,name:item.name,size:file.size})){outgoing=null;status('sent','Could not start the transfer.');return false;}
  // The sender can watch the local copy while bytes are still on the way.
  const blob=file.type===kind?file:file.slice(0,file.size,kind);
  asset({id:item.id,name:item.name,blob,layout,outgoing:true,isReady:false});
  status('sent','Sending '+item.name+'…');ready();
  let percent=0;
  const active=()=>open()&&outgoing===item;
  try{
   for(let offset=0;offset<file.size;offset+=chunkSize){
    while(active()&&channel.bufferedAmount>chunkSize*2)await wait(40);
    if(!active())return false;
    const buf=await file.slice(offset,offset+chunkSize).arrayBuffer();
    if(!active())return false;
    channel.send(buf);
    const next=Math.floor((offset+buf.byteLength)*100/file.size);
    if(next-percent>=5){status('sent','Sending '+item.name+' · '+next+'%');percent=next;}
    if(offset+buf.byteLength<file.size)await wait(busy()?100:25);
   }
   if(!active())return false;
   item.finished=true;
   if(!post({t:'end',id:item.id}))throw new Error('Send ended');
   return true;
  }catch{
   if(outgoing===item){outgoing=null;post({t:'cancel',id:item.id});message({t:'asset-failed',id:item.id});status('sent','Transfer stopped. Try sending it again.');ready();}
   return false;
  }
 }
 channel.addEventListener('message',receive);channel.addEventListener('open',ready);channel.addEventListener('close',end);
 channel.addEventListener('error',end);
 return {sendFile,post,cancel,canSend:()=>open()&&usable()&&!outgoing&&!preparing,isOpen:()=>open()&&usable(),
  sending:()=>!!outgoing||preparing,close(){end();channel.close();}};
}

const matchPhotoLimit=256*1024;
const matchKind=kind=>kind===layoutType||types.has(kind)&&kind.startsWith('image/');
const matchSize=(size,kind)=>matchKind(kind)&&Number.isSafeInteger(size)&&size>0&&size<=(kind===layoutType?maxLayout:matchPhotoLimit);
async function compactPhoto(file){
 const image=await root.createImageBitmap(file);
 try{
  const canvas=root.document.createElement('canvas');
  let scale=Math.min(1,1440/Math.max(image.width,image.height));
  for(let pass=0;pass<5;pass++,scale*=.72){
   canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
   const ctx=canvas.getContext('2d',{alpha:false});
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.drawImage(image,0,0,canvas.width,canvas.height);
   for(const quality of [.84,.66]){
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
    if(blob&&blob.size<=matchPhotoLimit)return new root.File([blob],file.name.replace(/\.[^.]*$/,'')+'.jpg',{type:'image/jpeg'});
   }
  }
 }finally{image.close();}
 throw Error('Photo could not be reduced for the match connection.');
}
// The match path is best-effort. Acknowledge each bounded piece so a lost
// room event cannot silently damage a file or report an incomplete send.
function matchWire(send,{asset=()=>{},status=()=>{},ready=()=>{},makeId=()=>C.random(),compact=compactPhoto,timeout=4500}={}){
 let incoming=null,outgoing=null,closed=false;
 const finished=new Map();
 const emit=(packet,retry=false)=>Promise.resolve().then(()=>send(packet,retry)).catch(()=>false);
 const clear=item=>{if(item?.done)item.done(false);};
 function cancel(){
  if(!outgoing)return;
  const item=outgoing;outgoing=null;clear(item);void emit({t:'cancel',id:item.id},true);
  status('sent','Transfer canceled.');ready();
 }
 function piece(item,frame){
  return new Promise(resolve=>{
   let tries=0,timer;
   const done=ok=>{clearTimeout(timer);item.done=null;resolve(ok);};
   item.part=frame.i;item.done=done;
   const attempt=()=>{
    if(closed||outgoing!==item||tries===3){done(false);return;}
    const retry=tries++>0;
    timer=setTimeout(attempt,timeout);void emit(frame,retry);
   };
   attempt();
  });
 }
 async function sendFile(file){
  if(closed||outgoing)return false;
  let kind=mediaType(file);
  if(!matchKind(kind)||!mediaSize(file.size,kind)){
   status('sent',kind?.startsWith('video/')?'Video clips need the direct call connection.':'Choose a supported photo or Trainer layout.');return false;
  }
  const item={id:makeId()};outgoing=item;ready();
  let layout=null;
  try{
   if(kind===layoutType){layout=await readLayout(file);file=layoutFile(layout.layout);}
   else if(file.size>matchPhotoLimit){
    status('sent','Sizing the photo for the match connection…');file=await compact(file);kind=mediaType(file);
   }
   if(closed||outgoing!==item)return false;
   if(!matchSize(file.size,kind))throw Error('File too large');
   const name=cleanName(file.name),blob=file.type===kind?file:file.slice(0,file.size,kind);
   const parts=Math.ceil(file.size/chunkSize);
   for(let i=0;i<parts;i++){
    const bytes=new Uint8Array(await file.slice(i*chunkSize,(i+1)*chunkSize).arrayBuffer());
    if(closed||outgoing!==item)return false;
    status('sent','Sending '+name+' via the match · '+Math.floor(i*100/parts)+'%');
    const ok=await piece(item,{t:'part',id:item.id,kind,name,size:file.size,i,b:root.btoa(String.fromCharCode(...bytes))});
    if(closed||outgoing!==item)return false;
    if(!ok)throw Error('No acknowledgment');
   }
   asset({id:item.id,name,blob,layout,outgoing:true,isReady:true});
   status('sent','Sent '+name+'.');return true;
  }catch{
   if(!closed&&outgoing===item){
    void emit({t:'cancel',id:item.id},true);
    status('sent','Could not send through the match connection. Try again.');
   }
   return false;
  }finally{if(outgoing===item){outgoing=null;ready();}}
 }
 async function receive(m){
  if(closed||!validId(m?.id))return;
  if(m.t==='ack'||m.t==='reject'){
   if(m.id===outgoing?.id&&m.i===outgoing.part)outgoing.done?.(m.t==='ack');
   return;
  }
  if(m.t==='cancel'){if(incoming?.id===m.id)incoming=null;return;}
  if(m.t!=='part'||!matchSize(m.size,m.kind)||!Number.isSafeInteger(m.i)||m.i<0||
     m.i>=Math.ceil(m.size/chunkSize)||typeof m.name!=='string'||m.name.length>130||
     typeof m.b!=='string'||m.b.length!==4*Math.ceil(Math.min(chunkSize,m.size-m.i*chunkSize)/3)||!/^[A-Za-z0-9+/]+={0,2}$/.test(m.b))return;
  const ack=(retry=false)=>void emit({t:'ack',id:m.id,i:m.i},retry);
  if(finished.has(m.id)){if(m.i<=finished.get(m.id))ack(true);return;}
  if(incoming&&Date.now()-incoming.at>20000)incoming=null;
  if(!incoming){
   if(m.i!==0)return;
   incoming={id:m.id,name:cleanName(m.name),size:m.size,kind:m.kind,parts:[],at:Date.now(),validating:false};
  }
  const item=incoming;
  if(item.id!==m.id||item.size!==m.size||item.kind!==m.kind||item.name!==cleanName(m.name))return;
  if(item.validating)return;
  if(m.i<item.parts.length){ack(true);return;}
  if(m.i!==item.parts.length)return;
  let bytes;
  try{bytes=Uint8Array.from(root.atob(m.b),c=>c.charCodeAt(0));}catch{return;}
  if(bytes.length!==Math.min(chunkSize,m.size-m.i*chunkSize))return;
  item.parts.push(bytes);item.at=Date.now();
  const total=Math.ceil(m.size/chunkSize);
  if(item.parts.length<total){
   status('received','Receiving '+item.name+' · '+Math.floor(item.parts.length*100/total)+'%');ack();return;
  }
  item.validating=true;
  const blob=new root.Blob(item.parts,{type:item.kind});
  let layout=null;
  try{if(item.kind===layoutType)layout=await readLayout(blob);}
  catch{
   if(incoming===item){incoming=null;void emit({t:'reject',id:m.id,i:m.i},true);status('received','This is not a valid Trainer layout.');}
   return;
  }
  if(closed||incoming!==item)return;
  incoming=null;finished.set(m.id,m.i);
  if(finished.size>8)finished.delete(finished.keys().next().value);
  asset({id:item.id,name:item.name,blob,layout,outgoing:false,isReady:true});
  status('received','Received '+item.name+'.');ack();
 }
 return {sendFile,receive,cancel,sending:()=>!!outgoing,isOpen:()=>!closed,canSend:()=>!closed&&!outgoing,
  close(){if(closed)return;closed=true;clear(outgoing);incoming=outgoing=null;ready();}};
}

function playback(outgoing){
 let mine=outgoing,independent=false,epoch=0,latest=null;
 return {
  mine:()=>mine,independent:()=>independent,latest:()=>latest,
  setIndependent:value=>{independent=value;},
  take(send=()=>true){
   if(mine)return null;
   const command={t:'take',epoch:epoch+1};if(!send(command))return null;
   mine=true;independent=false;latest=null;epoch++;return command;
  },
  change(at,playing){return mine&&!independent&&Number.isFinite(at)?{t:'playback',epoch,at,playing}:null;},
  accept(m){
   if(m.t==='take'&&mine&&m.epoch===epoch+1){epoch=m.epoch;mine=false;latest=null;return true;}
   if(m.t==='playback'&&!mine&&m.epoch===epoch&&Number.isFinite(m.at)&&m.at>=0&&m.at<=7*24*3600&&typeof m.playing==='boolean'){
    latest=m;return true;
   }
   return false;
  }
 };
}
function create({seat,busy,fullscreen,dismiss,layout}){
 const peers=new Map(),matchPeers=new Map(),cards=new Map(),progress=new Map();
 let ui;
 function route(peer,file){
  const direct=peers.get(peer),match=matchPeers.get(peer);
  if(direct?.sending()||match?.sending())return null;
  if(direct?.isOpen())return direct;
  return match?.isOpen()&&(!file||matchKind(mediaType(file)))?match:null;
 }
 function paint(){
  if(!ui)return;
  const before=ui.target.value,online=[...new Set([...peers.keys(),...matchPeers.keys()])]
   .filter(peer=>peers.get(peer)?.isOpen()||matchPeers.get(peer)?.isOpen());
  const idList=JSON.stringify(online.map(peer=>[peer,seat(peer)]));
  if(ui.target.dataset.peers!==idList){
   ui.target.dataset.peers=idList;
   ui.target.replaceChildren(...online.map(id=>{const o=U.node('option',seat(id));o.value=id;return o;}));
   if(online.includes(before))ui.target.value=before;
  }
  ui.targetLabel.hidden=online.length<2;
  const peer=ui.target.value,file=ui.pick.files?.[0];
  ui.send.disabled=!file||!route(peer,file)?.canSend();
  ui.table.hidden=!layout?.()||!root.BilliardsLayoutFiles;
  ui.table.disabled=!route(peer)?.canSend();
  ui.cancel.hidden=![...peers.values(),...matchPeers.values()].some(p=>p.sending());
  ui.status.textContent=[...progress.values()].filter(Boolean).join(' ');
  const direct=peers.get(peer)?.isOpen(),alternate=matchPeers.get(peer)?.isOpen();
  ui.wait.hidden=!!direct;
  ui.wait.textContent=alternate?
   'Photos and layouts can send through the match connection. Large photos are resized. Video clips need a direct call.':
   'Waiting for a file connection. Both players need to join the call on the updated app.';
 }
 function clearCard(item){
  if(!item)return;
  if(item.media)dismiss?.(item.media);
  if(item.model){item.media.pause();item.media.removeAttribute('src');}
  item.box.remove();if(item.url)root.URL.revokeObjectURL(item.url);
 }
 function view(item){
  if(!item.model)return;
  const {model,media}=item,playingHere=model.mine()||model.independent();
  media.controls=playingHere;media.hidden=!item.opened;
  item.open.hidden=item.opened;
  item.take.hidden=!item.ready||model.mine();
  item.independent.hidden=!item.ready;
  item.independent.textContent=model.independent()?'Follow shared playback':'Play independently';
  item.mode.textContent=item.failed?'Only on this device':!item.ready?'Sharing the clip…':model.independent()?'Playing independently':model.mine()?'You control both players’ playback':'Following '+seat(item.peer);
  item.expand.hidden=!item.opened;
 }
 function apply(item){
  const state=item.model.latest(),media=item.media;
  if(!state||!item.opened||item.model.independent()||media.readyState<1)return;
  const at=Number.isFinite(media.duration)?Math.min(media.duration,state.at):state.at;
  if(Math.abs(media.currentTime-at)>.45)media.currentTime=at;
  if(!state.playing){media.pause();return;}
  if(media.paused)void media.play().then(()=>{item.allow.hidden=true;},()=>{item.allow.hidden=false;});
 }
 function sendPlayback(item){
  if(!item.ready)return;
  const m=item.model.change(item.media.currentTime,!item.media.paused&&!item.media.ended);
  if(m)peers.get(item.peer)?.post({...m,id:item.id});
 }
 function addAsset(peer,data){
  if(!ui)return;
  const direction=data.outgoing?'sent':'received',video=data.blob.type.startsWith('video/');
  if(data.layout){
   const box=U.node('section','','cue-media-shared-card');
   const title=U.node('strong',(data.outgoing?'Table layout for ':'Table layout from ')+seat(peer)+' · '+data.layout.name);
   const positions=data.layout.layout.balls.filter(b=>!b.marker).length;
   const feedback=U.node('p',positions+(positions===1?' ball position':' ball positions'),'cue-media-shared-mode');
   box.append(title,feedback);
   if(!data.outgoing){
    const save=U.button('Save table layout',async()=>{
     save.disabled=true;
     try{
      if(root.BilliardsSavedFiles?.remember){
       const stem=data.name.replace(/\.billiards\.json$/i,'');
       await root.BilliardsSavedFiles.remember(data.layout,stem+'-'+data.id.slice(0,8)+'.billiards.json');
       feedback.textContent='Saved under Saved Files on This Device.';
      }else{
       root.BilliardsLayoutSharing.download(data.layout);
       feedback.textContent='Layout saved as a Trainer file.';
      }
     }catch{feedback.textContent='The layout could not be saved. Try again.';save.disabled=false;}
    });
    box.append(save);
    if(ui.body.hidden)ui.heading.textContent=titleText+' · New';
   }
   const key='layout-'+direction;
   clearCard(cards.get(key));cards.set(key,{id:data.id,peer,box});ui.assets.append(box);return;
  }
  clearCard(cards.get(direction));
  const box=U.node('section','','cue-media-shared-card'),media=U.node(video?'video':'img'),url=root.URL.createObjectURL(data.blob);
  const title=U.node('strong',(data.outgoing?'Sent to ':'From ')+seat(peer)+' · '+data.name);
  const expand=U.button('Full screen',()=>fullscreen(media,data.name));
  media.src=url;
  const item={id:data.id,peer,url,box,media,expand,ready:data.isReady,opened:data.outgoing||!video};
  box.append(title,media);
  if(video){
   media.playsInline=true;media.preload='metadata';item.model=playback(data.outgoing);
   item.mode=U.node('p','','cue-media-shared-mode');
   item.open=U.button('Open video',()=>{item.opened=true;view(item);apply(item);});
   item.take=U.button('Take playback control',()=>{
    const conn=peers.get(peer);
    if(!conn?.isOpen()||item.model.mine())return;
    if(!item.model.take(m=>conn.post({...m,id:item.id})))return;
    item.opened=true;item.allow.hidden=true;
    view(item);sendPlayback(item);
   });
   item.independent=U.button('Play independently',()=>{
    item.model.setIndependent(!item.model.independent());item.opened=true;item.allow.hidden=true;
    view(item);if(item.model.mine())sendPlayback(item);else apply(item);
   });
   item.allow=U.button('Enable video playback',()=>{item.allow.hidden=true;apply(item);});item.allow.hidden=true;
   const actions=U.node('div','','cue-media-shared-actions');
   actions.append(item.open,item.take,item.independent,item.allow,expand);
   box.append(item.mode,actions);
   for(const event of ['play','pause','seeked','ended'])media.addEventListener(event,()=>sendPlayback(item));
   media.addEventListener('loadedmetadata',()=>apply(item));
   let last=0;
   media.addEventListener('timeupdate',()=>{const now=Date.now();if(now-last>=1000){last=now;sendPlayback(item);}});
   view(item);
  }else{media.alt=data.name;box.append(expand);}
  cards.set(direction,item);ui.assets.append(box);
  if(!data.outgoing&&ui.body.hidden)ui.heading.textContent=titleText+' · New';
 }
 function onMessage(peer,m){
  const item=[...cards.values()].find(x=>x.id===m.id&&x.peer===peer&&x.model);
  if(!item)return;
  if(m.t==='asset-ready'){item.ready=true;view(item);sendPlayback(item);}
  else if(m.t==='asset-failed'){item.failed=true;view(item);}
  else if(item.model.accept(m)){view(item);apply(item);}
 }
 function closePeer(peer){
  const old=peers.get(peer);if(!old)return;peers.delete(peer);old.close();paint();
 }
 function bind(peer,channel,usable){
  closePeer(peer);
  peers.set(peer,wire(channel,{asset:data=>addAsset(peer,data),busy,usable,ready:paint,message:m=>onMessage(peer,m),
   status:(dir,msg)=>{progress.set(peer+':'+dir,msg);paint();}}));
  paint();
 }
 function closeMatch(peer){
  const old=matchPeers.get(peer);if(!old)return;
  matchPeers.delete(peer);old.close();paint();
 }
 function bindMatch(peer,send){
  closeMatch(peer);
  const wire=matchWire(send,{asset:data=>addAsset(peer,data),ready:paint,status:(dir,msg)=>{progress.set(peer+':'+dir,msg);paint();}});
  matchPeers.set(peer,wire);paint();return wire;
 }
 function mount(container){
  const d=U.node('section','','cue-media-share'),body=U.node('div','','cue-media-share-body'),pick=U.node('input');
  body.hidden=true;
  const heading=U.button(titleText,()=>{
   body.hidden=!body.hidden;heading.setAttribute('aria-expanded',String(!body.hidden));heading.textContent=titleText;
  });
  heading.className='cue-media-share-toggle';heading.setAttribute('aria-expanded','false');
  const targetLabel=U.node('label','Send to'),target=U.node('select');
  pick.type='file';pick.accept=[...types,'.billiards.json','.json'].join(',');pick.setAttribute('aria-label','Photo, video or table layout to share');
  targetLabel.append(target);
  const send=U.button('Send file',()=>{const file=pick.files?.[0],link=route(target.value,file);if(link&&file)void link.sendFile(file);});
  const table=U.button('Send current table layout',()=>{
   const selected=route(target.value),saved=layout?.();
   if(!selected||!saved)return;
   try{void selected.sendFile(layoutFile(saved));}
   catch{status.textContent='The current table layout could not be shared.';}
  });
  const cancel=U.button('Cancel transfer',()=>{for(const link of [...peers.values(),...matchPeers.values()])link.cancel();});
  const wait=U.node('p','','cue-media-share-status');
  const status=U.node('p','','cue-media-share-status'),assets=U.node('div','','cue-media-shared-assets');
  status.setAttribute('role','status');
  body.append(targetLabel,pick,send,table,cancel,U.node('p','Photos and clips up to 64 MB, or a Trainer layout file.','cue-media-share-status'),wait,status,assets);
  d.append(heading,body);container.append(d);
  ui={d,body,heading,pick,target,targetLabel,send,table,cancel,wait,status,assets};
  pick.addEventListener('change',paint);target.addEventListener('change',paint);
  paint();
 }
 function reset(){
  for(const p of [...peers.keys()])closePeer(p);
  for(const p of [...matchPeers.keys()])closeMatch(p);
  for(const item of cards.values())clearCard(item);
  cards.clear();progress.clear();
  if(ui){ui.pick.value='';ui.body.hidden=true;ui.heading.textContent=titleText;ui.heading.setAttribute('aria-expanded','false');paint();}
 }
 function active(value){if(ui){ui.d.hidden=!value;if(value)paint();}}
 return {mount,active,reset,bind,closePeer,bindMatch,closeMatch};
}
root.BilliardsCueFiles={channelLabel,create,wire,matchWire,playback};
})(globalThis);
