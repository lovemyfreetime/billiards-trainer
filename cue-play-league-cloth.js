/* Optional, table-local rules artwork. Does not alter a shared layout or a shot. */
(function(root){'use strict';
 const key='billiards-league-cloth-v1';
 const names={apa:'APA',bcapl:'BCA Pool League',usapl:'USA Pool League',ultimate:'Ultimate Pool',eight:'8-ball',nine:'9-ball'};
 const defaults={on:true,opacity:18,size:40,x:50,y:59,locked:true,art:null};
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 const d=root.document;
 let stored={},match=null,editor=null,redraw=null,renderPending=false;
 try{stored=JSON.parse(root.localStorage.getItem(key)||'{}')||{};}catch{}
 const read=id=>({...defaults,...stored[id]});
 const num=(value,fallback,min,max)=>Number.isFinite(value)?clamp(value,min,max):fallback;
 function render(){
  if(renderPending)return;
  renderPending=true;root.requestAnimationFrame(()=>{renderPending=false;redraw?.();});
 }
 function write(id,change){
  const next={...stored,[id]:{...read(id),...change}};
  try{root.localStorage.setItem(key,JSON.stringify(next));}catch{return false;}
  stored=next;render();return true;
 }
 function setMatch(id,title){
  const next=Object.hasOwn(names,id)?{id,title:title||names[id]}:null;
  if(next?.id===match?.id&&next?.title===match?.title)return;
  match=next;
  if(match&&editor){editor.pick.value=match.id;editor.sync();}
  render();
 }
 function element(tag,text=''){const el=d.createElement(tag);if(text)el.textContent=text;return el;}
 function mount(refresh){
  redraw=refresh;
  const markers=d.getElementById('markerSelect')?.closest('details');
  if(!markers||editor)return;
  const group=element('details'),pick=element('select'),on=element('input'),lock=element('input'),file=element('input'),note=element('p'),clear=element('button','Remove logo');
  group.className='cue-league-cloth-controls';group.dataset.btgAllow='1';
  on.type=lock.type='checkbox';file.type='file';file.accept='image/png,image/webp,image/jpeg';clear.type='button';
  note.setAttribute('role','status');
  for(const [id,name] of Object.entries(names)){const option=element('option',name);option.value=id;pick.append(option);}
  const field=(text,control)=>{const label=element('label',text);label.append(control);return label;};
  const slider=(label,id,min,max)=>{
   const input=element('input');input.type='range';input.min=min;input.max=max;input.dataset.leagueCloth=id;
   input.oninput=()=>{if(!write(pick.value,{[id]:+input.value}))note.textContent='Could not save this setting on this device.';};
   return {input,label:field(label,input)};
  };
  const size=slider('Width on cloth', 'size',20,65),opacity=slider('Opacity','opacity',5,45),
   across=slider('Along the table','x',12,88),down=slider('Across the table','y',14,86);
  const sync=()=>{
   const pref=read(pick.value);
   on.checked=pref.on;lock.checked=pref.locked;clear.hidden=!pref.art;
   for(const x of [size,opacity,across,down])x.input.value=pref[x.input.dataset.leagueCloth];
   size.input.disabled=across.input.disabled=down.input.disabled=pref.locked;
  };
  pick.onchange=()=>{note.textContent='';sync();};
  on.onchange=()=>{write(pick.value,{on:on.checked});sync();};
  lock.onchange=()=>{write(pick.value,{locked:lock.checked});sync();};
  clear.onclick=()=>{if(write(pick.value,{art:null})){note.textContent='Logo removed. The rules label will be used.';sync();}};
  file.onchange=async()=>{
   const image=file.files[0],id=pick.value;file.value='';
   if(!image)return;
   if(!['image/png','image/webp','image/jpeg'].includes(image.type)||image.size>6000000){note.textContent='Choose a PNG, WebP or JPG under 6 MB.';return;}
   const url=root.URL.createObjectURL(image),source=new root.Image();
   try{
    source.src=url;await source.decode();
    const scale=Math.min(1,1024/Math.max(source.naturalWidth,source.naturalHeight)),canvas=element('canvas');
    canvas.width=Math.max(1,Math.round(source.naturalWidth*scale));canvas.height=Math.max(1,Math.round(source.naturalHeight*scale));
    canvas.getContext('2d').drawImage(source,0,0,canvas.width,canvas.height);
    const encoded=canvas.toDataURL('image/webp',.9);
    if(encoded.length>640000||!write(id,{art:encoded}))throw Error('This device could not store the image.');
    note.textContent='Logo saved for '+names[id]+' on this device.';sync();
   }catch{note.textContent='Could not save this image. Try a smaller transparent PNG or WebP.';}
   finally{root.URL.revokeObjectURL(url);}
  };
  group.append(element('summary','League cloth overlay'),element('p','The selected match shows its rules label by default. Authorized logos stay on this device.'),
   field('Rules artwork slot',pick),field('Show during these matches',on),field('Lock size and position',lock),
   size.label,opacity.label,across.label,down.label,field('Load authorized logo',file),clear,note);
  markers.append(group);editor={pick,sync};sync();
 }
 let artKey=null,art=null;
 function paint(ctx,map,L,W){
  if(!match)return;
  const prefs=read(match.id);
  if(!prefs.on||!(L>0&&W>0))return;
  const data=typeof prefs.art==='string'&&/^data:image\/(webp|png|jpeg);base64,/.test(prefs.art)?prefs.art:null;
  if(data!==artKey){
   artKey=data;art=null;
   if(data){const img=new root.Image();img.onload=()=>{if(data===artKey){art=img;render();}};img.src=data;}
  }
  const aspect=art?art.naturalWidth/art.naturalHeight:4;
  const width=Math.min(L*num(prefs.size,40,20,65)/100,W*.28*aspect),height=width/aspect;
  const cx=clamp(L*num(prefs.x,50,12,88)/100,width/2+L*.02,L-width/2-L*.02);
  const cy=clamp(W*num(prefs.y,59,14,86)/100,height/2+W*.04,W-height/2-W*.04);
  const a=map({x:cx-width/2,y:cy-height/2}),b=map({x:cx+width/2,y:cy-height/2}),c=map({x:cx-width/2,y:cy+height/2});
  ctx.save();ctx.globalAlpha*=num(prefs.opacity,18,5,45)/100;
  ctx.transform((b.x-a.x)/100,(b.y-a.y)/100,(c.x-a.x)/25,(c.y-a.y)/25,a.x,a.y);
  if(art)ctx.drawImage(art,0,0,100,25);
  else{
   ctx.fillStyle='#f2f5f5';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font='800 17px system-ui';ctx.fillText(match.title.toUpperCase(),50,10,100);
   ctx.font='700 5px system-ui';ctx.fillText('MATCH RULES',50,22,100);
  }
  ctx.restore();
 }
 root.BilliardsLeagueCloth={mount,setMatch,paint};
})(globalThis);
