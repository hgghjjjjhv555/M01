
(()=>{const shell=document.querySelector('.duel-shell'),stage=shell.querySelector('.board-stage'),mat=$('arena-mat'),orb=$('context-orb'),app=$('app');
const cardBackImageUrl='https://i.ebayimg.com/images/g/BGkAAOSw4y1lt8rR/s-l1200.jpg';
mat.querySelectorAll('.corner-pile').forEach(pile=>{
 const image=document.createElement('img');
 image.className='card-back-image';
 image.alt='';
 image.setAttribute('aria-hidden','true');
 image.addEventListener('load',()=>pile.classList.add('card-back-loaded'),{once:true});
 image.addEventListener('error',()=>{pile.classList.remove('card-back-loaded');pile.classList.add('card-back-fallback');},{once:true});
 image.src=cardBackImageUrl;
 pile.prepend(image);
});
/* The phase control stays inside .center-strip at the centre of the mat. */
const bg=stage.insertBefore(document.createElement('canvas'),mat),mc=mat.insertBefore(document.createElement('canvas'),mat.firstChild);
function ctx(c){const w=Math.max(1,c.clientWidth),h=Math.max(1,c.clientHeight),cap=w<700?1.5:2,d=settings.quality==='low'?1:settings.quality==='medium'?1.25:Math.min(devicePixelRatio||1,cap),pw=Math.max(1,Math.round(w*d)),ph=Math.max(1,Math.round(h*d));if(c.width!==pw)c.width=pw;if(c.height!==ph)c.height=ph;const x=c.getContext('2d',{alpha:false});x.setTransform(d,0,0,d,0,0);return[x,w,h]}
const grad=(x,y0,y1,...c)=>{const g=x.createLinearGradient(0,y0,0,y1);c.forEach((v,i)=>g.addColorStop(i/(c.length-1),v));return g};
const poly=(x,p,f)=>{x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fillStyle=f;x.fill()};
function paint(){if(!shell.clientWidth||!shell.offsetParent)return;syncTallClass();
const amoled=app.dataset.theme==='amoled';
const palette=amoled?{bg:['#000000','#000000','#000000'],grid:'#ffffff0a',mat:['#050505','#020202','#000000'],frame:'#55595d',frameSoft:'#25282b',line:'#777d82',zoneOwn:'#25292d88',zoneOpp:'#171a1d88',glow:'#ffffff10'}:{bg:['#16191c','#0d0f11','#08090a'],grid:'#ffffff10',mat:['#222629','#141719','#0b0d0f'],frame:'#858c92',frameSoft:'#41474c',line:'#aab0b5',zoneOwn:'#292e3288',zoneOpp:'#1d212588',glow:'#ffffff16'};
let[x,w,h]=ctx(bg);x.fillStyle=grad(x,0,h,...palette.bg);x.fillRect(0,0,w,h);
x.strokeStyle=palette.grid;for(let i=-8;i<=8;i++){x.beginPath();x.moveTo(w/2+i*18,0);x.lineTo(w/2+i*w/8,h);x.stroke()}
const side=(w-mat.offsetWidth)/2;
if(side>46)for(const sx of[side/2,w-side/2]){const u=Math.min(side*.3,h*.09),y=h*.52;
poly(x,[[sx-u,y],[sx,y-u*.45],[sx+u,y],[sx,y+u*.45]],palette.frameSoft);poly(x,[[sx-u,y],[sx,y+u*.45],[sx,y+u*.8],[sx-u,y+u*.35]],'#090a0b');poly(x,[[sx+u,y],[sx,y+u*.45],[sx,y+u*.8],[sx+u,y+u*.35]],'#050606');
x.shadowColor=palette.line;x.shadowBlur=amoled?0:10;poly(x,[[sx,y-u*2.1],[sx+u*.42,y-u*.8],[sx,y],[sx-u*.42,y-u*.8]],palette.line);x.shadowBlur=0;poly(x,[[sx,y-u*2.1],[sx,y],[sx-u*.42,y-u*.8]],'#ffffff22')}
[x,w,h]=ctx(mc);x.fillStyle=grad(x,0,h,...palette.mat);x.fillRect(0,0,w,h);
if(settings.effects){for(let i=0;i<w*h/520;i++){x.fillStyle=i%2?'#ffffff08':'#00000024';x.fillRect((i*73.7)%w,(i*i*.37+i*19.3)%h,1,1)}}
x.strokeStyle=palette.frame;x.lineWidth=3;x.strokeRect(2,2,w-4,h-4);x.lineWidth=1;x.strokeStyle=palette.frameSoft;x.strokeRect(7,7,w-14,h-14);
const cy=h/2;x.strokeStyle=palette.frameSoft;x.lineWidth=1;x.setLineDash([8,8]);x.beginPath();x.moveTo(12,cy);x.lineTo(w-12,cy);x.stroke();x.setLineDash([]);
for(const z of mat.querySelectorAll('.zone,.pile-btn')){const l=z.offsetLeft+1,t=z.offsetTop+1,a=z.offsetWidth-2,b=z.offsetHeight-2,own=t>cy,c=palette.line;
x.beginPath();x.roundRect(l,t,a,b,6);x.fillStyle=grad(x,t,t+b,'#000a',own?palette.zoneOwn:palette.zoneOpp);x.fill();x.strokeStyle=c+'66';x.stroke();
x.strokeStyle=c;x.lineWidth=2;const k=Math.min(a,b)*.18;for(const[px,py,dx,dy]of[[l,t,1,1],[l+a,t,-1,1],[l,t+b,1,-1],[l+a,t+b,-1,-1]]){x.beginPath();x.moveTo(px+dx*k,py);x.lineTo(px,py);x.lineTo(px,py+dy*k);x.stroke()}x.lineWidth=1}
if(settings.hologram&&settings.effects){const g=x.createLinearGradient(0,0,w,h);g.addColorStop(.35,'#fff0');g.addColorStop(.5,palette.glow);g.addColorStop(.65,'#fff0');x.fillStyle=g;x.fillRect(0,0,w,h)}
/* Its position is now controlled by the mat grid. */}
let q=0,boardObserved=false;
function syncTallClass(target=app.dataset.layoutOrientation){
  const portrait=target==='portrait'?true:target==='landscape'?false:shell.clientHeight>shell.clientWidth;
  shell.classList.toggle('tall',portrait);
}
const later=()=>{if(document.hidden||currentScreen!=='duel')return;cancelAnimationFrame(q);q=requestAnimationFrame(paint)};
window.addEventListener('mtg:themechange',later,{passive:true});
window.addEventListener('mtg:orientation-layout',event=>{syncTallClass(event.detail?.target);later();},{passive:true});
syncTallClass();
const resizeObserver=new ResizeObserver(later);
function setBoardObserved(active){if(active&&!boardObserved){resizeObserver.observe(shell);boardObserved=true;later();}else if(!active&&boardObserved){resizeObserver.unobserve(shell);boardObserved=false;cancelAnimationFrame(q);q=0;}}
setBoardObserved(currentScreen==='duel');
const N={DRAW:['سحب',8],STANDBY:['استعداد',16],MAIN1:['رئيسية 1',37],BATTLE:['هجوم',55],MAIN2:['رئيسية 2',78],END:['إنهاء',100]};
renderContextOrb=()=>{const[label,p]=N[phase]||N.MAIN1,keys=Object.keys(N),next=N[keys[(keys.indexOf(phase)+1)%keys.length]]?.[0]||'سحب';$('context-orb-label').textContent=label;orb.style.setProperty('--p',p+'%');orb.title='المرحلة الحالية: '+label+' — التالية: '+next;orb.setAttribute('aria-label','المرحلة الحالية '+label+'؛ اضغط للانتقال إلى '+next);later()};
let ac,musicTimer=0,musicStep=0,musicBus=null,sfxBus=null;
const audio=()=>{if(ac&&ac.state!=='closed')return ac;const AudioContextClass=window.AudioContext||window.webkitAudioContext;if(!AudioContextClass)return null;try{ac=new AudioContextClass();musicBus=ac.createGain();sfxBus=ac.createGain();musicBus.connect(ac.destination);sfxBus.connect(ac.destination);musicBus.gain.value=0;sfxBus.gain.value=settings.sound?1:0;ac.addEventListener('statechange',()=>{if(ac?.state==='running')sync();else stopMusic();});return ac;}catch(_){ac=null;musicBus=null;sfxBus=null;return null;}};
function updateAudioGains(){if(!ac||ac.state==='closed')return;const now=ac.currentTime;musicBus?.gain.setTargetAtTime(settings.music?Math.max(0,Math.min(1,Number(settings.musicVolume??35)/100)):0,now,.10);sfxBus?.gain.setTargetAtTime(settings.sound?1:0,now,.035);}
function tone(f,d,v,channel='sfx'){const context=audio();if(!context||context.state==='closed')return;const bus=channel==='music'?musicBus:sfxBus;if(!bus)return;try{const o=context.createOscillator(),g=context.createGain();o.type=channel==='music'?'sine':'triangle';o.frequency.setValueAtTime(f,context.currentTime);g.gain.setValueAtTime(Math.max(.0001,v),context.currentTime);g.gain.exponentialRampToValueAtTime(.0001,context.currentTime+Math.max(.04,d));o.connect(g);g.connect(bus);o.onended=()=>{o.disconnect();g.disconnect();};o.start();o.stop(context.currentTime+Math.max(.04,d));}catch(_){/* Optional sound must never interrupt input. */}}
const musicNotes=[220,261.63,329.63,293.66,246.94,293.66,349.23,293.66,196,246.94,293.66,261.63,220,261.63,329.63,246.94];
function playMusicNote(){if(!settings.music||Number(settings.musicVolume)<=0||document.hidden)return;const note=musicNotes[musicStep%musicNotes.length];tone(note,.54,.075,'music');if(musicStep%4===0)tone(note/2,1.05,.026,'music');musicStep++;}
function stopMusic(){if(musicTimer){clearInterval(musicTimer);musicTimer=0;}musicStep=0;}
function sync(){const enabled=!!settings.music&&Number(settings.musicVolume)>0&&!document.hidden&&ac?.state==='running';if(enabled&&!musicTimer){musicStep=0;playMusicNote();musicTimer=setInterval(playMusicNote,560);}else if(!enabled)stopMusic();updateAudioGains();}
function activateAudioFromGesture(){if(!settings.sound&&!settings.music)return;const context=audio();if(!context)return;if(context.state==='suspended')context.resume().then(sync).catch(()=>{});else sync();}
document.addEventListener('pointerdown',activateAudioFromGesture,{capture:true,passive:true});document.addEventListener('keydown',activateAudioFromGesture,true);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopMusic();if(ac?.state==='running')ac.suspend().catch(()=>{});cancelAnimationFrame(q);q=0;}else{later();sync();}});
window.addEventListener('mtg:screenchange',e=>{const active=e.detail?.screen==='duel';setBoardObserved(active);if(active)later();sync();});
window.addEventListener('pagehide',()=>{stopMusic();cancelAnimationFrame(q);q=0;resizeObserver.disconnect();boardObserved=false;if(ac&&ac.state!=='closed')ac.close().catch(()=>{});});
window.addEventListener('pageshow',()=>{if(ac?.state==='closed'){ac=null;musicBus=null;sfxBus=null;}setBoardObserved(currentScreen==='duel');sync();});
window.MTGAudio=Object.freeze({sync,setVolume:()=>{updateAudioGains();if(Number(settings.musicVolume)<=0)stopMusic();else sync();},getState:()=>({contextState:ac?.state||'uninitialized',musicActive:!!musicTimer,musicEnabled:!!settings.music,volume:Number(settings.musicVolume??35),musicGainTarget:settings.music?Math.max(0,Math.min(1,Number(settings.musicVolume??35)/100)):0,soundEnabled:!!settings.sound})});
orb.addEventListener('click',()=>{if(settings.sound)tone(660,.18,.08);if(settings.effects&&!matchMedia('(prefers-reduced-motion:reduce)').matches)mat.animate([{opacity:1},{opacity:.86,offset:.35},{opacity:1}],450)});
const ap=applySettings;applySettings=()=>{ap();sync()};
const av=shell.querySelector('.own-hud .player-avatar');
let pic;try{pic=localStorage.getItem('mtg-avatar')}catch{}
const refreshPlayerAvatar=()=>window.dispatchEvent(new Event('mtg:player-avatar-change'));if(pic)refreshPlayerAvatar();av.style.backgroundImage='none';av.title='اضغط لوضع صورتك';av.setAttribute('role','button');av.tabIndex=0;
const file=Object.assign(document.createElement('input'),{type:'file',accept:'image/*',hidden:true,tabIndex:-1,'aria-hidden':'true'});document.body.appendChild(file);
av.onclick=()=>file.click();av.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();file.click();}};
file.onchange=async()=>{const selected=file.files?.[0];if(!selected)return;let bitmap;try{bitmap=await createImageBitmap(selected);const canvas=Object.assign(document.createElement('canvas'),{width:128,height:128}),context=canvas.getContext('2d');if(!context)throw new Error('Canvas unavailable');const size=Math.min(bitmap.width,bitmap.height);context.drawImage(bitmap,(bitmap.width-size)/2,(bitmap.height-size)/2,size,size,0,0,128,128);const url=canvas.toDataURL('image/jpeg',.85);try{localStorage.setItem('mtg-avatar',url)}catch{}refreshPlayerAvatar();}catch(_){/* An unavailable image decoder must not break the duel screen. */}finally{bitmap?.close?.();file.value='';}};
applySettings();})();
