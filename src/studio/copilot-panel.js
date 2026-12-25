
// Stage 2 — offline assistant shell. A future model adapter will supply AI responses.
// This module is event-driven and does not participate in the editor render loop.
const copilotPanel = (() => {
 const shell=$('copilotShell'),panel=$('copilotPanel'),launch=$('copilotLaunch');
 const input=$('cpInput'),send=$('cpSend'),thread=$('cpThread'),messages=$('cpMessages');
 const chatTab=$('cpChatTab'),imageTab=$('cpImageTab');
 let open=false,selected='chat';
 const local=(pl,en)=>document.documentElement.lang==='en'?en:pl;
 const labels=()=>{
  launch.setAttribute('aria-label',local('Otwórz ASCII Copilot','Open ASCII Copilot'));
  const close=local('Zamknij Copilot','Close Copilot'),clear=local('Nowa rozmowa','New conversation');
  $('copilotClose').title=close;$('copilotClose').setAttribute('aria-label',close);
  $('copilotClear').title=clear;$('copilotClear').setAttribute('aria-label',clear);
  input.placeholder=local('Zapytaj o funkcje edytora...','Ask about the editor...');
  input.setAttribute('aria-label',local('Wiadomość','Message'));
  messages.setAttribute('aria-label',local('Rozmowa','Conversation'));
 };
 function setOpen(state,restoreFocus=true){
  if(state&&shell.hidden)return;
  open=state;
  if(state){
   shell.dataset.state='open';panel.inert=false;panel.setAttribute('aria-hidden','false');
   launch.setAttribute('aria-expanded','true');$('copilotClose').focus({preventScroll:true});
   launch.inert=true;launch.setAttribute('aria-hidden','true');
  }else{
   launch.inert=false;launch.removeAttribute('aria-hidden');
   launch.setAttribute('aria-expanded','false');
   if(restoreFocus&&!shell.hidden)launch.focus({preventScroll:true});
   else if(panel.contains(document.activeElement))document.activeElement.blur();
   panel.inert=true;panel.setAttribute('aria-hidden','true');shell.dataset.state='closed';
  }
 }
 function selectTab(mode,focus=false){
  selected=mode;
  chatTab.setAttribute('aria-selected',String(mode==='chat'));imageTab.setAttribute('aria-selected',String(mode==='image'));
  chatTab.tabIndex=mode==='chat'?0:-1;imageTab.tabIndex=mode==='image'?0:-1;
  $('cpChatView').hidden=mode!=='chat';$('cpImageView').hidden=mode!=='image';
  if(focus)(mode==='chat'?chatTab:imageTab).focus({preventScroll:true});
 }
 function resetChat(){
  thread.replaceChildren();$('cpWelcome').hidden=false;input.value='';send.disabled=true;
  selectTab('chat');messages.scrollTop=0;
 }
 function appendMessage(role,body,action){
  const item=document.createElement('div');item.className='cp-message';item.dataset.role=role;
  const label=document.createElement('small');label.textContent=role==='user'?local('TY','YOU'):local('POMOC LOKALNA','LOCAL HELP');
  const bubble=document.createElement('div');bubble.className='cp-bubble';bubble.textContent=body;
  item.append(label,bubble);
  if(action){
   const b=document.createElement('button');b.type='button';b.className='cp-inline-action';b.textContent=action.label;
   b.onclick=action.run;item.append(b);
  }
  thread.append(item);messages.scrollTop=messages.scrollHeight;
  // Do not preserve private conversation text outside this page.
  while(thread.children.length>60)thread.firstElementChild.remove();
 }
 function summary(){
  const {context:c,settings:s}=window.ASCIIStudioSettings.snapshot();
  const kind=local({demo:'Animacja demonstracyjna',video:'Film',image:'Zdjęcie'}[c.sourceKind],{demo:'Demo animation',video:'Video',image:'Image'}[c.sourceKind]);
  return [
   local('Aktualny stan edytora','Current editor status'),
   local('Źródło: ','Source: ')+kind+' · '+c.width+' × '+c.height+' px',
   local('Czas: ','Time: ')+c.position.toFixed(2)+' / '+c.duration.toFixed(2)+' s',
   local('Kolumny ASCII: ','ASCII columns: ')+s.cols,
   local('Kolor: ','Color: ')+s.mode+' · '+s.ink,
   'Bloom '+s.bloom+' · Glitch '+s.glitch,
   local('Eksport: ','Export: ')+(s.size)+' px · '+s.fps+' FPS · '+s.mbps+' Mb/s',
   local('Dźwięk: ','Audio: ')+(c.audioLoaded?local('wczytany','loaded'):local('brak','none'))
  ].join('\n');
 }
 const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l');
 const skip=new Set(['jak','co','to','czy','ten','tej','dla','jest','zrobic','ustawic','chce','prosze','mam','moge','sie','w','na','i','z','do','od','the','how','what','can','you','this','make','does','and','with','for','from','use','is','please','my','i','a','an','to','in','on','of']);
 function findGuide(query){
  const tokens=normalize(query).match(/[a-z0-9]+/g)||[];
  const words=tokens.filter(w=>w.length>=3&&!skip.has(w));
  if(!words.length)return null;
  let best=null,score=0;
  const guide=$(document.documentElement.lang==='en'?'guideEN':'guidePL');
  for(const entry of guide.querySelectorAll('details')){
    const title=entry.querySelector('summary')?.textContent.trim()||'';
    const body=entry.querySelector('p')?.textContent.trim()||'';
    const q=normalize(title),a=normalize(body);
    const rank=words.reduce((v,w)=>{
      const key=w.length>5?w.slice(0,w.length-2):w;
      return v+(q.includes(w)?5:q.includes(key)?3:0)+(a.includes(w)?1:0);
    },0);
    if(rank>score){best={title,body};score=rank}
  }
  return score>=3?best:null;
 }
 function answer(query,key){
  const q=normalize(query);
  if(key==='context'||/^(stan edytora|aktualne ustawienia|editor status|current settings|status)([?\.! ]*)$/.test(q))return {text:summary()};
  const entry=findGuide(key==='speed'?local('speed ramp','speed ramp'):key==='gradient'?local('gradient','gradient'):query);
  if(entry)return {text:entry.title+'\n\n'+entry.body,action:{label:local('Otwórz cały poradnik ↗','Open full guide ↗'),run:()=>{setOpen(false,false);location.hash='faq'}}};
  return {text:local(
   'Nie znalazłem pasującej odpowiedzi w lokalnym poradniku. Model AI nie jest jeszcze połączony, dlatego nie mogę samodzielnie zinterpretować tego polecenia ani wygenerować obrazu. Spróbuj zapytać o gradient, eksport, speed ramp lub stan edytora.',
   'I could not find a matching answer in the local guide. The AI model is not connected, so I cannot independently interpret this command or generate an image. Ask about gradients, export, speed ramps or editor status.'
  )};
 }
 function submit(query,key){
  query=query.trim();if(!query)return;
  $('cpWelcome').hidden=true;appendMessage('user',query);
  const a=answer(query,key);appendMessage('assistant',a.text,a.action);
  input.value='';send.disabled=true;messages.scrollTop=messages.scrollHeight;
 }
 launch.addEventListener('click',()=>setOpen(true));
 $('copilotClose').addEventListener('click',()=>setOpen(false));
 $('copilotClear').addEventListener('click',resetChat);
 chatTab.addEventListener('click',()=>selectTab('chat'));
 imageTab.addEventListener('click',()=>selectTab('image'));
 for(const tab of [chatTab,imageTab])tab.addEventListener('keydown',e=>{
   if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
    e.preventDefault();selectTab(e.key==='Home'?'chat':e.key==='End'?'image':selected==='chat'?'image':'chat',true);
   }
 });
 $('cpForm').addEventListener('submit',e=>{e.preventDefault();submit(input.value)});
 input.addEventListener('input',()=>send.disabled=!input.value.trim());
 input.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();submit(input.value)}
 });
 for(const b of shell.querySelectorAll('[data-query]'))b.addEventListener('click',()=>{
  const text=b.dataset.query==='context'?local('Stan edytora','Editor status'):b.dataset.query==='speed'?local('Jak zrobić Speed Ramp?','How to speed ramp?'):local('Jak zrobić gradient?','How to create a gradient?');
  submit(text,b.dataset.query);
 });
 $('cpImport').addEventListener('click',()=>$('cpImageFile').click());
 $('cpImageFile').addEventListener('change',()=>{
   const f=$('cpImageFile').files[0];$('cpImageFile').value='';
   if(f&&f.type.startsWith('image/')&&!recorder&&!preparing){load(f);setOpen(false)}
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){e.preventDefault();setOpen(false)}});
 function syncVisibility(){
  const hidden=!!document.fullscreenElement||document.body.classList.contains('viewport-fullscreen')||document.body.classList.contains('wall')||document.body.classList.contains('faq')||$('rec').getAttribute('aria-pressed')==='true';
  if(hidden&&open)setOpen(false,false);shell.hidden=hidden;
 }
 new MutationObserver(syncVisibility).observe(document.body,{attributes:true,attributeFilter:['class']});
 new MutationObserver(syncVisibility).observe($('rec'),{attributes:true,attributeFilter:['aria-pressed']});
 new MutationObserver(labels).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 document.addEventListener('fullscreenchange',syncVisibility);
 selectTab('chat');labels();syncVisibility();
 return Object.freeze({isOpen:()=>open});
})();

