const searchInput=document.querySelector('#global-search');
const searchButton=document.querySelector('#search-button');
const countryFilter=document.querySelector('#country-filter');
const cityFilter=document.querySelector('#city-filter');
const loadMoreButton=document.querySelector('#load-more');
const resetSearchButton=document.querySelector('#reset-search');
let discoveryOffset=0;
let discoveryHasMore=false;
let discoveryRequestId=0;
let lastDiscovery={query:'',category:'all',country:'',city:''};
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
let activeCategory='all';
cards.forEach(card=>card.addEventListener('click',()=>{
  cards.forEach(item=>item.classList.toggle('active',item===card));
  activeCategory=card.dataset.category;
  const label=card.querySelector('strong').textContent;
  resultsTitle.textContent=activeCategory==='all'?'Explore what’s possible':label;
  performDiscovery(searchInput.value.trim(),activeCategory,countryFilter.value.trim(),cityFilter.value.trim());
}));
function categoryForKind(kind){
  if(kind==='product')return 'shopping';
  if(kind==='service')return 'services';
  return 'food';
}
function renderLiveResults(items,append=false){
  const grid=document.querySelector('#listing-grid');
  if(!append)grid.replaceChildren();
  for(const item of items){
    const article=document.createElement('article');
    article.className='listing-card';
    article.dataset.category=categoryForKind(item.kind);
    const art=document.createElement('div');
    art.className='listing-art '+(item.kind==='product'?'shop-art':item.kind==='service'?'service-art':'food-art');
    const kind=document.createElement('span');
    kind.textContent=String(item.kind||'result').toUpperCase();
    const heading=document.createElement('b');
    heading.textContent=item.title||'Untitled result';
    art.append(kind,heading);
    const info=document.createElement('div');
    info.className='listing-info';
    const details=document.createElement('div');
    const title=document.createElement('strong');
    title.textContent=item.title||'Untitled result';
    const meta=document.createElement('small');
    meta.textContent=[item.city,item.country_code].filter(Boolean).join(', ')||item.description||'UNIVO discovery result';
    details.append(title,meta);
    const arrow=document.createElement('span');
    arrow.className='arrow';
    arrow.textContent='↗';
    info.append(details,arrow);
    article.append(art,info);
    grid.append(article);
  }
  emptyState.hidden=grid.children.length!==0;
  emptyState.textContent='No published results found. Try a different search.';
}
async function performDiscovery(query='',category='all',country='',city='',append=false){
  const requestId=++discoveryRequestId;
  const apiBase=window.UNIVO_CONFIG?.API_BASE_URL?.trim();
  const typeMap={shopping:'product',services:'service',food:'business'};
  if(!apiBase){
    discoveryOffset=0;discoveryHasMore=false;loadMoreButton.hidden=true;
    filterContent(category,query);
    notify(country||city?'Location filters are ready; live location search needs the hosted API.':'Preview mode: live category search will activate when the API is hosted.');
    return;
  }
  if(!append){discoveryOffset=0;lastDiscovery={query,category,country,city};loadMoreButton.hidden=true;}
  loadMoreButton.disabled=true;
  if(!append){searchButton.disabled=true;searchButton.textContent='Searching…';}
  loadMoreButton.textContent='Loading…';
  try{
    const params=new URLSearchParams({limit:'20',offset:String(discoveryOffset)});
    if(query)params.set('q',query);
    if(typeMap[category])params.set('type',typeMap[category]);
    if(category==='vehicles'||category==='property')params.set('category',category);
    if(country)params.set('country',country.toUpperCase());
    if(city)params.set('city',city);
    const endpoint=apiBase.replace(/\/+$/,'')+'/api/v1/discover?'+params;
    const response=await fetch(endpoint,{headers:{Accept:'application/json'},credentials:'omit'});
    if(!response.ok)throw new Error(response.status===503?'The discovery database is not ready yet.':'Global search is temporarily unavailable.');
    const payload=await response.json();
    if(requestId!==discoveryRequestId)return;
    const items=Array.isArray(payload?.data?.items)?payload.data.items:[];
    renderLiveResults(items,append);
    discoveryOffset+=items.length;
    discoveryHasMore=payload?.data?.pagination?.has_more===true;
    loadMoreButton.hidden=!discoveryHasMore;
    loadMoreButton.textContent='Load more results';
    notify(items.length?(append?'More results loaded.':'Found '+items.length+' published results.'):'No published results found.');
  }catch(error){
    if(requestId===discoveryRequestId){
      notify(error.message||'Could not connect to global search.');
      if(append)loadMoreButton.hidden=false;
    }
  }finally{
    if(requestId===discoveryRequestId){
      searchButton.disabled=false;
      searchButton.textContent='Search';
      loadMoreButton.disabled=false;
      if(loadMoreButton.textContent==='Loading…')loadMoreButton.textContent='Load more results';
    }
  }
}
function runSearch(){
  const query=searchInput.value.trim();
  const country=countryFilter.value.trim();
  const city=cityFilter.value.trim();
  if(!query&&!country&&!city){notify('Enter a search word, country code or city.');searchInput.focus();return}
  if(country&&!/^[a-zA-Z]{2}$/.test(country)){notify('Use a two-letter country code, such as PK.');countryFilter.focus();return}
  cards.forEach(item=>item.classList.toggle('active',item.dataset.category===activeCategory));
  resultsTitle.textContent=query?'Search results: '+query:'Explore '+[city,country.toUpperCase()].filter(Boolean).join(', ');
  performDiscovery(query,activeCategory,country,city);
}
loadMoreButton.addEventListener('click',()=>performDiscovery(lastDiscovery.query,lastDiscovery.category,lastDiscovery.country,lastDiscovery.city,true));
resetSearchButton.addEventListener('click',()=>{
  searchInput.value='';countryFilter.value='';cityFilter.value='';activeCategory='all';
  cards.forEach(item=>item.classList.toggle('active',item.dataset.category==='all'));
  resultsTitle.textContent='Explore what’s possible';
  performDiscovery('','all','','');
});
searchButton.addEventListener('click',runSearch);
searchInput.addEventListener('keydown',event=>{if(event.key==='Enter')runSearch()});
countryFilter.addEventListener('input',()=>{countryFilter.value=countryFilter.value.replace(/[^a-z]/gi,'').toUpperCase()});
countryFilter.addEventListener('keydown',event=>{if(event.key==='Enter')runSearch()});
cityFilter.addEventListener('keydown',event=>{if(event.key==='Enter')runSearch()});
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
