
/* Deck, roster and character-library view rendering. Functions read app state at call time. */
let deckListRenderKey = '';
let deckDetailRenderKey = '';
let libraryRenderKey = '';
function characterArtSlot(character,className='character-art-slot'){
 const slot=document.createElement('span');slot.className=className;slot.dataset.characterId=String(character?.id??'');slot.setAttribute('aria-hidden','true');
 const imageUrl=character?.imageUrl||character?.portraitUrl||character?.image||'';
 if(typeof imageUrl==='string'&&imageUrl.trim()){
  const img=document.createElement('img');img.src=imageUrl;img.alt='';img.loading='lazy';img.decoding='async';img.onerror=()=>{img.remove();const mark=document.createElement('span');mark.className='character-art-monogram';mark.textContent=character?.initial||'✦';slot.appendChild(mark);};slot.appendChild(img);
 }else{const mark=document.createElement('span');mark.className='character-art-monogram';mark.textContent=character?.initial||'✦';slot.appendChild(mark);}
 return slot;
}
function deckAvatarCharacter(deck){const id=deck?.avatarCharacterId??deck?.characterId;return id===null||id===undefined?null:opponents.find(character=>String(character.id)===String(id))||null;}
function profilePhotoUrl(){try{const value=localStorage.getItem('mtg-avatar');return typeof value==='string'&&value.startsWith('data:image/')?value:'';}catch{return '';}}
function setDefaultDuelAvatar(avatar){const badge=document.createElement('span');badge.className='default-profile-avatar';badge.setAttribute('aria-hidden','true');const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 64 64');svg.setAttribute('role','presentation');const head=document.createElementNS('http://www.w3.org/2000/svg','circle');head.setAttribute('cx','32');head.setAttribute('cy','20');head.setAttribute('r','12');const shoulders=document.createElementNS('http://www.w3.org/2000/svg','path');shoulders.setAttribute('d','M7 60c1.8-14.2 11.2-23 25-23s23.2 8.8 25 23H7z');svg.append(head,shoulders);badge.appendChild(svg);avatar.replaceChildren(badge);avatar.style.backgroundImage='none';}
function renderDuelAvatar(avatar,character,fallbackLabel,isPlayer=false){if(!avatar)return;avatar.replaceChildren();avatar.dataset.characterId=isPlayer?'':(character?String(character.id):'');avatar.setAttribute('aria-label',isPlayer?'صورة اللاعب':(character?'صورة: '+character.name:fallbackLabel));const imageUrl=isPlayer?profilePhotoUrl():(character?.imageUrl||character?.portraitUrl||character?.image||'');if(typeof imageUrl==='string'&&imageUrl.trim()){const slot=document.createElement('span');slot.className='character-art-slot player-character-art';const image=document.createElement('img');image.src=imageUrl;image.alt='';image.loading='lazy';image.decoding='async';image.onerror=()=>setDefaultDuelAvatar(avatar);slot.appendChild(image);avatar.appendChild(slot);avatar.style.backgroundImage='none';}else setDefaultDuelAvatar(avatar);}
function renderPlayerIdentity(){
 const avatar=$('you-avatar');if(!avatar)return;
 if(profilePhotoUrl()){renderDuelAvatar(avatar,null,'صورة اللاعب',true);return;}
 const character=deckAvatarCharacter(activeDeck());
 if(character)renderDuelAvatar(avatar,character,'صورة اللاعب');
 else setDefaultDuelAvatar(avatar);
}
function renderOpponentIdentity(){const avatar=$('opponent-avatar');if(!avatar)return;renderDuelAvatar(avatar,opponents[selectedOpponent],'صورة الخصم');}
function renderDuelPlayerIdentity(){
 const avatar=$('own-avatar');if(!avatar)return;
 if(profilePhotoUrl()){renderDuelAvatar(avatar,null,'صورة اللاعب',true);return;}
 const character=deckAvatarCharacter(activeDeck());
 if(character)renderDuelAvatar(avatar,character,'صورة اللاعب');
 else setDefaultDuelAvatar(avatar);
}
window.addEventListener('mtg:player-avatar-change',()=>{renderPlayerIdentity();renderDuelPlayerIdentity();});
function renderCharacters(){const root=$('character-track');root.textContent='';opponents.forEach((c,i)=>{const b=document.createElement('button');b.className='character'+(i===selectedOpponent?' selected':'');b.type='button';b.dataset.opponent=String(i);b.append(characterArtSlot(c,'character-portrait character-art-slot'));const name=document.createElement('span');name.className='character-name';name.textContent=c.name.trim();const theme=document.createElement('span');theme.className='character-deck';theme.textContent=c.theme;b.append(name,theme);b.addEventListener('click',()=>selectOpponent(i));root.appendChild(b);});updateOpponentText();}
function renderDeckSelectors(){const options=decks.map(d=>`<option value="${escapeAttr(d.id)}">${escapeHtml(d.name)}</option>`).join('');if($('user-deck-select')){$('user-deck-select').innerHTML=options;$('user-deck-select').value=activeDeckId;}if($('you-deck-meta')&&activeDeck())$('you-deck-meta').textContent=activeDeck().name;renderPlayerIdentity();}
function renderDeckOverview(){renderDeckList();renderDeckDetail();}
function deckTile(deck,kind='user'){
 const preset=kind==='preset',b=document.createElement('button');b.type='button';b.className='deck-tile character-template-tile'+(preset?'':' user-deck-tile');
 if(!preset){b.dataset.deckId=String(deck.id);b.classList.toggle('selected',selectedUserDeckIds.has(deck.id));b.setAttribute('aria-pressed',String(selectedUserDeckIds.has(deck.id)));}
 const character=preset?opponents.find(c=>String(c.id)===String(deck.characterId)):deckAvatarCharacter(deck);
 const art=preset?characterArtSlot(character||{id:deck.characterId,initial:'✦'},'deck-tile-art character-art-slot'):document.createElement('span');
 if(!preset){art.className='deck-tile-art';art.innerHTML=ic('deck');}
 const copy=document.createElement('span');copy.className='deck-tile-copy';
 const name=document.createElement('b');name.textContent=preset?(character?.name||deck.name):deck.name;
 const small=document.createElement('small');small.textContent=preset?(character?.theme||'قالب شخصية · قابل للتخصيص'):`${deck.main.length} رئيسية · ${deck.extra.length} إضافية`;
 copy.append(name,small);b.append(art,copy);
 b.addEventListener('click',()=>{
  if(!preset&&userDeckSelectionMode){toggleUserDeckSelection(deck.id);return;}
  selectedUserDeckIds.clear();userDeckSelectionMode=false;renderDeckList(true);
  if(preset){let d=decks.find(x=>String(x.characterId)===String(deck.characterId));if(!d){d={id:'preset-'+deck.characterId,name:deck.name,characterId:deck.characterId,avatarCharacterId:deck.characterId,main:[],extra:[],side:[]};decks.push(d);if(!saveState()){decks.pop();return;}}else if(d.avatarCharacterId===undefined||d.avatarCharacterId===null){const previousAvatar=d.avatarCharacterId;d.avatarCharacterId=deck.characterId;if(!saveState()){d.avatarCharacterId=previousAvatar;return;}}if(!setActiveDeck(d.id))return;}
  else if(!setActiveDeck(deck.id))return;
  showScreen('deck-detail');
 });
 if(!preset)bindLongPress(b,()=>{userDeckSelectionMode=true;selectedUserDeckIds.add(deck.id);renderDeckList(true);});
 return b;
}
function visibleUserDecks(){const search=($('deck-list-search')?.value||'').trim().toLowerCase();return decks.filter(d=>!d.characterId&&(!search||d.name.toLowerCase().includes(search)));}
function updateUserDeckSelectionControls(list=visibleUserDecks()){
 const selectedCount=[...selectedUserDeckIds].filter(id=>decks.some(d=>d.id===id&&!d.characterId)).length;
 const all=list.length>0&&list.every(deck=>selectedUserDeckIds.has(deck.id));
 const select=$('select-all-user-decks'),remove=$('delete-selected-user-decks');
 if(select){select.textContent=all?'إلغاء التحديد':'تحديد الكل';select.setAttribute('aria-pressed',String(all));select.disabled=!list.length;}
 if(remove){
  remove.disabled=!list.length&&!selectedCount;
  remove.setAttribute('aria-label',selectedCount? `تأكيد حذف ${selectedCount} مجموعة`:'ابدأ تحديد المجموعات للحذف');
  remove.title=selectedCount?`المجموعات المحددة: ${selectedCount} · اضغط للتأكيد`:'اضغط لتحديد أحدث مجموعة، ثم حدد ما تريد حذفه';
  remove.setAttribute('aria-pressed',String(userDeckSelectionMode&&selectedCount>0));
 }
}
function toggleUserDeckSelection(id){
 if(!decks.some(deck=>deck.id===id&&!deck.characterId))return;
 if(selectedUserDeckIds.has(id))selectedUserDeckIds.delete(id);else selectedUserDeckIds.add(id);
 userDeckSelectionMode=selectedUserDeckIds.size>0;renderDeckList(true);
}
function toggleSelectAllUserDecks(){
 const list=visibleUserDecks(),all=list.length>0&&list.every(deck=>selectedUserDeckIds.has(deck.id));
 if(all)list.forEach(deck=>selectedUserDeckIds.delete(deck.id));else list.forEach(deck=>selectedUserDeckIds.add(deck.id));
 userDeckSelectionMode=selectedUserDeckIds.size>0;renderDeckList(true);
}
function deleteSelectedUserDecks(){
 const ids=new Set([...selectedUserDeckIds].filter(id=>decks.some(deck=>deck.id===id&&!deck.characterId)));
 if(!ids.size)return;
 const previous={decks,customCharacterDecks,activeDeckId,selected:[...selectedUserDeckIds],mode:userDeckSelectionMode};
 openModal('هل تريد حذف المجموعات المحددة؟',`<p>سيتم حذف <b>${ids.size}</b> من مجموعاتك فقط. لن تتأثر مجموعات الشخصيات، ولا يمكن التراجع بعد الحذف.</p>`,[
  {label:'نعم، احذف',primary:true,action:()=>{
   const activeRemoved=ids.has(activeDeckId);
   decks=decks.filter(deck=>!ids.has(deck.id)||!!deck.characterId);
   customCharacterDecks=customCharacterDecks.filter(item=>!ids.has(item.deckId));
   if(!decks.length)decks.push({id:'my-deck',name:'مجموعتك',main:[],extra:[],side:[]});
   if(activeRemoved||!decks.some(deck=>deck.id===activeDeckId))activeDeckId=decks[0].id;
   if(!saveState()){
    decks=previous.decks;customCharacterDecks=previous.customCharacterDecks;activeDeckId=previous.activeDeckId;
    selectedUserDeckIds.clear();previous.selected.forEach(id=>selectedUserDeckIds.add(id));userDeckSelectionMode=previous.mode;
    renderDeckSelectors();renderDeckList(true);renderDeckDetail(true);return;
   }
   selectedUserDeckIds.clear();userDeckSelectionMode=false;
   closeModal();renderDeckSelectors();renderDeckList(true);renderDeckDetail(true);
   showToast('تم حذف المجموعات المحددة.');
  }},
  {label:'لا',action:closeModal}
 ]);
}
function startUserDeckDeletion(){
 const selected=[...selectedUserDeckIds].filter(id=>decks.some(deck=>deck.id===id&&!deck.characterId));
 if(userDeckSelectionMode&&selected.length){deleteSelectedUserDecks();return;}
 const list=visibleUserDecks();
 if(!list.length){showToast('لا توجد مجموعات للحذف.');return;}
 selectedUserDeckIds.clear();selectedUserDeckIds.add(list[list.length-1].id);userDeckSelectionMode=true;
 renderDeckList(true);showToast('تم تحديد أحدث مجموعة. حدد مجموعات أخرى أو اضغط السلة للتأكيد.');
}

function renderDeckList(force=false){
 const search=($('deck-list-search')?.value||'').trim().toLowerCase(),userRoot=$('user-deck-grid'),presetRoot=$('preset-deck-grid');if(!userRoot||!presetRoot)return;
 const key=search+'|'+decks.map(d=>[d.id,d.name,d.main.length,d.extra.length,d.side.length,d.characterId||''].join(':')).join(';')+'|'+[...selectedUserDeckIds].join(',')+'|'+userDeckSelectionMode;
 if(!force&&key===deckListRenderKey)return;deckListRenderKey=key;userRoot.textContent='';presetRoot.textContent='';
 const users=decks.filter(d=>!d.characterId&&(!search||d.name.toLowerCase().includes(search)));
 for(const id of [...selectedUserDeckIds])if(!decks.some(d=>d.id===id&&!d.characterId))selectedUserDeckIds.delete(id);
 if(!selectedUserDeckIds.size)userDeckSelectionMode=false;
 users.forEach(d=>userRoot.appendChild(deckTile(d)));
 if(!users.length){const e=document.createElement('div');e.className='deck-empty-slot';e.textContent='لا توجد مجموعات مطابقة. أنشئ مجموعة جديدة أو استورد ملف YDK.';userRoot.appendChild(e);}
 opponents.filter(ch=>!search||ch.name.toLowerCase().includes(search)||ch.theme.toLowerCase().includes(search)).forEach(ch=>presetRoot.appendChild(deckTile({id:`preset-${ch.id}`,name:`${ch.name} · ${ch.theme}`,characterId:ch.id},'preset')));
 $('user-decks-count').textContent=`مجموعاتك · ${users.length}`;updateUserDeckSelectionControls(users);
}
function renderDeckSlot(slot,rootId,max){
 const root=$(rootId);if(!root)return;root.textContent='';
 const d=activeDeck(),arr=d?.[slot]||[];
 if(!arr.length){const empty=document.createElement('div');empty.className='deck-empty-slot';empty.textContent=slot==='main'?'أضف بطاقات إلى المجموعة الرئيسية من قائمة البطاقات الكاملة.':slot==='extra'?'لا توجد بطاقات إضافية بعد.':'لا توجد بطاقات جانبية بعد.';root.appendChild(empty);return;}
 arr.forEach((id,index)=>root.appendChild(makeDeckThumb(id,index,slot)));
}
function renderDeckDetail(force=false){
 if(!$('deck-detail-screen'))return;
 const deck=activeDeck();if(!deck)return;
 const key=JSON.stringify([activeDeckId,deck.name,deck.main,deck.extra,deck.side]);
 if(!force&&key===deckDetailRenderKey)return;
 deckDetailRenderKey=key;
 $('detail-deck-name').textContent=deck.name;
 $('detail-deck-meta').textContent=`${deck.main.length+deck.extra.length+deck.side.length} بطاقة إجمالاً`;
 $('detail-main-count').textContent=`${deck.main.length} / 60`;
 $('detail-extra-count').textContent=`${deck.extra.length} / 15`;
 $('detail-side-count').textContent=`${deck.side.length} / 15`;
 renderDeckSlot('main','detail-main-grid',60);
 renderDeckSlot('extra','detail-extra-grid',15);
 renderDeckSlot('side','detail-side-grid',15);
}
function renderLibrary(force=false){
 const root=$('library-list');
 const key=JSON.stringify([activeLibraryTab,activeDeckId,customCharacterDecks,decks.map(d=>[d.id,d.name,d.main.length,d.extra.length,d.side.length,d.characterId||'',d.avatarCharacterId??''])]);
 if(!force&&key===libraryRenderKey)return;
 libraryRenderKey=key;root.textContent='';
 if(activeLibraryTab==='characters'){
  opponents.forEach(character=>{
   const selected=decks.some(deck=>deck.id===activeDeckId&&String(deck.avatarCharacterId??deck.characterId)===String(character.id));
   const button=document.createElement('button');button.type='button';button.className='library-item'+(selected?' selected':'');button.dataset.characterId=String(character.id);
   button.append(characterArtSlot(character,'library-character-art character-art-slot'));
   const name=document.createElement('b');name.textContent=character.name.trim();
   const meta=document.createElement('small');meta.textContent=`${character.theme} · قالب مجموعة اللاعب`;
   button.append(name,meta);button.addEventListener('click',()=>selectPlayerCharacterDeck(character));root.appendChild(button);
  });
 }else{
  customCharacterDecks.forEach(item=>{
   const deck=decks.find(x=>x.id===item.deckId);if(!deck)return;
   const character=deckAvatarCharacter(deck);
   const button=document.createElement('button');button.type='button';button.className='library-item'+(deck.id===activeDeckId?' selected':'');button.dataset.deckId=deck.id;
   button.append(characterArtSlot(character||{id:'custom',initial:'✦'},'library-character-art character-art-slot'));
   const name=document.createElement('b');name.textContent=item.name;
   const meta=document.createElement('small');meta.textContent=`${deck.main.length} رئيسية · ${deck.extra.length} إضافية · مجموعة محفوظة`;
   button.append(name,meta);button.addEventListener('click',()=>{if(!setActiveDeck(deck.id))return;if(routeStack.at(-1)==='character-library')history.back();else showScreen('setup');showToast(`تم اختيار ${item.name} لمجموعتك.`);});root.appendChild(button);
  });
  if(!customCharacterDecks.length){const empty=document.createElement('div');empty.className='deck-empty';empty.textContent='لا توجد مجموعات شخصية معدلة بعد.';root.appendChild(empty);}
 }
}
