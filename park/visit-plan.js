"use strict";
(() => {
 const form=document.querySelector('#visit-plan');
 if(!form)return;
 const el=n=>form.elements.namedItem(n);
 const q=s=>form.querySelector(s);
 const visit=q('[data-plan-visit]'), walk=q('[data-plan-walk]');
 const pdf=q('[data-download-plan]'), pdfStatus=q('#plan-download-status');
 const phones=document.querySelectorAll('[data-visit-phone]');
 const questSelect=el('quest'), questSummary=document.querySelector('#plan-result [data-plan-quest-summary]');
 const kinds={
  walk:{title:'Свободная прогулка',cost:'Вход бесплатный, записываться не нужно.',tip:'Проверьте, открыт ли парк в день визита, и попросите метку гостевого входа.'},
  tour:{title:'Экскурсия или занятие',cost:'Нужна запись. Парк подтвердит тему, стоимость и длительность.',tip:'При разговоре с парком назовите число гостей, возраст детей и тему, которая вам интересна.'},
  family:{title:'Семейная зона с беседкой',cost:'Нужна отдельная бронь. Стоимость и условия подтвердит парк.',tip:'Парк подскажет, что входит в аренду и что можно привезти с собой.'},
  event:{title:'Встреча на природе',cost:'Площадку подбирают по размеру группы. Стоимость подтвердит парк.',tip:'Перед приглашением гостей дождитесь подтверждения даты, вместимости и доступности площадки.'},
 };
 const notes={
  aromas:'У ароматной клумбы спросите, какие растения можно трогать.',
  barefoot:'Перед поездкой проверьте, открыта ли тактильная дорожка.',
  bloom:'Уточните, что цветёт в выбранные даты.',
  tea:'Чаепитие не входит в обычную прогулку. Уточните его при записи.',
  berries:'Спросите, что поспело и возможен ли самостоятельный сбор.',
  lesson:'Занятия проходят по предварительной записи.',
 };
 const quests={aroma:'Бюро пропавших запахов',sound:'Тайное радио парка',texture:'Шифр босоногой тропы'};
 const validQuest=value=>Object.hasOwn(quests,value)?value:'';
 let pdfBusy=false;
 let selectedQuest=validQuest(questSelect?.value);
 const params=new URLSearchParams(location.search);
 function setQuest(value){
  selectedQuest=validQuest(value);
  if(questSelect)questSelect.value=selectedQuest;
 }
 if(params.has('quest'))setQuest(params.get('quest'));
 if(Object.hasOwn(kinds,params.get('format')))el('kind').value=params.get('format');
 else if(!params.has('format')&&validQuest(params.get('quest')))el('kind').value='tour';
 function plural(n,words){const x=n%100,y=n%10;return words[x>=11&&x<=14?2:y===1?0:y>=2&&y<=4?1:2]}
 function chosen(){
  return {kind:el('kind').value,guests:Number(el('guests').value),children:Number(el('children').value),
   visit_date:el('visit_date').value,interests:[...form.querySelectorAll('input[name=interest]:checked')].map(i=>i.value),
   quest:validQuest(questSelect?questSelect.value:selectedQuest)};
 }
 function counts(v){return Number.isInteger(v.guests)&&v.guests>=1&&v.guests<=120&&el('guests').value!==''&&Number.isInteger(v.children)&&v.children>=0&&v.children<=v.guests&&el('children').value!==''}
 function paint(){
  const v=chosen(), ok=counts(v), k=kinds[v.kind]||kinds.walk;
  q('[data-plan-result-title]').textContent=k.title;
  q('[data-plan-size]').textContent=ok?v.guests+' '+plural(v.guests,['гость','гостя','гостей'])+(v.children?' · детей: '+v.children:''):'Проверьте число гостей';
  q('[data-count-error]').hidden=ok;
  q('[data-count-error]').textContent='Укажите от 1 до 120 гостей. Детей не может быть больше, чем гостей всего.';
  q('[data-plan-cost]').textContent=k.cost;
  if(questSummary){
   questSummary.hidden=!v.quest;
   questSummary.textContent=v.quest?'Идея для визита: «'+quests[v.quest]+'». Это не запись на занятие.':'';
  }
  const tips=[k.tip,...v.interests.map(key=>notes[key]).filter(Boolean)];
  if(v.kind==='walk'&&(v.interests.includes('lesson')||v.interests.includes('tea')))tips.push('Если хотите программу с записью, выберите «Экскурсия или занятие».');
  q('[data-plan-tips]').replaceChildren(...tips.map(text=>{const li=document.createElement('li');li.textContent=text;return li}));
  visit.hidden=v.kind!=='walk'; walk.hidden=v.kind!=='walk';
  for(const phone of phones)phone.hidden=v.kind==='walk'&&!v.quest;
  pdf.disabled=!ok||pdfBusy;
 }
 function pdfMessage(message,error=false){
  pdfStatus.textContent=message;pdfStatus.hidden=!message;pdfStatus.toggleAttribute('data-error',error);
 }
 function downloadPdf(file){
  if(!(file instanceof Blob)||!file.size)throw new Error('empty-pdf');
  const objectUrl=URL.createObjectURL(file), download=document.createElement('a');
  download.href=objectUrl;download.download='План визита — парк Я чувствую.pdf';
  document.body.append(download);download.click();download.remove();
  setTimeout(()=>URL.revokeObjectURL(objectUrl),20000);
 }
 pdf.addEventListener('click',async()=>{
  const v=chosen();
  if(!counts(v)||pdfBusy)return;
  let timeout;
  pdfBusy=true;pdf.disabled=true;pdfMessage('Готовим ваш PDF…');
  try{
   if(typeof window.ParkPdfLoader?.generate!=='function')throw new Error('no-loader');
   const file=await Promise.race([
    window.ParkPdfLoader.generate(v),
    new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('pdf-timeout')),17000)}),
   ]);
   downloadPdf(file);
   pdfMessage('PDF готов. Если он не открылся, проверьте загрузки браузера.');
  }catch{
   pdfMessage('PDF пока не скачался. План остался на экране; попробуйте скачать его ещё раз.',true);
  }finally{clearTimeout(timeout);pdfBusy=false;paint();}
 });
 form.addEventListener('input',e=>{
  if(e.target.name==='kind'||['guests','children','visit_date','interest'].includes(e.target.name)){paint();if(!pdfBusy)pdfMessage('');}
 });
 questSelect?.addEventListener('change',()=>{
  setQuest(questSelect.value);paint();if(!pdfBusy)pdfMessage('');
 });
 document.addEventListener('click',e=>{
  const a=e.target.closest?.('a[data-plan-source]');
  if(!a||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  if(a.dataset.planSource==='quest-card'&&a.dataset.planKind==='tour'&&validQuest(a.dataset.planQuest))setQuest(a.dataset.planQuest);
  if(Object.hasOwn(kinds,a.dataset.planKind)){el('kind').value=a.dataset.planKind;paint();if(!pdfBusy)pdfMessage('')}
 });
 form.addEventListener('submit',e=>{e.preventDefault();if(!pdf.disabled)pdf.click();});
 form.hidden=false;paint();
})();
