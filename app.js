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
    const queryMatch=!query||card.textContent.toLowerCase().includes(query.toLowerCase())||categoryMatch;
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
  notify('This is a design preview. Live search will be connected in a future stage.');
}
searchButton.addEventListener('click',runSearch);
searchInput.addEventListener('keydown',event=>{if(event.key==='Enter')runSearch()});
document.querySelector('#coming-soon').addEventListener('click',()=>notify('UNIVO Connect is planned for a future release.'));
document.querySelector('#profile-button').addEventListener('click',()=>notify('User accounts will be added in a future release.'));
document.querySelector('#year').textContent=new Date().getFullYear();
if('serviceWorker' in navigator && location.protocol.startsWith('http')){window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js').catch(()=>{}))}
