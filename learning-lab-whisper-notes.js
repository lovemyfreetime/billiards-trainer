/* Learning Lab notes are saved on this device. Private notes use the two-seat lesson's sealed channel. */
(function(root){'use strict';
const C=root.BilliardsTogether,U=root.BilliardsLiveUI,d=root.document;
const AUDIO_LIMIT=110000,TEXT_LIMIT=3000,PART=6600,PARTS=24,mimeOK=s=>typeof s==='string'&&/^audio\/(webm|ogg|mp4|mpeg|wav|aac)(?:;|$)/i.test(s);
let db,panel,text,list,recordButton,dictateButton,saveButton,shareButton,status,sample,recorder,recognizer,draft,previewURL,request=0,starting=false,saving=false,sharing=false,unread=0;
const urls=[],pending=new Map(),incoming=new Map();
function database(){
 return db ||= new Promise((resolve,reject)=>{
  const r=root.indexedDB.open('billiards-learning-whisper-v1',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('notes',{keyPath:'id'});
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
 });
}
async function store(mode,operation){
 const databaseHandle=await database();
 return new Promise((resolve,reject)=>{
  const tx=databaseHandle.transaction('notes',mode),req=operation(tx.objectStore('notes'));
  tx.oncomplete=()=>resolve(req.result);tx.onabort=tx.onerror=()=>reject(tx.error||req.error);
 });
}
const partner=()=>root.BilliardsTogetherUI?.lessonPartner?.();
const send=(id,data)=>root.BilliardsTogetherUI?.sendLessonNote?.(id,data);
const publishUnread=()=>root.dispatchEvent(new CustomEvent('billiards:learning-note-count',{detail:unread}));
function say(t){if(status)status.textContent=t;}
function buttons(){
 if(!panel)return;
 const peer=partner(),filled=!!draft||!!text.value.trim(),working=starting||saving||sharing,busy=!!recorder||!!recognizer||working;
 recordButton.textContent=recorder?'Stop recording':'Record audio';recordButton.disabled=!!recognizer||working;
 dictateButton.textContent=recognizer?'Stop dictation':'Dictate text';dictateButton.disabled=!!recorder||working;
 saveButton.disabled=busy||!filled;
 shareButton.disabled=busy||!filled||!peer;
 shareButton.textContent=peer?'Send privately to '+peer.name:'Send to lesson partner';
}
function audio(blob){
 const e=U.node('audio');e.controls=true;e.preload='none';e.src=URL.createObjectURL(blob);urls.push(e.src);return e;
}
async function showSaved(){
 if(!list)return;
 try{
  const entries=await store('readonly',s=>s.getAll());
  for(const url of urls.splice(0))URL.revokeObjectURL(url);
  list.replaceChildren(...entries.sort((a,b)=>b.at-a.at).map(note=>{
   const item=U.node('article','','cue-learning-note');
   const heading=U.node('strong',note.sender?'From '+note.sender:'My note');
   const date=U.node('time',new Date(note.at).toLocaleString());date.dateTime=new Date(note.at).toISOString();
   item.append(heading,date);
   if(note.text)item.append(U.node('p',note.text));
   if(note.clip)item.append(audio(note.clip));
   item.append(U.button('Delete note',async()=>{try{await store('readwrite',s=>s.delete(note.id));await showSaved();}catch{say('Could not delete this note.');}}));
   return item;
  }));
  if(!entries.length)list.append(U.node('p','No saved notes yet.'));
 }catch{say('Notes cannot be saved in this browser profile.');}
}
function setDraft(blob){
 draft=blob;
 if(previewURL)URL.revokeObjectURL(previewURL);
 previewURL=blob?URL.createObjectURL(blob):'';
 sample.hidden=!blob;if(blob)sample.src=previewURL;else sample.removeAttribute('src');
 buttons();
}
const pauseCall=()=>root.BilliardsTogetherUI?.pauseMicForNote?.()||(()=>{});
async function record(){
 if(recorder){if(recorder.state==='recording')recorder.stop();return;}
 if(!root.MediaRecorder||!navigator.mediaDevices?.getUserMedia){say('This device does not offer audio recording here. You can still type or dictate a note.');return;}
 if(starting||saving||sharing||recognizer)return;
 const resume=pauseCall(),generation=++request;
 let voice;starting=true;buttons();
 try{
  voice=await navigator.mediaDevices.getUserMedia({audio:true});
  if(!panel.d.open||generation!==request){voice.getTracks().forEach(t=>t.stop());resume();return;}
  const parts=[],options={audioBitsPerSecond:16000};
  const mime=['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
  if(mime)options.mimeType=mime;
  const rec=new MediaRecorder(voice,options);recorder=rec;
  rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};
  rec.onstop=()=>{
   voice.getTracks().forEach(t=>t.stop());resume();recorder=null;
   const clip=new Blob(parts,{type:rec.mimeType||parts[0]?.type||'audio/webm'});
   if(clip.size)setDraft(clip);
   say(clip.size?'Audio ready to save or share.':'No audio was captured.');buttons();
  };
  rec.start();say('Recording your note.');buttons();
 }catch{voice?.getTracks().forEach(t=>t.stop());resume();recorder=null;say('Could not start the microphone.');}
 finally{starting=false;buttons();}
}
function dictate(){
 if(recognizer){recognizer.stop();return;}
 if(starting||recorder||saving||sharing)return;
 const Voice=root.SpeechRecognition||root.webkitSpeechRecognition;
 if(!Voice){say('Speech-to-text is unavailable in this browser. You can record audio or type a note.');return;}
 const resume=pauseCall();let failed=false,operation;
 try{
  const rec=operation=new Voice();recognizer=rec;rec.lang=navigator.language||'en-US';rec.interimResults=false;rec.continuous=true;
  rec.onresult=e=>{
   let result='';for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)result+=' '+e.results[i][0].transcript.trim();
   text.value=(text.value.trimEnd()+result).trimStart().slice(0,TEXT_LIMIT);buttons();
  };
  rec.onerror=()=>{failed=true;say('Speech-to-text could not hear you or is unavailable. You can edit the text directly.');};
  rec.onend=()=>{if(recognizer===rec)recognizer=null;resume();if(!failed)say('You can edit the transcript before saving.');buttons();};
  rec.start();say('Listening for your note.');buttons();
 }catch{if(recognizer===operation)recognizer=null;resume();say('Could not start speech-to-text.');buttons();}
}
function drafted(){return {id:C.random(),at:Date.now(),text:text.value.trim().slice(0,TEXT_LIMIT),clip:draft};}
function clear(){text.value='';setDraft(null);}
async function save(){
 if(saving||sharing)return;
 const note=drafted();saving=true;buttons();
 try{await store('readwrite',s=>s.put(note));clear();say('Saved on this device.');await showSaved();}
 catch{say('Could not save the note. Your draft is still here.');}
 finally{saving=false;buttons();}
}
async function serialize(clip){
 if(!clip)return '';
 const a=new Uint8Array(await clip.arrayBuffer());let s='';
 for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));
 return btoa(s);
}
async function share(){
 const peer=partner();if(!peer||sharing)return;
 const note=drafted();
 if(note.clip&&note.clip.size>AUDIO_LIMIT){say('Record a shorter clip to send, or save this recording to yourself.');return;}
 sharing=true;buttons();say('Sending a private note to '+peer.name+'…');
 let timer;
 try{
  const wire=JSON.stringify({text:note.text,mime:note.clip?.type||'',audio:await serialize(note.clip)});
  const total=Math.ceil(wire.length/PART);if(total>PARTS)throw Error('Note too long');
  let done;const received=new Promise(resolve=>{done=resolve;});pending.set(note.id,{peer:peer.id,done});
  for(let i=0;i<total;i++){
   if(!await send(peer.id,{kind:'note-part',id:note.id,i,total,part:wire.slice(i*PART,(i+1)*PART)}))throw Error('Delivery unavailable');
  }
  timer=setTimeout(()=>done(false),6500);
  if(!await received)throw Error('No receipt');
  clear();say(peer.name+' received the private note.');
 }catch{say('Could not confirm delivery. Your draft is still here.');}
 finally{clearTimeout(timer);pending.delete(note.id);sharing=false;buttons();}
}
async function receive(peer,name,m){
 if(!C.fmt(m?.id))return;
 if(m.kind==='note-receipt'){
  const waiter=pending.get(m.id);if(waiter?.peer===peer)waiter.done(true);return;
 }
 if(m.kind!=='note-part'||!Number.isInteger(m.i)||!Number.isInteger(m.total)||m.i<0||m.total<1||m.total>PARTS||m.i>=m.total||typeof m.part!=='string'||m.part.length>PART)return;
 const id=peer+':'+m.id,now=Date.now();
 for(const [k,v] of incoming)if(now-v.at>45000)incoming.delete(k);
 if(!incoming.has(id)&&incoming.size>=8)return;
 const note=incoming.get(id)||{at:now,parts:Array(m.total).fill(null)};
 if(note.parts.length!==m.total)return;
 note.parts[m.i]=m.part;incoming.set(id,note);
 if(note.parts.includes(null))return;
 incoming.delete(id);
 try{
  const value=JSON.parse(note.parts.join(''));
  if(typeof value?.text!=='string'||value.text.length>TEXT_LIMIT||typeof value.audio!=='string'||value.audio.length>Math.ceil(AUDIO_LIMIT/3)*4)return;
  let clip=null;
  if(value.audio){
   if(!mimeOK(value.mime)||!/^[A-Za-z0-9+/=]+$/.test(value.audio))return;
   clip=new Blob([Uint8Array.from(atob(value.audio),c=>c.charCodeAt(0))],{type:value.mime});
   if(clip.size>AUDIO_LIMIT)return;
  }
  if(!value.text.trim()&&!clip)return;
  await store('readwrite',s=>s.put({id,at:now,text:value.text,clip,sender:name}));
  void send(peer,{kind:'note-receipt',id:m.id});
  if(panel?.d.open){say('Private note received from '+name+'.');await showSaved();}
  else{unread++;publishUnread();}
 }catch{if(panel?.d.open)say('Could not save the incoming note.');}
}
function open(trigger){
 if(!panel){
  panel=U.panel('Learning Lab · Whisper Notes',{dock:'notes'});panel.d.classList.add('cue-learning-notes');
  const intro=U.node('p','Keep a note on this device, or share it privately with your partner during a Cue Play lesson.');
  text=U.node('textarea');text.rows=3;text.maxLength=TEXT_LIMIT;text.placeholder='Type or dictate a note';text.setAttribute('aria-label','Note text');text.oninput=buttons;
  sample=U.node('audio');sample.controls=true;sample.hidden=true;
  recordButton=U.button('Record audio',record);dictateButton=U.button('Dictate text',dictate);
  saveButton=U.button('Save to myself',save);shareButton=U.button('Send to lesson partner',share);
  const actions=U.node('div','','cue-media-actions');actions.append(recordButton,dictateButton,saveButton,shareButton);
  list=U.node('div','','cue-learning-note-list');status=U.node('p','','cue-media-status');status.setAttribute('role','status');
  panel.body.append(intro,text,sample,actions,status,U.node('h3','Saved notes'),list);
  panel.d.addEventListener('close',()=>{
   request++;if(recorder?.state==='recording')recorder.stop();recognizer?.stop();
   for(const player of panel.d.querySelectorAll('audio'))player.pause();
  });
  setInterval(()=>{if(panel.d.open)buttons();},1200);
 }
 unread=0;publishUnread();buttons();panel.open({trigger});void showSaved();
}
root.BilliardsLearningNotes={open,receive,unread:()=>unread};
})(globalThis);
