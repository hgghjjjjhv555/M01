
'use strict';
const $ = (id) => document.getElementById(id);
// Catalog endpoints live inside adapters, never in the UI/domain layer.
let activeCatalogAdapter;
const STORAGE_KEY = 'mtg-endless-ui-v4';
const DB_NAME = 'mtg-endless-card-cache';
const DB_STORE = 'catalog';
const screenIds = ['home','setup','decks','deck-detail','editor','character-library','duel','settings','about'];
let currentScreen='home', routeStack=['home'], backNavigationPending=false;
let selectedUserDeckIds=new Set(), userDeckSelectionMode=false;
let selectedOpponent=0, selectedLP=4000, selectedCharacterDeck='مجموعتك';
let activeFilter='all', activeSubfilter='all', catalogPage=0, activeLibraryTab='characters';
let selectedCatalogCards=new Set(), catalogReturnScreen='deck-detail', catalogSort='name';
let catalogFiltersNeedRefresh=true;
let activeDeckId='my-deck', activeDeckTab='main', activeAddTarget='main';
let cards=[], cardsById=new Map(), catalogSource='قاعدة محلية تجريبية', catalogReady=false, catalogGame='unknown';
let toastTimer=null, duelStarted=false, turn=1, phase='MAIN1', ownLP=4000, oppLP=4000, normalSummonUsed=false;
let selectedHandCard=null, selectedZone=null, hand=[], longPressActive=false;
let pileCards={'grave-own':[],'grave-opponent':[],'banished-own':[],'banished-opponent':[]};
let fieldCards={own:null,opponent:null};
let zones={oppBack:Array(5).fill(null),oppMon:Array(5).fill(null),ownMon:Array(5).fill(null),ownBack:Array(5).fill(null)};
let duelLog=[];
let pileCounts={'deck-opponent':38,'extra-opponent':15,'grave-opponent':0,'banished-opponent':0,'field-opponent':0,'deck-own':0,'extra-own':0,'grave-own':0,'banished-own':0,'field-own':0};
const fallbackCards = [
{id:'46986414',name:'Dark Magician',type:'Normal Monster',category:'monster',sub:'normal',level:7,atk:2500,def:2100,attribute:'DARK',race:'Spellcaster',archetype:'Dark Magician',icon:'✦',text:'The ultimate wizard in terms of attack and defense.'},
{id:'89631139',name:'Blue-Eyes White Dragon',type:'Normal Monster',category:'monster',sub:'normal',level:8,atk:3000,def:2500,attribute:'LIGHT',race:'Dragon',archetype:'Blue-Eyes',icon:'◇',text:'This legendary dragon is a powerful engine of destruction.'},
{id:'17985575',name:'Lord of D.',type:'Effect Monster',category:'monster',sub:'effect',level:4,atk:1200,def:1100,attribute:'DARK',race:'Spellcaster',icon:'♜',text:'Dragon monsters on the field cannot be targeted by card effects.'},
{id:'83764718',name:'Monster Reborn',type:'Spell Card',category:'spell',sub:'normal',race:'Normal',icon:'✧',text:'Target 1 monster in either GY; Special Summon it.'},
{id:'43973174',name:'Flute of Summoning Dragon',type:'Spell Card',category:'spell',sub:'normal',race:'Normal',icon:'♬',text:'Special Summon up to 2 Dragon monsters from your hand.'},
{id:'44095762',name:'Mirror Force',type:'Trap Card',category:'trap',sub:'normal',race:'Normal',icon:'◈',text:'When an opponent\'s monster declares an attack: destroy all your opponent\'s Attack Position monsters.'},
{id:'12580477',name:'Raigeki',type:'Spell Card',category:'spell',sub:'normal',race:'Normal',icon:'ϟ',text:'Destroy all monsters your opponent controls.'},
{id:'40640057',name:'Kuriboh',type:'Effect Monster',category:'monster',sub:'effect',level:1,atk:300,def:200,attribute:'DARK',race:'Fiend',icon:'●',text:'During damage calculation, discard this card to reduce battle damage to 0.'},
{id:'26202165',name:'Sangan',type:'Effect Monster',category:'monster',sub:'effect',level:3,atk:1000,def:600,attribute:'DARK',race:'Fiend',icon:'◉',text:'When sent from the field to the GY, add a qualifying monster to your hand.'},
{id:'04178474',name:'Dust Tornado',type:'Trap Card',category:'trap',sub:'normal',race:'Normal',icon:'〰',text:'Target 1 Spell/Trap your opponent controls; destroy it.'},
{id:'14087893',name:'Book of Moon',type:'Quick-Play Spell',category:'spell',sub:'quick',race:'Quick-Play',icon:'☾',text:'Target 1 face-up monster on the field; change it to face-down Defense Position.'},
{id:'66788016',name:'Fissure',type:'Spell Card',category:'spell',sub:'normal',race:'Normal',icon:'⌁',text:'Destroy the 1 face-up monster your opponent controls with the lowest ATK.'},
{id:'13039848',name:'Giant Soldier of Stone',type:'Normal Monster',category:'monster',sub:'normal',level:3,atk:1300,def:2000,attribute:'EARTH',race:'Rock',icon:'♙',text:'A giant warrior made of stone.'},
{id:'04206964',name:'Trap Hole',type:'Trap Card',category:'trap',sub:'normal',race:'Normal',icon:'⌄',text:'When your opponent Normal or Flip Summons a monster with 1000 or more ATK: destroy it.'},
{id:'70781052',name:'Summoned Skull',type:'Normal Monster',category:'monster',sub:'normal',level:6,atk:2500,def:1200,attribute:'DARK',race:'Fiend',icon:'☠',text:'A fiend with dark powers for confusing the enemy.'},
{id:'44519536',name:'Polymerization',type:'Spell Card',category:'spell',sub:'normal',race:'Normal',icon:'✣',text:'Fusion Summon 1 Fusion Monster from your Extra Deck.'},
{id:'24094653',name:'Mystical Space Typhoon',type:'Quick-Play Spell',category:'spell',sub:'quick',race:'Quick-Play',icon:'🜁',text:'Target 1 Spell/Trap on the field; destroy that target.'},
{id:'53582587',name:'Call of the Haunted',type:'Continuous Trap',category:'trap',sub:'continuous',race:'Continuous',icon:'♧',text:'Target 1 monster in your GY; Special Summon it in Attack Position.'},
{id:'23995346',name:'Blue-Eyes Ultimate Dragon',type:'Fusion Monster',category:'monster',sub:'fusion',level:12,atk:4500,def:3800,attribute:'LIGHT',race:'Dragon',icon:'◇',text:'Blue-Eyes White Dragon + Blue-Eyes White Dragon + Blue-Eyes White Dragon.'}
];
const opponents=[
{id:0,name:'Yami Yugi',theme:'Duel Monsters',initial:'Y'},
{id:1,name:'Yugi Muto',theme:'Duel Monsters',initial:'Y'},
{id:2,name:'Jaden Yuki',theme:'GX',initial:'J'},
{id:3,name:'Yusei Fudo',theme:"5D's",initial:'Y'},
{id:4,name:'Yuma Tsukumo',theme:'ZEXAL',initial:'Y'},
{id:5,name:'Astral',theme:'ZEXAL',initial:'A'},
{id:6,name:'Yuya Sakaki',theme:'ARC-V',initial:'Y'},
{id:7,name:'Abidos the Third',theme:'GX',initial:'A'},
{id:8,name:'Adrian Gecko',theme:'GX',initial:'A'},
{id:9,name:'Ai',theme:'VRAINS',initial:'A'},
{id:10,name:'Akiza Izinski',theme:"5D's",initial:'A'},
{id:11,name:'Aknadin',theme:'Duel Monsters',initial:'A'},
{id:12,name:'Alexis Rhodes',theme:'GX',initial:'A'},
{id:13,name:'Alito',theme:'ZEXAL',initial:'A'},
{id:14,name:'Allie',theme:'SEVENS / GO RUSH!!',initial:'A'},
{id:15,name:'Amnael',theme:'GX',initial:'A'},
{id:16,name:'Anna Kaboom',theme:'ZEXAL',initial:'A'},
{id:17,name:'Arkana',theme:'Duel Monsters',initial:'A'},
{id:18,name:'Aster Phoenix',theme:'GX',initial:'A'},
{id:19,name:'Axel Brodie',theme:'GX',initial:'A'},
{id:20,name:'Bandit Keith',theme:'Duel Monsters',initial:'B'},
{id:21,name:'Bandit King Bakura',theme:'Duel Monsters',initial:'B'},
{id:22,name:'Bashford',theme:'ZEXAL',initial:'B'},
{id:23,name:'Bastion Misawa',theme:'GX',initial:'B'},
{id:24,name:'Blitz Boylston',theme:'ZEXAL',initial:'B'},
{id:25,name:'Bob',theme:'ZEXAL',initial:'B'},
{id:26,name:'Bonz',theme:'Duel Monsters',initial:'B'},
{id:27,name:'Bronk Stone',theme:'ZEXAL',initial:'B'},
{id:28,name:'Cal Kolter',theme:'ZEXAL',initial:'C'},
{id:29,name:'Camula',theme:'GX',initial:'C'},
{id:30,name:'Caswell Francis',theme:'ZEXAL',initial:'C'},
{id:31,name:'Cathy Katherine',theme:'ZEXAL',initial:'C'},
{id:32,name:'Chancellor',theme:'GX',initial:'C'},
{id:33,name:'Chazz Princeton',theme:'GX',initial:'C'},
{id:34,name:'Chumley Huffington',theme:'GX',initial:'C'},
{id:35,name:'Crow Hogan',theme:"5D's",initial:'C'},
{id:36,name:'Dartz',theme:'Duel Monsters',initial:'D'},
{id:37,name:'Declan Akaba',theme:'ARC-V',initial:'D'},
{id:38,name:'Devack',theme:"5D's",initial:'D'},
{id:39,name:'Dextra',theme:'ZEXAL',initial:'D'},
{id:40,name:'Don Piero',theme:'SEVENS',initial:'D'}
];
const defaultState={decks:[{id:'my-deck',name:'مجموعتك',main:[],extra:[],side:[]}],activeDeckId:'my-deck',settings:{language:'ar',theme:'dark',sound:true,music:true,musicVolume:35,effects:true,hologram:true,quality:'high',bot:'normal',camera:25,orient:'landscape',startingLP:4000},customCharacterDecks:[]};
let appState=loadState();
let decks=appState.decks, settings=appState.settings, customCharacterDecks=appState.customCharacterDecks||[];
settings.orient=['landscape','portrait','auto'].includes(settings.orient)?settings.orient:'landscape';
settings.theme=['dark','amoled'].includes(settings.theme)?settings.theme:'dark';
settings.language=['ar','en'].includes(settings.language)?settings.language:'ar';
settings.camera=[20,25,30,35,45,60].includes(Number(settings.camera))?Number(settings.camera):25;
settings.musicVolume=Number.isFinite(Number(settings.musicVolume))?Math.max(0,Math.min(100,Math.round(Number(settings.musicVolume)))):35;
selectedLP=[4000,8000].includes(Number(settings.startingLP))?Number(settings.startingLP):4000;
settings.startingLP=selectedLP;
activeDeckId=appState.activeDeckId||decks[0]?.id||'my-deck';
if(!Array.isArray(decks)||!decks.length){decks=structuredClone(defaultState.decks);activeDeckId='my-deck';}

function loadState(){try{const raw=localStorage.getItem(STORAGE_KEY);if(!raw)return structuredClone(defaultState);const parsed=JSON.parse(raw);return {...structuredClone(defaultState),...parsed,settings:{...defaultState.settings,...(parsed.settings||{})},decks:Array.isArray(parsed.decks)?parsed.decks:structuredClone(defaultState.decks)};}catch{return structuredClone(defaultState);}}
function saveState(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify({decks,activeDeckId,settings,customCharacterDecks}));return true;}catch(e){showToast('تعذر حفظ التغييرات محلياً. تحقق من مساحة التخزين أو أذونات المتصفح.');return false;}}
function activeDeck(){return decks.find(d=>d.id===activeDeckId)||decks[0];}
function showToast(message){const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2400);}

document.querySelectorAll('[data-go]').forEach(btn=>btn.addEventListener('click',()=>{const target=btn.dataset.go;if(target==='home'){routeStack=['home'];showScreen('home',false);history.replaceState({screen:'home'},'','#home');}else showScreen(target);}));
document.querySelectorAll('[data-back]').forEach(btn=>btn.addEventListener('click',goBack));
document.addEventListener('keydown',e=>{if(e.key==='Escape')goBack();});

function normalizeYuGiOhCard(raw){const type=String(raw.type||'');const lower=type.toLowerCase();const category=lower.includes('spell')?'spell':lower.includes('trap')?'trap':(lower.includes('monster')||lower==='token')?'monster':'other';let sub='normal';if(category==='monster'){if(/synchro/i.test(type))sub='synchro';else if(/xyz/i.test(type))sub='xyz';else if(/link/i.test(type))sub='link';else if(/fusion/i.test(type))sub='fusion';else if(/ritual/i.test(type))sub='ritual';else if(/pendulum/i.test(type))sub='pendulum';else if(/flip/i.test(type))sub='flip';else if(/spirit/i.test(type))sub='spirit';else if(/toon/i.test(type))sub='toon';else if(/union/i.test(type))sub='union';else if(/gemini/i.test(type))sub='gemini';else if(/effect/i.test(type))sub='effect';else if(/normal/i.test(type))sub='normal';}else{sub=String(raw.race||'normal').toLowerCase().replace(/[^a-z0-9]+/g,'-');}
const extra=/fusion|synchro|xyz|link/i.test(type);return {id:String(raw.id),name:raw.name||'Unknown Card',type,category,sub,level:raw.level??null,atk:raw.atk??null,def:raw.def??null,attribute:raw.attribute||'',race:raw.race||'',archetype:raw.archetype||'',text:raw.desc||'',extra,frame:raw.frameType||category,image:raw.card_images?.[0]?.image_url_small||raw.card_images?.[0]?.image_url||'',icon:category==='monster'?'✦':category==='spell'?'✧':'◈',rawBanlist:raw.banlist_info||null};}
function dbOpen(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>req.result.createObjectStore(DB_STORE);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
async function readCachedCards(cacheKey){let db;try{db=await dbOpen();return await new Promise(resolve=>{const req=db.transaction(DB_STORE,'readonly').objectStore(DB_STORE).get(cacheKey);req.onsuccess=()=>{const v=req.result;resolve(v&&Date.now()-v.savedAt<7*86400000&&Array.isArray(v.cards)?{cards:v.cards,normalized:!!v.normalized,savedAt:v.savedAt}:null);};req.onerror=()=>resolve(null);});}catch{return null;}finally{db?.close();}}
async function writeCachedCards(data,cacheKey,normalized=false){let db;try{db=await dbOpen();await new Promise((resolve,reject)=>{const tx=db.transaction(DB_STORE,'readwrite');tx.objectStore(DB_STORE).put({cards:data,normalized,savedAt:Date.now()},cacheKey);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('IndexedDB transaction aborted'));});}catch{/* local cache is optional */}finally{db?.close();}}

/* MTG-native card shape. It intentionally has no level/ATK/DEF/extra-deck fields. */
function normalizeMtgCard(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || typeof raw.name !== 'string') {
    throw new TypeError('Invalid Scryfall card object');
  }
  const faces = Array.isArray(raw.card_faces) && raw.card_faces.length
    ? raw.card_faces
    : [{
        name: raw.name, mana_cost: raw.mana_cost, type_line: raw.type_line,
        oracle_text: raw.oracle_text, power: raw.power, toughness: raw.toughness,
        loyalty: raw.loyalty, colors: raw.colors, image_uris: raw.image_uris, artist: raw.artist
      }];
  const normalizeFace = face => ({
    oracleId: face.oracle_id || null,
    name: String(face.name || ''),
    manaCost: face.mana_cost || '',
    typeLine: face.type_line || '',
    oracleText: face.oracle_text || '',
    power: face.power ?? null,
    toughness: face.toughness ?? null,
    loyalty: face.loyalty ?? null,
    colors: Array.isArray(face.colors) ? [...face.colors] : [],
    imageUris: face.image_uris ? { ...face.image_uris } : {},
    artist: face.artist || ''
  });
  const cardFaces = faces.map(normalizeFace);
  const imageUris = raw.image_uris || cardFaces.find(face => Object.keys(face.imageUris).length)?.imageUris || {};
  return {
    game: 'mtg',
    provider: 'scryfall',
    id: raw.id,
    oracleId: raw.oracle_id || null,
    name: raw.name,
    layout: raw.layout || 'normal',
    language: raw.lang || 'en',
    setCode: raw.set || '',
    setName: raw.set_name || '',
    collectorNumber: raw.collector_number || '',
    rarity: raw.rarity || '',
    manaCost: raw.mana_cost || '',
    manaValue: Number.isFinite(Number(raw.cmc)) ? Number(raw.cmc) : null,
    typeLine: raw.type_line || '',
    colors: Array.isArray(raw.colors) ? [...raw.colors] : [],
    colorIdentity: Array.isArray(raw.color_identity) ? [...raw.color_identity] : [],
    keywords: Array.isArray(raw.keywords) ? [...raw.keywords] : [],
    oracleText: raw.oracle_text || '',
    power: raw.power ?? null,
    toughness: raw.toughness ?? null,
    loyalty: raw.loyalty ?? null,
    producedMana: Array.isArray(raw.produced_mana) ? [...raw.produced_mana] : [],
    legalities: raw.legalities ? { ...raw.legalities } : {},
    imageUris: { ...imageUris },
    cardFaces,
    artist: raw.artist || cardFaces.find(face => face.artist)?.artist || '',
    scryfallUri: raw.scryfall_uri || '',
    apiUri: raw.uri || ''
  };
}

