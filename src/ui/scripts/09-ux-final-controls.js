
(() => {
  'use strict';
  const selectRecords = new Map();
  let activeMenu = null;
  const $id = id => document.getElementById(id);

  function readSelectLabel(select) {
    if (select.getAttribute('aria-label')) return select.getAttribute('aria-label');
    const label = select.closest('label');
    if (label) return [...label.childNodes].filter(n => n.nodeType === Node.TEXT_NODE).map(n => n.textContent.trim()).filter(Boolean).join(' ')
      || label.querySelector('span')?.textContent?.trim() || 'Choose';
    return select.id.replace(/^setting-/, '').replace(/^filter-/, '').replaceAll('-', ' ') || 'Choose';
  }
  function currentOption(select) {
    const option = [...select.options].find(o => o.value === select.value) || select.options[0];
    return option ? option.textContent.trim() : (document.documentElement.lang === 'en' ? 'Choose…' : 'اختر…');
  }
  function closeCustomMenu(restoreFocus=false) {
    if (!activeMenu) return;
    const record = activeMenu;
    activeMenu = null;
    record.menu.remove();
    record.button.setAttribute('aria-expanded','false');
    if (restoreFocus) record.button.focus({preventScroll:true});
  }
  function syncCustomSelect(select, updateMenu=false) {
    const record = selectRecords.get(select);
    if (!record) return;
    const label = currentOption(select);
    if (record.value.textContent !== label) record.value.textContent = label;
    // A closed menu can contain a very large archetype list. Never scan its
    // detached option buttons during language changes or background updates.
    // Refresh the selected marker only while the list is open or when opening it.
    if (record.menuBuilt && (updateMenu || activeMenu === record)) {
      const next = [...record.menu.children].find(optionButton => optionButton.dataset.value === select.value) || null;
      if (record.selectedButton !== next) {
        if (record.selectedButton) {
          record.selectedButton.setAttribute('aria-selected','false');
          const oldMark = record.selectedButton.querySelector('.custom-select-check');
          if (oldMark && oldMark.textContent) oldMark.textContent = '';
        }
        if (next) {
          next.setAttribute('aria-selected','true');
          const mark = next.querySelector('.custom-select-check');
          if (mark && mark.textContent !== '✓') mark.textContent = '✓';
        }
        record.selectedButton = next;
      }
    }
    const aria = `${readSelectLabel(select)}: ${label}`;
    if (record.button.getAttribute('aria-label') !== aria) record.button.setAttribute('aria-label',aria);
  }
  function rebuildOptions(select) {
    const record = selectRecords.get(select);
    if (!record) return;
    const wasOpen = activeMenu === record;
    if (wasOpen) closeCustomMenu(false);
    record.menu.replaceChildren();
    record.selectedButton = null;
    [...select.options].forEach(option => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'custom-select-option'; b.setAttribute('role','option');
      b.dataset.value = option.value; b.disabled = !!option.disabled;
      const label = document.createElement('span'); label.textContent = option.textContent.trim();
      const check = document.createElement('span'); check.className='custom-select-check'; check.setAttribute('aria-hidden','true');
      b.append(label,check);
      b.addEventListener('click', () => {
        if (b.disabled) return;
        select.value = option.value;
        select.dispatchEvent(new Event('change',{bubbles:true}));
        syncCustomSelect(select); closeCustomMenu(true);
      });
      record.menu.appendChild(b);
    });
    record.menuBuilt = true;
    record.menuDirty = false;
    syncCustomSelect(select,true);
  }
  function openCustomMenu(record) {
    if (record.select.disabled) return;
    if (activeMenu && activeMenu !== record) closeCustomMenu(false);
    if (activeMenu === record) { closeCustomMenu(false); return; }
    const {button,menu,select} = record;
    if (!record.menuBuilt || record.menuDirty) rebuildOptions(select);
    else syncCustomSelect(select,true);
    const rect = button.getBoundingClientRect();
    const margin = 8, gap = 5;
    const width = Math.min(Math.max(rect.width,150),window.innerWidth-margin*2);
    const left = Math.max(margin,Math.min(rect.left,window.innerWidth-width-margin));
    const availableBelow = Math.max(100,window.innerHeight-rect.bottom-margin-gap);
    const availableAbove = Math.max(100,rect.top-margin-gap);
    const maxHeight = Math.min(420,Math.round(window.innerHeight*.58),Math.max(availableBelow,availableAbove));
    const openAbove = availableBelow < Math.min(210,menu.scrollHeight||210) && availableAbove > availableBelow;
    menu.style.width = `${width}px`; menu.style.left = `${left}px`;
    menu.style.maxHeight = `${Math.max(100,maxHeight)}px`;
    menu.style.top = openAbove ? 'auto' : `${Math.min(window.innerHeight-margin-maxHeight,rect.bottom+gap)}px`;
    menu.style.bottom = openAbove ? `${window.innerHeight-rect.top+gap}px` : 'auto';
    document.body.appendChild(menu); menu.hidden = false;
    button.setAttribute('aria-expanded','true'); activeMenu = record;
    const selected = menu.querySelector('[aria-selected="true"]:not(:disabled)') || menu.querySelector('button:not(:disabled)');
    if (selected) selected.scrollIntoView({block:'nearest'});
  }
  function enhanceSelect(select) {
    if (selectRecords.has(select)) return;
    const shell = document.createElement('span');
    shell.className = `custom-select-shell ${[...select.classList].map(c=>'is-'+c).join(' ')}`;
    shell.dataset.selectId = select.id || '';
    const button = document.createElement('button'); button.type='button'; button.className='custom-select-trigger';
    button.setAttribute('aria-haspopup','listbox'); button.setAttribute('aria-expanded','false');
    const value = document.createElement('span'); value.className='custom-select-value';
    const chevron = document.createElement('span'); chevron.className='custom-select-chevron'; chevron.setAttribute('aria-hidden','true');
    button.append(value,chevron);
    const menu = document.createElement('div'); menu.className='custom-select-menu'; menu.hidden=true; menu.setAttribute('role','listbox');
    const parent = select.parentNode; parent.insertBefore(shell,select); shell.append(select,button);
    select.classList.add('native-select-source');
    const record = {select,shell,button,value,menu,menuBuilt:false,menuDirty:true,selectedButton:null}; selectRecords.set(select,record);
    button.addEventListener('click',()=>openCustomMenu(record));
    button.addEventListener('keydown',e=>{
      if (['ArrowDown','ArrowUp','Enter',' '].includes(e.key)) { e.preventDefault(); if(!activeMenu)openCustomMenu(record); else { const items=[...menu.querySelectorAll('button:not(:disabled)')]; const index=items.indexOf(document.activeElement); const next=e.key==='ArrowUp'?items[Math.max(0,index-1)]:items[Math.min(items.length-1,Math.max(0,index+1))]; next?.focus(); } }
      else if(e.key==='Escape') closeCustomMenu(false);
    });
    select.addEventListener('change',()=>syncCustomSelect(select));
    const observer = new MutationObserver(() => {
      const current = selectRecords.get(select);
      if (!current) return;
      // Closed menus are virtualized: do not walk/relabel hundreds or thousands
      // of option buttons during a language change. Rebuild lazily on next open.
      if (!current.menuBuilt || activeMenu !== current) {
        current.menuDirty = true;
        syncCustomSelect(select);
        return;
      }
      const options = [...select.options];
      const menuButtons = [...current.menu.children];
      const structureChanged = options.length !== menuButtons.length || options.some((option,index) => menuButtons[index]?.dataset.value !== option.value);
      if (structureChanged) { current.menuDirty = true; rebuildOptions(select); return; }
      options.forEach((option,index) => {
        const button = menuButtons[index];
        const label = button?.querySelector('span:not(.custom-select-check)');
        if (label && label.textContent !== option.textContent.trim()) label.textContent = option.textContent.trim();
        if (button) button.disabled = !!option.disabled;
      });
      current.selectedButton = null;
      syncCustomSelect(select);
    });
    observer.observe(select,{childList:true,attributes:true,attributeFilter:['disabled','label','value']});
    record.observer=observer;
    syncCustomSelect(select);
  }
  function refreshAllCustomSelects() {
    const selects = document.querySelectorAll('select');
    selects.forEach(enhanceSelect);
    selects.forEach(select => {
      const record = selectRecords.get(select);
      if (record?.menuBuilt) {
        if (activeMenu !== record) {
          // Keep hidden option lists out of the language-change hot path.
          record.menuDirty = true;
        } else {
          const options = [...select.options];
          const buttons = [...record.menu.children];
          const structureChanged = options.length !== buttons.length || options.some((option,index) => buttons[index]?.dataset.value !== option.value);
          if (structureChanged) rebuildOptions(select);
          else options.forEach((option,index) => {
            const label = buttons[index]?.querySelector('span:not(.custom-select-check)');
            const text = option.textContent.trim();
            if (label && label.textContent !== text) label.textContent = text;
            if (buttons[index]) buttons[index].disabled = !!option.disabled;
          });
        }
      }
      syncCustomSelect(select);
    });
  }
  document.addEventListener('pointerdown',e=>{
    if (!activeMenu) return;
    if (activeMenu.shell.contains(e.target) || activeMenu.menu.contains(e.target)) return;
    closeCustomMenu(false);
  },true);
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&activeMenu){e.preventDefault();closeCustomMenu(true);} });
  window.addEventListener('resize',()=>closeCustomMenu(false),{passive:true});
  window.addEventListener('scroll',e=>{if(activeMenu&&!activeMenu.menu.contains(e.target))closeCustomMenu(false);},{capture:true,passive:true});

  // Compact English localization for all primary navigation and tools. Card names remain source names.
  const textMap = [
    ['#home-screen .home-caption','Build your deck, choose your opponent, and enter the duel arena.'],
    ['#home-screen .home-action[data-go="setup"] span:not(.home-action-icon)','Duel'],
    ['#home-screen .home-action[data-go="setup"] i','Start a duel'],
    ['#home-screen .home-action[data-go="decks"] span:not(.home-action-icon)','Deck editor'],
    ['#home-screen .home-action[data-go="decks"] i','Create and edit your decks'],
    ['#home-screen .home-action[data-go="about"] span:not(.home-action-icon)','About'],
    ['#home-screen .home-action[data-go="about"] i','About MTG ENDLESS'],
    ['#setup-screen .section-title','Duel setup'],['#setup-screen .section-sub','Choose your deck, then select an opponent and starting life.'],
    ['#setup-screen .screen-head .btn','Manage decks'],['#setup-screen .you-copy b','You'],['#setup-screen .opponent-head b','Opponent'],
    ['#setup-screen .lp-panel .eyebrow','Life points'],['#setup-screen #random-opponent span:not(.dice-face)','Random'],['#start-duel','Start duel'],
    ['#decks-screen .section-title','Deck editor'],['#decks-screen .section-sub','Your decks and character templates in one place.'],
    ['#decks-screen .deck-list-tools .btn','Create new deck'],['#decks-screen .deck-list-title:first-child h2','Your decks'],
    ['#decks-screen .deck-list-title:first-child small','Saved locally and ready to export'],['#decks-screen .preset-section h2','Character decks'],['#decks-screen .preset-section .deck-list-title small','Character templates you can customize'],
    ['#deck-detail-screen .section-title','Deck contents'],['#empty-deck','Empty deck'],['#delete-deck','Delete deck'],['#open-full-catalog','Full card list'],
    ['#editor-screen .section-title','Full card list'],['#editor-screen .section-sub','Choose cards to add to your deck.'],['#catalog-target-label','Main'],['#filter-toggle .filter-trigger-label','Filters'],['#reset-filters','Clear'],
    ['#type-filters [data-type="all"]','All'],['#type-filters [data-type="monster"]','Monsters'],['#type-filters [data-type="spell"]','Spells'],['#type-filters [data-type="trap"]','Traps'],
    ['#catalog-filter-drawer label:nth-child(1) span','Attribute'],['#catalog-filter-drawer label:nth-child(2) span','Level'],['#catalog-filter-drawer label:nth-child(3) span','Race'],['#catalog-filter-drawer label:nth-child(4) span','Archetype'],['#catalog-filter-drawer label:nth-child(5) span','Sort'],
    ['#catalog-selection-bar b','Selected cards'],['#save-selected-cards','Save selection'],
    ['#character-library-screen .section-title','Character deck library'],['#character-library-screen .section-sub','Choose a character deck or manage your customized decks.'],['#new-character-deck','New character deck +'],['#character-library-screen [data-library-tab=characters]','Characters'],['#character-library-screen [data-library-tab=custom]','My customized decks'],['#library-save','Save decks'],['#library-export','Export'],['#library-import','Import'],
    ['#settings-screen .section-title','Settings'],['#settings-screen .section-sub','MTG ENDLESS preferences.'],
    ['#settings-audio-title','Audio & music'],['#settings-screen .music-control-head b','Background music'],['#settings-screen .music-volume-row span','Music volume'],
    ['#settings-screen-group-title','Screen settings'],['#settings-gameplay-group-title','Game settings'],
    ['#setting-language-row b','Language'],['#setting-language-row small','Interface language'],
    ['#setting-theme-row b','Appearance'],['#setting-theme-row small','Choose Dark or pure-black AMOLED'],
    ['#setting-orientation-row b','Screen orientation'],['#setting-orientation-row small','Landscape by default, with portrait option'],
    ['#setting-bot-row b','Bot intelligence'],['#setting-bot-row small','Preferred difficulty'],
    ['#setting-camera-row b','Camera angle'],['#setting-camera-row small','Arena view angle'],
    ['#setting-quality-row b','Graphics quality'],['#setting-quality-row small','Arena rendering quality and device load'],
    ['#setting-hologram-row b','Hologram'],['#setting-hologram-row small','Arena lighting and glow layer'],
    ['#setting-effects-row b','Visual effects'],['#setting-effects-row small','Enable effects inside the arena'],
    ['#settings-screen .audio-sound-row b','Sound effects'],['#settings-screen .audio-sound-row small','Interaction and notification sounds'],
    ['#settings-screen .music-control-head small','Play or pause background music'],
    ['#game-settings-overlay h3','Duel settings'],['#game-settings-overlay .game-audio-group > b','Audio & music'],['#game-settings-overlay .game-music-head strong','Background music'],['#game-settings-overlay .game-music-head small','Play or pause the music'],['#game-settings-overlay .game-music-volume > span','Music volume'],['#game-settings-overlay .game-menu-row:first-of-type span','Sound effects'],['#resume-duel','Resume duel'],['#request-exit','Exit duel'],
    ['#about-screen .section-title','About MTG ENDLESS']
  ];
  const placeholders = {'#deck-list-search':'Search decks or characters…','#card-search':'Search by card name or effect text…'};
  const ariaEnglish = {'#setting-music-toggle':'Music control','#game-music-toggle':'Music control','#open-character-library':'Character deck library','#random-opponent':'Choose a random opponent','#home-settings-gear':'Settings'};
  function setVisibleText(el,value) {
    if (!el) return;
    const nodes=[...el.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE);
    if (nodes.length) nodes[0].textContent=value;
    else if (!el.children.length) el.textContent=value;
  }
  const originalText = new Map();
  textMap.forEach(([selector])=>document.querySelectorAll(selector).forEach(el=>{
    const direct=[...el.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE);
    originalText.set(el,{direct:direct.map(n=>n.textContent),full:el.textContent});
  }));
  const originalPlaceholders = new Map(Object.keys(placeholders).map(selector=>[selector,document.querySelector(selector)?.placeholder||'']));
  const originalAria = new Map(Object.keys(ariaEnglish).map(selector=>[selector,document.querySelector(selector)?.getAttribute('aria-label')]));
  const originalOptions = new Map([...document.querySelectorAll('select')].map(el=>[el.id,[...el.options].map(o=>[o.value,o.textContent])]));
  function relabelExistingFilterOptions(english) {
    const raceNames = { 'Aqua':'Aqua','Warrior':'Warrior','Dinosaur':'Dinosaur','Divine-Beast':'Divine-Beast','Dragon':'Dragon','Fairy':'Fairy','Fiend':'Fiend','Fish':'Fish','Insect':'Insect','Machine':'Machine','Plant':'Plant','Psychic':'Psychic','Pyro':'Pyro','Reptile':'Reptile','Rock':'Rock','Sea Serpent':'Sea Serpent','Spellcaster':'Spellcaster','Thunder':'Thunder','Winged Beast':'Winged Beast','Zombie':'Zombie','Beast':'Beast','Beast-Warrior':'Beast-Warrior','Wyrm':'Wyrm','Cyberse':'Cyberse','Illusion':'Illusion','Creator God':'Creator God' };
    const race = $id('filter-race');
    if (race) [...race.options].forEach((option,index) => {
      if (index === 0) option.textContent = english ? 'Any race' : 'أي نوع';
      else option.textContent = english ? (raceNames[option.value] || option.value) : ((typeof RACE_AR!=='undefined' ? (RACE_AR[option.value] || option.value) : option.value));
    });
    const archetype = $id('filter-archetype');
    if (archetype?.options[0]) archetype.options[0].textContent = english ? 'All archetypes' : 'كل المجموعات';
    const attribute = $id('filter-attribute');
    if (attribute?.options[0]) attribute.options[0].textContent = english ? 'Any attribute' : 'أي خاصية';
    const level = $id('filter-level');
    if (level?.options[0]) level.options[0].textContent = english ? 'Any level' : 'أي مستوى';
  }

  function applyLanguage() {
    const english=settings.language==='en';
    document.documentElement.lang=english?'en':'ar';
    document.documentElement.dir=english?'ltr':'rtl';
    const app=$id('app'); if(app) app.dataset.language=english?'en':'ar';
    if (!english) {
      originalText.forEach((saved,el)=>{
        const direct=[...el.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE);
        if(direct.length) direct.forEach((n,i)=>{n.textContent=saved.direct[i]??'';});
        else if(!el.children.length) el.textContent=saved.full;
      });
      originalPlaceholders.forEach((value,selector)=>{const el=document.querySelector(selector);if(el)el.placeholder=value;});
      originalAria.forEach((value,selector)=>{const el=document.querySelector(selector);if(el&&value!==null)el.setAttribute('aria-label',value);});
      originalOptions.forEach((opts,id)=>{const el=$id(id);if(el)opts.forEach(([v,label])=>{const op=[...el.options].find(o=>o.value===v);if(op)op.textContent=label;});});
      if(typeof window.renderSubfilters==='function')window.renderSubfilters();
      // Language changes only relabel existing options; do not rebuild the large race/archetype datasets.
      relabelExistingFilterOptions(false);
      refreshAllCustomSelects(); return;
    }
    textMap.forEach(([selector,value])=>{document.querySelectorAll(selector).forEach(el=>setVisibleText(el,value));});
    Object.entries(placeholders).forEach(([selector,value])=>{const el=document.querySelector(selector);if(el)el.placeholder=value;});
    Object.entries(ariaEnglish).forEach(([selector,value])=>{const el=document.querySelector(selector);if(el)el.setAttribute('aria-label',value);});
    const settingsOptions = {
      'setting-theme':[['dark','Dark'],['amoled','AMOLED']], 'setting-quality':[['high','High'],['medium','Medium'],['low','Low']],
      'setting-bot':[['easy','Easy'],['normal','Normal'],['hard','Hard'],['expert','Expert']],
      'setting-camera':[['20','20°'],['25','25°'],['30','30°'],['35','35°']],
      'setting-language':[['ar','Arabic'],['en','English']],
      'filter-attribute':[['','Any attribute'],['DARK','DARK'],['LIGHT','LIGHT'],['EARTH','EARTH'],['WATER','WATER'],['FIRE','FIRE'],['WIND','WIND'],['DIVINE','DIVINE']],
      'filter-level':[['','Any level'],['1-4','1–4'],['5-6','5–6'],['7+','7+']],
      'filter-race':[['','Any race']], 'filter-archetype':[['','All archetypes']],
      'sort-order':[['name','Name'],['atk','ATK'],['def','DEF'],['level','Level'],['race','Race']],
      'detail-add-target':[['main','Main'],['extra','Extra'],['side','Side']],
      'user-deck-select':[]
    };
    Object.entries(settingsOptions).forEach(([id,pairs])=>{const el=$id(id);if(!el)return;if(id==='filter-race'||id==='filter-archetype') {if(el.options[0])el.options[0].textContent=pairs[0][1];return;} if(!pairs.length)return;const old=el.value; pairs.forEach(([v,label])=>{const op=[...el.options].find(o=>o.value===v);if(op)op.textContent=label;});el.value=old;});
    document.querySelectorAll('[data-type]').forEach(b=>{b.textContent=({all:'All',monster:'Monsters',spell:'Spells',trap:'Traps'})[b.dataset.type]||b.textContent;});
    document.querySelectorAll('[data-orient]').forEach(el=>{[['landscape','Landscape'],['portrait','Portrait'],['auto','Auto']].forEach(([v,label])=>{const op=[...el.options].find(o=>o.value===v);if(op)op.textContent=label;});});
    if(typeof window.renderSubfilters==='function')window.renderSubfilters();
    // Keep filter data and selected values intact; only update the labels already in the selects.
    relabelExistingFilterOptions(true);
    ['setting-music-toggle','game-music-toggle'].forEach(id=>{const b=$id(id);if(b){const on=settings.music;const label=on?'Pause music':'Play music';b.setAttribute('aria-label',label);const t=b.querySelector('.music-play-label');if(t)t.textContent=label;}});
    document.querySelectorAll('[data-setting-toggle],[data-game-toggle]').forEach(b=>{if(b.dataset.settingToggle==='sound'||b.dataset.gameToggle==='sound')b.setAttribute('aria-label','Sound effects');if(b.dataset.settingToggle==='effects'||b.dataset.gameToggle==='effects')b.setAttribute('aria-label','Visual effects');if(b.dataset.settingToggle==='hologram'||b.dataset.gameToggle==='hologram')b.setAttribute('aria-label','Hologram');});
    refreshAllCustomSelects();
  }
  // Add English labels to dynamic type filters and race options when the user changes language.
  const baseRenderSubfilters=window.renderSubfilters;
  if(typeof baseRenderSubfilters==='function') window.renderSubfilters=function(){
    baseRenderSubfilters();
    if(settings.language==='en'){
      const labels={ 'الكل':'All','كل الوحوش':'All monsters','عادي':'Normal','تأثير':'Effect','طقوس':'Ritual','اندماج':'Fusion','سنكرو':'Synchro','إكسـيز':'Xyz','رابط':'Link','بندول':'Pendulum','قلب':'Flip','كل السحر':'All spells','سحر عادي':'Normal spell','سريع':'Quick-play','مستمر':'Continuous','تجهيز':'Equip','ميداني':'Field','كل الفخاخ':'All traps','مضاد':'Counter' };
      document.querySelectorAll('#subtype-filters button').forEach(b=>{b.textContent=labels[b.textContent]||b.textContent;});
    }
  };
  const baseRenderAdvancedOptions=window.renderAdvancedOptions;
  if(typeof baseRenderAdvancedOptions==='function') window.renderAdvancedOptions=function(){
    baseRenderAdvancedOptions();
    if(settings.language==='en'){
      const races={'Aqua':'Aqua','Warrior':'Warrior','Dinosaur':'Dinosaur','Divine-Beast':'Divine-Beast','Dragon':'Dragon','Fairy':'Fairy','Fiend':'Fiend','Fish':'Fish','Insect':'Insect','Machine':'Machine','Plant':'Plant','Psychic':'Psychic','Pyro':'Pyro','Reptile':'Reptile','Rock':'Rock','Sea Serpent':'Sea Serpent','Spellcaster':'Spellcaster','Thunder':'Thunder','Winged Beast':'Winged Beast','Zombie':'Zombie','Beast':'Beast','Beast-Warrior':'Beast-Warrior','Wyrm':'Wyrm','Cyberse':'Cyberse','Illusion':'Illusion','Creator God':'Creator God'};
      const race=$id('filter-race'); [...race.options].forEach(o=>{if(o.value)o.textContent=races[o.value]||o.value;else o.textContent='Any race';});
      const first=$id('filter-attribute')?.options[0];if(first)first.textContent='Any attribute';
      const arc=$id('filter-archetype')?.options[0];if(arc)arc.textContent='All archetypes';
    }
    refreshAllCustomSelects();
  };
  const baseRenderCatalog=window.renderCatalog;
  if(typeof baseRenderCatalog==='function') window.renderCatalog=function(...args){
    baseRenderCatalog(...args);
    if(settings.language==='en'){
      const total=filteredCards().length,shown=$id('catalog-grid')?.querySelectorAll('.catalog-card').length||0;
      const count=$id('catalog-count'); if(count)count.textContent=`${total.toLocaleString('en-US')} cards in database · ${shown} shown`;
      const note=$id('catalog-end-note'); if(note)note.textContent=total===0?'No matching cards.':total>CATALOG_VIRTUAL_THRESHOLD?'Scroll to browse more cards.':shown>=total?'End of results.':'Scroll down for more.';
      const source=$id('catalog-source'); if(source)source.textContent=catalogSource==='مصدر بيانات تجريبي قديم - Yu-Gi-Oh'?'Legacy sample source · Yu-Gi-Oh':catalogSource;
    }
  };
  const baseUpdateCatalogSelection=window.updateCatalogSelection;
  if(typeof baseUpdateCatalogSelection==='function') window.updateCatalogSelection=function(){
    baseUpdateCatalogSelection();
    if(settings.language==='en'){
      const count=$id('selected-card-count');if(count)count.textContent=`${selectedCatalogCards.size} cards selected`;
      const save=$id('save-selected-cards');if(save)save.textContent=selectedCatalogCards.size?`Save ${selectedCatalogCards.size} cards`:'Save selection';
    }
  };
  const baseShowToast=window.showToast;
  if(typeof baseShowToast==='function') window.showToast=function(message){
    if(settings.language==='en'){
      const known={'تم تفعيل وضع AMOLED.':'AMOLED mode enabled.','تم تفعيل الوضع الداكن.':'Dark mode enabled.','تم حفظ مستوى الذكاء المفضل؛ لا يوجد بوت فعلي في النموذج.':'Bot difficulty preference saved; this prototype has no active bot.','لا توجد بطاقات مطابقة.':'No matching cards.'};
      message=known[message]||message;
    }
    return baseShowToast(message);
  };
  const raceEnglish = {'Aqua':'Aqua','Warrior':'Warrior','Dinosaur':'Dinosaur','Divine-Beast':'Divine-Beast','Dragon':'Dragon','Fairy':'Fairy','Fiend':'Fiend','Fish':'Fish','Insect':'Insect','Machine':'Machine','Plant':'Plant','Psychic':'Psychic','Pyro':'Pyro','Reptile':'Reptile','Rock':'Rock','Sea Serpent':'Sea Serpent','Spellcaster':'Spellcaster','Thunder':'Thunder','Winged Beast':'Winged Beast','Zombie':'Zombie','Beast':'Beast','Beast-Warrior':'Beast-Warrior','Wyrm':'Wyrm','Cyberse':'Cyberse','Illusion':'Illusion','Creator God':'Creator God'};
  window.applyLanguage=applyLanguage;
  window.refreshCustomSelects=refreshAllCustomSelects;
  // Make synchronization update the custom render while retaining the original state logic.
  if (typeof window.syncSettingControls==='function') {
    const originalSync=window.syncSettingControls;
    window.syncSettingControls=function(){originalSync();refreshAllCustomSelects();};
  }
  refreshAllCustomSelects();
  applyLanguage();
})();
