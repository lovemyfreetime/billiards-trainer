/* Paint the selected rules on the cloth, below the balls in both table views.
 * Artwork is kept intact. The small Rules badge is drawn separately.
 */
(function(root){'use strict';
 const base=new URL('./icons/',root.document.currentScript?.src||root.document.baseURI);
 const files={
  // https://poolplayers.com/wp-content/uploads/2022/07/APALogo-newRS.png
  apa:'cue-play-apa.png',
  // https://www.playcsipool.com/bcapl-downloads.html (light, inline, one line)
  bcapl:'cue-play-bcapl.png',
  // https://www.playcsipool.com/usapl-downloads.html (white, inline, one line)
  usapl:'cue-play-usapl.png',
  // https://league.ultimatepoolusa.com/img/upusa.webp
  ultimate:'cue-play-ultimate.webp'
 };
 const neutral={eight:'8-ball',nine:'9-ball'},art=new Map();
 let match=null,redraw=null,scheduled=false;
 function render(){
  if(scheduled||!redraw)return;
  scheduled=true;root.requestAnimationFrame(()=>{scheduled=false;redraw?.();});
 }
 function mount(refresh){redraw=refresh;render();}
 function setMatch(id){
  const next=Object.hasOwn(files,id)||Object.hasOwn(neutral,id)?id:null;
  if(next===match)return;
  match=next;
  if(Object.hasOwn(files,id)&&!art.has(id)){
   const img=new root.Image();art.set(id,img);
   img.onload=()=>{if(match===id)render();};
   img.src=new URL(files[id],base).href;
  }
  render();
 }
 function paint(ctx,map,L,W){
  if(!match||!(L>0&&W>0))return;
  const img=art.get(match),label=neutral[match];
  if(!label&&!img?.naturalWidth)return;
  const aspect=img?img.naturalWidth/img.naturalHeight:0;
  const width=img?Math.min(146,64*aspect):57,height=img?width/aspect:24;
  const gap=12,badgeWidth=35,badgeHeight=15,scale=Math.min(L/600,W/300);
  const at={x:(L-(width+gap+badgeWidth)*scale)/2,y:W/2},a=map(at);
  const x=map({x:at.x+scale,y:at.y}),y=map({x:at.x,y:at.y+scale});
  ctx.save();
  ctx.transform(x.x-a.x,x.y-a.y,y.x-a.x,y.y-a.y,a.x,a.y);
  const opacity=ctx.globalAlpha;
  ctx.globalAlpha=opacity*.58;
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';
  if(img)ctx.drawImage(img,0,-height/2,width,height);
  else{ctx.font='750 18px system-ui';ctx.fillText(label,width/2,0);}
  const badge=width+gap;
  ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(badge,-badgeHeight/2,badgeWidth,badgeHeight,4);
  else ctx.rect(badge,-badgeHeight/2,badgeWidth,badgeHeight);
  ctx.lineWidth=1;ctx.strokeStyle='#fff';ctx.stroke();
  ctx.globalAlpha=opacity*.88;
  ctx.font='700 10px system-ui';ctx.fillText('Rules',badge+badgeWidth/2,0);
  ctx.restore();
 }
 root.BilliardsLeagueCloth={mount,setMatch,paint};
})(globalThis);
