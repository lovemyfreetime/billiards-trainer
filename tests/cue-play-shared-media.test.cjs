const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const context={Blob,File,btoa,atob,setTimeout,clearTimeout,BilliardsLayoutFiles:require('../trainer-layout-files.js')};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../cue-play-shared-media.js'),'utf8'),context);
const {wire,matchWire,playback}=context.BilliardsCueFiles;
const settle=()=>new Promise(resolve=>setImmediate(resolve));

function pair(){
 class Channel{
  constructor(){this.readyState='open';this.bufferedAmount=0;this.messages=[];this.events=new Map();}
  addEventListener(name,fn){this.events.set(name,fn);}
  send(data){
   if(this.readyState!=='open')throw new Error('closed');
   this.messages.push(data);queueMicrotask(()=>this.peer.events.get('message')?.({data}));
  }
  close(){this.readyState='closed';this.events.get('close')?.();}
 }
 const a=new Channel(),b=new Channel();a.peer=b;b.peer=a;return [a,b];
}
test('photos and videos arrive byte for byte in both directions over bounded, paced packets',async()=>{
 const [a,b]=pair(),first=[],second=[],waits=[],aMsg=[],bMsg=[];
 const aw=wire(a,{asset:x=>first.push(x),makeId:()=>'video',message:x=>aMsg.push(x),busy:()=>true,wait:async ms=>{waits.push(ms);}});
 const bw=wire(b,{asset:x=>second.push(x),makeId:()=>'photo',message:x=>bMsg.push(x),wait:async()=>{}});
 try{
  const bytes=Uint8Array.from({length:40000},(_,i)=>i%251);
  const video=new File([bytes],'bank shot.mp4',{type:'video/mp4'}),photo=new File([bytes.slice(0,35000)],'rack.png',{type:'image/png'});
  assert.deepEqual(await Promise.all([aw.sendFile(video),bw.sendFile(photo)]),[true,true]);
  await settle();
  const receivedVideo=second.find(x=>!x.outgoing),receivedPhoto=first.find(x=>!x.outgoing);
  assert.equal(receivedVideo.name,video.name);assert.equal(receivedVideo.blob.type,video.type);
  assert.deepEqual(new Uint8Array(await receivedVideo.blob.arrayBuffer()),bytes);
  assert.equal(receivedPhoto.blob.type,photo.type);
  assert.deepEqual(new Uint8Array(await receivedPhoto.blob.arrayBuffer()),bytes.slice(0,35000));
  assert.equal(aMsg[0].t,'asset-ready');assert.equal(bMsg[0].t,'asset-ready');
  assert.ok(a.messages.filter(x=>typeof x!=='string').every(x=>x.byteLength<=16*1024));
  assert.ok(waits.includes(100),'active mic or camera makes file chunks wait between sends');
  assert.ok(aw.canSend()&&bw.canSend());
 }finally{aw.close();bw.close();}
});
test('unsupported, truncated and oversized files are not opened and a canceled file is discarded',async()=>{
 const [a,b]=pair();const received=[],status=[];
 const aw=wire(a,{makeId:()=>'cancel-test',status:(side,s)=>status.push(s)});
 const bw=wire(b,{asset:x=>received.push(x)});
 try{
  assert.equal(await aw.sendFile(new File(['no'],'unsupported.svg',{type:'image/svg+xml'})),false);
  assert.equal(await aw.sendFile({size:65*1024*1024,type:'video/mp4',name:'large.mp4'}),false);
  a.send(JSON.stringify({t:'file',id:'short',name:'video.mp4',kind:'video/mp4',size:20}));
  a.send(new Uint8Array(2).buffer);
  a.send(JSON.stringify({t:'end',id:'short'}));
  await settle();assert.equal(received.length,0);
  const work=aw.sendFile(new File([new Uint8Array(54000)],'stop.mp4',{type:'video/mp4'}));
  aw.cancel();
  assert.equal(await work,false);
  await settle();
  assert.equal(received.length,0);assert.ok(status.includes('Transfer canceled.'));
  assert.ok(aw.canSend());
 }finally{aw.close();bw.close();}
});
test('table layouts arrive as validated Trainer files and invalid JSON never becomes a layout card',async()=>{
 const [a,b]=pair(),assets=[],status=[];
 const aw=wire(a,{makeId:()=>'layout',status:(side,s)=>status.push(s),wait:async()=>{}});
 const bw=wire(b,{asset:x=>assets.push(x)});
 try{
  assert.equal(await aw.sendFile(new File(['{"bad":true}'],'bad.json',{type:'application/json'})),false);
  assert.equal(assets.length,0);
  const layout={name:'Break practice',tableL:2.54,tableW:1.27,ballR:.028575,balls:[{id:0,x:.4,y:.6},{id:1,x:1.8,y:.4}]};
  const portable=context.BilliardsLayoutFiles.create(layout);
  assert.equal(await aw.sendFile(new File([JSON.stringify(portable)],'Practice.billiards.json',{type:'application/json'})),true);
  await settle();
  assert.equal(assets[0].layout.name,layout.name);
  assert.deepEqual(assets[0].layout.layout.balls.map(b=>[b.id,b.x,b.y]),layout.balls.map(b=>[b.id,b.x,b.y]));
  assert.equal(assets[0].blob.type,'application/vnd.billiards.layout+json');
  assert.ok(status.some(x=>/^Sent /.test(x)));
 }finally{aw.close();bw.close();}
});
test('sender leads by default, independent mode is local, and either player can accept takeover without stale commands',()=>{
 const sender=playback(true),receiver=playback(false);
 const first=sender.change(1.5,true);
 assert.equal(receiver.accept(first),true);
 assert.equal(receiver.latest().at,1.5);
 assert.equal(receiver.change(2,false),null);
 receiver.setIndependent(true);
 assert.equal(receiver.accept(sender.change(3,true)),true);
 assert.equal(receiver.latest().at,3,'store the latest position while playing independently');
 assert.equal(receiver.change(9,true),null,'independent playback never controls the sender');
 assert.equal(receiver.take(()=>false),null);
 assert.equal(receiver.mine(),false,'failed control message cannot give local control');
 const claim=receiver.take();
 assert.equal(sender.accept(claim),true);
 assert.equal(receiver.mine(),true);assert.equal(receiver.independent(),false);
 assert.equal(sender.mine(),false);
 assert.equal(sender.accept(receiver.change(8,false)),true);
 assert.equal(receiver.accept(first),false,'outdated sender updates are ignored');
 assert.equal(sender.accept(claim),false,'a repeated claim cannot change control');
 const returnControl=sender.take();
 assert.equal(receiver.accept(returnControl),true);
 assert.equal(receiver.accept(sender.change(17,true)),true);
});
test('the match file path retransmits lost pieces and acknowledgments, without duplicate or truncated delivery',async()=>{
 const got=[],routes=[];
 let a,b,missing=true,lostAck=true,i=0;
 a=matchWire((p,retry)=>{
  routes.push([p.t,p.i,retry]);if(p.t==='part'&&p.i===0&&missing){missing=false;return;}
  return b.receive(p);
 },{makeId:()=>String(++i),timeout:15});
 b=matchWire(p=>{
  if(p.t==='ack'&&p.i===2&&lostAck){lostAck=false;return;}
  return a.receive(p);
 },{asset:x=>got.push(x)});
 try{
  const bytes=Uint8Array.from({length:40000},(_,i)=>i%251);
  assert.equal(await a.sendFile(new File([bytes],'photo.jpg',{type:'image/jpeg'})),true);
  assert.equal(got.length,1);
  assert.deepEqual(new Uint8Array(await got[0].blob.arrayBuffer()),bytes);
  assert.ok(routes.some(([kind,part,retry])=>kind==='part'&&part===0&&retry));
  assert.ok(routes.some(([kind,part,retry])=>kind==='part'&&part===2&&retry));
  assert.equal(await a.sendFile(new File(['clip'],'clip.mp4',{type:'video/mp4'})),false);
  assert.equal(got.length,1);
 }finally{a.close();b.close();}
});
