"use strict";
(() => {
 const walk=document.querySelector('[data-walk]');
 if(!walk)return;
 const stage=walk.querySelector('[data-stage]');
 const beats=[...walk.querySelectorAll('[data-beat]')], scenes=[...stage.querySelectorAll('[data-scene]')];
 const air=stage.querySelector('.air');
 const indicator=document.querySelector('[data-progress]'),counter=indicator.querySelector('[data-count]');
 const progress=indicator.querySelector('progress'),tools=document.querySelector('[data-trail-tools]');
 const switches=[...document.querySelectorAll('[data-motion-toggle]')], dialog=document.querySelector('[data-map-dialog]');
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n));
 const smooth=(a,b,n)=>{const x=clamp((n-a)/(b-a));return x*x*(3-2*x)};
 let quiet=false, enabled=false, current=0, frame=0, geometry=null, previousSpot=null;
 let dialogInvoker=null;
 const nowTop=node=>node.getBoundingClientRect().top+scrollY;
 function measure(){
   const start=nowTop(walk),end=start+walk.offsetHeight,points=beats.map(x=>nowTop(x)+x.offsetHeight*.5);
   geometry={start,end,points,edges:[start,...points,end],width:document.documentElement.clientWidth};
 }
 function focusSafe(){
   const rect=walk.getBoundingClientRect(), h=window.innerHeight;
   const target=rect.bottom<=h*.5?document.querySelector('#chapters-title'):
       rect.top>h*.5?document.querySelector('#title'):beats[current]?.querySelector('h2');
   if(target){target.tabIndex=-1;target.focus({preventScroll:true})}
 }
 function render(){
   frame=0;
   if(!geometry)measure();
   const g=geometry,h=document.documentElement.clientHeight, w=document.documentElement.clientWidth;
   const y=scrollY+h*.5, on=y>=g.start&&y<g.end;
   indicator.hidden=!on||!enabled;
   if(!on&&!tools.hidden&&tools.contains(document.activeElement))focusSafe();
   tools.hidden=!on;
   previousSpot=null;
   if(!enabled)return;
   if(on){
     const segment=Math.max(0,g.edges.findIndex((edge,i)=>i<g.edges.length-1&&y>=edge&&y<g.edges[i+1]));
     previousSpot={segment,t:clamp((y-g.edges[segment])/(g.edges[segment+1]-g.edges[segment]))};
   }
   let i=0;while(i+1<g.points.length&&y>=g.points[i+1])i++;
   const hasNext=i+1<g.points.length;
   const t=hasNext?clamp((y-g.points[i])/(g.points[i+1]-g.points[i])):0;
   const mix=hasNext?smooth(.32,.78,t):0;
   current=i+(mix>=.5?1:0);
   const display=String(current+1).padStart(2,'0')+' / '+String(scenes.length).padStart(2,'0');
   if(counter.textContent!==display)counter.textContent=display;
   if(on)progress.value=Math.round(100*clamp((y-g.start)/(g.end-g.start)));
   const amplitude=w<=640?18:58;
   const near=on||y>=g.start-h*.8&&y<g.end+h*.2;
   for(let k=0;k<scenes.length;k++){
     const elem=scenes[k], opacity=k===i?1:k===i+1?mix:0;
     if(near&&(opacity>0||k===i+1&&on&&t>.08))elem.classList.add('ready');
     elem.style.opacity=String(opacity);
     if(opacity>0){
       const offset=clamp((y-g.points[k])/h,-1,1),pan=k===2?1:k===1?-.54:.47;
       elem.style.setProperty('--dx',(offset*pan*amplitude).toFixed(1)+'px');
       elem.style.setProperty('--dy',(-offset*(w<=640?14:26)).toFixed(1)+'px');
       elem.style.setProperty('--scale',(1.028+(offset+1)*.016).toFixed(3));
     }
   }
   air.style.setProperty('--air-x',((t-.5)*amplitude*.36).toFixed(1)+'px');
   air.style.setProperty('--air-y',((t-.5)*21).toFixed(1)+'px');
 }
 function queue(){if(!frame)frame=requestAnimationFrame(render)}
 function invalidate(){geometry=null;queue()}
 function resized(){
   const saved=geometry&&geometry.width!==document.documentElement.clientWidth&&enabled?previousSpot:null;
   measure();
   if(saved){
     const a=geometry.edges[saved.segment], b=geometry.edges[saved.segment+1];
     scrollTo(0,Math.max(0,a+(b-a)*saved.t-document.documentElement.clientHeight*.5));
   }
   queue();
 }
 function motion(preserve){
   const panelAnchor=window.parkPanorama?.anchor();
   const box=walk.getBoundingClientRect(), inWalk=box.top<innerHeight*.65&&box.bottom>innerHeight*.3;
   let keep=current;
   if(!enabled&&inWalk){
     const y=scrollY+innerHeight/2;
     keep=beats.reduce((best,b,i)=>Math.abs(nowTop(b)+b.offsetHeight*.5-y)<Math.abs(nowTop(beats[best])+beats[best].offsetHeight*.5-y)?i:best,0);
   }
   const wasEnabled=enabled;
   enabled=!media.matches&&!quiet;
   walk.classList.toggle('cinema',enabled);stage.hidden=!enabled; geometry=null;
   const handledIntro=window.parkApproach?.setMotion(enabled,preserve);
   const handledPan=window.parkPanorama?.setMotion(enabled,preserve&&!handledIntro,panelAnchor);
   if(!enabled)indicator.hidden=true;
   for(const b of switches){
     b.hidden=false;b.setAttribute('aria-pressed',String(!enabled));
     b.textContent=media.matches?'Движение отключено':enabled?'Без движения':'Включить движение';
     b.disabled=media.matches;
   }
   if(preserve&&inWalk&&wasEnabled!==enabled&&!handledIntro&&!handledPan){
     const dest=nowTop(beats[keep])+(enabled?beats[keep].offsetHeight*.35:0)-innerHeight*.18;
     scrollTo(0,Math.max(0,dest));
   }
   queue();
 }
 switches.forEach(b=>b.addEventListener('click',()=>{quiet=!quiet;motion(true)}));
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',resized,{passive:true});
 addEventListener('load',invalidate);
 media.addEventListener?.('change',()=>motion(true));
 if(dialog&&typeof dialog.showModal==='function'){
   for(const opener of document.querySelectorAll('[data-open-map]')){
     opener.addEventListener('click',e=>{e.preventDefault();dialogInvoker=opener;dialog.showModal()});
   }
   dialog.querySelector('[data-close-map]').addEventListener('click',()=>dialog.close());
   dialog.addEventListener('close',()=>{
     if(dialogInvoker?.getClientRects().length)dialogInvoker.focus({preventScroll:true});
     else if(dialogInvoker)focusSafe();
   });
   for(const link of dialog.querySelectorAll('a[href^="#"]')){
     link.addEventListener('click',()=>{
       const target=document.getElementById(link.getAttribute('href').slice(1))?.querySelector('h2');
       dialogInvoker=null;dialog.close();
       if(target){target.tabIndex=-1;requestAnimationFrame(()=>target.focus({preventScroll:true}))}
     });
   }
 }
 motion(false);
})();
