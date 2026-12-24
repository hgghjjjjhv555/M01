
// Device back: close overlay first, confirm before leaving a duel, then sync the route stack
const OVERLAYS=['exit-confirm-overlay','game-settings-overlay','modal-backdrop','action-overlay','detail-overlay'];
addEventListener('popstate',e=>{const stay=()=>history.pushState({screen:currentScreen},'','#'+currentScreen);
if(OVERLAYS.some(i=>$(i)?.classList.contains('open'))){goBack();stay();return;}
if(currentScreen==='duel'&&duelStarted){stay();$('exit-confirm-overlay').classList.add('open');return;}
const name=e.state?.screen||'home';if(name==='duel'&&!duelStarted){routeStack=['home'];showScreen('home',false);history.replaceState({screen:'home'},'','#home');return;}
const i=routeStack.lastIndexOf(name);routeStack=i<0?[...routeStack,name]:routeStack.slice(0,i+1);showScreen(name,false);});
if(!history.state)history.replaceState({screen:currentScreen},'',location.hash||'#home');
