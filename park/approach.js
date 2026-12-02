"use strict";
(() => {
 const host=document.querySelector('[data-approach]');
 if(!host)return;
 const stage=host.querySelector('[data-approach-stage]'), cover=host.querySelector('.approach-cover');
 const frames=[...host.querySelectorAll('.approach-shot')], labels=[...host.querySelectorAll('[data-approach-line]')];
 const index=host.querySelector('[data-approach-index]');
 const cue=host.querySelector('[data-approach-cue]'), map=host.querySelector('.approach-map');
 const coverTitle=host.querySelector('#title');
 const clamp=x=>Math.min(1,Math.max(0,x));
 const curve=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
 const bell=(a,b,c,x)=>curve(a,b,x)*(1-curve(b,c,x));
 const put=(node,key,n,suffix='')=>node.style.setProperty(key,n+suffix);
 let active=false,req=0,track=null,past=null,chapter=0;
 function focusCover(){coverTitle.tabIndex=-1;coverTitle.focus({preventScroll:true});}
 function measure(){
  track={top:host.getBoundingClientRect().top+scrollY,span:Math.max(1,host.offsetHeight-stage.offsetHeight),width:document.documentElement.clientWidth};
 }
 function paint(){
  req=0;
  if(!active)return;
  if(!track)measure();
  const t=clamp((scrollY-track.top)/track.span);
  past=scrollY>=track.top-1&&scrollY<=track.top+track.span+1?t:null;
  const earth=curve(.025,.40,t), river=curve(.29,.68,t), canopy=curve(.54,.91,t), ground=curve(.78,1,t);
  const reveal=[1,curve(.255,.415,t),curve(.525,.66,t),curve(.775,.925,t)];
  const phases=[earth,river,canopy,ground];
  const lifts=[-3.4,-5.2,1.4,-.3], shifts=[-3.5,2.2,-2.6,0], zooms=[.96,.52,.43,.04];
  for(let n=0;n<frames.length;n++){
   const q=phases[n], mask=reveal[n+1]??0;
   put(frames[n],'--alpha',mask>=.999?0:reveal[n].toFixed(3));
   put(frames[n],'--z',(1+q*zooms[n]).toFixed(3));
   put(frames[n],'--x',(q*shifts[n]).toFixed(2),'%');
   put(frames[n],'--y',(q*lifts[n]).toFixed(2),'%');
  }
  const veil=Math.max(bell(.235,.32,.42,t)*.69,bell(.49,.59,.68,t)*.52,bell(.73,.83,.927,t)*.37);
  put(stage,'--cloud',veil.toFixed(3));
  put(stage,'--cloud-x',(t*116-58).toFixed(1),'px');
  put(stage,'--cloud-y',(45-t*79).toFixed(1),'px');
  put(stage,'--approach-progress',t.toFixed(3));
  put(cover,'--cover',(1-curve(.16,.35,t)).toFixed(3));
  put(cover,'--cover-y',(-curve(.09,.36,t)*60).toFixed(1),'px');
  put(cover,'--title-cut',(22+earth*48).toFixed(1),'%');
  const words=[[.31,.425,.505,.585],[.57,.665,.75,.824],[.823,.924,1,1.1]];
  labels.forEach((node,n)=>{
   const [a,b,c,d]=words[n], there=curve(a,b,t), gone=curve(c,d,t);
   put(node,'--show',(there*(1-gone)).toFixed(3));
   put(node,'--line-shift',((1-there)*18-gone*23).toFixed(1),'px');
  });
  chapter=t>=.87?3:t>=.60?2:t>=.34?1:0;
  if(index.textContent!==String(chapter+1).padStart(2,'0'))index.textContent=String(chapter+1).padStart(2,'0');
  const cueText=t>=.90?'Дальше — что делать в парке':'Листайте, чтобы приблизиться';
  if(cue.textContent!==cueText)cue.textContent=cueText;
  const hideMap=t<.048;
  if(hideMap&&!map.hidden&&document.activeElement===map)focusCover();
  map.hidden=hideMap;
  put(stage,'--vis-credit',reveal[3]>=.98?'none':'inline');
  put(stage,'--photo-credit',reveal[3]>=.98?'inline':'none');
 }
 function queue(){if(active&&!req)req=requestAnimationFrame(paint)}
 function resize(){
  if(!active)return;
  const anchor=track&&track.width!==document.documentElement.clientWidth?past:null;
  measure();
  if(anchor!==null)scrollTo(0,Math.max(0,track.top+track.span*anchor));
  queue();
 }
 function setMotion(next,preserve){
  if(active===next)return false;
  if(!track)measure();
  const inIntro=scrollY>=track.top-12&&scrollY<=track.top+host.offsetHeight-40;
  active=next;host.classList.toggle('is-flight',next);track=null;
  if(next){paint();}
  else{
   if(req)cancelAnimationFrame(req);req=0;
   if(document.activeElement===map||
     (host.contains(document.activeElement)&&document.activeElement.matches('[data-motion-toggle]')&&matchMedia('(prefers-reduced-motion: reduce)').matches))focusCover();
   stage.removeAttribute('style');cover.removeAttribute('style');
   frames.forEach(e=>e.removeAttribute('style'));labels.forEach(e=>e.removeAttribute('style'));
   index.textContent='01';map.hidden=true;
   if(preserve&&inIntro){measure();scrollTo(0,Math.max(0,track.top));return true;}
  }
  return false;
 }
 addEventListener('resize',resize,{passive:true});
 addEventListener('scroll',queue,{passive:true});
 addEventListener('load',()=>{track=null;queue()});
 window.parkApproach={setMotion};
})();
