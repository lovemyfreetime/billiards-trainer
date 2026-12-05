/* APA/CPA handicapped head-to-head 8-Ball and 9-Ball, league years 26/27–28/29.
   Reference: https://rules.poolplayers.com/ . This is a scoring implementation,
   not a reproduction of the handbook or an official skill-level calculator. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BilliardsApa=api;})(globalThis,function(){'use strict';
const queues={apa8:'eight',apa9:'nine'},names={eight:'APA 8-ball',nine:'APA 9-ball'};
const nineTargets=[14,19,25,31,38,46,55,65,75];
// Row = shooter SL 2…7; column = opposing SL 2…7.
const eightTargets=[[2,2,2,2,2,2],[3,2,2,2,2,2],[4,3,3,3,3,2],[5,4,4,4,4,3],[6,5,5,5,5,4],[7,6,5,5,5,5]];
// Minimum losing-player ball count for each 19–1 … 12–8 split, by SL.
const nineBands=[[3,4,5,7,8,9,11,12],[4,6,8,9,11,13,15,17],[5,7,10,12,15,17,20,22],
 [6,9,12,15,19,22,25,28],[7,11,15,19,23,27,30,34],[9,13,18,23,28,32,37,41],
 [11,16,22,27,33,38,44,50],[14,20,27,33,40,46,53,59],[18,25,32,39,47,54,61,68]];
function matchPoints(game,score,levels,winner){
 const loser=1-winner,need=targets(game,levels)[loser],lost=score[loser];
 const points=game==='nine'?nineBands[levels[loser]-1].filter(n=>lost>=n).length:lost===0?0:lost===need-1?1:0;
 const won=game==='nine'?20-points:lost===0?3:2;
 return winner===0?[won,points]:[points,won];
}
const pockets=['Head left','Head right','Side left','Side right','Foot left','Foot right'];
const railNames=['left rail','right rail','top rail','bottom rail'];
const lagFacesBySeat=[Object.freeze([1,2]),Object.freeze([2,1])];
// The shot engine uses ids 0 and 1 for the active and inactive lag balls.
// The faces follow the assigned seat, not the simulation slot or ball position.
function lagFaces(s){return s?.apa?.stage==='lag'&&s.apa.lagPlay&&s.phase!=='ended'?lagFacesBySeat[s.seats[1]?.id===s.turn?1:0]:null;}
const group=id=>id>0&&id<8?'solids':id>8&&id<=15?'stripes':null;
const other=i=>1-i;
const flip=g=>g==='solids'?'stripes':'solids';
const copy=o=>JSON.parse(JSON.stringify(o));
const ids=layout=>layout.balls.filter(b=>!b.marker&&b.active!==false).map(b=>b.id);
const onTable=(layout,id)=>layout.balls.find(b=>b.id===id&&b.active!==false&&!b.marker);
const levelValid=(game,n)=>Number.isSafeInteger(n)&&(game==='eight'?n>=2&&n<=7:game==='nine'&&n>=1&&n<=9);
function configure(game,levels,version=1){
 if(!Array.isArray(levels)||levels.length!==2||!levels.every(n=>levelValid(game,n)))throw Error('Choose two valid APA skill levels.');
 if(version!==1&&version!==2)throw Error('Update Cue Play for this APA match.');
 return {version,game,levels:[...levels]};
}
function targets(game,levels){
 const [a,b]=configure(game,levels).levels;
 return game==='eight'?[eightTargets[a-2][b-2],eightTargets[b-2][a-2]]:[nineTargets[a-1],nineTargets[b-1]];
}
function init(config){
 const {game,levels,version}=configure(config?.game,config?.levels,config?.version);
 return {game,levels,targets:targets(game,levels),stage:'lag',lag:null,breaker:null,rack:1,groups:[null,null],marker:null,defensive:false,
  ...(version===2?{lagPlay:{attempt:1,results:[null,null]}}:{}),
  hand:null,defenses:[0,0],innings:0,dead:0,rackDead:0,rackPoints:[0,0],rackVisits:0,finished:[],winner:null,matchPoints:null,
  timeouts:[0,0],clock:null,ruling:null,frozen:null,spotLater:[],review:null,notes:[],message:version===2?'Each player takes one lag. The closest legal ball wins the break.':'Record the lag winner to begin.'};
}
function buildLag(snapshot,i=0,previous=null){
 const l=snapshot.layout,pool=l.tableType==='pool',L=pool?l.tableL:2.54,W=pool?l.tableW:1.27,R=pool&&l.ballR>0?l.ballR:.028575;
 const x=.20*L,lane=j=>W*(j===0?.28:.72),y=lane(i),balls=[{id:0,n:'CB',x,y,active:true}];
 const otherBall=i===0?{x,y:lane(1)}:previous?.rest;
 if(otherBall)balls.push({...otherBall,id:1,n:'1',active:true});
 return {...snapshot,layout:{...l,tableL:L,tableW:W,ballR:R,tableType:'pool',ballSet:pool?l.ballSet:'classic',clothNap:0,setupMode:'custom',allowMissingCueBall:false,balls,annotations:null,freeAim:{x:L-R,y}},
  state:{...snapshot.state,speed:1.5,follow:0,sideSpin:0,pocketedLog:[]}};
}
function buildRack(snapshot,game,number=1){
 const l=snapshot.layout,isPool=l.tableType==='pool',L=isPool?l.tableL:2.54,W=isPool?l.tableW:1.27,R=(isPool&&l.ballR>0)?l.ballR:.028575;
 const seed=(Math.imul(number,0x9e3779b1)>>>0)||1;
 let x=seed;
 const numbers=Array.from({length:game==='eight'?15:9},(_,j)=>j+1).filter(id=>game==='eight'?id!==8:id!==1&&id!==9);
 for(let i=numbers.length-1;i>0;i--){x^=x<<13;x^=x>>>17;x^=x<<5;const j=(x>>>0)%(i+1);[numbers[i],numbers[j]]=[numbers[j],numbers[i]];}
 const take=(k)=>numbers.splice(0,k);
 const rows=game==='eight'?[take(1),take(2),[...take(1),8,...take(1)],take(4),take(5)]:[[1],take(2),[...take(1),9,...take(1)],take(2),take(1)];
 const step=2.005*R;
 const balls=[{id:0,n:'CB',x:L*.2,y:W*.5,active:true},...rows.flatMap((row,j)=>row.map((id,i)=>({id,n:String(id),
  x:L*.75+j*step*Math.sqrt(3)/2,y:W/2+(i-(row.length-1)/2)*step,active:true})))];
 return {...snapshot,layout:{...l,tableL:L,tableW:W,ballR:R,tableType:'pool',ballSet:isPool?l.ballSet:'classic',clothNap:0,setupMode:'custom',allowMissingCueBall:false,balls,annotations:null,freeAim:{x:L*.75,y:W*.5}},state:{...snapshot.state,pocketedLog:[]}};
}
function clearShot(a){
 a.defensive=false;a.frozen=null;a.clock=null;a.ruling=null;a.review=null;
}
function opening(a,next,i,advance=false){
 if(advance)a.rack++;
 a.stage='break';a.breaker=i;a.groups=[null,null];a.hand='kitchen';a.rackDead=0;a.rackPoints=[0,0];a.rackVisits=0;
 a.timeouts=[0,0];a.spotLater=[];clearShot(a);
 next.snapshot=buildRack(next.snapshot,a.game,a.rack);
 next.turn=next.seats[i].id;
}
function nearestSpot(l,id){
 const r=l.ballR,L=l.tableL,y=l.tableW/2,dist=r*2+1e-6,foot=L*.75;
 const blockers=l.balls.filter(b=>b.active!==false&&Math.abs(b.y-y)<dist).map(b=>{
  const d=Math.sqrt(Math.max(0,dist*dist-(b.y-y)**2));return [b.x-d,b.x+d];
 });
 const isFree=x=>x>=r&&x<=L-r&&blockers.every(([a,b])=>x<=a||x>=b);
 const trails=[foot,...blockers.map(([,b])=>b+1e-6)].filter(x=>x>=foot).sort((a,b)=>a-b);
 const fronts=[...blockers.map(([a])=>a-1e-6),r].filter(x=>x<=foot).sort((a,b)=>b-a);
 const x=[...trails,...fronts].find(isFree);
 if(x===undefined)throw Error('There is no room to spot the ball.');
 return {id,n:String(id),x,y,active:true};
}
function spot(snapshot,spots){
 if(!spots.length)return snapshot;
 const wanted=[...new Set(spots)].sort((a,b)=>a-b),l={...snapshot.layout,balls:snapshot.layout.balls.filter(b=>!wanted.includes(b.id))};
 for(const id of wanted)l.balls.push(nearestSpot(l,id));
 return {...snapshot,layout:l,state:{...snapshot.state,pocketedLog:(snapshot.state?.pocketedLog||[]).filter(id=>!wanted.includes(id))}};
}
function ensureCue(snapshot,hand){
 if(!hand)return snapshot;
 const l=snapshot.layout,r=l.ballR,L=l.tableL,W=l.tableW,b=l.balls.filter(x=>x.id!==0);
 const old=onTable(l,0);
 const allowed=(x,y)=>x>=r&&y>=r&&y<=W-r&&x<=(hand==='kitchen'?L*.25-1e-6:L-r)&&b.every(o=>Math.hypot(o.x-x,o.y-y)>=r*2-1e-6);
 if(old&&allowed(old.x,old.y))return snapshot;
 // A scratch may leave no cue on cloth. Provide a legal starting position for
 // the incoming player, who can then adjust it under ball-in-hand rules.
 const picks=[];
 for(let x=r;x<(hand==='kitchen'?L*.25:L-r);x+=r)for(let y=r;y<W-r;y+=r)picks.push([x,y]);
 picks.sort((a,b)=>Math.hypot(a[0]-L*.2,a[1]-W*.5)-Math.hypot(b[0]-L*.2,b[1]-W*.5));
 const selected=picks.find(([x,y])=>allowed(x,y));if(!selected)throw Error('There is no legal cue-ball placement.');
 return {...snapshot,layout:{...l,allowMissingCueBall:false,balls:[{id:0,n:'CB',x:selected[0],y:selected[1],active:true},...b]}};
}
function setupIssue(s,before){
 const restore=message=>({restore:true,message}),notice=message=>({message});
 const a=s.apa;
 if(!a||!(a.stage==='lag'?a.lagPlay:['break','play'].includes(a.stage)))return notice('Wait for the league match to be ready.');
 const l=s.snapshot.layout,c=before?.layout;
 if(!c||['tableType','tableL','tableW','ballR','ballSet','muRoll','muSlide','clothNap'].some(k=>c[k]!==l[k]))return restore('This table differs from the saved APA match.');
 if(['muBall','ballRest','railRest','railTang','cueEndmassRatio','tableRest','bedImpactMu'].some(k=>before.state?.[k]!==s.snapshot.state?.[k]))return restore('The table settings differ from the saved APA match.');
 const expected=ids(l).slice().sort((x,y)=>x-y),actual=ids(c).slice().sort((x,y)=>x-y);
 if(expected.join()!==actual.join())return restore('The balls on this table differ from the saved APA match.');
 for(const id of expected){
  if(id===0&&a.hand)continue;
  const x=onTable(l,id),y=onTable(c,id);
  if(Math.hypot(x.x-y.x,x.y-y.y)>0.00001)return restore((id===0?'The cue ball':'Ball '+id)+' differs from its position in the saved APA match.');
 }
 const cue=onTable(c,0),r=l.ballR;
 // Without ball in hand the shooter must play the cue where the last shot
 // left it, including a pocket shelf. Placement bounds apply only in hand.
 if(!cue||a.hand&&(cue.x<r-1e-6||cue.x>l.tableL-r+1e-6||cue.y<r-1e-6||cue.y>l.tableW-r+1e-6))return notice('Place the cue ball fully on the cloth.');
 if(a.hand==='kitchen'&&cue.x>=l.tableL*.25)return notice('Place the center of the cue ball behind the head string.');
 if(a.hand&&c.balls.some(o=>o.id!==0&&!o.marker&&o.active!==false&&Math.hypot(cue.x-o.x,cue.y-o.y)<r*2-1e-5))return notice('Keep the cue ball clear of the other balls.');
 return null;
}
const setupProblem=(s,before)=>setupIssue(s,before)?.message||null;
function recoverySnapshot(s,before){
 if(!before||!setupIssue(s,before)?.restore)return null;
 const saved=s.snapshot,local=before.layout,l=saved.layout,state={...saved.state};
 let layout={...l},cue=onTable(l,0);
 const sameCloth=local&&['tableType','tableL','tableW','ballR'].every(k=>local[k]===l[k]);
 const localCue=sameCloth?onTable(local,0):null;
 if(s.apa.hand&&cue&&localCue){
  const placed={...cue,x:localCue.x,y:localCue.y};
  const candidate={...layout,balls:l.balls.map(b=>b===cue?placed:b)};
  if(!setupProblem(s,{...saved,layout:candidate})){layout=candidate;cue=placed;}
 }
 // Keep the player's stroke controls and aim direction, not any unconfirmed
 // ball movement or table settings. The caller still requires a new Shoot tap.
 const aim=local?.freeAim;
 if(cue&&localCue&&Number.isFinite(aim?.x)&&Number.isFinite(aim?.y))layout.freeAim={x:cue.x+(aim.x-localCue.x),y:cue.y+(aim.y-localCue.y)};
 for(const key of ['speed','follow','sideSpin','cueElevationDeg'])if(Number.isFinite(before.state?.[key]))state[key]=before.state[key];
 if(typeof before.state?.airbornePhysics==='boolean')state.airbornePhysics=before.state.airbornePhysics;
 return {...saved,layout,state};
}
function livePlayer(s,id){return s.seats.findIndex(p=>p.id===id);}
function pass(a,next,i,miss=true){
 next.turn=next.seats[other(i)].id;
 a.rackVisits++;
 if(miss&&i!==a.lag)a.innings++;
}
function closeRack(a,next,i,detail,stalemate=false){
 if(a.game==='eight'&&!stalemate)next.score[i]++;
 a.finished.push({rack:a.rack,winner:stalemate?null:i,points:a.rackPoints.slice(),dead:a.rackDead,detail,innings:a.innings});
 if(!stalemate&&next.score[i]>=a.targets[i]){a.stage='done';a.winner=i;a.matchPoints=matchPoints(a.game,next.score,a.levels,i);a.hand=null;clearShot(a);return;}
 opening(a,next,i,true);
}
function reportCheck(r,s,before,after,removed){
 const f=r?.apa;
 if(!f||typeof f.preRail!=='boolean'||!Array.isArray(f.pots)||!Array.isArray(f.rails)||!Array.isArray(f.off)||f.pots.length>16||f.rails.length>96||f.off.length>16)throw Error('Missing APA shot evidence.');
 const was=ids(before.layout),stayed=ids(after.layout),valid=n=>Number.isInteger(n)&&was.includes(n);
 if(['tableType','tableL','tableW','ballR','ballSet'].some(k=>before.layout[k]!==after.layout[k])||f.pots.some(row=>!Array.isArray(row)||row.length!==2||!valid(row[0])||!Number.isInteger(row[1])||row[1]<-1||row[1]>5)||
    f.rails.some(row=>!Array.isArray(row)||row.length!==2||!valid(row[0])||!railNames.includes(row[1]))||
    f.off.some(n=>!valid(n))||r.first!==null&&(!valid(r.first)||r.first===0))throw Error('Invalid APA shot evidence.');
 const losses=[...new Set([...f.pots.map(x=>x[0]),...f.off])].filter(n=>n!==0).sort((a,b)=>a-b);
 if([...new Set(removed)].sort((a,b)=>a-b).join()!==losses.join()||stayed.some(n=>!was.includes(n)||losses.includes(n))||
    was.some(n=>n!==0&&!losses.includes(n)&&!stayed.includes(n)))throw Error('The table and APA shot evidence do not agree.');
 const potIds=f.pots.map(x=>x[0]),offIds=f.off;
 if(new Set(potIds).size!==potIds.length||new Set(offIds).size!==offIds.length||offIds.some(n=>potIds.includes(n))||
    r.scratch!==(potIds.includes(0)||offIds.includes(0)))throw Error('Invalid APA pocket or scratch evidence.');
 return f;
}
function shot(s,next,op,manual=false){
 const before=op.before||s.snapshot,problem=setupProblem(s,before);
 if(problem)throw Error(problem);
 if(s.apa.clock||s.apa.ruling)throw Error('Finish the time-out or ruling first.');
 const a=copy(s.apa),i=livePlayer(s,s.turn),opp=other(i),was=ids(before.layout);
 const r=op.report,f=reportCheck(r,s,before,op.snapshot,op.removed);
 if(a.stage==='lag'){takeLag(s,next,a,i,op,f);return;}
 const pure=a.stage==='break',eight=a.game==='eight',first=r.first,pots=f.pots.filter(([id])=>id>0).map(([id])=>id),
  off=f.off.filter(id=>id>0),objectRails=new Set(f.rails.map(([id])=>id).filter(id=>id>0));
 const owned=a.groups[i],onEight=eight&&!!owned&&!was.some(id=>group(id)===owned)&&!a.spotLater.some(item=>item.group===owned);
 const legalFirst=pure?(eight?before.layout.balls.filter(b=>b.id>0).sort((l,r)=>l.x-r.x).slice(0,3).some(b=>b.id===first):first===1):
  eight?(onEight?first===8:owned?group(first)===owned:first!==8&&first!==null):first===Math.min(...was.filter(n=>n>0));
 next.apa=a;next.score=s.score.slice();next.snapshot=op.snapshot;next.lastShot=op.shot;
 const called=a.marker,frozen=a.frozen,wasDefense=a.defensive;
 if(wasDefense)a.defenses[i]++;
 clearShot(a);
 if(pure&&(!legalFirst||f.preRail||(!pots.length&&objectRails.size<4))){
  const swap=first!==null&&r.scratch;
  if(swap&&i!==a.lag)a.innings++;
  opening(a,next,swap?opp:i);
  next.lastOutcome='rerack';
  a.message=swap?'Illegal break with a scratch. Re-rack and the other player breaks.':'No legal break. Re-rack and the same player breaks.';
  return;
 }
 let failedFrozen=false;
 if(frozen?.ball===first){
  // A mere rebound off the same rail by the declared frozen object ball
  // is not enough. More complex contact combinations may be ruled by both players.
  failedFrozen=!pots.length&&!f.rails.some(([id,rail])=>id===0||id!==0&&id!==first||rail!==frozen.rail);
 }
 const firstBall=onTable(before.layout,first);
 const wrongKitchen=!pure&&a.hand==='kitchen'&&firstBall&&firstBall.x<before.layout.tableL*.25;
 const foul=manual||r.scratch||!legalFirst||wrongKitchen||!pure&&!pots.length&&!r.railAfter&&!off.length||failedFrozen;
 let outcome='miss';
 a.stage='play';a.hand=null;
 if(eight){
  const pocket=f.pots.find(([id])=>id===8)?.[1];
  if(off.includes(8)||onEight&&r.scratch||pocket!==undefined){
   const win=pure?pocket!==undefined&&!foul:pocket!==undefined&&onEight&&!foul&&pocket>=0&&called===pocket;
   if(!pure&&pocket!==undefined&&onEight&&!foul&&pocket>=0&&called===null){
    a.stage='unmarked';a.review={shooter:i,pocket};
    a.message='The 8-ball was made without a marker. The opponent can claim the rack or waive the call.';
    next.lastOutcome='unmarked';return;
   }
   const winner=win?i:opp;
   const detail=win?(pure?'8 on the break':i===a.breaker&&a.rackVisits===0?'8-ball break and run':'8-ball in the marked pocket'):off.includes(8)?'8-ball off the table':onEight&&r.scratch?'Cue-ball scratch while on the 8':!onEight&&!pure?'Early 8-ball':foul?'Foul and 8-ball':'8-ball in the wrong pocket';
   closeRack(a,next,winner,detail);
   next.lastOutcome=win?'rack-win':'rack-loss';a.message=detail+(a.stage==='done'?' · match complete.':' · next rack ready.');return;
  }
  if(!foul&&!owned&&pots.length){
   const p=new Set(pots.map(group).filter(Boolean));
   if(p.size===1){a.groups[i]=[...p][0];a.groups[opp]=flip(a.groups[i]);}
  }
  const made=!foul&&pots.some(id=>!a.groups[i]||a.groups[i]===group(id));
  for(const id of off)a.spotLater.push({id,by:i,group:made&&group(id)===a.groups[i]?a.groups[i]:null});
  const remaining=ids(next.snapshot.layout);
  const spotNow=a.spotLater.filter(o=>o.group?!remaining.some(n=>group(n)===o.group):o.by===i&&!made);
  a.spotLater=a.spotLater.filter(o=>!spotNow.includes(o));
  next.snapshot=spot(next.snapshot,spotNow.map(o=>o.id));
  outcome=made?'made':foul?'foul':'miss';
 }else{
  if(foul){
   const dead=pots.filter(id=>id<9).length;a.dead+=dead;a.rackDead+=dead;
  }else{
   const n=Math.min(a.targets[i]-next.score[i],pots.reduce((sum,id)=>sum+(id===9?2:1),0));
   next.score[i]+=n;a.rackPoints[i]+=n;
   if(pots.includes(9)||next.score[i]>=a.targets[i]){
    const leftover=ids(next.snapshot.layout).filter(id=>id>0&&id<9).length;
    if(pots.includes(9)){a.dead+=leftover;a.rackDead+=leftover;}
    closeRack(a,next,i,pots.includes(9)?pure?'9 on the snap':i===a.breaker&&a.rackVisits===0?'9-ball break and run':'Legal 9-ball':'Point target reached');
    next.lastOutcome='rack-win';a.message=a.stage==='done'?'Point target reached. Match complete.':'9-ball made. Winner breaks again.';return;
   }
  }
  next.snapshot=spot(next.snapshot,[...off,...(foul&&pots.includes(9)?[9]:[])]);
  outcome=foul?'foul':pots.length?'made':'miss';
 }
 if(outcome!=='made')pass(a,next,i);
 if(foul){a.hand=eight&&pure?'kitchen':'table';next.snapshot=ensureCue(next.snapshot,a.hand);}
 next.lastOutcome=outcome;
 a.message=foul?(wrongKitchen?'Contact must be outside the head string. ':failedFrozen?'Declared frozen-ball foul. ':'Foul. ')+(a.hand==='kitchen'?'Ball in hand behind the head string.':'Ball in hand anywhere.'):
  outcome==='made'?'Legal pot. Same player continues.':'Turn passes.';
}
function takeLag(s,next,a,i,op,f){
 if(typeof f.jawRest!=='boolean')throw Error('Update Cue Play to send lag results.');
 const result=a.lagPlay.results,ball=onTable(op.snapshot.layout,0),R=op.before.layout.ballR;
 const hits=f.rails.filter(([id])=>id===0).map(([,rail])=>rail);
 const reason=!ball||op.report.scratch?'Pocketed or off the table':hits.some(rail=>rail==='top rail'||rail==='bottom rail')?'Side rail':!hits.includes('right rail')?'Missed the foot rail':null;
 const rest=ball?{x:ball.x,y:ball.y}:null;
 if(rest&&(rest.x < -R||rest.x > op.before.layout.tableL+R||rest.y < -R||rest.y > op.before.layout.tableW+R))throw Error('Invalid lag resting point.');
 next.apa=a;next.lastShot=op.shot;
 const retry=message=>{
  a.lagPlay={attempt:a.lagPlay.attempt+1,results:[null,null]};
  next.turn=s.seats[0].id;next.snapshot=buildLag(s.snapshot);a.message=message+' Re-lag.';
 };
 if(op.report.first!==null)return retry('The lag balls touched.');
 if(f.jawRest)return retry('A ball stopped in a pocket jaw.');
 result[i]={rest,distance:reason?null:Math.max(0,rest.x-R),reason};
 if(i===0){
  next.snapshot=buildLag(s.snapshot,1,result[0]);next.turn=s.seats[1].id;
  a.message='First lag recorded. '+s.seats[1].name+' lags next.';return;
 }
 const [first,second]=result.map(x=>x?.distance??null);
 if(first===null&&second===null)return retry('Neither lag was legal.');
 if(first!==null&&second!==null&&Math.abs(first-second)<=.001)return retry('The lags were tied.');
 const winner=second===null||first!==null&&first<second?0:1;
 a.lag=winner;opening(a,next,winner);
 next.snapshot={...next.snapshot,state:{...next.snapshot.state,speed:4.5,follow:0,sideSpin:0}};
 a.message=s.seats[winner].name+' won the lag and breaks first.';
}
function action(s,next,op){
 const a=copy(s.apa),i=livePlayer(s,op.player),turn=i===livePlayer(s,s.turn);
 if(i<0||s.phase!=='playing')throw Error('Only seated players can score this APA match.');
 next.apa=a;next.score=s.score.slice();
 switch(op.type){
  case 'apa-lag':
   if(a.stage!=='lag'||!Number.isInteger(op.winner)||op.winner<0||op.winner>1||s.leader!==op.player)throw Error('Record the agreed lag winner before the first break.');
   a.lag=op.winner;opening(a,next,op.winner);a.message='Lag winner breaks. Cue ball behind the head string.';return;
  case 'apa-unmarked':
   if(a.stage!=='unmarked'||!a.review||i===a.review.shooter||typeof op.waive!=='boolean')throw Error('The opponent must decide the unmarked 8-ball call.');
   closeRack(a,next,op.waive?a.review.shooter:i,op.waive?'Unmarked 8-ball call waived':'Unmarked 8-ball loss called');
   a.message=op.waive?'Call waived. The shooter wins the rack.':'Unmarked pocket called. The opponent wins the rack.';return;
  case 'apa-ruling':
   if(a.ruling||!['break','play','unmarked','done'].includes(a.stage)||a.clock||!['foul','stalemate','frozen','defensive'].includes(op.kind))throw Error('Wait for the current ruling or time-out.');
   if(['foul','defensive'].includes(op.kind)&&!s.apaLast)throw Error('There is no completed shot to review.');
   if(op.kind==='stalemate'&&!['break','play'].includes(a.stage))throw Error('A stalemate can only be recorded during a rack.');
   if(op.kind==='frozen'&&(a.stage!=='play'||!Number.isInteger(op.ball)||op.ball<=0||!onTable(s.snapshot.layout,op.ball)||!railNames.includes(op.rail)))throw Error('Choose the ball and rail to declare frozen.');
   a.ruling={kind:op.kind,by:i,ball:op.ball,rail:op.rail};return;
  case 'apa-decide':{
   const ruling=a.ruling;if(!ruling||i===ruling.by||typeof op.agree!=='boolean')throw Error('The other player must respond to this ruling.');
   a.ruling=null;if(!op.agree)return;
   if(ruling.kind==='frozen'){a.frozen={ball:ruling.ball,rail:ruling.rail};a.message='Frozen ball agreed for the next shot.';return;}
   if(ruling.kind==='defensive'){
    if(s.apaLast.defensiveMarked)throw Error('This shot is already marked defensive.');
    const shooter=livePlayer(s,s.apaLast.op.player);a.defenses[shooter]++;next.apaLast={...s.apaLast,defensiveMarked:true};return;
   }
   if(ruling.kind==='stalemate'){
    if(a.game==='nine'){
     const left=ids(s.snapshot.layout).filter(id=>id>0&&id<9).length;
     a.dead+=left;a.rackDead+=left;
    }
    closeRack(a,next,a.breaker,'Stalemate',true);a.message='Stalemate agreed. Same breaker re-racks.';return;
   }
   const last=s.apaLast,{base,op:previous}=last;
   if(last.manual)throw Error('A foul was already recorded on this shot.');
   shot({...s,...base,apa:{...base.apa,defensive:last.defensiveMarked},seats:s.seats},next,previous,true);
   next.apaLast={...last,manual:true};return;
  }
 }
 if(!['break','play'].includes(a.stage)||a.ruling)throw Error('Wait until the APA table is ready.');
 if(op.type==='apa-end-timeout'){
  if(!a.clock||(i!==a.clock.player&&s.leader!==op.player))throw Error('There is no active time-out to end.');
  a.clock=null;a.message='Time-out ended.';return;
 }
 if(!turn||a.clock)throw Error('Only the active player can use this APA control.');
 if(op.type==='apa-pocket'){
  if(a.game!=='eight'||op.pocket!==null&&(!Number.isInteger(op.pocket)||op.pocket<0||op.pocket>=pockets.length))throw Error('Choose an 8-ball pocket.');
  a.marker=op.pocket;return;
 }
 if(op.type==='apa-defense'){if(typeof op.marked!=='boolean')throw Error('Invalid defensive shot mark.');a.defensive=op.marked;return;}
 if(op.type==='apa-timeout'){
  if(a.timeouts[i]>=(a.levels[i]<=3?2:1)||!Number.isSafeInteger(op.at)||op.at<=0)throw Error('No time-outs remain in this rack.');
  a.timeouts[i]++;a.clock={player:i,until:op.at+60000};a.message='Coaching time-out.';return;
 }
 throw Error('Unknown APA action.');
}
return {queues,names,pockets,railNames,levelValid,configure,targets,matchPoints,init,buildRack,buildLag,lagFaces,setupProblem,recoverySnapshot,shot,action};
});
