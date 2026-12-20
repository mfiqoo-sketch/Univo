const searchInput=document.querySelector('#global-search');
const searchButton=document.querySelector('#search-button');
const cards=[...document.querySelectorAll('.category-card')];
const listings=[...document.querySelectorAll('.listing-card')];
const emptyState=document.querySelector('#empty-state');
const resultsTitle=document.querySelector('#results-title');
const toast=document.querySelector('#toast');
let toastTimer;
function notify(message){toast.textContent=message;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),2600)}
function filterContent(category,query=''){
  let visible=0;
  listings.forEach(card=>{
    const categoryMatch=category==='all'||card.dataset.category===category;
    const queryMatch=!query||card.textContent.toLowerCase().includes(query.toLowerCase());
    const show=categoryMatch&&queryMatch;
    card.hidden=!show;if(show)visible++;
  });
  emptyState.hidden=visible!==0;
}
cards.forEach(card=>card.addEventListener('click',()=>{
  cards.forEach(item=>item.classList.toggle('active',item===card));
  const category=card.dataset.category;
  resultsTitle.textContent=category==='all'?'Explore what’s possible':card.querySelector('strong').textContent;
  filterContent(category,searchInput.value.trim());
}));
function runSearch(){
  const query=searchInput.value.trim();
  if(!query){notify('Type what you are looking for.');searchInput.focus();return}
  cards.forEach(item=>item.classList.toggle('active',item.dataset.category==='all'));
  resultsTitle.textContent='Search preview: '+query;
  filterContent('all',query);
  notify('Showing matching sample cards. Live global search is not connected yet.');
}
searchButton.addEventListener('click',runSearch);
searchInput.addEventListener('keydown',event=>{if(event.key==='Enter')runSearch()});
document.querySelector('#coming-soon').addEventListener('click',()=>notify('UNIVO Connect is planned for a future release.'));
document.querySelector('#profile-button').addEventListener('click',()=>notify('User accounts will be added in a future release.'));
document.querySelector('#profile-avatar').addEventListener('click',()=>notify('User accounts will be added in a future release.'));
document.querySelector('#year').textContent=new Date().getFullYear();
if('serviceWorker' in navigator && location.protocol.startsWith('http')){window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js').catch(()=>{}))}


/* UNIVO AI assistant preview */
const assistantPanel=document.querySelector('#assistant-panel');
const assistantInput=document.querySelector('#assistant-input');
const assistantResponse=document.querySelector('#assistant-response');
const voiceButton=document.querySelector('#voice-button');
const voiceStatus=document.querySelector('#voice-status');
function openAssistant(){assistantPanel.hidden=false;document.body.classList.add('assistant-open');setTimeout(()=>assistantInput.focus(),80)}
function closeAssistant(){assistantPanel.hidden=true;document.body.classList.remove('assistant-open');document.querySelector('#open-ai').focus()}
document.querySelector('#open-ai').addEventListener('click',openAssistant);
document.querySelector('#close-ai').addEventListener('click',closeAssistant);
document.querySelector('#assistant-backdrop').addEventListener('click',closeAssistant);
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!assistantPanel.hidden)closeAssistant()});
document.querySelectorAll('[data-prompt]').forEach(button=>button.addEventListener('click',()=>{assistantInput.value=button.dataset.prompt;assistantInput.focus()}));
function sendAssistantRequest(){
  const request=assistantInput.value.trim();
  if(!request){assistantInput.focus();voiceStatus.textContent='Please enter a request first.';return}
  assistantResponse.hidden=false;
  assistantResponse.textContent='Your request: “'+request+'” — The assistant interface is ready. Live global search and AI responses will be connected in the next development stage.';
}
document.querySelector('#assistant-send').addEventListener('click',sendAssistantRequest);
assistantInput.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();sendAssistantRequest()}});
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
if(SpeechRecognition){
  const recognition=new SpeechRecognition();
  recognition.lang=navigator.language||'ur-PK';
  recognition.interimResults=false;
  recognition.maxAlternatives=1;
  recognition.onstart=()=>{voiceButton.classList.add('listening');voiceStatus.textContent='Listening…'};
  recognition.onresult=event=>{assistantInput.value=(assistantInput.value+' '+event.results[0][0].transcript).trim();voiceStatus.textContent='Voice captured — review your words.';assistantInput.focus()};
  recognition.onerror=()=>{voiceStatus.textContent='Voice input unavailable. Please type instead.'};
  recognition.onend=()=>voiceButton.classList.remove('listening');
  voiceButton.addEventListener('click',()=>{try{recognition.start()}catch(error){voiceStatus.textContent='Voice input is already active.'}});
}else{
  voiceButton.disabled=true;
  voiceButton.title='Voice input is not supported by this browser';
  voiceStatus.textContent='Voice input not supported here';
}
