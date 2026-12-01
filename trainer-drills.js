(function(root){
'use strict';
const geometry=typeof module==='object'&&module.exports?require('./trainer-drill-geometry.js'):root.BilliardsDrillGeometry;
const {L,W,R}=geometry.TABLE,PAGE=24;
const DATA='./guide/drill-catalogs.json';
const CATALOGS={pa1us:'Stroke & Spin',pa2us:'Rail & Escape',pusc:'Closing & Runouts',papus:'Pocket Lines',p120ts:'Flash & Flair',pats:'Level-Up Shots'};
const lessons=typeof module==='object'&&module.exports?require('./trainer-drill-lessons.js'):root.BilliardsDrillLessons;
const expected={pa1us:247,pa2us:250,pusc:478,papus:200,p120ts:121,pats:57};
const statusLabels={matched:'Diagram matched',candidate:'Candidate · review first',review:'Needs layout review',reference:'Reference only'};
// Captured from the Trainer's 9-foot 3D standing view. Corners are projected from
// the same camera at cloth height and one ball radius above it, in source-image pixels.
const TABLE_ART='./guide/drill-3d-table-preview.webp';
const ART_SIZE=[1102,516];
const projectGround=quad([[168.8241,63.946],[931.1759,63.946],[1017.8965,431.6051],[82.1035,431.6051]]);
const projectCenter=quad([[166.0509,58.4257],[933.9491,58.4257],[1022.0821,428.1066],[77.9179,428.1066]]);
let reading,tableArt;
function quad([a,b,c,d]){
 const x1=b[0]-c[0],x2=d[0]-c[0],x3=a[0]-b[0]+c[0]-d[0];
 const y1=b[1]-c[1],y2=d[1]-c[1],y3=a[1]-b[1]+c[1]-d[1];
 const det=x1*y2-x2*y1,g=(x3*y2-x2*y3)/det,h=(x1*y3-x3*y1)/det;
 return (u,v)=>{
  const w=g*u+h*v+1;
  return [(a[0]+(b[0]*(1+g)-a[0])*u+(d[0]*(1+h)-a[0])*v)/w,
          (a[1]+(b[1]*(1+g)-a[1])*u+(d[1]*(1+h)-a[1])*v)/w];
 };
}
function previewBallPosition(layout,b){
 const u=b.x/layout.tableL,v=b.y/layout.tableW,[x,y]=projectCenter(u,v),[gx,gy]=projectGround(u,v);
 const edge=projectCenter(u+layout.ballR/layout.tableL,v),r=Math.hypot(edge[0]-x,edge[1]-y);
 return {x,y,gx,gy,r};
}
function previewBallSprites(layout){
 const balls=layout.balls.map(b=>({b,...previewBallPosition(layout,b)}));
 return balls.map(({b,x,y,gx,gy,r},i)=>{
  const separation=Math.min(Infinity,...balls.filter((_,j)=>j!==i).map(q=>Math.hypot(x-q.x,y-q.y)));
  // Enlarge the preview only, keeping clustered balls legible at their actual centers.
  return {b,x,y,gx,gy,r:Math.max(r,Math.min(r*1.65,separation*.65))};
 }).sort((a,b)=>a.y-b.y);
}
async function renderTablePreview(canvas,layout){
 if(!tableArt){
  const image=new Image();image.src=TABLE_ART;
  tableArt=image.decode().then(()=>image).catch(e=>{tableArt=null;throw e;});
 }
 const image=await tableArt;
 [canvas.width,canvas.height]=ART_SIZE;
 const ctx=canvas.getContext('2d');
 ctx.drawImage(image,0,0,canvas.width,canvas.height);
 const balls=previewBallSprites(layout);
 for(const {b,x,y,gx,gy,r}of balls){
  ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(gx+r*.17,gy+r*.16,r*1.02,r*.8,0,0,2*Math.PI);ctx.fill();
  const art=root.BilliardsBallArt.image(b.id,layout.ballSet),d=r/.92;
  ctx.drawImage(art,x-d,y-d,d*2,d*2);
 }
 canvas.dataset.ballCount=String(balls.length);
 canvas.dataset.artwork='trainer-3d-table';
}
function verifyCatalog(data) {
 if(data?.version!==1||!Array.isArray(data.drills))throw Error('Unsupported drill library format.');
 const seen=new Set(), counts={};
 for(const d of data.drills){
  if(!Object.hasOwn(CATALOGS,d.catalog)||!Number.isInteger(d.sourceId)||d.sourceId<1||d.sourceId>expected[d.catalog]||
    d.id!==d.catalog+'-'+d.sourceId||seen.has(d.id)||!statusLabels[d.status]||!d.title||!d.description||!d.directions||!d.hint||!d.value||
    !Array.isArray(d.variants)||!Array.isArray(d.pages))throw Error('Invalid exercise record.');
  seen.add(d.id);counts[d.catalog]=(counts[d.catalog]||0)+1;
  for(const v of d.variants){if(!Array.isArray(v.balls)||!v.balls.length||v.balls.length>16)throw Error('Invalid exercise ball data.');checkBalls(v.balls);}
  if(d.status==='matched'&&!d.variants.length)throw Error('Matched drill has no table layout.');
 }
 if(Object.keys(expected).some(k=>counts[k]!==expected[k]))throw Error('An exercise collection is incomplete.');
 return data.drills;
}
function checkBalls(balls){
 const seen=new Set();
 for(const b of balls){
  if(!Array.isArray(b)||b.length!==3||!Number.isInteger(b[0])||b[0]<0||b[0]>15||seen.has(b[0])||
     !Number.isFinite(b[1])||!Number.isFinite(b[2])||b[1]<0||b[1]>1||b[2]<0||b[2]>1)throw Error('Invalid exercise ball positions.');
  seen.add(b[0]);
 }
 if(!seen.has(0))throw Error('Exercise has no cue ball.');
}
function layoutFile(d,variant){
 checkBalls(variant.balls);
 const {balls}=geometry.checkedStarts(variant.balls.map(([id,nx,ny])=>({id,n:id?String(id):'CB',x:nx*L,y:ny*W,active:true})));
 const cue=balls.find(b=>!b.id),ob=balls.find(b=>b.id);
 const name=lessons.content(d).title.slice(0,60);
 return {format:'billiards-trainer',version:1,kind:'layout',name,layout:{name,tableL:L,tableW:W,ballR:R,
   tableType:'pool',ballSet:'classic',setupMode:'custom',balls,freeAim:ob?{x:ob.x,y:ob.y}:{x:cue.x<L/2?L-R:R,y:cue.y}}};
}
function getData(){return reading||=(fetch(DATA).then(r=>{if(!r.ok)throw Error('The exercise catalog could not be opened.');return r.json();}).then(verifyCatalog).catch(e=>{reading=null;throw e;}));}
function element(t,cl,txt){const n=document.createElement(t);if(cl)n.className=cl;if(txt)n.textContent=txt;return n;}
function button(txt,fn){const b=element('button','',txt);b.type='button';b.addEventListener('click',fn);return b;}
function matches(d,query){
 const m=/^(?:lesson\s*|#\s*)?(\d+)$/.exec(query);
 if(m)return lessons.number(d)===Number(m[1]);
 const c=lessons.content(d);
 return [c.title,d.skill,c.why,CATALOGS[d.catalog]].join(' ').toLowerCase().includes(query);
}
function mount(container,onSent){
 const box=element('section','trainerDrillLibrary');box.setAttribute('aria-label','Practice Drill Library');
 const heading=element('h3','','Practice Drill Library');
 const intro=element('p','drillNote','Choose an exercise to read the directions and see the setup. Keep the hint closed for your first attempt.');
 const catalogs=element('div','drillCatalogs');catalogs.setAttribute('role','group');catalogs.setAttribute('aria-label','Drill catalogs');
 const catalogButtons=new Map();
 const filters=element('div','drillFilters');
 const search=element('input');search.type='search';search.placeholder='Search by skill, drill or lesson #';search.setAttribute('aria-label','Search practice drills');
 filters.append(search);
 const message=element('p','drillNote','Loading drill library…');message.setAttribute('role','status');
 const result=element('div','drillResults');const nav=element('div','drillPages');
 box.append(heading,intro,catalogs,filters,message,result,nav);
 const preview=element('dialog','drillLessonDialog');
 preview.id='drillLessonPreview';preview.setAttribute('aria-labelledby','drillLessonTitle');preview.dataset.learningNavigation='1';preview.dataset.ownWindowControls='';
 // A lesson can reopen the hub while the Tools drawer is inert.
 document.body.append(preview);
 const view=root.BilliardsDrillScenes;
 let data=[],page=0,category='',focusReturn=null,restoreFocus=true;
 let lessonCatalog=[],lessonIndex=0,lessonSwipe=null,suppressSwipeClick=0,handledTap=null;
 const remembered=new Map();
 let latest=null;
 const storeKey='billiards-drill-last-lesson';
 const isLesson=()=>preview.dataset.screen==='lesson';
 function announceError(error){message.textContent=error.message;}
 async function ensureData(){
  if(!data.length){
   data=await getData();
   const counts={};let total=0;
   for(const d of data)if(lessons.isLead(d)){counts[d.catalog]=(counts[d.catalog]||0)+1;total++;}
   for(const [key,b] of catalogButtons)b.lastChild.textContent=String(key?counts[key]:total);
  }
  return data;
 }
 function openOverlay(){if(!preview.open)preview.showModal();}
 function remember(d){
  remembered.set(d.catalog,d.id);latest=d.id;
  try{root.localStorage.setItem(storeKey,d.id);}catch(_){}
 }
 function lastId(){try{return latest||root.localStorage.getItem(storeKey);}catch(_){return latest;}}
 for(const [key,label] of [['','All catalogs'],...Object.entries(CATALOGS)]){
  const pick=button('',()=>{category=key;change();});
  pick.append(element('strong','',label),element('small','',String(key?expected[key]:Object.values(expected).reduce((a,b)=>a+b,0))));
  pick.setAttribute('aria-pressed',String(key===category));catalogButtons.set(key,pick);catalogs.append(pick);
 }
 preview.addEventListener('close',()=>{
  if(preview.open)return;
  const row=focusReturn,shouldRestore=restoreFocus;
  focusReturn=null;
  if(shouldRestore&&row?.isConnected&&row.getClientRects().length)row.focus({preventScroll:true});
 });
 preview.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(isLesson()||preview.dataset.screen==='catalog')showHub(true);else close();return;}
  if(!isLesson()||e.target.closest('input,select,textarea,[contenteditable]'))return;
  const directions={ArrowLeft:['lesson',-1],ArrowRight:['lesson',1],ArrowUp:['category',-1],ArrowDown:['category',1]};
  const action=directions[e.key];
  if(!action||(action[0]==='category'&&e.target.closest('.drillLessonText')))return;
  e.preventDefault();e.stopPropagation();navigate(action[0],action[1],true);
 });
 preview.addEventListener('cancel',e=>{e.preventDefault();if(isLesson()||preview.dataset.screen==='catalog')showHub(true);else close();});
 preview.addEventListener('pointerdown',e=>{
  if(!isLesson()||e.isPrimary===false||e.button!==0||e.target.closest('select,input,textarea'))return;
  suppressSwipeClick=0;handledTap=null;
  const details=e.target.closest('.drillLessonText');
  lessonSwipe={id:e.pointerId,x:e.clientX,y:e.clientY,time:performance.now(),category:!details,
   button:e.target.closest('button'),details,scrollTop:details?.scrollTop||0,axis:null};
 });
 preview.addEventListener('pointermove',e=>{
  const start=lessonSwipe;
  if(!start?.details||start.id!==e.pointerId||e.pointerType!=='touch')return;
  const dx=Math.abs(e.clientX-start.x),dy=e.clientY-start.y;
  if(!start.axis&&Math.max(dx,Math.abs(dy))>8)start.axis=Math.abs(dy)>dx?'reading':'lesson';
  if(start.axis==='reading')start.details.scrollTop=start.scrollTop-dy;
 });
 preview.addEventListener('pointercancel',e=>{if(lessonSwipe?.id===e.pointerId)lessonSwipe=null;});
 preview.addEventListener('pointerup',e=>{
  const start=lessonSwipe;
  if(!start||start.id!==e.pointerId)return;
  lessonSwipe=null;
  if(!isLesson()||performance.now()-start.time>1500||(e.pointerType==='mouse'&&window.getSelection()?.toString()))return;
  if(start.axis==='reading'){suppressSwipeClick=performance.now()+350;return;}
  const dx=e.clientX-start.x,dy=e.clientY-start.y;
  const result=view.swipeCommand(dx,dy,preview.clientWidth,preview.clientHeight,start.category);
  if(!result){
   // A touch tap must still activate its control even when the browser withholds a click after dragging.
   const control=start.button;
   if(e.pointerType==='touch'&&control&&!control.disabled&&control.isConnected&&control.contains(e.target)&&Math.hypot(dx,dy)<=10){
    e.preventDefault();handledTap={control,until:performance.now()+420};control.click();
   }
   return;
  }
  e.preventDefault();suppressSwipeClick=performance.now()+350;navigate(result.axis,result.step);
 });
 preview.addEventListener('click',e=>{
  const now=performance.now();
  if(e.detail&&(now<suppressSwipeClick||(handledTap&&now<handledTap.until&&handledTap.control.contains(e.target)))){
   e.preventDefault();e.stopImmediatePropagation();
  }
 },true);
 function close(restore=true){if(preview.open){restoreFocus=restore;lessonSwipe=null;preview.close();}}
 function learningButton(){const b=button('Learning',()=>showHub(true));b.className='drillBackToHub';b.setAttribute('aria-label','Return to Learning home');return b;}
 function showHub(focus=false){
  preview.dataset.screen='hub';delete preview.dataset.scene;lessonSwipe=null;
  const hub=element('div','drillHub');
  const name=element('h2','drillVisuallyHidden','Learning');name.id='drillLessonTitle';
  const art=element('img','drillHubImage');art.src=view.hubArt;art.alt='';
  hub.append(name,art);
  const visibleError=element('p','drillHubMessage');visibleError.setAttribute('role','status');
  const run=fn=>async()=>{try{await ensureData();fn();}catch(e){visibleError.textContent=e.message;}};
  const go=(key)=>openCategory(key);
  for(const [i,key] of view.order.entries()){
   const b=button(CATALOGS[key],run(()=>go(key)));b.className='drillHubHotspot';
   b.style.setProperty('--x',i%2?'72.10%':'45.35%');b.style.setProperty('--y',[6.55,37.16,66.20][Math.floor(i/2)]+'%');
   b.dataset.catalog=key;hub.append(b);
  }
  const first=button('Start Here',run(()=>go(view.order[0])));first.className='drillHubHotspot drillHubStart';
  const resume=button('Continue Practice',run(()=>{const d=data.find(x=>x.id===lastId());if(d)show(d);else go(view.order[0]);}));resume.className='drillHubHotspot drillHubResume';
  const browse=button('Browse all drills',run(showCatalog));browse.className='drillHubBrowse';
  const dismiss=button('Close',()=>close());dismiss.className='drillLessonClose';dismiss.setAttribute('aria-label','Close Learning');
  hub.append(first,resume,visibleError);
  const tools=element('div','drillHubTools');tools.append(browse,dismiss);
  preview.replaceChildren(hub,tools);
  openOverlay();if(focus)first.focus({preventScroll:true});
 }
 function showCatalog(){
  preview.dataset.screen='catalog';delete preview.dataset.scene;lessonSwipe=null;
  category='';page=0;search.value='';
  heading.id='drillLessonTitle';
  const actions=element('div','drillLibraryActions');actions.append(learningButton(),button('Close',()=>close()));
  preview.replaceChildren(actions,box);list();openOverlay();search.focus({preventScroll:true});
 }
 function list(){
  const query=search.value.trim().toLowerCase();
  const exactNumber=/^(?:lesson\s*|#\s*)?\d+$/.test(query);
  const found=data.filter(d=>(!category||category===d.catalog)&&(exactNumber||lessons.isLead(d))&&(!query||matches(d,query)));
  const max=Math.max(1,Math.ceil(found.length/PAGE));page=Math.min(page,max-1);
  message.textContent=found.length+' '+(found.length===1?'exercise':'exercises')+(found.length>PAGE?' · '+(page+1)+' of '+max+' pages':'');
  for(const [key,b]of catalogButtons)b.setAttribute('aria-pressed',String(key===category));
  result.replaceChildren();nav.replaceChildren();
  for(const d of found.slice(PAGE*page,PAGE*(page+1))){
   const row=button('',()=>show(d));row.className='drillResult';row.setAttribute('aria-haspopup','dialog');row.append(element('strong','',lessons.content(d).title),element('small','',CATALOGS[d.catalog]+' · Lesson #'+lessons.number(d)));
   result.append(row);
  }
  if(max>1){
   const prev=button('Previous',()=>{page--;list();}), next=button('Next',()=>{page++;list();});
   prev.disabled=page===0;next.disabled=page>=max-1;nav.append(prev,next);
  }
 }
 function segment(heading,text){const s=element('section','drillTeaching');s.append(element('h3','',heading),element('p','',text));return s;}
 function show(d){
  restoreFocus=true;lessonSwipe=null;
  lessonCatalog=data.filter(item=>item.catalog===d.catalog&&lessons.isLead(item)).sort((a,b)=>a.sourceId-b.sourceId);
  lessonIndex=lessonCatalog.findIndex(item=>lessons.number(item)===lessons.lead(d));
  renderLesson(d);openOverlay();
  preview.querySelector('.drillBackToHub')?.focus({preventScroll:true});
 }
 function openCategory(key){
  const saved=data.find(d=>d.id===remembered.get(key))||data.find(d=>d.id===view.scenes[key].featured)||data.find(d=>d.catalog===key&&d.variants.length);
  if(saved)show(saved);
 }
 function navigate(axis,step,focus=false){
  const d=lessonCatalog[lessonIndex];if(!preview.open||!d||!isLesson())return;
  if(axis==='category'){openCategory(view.moveCategory(d.catalog,step));}
  else if(lessonCatalog.length>1){lessonIndex=view.wrap(lessonIndex+step,lessonCatalog.length);renderLesson(lessonCatalog[lessonIndex]);}
  if(focus)preview.querySelector('#drillLessonTitle')?.focus({preventScroll:true});
 }
 function renderLesson(d){
  const style=view.scenes[d.catalog],selection=lessons.collection(d,data),lesson=lessons.content(selection.lead),variants=selection.choices;
  remember(d);
  preview.dataset.screen='lesson';preview.dataset.scene=d.catalog;
  preview.style.setProperty('--drill-accent',style.color);
  const stage=element('div','drillLessonStage');stage.dataset.copy=style.copy;
  stage.style.setProperty('--room-art','url("'+view.scenePath(d.catalog)+'")');
  if(style.fullField)stage.dataset.fullField='';
  const figure=element('figure','drillSceneFigure');
  const diagram=element('div','drillBoard');
  const caption=element('figcaption','drillVisuallyHidden');figure.append(diagram,caption);
  const controls=element('div','drillSceneControls');
  const dismiss=button('×',()=>close());dismiss.className='drillLessonClose';dismiss.setAttribute('aria-label','Close lesson preview');
  controls.append(learningButton(),dismiss);
  const copy=element('article','drillSceneCopy');
  const tag=element('p','drillCategoryTag',CATALOGS[d.catalog]+' · Lesson #'+lesson.number);
  const title=element('h2','',lesson.title);title.id='drillLessonTitle';title.tabIndex=-1;
  const challenge=element('p','drillChallenge',lesson.what);
  const diagramLabel=element('p','drillDiagramLabel','Overhead setup');diagramLabel.hidden=true;
  let file=null,forceFull=false,mediaClipped=false,overhead=false,variantIndex=selection.initial,revision=0;
  const notice=element('p','drillNotice');notice.setAttribute('role','status');
  const text=element('div','drillLessonText');
  text.id='drillLessonDetails';text.hidden=true;text.tabIndex=0;text.setAttribute('role','region');text.setAttribute('aria-label','Lesson details');
  const directions=button('Directions',()=>{
   const open=text.hidden;
   text.hidden=!open;challenge.hidden=open;copy.classList.toggle('drillReading',open);
   directions.textContent=open?'Back to challenge':'Directions';directions.setAttribute('aria-expanded',String(open));
  });
  directions.className='drillTextAction';directions.setAttribute('aria-controls',text.id);directions.setAttribute('aria-expanded','false');
  const hint=element('div','drillHint'),hintCopy=element('p','',lesson.hint);hintCopy.hidden=true;
  const hintToggle=button('Show assistance',()=>{hintCopy.hidden=!hintCopy.hidden;hintToggle.textContent=hintCopy.hidden?'Show assistance':'Hide assistance';hintToggle.setAttribute('aria-expanded',String(!hintCopy.hidden));});
  hintCopy.id='drillLessonHint';hintToggle.className='drillTextAction';hintToggle.setAttribute('aria-controls',hintCopy.id);hintToggle.setAttribute('aria-expanded','false');
  hint.append(hintToggle,hintCopy);
  const cycle=button('',()=>{variantIndex=view.wrap(variantIndex+1,variants.length);render();});
  cycle.className='drillTextAction drillStartingPosition';cycle.hidden=variants.length<2;
  const full=button('See full setup',()=>{forceFull=!forceFull;render();});
  full.className='drillTextAction drillFullLayoutButton';full.hidden=true;full.setAttribute('aria-pressed','false');
  const howSection=segment('How',lesson.how), whySection=segment('Why',lesson.why), focusSection=segment('What to notice',lesson.focus);
  text.replaceChildren(howSection,cycle,full,whySection,focusSection,hint);
  copy.append(tag,title,challenge,diagramLabel,directions,text,notice);
  function loadStart(index,prepared){
   const {d:origin,v}=variants[index],nextFile=prepared||layoutFile(origin,v);
   const teaching=lessons.coaching(origin,v);
   if(teaching.aim)nextFile.layout.freeAim={x:teaching.aim[0]*L,y:teaching.aim[1]*W};
   const mark=teaching.bank||teaching.pocket,object=nextFile.layout.balls.find(b=>b.id===teaching.target);
   if(!teaching.aim&&mark&&object){
    const dx=mark[0]*L-object.x,dy=mark[1]*W-object.y,length=Math.hypot(dx,dy);
    if(length>R)nextFile.layout.freeAim={x:object.x-2*R*dx/length,y:object.y-2*R*dy/length};
   }
   const scene={file:nextFile,drill:true,lessonNumber:teaching.number,controls:{shot2Enabled:false}};
   if(teaching.start)Object.assign(scene.controls,teaching.start);
   const ok=root.billiardsTourBridge?.loadLesson(scene);
   if(!ok)return null;
   return {lesson:teaching,layout:nextFile.layout};
  }
  const send=button('Send to Trainer Table',()=>{
   if(!file)return;
   try{
    const first=loadStart(variantIndex,file);
    if(!first)throw Error('Wait for the balls to stop, then try again.');
    root.BilliardsDrillCoach?.open(first.lesson,first.layout,{index:variantIndex,count:variants.length,load:loadStart,onLibrary:()=>showHub(true)});
    close(false);onSent?.();
   }catch(e){notice.textContent=e.message;}
  });
  send.className='drillSend';send.hidden=!variants.length||lesson.readOnly===true;
  stage.append(figure,copy,controls,send);preview.replaceChildren(stage);
  function fullState(){
   full.hidden=overhead||!(file&&(mediaClipped||forceFull));
   full.setAttribute('aria-pressed',String(forceFull));
   full.textContent=forceFull?'Back to room view':'See full setup';
  }
  async function render(){
   const ticket=++revision;
   const current=()=>ticket===revision&&diagram.isConnected;
   const choice=variants[variantIndex],v=choice?.v,origin=choice?.d??d;
   const live=lessons.content(origin);
   if(!cycle.hidden)cycle.textContent=(choice?.label&&!/^Page/.test(choice.label)?choice.label:'Starting position '+(variantIndex+1)+' of '+variants.length)+' · Change';
   if(variants.length>1&&origin!==d)remember(origin);
   tag.textContent=CATALOGS[d.catalog]+' · Lesson #'+lesson.number;
   if(live.number!==lesson.number)tag.textContent+=' · Start #'+live.number;
   challenge.textContent=live.what;
   howSection.lastChild.textContent=live.how;
   whySection.lastChild.textContent=live.why;
   focusSection.lastChild.textContent=live.focus;
   hintCopy.textContent=live.hint;
   file=null;send.disabled=true;notice.textContent=lesson.readOnly?'Setup study only':!variants.length?'No playable preset':'';
   overhead=false;diagramLabel.hidden=true;
   stage.classList.toggle('drillFullLayout',forceFull);stage.classList.remove('drillOverhead');
   const canvas=element('canvas','drillPreviewCanvas');canvas.setAttribute('role','img');
   const count=(v?.balls.length||0)+' balls';canvas.setAttribute('aria-label','Trainer table preview with '+count);
   diagram.replaceChildren(canvas);
   try{
    if(v)file=layoutFile(origin,v);
    overhead=!!file&&view.needsOverhead(file.layout,d.catalog);
    send.disabled=!file;fullState();
    if(overhead){
     stage.classList.add('drillFullLayout','drillOverhead');diagramLabel.hidden=false;
     await view.renderOverhead(canvas,file.layout,root.billiardsTourBridge.practiceTableArtwork(),root.BilliardsBallArt);
     if(current())caption.textContent=count+' · Overhead setup';
     return;
    }
    if(forceFull&&file){await renderTablePreview(canvas,file.layout);if(current())caption.textContent=count+' · Full setup';return;}
    const {clipped}=await view.renderScene(canvas,file?.layout,d.catalog,root.BilliardsBallArt);
    if(!current())return;
    mediaClipped=Boolean(clipped);fullState();
    caption.textContent=file?count+' · Category setup':'No playable preset';
   }catch(e){
    if(!current())return;
    if(file&&!forceFull){
     try{forceFull=true;stage.classList.add('drillFullLayout');fullState();await renderTablePreview(canvas,file.layout);return;}catch(_){}
    }
    if(!current())return;
    diagram.replaceChildren(element('div','drillNoPreview','Table preview unavailable'));
    notice.textContent='The table preview could not open. Try another lesson.';
   }
  }
  render();
 }
 function change(){page=0;list();}
 search.addEventListener('input',change);
 function open(){
  if(!preview.open)focusReturn=document.activeElement;
  restoreFocus=true;showHub();ensureData().catch(announceError);
 }
 return {open,close};
}
const api={verifyCatalog,layoutFile,previewBallPosition,previewBallSprites,renderTablePreview,mount};
if(typeof module==='object'&&module.exports)module.exports=api;else root.BilliardsTrainerDrills=api;
})(typeof window!=='undefined'?window:globalThis);
