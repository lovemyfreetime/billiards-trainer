/* A white identifier on the felt, under the balls and teaching labels. */
(function(root){'use strict';
 const d=root.document,base=new URL('./icons/',d.currentScript?.src||d.baseURI);
 const files={
  // The league’s original white-on-transparent artwork.
  // https://poolplayers.com/wp-content/uploads/2023/05/APA-Logo-black-.png
  apa:'cue-play-apa-white.png',
  // https://www.playcsipool.com/bcapl-downloads.html
  bcapl:'cue-play-bcapl.png',
  // https://www.playcsipool.com/usapl-downloads.html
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
 function sourceCanvas(w,h){const c=d.createElement('canvas');c.width=w;c.height=h;return c;}
 function monochrome(img){
  const scale=Math.min(1,1200/img.naturalWidth,900/img.naturalHeight);
  const w=Math.round(img.naturalWidth*scale),h=Math.round(img.naturalHeight*scale);
  const canvas=sourceCanvas(w,h),ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(img,0,0,w,h);
  const pixels=ctx.getImageData(0,0,w,h),p=pixels.data;
  let left=w,top=h,right=-1,bottom=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(y*w+x)*4;if(p[i+3]<=4){p[i+3]=0;continue;}
   // Retain the internal letter and emblem contrast as transparency, never color.
   const luminance=.213*p[i]+.715*p[i+1]+.072*p[i+2];
   const shade=.36+.64*Math.max(0,Math.min(1,(luminance-65)/129));
   p[i]=p[i+1]=p[i+2]=255;p[i+3]=Math.round(p[i+3]*shade);
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  if(right<left)return null;
  const out=sourceCanvas(right-left+1,bottom-top+1);
  out.getContext('2d').putImageData(pixels,-left,-top,left,top,out.width,out.height);
  return out;
 }
 function textArtwork(label){
  const canvas=sourceCanvas(260,105),ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='750 61px system-ui';ctx.fillText(label,130,52.5);
  return canvas;
 }
 function setMatch(id){
  const next=Object.hasOwn(files,id)||Object.hasOwn(neutral,id)?id:null;
  if(next===match)return;
  match=next;
  if(next&&!art.has(next)){
   if(neutral[next])art.set(next,textArtwork(neutral[next]));
   else{
    const img=new root.Image();art.set(next,null);
    img.onload=()=>{art.set(next,monochrome(img));if(match===next)render();};
    img.onerror=()=>art.delete(next);
    img.src=new URL(files[next],base).href;
   }
  }
  render();
 }
 function mark(L,W){
  const canvas=art.get(match);if(!canvas||!(L>0&&W>0))return null;
  const aspect=canvas.width/canvas.height,scale=Math.min(L/600,W/300);
  const width=scale*(neutral[match]?66:Math.min(174,82*aspect));
  return {id:match,canvas,width,height:width/aspect,opacity:.64};
 }
 function paint(ctx,map,L,W){
  const m=mark(L,W);if(!m)return;
  const left=(L-m.width)/2,top=(W-m.height)/2;
  const a=map({x:left,y:top}),b=map({x:left+m.width,y:top}),c=map({x:left,y:top+m.height});
  ctx.save();ctx.globalAlpha*=m.opacity;
  ctx.transform(b.x-a.x,b.y-a.y,c.x-a.x,c.y-a.y,a.x,a.y);
  ctx.drawImage(m.canvas,0,0,1,1);ctx.restore();
 }
 root.BilliardsLeagueCloth={mount,setMatch,paint,mark};
})(globalThis);
