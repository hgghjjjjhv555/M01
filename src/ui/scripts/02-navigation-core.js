
function showScreen(name,push=true){
  if(!screenIds.includes(name))return false;
  const target=$(name+'-screen');if(!target)return false;
  if(name==='duel'&&!duelStarted){showToast('ابدأ المبارزة من صفحة الإعداد أولاً.');return false;}
  const previous=currentScreen;
  if(previous===name){if(push&&routeStack.at(-1)!==name){routeStack.push(name);history.pushState({screen:name},'','#'+name);}return true;}
  if(previous==='editor'&&name!=='editor')cancelCatalogPendingSearch();
  document.getElementById(previous+'-screen')?.classList.remove('active');
  target.classList.add('active');currentScreen=name;
  if(name==='decks')renderDeckList();
  if(name==='deck-detail')renderDeckDetail();
  if(name==='editor'){
    if(catalogFiltersNeedRefresh){renderAdvancedOptions();catalogFiltersNeedRefresh=false;}
    renderCatalog(false);$('editor-deck-name').textContent=activeDeck().name;
  }
  if(name==='character-library')renderLibrary();
  if(push&&routeStack.at(-1)!==name){routeStack.push(name);history.pushState({screen:name},'','#'+name);}
  if($('action-overlay').classList.contains('open'))closeActionSheet();
  if($('detail-overlay').classList.contains('open'))closeDetails();
  if($('modal-backdrop').classList.contains('open'))closeModal();
  window.dispatchEvent(new CustomEvent('mtg:screenchange',{detail:{screen:name,previous}}));
  return true;
}
function goBack(){if($('exit-confirm-overlay').classList.contains('open')){$('exit-confirm-overlay').classList.remove('open');return;}if($('game-settings-overlay').classList.contains('open')){$('game-settings-overlay').classList.remove('open');return;}if($('modal-backdrop').classList.contains('open')){closeModal();return;}if($('action-overlay').classList.contains('open')){closeActionSheet();return;}if($('detail-overlay').classList.contains('open')){closeDetails();return;}if(backNavigationPending)return;if(routeStack.length>1){backNavigationPending=true;history.back();setTimeout(()=>{backNavigationPending=false;},520);}else showScreen('home',false);}
