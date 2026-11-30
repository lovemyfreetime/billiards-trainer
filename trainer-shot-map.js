/* Capture committed physics trajectories independently of the video recorder. */
(function(root){
 'use strict';
 const CUE='#53f080',WHITE='#f8f7f0',STORE='billiards.trainer.shotMap.v1';
 const POCKETS={TL:'Top left',TM:'Top middle',TR:'Top right',BL:'Bottom left',BM:'Bottom middle',BR:'Bottom right'};

 // Keep starts, finishes and all contact vertices. Simplify only the drawing
 // between them. Distance uses the original 600 Hz center positions in 3D.
 function simplify(points,tolerance=.00015){
  const keep=new Uint8Array(points.length);keep[0]=1;
  const limit=tolerance*tolerance,stack=[];
  let start=0;
  for(let i=1;i<points.length;i++)if(points[i][3]||i===points.length-1){
   keep[i]=1;stack.push([start,i]);start=i;
  }
  while(stack.length){
   const [a,b]=stack.pop(),[x,y]=points[a],dx=points[b][0]-x,dy=points[b][1]-y,dot=dx*dx+dy*dy;
   let far=limit,index=-1;
   for(let i=a+1;i<b;i++){
    const u=points[i][0]-x,v=points[i][1]-y,f=dot?Math.max(0,Math.min(1,(u*dx+v*dy)/dot)):0;
    const d=(u-f*dx)**2+(v-f*dy)**2;
    if(d>far){far=d;index=i;}
   }
   if(index!==-1){
    keep[index]=1;stack.push([a,index],[index,b]);
   }
  }
  return points.filter((_,i)=>keep[i]).map(([x,y])=>[+x.toFixed(5),+y.toFixed(5)]);
 }
 function createTrace(table,balls,set,id){
  const routes=new Map(balls.map(b=>[b.id,{id:b.id,points:[[b.x,b.y,b.z,1]],distance:0,pocket:null}]));
  function point(b,anchor=false){
   const route=routes.get(b.id),last=route.points.at(-1);
   if(b.x===last[0]&&b.y===last[1]&&b.z===last[2]){if(anchor)last[3]=1;return;}
   route.distance+=Math.hypot(b.x-last[0],b.y-last[1],b.z-last[2]);
   route.points.push([b.x,b.y,b.z,anchor?1:0]);
  }
  return {
   point,step(){for(const b of balls)point(b);},
   pocket(b,name){point(b,true);routes.get(b.id).pocket=name;},
   finish(stroke,pocketEvents=[]){
    const pockets=pocketEvents.slice().sort((a,b)=>a.t-b.t).map(({id,pocket})=>({id,pocket}));
    return {session:id,table,set,stroke,pockets,routes:[...routes.values()].filter(r=>r.distance>0||r.pocket)
     .map(({points,...r})=>({...r,points:simplify(points)}))};
   }
  };
 }
 function style(id,set){
  if(id===0)return {color:CUE,stripe:false,label:'Cue ball',mark:'CB'};
  const b=root.BilliardsInternational?.ball(set,id);
  const number=b?.number??id;
  return {color:b?.color||root.BilliardsBallArt?.baseColor(id)||WHITE,stripe:b?.stripe??(id>8&&id<=15),
   label:b?.name?b.name+' ('+number+')':'Ball '+number,mark:String(number)};
 }
 function summary(shots){
  const groups=new Map();let cue=0,object=0,potted=0;
  for(const shot of shots)for(const route of shot.routes){
   const key=shot.set+':'+route.id;
   if(!groups.has(key))groups.set(key,{key,id:route.id,...style(route.id,shot.set),distance:0,pockets:[]});
   const b=groups.get(key);b.distance+=route.distance;
   if(route.id===0)cue+=route.distance;else object+=route.distance;
   if(route.pocket){b.pockets.push(route.pocket);if(route.id!==0)potted++;}
  }
  return {balls:[...groups.values()].sort((a,b)=>a.id-b.id),cue,object,potted};
 }
 function report(shots){
  return shots.flatMap((shot,i)=>{
   const pockets=shot.pockets||shot.routes.filter(r=>r.pocket);
   const percent=(value,positive,negative,neutral)=>{
    const n=Math.round(value*100);return n?(n<0?negative:positive)+' '+Math.abs(n)+'%':neutral;
   };
   const stroke=shot.stroke;
   const settings=stroke?[
    stroke.speed.toFixed(2)+' m/s',
    percent(stroke.follow,'Follow','Draw','Draw / follow 0%'),
    percent(stroke.sideSpin,'Right spin','Left spin','Side spin 0%')
   ].join(' · '):'Stroke settings unavailable';
   const rows=pockets.length?pockets:[{id:null,pocket:null}];
   return rows.map(({id,pocket})=>{
    const b=id===null?null:style(id,shot.set);
    let result=id===null?'No ball pocketed':id===0?'Cue ball scratch':b.label;
    if(pocket)result+=' → '+(POCKETS[pocket]||pocket);
    return {shot:i+1,result,settings,color:b?.color,stripe:b?.stripe};
   });
  });
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={createTrace,style,summary,report};return;}

 function paint(ctx,map,routes,scale=1){
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  const dots=[];
  for(const r of routes){
   const points=r.points.map(([x,y])=>map(x,y));
   const width=(r.id===0?4.5:r.stripe?6.6:5.4)*scale;
   if(points.length>1){
    ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
    for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y);
    const stroke=(color,w)=>{ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();};
    stroke('#0d2432',width+2.5*scale);
    stroke(r.stripe?WHITE:r.color,width);
    if(r.stripe)stroke(r.color,width*.49);
   }
   dots.push({p:points[0],r});
   if(r.pocket)dots.push({p:points.at(-1),r,end:true});
  }
  for(const {p,r,end} of dots){
   ctx.beginPath();ctx.arc(p.x,p.y,(end?9:3.7)*scale,0,2*Math.PI);ctx.fillStyle=end?'#142630':r.color;ctx.fill();
   ctx.strokeStyle=r.stripe?WHITE:end?r.color:'#effbfa';ctx.lineWidth=(end?2:1)*scale;ctx.stroke();
   if(end){ctx.fillStyle=WHITE;ctx.font='750 '+(8.5*scale)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(r.mark,p.x,p.y+.5*scale);}
  }
  ctx.restore();
 }
 const clean=()=>({id:'',name:'',active:false,next:1,shots:[],notice:''});
 const pkg=root.BilliardsShotMapPackage,byId=id=>document.getElementById(id);
 const ui=(tag,txt)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;return n;};
 const format=m=>(m/.3048).toFixed(1)+' ft / '+m.toFixed(2)+' m';
 let session=clean(),panel,anchor,selected='',shotIndex='all',objectOnly=false,show=true,showBreak=false,data=null,refreshFrame=0;
 let dbPromise,savedMaps=[],working=false;
 try{
  const found=JSON.parse(sessionStorage.getItem(STORE)||'null');
  if(found&&Array.isArray(found.shots)){
   const {objectOnly:objects,showPaths,showBreakPaths,...saved}=found;
   session={...session,...saved};objectOnly=!!objects;show=showPaths!==false;showBreak=showBreakPaths===true;
  }
 }catch{}
 function run(){return session.shots.filter(s=>!s.undone);}
 function slice(shots){return shotIndex==='all'?shots:shots.slice(+shotIndex,+shotIndex+1);}
 function store(){try{sessionStorage.setItem(STORE,JSON.stringify({...session,objectOnly,showPaths:show,showBreakPaths:showBreak}));}catch{}}
 function redraw(){
  if(!refreshFrame)refreshFrame=requestAnimationFrame(()=>{refreshFrame=0;root.billiardsShotMapBridge?.redraw();});
 }
 function update({render=true,persist=false}={}){
  if(persist)store();
  renderPanel();
  if(render)redraw();
 }
 function commit(shot,layouts){
  if(!shot||!session.active||shot.session!==session.id)return null;
  const previous=session.shots[0]?.table;
  if(previous&&!pkg.sameTable(previous,shot.table)){
   session.active=false;session.notice='Session stopped because the table changed.';update({persist:true});return null;
  }
  const key=session.id+':'+session.next++;
  session.shots.push({...shot,key,layouts});update({persist:true});return key;
 }
 function include(key,on){
  if(!session.active||!key)return;
  const shot=session.shots.find(s=>s.key===key);
  if(shot&&!!shot.undone===on){shot.undone=!on;update({persist:true});}
 }
 function shotLayouts(s){
  return s?.layouts||root.billiardsShotMapBridge?.historyLayouts(s?.key)||{};
 }
 function refreshData(){
  const all=run();if(shotIndex!=='all'&&+shotIndex>=all.length)shotIndex='all';
  const shots=slice(all),visible=shots.filter(s=>pkg.isBreakShot(s)?showBreak:show);
  const stats=summary(visible),shown=stats.balls.filter(b=>!objectOnly||b.id!==0);
  if(selected&&!shown.some(b=>b.key===selected))selected='';
  const routes=[];
  for(const s of visible)for(const r of s.routes){
   if((objectOnly&&r.id===0)||(selected&&selected!==s.set+':'+r.id))continue;
   routes.push({...r,...style(r.id,s.set)});
  }
  data={table:shots[0]?.table,routes,all,shots,stats,shown,review:!session.active};
 }
 function sameLayoutAvailable(shots,last){
  const first=last?shots.at(-1):shots[0];
  // Older recordings can still recover exact geometry if their undo history exists.
  if(!first)return false;
  return !!(first.layouts?.[last?'end':'start']||root.billiardsShotMapBridge?.hasHistoryLayout(first.key));
 }
 function reportRows(shots){
  return report(shots).map(({shot,result,settings,color,stripe})=>{
   const row=ui('li'),number=ui('span','Shot '+shot),target=ui('strong',result),controls=ui('span',settings);
   number.className='shotMapReportShot';controls.className='shotMapStroke';
   if(color){
    const swatch=ui('span');swatch.className='shotMapSwatch';swatch.setAttribute('aria-hidden','true');
    swatch.style.background=stripe?'linear-gradient(#f8f7f0 27%, '+color+' 27% 73%, #f8f7f0 73%)':color;
    target.prepend(swatch);
   }
   row.append(number,target,controls);return row;
  });
 }
 function renderPanel(){
  refreshData();
  if(!panel||panel.hidden)return;
  const bridge=root.billiardsShotMapBridge,{all,shots,stats,shown,routes}=data,busy=bridge.busy();
  const select=byId('shotMapShot'),ball=byId('shotMapBall'),toggle=byId('shotMapSession');
  select.replaceChildren(new Option('Full session','all'),...all.map((s,i)=>new Option('Shot '+(i+1)+(pkg.isBreakShot(s)?' · Break':''),i)));
  select.value=shotIndex;select.disabled=!all.length;
  ball.replaceChildren(new Option(objectOnly?'All object balls':'All balls',''),...shown.map(b=>new Option(b.label,b.key)));
  ball.value=selected;ball.disabled=!shown.length;
  byId('shotMapVisible').checked=show;
  byId('shotMapBreakPaths').checked=showBreak;
  byId('shotMapObjectOnly').checked=objectOnly;
  toggle.textContent=session.active?'Stop session':all.length?'New session':'Start session';
  toggle.classList.toggle('recording',session.active);toggle.disabled=busy||working;
  byId('shotMapReset').disabled=busy||working||(!session.active&&!session.shots.length);
  byId('shotMapStatus').textContent=(session.active?'Recording':all.length?'Review':'Ready')+' · '+all.length+' '+(all.length===1?'shot':'shots')+
   (stats.potted?' · '+stats.potted+' pocketed':'');
  const d=routes.reduce((v,r)=>v+r.distance,0);
  byId('shotMapTotal').textContent=format(d);
  byId('shotMapCue').textContent=format(stats.cue);
  byId('shotMapObjects').textContent=format(stats.object);
  byId('shotMapCueStat').hidden=objectOnly;
  const startAvailable=sameLayoutAvailable(shots,false);
  const imageSource=!all.length?'Current ball positions':shotIndex==='all'?'Opening layout before shot 1':'Before shot '+(+shotIndex+1);
  byId('shotMapImageSource').textContent=imageSource;
  byId('shotMapSave').disabled=!all.length||!startAvailable||working||busy;
  byId('shotMapSaveImage').disabled=(!!all.length&&!startAvailable)||working||busy;
  byId('shotMapImagePaths').disabled=!routes.length||working||busy;
  byId('shotMapStartLayout').disabled=busy||working||!sameLayoutAvailable(shots,false);
  byId('shotMapEndLayout').disabled=busy||working||!sameLayoutAvailable(shots,true);
  byId('shotMapOpenFile').disabled=busy||working;
  byId('shotMapOpenSaved').disabled=busy||working||!byId('shotMapSaved').value;
  const mismatch=(show||showBreak)&&shots.length&&!pkg.sameTable(shots[0].table,bridge.table()),status=byId('shotMapNote');
  status.textContent=session.notice||(mismatch?'Restore a saved layout to show paths on the right table.':
   !all.length?'Save a setup photo now, or start a session to record paths.':!startAvailable?'This older capture has no saved start for this shot. Try another shot.':'Dots show starts. Numbered rings mark pocket entries.');
  if(!byId('shotMapReport').hidden){
   byId('shotMapReportEmpty').hidden=!!all.length;
   byId('shotMapReportLines').replaceChildren(...reportRows(all));
  }
 }
 function db(){
  return dbPromise||(dbPromise=new Promise((resolve,reject)=>{
   const request=indexedDB.open('billiards-shot-map-files',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('maps',{keyPath:'key'});
   request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  }).catch(err=>{dbPromise=null;throw err;}));
 }
 async function dbRequest(mode,use){
  const database=await db();
  return new Promise((resolve,reject)=>{
   const tx=database.transaction('maps',mode),request=use(tx.objectStore('maps'));let result;
   request.onsuccess=()=>{result=request.result;};
   tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Storage interrupted.'));
  });
 }
 async function listSaved(key){
  const entries=await dbRequest('readonly',s=>s.getAll());
  savedMaps=entries.sort((a,b)=>b.package.savedAt.localeCompare(a.package.savedAt));
  const select=byId('shotMapSaved'),chosen=key||select.value;
  select.replaceChildren(new Option(entries.length?'Choose a saved map':'No saved maps yet',''),...savedMaps.map(entry=>new Option(entry.package.name,entry.key)));
  select.value=savedMaps.some(s=>s.key===chosen)?chosen:'';
  byId('shotMapOpenSaved').disabled=!select.value||working||root.billiardsShotMapBridge.busy();
 }
 function notice(message){session.notice=message;renderPanel();}
 function download(filename,blob){
  const url=URL.createObjectURL(blob),a=ui('a');a.href=url;a.download=filename;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
 }
 async function save(includeData){
  const all=run(),shots=slice(all),bridge=root.billiardsShotMapBridge;
  if(working||bridge.busy()||(includeData&&!all.length))return;
  const start=shotLayouts(shots[0]).start;
  if(all.length&&!start){notice('This shot has no saved starting layout.');return;}
  const name=pkg.name(byId('shotMapName').value),filename=pkg.filename(name);
  const png=filename.replace(/\.shot-map\.billiards\.json$/,'')+(all.length&&shotIndex!=='all'?' - Shot '+(+shotIndex+1):'')+'.png';
  const mode=byId('shotMapFraming').value,requestedMap=byId('shotMapImagePaths').checked?data:null;
  working=true;renderPanel();
  try{
   const file=includeData?pkg.create(name,all.map(s=>({...s,layouts:shotLayouts(s)})),report(all),objectOnly):null;
   const text=file?JSON.stringify(file):'';
   if(text.length>pkg.MAX_BYTES)throw Error('This package is too large. Use a shorter session.');
   const image=bridge.captureStill(start,mode,requestedMap);
   const native=root.BilliardsAndroid;
   let imageResult='',imageError='',dataResult='',dataError='';
   if(native){
    try{
     if(!native.saveTrainerExport)throw Error();
     const path=native.saveTrainerExport(png,image.toDataURL('image/png'));
     if(!path)throw Error();
     imageResult='PNG saved to '+path+'.';
    }catch{imageError='Could not save the PNG.';}
    if(file){
     try{
      const path=native.saveTrainerExport?.(filename,text);
      if(!path)throw Error();
      dataResult='Data saved to '+path+'.';
     }catch{dataError='Could not export the data file to Downloads.';}
    }
   }else{
    try{
     const blob=await new Promise(resolve=>image.toBlob(resolve,'image/png'));
     if(!blob)throw Error();
     download(png,blob);imageResult='PNG download requested.';
    }catch{imageError='Could not save the PNG.';}
    if(file){
     try{download(filename,new Blob([text],{type:'application/json'}));dataResult='Data download requested.';}
     catch{dataError='Could not export the data file.';}
    }
   }
   if(file){
    try{const key=name.toLowerCase();await dbRequest('readwrite',s=>s.put({key,package:file}));await listSaved(key);dataResult+=(dataResult?' ':'')+'Available under saved maps.';}
    catch{dataError+=(dataError?' ':'')+'Could not keep a device copy.';}
    session.name=name;byId('shotMapName').value=name;store();
   }
   notice([imageResult,imageError,dataResult,dataError].filter(Boolean).join(' '));
  }catch(e){notice(e.message||'Could not save the image.');}
  finally{working=false;renderPanel();}
 }
 function loadLayout(file){
  if(!file)return false;
  return root.billiardsShotMapBridge.restore(file);
 }
 function restoreLayout(last){
  if(root.billiardsShotMapBridge.busy()||working)return;
  const shots=slice(run()),shot=last?shots.at(-1):shots[0],file=shotLayouts(shot)[last?'end':'start'];
  if(loadLayout(file)){if(!show&&!showBreak)show=true;store();notice(last?'Ending layout restored.':'Starting layout restored.');redraw();}
 }
 function openPackage(file){
  if(root.billiardsShotMapBridge.busy())throw Error('Wait for the shot to finish before opening a package.');
  session={...clean(),name:file.name,shots:file.shots};
  objectOnly=file.objectOnly;show=true;showBreak=false;selected='';shotIndex='all';byId('shotMapName').value=file.name;
  byId('shotMapReport').hidden=true;byId('shotMapReportView').setAttribute('aria-expanded','false');
  const opening=file.shots[0].layouts?.start;
  session.notice=opening?'Opened '+file.name+' with its starting layout.':'Opened '+file.name+'. This capture has no opening layout.';
  if(opening)loadLayout(opening);
  update({persist:true});
 }
 function place(){
  if(!panel||panel.hidden)return;
  const totalH=window.visualViewport?.height||innerHeight;
  const bar=byId('workspaceTools')?.getBoundingClientRect();
  const top=Math.max(50,Math.min((bar?.bottom||48)+8,Math.max(50,totalH-190)));
  panel.style.setProperty('--shot-map-top',top+'px');
 }
 function close(){
  panel.hidden=true;anchor?.setAttribute('aria-expanded','false');anchor?.focus({preventScroll:true});
 }
 function mount(){
  panel=ui('aside');panel.hidden=true;panel.id='trainerShotMap';panel.setAttribute('aria-labelledby','shotMapTitle');
  panel.innerHTML='<div class="shotMapHeader"><div><h2 id="shotMapTitle">Shot Map</h2><div id="shotMapStatus" role="status"></div></div>'+
   '<button id="shotMapClose" type="button" aria-label="Close Shot Map">×</button></div>'+
   '<div class="shotMapRow"><button id="shotMapSession" type="button"></button><button id="shotMapReset" type="button" title="Clear the current Shot Map without moving the balls">Reset</button><button id="shotMapReportView" type="button" aria-expanded="false" aria-controls="shotMapReport">Runout Report</button></div>'+
   '<div class="shotMapRow shotMapChecks"><label><input type="checkbox" id="shotMapVisible"> Runout paths</label><label><input type="checkbox" id="shotMapBreakPaths"> Break paths</label><label><input type="checkbox" id="shotMapObjectOnly"> Object balls only</label></div>'+
   '<div class="shotMapRow shotMapFilters"><label>Shots <select id="shotMapShot"></select></label><label>Balls <select id="shotMapBall"></select></label></div>'+
   '<div class="shotMapStats"><div><span>Mapped distance</span><strong id="shotMapTotal"></strong></div><div id="shotMapCueStat"><span>Cue ball</span><strong id="shotMapCue"></strong></div><div><span>Object balls</span><strong id="shotMapObjects"></strong></div></div>'+
   '<div class="shotMapRow"><button id="shotMapStartLayout" type="button">Restore start</button><button id="shotMapEndLayout" type="button">Restore finish</button></div>'+
   '<section class="shotMapExport" aria-labelledby="shotMapExportTitle">'+
   '<div class="shotMapExportHead"><h3 id="shotMapExportTitle">Save image</h3><span id="shotMapImageSource"></span></div>'+
   '<div class="shotMapRow shotMapFraming"><label>View <select id="shotMapFraming"><option value="full">Full table</option><option value="current">Current view</option><option value="stroke">Full table + stroke</option><option value="stroke-current">Current view + stroke</option></select></label>'+
   '<label class="shotMapInclude"><input type="checkbox" id="shotMapImagePaths"> Include paths</label></div>'+
   '<div class="shotMapRow"><input id="shotMapName" type="text" maxlength="60" aria-label="Package name" placeholder="Name image or session"></div>'+
   '<div class="shotMapRow"><button id="shotMapSaveImage" type="button">Save PNG</button><button id="shotMapSave" type="button" title="Export a PNG and the full Shot Map data file">Save PNG + data</button></div></section>'+
   '<details id="shotMapFiles"><summary>Open saved maps</summary><div class="shotMapRow"><select id="shotMapSaved" aria-label="Saved Shot Maps"><option value="">No saved maps yet</option></select><button id="shotMapOpenSaved" type="button">Open saved</button><button id="shotMapOpenFile" type="button">Open file</button><input id="shotMapFile" type="file" hidden accept=".json,application/json"></div></details>'+
   '<div id="shotMapNote" role="status"></div>'+
   '<section id="shotMapReport" aria-label="Runout Report" hidden><div id="shotMapReportEmpty">Complete a shot to see its settings here.</div><ol id="shotMapReportLines"></ol></section>';
  document.body.append(panel);
  byId('shotMapName').value=session.name;
  byId('shotMapClose').onclick=close;
  byId('shotMapSession').onclick=()=>{
   if(root.billiardsShotMapBridge.busy()||working)return;
   if(session.active){session.active=false;session.notice='Session stopped. Save a package to keep it.';update({persist:true});return;}
   session={...clean(),id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),active:true};
   byId('shotMapName').value='';shotIndex='all';selected='';show=true;showBreak=false;
   update({persist:true});close();
  };
  byId('shotMapReportView').onclick=e=>{
   const section=byId('shotMapReport');section.hidden=!section.hidden;
   e.currentTarget.setAttribute('aria-expanded',String(!section.hidden));renderPanel();
   if(!section.hidden)section.scrollIntoView({block:'nearest'});
  };
  byId('shotMapReset').onclick=()=>{
   if(root.billiardsShotMapBridge.busy()||working)return;
   session=clean();session.notice='Shot Map reset. Saved maps are unchanged.';
   shotIndex='all';selected='';show=true;showBreak=false;
   byId('shotMapName').value='';
   byId('shotMapReport').hidden=true;byId('shotMapReportView').setAttribute('aria-expanded','false');
   update({persist:true});
  };
  byId('shotMapVisible').onchange=e=>{show=e.target.checked;update({persist:true});};
  byId('shotMapBreakPaths').onchange=e=>{showBreak=e.target.checked;update({persist:true});};
  byId('shotMapObjectOnly').onchange=e=>{objectOnly=e.target.checked;update({persist:true});};
  byId('shotMapShot').onchange=e=>{shotIndex=e.target.value;update();};
  byId('shotMapBall').onchange=e=>{selected=e.target.value;update();};
  byId('shotMapStartLayout').onclick=()=>restoreLayout(false);
  byId('shotMapEndLayout').onclick=()=>restoreLayout(true);
  byId('shotMapSave').onclick=()=>save(true);
  byId('shotMapSaveImage').onclick=()=>save(false);
  byId('shotMapSaved').onchange=e=>{byId('shotMapOpenSaved').disabled=!e.target.value||root.billiardsShotMapBridge.busy()||working;};
  byId('shotMapOpenSaved').onclick=()=>{
   const entry=savedMaps.find(s=>s.key===byId('shotMapSaved').value);
   if(entry&&!working)try{openPackage(pkg.parse(JSON.stringify(entry.package)));}catch(e){notice(e.message);}
  };
  byId('shotMapOpenFile').onclick=()=>byId('shotMapFile').click();
  byId('shotMapFile').onchange=async e=>{
   const file=e.target.files[0];e.target.value='';if(!file)return;
   try{if(file.size>pkg.MAX_BYTES)throw Error('Shot Map package is too large.');openPackage(pkg.parse(await file.text()));}
   catch(e){notice(e.message||'Could not open this Shot Map.');}
  };
  root.addEventListener('resize',place);
  root.addEventListener('billiards:shot-start',()=>requestAnimationFrame(renderPanel));
  root.addEventListener('billiards:shot-complete',renderPanel);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();close();}});
 }
 root.BilliardsShotMap={
  begin(table,balls,set){return session.active?createTrace(table,balls,set,session.id):null;},
  commit,include,paint,
  hideFromTable(){
   if((!show&&!showBreak)||!run().length)return false;
   show=false;showBreak=false;update({persist:true});return true;
  },
  overlay(table){return data?.routes.length&&pkg.sameTable(data.table,table)?data:null;},
  open(from){
   if(!root.billiardsShotMapBridge)return;
   if(!panel)mount();
   if(anchor&&anchor!==from)anchor.setAttribute('aria-expanded','false');
   anchor=from;anchor?.setAttribute('aria-controls',panel.id);anchor?.setAttribute('aria-expanded','true');
   if(panel.hidden){
    panel.hidden=false;listSaved().catch(()=>{});
   }
   place();update();byId('shotMapClose').focus({preventScroll:true});
  }
 };
})(typeof window!=='undefined'?window:globalThis);
