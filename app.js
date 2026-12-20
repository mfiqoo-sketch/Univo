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
    article.dataset.category=item.category_slug||categoryForKind(item.kind);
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
    if(category!=='all')params.set('category',category);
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


/* UNIVO popup visual previews — presentation layer only */
const designPopup=document.querySelector('#design-popup');
const popupTitle=document.querySelector('#popup-title');
const popupContent=document.querySelector('#popup-content');
const popupViews={
  menu:{title:'UNIVO Menu',intro:'Everything in UNIVO, organised in one simple place.',tiles:[['⌕','Explore','Discover categories and places','explore'],['◇','Marketplace','Products, shops and services','market'],['✉','Connect','Messages and connections','connect'],['○','My profile','Your personal space','profile'],['⚙','Settings','Preferences and privacy','settings'],['◉','Language','Choose your display language','language'],['♧','Notifications','Updates and activity','notifications'],['✦','UNIVO AI','Your smart discovery assistant','ai']]},
  explore:{title:'Explore the World',intro:'Start with a category and discover what matters to you, wherever you are.',hero:{icon:'◎',title:'A world of possibilities',text:'Explore people, places, products and services through one connected experience.'},tiles:[['✦','Discover','A global overview','discover'],['◇','Shopping','Products and stores','shopping'],['⌁','Food & dining','Restaurants and cafés','food'],['⚙','Local services','Professionals and local help','services'],['↗','Vehicles','Cars and motorcycles','vehicles'],['⌂','Property','Homes and spaces','property'],['▤','Jobs','Work and opportunities','jobs'],['◎','Learning','Courses and skills','learning']]},
  market:{title:'UNIVO Marketplace',intro:'Discover products, sellers and useful services in one organised global marketplace.',hero:{icon:'◇',title:'Find what you’re looking for',text:'Browse products, discover trusted shops and explore services by location.'},shortcuts:[['⌕','Explore products','Everyday and specialist finds'],['▣','Discover shops','Seller and brand profiles'],['⌖','Local services','Useful help near your area']],cards:[['◇','Featured products','A clean product view with image, price and key details.'],['⌂','Shops & brands','Explore seller profiles, collections and locations.'],['↗','Services','Compare useful services by city and country.']],feature:'A simpler way to discover.',detail:'Marketplace listings, seller verification, prices and item pages will be connected during the programming stage. These cards are design previews, not live offers.'},
  connect:{title:'Connect',intro:'A dedicated communication area for people and businesses.',feature:'Your connections, all in one place',detail:'The visual concept includes conversations, contact cards, connection requests and a clean inbox. Messaging will be programmed later.'},
  profile:{title:'My Profile',intro:'A personal space to manage your identity, activity and saved discoveries.',stats:[['—','Saved'],['—','My listings'],['—','Connections']],feature:'Your UNIVO space',detail:'A future member dashboard will bring profile details, saved items, listings, connections and privacy controls together. Sign-in is not connected in this preview.'},
  settings:{title:'Settings',intro:'A simple, organised preferences area.',rows:[['Account preferences','Coming later'],['Privacy & visibility','Design preview'],['Language & region','Design preview'],['Appearance','Dark · Gold'],['Help & support','Coming later']]},
  language:{title:'Language & Region',intro:'Choose a comfortable display language. Regional discovery preferences can be set separately.',hero:{icon:'文',title:'Your language, your experience',text:'UNIVO is being designed for a connected world with support for languages across regions.'},shortcuts:[['EN','English','Global interface'],['اردو','اردو','پاکستان اور اردو صارفین'],['ع','العربية','العالم العربي'],['中','中文','中文界面'],['ES','Español','Interfaz en español'],['FR','Français','Interface française']] ,feature:'Region preferences',detail:'Choose a country or city in search to shape the places and services you discover. Language and location will be configurable in a later stage.'},
  notifications:{title:'Notifications',intro:'A calm activity centre with grouped updates and clear unread indicators.',feature:'You’re all caught up',detail:'New messages, connection requests, saved-search updates and account notices will appear here once those features are built.'},
  profile:{title:'Your Profile',intro:'Your personal identity and activity, brought together.',hero:{icon:'G',title:'Welcome to your UNIVO space',text:'Create a profile to introduce yourself and manage your activity across the world.'},shortcuts:[['♡','Saved items','Keep discoveries close'],['▣','My listings','Manage your posts'],['✧','Connections','People and businesses']]},
  connect:{title:'Your Connections',intro:'A focused communication space for people, teams and businesses.',hero:{icon:'✉',title:'One place to stay connected',text:'A simple communication hub for conversations, people and professional connections.'},shortcuts:[['✉','Messages','Your private conversations'],['＋','Requests','New connection requests'],['◎','Contacts','People you follow']],activity:[['✉','Inbox','A clean conversation list with unread message indicators.','MESSAGES'],['＋','Requests','A dedicated place to review new connection invitations.','REQUESTS'],['◎','Your network','People and businesses you choose to connect with.','CONTACTS']]},
  settings:{title:'Preferences & Settings',intro:'Make UNIVO feel right for you. These are visual design previews.',groups:[{title:'YOUR EXPERIENCE',items:[['◉','Language & region','Choose language and location'],['☼','Appearance','Dark theme · Champagne gold'],['⌖','Location preferences','Manage discovery location']]},{title:'ACCOUNT & PRIVACY',items:[['♙','Account details','Profile and sign-in preferences'],['◇','Privacy & visibility','Control what others can see'],['♧','Blocked accounts','Manage hidden contacts']]},{title:'SUPPORT',items:[['?','Help centre','Guides and common questions'],['✉','Contact UNIVO','Get assistance']]}]},
  notifications:{title:'Activity Centre',intro:'A clear overview of the updates that matter. These sample items demonstrate the future notification layout.',hero:{icon:'♧',title:'Your activity, organised',text:'Messages, connection requests and discovery updates will be grouped here.'},activity:[['✉','Messages','A dedicated inbox for conversations with people and businesses.','MESSAGES'],['＋','Connection requests','Review invitations and new connection activity.','CONNECTIONS'],['♡','Saved discovery','Updates related to saved interests and searches.','DISCOVERY'],['◎','Account updates','Important profile and security notices.','ACCOUNT']]}
};
let popupReturnFocus=null;
function openDesignPopup(view='menu'){
  popupReturnFocus=document.activeElement;
  const data=popupViews[view]||popupViews.menu;
  popupTitle.textContent=data.title;
  popupContent.replaceChildren();
  if(data.hero){const hero=document.createElement('div');hero.className='popup-hero';const mark=document.createElement('span');mark.className='popup-hero-mark';mark.textContent=data.hero.icon||'U';const copy=document.createElement('div');const heading=document.createElement('strong');heading.textContent=data.hero.title;const sub=document.createElement('p');sub.textContent=data.hero.text;copy.append(heading,sub);hero.append(mark,copy);popupContent.append(hero)}
  if(data.shortcuts){const grid=document.createElement('div');grid.className='popup-shortcuts';for(const [icon,title,sub] of data.shortcuts){const item=document.createElement('div');item.className='popup-shortcut';const symbol=document.createElement('span');symbol.textContent=icon;const name=document.createElement('strong');name.textContent=title;const detail=document.createElement('small');detail.textContent=sub;item.append(symbol,name,detail);grid.append(item)}popupContent.append(grid)}
  if(data.activity){const feed=document.createElement('div');feed.className='popup-activity-list';for(const [icon,title,detail,status] of data.activity){const item=document.createElement('article');item.className='popup-activity-item';const mark=document.createElement('span');mark.className='popup-activity-icon';mark.textContent=icon;const copy=document.createElement('div');const heading=document.createElement('strong');heading.textContent=title;const sub=document.createElement('p');sub.textContent=detail;const tag=document.createElement('small');tag.textContent=status;copy.append(heading,sub,tag);item.append(mark,copy);feed.append(item)}popupContent.append(feed)}
  if(data.groups){for(const group of data.groups){const section=document.createElement('section');section.className='popup-group';const heading=document.createElement('h3');heading.textContent=group.title;section.append(heading);for(const [icon,title,detail] of group.items){const row=document.createElement('div');row.className='popup-setting-item';const symbol=document.createElement('span');symbol.className='popup-setting-icon';symbol.textContent=icon;const copy=document.createElement('div');const name=document.createElement('strong');name.textContent=title;const description=document.createElement('small');description.textContent=detail;copy.append(name,description);const arrow=document.createElement('b');arrow.textContent='›';row.append(symbol,copy,arrow);section.append(row)}popupContent.append(section)}}
  if(data.intro){const p=document.createElement('p');p.className='popup-intro';p.textContent=data.intro;popupContent.append(p)}
  if(data.tiles){const grid=document.createElement('div');grid.className='popup-grid';for(const [symbol,title,description,key] of data.tiles){const button=document.createElement('button');button.type='button';button.className='popup-tile';const icon=document.createElement('span');icon.className='popup-tile-icon';icon.textContent=symbol;const copy=document.createElement('span');const strong=document.createElement('strong');strong.textContent=title;const small=document.createElement('small');small.textContent=description;copy.append(strong,small);button.append(icon,copy);button.addEventListener('click',()=>{if(key==='ai'){closeDesignPopup();openAssistant()}else if(popupViews[key])openDesignPopup(key);else if(['shopping','food','services','vehicles','property'].includes(key)){closeDesignPopup();document.querySelector('[data-category=\"'+key+'\"]')?.click()}else openDesignPopup('explore')});grid.append(button)}popupContent.append(grid)}
  if(data.cards){const grid=document.createElement('div');grid.className='popup-preview-grid';for(const [symbol,title,description] of data.cards){const card=document.createElement('div');card.className='popup-preview-card';const icon=document.createElement('span');icon.className='popup-tile-icon';icon.textContent=symbol;const strong=document.createElement('strong');strong.textContent=title;const p=document.createElement('p');p.textContent=description;card.append(icon,strong,p);grid.append(card)}popupContent.append(grid)}
  if(data.stats){const grid=document.createElement('div');grid.className='profile-stats';for(const [value,label] of data.stats){const card=document.createElement('div');card.className='profile-stat';const strong=document.createElement('strong');strong.textContent=value;const small=document.createElement('small');small.textContent=label;card.append(strong,small);grid.append(card)}popupContent.append(grid)}
  if(data.feature){const box=document.createElement('div');box.className='popup-feature';const strong=document.createElement('strong');strong.textContent=data.feature;const p=document.createElement('p');p.textContent=data.detail;box.append(strong,p);popupContent.append(box)}
  if(data.rows){for(const [label,status] of data.rows){const row=document.createElement('div');row.className='popup-row';const a=document.createElement('span');a.textContent=label;const b=document.createElement('span');b.textContent=status;row.append(a,b);popupContent.append(row)}}
  if(data.pills){for(const language of data.pills){const pill=document.createElement('span');pill.className='popup-pill';pill.textContent=language;popupContent.append(pill)}}
  designPopup.hidden=false;document.body.classList.add('assistant-open');
  requestAnimationFrame(()=>designPopup.querySelector('.popup-close')?.focus());
}
function closeDesignPopup(){
  designPopup.hidden=true;document.body.classList.remove('assistant-open');
  if(popupReturnFocus instanceof HTMLElement)popupReturnFocus.focus();
}
document.querySelector('#open-menu').addEventListener('click',()=>openDesignPopup('menu'));
document.querySelectorAll('[data-popup-close]').forEach(button=>button.addEventListener('click',closeDesignPopup));
document.querySelector('#profile-button').addEventListener('click',()=>openDesignPopup('profile'));
document.querySelector('#profile-avatar').addEventListener('click',()=>openDesignPopup('profile'));
document.querySelector('#coming-soon').addEventListener('click',()=>openDesignPopup('connect'));
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!designPopup.hidden)closeDesignPopup()});

/* Accessible popup keyboard flow */
designPopup.addEventListener('keydown',event=>{
  if(event.key!=='Tab')return;
  const focusable=[...designPopup.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(el=>!el.hidden);
  if(!focusable.length)return;
  const first=focusable[0],last=focusable[focusable.length-1];
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
});