let scryfallRequestQueue = Promise.resolve();
let lastScryfallRequestAt = 0;
function fetchScryfall(url, { signal } = {}) {
  const request = scryfallRequestQueue.then(async () => {
    const delay = Math.max(0, 500 - (Date.now() - lastScryfallRequestAt));
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    lastScryfallRequestAt = Date.now();
    return fetch(url, {
      signal,
      cache: 'default',
      headers: { Accept: 'application/json;q=0.9,*/*;q=0.8' }
    });
  });
  scryfallRequestQueue = request.then(() => undefined, () => undefined);
  return request;
}

/* Explicit legacy catalog provider. This is intentionally NOT an MTG adapter. */
const CardCatalogAdapters = Object.freeze({
  legacyYuGiOh: Object.freeze({
    id: 'legacy-yugioh-demo',
    game: 'yugioh',
    label: 'Yu-Gi-Oh · مصدر بيانات تجريبي قديم',
    endpoint: 'https://db.ygoprodeck.com/api/v7/cardinfo.php',
    cacheKey: 'legacy-yugioh-all',
    normalize: normalizeYuGiOhCard,
    validate(rawCards) {
      return Array.isArray(rawCards) && rawCards.length > 0 && rawCards.every(card =>
        card && card.id !== undefined && typeof card.name === 'string' && typeof card.type === 'string'
      );
    },
    async fetchAll({ signal } = {}) {
      const response = await fetch(this.endpoint, { signal, cache: 'default' });
      if (!response.ok) throw new Error(`Catalog HTTP ${response.status}`);
      const payload = await response.json();
      if (!Array.isArray(payload.data)) throw new Error('Catalog payload has no data array');
      return payload.data;
    }
  }),
  scryfallMtg: Object.freeze({
    id: 'scryfall-mtg',
    game: 'mtg',
    label: 'Magic: The Gathering · Scryfall',
    endpoint: 'https://api.scryfall.com',
    normalize: normalizeMtgCard,
    validate(rawCard) {
      return !!rawCard && typeof rawCard === 'object' && rawCard.object === 'card' &&
        typeof rawCard.id === 'string' && typeof rawCard.name === 'string' && typeof rawCard.type_line === 'string';
    },
    async search({ query, page = 1, signal } = {}) {
      const q = String(query || '').trim();
      if (!q) throw new TypeError('A Scryfall search query is required');
      const pageNumber = Math.max(1, Math.floor(Number(page) || 1));
      const url = `${this.endpoint}/cards/search?q=${encodeURIComponent(q)}&page=${pageNumber}`;
      const response = await fetchScryfall(url, { signal });
      if (response.status === 429) throw new Error('Scryfall rate limit (429): pause requests before searching again');
      if (!response.ok) throw new Error(`Scryfall HTTP ${response.status}`);
      const payload = await response.json();
      if (!payload || !Array.isArray(payload.data) || !payload.data.every(this.validate)) {
        throw new Error('Invalid Scryfall card search payload');
      }
      return {
        cards: payload.data.map(this.normalize),
        hasMore: !!payload.has_more,
        nextPage: payload.has_more ? pageNumber + 1 : null,
        nextPageUrl: payload.has_more && typeof payload.next_page === 'string' ? payload.next_page : null,
        totalCards: Number(payload.total_cards) || 0
      };
    }
  })
});
activeCatalogAdapter = CardCatalogAdapters.legacyYuGiOh;
let catalogLoadGeneration=0;
const catalogNameCollator=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
function yieldCatalogWork(){return new Promise(resolve=>{if('requestIdleCallback'in window)requestIdleCallback(()=>resolve(),{timeout:50});else setTimeout(resolve,0);});}
function commitCardData(normalized,source,adapter){
  cards=normalized;cardsById=new Map(cards.map(c=>[c.id,c]));catalogSource=source;catalogGame=adapter.game;catalogReady=true;catalogFiltersNeedRefresh=true;
  if(currentScreen==='editor'){renderAdvancedOptions();catalogFiltersNeedRefresh=false;renderCatalog(true);}else $('catalog-source').textContent=catalogSource;
  if((currentScreen==='deck-detail'||activeDeck()?.main.length||activeDeck()?.extra.length||activeDeck()?.side.length)&&typeof renderDeckDetail==='function')renderDeckDetail(true);
}
async function useNormalizedCardData(normalized,source,adapter=activeCatalogAdapter){
  const generation=++catalogLoadGeneration;const prepared=normalized.filter(c=>c&&c.id!==undefined&&c.category!=='other');
  prepared.sort((a,b)=>catalogNameCollator.compare(a.name||'',b.name||''));
  if(generation!==catalogLoadGeneration)return false;
  prepared.forEach(c=>{if(!c._searchText)c._searchText=`${c.name||''} ${c.text||''} ${c.archetype||''} ${c.type||''}`.toLowerCase();});
  commitCardData(prepared,source,adapter);return true;
}
async function useCardData(rawCards,source,adapter=activeCatalogAdapter){
  const generation=++catalogLoadGeneration;const normalized=[];const batchSize=320;
  for(let start=0;start<rawCards.length;start+=batchSize){
    if(generation!==catalogLoadGeneration)return false;
    const end=Math.min(rawCards.length,start+batchSize);
    for(let i=start;i<end;i++){const card=adapter.normalize(rawCards[i]);if(card.category!=='other'){card._searchText=`${card.name} ${card.text} ${card.archetype} ${card.type}`.toLowerCase();normalized.push(card);}}
    if(end<rawCards.length)await yieldCatalogWork();
  }
  if(generation!==catalogLoadGeneration)return false;
  normalized.sort((a,b)=>catalogNameCollator.compare(a.name||'',b.name||''));
  commitCardData(normalized,source,adapter);return true;
}
function fetchLegacyCatalogInWorker(adapter){
  if(typeof Worker!=='function'||typeof Blob!=='function'||!URL.createObjectURL)return Promise.resolve(null);
  const normalizeSource=normalizeYuGiOhCard.toString();
  const workerSource=`const normalizeCard=(${normalizeSource});
onmessage=async event=>{try{const response=await fetch(event.data.endpoint,{cache:'default'});if(!response.ok)throw new Error('Catalog HTTP '+response.status);const payload=await response.json();if(!payload||!Array.isArray(payload.data))throw new Error('Catalog payload has no data array');const cards=[];for(const raw of payload.data){const c=normalizeCard(raw);if(c.category!=='other'){c._searchText=(c.name+' '+c.text+' '+c.archetype+' '+c.type).toLowerCase();cards.push(c);}}cards.sort((a,b)=>a.name.localeCompare(b.name));postMessage({ok:true,cards});}catch(error){postMessage({ok:false,error:String(error&&error.message||error)});}};`;
  let objectUrl='';let worker;
  try{objectUrl=URL.createObjectURL(new Blob([workerSource],{type:'text/javascript'}));worker=new Worker(objectUrl);}catch(_){if(objectUrl)URL.revokeObjectURL(objectUrl);return Promise.resolve(null);}
  return new Promise((resolve,reject)=>{let settled=false;const timer=setTimeout(()=>finish(new Error('Catalog worker timed out')),14000);function finish(error,value){if(settled)return;settled=true;clearTimeout(timer);worker.terminate();URL.revokeObjectURL(objectUrl);error?reject(error):resolve(value);}worker.onmessage=e=>e.data?.ok?finish(null,e.data.cards):finish(new Error(e.data?.error||'Catalog worker failed'));worker.onerror=e=>finish(new Error(e.message||'Catalog worker error'));worker.postMessage({endpoint:adapter.endpoint});});
}
async function loadCardDatabase(){
  const adapter=activeCatalogAdapter;const fallback=fallbackCards.map(c=>({...c}));
  if(new URLSearchParams(location.search).has('offline')){await useCardData(fallback,`${adapter.label} · Offline`,adapter);return;}
  // The catalogue is usable immediately; network/cache updates never gate screen navigation.
  await useCardData(fallback,`${adapter.label} · مجموعة احتياطية`,adapter);
  let cached=null;
  try{cached=await readCachedCards(adapter.cacheKey);if(cached?.cards?.length){if(cached.normalized)await useNormalizedCardData(cached.cards,`${adapter.label} · محفوظ محلياً`,adapter);else await useCardData(cached.cards,`${adapter.label} · محفوظ محلياً`,adapter);}}catch(_){cached=null;}
  try{
    if(adapter===CardCatalogAdapters.legacyYuGiOh){
      // A blocked Blob Worker must not disable catalogue updates; retry through the
      // normal fetch path, whose normalization is chunked between idle frames.
      let normalized=null;
      try{normalized=await fetchLegacyCatalogInWorker(adapter);}catch(_){normalized=null;}
      if(normalized){await useNormalizedCardData(normalized,adapter.label,adapter);void writeCachedCards(normalized,adapter.cacheKey,true);return;}
    }
    const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),14000);let rawCards;
    try{rawCards=await adapter.fetchAll({signal:controller.signal});}finally{clearTimeout(timer);}
    if(!adapter.validate(rawCards))throw new Error('Invalid catalog payload');
    const cacheWrite=writeCachedCards(rawCards,adapter.cacheKey,false);
    await useCardData(rawCards,adapter.label,adapter);void cacheWrite;
  }catch(error){
    catalogSource=cached?.cards?.length?`${adapter.label} · محفوظ محلياً؛ تعذر التحديث`:`${adapter.label} · مجموعة احتياطية`;
    $('catalog-source').textContent=catalogSource;
    if(currentScreen==='editor')renderCatalog(false);
  }
}

function selectOpponent(i){selectedOpponent=Math.max(0,Math.min(opponents.length-1,i));document.querySelectorAll('.character').forEach((el,n)=>el.classList.toggle('selected',n===selectedOpponent));updateOpponentText();}
function updateOpponentText(){const c=opponents[selectedOpponent];const count=$('character-count');if(count)count.textContent=`${selectedOpponent+1} / ${opponents.length} · تم الاختيار`;const name=$('chosen-opponent-name');if(name)name.textContent=c.name.trim();const deck=$('chosen-opponent-deck');if(deck)deck.textContent=c.theme;const avatar=$('selected-opponent-avatar');if(avatar)avatar.textContent=c.initial;renderOpponentIdentity();}
function revealOpponentInTrack(index,behavior='smooth'){
 const track=$('character-track'),item=track?.children[index];if(!track||!item)return;
 const trackRect=track.getBoundingClientRect(),itemRect=item.getBoundingClientRect();
 const delta=(itemRect.left+itemRect.width/2)-(trackRect.left+trackRect.width/2);
 if(Math.abs(delta)>1)track.scrollBy({left:delta,top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':behavior});
}
function animateRandomDice(){const button=$('random-opponent');if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;button.classList.remove('is-rolling');void button.offsetWidth;button.classList.add('is-rolling');const face=button.querySelector('.dice-face');face?.addEventListener('animationend',()=>button.classList.remove('is-rolling'),{once:true});}
$('random-opponent').addEventListener('click',()=>{const i=Math.floor(Math.random()*opponents.length);selectOpponent(i);revealOpponentInTrack(i);animateRandomDice();showToast(`تم اختيار ${opponents[i].name.trim()} عشوائياً.`);});
function setStartingLifePoints(value,persist=true){const next=Number(value);if(![4000,8000].includes(next))return false;const previous=selectedLP,previousSetting=settings.startingLP;selectedLP=next;settings.startingLP=next;document.querySelectorAll('[data-lp]').forEach(button=>{const selected=Number(button.dataset.lp)===next;button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));});if(persist&&!saveState()){selectedLP=previous;settings.startingLP=previousSetting;document.querySelectorAll('[data-lp]').forEach(button=>{const selected=Number(button.dataset.lp)===previous;button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));});return false;}return true;}
document.querySelectorAll('[data-lp]').forEach(button=>button.addEventListener('click',()=>{if(setStartingLifePoints(button.dataset.lp))showToast(`تم اختيار ${nextLifeLabel(selectedLP)} نقطة حياة.`);}));
function nextLifeLabel(value){return Number(value).toLocaleString('en-US');}


