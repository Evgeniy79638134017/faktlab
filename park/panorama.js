"use strict";
(() => {
 const root=document.querySelector('[data-pan]');
 if(!root)return;
 const win=root.querySelector('[data-pan-window]'), crop=root.querySelector('[data-pan-crop]');
 const track=root.querySelector('[data-pan-track]'),frames=[...root.querySelectorAll('.pan-panel')];
 const controls=root.querySelector('[data-pan-tools]'), meter=controls.querySelector('progress');
 const count=root.querySelector('[data-pan-count]'), prev=root.querySelector('[data-pan-prev]'), next=root.querySelector('[data-pan-next]');
 const hint=root.querySelector('.pan-hint');
 const title=document.querySelector('#pan-title'), reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let active=false,geo=null,raf=0,lastPosition=null,selected=0,pointer=null;
 const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b));
 const topOf=e=>e.getBoundingClientRect().top+scrollY;
 function closest(value,points){return points.reduce((best,v,i)=>Math.abs(v-value)<Math.abs(points[best]-value)?i:best,0)}
 function measure(){
  const distance=Math.max(1,track.scrollWidth-crop.clientWidth),start=topOf(root);
  const left=frames[0].offsetLeft;
  const stops=frames.map(f=>clamp(f.offsetLeft-left,0,distance)/distance);
  stops[stops.length-1]=1;
  geo={width:root.clientWidth,start,span:Math.max(1,root.offsetHeight-win.offsetHeight),distance,stops};
 }
 function paint(){
  raf=0;if(!active)return;
  if(!geo)measure();
  const here=scrollY-geo.start, t=clamp(here/geo.span);
  lastPosition=here>=-1&&here<=geo.span+1?t:null;
  const x=t*geo.distance;
  track.style.setProperty('--pan-x',(-x).toFixed(2)+'px');
  selected=closest(t,geo.stops);
  const display=String(selected+1).padStart(2,'0')+' / '+String(frames.length).padStart(2,'0');
  if(count.textContent!==display)count.textContent=display;
  const note=t>.985?'Дальше — вниз ↘':'Листайте вниз ↘';
  if(hint.textContent!==note)hint.textContent=note;
  meter.value=Math.round(t*100);
  prev.setAttribute('aria-disabled',String(selected===0));
  next.setAttribute('aria-disabled',String(selected===frames.length-1));
 }
 function queue(){if(active&&!raf)raf=requestAnimationFrame(paint)}
 function resize(){
  if(!active)return;
  const saved=geo&&geo.width!==root.clientWidth?lastPosition:null;
  measure();
  if(saved!==null)scrollTo(0,Math.max(0,geo.start+geo.span*saved));
  queue();
 }
 function anchor(){
  const box=root.getBoundingClientRect(), center=innerHeight*.5;
  if(box.top>center||box.bottom<=center)return null;
  return active?selected:closest(scrollY+center,frames.map(f=>topOf(f)+f.offsetHeight*.5));
 }
 function go(n,animate){
  if(!active||n<0||n>=frames.length)return false;
  measure();
  scrollTo({top:geo.start+geo.span*geo.stops[n],behavior:animate&&!reduce.matches?'smooth':'auto'});
  return true;
 }
 function setMotion(value,preserve,stay){
  if(active===value)return false;
  const focusLost=controls.contains(document.activeElement)||
    (root.contains(document.activeElement)&&document.activeElement.matches('[data-motion-toggle]')&&reduce.matches);
  if(!value&&focusLost)title.focus({preventScroll:true});
  active=value; geo=null;lastPosition=null;root.classList.toggle('pan-active',active);controls.hidden=!active;
  if(active){paint();if(preserve&&stay!==null&&stay!==undefined){go(stay,false);return true;}}
  else{
   if(raf)cancelAnimationFrame(raf);raf=0;
   track.style.removeProperty('--pan-x');pointer=null;
   if(preserve&&stay!==null&&stay!==undefined){scrollTo(0,Math.max(0,topOf(frames[stay])-16));return true;}
  }
  return false;
 }
 prev.addEventListener('click',()=>go(selected-1,true));next.addEventListener('click',()=>go(selected+1,true));
 root.querySelector('[data-pan-skip]').addEventListener('click',e=>{
  if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  const dest=document.querySelector('#walk');
  if(!dest)return;
  e.preventDefault();
  if(location.hash!=='#walk'){try{history.pushState(null,'','#walk')}catch{location.hash='walk'}}
  dest.tabIndex=-1;
  dest.focus({preventScroll:true});
  scrollTo({top:topOf(dest),behavior:'instant'});
 });
 root.addEventListener('keydown',e=>{
  if(!active||e.altKey||e.ctrlKey||e.metaKey||!controls.contains(e.target))return;
  const dir=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
  if(dir&&go(selected+dir,true))e.preventDefault();
 });
 crop.addEventListener('pointerdown',e=>{
  if(active&&e.isPrimary&&e.pointerType!=='mouse')pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
 },{passive:true});
 crop.addEventListener('pointerup',e=>{
  if(pointer?.id!==e.pointerId)return;
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;pointer=null;
  if(Math.abs(dx)>37&&Math.abs(dx)>1.25*Math.abs(dy))go(selected+(dx<0?1:-1),true);
 },{passive:true});
 crop.addEventListener('pointercancel',()=>{pointer=null},{passive:true});
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',resize,{passive:true});
 addEventListener('load',()=>{geo=null;queue()});
 window.parkPanorama={anchor,setMotion};
})();
