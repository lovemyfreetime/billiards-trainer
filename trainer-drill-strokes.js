(function(root){
'use strict';
const data=typeof module==='object'&&module.exports?require('./trainer-drill-stroke-data.js'):root.BilliardsDrillStrokeData;
const corners=['upper-left corner','upper side pocket','upper-right corner','lower-left corner','lower side pocket','lower-right corner'];
const pct=n=>Math.round(Math.abs(n)*100)+'%';
function forPosition(lesson,index,opts){
 const row=data?.[lesson]?.[index];
 if(row){
  const [speed,follow,sideSpin,cueElevationDeg,id,pocket,kind]=row;
  const pocketName=corners[pocket];
  const aim=pocketName&&id>0?' Pot the '+id+' in the '+pocketName+'.':id>0&&kind==='kick'?' Contact the '+id+' after one cushion.':'';
  const scope={pot:'Checked for the opening pot only.',leave:'Checked for the opening pot and marked leave.',roll:'Checked for the opening cue-ball action.',bank:'Checked for the one-cushion bank.',kick:'Checked for first contact.',pace:'Checked for the marked stopping area.',break:'Checked for the opening break.'};
  return {speed,follow,sideSpin,cueElevationDeg,reference:{id,pocket,kind},caption:(scope[kind]||scope.pot)+aim};
 }
 if(opts&&Number.isFinite(opts.speed)&&Number.isFinite(opts.follow)&&Number.isFinite(opts.sideSpin)){
  return {...opts,caption:'Lesson preset for the shown opening shot. Later shots may need different settings.'};
 }
 return null;
}
function format(r,rewritten=false){
 if(!r)return 'Recommended opening stroke · No exact setting verified for this position. '+(rewritten?'Use Shot and Coach for this position.':'Use the target and stroke cues in How and Pro Tips.');
 const spin=r.sideSpin?pct(r.sideSpin)+' '+(r.sideSpin<0?'left':'right'):'0%';
 const elevation=r.cueElevationDeg!=null?' · Cue elevation '+r.cueElevationDeg+'°':'';
 return 'Recommended opening stroke · Speed '+r.speed.toFixed(2)+' m/s · Follow '+pct(Math.max(0,r.follow))+
  ' · Draw '+pct(Math.min(0,r.follow))+' · Side spin '+spin+elevation+'. '+r.caption;
}
const api={forPosition,format};
if(typeof module==='object'&&module.exports)module.exports=api;else root.BilliardsDrillStrokes=api;
})(typeof window!=='undefined'?window:globalThis);