function deckCount(deck,slot){return (deck[slot]||[]).length;}
function setActiveDeck(id){if(!decks.some(d=>d.id===id))return false;const previous=activeDeckId,previousTab=activeDeckTab;activeDeckId=id;activeDeckTab='main';if(!saveState()){activeDeckId=previous;activeDeckTab=previousTab;return false;}renderDeckSelectors();renderDeckList();renderDeckDetail();renderPlayerIdentity();return true;}
function artFallbackSvg(card){const c=card.category==='spell'?'#4b7867':card.category==='trap'?'#85515f':'#456078';const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="354" height="514" viewBox="0 0 354 514"><defs><linearGradient id="g" x1="0" y1="0" x2=".85" y2="1"><stop stop-color="${c}"/><stop offset=".58" stop-color="#1b2b38"/><stop offset="1" stop-color="#09121a"/></linearGradient><radialGradient id="r"><stop stop-color="#e2fff2" stop-opacity=".68"/><stop offset=".44" stop-color="#9ad8d0" stop-opacity=".2"/><stop offset="1" stop-color="#17252d" stop-opacity="0"/></radialGradient><pattern id="p" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M0 18 18 0M-4 4 4-4M14 22 22 14" stroke="#d7f0e7" stroke-opacity=".07" stroke-width="1"/></pattern></defs><rect width="354" height="514" rx="10" fill="#070c10"/><rect x="8" y="8" width="338" height="498" rx="8" fill="url(#g)" stroke="#d5e9df" stroke-opacity=".78" stroke-width="5"/><rect x="15" y="15" width="324" height="484" rx="5" fill="url(#p)"/><ellipse cx="177" cy="250" rx="172" ry="225" fill="url(#r)"/><circle cx="177" cy="250" r="116" fill="none" stroke="#e0f5ec" stroke-opacity=".42" stroke-width="3"/><circle cx="177" cy="250" r="87" fill="none" stroke="#d6eee4" stroke-opacity=".2" stroke-width="2" stroke-dasharray="6 8"/><path d="M177 102 203 218 315 250 203 282 177 398 151 282 39 250 151 218Z" fill="#e5f7ec" fill-opacity=".18" stroke="#e5f7ec" stroke-opacity=".3" stroke-width="2"/><path d="M64 135Q177 20 290 135M64 365Q177 480 290 365" fill="none" stroke="#e6f4ec" stroke-opacity=".17" stroke-width="3"/><circle cx="177" cy="250" r="17" fill="#ecfff4" fill-opacity=".4"/><path d="M177 43v34M177 437v34M30 250h34M290 250h34" stroke="#e8f6ef" stroke-opacity=".32" stroke-width="2"/></svg>`;return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);}
function appendCardImage(container,card,cls=''){const img=document.createElement('img');img.alt=card.name;img.loading='lazy';img.decoding='async';img.src=card.image||artFallbackSvg(card);img.className=cls;if(card.image)img.onerror=()=>{img.onerror=null;img.src=artFallbackSvg(card);};container.appendChild(img);}
function makeDeckThumb(id,index,slot){const c=cardById(id);const b=document.createElement('button');b.type='button';b.className='deck-card-thumb';b.title=`${c.name} · اضغط لإزالة هذه النسخة`;appendCardImage(b,c);b.addEventListener('click',()=>{const arr=activeDeck()[slot],removed=arr.splice(index,1)[0];if(!saveState()){arr.splice(index,0,removed);return;}renderDeckDetail(true);renderDeckList(true);});return b;}
function openCreateDeck(){openModal('إنشاء مجموعة جديدة',`<label class="modal-field-label">اسم المجموعة<input id="new-deck-name-field" maxlength="50" value="مجموعة جديدة" placeholder="اكتب اسم المجموعة"/></label>`,[{label:'موافقة',primary:true,action:()=>{const name=$('new-deck-name-field')?.value.trim();if(!name){showToast('اكتب اسماً للمجموعة.');return;}closeModal();const id='deck-'+Date.now().toString(36),previousDeckId=activeDeckId;decks.push({id,name,main:[],extra:[],side:[]});activeDeckId=id;if(!saveState()){decks.pop();activeDeckId=previousDeckId;renderDeckList(true);return;}activeDeckTab='main';renderDeckSelectors();renderDeckList(true);renderDeckDetail(true);renderPlayerIdentity();showScreen('deck-detail');showToast('تم إنشاء المجموعة وحفظها.');}},{label:'إلغاء',action:closeModal}]);setTimeout(()=>$('new-deck-name-field')?.focus(),0);}
$('new-deck').addEventListener('click',()=>{selectedUserDeckIds.clear();userDeckSelectionMode=false;renderDeckList(true);openCreateDeck();});
$('select-all-user-decks').addEventListener('click',toggleSelectAllUserDecks);
$('delete-selected-user-decks').addEventListener('click',startUserDeckDeletion);
$('open-full-catalog').addEventListener('click',()=>{catalogReturnScreen='deck-detail';selectedCatalogCards.clear();activeAddTarget='main';$('catalog-target-label').textContent='الرئيسية';showScreen('editor');});
$('rename-deck').addEventListener('click',()=>{const deck=activeDeck(),previousName=deck.name;openModal('تعديل اسم المجموعة',`<label class="modal-field-label">الاسم الجديد<input id="rename-deck-field" maxlength="50" value="${escapeAttr(deck.name)}"/></label>`,[{label:'حفظ',primary:true,action:()=>{const name=$('rename-deck-field')?.value.trim();if(!name)return showToast('اسم المجموعة لا يمكن أن يكون فارغاً.');deck.name=name;if(!saveState()){deck.name=previousName;return;}renderDeckDetail(true);renderDeckList(true);closeModal();}},{label:'إلغاء',action:closeModal}]);});
$('empty-deck').addEventListener('click',()=>openModal('إفراغ المجموعة',`<p>سيتم حذف جميع بطاقات الرئيسية والإضافية والجانبية من <b>${escapeHtml(activeDeck().name)}</b>. لا يمكن التراجع بعد التأكيد.</p>`,[{label:'إفراغ الكل',primary:true,action:()=>{const deck=activeDeck(),previous={main:deck.main,extra:deck.extra,side:deck.side};deck.main=[];deck.extra=[];deck.side=[];if(!saveState()){deck.main=previous.main;deck.extra=previous.extra;deck.side=previous.side;renderDeckDetail(true);return;}renderDeckDetail(true);closeModal();showToast('تم إفراغ المجموعة.');}},{label:'إلغاء',action:closeModal}]));
function ydkText(deck){return `#created by MTG ENDLESS - ${deck.name}\n#main\n${deck.main.join('\n')}\n#extra\n${deck.extra.join('\n')}\n!side\n${deck.side.join('\n')}\n`;}
function downloadText(text,filename,mime='text/plain'){const blob=new Blob([text],{type:mime});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);}
async function copyText(value){try{await navigator.clipboard.writeText(value);showToast('تم النسخ إلى الحافظة.');}catch{const ta=document.createElement('textarea');ta.value=value;document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();showToast(ok?'تم النسخ إلى الحافظة.':'تعذر النسخ؛ انسخ النص يدوياً.');}}
$('open-export-menu').addEventListener('click',()=>openModal('تصدير المجموعات',`<p>اختر طريقة تصدير <b>${escapeHtml(activeDeck().name)}</b>.</p>`,[{label:'نسخ رمز المجموعة',action:()=>copyText(ydkText(activeDeck()))},{label:'نسخ رابط المشاركة',action:()=>copyText(makeDeckShareUrl(activeDeck()))},{label:'تنزيل ملف YDK',primary:true,action:()=>downloadText(ydkText(activeDeck()),`${activeDeck().name.replace(/[^\w\u0600-\u06FF-]+/g,'_')}.ydk`)} ,{label:'إغلاق',action:closeModal}]));
$('add-deck-open').addEventListener('click',openYdkImportMenu);
function parseYdk(text){let target='main';const out={main:[],extra:[],side:[]};for(const raw of text.split(/\r?\n/)){const line=raw.trim();if(!line)continue;if(line==='#main'){target='main';continue;}if(line==='#extra'){target='extra';continue;}if(line==='!side'){target='side';continue;}if(line.startsWith('#')||line.startsWith('!'))continue;if(/^\d+$/.test(line))out[target].push(line);}return out;}
function decodeYdkPayload(value){
 const input=String(value||'').trim(),match=input.match(/(?:^|[#?&])ydk=([A-Za-z0-9_-]+)/);
 const code=match?.[1]||(/^[A-Za-z0-9_-]{24,}$/.test(input)&&!input.includes('#main')?input:null);
 if(!code)return input;
 try{let b64=code.replace(/-/g,'+').replace(/_/g,'/');while(b64.length%4)b64+='=';const binary=atob(b64),bytes=Uint8Array.from(binary,ch=>ch.charCodeAt(0)),decoded=new TextDecoder().decode(bytes);if(/(?:^|\r?\n)(?:#main|#extra|!side)(?:\r?\n|$)/.test(decoded))return decoded;}catch(_){/* Raw YDK text remains valid input. */}
 return match?'':input;
}
function importYdkContent(value,filename=''){
 const text=decodeYdkPayload(value),data=parseYdk(text);
 if(!data.main.length&&!data.extra.length&&!data.side.length)throw new Error('empty');
 if(data.main.length>60||data.extra.length>15||data.side.length>15)throw new Error('limit');
 const header=text.match(/^#created by MTG ENDLESS\s*-\s*(.+)$/m)?.[1]?.trim(),fileTitle=String(filename||'').replace(/\.ydk$/i,'').trim();
 const id='ydk-'+Date.now().toString(36),previous=activeDeckId;
 decks.push({id,name:header||fileTitle||'مجموعة مستوردة',...data});
 if(!setActiveDeck(id)){decks.pop();activeDeckId=previous;renderDeckList(true);throw new Error('storage');}
 showScreen('deck-detail');showToast('تم استيراد المجموعة بنجاح.');return true;
}
function openYdkImportMenu(){
 let selectedFile=null;
 const html='<div class="ydk-import-dialog">'+
  '<label class="modal-field-label" for="ydk-import-code">رمز المجموعة أو رابط المشاركة</label>'+
  '<textarea id="ydk-import-code" class="ydk-import-code" dir="ltr" spellcheck="false" placeholder="الصق هنا رمز المجموعة أو محتوى YDK..."></textarea>'+
  '<button type="button" class="btn small subtle ydk-paste-button" id="ydk-paste-code">لصق من الحافظة</button>'+
  '<div class="ydk-import-divider"><span>أو اختر ملفاً</span></div>'+
  '<label class="ydk-import-file-choice" for="ydk-import-file"><svg class="icon" aria-hidden="true"><use href="#i-load"></use></svg><span>اختيار ملف YDK</span><input accept=".ydk,text/plain,application/octet-stream" class="ydk-import-file-input" id="ydk-import-file" type="file"/></label>'+
  '<small class="ydk-import-file-name" id="ydk-import-file-name">لم يتم اختيار ملف</small></div>';
 openModal('استيراد مجموعة',html,[
  {label:'استيراد',primary:true,action:async()=>{
   try{const raw=selectedFile?await selectedFile.text():$('ydk-import-code')?.value;if(!String(raw||'').trim()){showToast('الصق رمز المجموعة أو اختر ملف YDK أولاً.');return;}importYdkContent(raw,selectedFile?.name||'');closeModal();}
   catch(error){showToast(error.message==='limit'?'تجاوزت المجموعة الحد الأقصى: 60 رئيسية و15 إضافية و15 جانبية.':error.message==='storage'?'تعذر حفظ المجموعة؛ لم يتم تغيير مجموعاتك.':'تعذر قراءة الرمز أو الملف؛ تحقق من صيغة YDK.');}
  }},
  {label:'إلغاء',action:closeModal}
 ]);
 $('ydk-import-file').addEventListener('change',event=>{selectedFile=event.target.files?.[0]||null;$('ydk-import-file-name').textContent=selectedFile?selectedFile.name:'لم يتم اختيار ملف';});
 $('ydk-paste-code').addEventListener('click',async()=>{try{const value=await navigator.clipboard.readText();if(!value){showToast('الحافظة فارغة.');return;}$('ydk-import-code').value=value;$('ydk-import-code').focus();showToast('تم لصق رمز المجموعة.');}catch(_){$('ydk-import-code').focus();showToast('تعذر الوصول إلى الحافظة؛ الصق الرمز داخل المساحة يدوياً.');}});
}
function makeDeckShareUrl(deck){const bytes=new TextEncoder().encode(ydkText(deck));let binary='';bytes.forEach(byte=>binary+=String.fromCharCode(byte));const code=btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');const base=location.href.split('#')[0];return `${base}#ydk=${code}`;}
function importSharedYdkFromHash(hash=location.hash){const match=String(hash).match(/^#ydk=([A-Za-z0-9_-]+)$/);if(!match)return false;try{let code=match[1].replace(/-/g,'+').replace(/_/g,'/');while(code.length%4)code+='=';const binary=atob(code);const bytes=Uint8Array.from(binary,ch=>ch.charCodeAt(0));const text=new TextDecoder().decode(bytes);const data=parseYdk(text);if(data.main.length>60||data.extra.length>15||data.side.length>15||(!data.main.length&&!data.extra.length&&!data.side.length))throw new Error('invalid');const title=text.match(/^#created by MTG ENDLESS\s*-\s*(.+)$/m)?.[1]?.trim()||'مجموعة مشاركة';const id='shared-'+Date.now().toString(36),previous=activeDeckId;decks.push({id,name:title,main:data.main,extra:data.extra,side:data.side});if(!setActiveDeck(id)){decks.pop();activeDeckId=previous;return false;}routeStack=['home','decks','deck-detail'];showScreen('deck-detail',false);history.replaceState({screen:'deck-detail'},'','#deck-detail');showToast('تم استيراد مجموعة المشاركة بنجاح.');return true;}catch(error){showToast('تعذر استيراد رابط المجموعة؛ قد يكون تالفاً أو تجاوز حدود البطاقات.');history.replaceState({screen:'home'},'','#home');return false;}}
$('deck-list-search').addEventListener('input',renderDeckList);
$('user-deck-select').addEventListener('change',e=>{if(!setActiveDeck(e.target.value))renderDeckSelectors();});
function exportJson(data,filename){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('open-character-library').addEventListener('click',()=>showScreen('character-library'));
function selectPlayerCharacterDeck(character){let deck=decks.find(d=>d.characterId===character.id);const created=!deck,previousActive=activeDeckId,previousTab=activeDeckTab,previousAvatar=deck?.avatarCharacterId;if(!deck){deck={id:`character-deck-${character.id}`,name:`${character.name.trim()} · ${character.theme}`,characterId:character.id,avatarCharacterId:character.id,main:[],extra:[],side:[]};decks.push(deck);}else deck.avatarCharacterId=character.id;activeDeckId=deck.id;activeDeckTab='main';if(!saveState()){if(created)decks.splice(decks.indexOf(deck),1);else deck.avatarCharacterId=previousAvatar;activeDeckId=previousActive;activeDeckTab=previousTab;return false;}renderDeckSelectors();renderDeckList(true);renderDeckDetail(true);renderPlayerIdentity();if(routeStack.at(-1)==='character-library')history.back();else showScreen('setup');showToast(`تم اختيار قالب ${character.name.trim()} لمجموعتك. أضف بطاقاته من محرر المجموعات.`);return true;}
document.querySelectorAll('[data-library-tab]').forEach(b=>b.addEventListener('click',()=>{activeLibraryTab=b.dataset.libraryTab;document.querySelectorAll('[data-library-tab]').forEach(x=>x.classList.toggle('active',x===b));renderLibrary();}));
$('new-character-deck').addEventListener('click',()=>{openModal('إنشاء مجموعة شخصية',`<label class="modal-field-label">اسم المجموعة<input id="new-character-deck-name" maxlength="50" value="مجموعة شخصية جديدة" placeholder="اكتب اسم المجموعة"/></label>`,[{label:'حفظ',primary:true,action:()=>{const name=$('new-character-deck-name')?.value.trim();if(!name){showToast('اكتب اسماً للمجموعة.');return;}const source=activeDeck(),id='custom-character-'+Date.now().toString(36);const copy={id,name,avatarCharacterId:source.avatarCharacterId??source.characterId??null,main:[...source.main],extra:[...source.extra],side:[...source.side]};const previousActive=activeDeckId,previousTab=activeDeckTab;decks.push(copy);customCharacterDecks.push({name,deckId:id});activeDeckId=id;activeDeckTab='main';if(!saveState()){decks.pop();customCharacterDecks.pop();activeDeckId=previousActive;activeDeckTab=previousTab;return;}renderDeckSelectors();renderDeckList(true);renderDeckDetail(true);renderPlayerIdentity();activeLibraryTab='custom';document.querySelectorAll('[data-library-tab]').forEach(x=>x.classList.toggle('active',x.dataset.libraryTab==='custom'));renderLibrary(true);closeModal();showToast('تم إنشاء نسخة مستقلة وحفظها ضمن مجموعاتك المعدلة.');}},{label:'إلغاء',action:closeModal}]);setTimeout(()=>$('new-character-deck-name')?.focus(),0);});
function normalizeLibraryImport(data){
 if(!data||typeof data!=='object'||Array.isArray(data)||data.format!=='mtg-endless-library'||(data.version!==undefined&&Number(data.version)!==1)||!Array.isArray(data.decks)||!data.decks.length)throw new Error('format');
 const ids=new Set(),limits={main:60,extra:15,side:15};
 const importedDecks=data.decks.map((raw,index)=>{
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('deck-'+index);
  const id=String(raw.id??'').trim(),name=String(raw.name??'').trim();
  if(!id||!name||ids.has(id))throw new Error('deck-identity-'+index);
  ids.add(id);
  const piles={};
  for(const slot of Object.keys(limits)){
   if(!Array.isArray(raw[slot])||raw[slot].length>limits[slot])throw new Error('deck-limit-'+slot);
   piles[slot]=raw[slot].map(cardId=>{
    if(!['string','number'].includes(typeof cardId)||!String(cardId).trim())throw new Error('card-id');
    return String(cardId);
   });
  }
  return {...raw,id,name,...piles};
 });
 const rawCustom=data.customCharacterDecks??[];
 if(!Array.isArray(rawCustom))throw new Error('custom-decks');
 const linked=new Set();
 const importedCustom=rawCustom.map((item,index)=>{
  if(!item||typeof item!=='object'||Array.isArray(item))throw new Error('custom-deck-'+index);
  const name=String(item.name??'').trim(),deckId=String(item.deckId??'').trim();
  if(!name||!ids.has(deckId)||linked.has(deckId))throw new Error('custom-deck-link-'+index);
  linked.add(deckId);
  return {...item,name,deckId};
 });
 return {decks:importedDecks,customCharacterDecks:importedCustom};
}
function importLibraryData(data){
 const imported=normalizeLibraryImport(data),previous={decks,customCharacterDecks,activeDeckId};
 decks=imported.decks;customCharacterDecks=imported.customCharacterDecks;activeDeckId=decks[0].id;
 if(!saveState()){decks=previous.decks;customCharacterDecks=previous.customCharacterDecks;activeDeckId=previous.activeDeckId;return false;}
 renderDeckSelectors();renderDeckOverview();renderLibrary(true);return true;
}
$('library-save').addEventListener('click',()=>{if(saveState())showToast('تم حفظ مكتبة المجموعات.');});
$('library-export').addEventListener('click',()=>exportJson({format:'mtg-endless-library',version:1,decks,customCharacterDecks},'mtg-endless-library.json'));
$('library-import').addEventListener('click',()=>$('library-import-file').click());
$('library-import-file').addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;try{const data=JSON.parse(await f.text());if(!importLibraryData(data))return;showToast('تم استيراد مكتبة المجموعات.');}catch{showToast('ملف المكتبة غير صالح أو يحتوي مجموعات أو بطاقات غير متوافقة.');}finally{e.target.value='';}});

function cardById(id){return cardsById.get(String(id))||fallbackCards.map(normalizeYuGiOhCard).find(c=>c.id===String(id))||{id:String(id),name:'بطاقة غير معروفة',category:'monster',type:'Unknown',icon:'◇',text:'لا تتوفر بيانات هذه البطاقة.'};}
function returnToDeckDetail(){selectedCatalogCards.clear();updateCatalogSelection();if(routeStack.at(-1)==='editor')routeStack.pop();const back=catalogReturnScreen||'deck-detail';showScreen(back,false);history.replaceState({screen:back},'','#'+back);}
function addCardToDeck(card){const d=activeDeck();let target=activeAddTarget||'main';if(target==='main'&&card.extra)target='extra';if(target==='extra'&&!card.extra){showToast('هذه البطاقة ليست من بطاقات المجموعة الإضافية.');return false;}if(target==='main'&&d.main.length>=60){showToast('اكتملت المجموعة الرئيسية: 60 بطاقة.');return false;}if(target==='extra'&&d.extra.length>=15){showToast('اكتملت المجموعة الإضافية: 15 بطاقة.');return false;}if(target==='side'&&d.side.length>=15){showToast('اكتملت المجموعة الجانبية: 15 بطاقة.');return false;}d[target].push(card.id);return true;}
function saveCatalogSelection(){const deck=activeDeck(),previous={main:[...deck.main],extra:[...deck.extra],side:[...deck.side]},chosen=[...selectedCatalogCards].map(id=>cardById(id));let added=0;chosen.forEach(c=>{if(addCardToDeck(c))added++;});if(!saveState()){deck.main=previous.main;deck.extra=previous.extra;deck.side=previous.side;renderDeckDetail(true);renderDeckList(true);return false;}renderDeckDetail(true);renderDeckList(true);showToast(`تمت إضافة ${added} من ${chosen.length} بطاقة إلى المجموعة.`);returnToDeckDetail();return true;}
$('save-selected-cards').addEventListener('click',saveCatalogSelection);

$('filter-toggle').addEventListener('click',()=>{const open=$('catalog-filter-drawer').classList.toggle('open');$('filter-toggle').setAttribute('aria-expanded',String(open));});
document.querySelectorAll('[data-type]').forEach(btn=>btn.addEventListener('click',()=>{activeFilter=btn.dataset.type;activeSubfilter='all';document.querySelectorAll('[data-type]').forEach(x=>x.classList.toggle('active',x===btn));renderSubfilters();renderAdvancedOptions();catalogFiltersNeedRefresh=false;renderCatalog(true);}));
$('card-search').addEventListener('input',scheduleCatalogSearch);['filter-attribute','filter-race','filter-level','filter-archetype','sort-order'].forEach(id=>$(id).addEventListener('change',()=>renderCatalog(true)));
$('reset-filters').addEventListener('click',()=>{$('card-search').value='';['filter-attribute','filter-race','filter-level','filter-archetype'].forEach(id=>$(id).value='');$('sort-order').value='name';activeFilter='all';activeSubfilter='all';document.querySelectorAll('[data-type]').forEach(x=>x.classList.toggle('active',x.dataset.type==='all'));renderSubfilters();renderCatalog(true);});
function isQuickPlaySpell(card){return card?.category==='spell'&&(card.sub==='quick'||card.sub==='quick-play'||/quick-play/i.test(card.type||''));}
function typeLabel(type){return type==='monster'?'وحش':type==='spell'?'سحر':'فخ';}function subLabel(sub){return ({normal:'عادي',effect:'تأثير',ritual:'طقوسي',fusion:'اندماج',synchro:'تزامني',xyz:'إكسـيز',link:'رابط',pendulum:'بندول',quick:'سريع',continuous:'مستمر',equip:'تجهيز',field:'ميداني',counter:'مضاد'})[sub]||sub;}

function startDuel(){const d=activeDeck();duelStarted=true;ownLP=selectedLP;oppLP=selectedLP;turn=1;phase='DRAW';normalSummonUsed=false;selectedHandCard=null;selectedZone=null;const demoHand=['40640057','17985575','83764718','44095762','70781052'];const base=d.main.length?d.main.slice(0,5):demoHand;hand=base.map(String);zones={oppBack:Array(5).fill(null),oppMon:Array(5).fill(null),ownMon:Array(5).fill(null),ownBack:Array(5).fill(null)};pileCounts['deck-own']=Math.max(0,d.main.length-hand.length);pileCounts['extra-own']=d.extra.length;pileCounts['deck-opponent']=38;pileCounts['extra-opponent']=15;duelLog=[];pileCards={'grave-own':[],'grave-opponent':[],'banished-own':[],'banished-opponent':[]};fieldCards={own:null,opponent:null};pileCounts['field-own']=0;pileCounts['field-opponent']=0;renderDuel();if(!d.main.length)showToast('المجموعة فارغة؛ عُرضت يد تجريبية لمعاينة الواجهة فقط.');routeStack=['home','setup','duel'];history.pushState({screen:'duel'},'','#duel');showScreen('duel',false);}
$('start-duel').addEventListener('click',startDuel);
function zoneMarkup(owner,row,index){const item=zones[row][index];const b=document.createElement('button');b.type='button';b.className='zone'+(row.includes('Mon')?' monster-zone':'')+(item?' has-card':'');b.dataset.owner=owner;b.dataset.row=row;b.dataset.index=String(index);const isMonsterZone=row.includes('Mon');const slotNumber=(owner==='opponent'?5-index:index+1);const zoneTitle=isMonsterZone?`منطقة الوحوش ${slotNumber}`:`منطقة السحر والفخ ${slotNumber}`;b.setAttribute('aria-label',`${zoneTitle} ${owner==='opponent'?'للخصم':'للاعب'}`);b.title=`${zoneTitle} ${owner==='opponent'?'للخصم':'للاعب'}`;if(item){const c=cardById(item.id);const face=document.createElement('span');face.className='board-card-face'+(c.category==='spell'?' spell':c.category==='trap'?' trap':'')+(item.faceDown?' facedown':'');face.style.cssText=artStyle(c);if(!item.faceDown){const img=document.createElement('img');img.className='board-card-image';img.src=c.image||artFallbackSvg(c);img.alt=c.name;img.loading='lazy';img.decoding='async';img.onerror=()=>{img.onerror=null;img.src=artFallbackSvg(c);};face.appendChild(img);}b.appendChild(face);}else{const t=document.createElement('span');t.className='zone-label';t.textContent=isMonsterZone?`وحش ${slotNumber}`:`س/ف ${slotNumber}`;b.appendChild(t);}b.addEventListener('click',()=>{if(longPressActive){longPressActive=false;return;}onZoneClick(row,index,owner);});bindLongPress(b,()=>{longPressActive=true;const stored=zones[row][index];if(stored)openDetails(stored.id,stored.faceDown);else showToast('هذه المنطقة فارغة.');});return b;}
function renderRows(){[['opp-back-row','oppBack','opponent'],['opp-monster-row','oppMon','opponent'],['own-monster-row','ownMon','own'],['own-back-row','ownBack','own']].forEach(([id,row,owner])=>{const root=$(id);root.textContent='';for(let i=0;i<5;i++)root.appendChild(zoneMarkup(owner,row,i));});}
function renderHand(){const root=$('hand-row');root.querySelectorAll('.hand-card').forEach(x=>x.remove());const total=hand.length;hand.forEach((id,i)=>{const c=cardById(id);const b=document.createElement('button');b.type='button';b.className='hand-card '+(selectedHandCard===i?'selected':'');b.style.cssText=artStyle(c)+`;--fan-angle:${(i-(total-1)/2)*4.2}deg;--fan-lift:${Math.abs(i-(total-1)/2)*1.6}px;z-index:${i+1}`;const img=document.createElement('img');img.src=c.image||artFallbackSvg(c);img.alt=c.name;img.loading='lazy';img.onerror=()=>{img.onerror=null;img.src=artFallbackSvg(c);};b.appendChild(img);b.addEventListener('click',()=>{if(longPressActive){longPressActive=false;return;}selectedHandCard=i;selectedZone=null;renderHand();openCardActions(id,'hand',i);});bindLongPress(b,()=>{longPressActive=true;openDetails(id,false);});root.appendChild(b);});$('hand-count').textContent=String(hand.length).padStart(2,'0');}
function renderOpponentHand(){for(const root of [$('opponent-hand-row'),$('opponent-hand-row-header')]){if(!root)continue;root.replaceChildren();for(let i=0;i<5;i++){const card=document.createElement('span');card.className='opponent-hand-card';card.setAttribute('aria-hidden','true');card.style.setProperty('--fan-angle',`${(i-2)*3}deg`);root.appendChild(card);}}}
function renderDuel(){renderRows();renderHand();renderOpponentHand();renderDuelPlayerIdentity();$('opponent-label').textContent=opponents[selectedOpponent].name.trim();renderOpponentIdentity();$('turn-label').textContent=`الدور ${String(turn).padStart(2,'0')}`;$('top-opp-lp').textContent=oppLP.toLocaleString('en-US');$('bottom-own-lp').textContent=ownLP.toLocaleString('en-US');$('opp-meter').style.width=Math.max(0,Math.min(100,oppLP/selectedLP*100))+'%';$('own-meter').style.width=Math.max(0,Math.min(100,ownLP/selectedLP*100))+'%';$('clock-label').textContent=phaseLabel(phase);$('phase-center').textContent=phaseLabel(phase);$('own-deck-count').textContent=String(pileCounts['deck-own']).padStart(2,'0');$('own-extra-count').textContent=String(pileCounts['extra-own']).padStart(2,'0');$('opp-deck-count').textContent=String(pileCounts['deck-opponent']).padStart(2,'0');$('opp-extra-count').textContent=String(pileCounts['extra-opponent']).padStart(2,'0');$('own-grave-count').textContent=String(pileCounts['grave-own']||0);$('own-banished-count').textContent=String(pileCounts['banished-own']||0);$('opp-grave-count').textContent=String(pileCounts['grave-opponent']||0);$('opp-banished-count').textContent=String(pileCounts['banished-opponent']||0);renderContextOrb();}
function phaseLabel(p){return ({DRAW:'مرحلة السحب',STANDBY:'مرحلة الاستعداد',MAIN1:'المرحلة الرئيسية الأولى',BATTLE:'مرحلة القتال',MAIN2:'المرحلة الرئيسية الثانية',END:'مرحلة النهاية'})[p]||p;}
function renderContextOrb(){const labels={DRAW:'سحب',STANDBY:'استعداد',MAIN1:'رئيسية 1',BATTLE:'هجوم',MAIN2:'رئيسية 2',END:'إنهاء'};const current=labels[phase]||'سحب';const full=phaseLabel(phase);$('context-orb-label').textContent=current;$('context-orb').title=full+' · اضغط للانتقال إلى المرحلة التالية';$('context-orb').setAttribute('aria-label',full+' · اضغط للانتقال إلى المرحلة التالية');}
function advancePhase(){if(phase==='DRAW')phase='STANDBY';else if(phase==='STANDBY')phase='MAIN1';else if(phase==='MAIN1')phase='BATTLE';else if(phase==='BATTLE')phase='MAIN2';else if(phase==='MAIN2')phase='END';else{turn++;phase='DRAW';normalSummonUsed=false;}renderDuel();}
$('context-orb').addEventListener('click',advancePhase);

function onZoneClick(row,index,owner){const item=zones[row][index];selectedZone={row,index,owner};renderContextOrb();if(item)openCardActions(item.id,'zone',{row,index,owner,faceDown:item.faceDown});else if(owner==='own'&&selectedHandCard!==null)showToast('اختر الإجراء من قائمة البطاقة أولاً.');else if(owner==='opponent')showToast('هذه منطقة الخصم.');else showToast('اختر بطاقة من يدك أولاً.');}
function openCardActions(id,source,meta){closeDetails();const card=cardById(id);$('sheet-title').textContent=card.name;$('sheet-sub').textContent=`${typeLabel(card.category)} · ${source==='hand'?'من اليد':source==='special'?'استدعاء خاص':'من الحلبة'}`;const root=$('sheet-actions');root.textContent='';const actions=[];const add=(label,icon,fn,kind='')=>actions.push({label,icon,fn,kind});
 if(source==='hand'&&card.category==='monster'){const isExtra=/fusion|synchro|xyz|link/i.test(card.type);const isRitual=/ritual/i.test(card.type);const canNormal=!isExtra&&!isRitual&&!/cannot be normal summoned|cannot be normal summon/i.test(card.text||'');if(['MAIN1','MAIN2'].includes(phase)&&canNormal&&!normalSummonUsed){const need=card.level>=7?2:card.level>=5?1:0;if(!need)add('استدعاء عادي · هجوم','⬆',()=>summonFromHand(id,false));else add(`استدعاء بالتضحية · ${need} تضحية`,'♜',()=>summonFromHand(id,true));add(need?`وضع بالتضحية · ${need}`:'وضع · دفاع مقلوب','▣',()=>setFromHand(id,'ownMon'));}}
 else if(source==='hand'&&card.category==='spell'){if(['MAIN1','MAIN2'].includes(phase))add('تفعيل السحر','ϟ',()=>activateFromHand(id));add('وضع مقلوب','▣',()=>setFromHand(id,'ownBack'));}
 else if(source==='hand'&&card.category==='trap'){add('وضع مقلوب','▣',()=>setFromHand(id,'ownBack'));}
 else if(source==='special'){add('استدعاء خاص · هجوم مكشوف','⬆',()=>specialSummonFromGrave(id,'attack'));add('استدعاء خاص · دفاع مكشوف','⬌',()=>specialSummonFromGrave(id,'defense'));}
 else if(source==='zone'){const {row,owner,faceDown,index}=meta;const item=zones[row][index];if(owner==='own'&&row==='ownMon'){if(faceDown){if(item?.setTurn!==turn&&['MAIN1','MAIN2'].includes(phase))add('استدعاء قلب · هجوم','↻',()=>flipCard(row,index));}else{if(['MAIN1','MAIN2'].includes(phase)&&item?.summonedTurn!==turn&&!item?.positionChanged)add('تغيير وضع المعركة','↕',()=>changePosition(row,index));if(phase==='BATTLE'&&item?.position==='attack')add('هجوم','⚔',()=>showToast('اختيار الهدف وتنفيذ الضرر يحتاج إلى محرك المبارزة الحقيقي.'));}}if(owner==='own'&&row==='ownBack'&&faceDown){const c=cardById(id);const canNow=c.category==='spell'&&!isQuickPlaySpell(c);if(canNow||turn>(item?.setTurn??turn))add('تفعيل البطاقة','ϟ',()=>activateSetCard(row,index));}if(owner==='own')add('إرسال إلى المقبرة','×',()=>{const it=zones[row][index];if(it){pileCards['grave-own'].push(it.id);pileCounts['grave-own']=pileCards['grave-own'].length;}zones[row][index]=null;renderDuel();closeActionSheet();},'danger');}
 actions.forEach(a=>{const b=document.createElement('button');b.className='sheet-action'+(a.kind?' '+a.kind:'');const sym=document.createElement('span');sym.innerHTML=ic(GL[a.icon]||'card');const label=document.createElement('span');label.textContent=a.label;b.append(sym,label);b.addEventListener('click',a.fn);root.appendChild(b);});$('sheet-note').textContent='المحاكاة تعرض مسارات الإجراءات؛ صلاحية تأثير كل بطاقة وتنفيذ السلاسل تحتاج محرك OCGCore وقواعد البطاقات.';$('action-overlay').classList.add('open');}
function closeActionSheet(){$('action-overlay').classList.remove('open');} $('close-action-sheet').addEventListener('click',closeActionSheet);$('action-overlay').addEventListener('click',e=>{if(e.target===$('action-overlay'))closeActionSheet();});
function firstEmpty(row){return zones[row].findIndex(x=>!x);}
function placeCard(id,row,index,faceDown,countsNormal=true){if(index<0||zones[row][index]){showToast('لا توجد منطقة فارغة مناسبة.');return;}const card=cardById(id);if(row.includes('Mon')&&card.category!=='monster'){showToast('هذه البطاقة ليست وحشاً.');return;}if(row.toLowerCase().includes('back')&&card.category==='monster'){showToast('اختر منطقة الوحوش لهذه البطاقة.');return;}zones[row][index]={id:String(id),faceDown,position:faceDown?'defense':'attack',setTurn:turn,summonedTurn:faceDown?null:turn,positionChanged:false};const handIndex=hand.indexOf(String(id));if(handIndex>=0){hand.splice(handIndex,1);selectedHandCard=null;}if(row==='ownMon'&&countsNormal)normalSummonUsed=true;renderDuel();closeActionSheet();renderContextOrb();showToast(faceDown?'تم وضع البطاقة في وضع الدفاع المقلوب.':'تم الاستدعاء في وضع الهجوم.');}
function openTributePicker(id,mode){const card=cardById(id);const required=card.level>=7?2:1;const available=zones.ownMon.map((item,index)=>item?{item,index,card:cardById(item.id)}:null).filter(Boolean);if(available.length<required){showToast(`تحتاج إلى ${required} تضحية قبل تنفيذ الإجراء.`);return;}const selected=new Set();const html=`<p>اختر ${required} وحش/وحوش من ملعبك للتضحية بها مقابل <b>${escapeHtml(card.name)}</b>.</p><div class="tribute-choice-list">${available.map(v=>`<label class="tribute-choice"><input type="checkbox" data-tribute-index="${v.index}"/><span class="tribute-choice-art">${escapeHtml(v.card.name)}</span><small>${v.card.atk??'—'} / ${v.card.def??'—'}</small></label>`).join('')}</div><small id="tribute-choice-count">0 / ${required} محددة</small>`;openModal(mode==='summon'?'استدعاء بالتضحية':'وضع بالتضحية',html,[{label:'تأكيد',primary:true,action:()=>{const chosen=[...selected];if(chosen.length!==required){showToast(`حدد ${required} تضحية بالضبط.`);return;}const empty=firstEmpty('ownMon');if(empty<0&&chosen.length===0){showToast('لا توجد منطقة وحوش فارغة.');return;}chosen.sort((a,b)=>a-b).forEach(index=>{const old=zones.ownMon[index];if(old)pileCards['grave-own'].push(old.id);zones.ownMon[index]=null;});pileCounts['grave-own']=pileCards['grave-own'].length;const slot=firstEmpty('ownMon');if(slot<0){showToast('لم تتوفر خانة بعد التضحية.');return;}placeCard(id,'ownMon',slot,mode==='set',true);closeModal();}},{label:'إلغاء',action:closeModal}]);$('modal-content').querySelectorAll('[data-tribute-index]').forEach(ch=>ch.addEventListener('change',()=>{if(ch.checked){if(selected.size>=required){ch.checked=false;return;}selected.add(Number(ch.dataset.tributeIndex));}else selected.delete(Number(ch.dataset.tributeIndex));$('tribute-choice-count').textContent=`${selected.size} / ${required} محددة`;$('modal-actions').querySelector('button').disabled=selected.size!==required;}));$('modal-actions').querySelector('button').disabled=true;}
function summonFromHand(id,tribute){const card=cardById(id);if(normalSummonUsed){showToast('استخدمت الاستدعاء/الوضع العادي في هذا الدور.');return;}const required=card.level>=7?2:card.level>=5?1:0;if(required){if(!tribute){showToast('هذا الوحش يحتاج إلى استدعاء بالتضحية.');return;}openTributePicker(id,'summon');return;}const empty=firstEmpty('ownMon');if(empty<0){showToast('خانات الوحوش الخمس ممتلئة.');return;}placeCard(id,'ownMon',empty,false,true);}
function setFromHand(id,row){const card=cardById(id);if(row==='ownMon'){if(normalSummonUsed){showToast('استخدمت الاستدعاء/الوضع العادي في هذا الدور.');return;}if(/fusion|synchro|xyz|link|ritual/i.test(card.type)||/cannot be normal summoned|cannot be normal summon/i.test(card.text||'')){showToast('هذه البطاقة لا يمكن وضعها وضعاً عادياً من اليد.');return;}const required=card.level>=7?2:card.level>=5?1:0;if(required){openTributePicker(id,'set');return;}}const empty=firstEmpty(row);if(empty<0){showToast('لا توجد منطقة فارغة.');return;}placeCard(id,row,empty,true,row==='ownMon');}
function activateFromHand(id){
 const card=cardById(id);if(card.category!=='spell'){showToast('الفخاخ لا تُفعّل مباشرة من اليد في القواعد العادية؛ ضعها أولاً.');return;}
 if(!['MAIN1','MAIN2'].includes(phase)){showToast('تفعيل السحر من اليد متاح في المرحلة الرئيسية.');return;}
 const handIndex=hand.indexOf(String(id));if(handIndex<0)return;hand.splice(handIndex,1);
 const isField=card.sub==='field'||/field spell/i.test(card.type||''),stays=/continuous|equip|field/i.test(card.type)||['continuous','equip','field'].includes(card.sub);
 if(isField){if(fieldCards.own&&fieldCards.own!==String(id))pileCards['grave-own'].push(fieldCards.own);fieldCards.own=String(id);pileCounts['field-own']=1;pileCounts['grave-own']=pileCards['grave-own'].length;}
 else if(stays){const empty=firstEmpty('ownBack');if(empty<0){showToast('منطقة السحر والفخ ممتلئة.');hand.splice(handIndex,0,String(id));return;}zones.ownBack[empty]={id:String(id),faceDown:false,position:'attack',setTurn:turn,summonedTurn:turn,positionChanged:false};}
 else{pileCards['grave-own'].push(String(id));pileCounts['grave-own']=pileCards['grave-own'].length;}
 selectedHandCard=null;renderDuel();closeActionSheet();showToast('تم تسجيل تفعيل السحر في نموذج الواجهة؛ لم يُنفذ تأثير البطاقة.');
}
function activateSetCard(row,index){
 const item=zones[row][index];if(!item)return;const card=cardById(item.id);
 if(card.category==='trap'&&turn<=item.setTurn){showToast('لا يمكن تفعيل الفخ في الدور نفسه الذي وُضع فيه.');return;}
 if(isQuickPlaySpell(card)&&turn<=item.setTurn){showToast('سحر اللعب السريع لا يُفعّل في الدور نفسه بعد وضعه.');return;}
 item.faceDown=false;
 const isField=card.category==='spell'&&(card.sub==='field'||/field spell/i.test(card.type||''));
 if(isField){if(fieldCards.own&&fieldCards.own!==item.id)pileCards['grave-own'].push(fieldCards.own);fieldCards.own=item.id;pileCounts['field-own']=1;pileCounts['grave-own']=pileCards['grave-own'].length;zones[row][index]=null;}
 else if((card.category==='spell'&&!/continuous|equip|field/i.test(card.type)&&!['continuous','equip','field'].includes(card.sub))||(card.category==='trap'&&!/continuous/i.test(card.type)&&card.sub!=='continuous')){pileCards['grave-own'].push(item.id);pileCounts['grave-own']=pileCards['grave-own'].length;zones[row][index]=null;}
 renderDuel();closeActionSheet();
}
function flipCard(row,index){const item=zones[row][index];if(!item)return;if(item.setTurn===turn){showToast('لا يمكن استدعاء القلب في الدور نفسه الذي تم فيه الوضع.');return;}item.faceDown=false;item.position='attack';item.summonedTurn=turn;renderDuel();closeActionSheet();}
function changePosition(row,index){const item=zones[row][index];if(!item||item.faceDown)return;if(item.summonedTurn===turn){showToast('لا يمكن تغيير وضع الوحش في الدور الذي استُدعي فيه.');return;}if(item.positionChanged){showToast('تم تغيير وضع هذا الوحش بالفعل هذا الدور.');return;}item.position=item.position==='attack'?'defense':'attack';item.positionChanged=true;renderRows();showToast(`الوضعية: ${item.position==='attack'?'الهجوم':'الدفاع'}.`);}
function specialSummonFromGrave(id,position){if(!['MAIN1','MAIN2'].includes(phase)){showToast('الاستدعاء الخاص من المقبرة في هذا النموذج متاح أثناء المرحلة الرئيسية.');return;}const empty=firstEmpty('ownMon');if(empty<0){showToast('خانات الوحوش الخمس ممتلئة.');return;}const idx=pileCards['grave-own'].indexOf(String(id));if(idx<0){showToast('لم تعد البطاقة في المقبرة.');return;}pileCards['grave-own'].splice(idx,1);pileCounts['grave-own']=pileCards['grave-own'].length;zones.ownMon[empty]={id:String(id),faceDown:false,position,setTurn:null,summonedTurn:turn,positionChanged:false};renderDuel();closeModal();showToast(`تم الاستدعاء الخاص بوضع ${position==='attack'?'الهجوم':'الدفاع'} في نموذج الواجهة.`);}
function openSpecialSummonChoice(id){const c=cardById(id);openModal('استدعاء خاص',`<p>اختر وضعية <b>${escapeHtml(c.name)}</b>. ما لم يحدد تأثير البطاقة وضعية مختلفة، يمكن اختيار الهجوم المكشوف أو الدفاع المكشوف.</p>`,[{label:'هجوم مكشوف',primary:true,action:()=>specialSummonFromGrave(id,'attack')},{label:'دفاع مكشوف',action:()=>specialSummonFromGrave(id,'defense')},{label:'إلغاء',action:closeModal}]);}
function openDetails(id,faceDown){const c=cardById(id);$('detail-name').textContent=faceDown?'بطاقة مقلوبة':c.name;$('detail-kind').textContent=faceDown?'المعلومات مخفية حتى الكشف':`${c.type} · ${c.attribute||c.race||''}`;$('detail-text').textContent=faceDown?'لا يمكن عرض هوية البطاقة قبل كشفها.':`${c.text||'لا يوجد نص وصف متاح.'}${c.atk!==null&&c.atk!==undefined?` · ATK ${c.atk} / DEF ${c.def??'—'}`:''}`;$('detail-art').textContent='';$('detail-art').style.cssText=artStyle(c);if(faceDown){$('detail-art').innerHTML=ic('card');}else{const img=document.createElement('img');img.src=c.image||artFallbackSvg(c);img.alt=c.name;img.onerror=()=>{img.onerror=null;img.src=artFallbackSvg(c);};$('detail-art').appendChild(img);}$('detail-overlay').classList.add('open');closeActionSheet();}
function closeDetails(){$('detail-overlay').classList.remove('open');}$('close-detail').addEventListener('click',closeDetails);$('detail-overlay').addEventListener('click',e=>{if(e.target===$('detail-overlay'))closeDetails();});
document.addEventListener('pointerdown',e=>{if($('detail-overlay').classList.contains('open')&&!e.target.closest('.detail-panel'))closeDetails();},true);
function visiblePileCardIds(key){
 const type=key.split('-')[0],opponentSide=key.endsWith('-opponent');
 if(type==='extra'&&!opponentSide)return [...(activeDeck()?.extra||[])].map(String);
 if(type==='grave'||type==='banished')return [...(pileCards[key]||[])].map(String);
 if(type==='field'){const id=fieldCards[opponentSide?'opponent':'own'];return id?[String(id)]:[];}
 return [];
}
function openVisiblePile(key){
 const type=key.split('-')[0],opponentSide=key.endsWith('-opponent'),owner=opponentSide?'الخصم':'أنت',label={deck:'المجموعة',extra:'المجموعة الإضافية',grave:'المقبرة',banished:'المنفي',field:'السحر الميداني'}[type]||'المنطقة',ids=visiblePileCardIds(key);
 if(!ids.length){const hidden=type==='deck'||(type==='extra'&&opponentSide);openModal(`${label} · ${owner}`,hidden?'<p>محتويات هذه المجموعة غير معروضة؛ لا يمكن كشف البطاقات المقلوبة أو المخفية.</p>':'<p>لا توجد بطاقات مكشوفة للمعاينة في هذه المنطقة.</p>',[{label:'إغلاق',action:closeModal}]);return;}
 openModal(`${label} · ${owner} · ${ids.length}`,`<div class="grave-pick-grid">${ids.map(id=>{const card=cardById(id);return `<button type="button" class="grave-pick-card" data-visible-pile-card="${escapeAttr(id)}" title="${escapeAttr(card.name)}"><img src="${escapeAttr(card.image||artFallbackSvg(card))}" alt="${escapeAttr(card.name)}"/></button>`;}).join('')}</div>`,[{label:'إغلاق',action:closeModal}]);
 $('modal-content').querySelectorAll('[data-visible-pile-card]').forEach(button=>button.addEventListener('click',()=>{const id=button.dataset.visiblePileCard;closeModal();openDetails(id,false);}));
}
function openPile(key){
 const type=key.split('-')[0],owner=key.endsWith('-opponent')?'الخصم':'أنت',label={deck:'المجموعة',extra:'المجموعة الإضافية',grave:'المقبرة',banished:'المنفي',field:'السحر الميداني'}[type]||'المنطقة';
 if(type==='grave'&&key==='grave-own'&&pileCards[key]?.length){
  openModal(`مقبرتك · ${pileCards[key].length}`,`<div class="grave-pick-grid">${pileCards[key].map(id=>{const card=cardById(id);return `<button class="grave-pick-card" data-grave-id="${escapeAttr(id)}" title="${escapeAttr(card.name)}"><img src="${escapeAttr(card.image||artFallbackSvg(card))}" alt=""/></button>`;}).join('')}</div>`,[{label:'إغلاق',action:closeModal}]);
  $('modal-content').querySelectorAll('[data-grave-id]').forEach(button=>button.addEventListener('click',()=>{const id=button.dataset.graveId;closeModal();openSpecialSummonChoice(id);}));return;
 }
 const count=type==='grave'||type==='banished'?pileCards[key]?.length||0:type==='field'?(fieldCards[key.endsWith('-opponent')?'opponent':'own']?1:0):pileCounts[key]||0;
 openModal(`${label} · ${owner}`,`<p>عدد البطاقات: <b>${count}</b></p><p>هذه معاينة لمناطق الواجهة؛ معاينة البطاقات تعتمد على المحتويات المكشوفة المتاحة فقط.</p>`,[{label:'إغلاق',action:closeModal}]);
}
document.querySelectorAll('[data-pile]').forEach(button=>{
 button.addEventListener('click',()=>{if(longPressActive){longPressActive=false;return;}openPile(button.dataset.pile);});
 bindLongPress(button,()=>{longPressActive=true;openVisiblePile(button.dataset.pile);});
});
function openModal(title,html,actions=[]){$('modal-title').textContent=title;$('modal-content').innerHTML=html;$('modal-actions').textContent='';actions.forEach(a=>{const b=document.createElement('button');b.type='button';b.className='btn small'+(a.primary?' primary':'');b.textContent=a.label;b.addEventListener('click',a.action);$('modal-actions').appendChild(b);});$('modal-backdrop').classList.add('open');}
function closeModal(){$('modal-backdrop').classList.remove('open');}$('modal-backdrop').addEventListener('click',e=>{if(e.target===$('modal-backdrop'))closeModal();});

function setMusicVolume(value,persist=false,force=false){if(settings.music===false&&!force)return Number(settings.musicVolume)||0;const next=Math.max(0,Math.min(100,Math.round(Number(value)||0)));settings.musicVolume=next;document.querySelectorAll('#setting-music-volume,#game-music-volume').forEach(slider=>{if(slider.value!==String(next))slider.value=String(next);slider.style.setProperty('--range-progress',next+'%');});document.querySelectorAll('#setting-music-volume-value,#game-music-volume-value').forEach(output=>output.textContent=next+'%');window.MTGAudio?.setVolume(next);if(persist)saveState();return next;}
function toggleSetting(key,value){const previous=settings[key];settings[key]=!!value;if(!saveState()){settings[key]=previous;applySettings();syncSettingControls();return false;}applySettings();syncSettingControls();return true;}
function applySettings(){$('app').dataset.quality=settings.quality||'high';$('app').dataset.holo=settings.hologram?'on':'off';$('app').dataset.effects=settings.effects?'on':'off';$('app').dataset.theme=settings.theme==='amoled'?'amoled':'dark';document.documentElement.dataset.theme=$('app').dataset.theme;settings.camera=[20,25,30,35,45,60].includes(Number(settings.camera))?Number(settings.camera):25;document.documentElement.style.setProperty('--board-angle',`${settings.camera}deg`);window.dispatchEvent(new Event('mtg:themechange'));window.MTGAudio?.sync();}
function syncSettingControls(){
  const paintMusicIcon=(button,on)=>{
    const icon=button.querySelector('.music-play-icon');
    if(icon) icon.innerHTML=on
      ? '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>'
      : '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>';
  };
  document.querySelectorAll('[data-setting-toggle],[data-game-toggle]').forEach(button=>{
    const key=button.dataset.settingToggle||button.dataset.gameToggle;
    const on=!!settings[key];
    button.classList.toggle('on',on);
    button.setAttribute('aria-pressed',String(on));
    if(key==='music'){
      const label=on?'إيقاف الموسيقى':'تشغيل الموسيقى';
      button.setAttribute('aria-label',label);
      const text=button.querySelector('.music-play-label');
      if(text)text.textContent=label;
      paintMusicIcon(button,on);
    }
  });
  $('setting-language').value=settings.language||'ar';
  $('setting-theme').value=settings.theme||'dark';
  $('setting-quality').value=settings.quality||'high';
  $('setting-bot').value=settings.bot||'normal';
  $('setting-camera').value=String(settings.camera||25);
  document.querySelectorAll('[data-orient]').forEach(e=>e.value=settings.orient||'landscape');
  setMusicVolume(settings.musicVolume,false,true);
  const musicEnabled=!!settings.music;
  document.querySelectorAll('#setting-music-volume,#game-music-volume').forEach(slider=>{
    slider.disabled=!musicEnabled;
    slider.setAttribute('aria-disabled',String(!musicEnabled));
    slider.tabIndex=musicEnabled?0:-1;
    const row=slider.closest('.music-volume-row,.game-music-volume');
    row?.classList.toggle('is-muted',!musicEnabled);
  });
  setStartingLifePoints(selectedLP,false);
}
document.querySelectorAll('[data-setting-toggle]').forEach(b=>b.addEventListener('click',()=>{const key=b.dataset.settingToggle;toggleSetting(key,!settings[key]);showToast(`تم ${settings[key]?'تفعيل':'إيقاف'} ${b.getAttribute('aria-label')}.`);}));
$('setting-language').addEventListener('change',e=>{settings.language=e.target.value==='en'?'en':'ar';saveState();applyLanguage();});$('setting-theme').addEventListener('change',e=>{settings.theme=e.target.value==='amoled'?'amoled':'dark';saveState();applySettings();showToast(settings.theme==='amoled'?'تم تفعيل وضع AMOLED.':'تم تفعيل الوضع الداكن.');});$('setting-quality').addEventListener('change',e=>{settings.quality=e.target.value;saveState();applySettings();});$('setting-bot').addEventListener('change',e=>{settings.bot=e.target.value;saveState();showToast('تم حفظ مستوى الذكاء المفضل؛ لا يوجد بوت فعلي في النموذج.');});$('setting-camera').addEventListener('change',e=>{settings.camera=Number(e.target.value);saveState();applySettings();});$('setting-music-volume').addEventListener('input',e=>{if(settings.music)setMusicVolume(e.currentTarget.value,false);});$('setting-music-volume').addEventListener('change',e=>{if(settings.music)setMusicVolume(e.currentTarget.value,true);});$('game-music-volume').addEventListener('input',e=>{if(settings.music)setMusicVolume(e.currentTarget.value,false);});$('game-music-volume').addEventListener('change',e=>{if(settings.music)setMusicVolume(e.currentTarget.value,true);});
$('open-game-settings').addEventListener('click',()=>{$('game-settings-overlay').classList.add('open');syncSettingControls();});$('resume-duel').addEventListener('click',()=>$('game-settings-overlay').classList.remove('open'));$('game-settings-overlay').addEventListener('click',e=>{if(e.target===$('game-settings-overlay'))$('game-settings-overlay').classList.remove('open');});document.querySelectorAll('[data-game-toggle]').forEach(b=>b.addEventListener('click',()=>toggleSetting(b.dataset.gameToggle,!settings[b.dataset.gameToggle])));$('request-exit').addEventListener('click',()=>{$('game-settings-overlay').classList.remove('open');$('exit-confirm-overlay').classList.add('open');});$('continue-duel').addEventListener('click',()=>$('exit-confirm-overlay').classList.remove('open'));$('exit-confirm-overlay').addEventListener('click',e=>{if(e.target===$('exit-confirm-overlay'))$('exit-confirm-overlay').classList.remove('open');});$('finish-duel').addEventListener('click',()=>{$('exit-confirm-overlay').classList.remove('open');duelStarted=false;routeStack=['home'];showScreen('home',false);history.replaceState({screen:'home'},'','#home');});

function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}function escapeAttr(s){return escapeHtml(s);}
function init(){renderCharacters();renderDeckSelectors();renderPlayerIdentity();renderDeckList();renderDeckDetail();renderSubfilters();renderAdvancedOptions();applySettings();syncSettingControls();renderCatalog(true);importSharedYdkFromHash();loadCardDatabase();}
init();

function runSelfTests(){
 const initial={screen:currentScreen,route:[...routeStack],decks:structuredClone(decks),customCharacterDecks:structuredClone(customCharacterDecks),activeDeckId,selectedOpponent,selectedLP,settings:structuredClone(settings),filters:[activeFilter,activeSubfilter],addTarget:activeAddTarget};
 const result=[];const test=(name,fn)=>{try{fn();result.push({name,ok:true});}catch(e){result.push({name,ok:false,error:String(e)});}};
 test('orientation guard does not block portrait or landscape layouts',()=>{if($('orientation-guard'))throw Error('obsolete orientation overlay remains');});
 test('initial browser history matches the screen shown after reload',()=>{if(history.state?.screen!==currentScreen||location.hash!=='#'+currentScreen)throw Error('initial route/history mismatch: screen='+currentScreen+' state='+String(history.state?.screen)+' hash='+location.hash);});
 test('layer order is centralized without changing the overlay hierarchy',()=>{const root=getComputedStyle(document.documentElement);const n=k=>Number(root.getPropertyValue(k).trim());const checks=[['.overlay','--z-action-sheet'],['.detail-overlay','--z-detail'],['.modal-backdrop','--z-modal'],['.toast','--z-toast'],['.game-menu-overlay','--z-game-menu']];for(const [selector,key] of checks){const el=document.querySelector(selector);if(!el||Number(getComputedStyle(el).zIndex)!==n(key))throw Error(selector+' layer mismatch');}});
 test('all authored CSS rules are inside named cascade layers',()=>{const styles=[...document.querySelectorAll('style')].filter(s=>s.dataset.file!=='00-cascade-layers.css' && s.textContent.trim());const walk=(rules,inside=false)=>{for(const rule of rules){const isLayer=!!rule.cssRules&&/^@layer\s/.test(rule.cssText.trim());if(rule.type===1&&!inside)throw Error('unlayered selector: '+rule.selectorText);if(rule.cssRules)walk(rule.cssRules,inside||isLayer);}};if(!styles.length)throw Error('no rule-bearing stylesheet blocks were found');styles.forEach(s=>{if(!s.sheet)throw Error('stylesheet unavailable: '+s.dataset.file);walk(s.sheet.cssRules,false);});});
 test('duel layout orientation follows the orientation controller, not shell aspect ratio',()=>{const appRoot=$('app'),shell=document.querySelector('.duel-shell'),previous=appRoot.dataset.layoutOrientation;try{appRoot.dataset.layoutOrientation='landscape';window.dispatchEvent(new CustomEvent('mtg:orientation-layout',{detail:{target:'landscape'}}));if(shell.classList.contains('tall'))throw Error('landscape frame retained portrait class');const style=getComputedStyle(shell);if(!style.gridTemplateAreas.includes('stage stage'))throw Error('landscape board does not span both columns');appRoot.dataset.layoutOrientation='portrait';window.dispatchEvent(new CustomEvent('mtg:orientation-layout',{detail:{target:'portrait'}}));if(!shell.classList.contains('tall'))throw Error('portrait frame did not activate portrait layout');}finally{appRoot.dataset.layoutOrientation=previous||'landscape';window.dispatchEvent(new CustomEvent('mtg:orientation-layout',{detail:{target:appRoot.dataset.layoutOrientation}}));}});
 test('landscape board stage reserves a substantial viewport-relative row',()=>{const appRoot=$('app'),previous=appRoot.dataset.layoutOrientation,previousScreen=currentScreen,wasStarted=duelStarted;duelStarted=true;showScreen('duel',false);try{appRoot.dataset.layoutOrientation='landscape';window.dispatchEvent(new CustomEvent('mtg:orientation-layout',{detail:{target:'landscape'}}));const shell=document.querySelector('.duel-shell'),stage=document.querySelector('#duel-screen .board-stage'),rows=getComputedStyle(shell).gridTemplateRows;if(rows.split(' ').length<3)throw Error('landscape grid rows missing');if(getComputedStyle(stage).gridArea!=='stage')throw Error('board stage is not in its dedicated grid area');if(stage.getBoundingClientRect().height<190)throw Error('board stage is too short');}finally{appRoot.dataset.layoutOrientation=previous||'landscape';window.dispatchEvent(new CustomEvent('mtg:orientation-layout',{detail:{target:appRoot.dataset.layoutOrientation}}));showScreen(previousScreen,false);duelStarted=wasStarted;}});
 test('obsolete background-position animation has been removed from the source',()=>{const source=[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n');const glow=getComputedStyle($('app'),'::before');if(source.includes('ambientGrid')||glow.animationName!=='appAmbientFade'||!glow.willChange.includes('opacity'))throw Error('legacy ambient grid remains');});
 test('font token is not overridden by an unlayered stale default',()=>{const family=getComputedStyle(document.documentElement).getPropertyValue('--ui-font').trim();if(!family.includes('Cairo')||family.includes('Tahoma,Arial'))throw Error('unexpected font token: '+family);});
 test('catalogue filtering is memoized until the filter key changes',()=>{const a=filteredCards(),b=filteredCards();if(a!==b)throw Error('filtered array was recomputed');const old=activeFilter;activeFilter=old==='spell'?'trap':'spell';const c=filteredCards();if(c===a)throw Error('filter change did not invalidate cache');activeFilter=old;filteredCards();});
 test('catalogue DOM survives page re-entry without rebuilding unchanged cards',()=>{const previous=currentScreen;showScreen('editor',false);const root=$('catalog-grid'),first=root.querySelector('.catalog-card');if(!first)throw Error('no card mounted');for(let i=0;i<50;i++){showScreen('decks',false);showScreen('deck-detail',false);showScreen('editor',false);}if(root.querySelector('.catalog-card')!==first||!first.isConnected)throw Error('catalogue card was recreated');showScreen(previous,false);});
 test('large catalogue uses a bounded virtual window instead of mounting every card',()=>{const saved={cards,cardsById,source:catalogSource,game:catalogGame,ready:catalogReady,filter:activeFilter,subfilter:activeSubfilter,search:$('card-search').value,attribute:$('filter-attribute').value,race:$('filter-race').value,level:$('filter-level').value,archetype:$('filter-archetype').value,sort:$('sort-order').value,screen:currentScreen};try{cards=Array.from({length:2400},(_,i)=>{const raw=fallbackCards[i%fallbackCards.length];const c=normalizeYuGiOhCard({...raw,id:'stress-'+i,name:raw.name+' '+i});c._searchText=(c.name+' '+c.text+' '+c.archetype+' '+c.type).toLowerCase();return c;});cardsById=new Map(cards.map(c=>[c.id,c]));catalogReady=true;catalogSource='Stress fixture (synthetic test data)';catalogGame='yugioh';activeFilter='all';activeSubfilter='all';$('card-search').value='';['filter-attribute','filter-race','filter-level','filter-archetype'].forEach(id=>$(id).value='');$('sort-order').value='name';showScreen('editor',false);renderCatalog(true);const root=$('catalog-grid'),scroll=$('catalog-scroll'),firstCount=root.querySelectorAll('.catalog-card').length;if(firstCount>=cards.length||firstCount>100)throw Error('initial DOM window too large: '+firstCount);if(scroll.scrollHeight<=scroll.clientHeight)throw Error('virtual spacer did not preserve scroll height');scroll.scrollTop=Math.floor(scroll.scrollHeight*.55);renderCatalog(false);const middleCount=root.querySelectorAll('.catalog-card').length;if(middleCount>=cards.length||middleCount>100)throw Error('scrolled DOM window too large: '+middleCount);if(!root.querySelector('.catalog-card'))throw Error('no cards mounted after scroll');}finally{cards=saved.cards;cardsById=saved.cardsById;catalogSource=saved.source;catalogGame=saved.game;catalogReady=saved.ready;activeFilter=saved.filter;activeSubfilter=saved.subfilter;$('card-search').value=saved.search;$('filter-attribute').value=saved.attribute;$('filter-race').value=saved.race;$('filter-level').value=saved.level;$('filter-archetype').value=saved.archetype;$('sort-order').value=saved.sort;showScreen(saved.screen,false);catalogFiltersNeedRefresh=true;if(saved.screen==='editor'){renderAdvancedOptions();catalogFiltersNeedRefresh=false;}renderCatalog(true);}});

 test('custom deck cards use image-first square layout and the plus action sits above character presets',()=>{const tile=$('user-deck-grid').querySelector('.user-deck-tile');if(tile&&!tile.classList.contains('character-template-tile'))throw Error('custom tile missing image-first layout');if(!$('new-deck').closest('.user-decks-section'))throw Error('plus is outside own-decks section');});
test('deck detail renderer exists and paints all three deck slots',()=>{if(typeof renderDeckSlot!=='function'||typeof renderDeckDetail!=='function')throw Error('deck detail renderer missing');renderDeckDetail(true);if(!$('detail-main-grid')||!$('detail-extra-grid')||!$('detail-side-grid'))throw Error('deck slot roots missing');});
test('a normal deck tap opens its detail screen when selection mode is off',()=>{
 const saved={activeDeckId,screen:currentScreen,ids:[...selectedUserDeckIds],mode:userDeckSelectionMode};
 try{const deck=decks.find(item=>!item.characterId);if(!deck)throw Error('no custom deck fixture');selectedUserDeckIds.clear();userDeckSelectionMode=false;renderDeckList(true);const tile=[...$('user-deck-grid').querySelectorAll('[data-deck-id]')].find(item=>item.dataset.deckId===String(deck.id));if(!tile)throw Error('custom deck tile not rendered');tile.click();if(currentScreen!=='deck-detail'||activeDeckId!==deck.id)throw Error('tap did not open the selected group');}
 finally{activeDeckId=saved.activeDeckId;selectedUserDeckIds.clear();saved.ids.forEach(id=>selectedUserDeckIds.add(id));userDeckSelectionMode=saved.mode;renderDeckSelectors();renderDeckList(true);renderDeckDetail(true);showScreen(saved.screen,false);}
});
test('new-group approval closes its modal and opens the created group',()=>{
 const saved={decks:structuredClone(decks),activeDeckId,screen:currentScreen,ids:[...selectedUserDeckIds],mode:userDeckSelectionMode};
 try{openCreateDeck();const field=$('new-deck-name-field');if(!field)throw Error('name field missing');field.value='اختبار إنشاء مجموعة';$('modal-actions').querySelector('button')?.click();if($('modal-backdrop').classList.contains('open'))throw Error('creation modal remained open');if(currentScreen!=='deck-detail'||activeDeck().name!=='اختبار إنشاء مجموعة')throw Error('created group was not opened');}
 finally{closeModal();decks.splice(0,decks.length,...saved.decks);activeDeckId=saved.activeDeckId;selectedUserDeckIds.clear();saved.ids.forEach(id=>selectedUserDeckIds.add(id));userDeckSelectionMode=saved.mode;saveState();renderDeckSelectors();renderDeckList(true);renderDeckDetail(true);showScreen(saved.screen,false);}
});
test('group rename saves the new name and closes its dialog',()=>{
 const saved={deckId:activeDeckId,deck:activeDeck(),name:activeDeck().name,screen:currentScreen};
 try{$('rename-deck').click();const field=$('rename-deck-field');if(!field)throw Error('rename field missing');field.value='اختبار إعادة التسمية';$('modal-actions').querySelector('button')?.click();if($('modal-backdrop').classList.contains('open'))throw Error('rename dialog remained open');if(saved.deck.name!=='اختبار إعادة التسمية')throw Error('renamed value was not applied');const stored=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');if(!stored.decks?.some(item=>item.id===saved.deckId&&item.name==='اختبار إعادة التسمية'))throw Error('renamed value was not persisted');}
 finally{closeModal();const target=decks.find(item=>item.id===saved.deckId);if(target)target.name=saved.name;activeDeckId=saved.deckId;saveState();renderDeckSelectors();renderDeckList(true);renderDeckDetail(true);showScreen(saved.screen,false);}
});
test('library import validates identity, pile limits and custom-deck references',()=>{
 const valid=normalizeLibraryImport({format:'mtg-endless-library',version:1,decks:[{id:'qa-library',name:'QA Library',main:['1'],extra:[],side:[]}],customCharacterDecks:[]});
 if(valid.decks.length!==1||valid.decks[0].main[0]!=='1')throw Error('valid library was not normalized');
 let rejected=false;try{normalizeLibraryImport({format:'mtg-endless-library',version:1,decks:[{id:'bad',name:'Bad',main:Array(61).fill('1'),extra:[],side:[]}]});}catch{rejected=true;}if(!rejected)throw Error('over-limit library was accepted');
 rejected=false;try{normalizeLibraryImport({format:'mtg-endless-library',version:1,decks:[{id:'one',name:'One',main:[],extra:[],side:[]},{id:'one',name:'Duplicate',main:[],extra:[],side:[]}]});}catch{rejected=true;}if(!rejected)throw Error('duplicate deck IDs were accepted');
 rejected=false;try{normalizeLibraryImport({format:'mtg-endless-library',version:1,decks:[{id:'one',name:'One',main:[],extra:[],side:[]}],customCharacterDecks:[{name:'Orphan',deckId:'missing'}]});}catch{rejected=true;}if(!rejected)throw Error('orphan custom-deck reference was accepted');
});
test('library import rolls back all state when local persistence fails',()=>{
 const saved={decks,customCharacterDecks,activeDeckId},originalSetItem=Storage.prototype.setItem;
 try{Storage.prototype.setItem=function(key,value){if(key===STORAGE_KEY)throw new Error('blocked by QA');return originalSetItem.call(this,key,value);};
  const ok=importLibraryData({format:'mtg-endless-library',version:1,decks:[{id:'qa-atomic-import',name:'QA Atomic',main:[],extra:[],side:[]}],customCharacterDecks:[]});
  if(ok)throw Error('failed storage write was reported as success');
  if(decks!==saved.decks||customCharacterDecks!==saved.customCharacterDecks||activeDeckId!==saved.activeDeckId)throw Error('failed import replaced live state');
  if(!$('toast').textContent.includes('تعذر حفظ'))throw Error('storage failure was not shown to the user');
 }finally{Storage.prototype.setItem=originalSetItem;}
});


test('deck removal and empty actions restore card data when storage fails',()=>{
 const target=activeDeck(),previous={main:[...target.main],extra:[...target.extra],side:[...target.side]},originalSetItem=Storage.prototype.setItem;
 try{
  target.main=[fallbackCards[0].id];target.extra=['23995346'];target.side=['44095762'];
  Storage.prototype.setItem=function(key,value){if(key===STORAGE_KEY)throw new Error('blocked by QA');return originalSetItem.call(this,key,value);};
  makeDeckThumb(target.main[0],0,'main').click();
  if(target.main.length!==1||target.main[0]!==fallbackCards[0].id)throw Error('removed card was not restored after failed save');
  $('empty-deck').click();$('modal-actions').children[0]?.click();
  if(target.main[0]!==fallbackCards[0].id||target.extra[0]!=='23995346'||target.side[0]!=='44095762')throw Error('empty-deck action did not restore original piles');
  if(!$('modal-backdrop').classList.contains('open'))throw Error('empty-deck dialog closed although persistence failed');
 }finally{
  Storage.prototype.setItem=originalSetItem;closeModal();target.main=previous.main;target.extra=previous.extra;target.side=previous.side;saveState();renderDeckDetail(true);renderDeckList(true);
 }
});
test('catalog selection restores all piles when persistence fails',()=>{
 const target=activeDeck(),previous={main:[...target.main],extra:[...target.extra],side:[...target.side],selected:[...selectedCatalogCards],addTarget:activeAddTarget,screen:currentScreen},originalSetItem=Storage.prototype.setItem;
 try{
  selectedCatalogCards.clear();selectedCatalogCards.add(fallbackCards[0].id);activeAddTarget='main';showScreen('editor',false);
  Storage.prototype.setItem=function(key,value){if(key===STORAGE_KEY)throw new Error('blocked by QA');return originalSetItem.call(this,key,value);};
  const ok=saveCatalogSelection();
  if(ok!==false||target.main.length!==previous.main.length||target.extra.length!==previous.extra.length||target.side.length!==previous.side.length)throw Error('catalog selection was not rolled back');
  if(currentScreen!=='editor'||!selectedCatalogCards.has(fallbackCards[0].id))throw Error('failed catalog save left the editor or cleared selected cards');
 }finally{
  Storage.prototype.setItem=originalSetItem;target.main=previous.main;target.extra=previous.extra;target.side=previous.side;selectedCatalogCards.clear();previous.selected.forEach(id=>selectedCatalogCards.add(id));activeAddTarget=previous.addTarget;saveState();renderDeckDetail(true);renderDeckList(true);showScreen(previous.screen,false);
 }
});
test('trash selects newest first, asks yes/no, and closes after confirmed deletion',()=>{
 const saved={decks:structuredClone(decks),customCharacterDecks:structuredClone(customCharacterDecks),activeDeckId,screen:currentScreen,ids:[...selectedUserDeckIds],mode:userDeckSelectionMode};
 try{decks.push({id:'selftest-custom-a',name:'اختبار قديم',main:[],extra:[],side:[]},{id:'selftest-custom-b',name:'اختبار أحدث',main:[],extra:[],side:[]});selectedUserDeckIds.clear();userDeckSelectionMode=false;renderDeckList(true);$('delete-selected-user-decks').click();if(!selectedUserDeckIds.has('selftest-custom-b'))throw Error('newest group was not selected first');$('delete-selected-user-decks').click();if(!$('modal-backdrop').classList.contains('open'))throw Error('confirmation did not open');$('modal-actions').children[1]?.click();if($('modal-backdrop').classList.contains('open')||!decks.some(deck=>deck.id==='selftest-custom-b'))throw Error('No did not cancel safely');$('delete-selected-user-decks').click();$('modal-actions').children[0]?.click();if($('modal-backdrop').classList.contains('open')||decks.some(deck=>deck.id==='selftest-custom-b'))throw Error('Yes did not delete and close');}
 finally{closeModal();decks.splice(0,decks.length,...saved.decks);customCharacterDecks.splice(0,customCharacterDecks.length,...saved.customCharacterDecks);activeDeckId=saved.activeDeckId;selectedUserDeckIds.clear();saved.ids.forEach(id=>selectedUserDeckIds.add(id));userDeckSelectionMode=saved.mode;saveState();renderDeckSelectors();renderDeckList(true);renderDeckDetail(true);showScreen(saved.screen,false);}
});
test('bulk selection cannot include character deck profiles',()=>{const before=new Set(selectedUserDeckIds),mode=userDeckSelectionMode;try{selectedUserDeckIds.clear();toggleSelectAllUserDecks();if([...selectedUserDeckIds].some(id=>!decks.some(d=>d.id===id&&!d.characterId)))throw Error('character deck selected for bulk deletion');}finally{selectedUserDeckIds.clear();before.forEach(id=>selectedUserDeckIds.add(id));userDeckSelectionMode=mode;renderDeckList(true);}});
test('active deck selection rolls back when local persistence fails',()=>{
 const previous=activeDeckId,temporary={id:'selftest-activation-failure',name:'Activation QA',main:[],extra:[],side:[]},originalSetItem=Storage.prototype.setItem;
 try{
  decks.push(temporary);
  Storage.prototype.setItem=function(key,value){if(key===STORAGE_KEY)throw new Error('blocked by QA');return originalSetItem.call(this,key,value);};
  if(setActiveDeck(temporary.id)!==false||activeDeckId!==previous)throw Error('failed selection did not restore the active deck');
 }finally{
  Storage.prototype.setItem=originalSetItem;const index=decks.findIndex(item=>item.id===temporary.id);if(index>=0)decks.splice(index,1);activeDeckId=previous;renderDeckSelectors();renderDeckList(true);saveState();
 }
});
test('deck detail has no delete button or add-target selector',()=>{if($('delete-deck')||$('detail-add-target'))throw Error('obsolete per-detail controls remain');if(!$('empty-deck')||!$('open-full-catalog'))throw Error('empty/catalog controls missing');});
test('pile preview API never opens opponent deck or opponent extra contents',()=>{if(visiblePileCardIds('deck-opponent').length||visiblePileCardIds('extra-opponent').length)throw Error('hidden opponent cards exposed');});
test('back navigation has a repeated-press guard',()=>{if(!goBack.toString().includes('backNavigationPending'))throw Error('repeated back press guard missing');});
test('life-point choices update state, visual selection, accessibility, and duel initialization',()=>{setStartingLifePoints(8000,false);if(selectedLP!==8000||settings.startingLP!==8000)throw Error('8,000 state');const b=document.querySelector('[data-lp="8000"]');if(!b.classList.contains('selected')||b.getAttribute('aria-pressed')!=='true')throw Error('8,000 visual state');setStartingLifePoints(4000,false);if(selectedLP!==4000||document.querySelector('[data-lp="4000"]').getAttribute('aria-pressed')!=='true')throw Error('4,000 restore');});
 test('setup bottom contains visible 4000/8000 life choices and start action without a duplicate opponent card',()=>{const opponent=document.querySelector('.setup-bottom > .selected-opponent-card');const lp=document.querySelector('.setup-bottom > .lp-panel');const b=$('start-duel');if(opponent||!lp||getComputedStyle(lp).display==='none'||document.querySelectorAll('#setup-screen [data-lp]').length!==2||b.type!=='button'||getComputedStyle(b).pointerEvents!=='auto')throw Error('setup life-points flow');});
 test('back controls are circular and sized as stable icon hit targets',()=>{const b=document.querySelector('#setup-screen [data-back]'),s=getComputedStyle(b);if(s.borderRadius!=='50%'||parseFloat(s.width)<44||parseFloat(s.height)<44||parseFloat(s.minWidth)<44||parseFloat(s.minHeight)<44)throw Error('back button geometry');});
 test('filter trigger content is isolated into icon, label, and numeric count',()=>{const b=$('filter-toggle');if(!b.querySelector('.filter-trigger-icon')||!b.querySelector('.filter-trigger-label')||!b.querySelector('#active-filter-count')||getComputedStyle(b).direction!=='rtl')throw Error('filter trigger structure');});
 test('random-opponent scroll helper affects only the character track',()=>{const screen=$('setup-screen'),track=$('character-track'),sy=screen.scrollTop, sx=screen.scrollLeft, wy=scrollY,wx=scrollX,app=$('app'),ax=app.scrollLeft,ay=app.scrollTop;selectOpponent(opponents.length-1);revealOpponentInTrack(opponents.length-1,'instant');if(screen.scrollTop!==sy||screen.scrollLeft!==sx||scrollY!==wy||scrollX!==wx||app.scrollLeft!==ax||app.scrollTop!==ay)throw Error('ancestor scroll moved');if(!track)throw Error('track missing');selectOpponent(0);revealOpponentInTrack(0,'instant');});
 test('orientation preference defaults to landscape and exposes both user choices',()=>{if(!['landscape','portrait','auto'].includes(settings.orient))throw Error('invalid orientation preference');const a=document.querySelectorAll('[data-orient]');if(a.length!==2||![...a].every(e=>[...e.options].some(o=>o.value==='landscape')&&[...e.options].some(o=>o.value==='portrait')))throw Error('orientation selectors');});
 test('app frame is not constrained to a centered portrait max-width',()=>{if(getComputedStyle($('app')).maxWidth!=='none')throw Error('app max-width constraint');});
 test('home background cannot create phantom scroll area outside the viewport',()=>{const glow=getComputedStyle($('home-screen'),'::before');if(glow.top!=='0px'||glow.right!=='0px'||glow.bottom!=='0px'||glow.left!=='0px'||!glow.contain.includes('paint')||glow.filter!=='none'||glow.animationName!=='homeAuroraSoft')throw Error('home aurora escaped screen bounds');});
 test('ambient background motion uses opacity rather than animated layout paint',()=>{const glow=getComputedStyle($('app'),'::before');if(glow.animationName!=='appAmbientFade'||!glow.willChange.includes('opacity'))throw Error('ambient animation is not compositor-friendly');});
 test('all screen-header back buttons retain circular 44px hit areas',()=>{const buttons=[...document.querySelectorAll('.screen-head > [data-back].icon-btn')];if(buttons.length<5||buttons.some(b=>{const s=getComputedStyle(b);return s.borderRadius!=='50%'||parseFloat(s.width)<44||parseFloat(s.height)<44;}))throw Error('one or more back controls are not circular');});
 test('coarse-pointer setup and settings controls expose 44px touch hit areas',()=>{if(!matchMedia('(pointer: coarse)').matches)return;const setup=[document.querySelector('#setup-screen [data-go=decks]'),$('user-deck-select'),$('open-character-library'),$('random-opponent'),...document.querySelectorAll('[data-lp]')].map(e=>e?.tagName==='SELECT'?(e.parentElement.querySelector('.custom-select-trigger')||e):e);if(setup.some(e=>Math.max(parseFloat(getComputedStyle(e).height)||0,parseFloat(getComputedStyle(e).minHeight)||0)<44))throw Error('setup control below 44px');const toggle=document.querySelector('#settings-screen .toggle');if(toggle&&(parseFloat(getComputedStyle(toggle).width)<44||parseFloat(getComputedStyle(toggle).height)<44))throw Error('settings toggle hit area');});
 test('decorative icons and card art do not intercept control input',()=>{const icon=document.querySelector('#home-screen svg.icon');if(!icon||getComputedStyle(icon).pointerEvents!=='none')throw Error('icon hit testing');const pseudo=getComputedStyle(document.querySelector('.brand-seal'),'::before');if(pseudo.pointerEvents!=='none')throw Error('brand decoration hit testing');});
 test('horizontal and vertical scrollers declare distinct touch gestures',()=>{const track=$('character-track'),catalog=$('catalog-scroll');if(!track||getComputedStyle(track).touchAction!=='pan-x')throw Error('horizontal track');if(!catalog||getComputedStyle(catalog).touchAction!=='pan-y')throw Error('vertical catalog');});
 test('central pointer router exposes safe registration and cancellation APIs',()=>{if(!PointerRouter||typeof PointerRouter.registerLongPress!=='function'||typeof PointerRouter.cancel!=='function'||typeof PointerRouter.getState!=='function')throw Error('router API');const b=document.createElement('button');let calls=0;const off=PointerRouter.registerLongPress(b,()=>calls++,{delay:120,threshold:8});if(typeof off!=='function')throw Error('unregister callback');off();if(calls!==0||PointerRouter.getState().active)throw Error('router cleanup');});
 test('legacy Yu-Gi-Oh catalog is isolated behind an explicitly identified adapter',()=>{const a=CardCatalogAdapters.legacyYuGiOh;if(!a||a.id!=='legacy-yugioh-demo'||a.game!=='yugioh'||a.cacheKey!=='legacy-yugioh-all'||typeof a.fetchAll!=='function'||typeof a.normalize!=='function'||!a.validate([fallbackCards[0]])||a.validate([{id:'x'}]))throw Error('legacy provider contract');if(catalogGame!=='yugioh')throw Error('catalog game identity');});
 test('MTG card model preserves Oracle identity, mana, colors, and native type lines',()=>{const a=CardCatalogAdapters.scryfallMtg,raw={object:'card',id:'uuid-print',oracle_id:'uuid-oracle',name:'Sample // Transformed',layout:'transform',lang:'en',set:'tst',set_name:'Test Set',collector_number:'1',rarity:'rare',mana_cost:'{U}',cmc:1,type_line:'Creature — Human Wizard // Creature — Human Insect',colors:['U'],color_identity:['U'],keywords:['Transform'],oracle_text:'Front text',power:'1',toughness:'1',card_faces:[{name:'Sample',mana_cost:'{U}',type_line:'Creature — Human Wizard',oracle_text:'Front text',power:'1',toughness:'1',colors:['U'],image_uris:{normal:'https://img.invalid/front.jpg'}},{name:'Transformed',mana_cost:'',type_line:'Creature — Human Insect',oracle_text:'Back text',power:'3',toughness:'2',colors:['U'],image_uris:{normal:'https://img.invalid/back.jpg'}}]};if(a.id!=='scryfall-mtg'||a.game!=='mtg'||!a.validate(raw))throw Error('Scryfall provider contract');const c=a.normalize(raw);if(c.game!=='mtg'||c.oracleId!=='uuid-oracle'||c.manaCost!=='{U}'||c.typeLine.indexOf('Creature')<0||c.cardFaces.length!==2||c.cardFaces[1].name!=='Transformed'||c.cardFaces[1].power!=='3'||c.level!==undefined||c.atk!==undefined||c.def!==undefined||c.extra!==undefined)throw Error('MTG model shape');});
 test('card detail close control stays above the card artwork hit area',()=>{const close=$('close-detail'),art=$('detail-art'),img=document.createElement('img');art.append(img);const ok=!!close&&getComputedStyle(close).pointerEvents==='auto'&&Number(getComputedStyle(close).zIndex)>0&&getComputedStyle(img).pointerEvents==='none';img.remove();if(!ok)throw Error('detail close hit testing');});
 test('long-press registration is delegated and does not add per-control pointer listeners',()=>{const b=document.createElement('button');const before=b.onpointerdown;const off=PointerRouter.registerLongPress(b,()=>{});if(b.onpointerdown!==before)throw Error('per-element inline pointer handler');off();});
 test('main navigation contains three horizontal actions and standalone settings gear',()=>{if(document.querySelectorAll('#home-screen .home-nav [data-go]').length!==3||!$('home-settings-gear'))throw Error('home actions');});
 test('41 independent character profiles render',()=>{if(opponents.length!==41||new Set(opponents.map(c=>c.name)).size!==41)throw Error('roster');});
 test('character rail keeps individual fallback initials separate from profile avatars',()=>{
  const tiles=[...$('character-track').querySelectorAll('.character')];
  if(tiles.length!==41)throw Error('character rail count');
  tiles.forEach((tile,index)=>{
   const source=opponents[index],art=tile.querySelector('.character-portrait'),image=art?.querySelector('img'),mark=art?.querySelector('.character-art-monogram');
   if(!art||art.querySelector('.default-profile-avatar'))throw Error('profile avatar fallback leaked into character rail: '+index);
   if(source.imageUrl||source.portraitUrl||source.image){if(!image)throw Error('character image missing: '+index);}
   else if(!mark||mark.textContent!==(source.initial||'✦'))throw Error('character-specific fallback missing: '+index);
  });
  const profile=document.createElement('div');setDefaultDuelAvatar(profile);
  if(!profile.querySelector('.default-profile-avatar svg'))throw Error('profile fallback silhouette missing');
 });
 test('41 character presets render in deck manager',()=>{if($('preset-deck-grid').children.length!==41)throw Error('preset count');});
 test('player character library is separate from opponent choice',()=>{const before=selectedOpponent;selectPlayerCharacterDeck(opponents[0]);if(selectedOpponent!==before||activeDeck().characterId!==opponents[0].id)throw Error('player/opponent selection coupled');});
 test('deck cards count and render consistently',()=>{const d=activeDeck(),old=[...d.main];d.main=[fallbackCards[0].id,fallbackCards[1].id];renderDeckDetail();if($('detail-main-count').textContent!=='2 / 60'||$('detail-main-grid').querySelectorAll('.deck-card-thumb').length!==2)throw Error('count mismatch');d.main=old;renderDeckDetail();});
 test('category filters narrow the card collection',()=>{activeFilter='all';activeSubfilter='all';const total=filteredCards().length;activeFilter='spell';if(!filteredCards().length||filteredCards().length>=total)throw Error('spell filter');activeFilter='all';});
 test('monster subtype filter applies correctly',()=>{activeFilter='monster';activeSubfilter='normal';if(!filteredCards().every(c=>c.category==='monster'&&c.sub==='normal'))throw Error('normal monster filter');activeFilter='all';activeSubfilter='all';});
 test('main/extra deck auto-routing is correct',()=>{const d=activeDeck(),m=[...d.main],x=[...d.extra],s=[...d.side],target=activeAddTarget;activeAddTarget='main';const normal=cards.find(c=>c.category==='monster'&&!c.extra),extra=cards.find(c=>c.extra);if(!normal||!extra)throw Error('sample card types');const a=d.main.length,b=d.extra.length;addCardToDeck(normal);addCardToDeck(extra);if(d.main.length!==a+1||d.extra.length!==b+1)throw Error('routing');d.main=m;d.extra=x;d.side=s;activeAddTarget=target;renderDeckDetail();});
 test('main deck limit is 60',()=>{const d=activeDeck(),old=[...d.main],target=activeAddTarget;d.main=Array(60).fill(fallbackCards[0].id);activeAddTarget='main';const ok=addCardToDeck(cardById(fallbackCards[0].id))===false;d.main=old;activeAddTarget=target;if(!ok)throw Error('limit not enforced');});
 test('extra and side deck limits are 15',()=>{const d=activeDeck(),x=[...d.extra],side=[...d.side],target=activeAddTarget;activeAddTarget='extra';d.extra=Array(15).fill(fallbackCards.find(c=>c.id==='23995346').id);const xok=addCardToDeck(cardById('23995346'))===false;activeAddTarget='side';d.side=Array(15).fill(fallbackCards[0].id);const sok=addCardToDeck(cardById(fallbackCards[0].id))===false;d.extra=x;d.side=side;activeAddTarget=target;if(!xok||!sok)throw Error('15-card cap');});
 test('YDK export and parser round-trip preserves all three piles',()=>{const d={name:'QA Deck',main:['1','2'],extra:['3'],side:['4']};const parsed=parseYdk(ydkText(d));if(parsed.main.join(',')!=='1,2'||parsed.extra[0]!=='3'||parsed.side[0]!=='4')throw Error('ydk roundtrip');});
 test('share URL contains a YDK payload',()=>{const url=makeDeckShareUrl({name:'QA',main:['1'],extra:[],side:[]});if(!/#ydk=[A-Za-z0-9_-]+$/.test(url))throw Error('share URL');});
 test('card collection is a responsive image-only grid',()=>{const previous=currentScreen;showScreen('editor',false);const cols=getComputedStyle($('catalog-grid')).gridTemplateColumns.split(' ').length;if(cols<2||cols>6)throw Error(`responsive columns=${cols}`);const first=$('catalog-grid').querySelector('.catalog-card');if(first&&first.querySelector('b'))throw Error('card text should be hidden');showScreen(previous,false);});
 test('card detail is click-through and has close control',()=>{if(getComputedStyle($('detail-overlay')).pointerEvents!=='none'||!$('close-detail'))throw Error('detail overlay');});
 test('tribute counts follow old-school levels 5-6 / 7+',()=>{const a=cardById('70781052'),b=cardById('46986414');if(a.level<5||a.level>6||b.level<7)throw Error('levels');});
 test('game settings resume action is wired',()=>{$('game-settings-overlay').classList.add('open');$('resume-duel').click();if($('game-settings-overlay').classList.contains('open'))throw Error('resume');});
 test('settings state toggles and persists',()=>{const old=settings.hologram;toggleSetting('hologram',!old);if(settings.hologram===old)throw Error('toggle');toggleSetting('hologram',old);});
 test('music volume slider updates the saved setting, both controls, and audio gain target',()=>{const old=settings.musicVolume,wasMusic=settings.music;try{settings.music=true;const next=setMusicVolume(73,false,true);const state=MTGAudio.getState();if(next!==73||settings.musicVolume!==73||$('setting-music-volume').value!=='73'||$('setting-music-volume-value').textContent!=='73%'||$('game-music-volume').value!=='73'||$('game-music-volume-value').textContent!=='73%'||state.volume!==73||state.musicGainTarget!==0.73)throw Error('volume synchronization');}finally{settings.music=wasMusic;setMusicVolume(old,false,true);syncSettingControls();}});
 test('music-off state disables both sliders and blocks value changes',()=>{const previous=settings.music,oldVolume=settings.musicVolume;try{toggleSetting('music',false);const a=$('setting-music-volume'),b=$('game-music-volume');if(!a.disabled||!b.disabled||a.getAttribute('aria-disabled')!=='true'||b.getAttribute('aria-disabled')!=='true')throw Error('music slider not disabled');if(!a.closest('.music-volume-row').classList.contains('is-muted')||!b.closest('.game-music-volume').classList.contains('is-muted'))throw Error('muted style missing');const result=setMusicVolume(91,false);if(result!==oldVolume||settings.musicVolume!==oldVolume)throw Error('volume changed while music was off');toggleSetting('music',true);if(a.disabled||b.disabled)throw Error('sliders did not re-enable');}finally{toggleSetting('music',previous);setMusicVolume(oldVolume,false,true);syncSettingControls();}});
 test('card action sheet does not dim or blur the whole duel screen',()=>{const style=getComputedStyle($('action-overlay'));if(style.backdropFilter!=='none'&&style.webkitBackdropFilter!=='none')throw Error('action backdrop blur remains');const color=style.backgroundColor;if(color&&color!=='rgba(0, 0, 0, 0)'&&color!=='transparent')throw Error('action backdrop dims the field: '+color);});
 test('music play and pause controls use clear vector icons',()=>{syncSettingControls();for(const id of ['setting-music-toggle','game-music-toggle'])if(!$(`${id}`).querySelector('.music-play-icon svg'))throw Error('missing vector icon: '+id);});
 test('music play control and volume slider are grouped under one audio section',()=>{const previous=currentScreen;showScreen('settings',false);const group=$('settings-screen').querySelector('.settings-audio');if(!group||!group.querySelector('#setting-music-toggle')||!group.querySelector('#setting-music-volume')||group.querySelectorAll('[data-setting-toggle="music"]').length!==1)throw Error('audio controls not grouped');const quick=$('game-settings-overlay').querySelector('.game-audio-group');if(!quick||!quick.querySelector('#game-music-toggle')||!quick.querySelector('#game-music-volume'))throw Error('duel audio controls not grouped');const grid=$('settings-screen').querySelector('.settings-grid');if(!grid.querySelector('.settings-screen-group')||!grid.querySelector('.settings-gameplay-group'))throw Error('settings groups missing');if(grid.querySelectorAll('.settings-group-title').length!==2)throw Error('settings group titles');showScreen(previous,false);});

 test('settings are grouped by screen and gameplay function in the requested order',()=>{const a=$('settings-screen').querySelector('.settings-screen-group'),b=$('settings-screen').querySelector('.settings-gameplay-group');const ids=x=>[...x.querySelectorAll('.setting-row')].map(r=>r.id);if(ids(a).join(',')!=='setting-language-row,setting-theme-row,setting-orientation-row')throw Error('screen settings order');if(ids(b).join(',')!=='setting-bot-row,setting-camera-row,setting-quality-row,setting-hologram-row,setting-effects-row')throw Error('game settings order');});
 test('deck and character tiles are driven by theme surface variables, not teal literals',()=>{const css=[...document.styleSheets].flatMap(sh=>{try{return [...sh.cssRules].map(r=>r.cssText)}catch{return []}}).join('\n');if(!css.includes('--surface-card')||!css.includes('#app .deck-tile'))throw Error('theme contract missing');});
 test('41 character-deck tiles and section borders follow Dark and AMOLED tokens',()=>{const prior=settings.theme;try{for(const theme of ['dark','amoled']){settings.theme=theme;applySettings();const tile=$('preset-deck-grid').querySelector('.deck-tile'),section=$('preset-deck-grid').closest('.preset-section');if($('preset-deck-grid').querySelectorAll('.deck-tile').length!==41)throw Error('character template count');const tileBg=getComputedStyle(tile).backgroundColor,edge=getComputedStyle(section).borderTopColor;const expected=theme==='amoled'?'rgb(5, 5, 5)':'rgb(23, 25, 27)',border=theme==='amoled'?'rgb(41, 41, 41)':'rgb(58, 64, 69)';if(tileBg!==expected||edge!==border)throw Error(`${theme} deck theme mismatch ${tileBg} ${edge}`);}}finally{settings.theme=prior;applySettings();}});
 test('filter drawer and portalled dropdowns use the selected theme, without teal or blue gradients',()=>{const prior=settings.theme,probe=document.createElement('div');probe.className='custom-select-menu';probe.textContent='Theme QA';probe.hidden=false;document.body.appendChild(probe);try{for(const theme of ['dark','amoled']){settings.theme=theme;applySettings();const menu=getComputedStyle(probe),drawer=getComputedStyle($('catalog-filter-drawer'));if(menu.backgroundImage!=='none')throw Error(`${theme} menu retained gradient`);if(theme==='amoled'&&menu.backgroundColor!=='rgb(0, 0, 0)')throw Error('AMOLED dropdown is not black');if(theme==='dark'&&menu.backgroundColor!=='rgb(20, 22, 24)')throw Error('dark dropdown is not graphite');const db=drawer.backgroundColor;if(theme==='amoled'&&db!=='rgb(5, 5, 5)'&&db!=='rgb(0, 0, 0)')throw Error('AMOLED filter drawer');}}finally{probe.remove();settings.theme=prior;applySettings();}});
 test('duel arena and facedown piles follow the chosen neutral theme',()=>{const prior=settings.theme;try{for(const theme of ['dark','amoled']){settings.theme=theme;applySettings();const mat=getComputedStyle($('arena-mat')),pile=$('arena-mat').querySelector('.corner-pile');const bg=mat.backgroundColor;if(theme==='amoled'&&bg!=='rgb(0, 0, 0)')throw Error('AMOLED arena is not black');if(theme==='dark'&&bg!=='rgb(16, 18, 20)')throw Error('dark arena is not graphite');if(pile&&!getComputedStyle(pile).backgroundImage.includes('repeating-conic-gradient'))throw Error('facedown pile must use the local spiral card-back pattern');}}finally{settings.theme=prior;applySettings();}});
 test('settings and in-duel switches share identical on and off colors plus geometry',()=>{const a=$('settings-screen').querySelector('[data-setting-toggle="effects"]'),b=$('game-settings-overlay').querySelector('[data-game-toggle="effects"]');for(const el of [a,b])el.classList.remove('on');const measure=e=>{const s=getComputedStyle(e),track=getComputedStyle(e,'::before'),knob=getComputedStyle(e,'::after');return [s.width,s.height,track.backgroundColor,knob.left,knob.right,knob.backgroundColor].join('|')};const offA=measure(a),offB=measure(b);for(const el of [a,b])el.classList.add('on');const onA=measure(a),onB=measure(b);syncSettingControls();if(offA!==offB||onA!==onB||offA===onA||!offA.includes('rgb(48, 55, 61)')||!onA.includes('rgb(244, 246, 247)'))throw Error('switches differ or state colors are incorrect');});
 test('deck import action is circular and visible; new-deck action is white',()=>{const previous=currentScreen;showScreen('decks',false);const b=$('add-deck-open'),r=b.getBoundingClientRect(),style=getComputedStyle(b),create=getComputedStyle($('new-deck'));if(style.borderRadius!=='50%'||r.top<0||r.height<44)throw Error(`import button geometry ${style.borderRadius} ${r.top}`);if(create.backgroundColor!=='rgb(255, 255, 255)')throw Error('new deck button is not pure white');showScreen(previous,false);});
 test('phase advance control is centred inside the duel mat and advances the phase',()=>{const previous=currentScreen,wasStarted=duelStarted,oldPhase=phase;duelStarted=true;showScreen('duel',false);const orb=$('context-orb'),strip=document.querySelector('#duel-screen .arena-mat .center-strip');try{if(!strip||orb.parentElement!==strip)throw Error('phase control is outside the centre strip');const r=orb.getBoundingClientRect(),b=strip.getBoundingClientRect();if(!r.width||Math.abs((r.left+r.width/2)-(b.left+b.width/2))>4||Math.abs((r.top+r.height/2)-(b.top+b.height/2))>4)throw Error('phase control is not centred in the mat strip');phase='DRAW';advancePhase();if(phase!=='STANDBY')throw Error('phase did not advance');}finally{phase=oldPhase;showScreen(previous,false);duelStarted=wasStarted;renderDuel();}});
 test('settings appearance is applied to all renderer layers',()=>{applySettings();if(!$('app').dataset.theme||!$('app').dataset.effects||!$('app').dataset.holo)throw Error('theme/effects state missing');});

 test('create-deck dialog follows both root themes and uses no legacy blue gradient',()=>{const prior=settings.theme;try{openCreateDeck();for(const theme of ['dark','amoled']){settings.theme=theme;applySettings();const card=getComputedStyle($('modal-backdrop').querySelector('.modal-card'));const expected=theme==='amoled'?'rgb(0, 0, 0)':'rgb(20, 22, 24)';if(card.backgroundColor!==expected||card.backgroundImage!=='none')throw Error(theme+' create dialog palette '+card.backgroundColor);}closeModal();}finally{settings.theme=prior;applySettings();}});
 test('card action sheet uses theme tokens and player HUD is hidden while card overlays are open',()=>{const previous=settings.theme;try{for(const theme of ['dark','amoled']){settings.theme=theme;applySettings();const sheet=$('action-overlay').querySelector('.sheet');const bg=getComputedStyle(sheet).backgroundColor;const expected=theme==='amoled'?'rgb(0, 0, 0)':'rgb(20, 22, 24)';if(bg!==expected)throw Error(theme+' action sheet palette '+bg);}if(!$('detail-overlay').querySelector('.detail-panel'))throw Error('detail panel missing');}finally{settings.theme=previous;applySettings();}});
 test('player avatar resolves from character metadata on custom mixed deck copies',()=>{const source=decks.find(d=>d.avatarCharacterId!==undefined&&d.avatarCharacterId!==null);if(!source)return;const character=deckAvatarCharacter(source);if(!character)throw Error('source character image identity missing');const copy={...source,id:'mixed-test-copy',name:'Mixed custom deck',main:[...(source.main||[])],extra:[...(source.extra||[])],side:[...(source.side||[])]};decks.push(copy);const active=activeDeckId;setActiveDeck(copy.id);if($('you-avatar').dataset.characterId!==String(character.id))throw Error('mixed deck lost selected character avatar');decks.splice(decks.indexOf(copy),1);setActiveDeck(active);});
 test('life point selector always contains usable 4000 and 8000 choices above start duel',()=>{const choices=[...document.querySelectorAll('#setup-screen [data-lp]')];if(choices.length!==2||choices.map(x=>x.dataset.lp).sort().join(',')!=='4000,8000')throw Error('life choices');const panel=$('setup-screen').querySelector('.lp-panel'),start=$('start-duel');if(!panel||!start)throw Error('life panel or start button missing');const relation=panel.compareDocumentPosition(start);if(!(relation&Node.DOCUMENT_POSITION_FOLLOWING))throw Error('start action must follow life points');});
 test('setup dice and opponent rail do not collapse into each other in compact landscape',()=>{const row=$('setup-screen').querySelector('.opponent-row'),dice=$('random-opponent'),track=$('character-track');const old=Object.assign({},settings);const rowStyle=getComputedStyle(row),diceStyle=getComputedStyle(dice),trackStyle=getComputedStyle(track);if(parseFloat(rowStyle.minHeight)<96||parseFloat(diceStyle.height)<80||parseFloat(trackStyle.height)<96)throw Error('opponent row compressed');});
 test('language switch does not rebuild all closed dropdown option menus',()=>{if(typeof window.MTGExtendedLocalization?.apply!=='function')throw Error('localized apply missing');const before=document.querySelectorAll('.custom-select-menu:not([hidden])').length;window.MTGExtendedLocalization.apply();const after=document.querySelectorAll('.custom-select-menu:not([hidden])').length;if(before!==after)throw Error('language update changed open dropdown state');});

 test('exit flow exposes continue and finish actions',()=>{if(!$('continue-duel')||!$('finish-duel'))throw Error('exit actions');});

 test('camera angle choices and renderer use the same 25-degree angle',()=>{const values=[...$('setting-camera').options].map(o=>Number(o.value));if(values.join(',')!=='20,25,30,35,45,60')throw Error('camera options');if(![20,25,30,35,45,60].includes(Number(settings.camera)))throw Error('camera migration');if(Number(getComputedStyle(document.documentElement).getPropertyValue('--board-angle').replace('deg',''))!==Number(settings.camera))throw Error('camera variable mismatch');});
 test('opponent hand renders five decorative face-down cards',()=>{renderOpponentHand();const root=$('opponent-hand-row');if(!root||root.children.length!==5)throw Error('opponent hand count');if([...root.children].some(x=>x.tagName==='BUTTON'))throw Error('opponent hand cards must not intercept taps');});
 test('phase switch stays in the mat centre and advances the phase',()=>{const button=$('context-orb'),strip=document.querySelector('#duel-screen .arena-mat .center-strip'),old=phase;if(!strip||button.parentElement!==strip)throw Error('phase button moved outside the mat centre');try{phase='DRAW';advancePhase();if(phase!=='STANDBY')throw Error('phase did not advance');}finally{phase=old;renderDuel();}});
 test('setup life-point panel precedes a short start button in a vertical layout',()=>{const root=$('setup-screen').querySelector('.setup-bottom'),life=root.querySelector('.lp-panel'),start=$('start-duel'),style=getComputedStyle(root);if(style.display!=='flex'||style.flexDirection!=='column')throw Error('setup layout is not a vertical stack');if(!(life.compareDocumentPosition(start)&Node.DOCUMENT_POSITION_FOLLOWING))throw Error('start action does not follow LP choices');if(parseFloat(getComputedStyle(start).height)>42)throw Error('start button is too tall');});
 test('theme controls and opponent HUD use neutral dark and AMOLED surfaces',()=>{const previous=settings.theme;const selectors=['#decks-screen .deck-library-head [data-back]','#deck-detail-screen [data-back]','#setup-screen [data-back]','#decks-screen .delete-decks-icon','#duel-screen .duel-top .player-hud.opponent'];const elements=selectors.map(selector=>document.querySelector(selector));if(elements.some(el=>!el))throw Error('missing theme control');const transitions=elements.map(el=>({value:el.style.getPropertyValue('transition'),priority:el.style.getPropertyPriority('transition')}));try{elements.forEach(el=>el.style.setProperty('transition','none','important'));for(const theme of ['dark','amoled']){settings.theme=theme;applySettings();for(let i=0;i<selectors.length;i++){const expected=theme==='dark'?'rgb(27, 30, 33)':i===3?'rgb(9, 9, 9)':'rgb(5, 5, 5)';const actual=getComputedStyle(elements[i]).backgroundColor;if(actual!==expected){
 const el=elements[i],matched=[];
 const inspect=(rules,chain=[],file='')=>{for(const rule of rules){const name=rule.name||rule.conditionText||'';const next=[...chain,name].filter(Boolean);if(rule.selectorText){const matches=rule.selectorText.split(',').map(v=>v.trim()).filter(v=>{try{return el.matches(v);}catch(_){return false;}});if(matches.length){const bg=rule.style?.getPropertyValue('background'),bgc=rule.style?.getPropertyValue('background-color'),bgi=rule.style?.getPropertyValue('background-image');if(bg||bgc||bgi)matched.push({file,chain:next,matches,bg,bgc,bgi,bgPriority:rule.style.getPropertyPriority('background'),bgcPriority:rule.style.getPropertyPriority('background-color')});}}if(rule.cssRules)inspect(rule.cssRules,next,file);}};
 for(const sheet of document.styleSheets){try{inspect(sheet.cssRules,[],sheet.ownerNode?.dataset?.file||'inline-style');}catch(_){}}
 const style=getComputedStyle(el);
 throw Error('wrong '+theme+' background: '+selectors[i]+' got '+actual+'; style='+style.background+'; transition='+style.transition+'; animation='+style.animation+'; vars='+(style.getPropertyValue('--surface-2')||'')+'; rules='+JSON.stringify(matched));
}}if(getComputedStyle($('new-deck')).backgroundColor!=='rgb(255, 255, 255)')throw Error(theme+' new-deck primary action is not white');}}finally{elements.forEach((el,i)=>{const original=transitions[i];if(original.value)el.style.setProperty('transition',original.value,original.priority);else el.style.removeProperty('transition');});settings.theme=previous;applySettings();}});
 test('gear is visually bare and dice capsule background is gone',()=>{const gear=$('open-game-settings'),dice=$('random-opponent');if(getComputedStyle(gear).backgroundImage!=='none'||getComputedStyle(gear).boxShadow!=='none')throw Error('gear backdrop remains');if(getComputedStyle(dice).backgroundImage!=='none'||getComputedStyle(dice).backgroundColor!=='rgba(0, 0, 0, 0)')throw Error('dice backdrop remains');});
 test('setting switches and music buttons use compact visible dimensions with accessible hit targets',()=>{for(const el of document.querySelectorAll('#settings-screen button.toggle,#game-settings-overlay button.toggle')){const box=getComputedStyle(el),track=getComputedStyle(el,'::before'),knob=getComputedStyle(el,'::after');if(parseFloat(box.width)<44||parseFloat(box.height)<44)throw Error('toggle hit target below 44px: '+(el.id||el.dataset.settingToggle||el.dataset.gameToggle)+' css='+box.width+'x'+box.height);if(parseFloat(track.width)>44||parseFloat(track.height)>26)throw Error('toggle visible track exceeds compact size');if(parseFloat(knob.width)>18||parseFloat(knob.height)>18)throw Error('toggle knob exceeds compact size');}for(const el of document.querySelectorAll('#settings-screen .music-play-toggle,#game-settings-overlay .music-play-toggle'))if(parseFloat(getComputedStyle(el).height)>42)throw Error('music button exceeds compact size');});
 // Restore the player's data and the screen that was open before running diagnostics.
 decks.splice(0,decks.length,...initial.decks);customCharacterDecks.splice(0,customCharacterDecks.length,...initial.customCharacterDecks);activeDeckId=initial.activeDeckId;selectedOpponent=initial.selectedOpponent;selectedLP=initial.selectedLP;Object.assign(settings,initial.settings);activeFilter=initial.filters[0];activeSubfilter=initial.filters[1];activeAddTarget=initial.addTarget;routeStack.splice(0,routeStack.length,...initial.route);saveState();renderDeckSelectors();renderDeckList();renderDeckDetail();renderCharacters();syncSettingControls();showScreen(initial.screen,false);
 const output=document.createElement('pre');output.id='selftest-results';output.style.cssText='position:fixed;z-index:var(--z-debug);left:8px;bottom:8px;max-width:90vw;max-height:36vh;overflow:auto;background:#101820;color:#fff;border:1px solid #fff5;border-radius:9px;padding:10px;font:11px monospace;direction:ltr;white-space:pre-wrap';const passed=result.filter(x=>x.ok).length;output.textContent=`MTG ENDLESS UI TEST: ${passed}/${result.length} passed\n`+result.map(x=>(x.ok?'PASS ':'FAIL ')+x.name+(x.error?' — '+x.error:'')).join('\n');document.body.appendChild(output);document.documentElement.dataset.selftest=passed===result.length?'pass':'fail';return result;
}
if(new URLSearchParams(location.search).has('selftest'))setTimeout(runSelfTests,1000);
