'use strict';
// Public application namespace. These classic scripts also work when opened from disk.
const EV = {};
(() => {
const icons = {
  heart:'<path d="M20 5c-2.2-2.1-5.6-1.8-8 1-2.4-2.8-5.8-3.1-8-1-3.3 3.2-1.8 7.4 1.4 10.4L12 21l6.6-5.6C21.8 12.4 23.3 8.2 20 5Z"/>',
  compass:'<circle cx="12" cy="12" r="10"/><path d="m17 7-3.1 6.9L7 17l3.1-6.9L17 7Z"/><circle cx="12" cy="12" r=".6"/>',
  pin:'<path d="M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
  play:'<path d="m7 4 13 8-13 8Z" fill="currentColor" stroke-width="1"/>',
  sound:'<path d="M3 9h4l5-5v16l-5-5H3V9Zm13-1q4 4 0 8m3-11q6 7 0 14"/>',
  mute:'<path d="M2 9h4l5-5v16l-5-5H2V9Zm14 1 5 5m0-5-5 5"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>'
};
function icon(name,size=21){return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65">${icons[name]}</svg>`}
Object.assign(icons,{
  map:'<path d="m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3zM8 3v15m8-12v15"/>',
  globe:'<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/>',
  plus:'<path d="M4 12h16M12 4v16"/>',
  minus:'<path d="M4 12h16"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  bag:'<path d="M4 8h16l1 13H3L4 8ZM8 10V6a4 4 0 0 1 8 0v4"/>',
  book:'<path d="M12 5q-4-3-10-1v15q6-2 10 1 4-3 10-1V4q-6-2-10 1Zm0 0v15"/>',
  up:'<path d="m6 15 6-6 6 6"/>',
  left:'<path d="m15 5-7 7 7 7"/>',
  right:'<path d="m9 5 7 7-7 7"/>',
  arrow:'<path d="M3 12h18m-7-7 7 7-7 7"/>',
  back:'<path d="M21 12H3m7-7-7 7 7 7"/>',
  full:'<path d="M9 3H3v6m12-6h6v6m0 6v6h-6M3 15v6h6"/>',
  focus:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
  search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  film:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m10 9 5 3-5 3z"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  landscape:'<path d="M2 20 9 6l5 10 3-7 5 11H2Zm4-8 3 1 2-2"/><circle cx="15" cy="5" r="2"/>',
  cube:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/>',
  settings:'<path d="M3 7h3m6 0h9M3 17h9m6 0h3"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>',
  home:'<path d="M2 11 12 2l10 9m-17-2v12h5v-7h4v7h5V9"/>',
  info:'<circle cx="12" cy="12" r="10"/><path d="M12 11v6m0-10v.2" stroke-width="2"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M3 15v6h18v-6"/>',
  camera:'<path d="M2 8h5l2-4h6l2 4h5v12H2z"/><circle cx="12" cy="13" r="4"/>',
  check:'<path d="m3 13 6 6L21 5"/>',
  pen:'<path d="m3 16 13-13 5 5L8 21H3zM13 6l5 5"/>',
  feather:'<path d="M3 21 15 9M6 18v-6l8-8a4.3 4.3 0 0 1 6 6l-3 3h-5l2 2-3 3H6Z"/>',
  lock:'<rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 1 1 10 0v3m-5 5v2"/>',
  leaf:'<path d="M5 19C-4 5 14 7 20 3c2 13-4 19-15 16Zm-2 3 11-11"/>',
  plane:'<path d="m3 10 18-7-8 18-2-8zM21 3 11 13"/>',
  list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5"/>',
  reset:'<path d="M4 5v6h6M4 11a8.4 8.4 0 1 1 1 6"/>',
  paw:'<g fill="currentColor" stroke="none"><ellipse cx="8" cy="6" rx="2.3" ry="3.3"/><ellipse cx="16" cy="6" rx="2.3" ry="3.3"/><ellipse cx="3" cy="11" rx="2.2" ry="3"/><ellipse cx="21" cy="11" rx="2.2" ry="3"/><path d="M12 11c-4 0-9 7-7 9 2 2 5 0 7 0s5 2 7 0c2-2-3-9-7-9Z"/></g>'
});
const $=(selector,root=document)=>root.querySelector(selector);
const $$=(selector,root=document)=>[...root.querySelectorAll(selector)];
const main=$('#main'), dialog=$('#sheet');
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const circle=(name,label,attrs='')=>`<button type="button" class="circle" aria-label="${escape(label)}" title="${escape(label)}" ${attrs}>${icon(name)}</button>`;
let alarm,noticeFrame=0;
const notice=$('#notice');
// A temporary status must never block the next keyboard target.
function positionNotice(){
   noticeFrame=0;
   if(!notice.textContent)return;
   const el=document.activeElement;
   const r=el?.getBoundingClientRect();
   const height=notice.offsetHeight+30;
   const overlap=r&&el!==document.body&&el!==main&&r.top>height&&r.bottom+height>innerHeight;
   notice.classList.toggle('notice-above',!!overlap);
}
function followFocus(){
   if(notice.textContent&&!noticeFrame)noticeFrame=requestAnimationFrame(positionNotice);
}
document.addEventListener('focusin',followFocus);
window.addEventListener('resize',followFocus);
window.addEventListener('scroll',followFocus,{passive:true});
function notify(message){
 clearTimeout(alarm);
 notice.textContent=message;positionNotice();
 alarm=setTimeout(()=>$('#notice').textContent='',5000);
}
function sheet(title,body,style=''){
 dialog.className=style;
 dialog.innerHTML=`<div class="sheet-title"><h2 id="sheet-title">${escape(title)}</h2>${circle('close','Close','data-close')}</div>${body}`;
 dialog.scrollTop=0;
 if(!dialog.open) dialog.showModal();
 const first=$('[autofocus]',dialog)||$('[data-close]',dialog);
 first?.focus({preventScroll:true});
 return dialog;
}
// Native modal dialogs make the page inert, but Chrome can still tab into
// browser controls. Resolve the endpoints on each keypress as results change.
dialog.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!e.isComposing&&e.target.type==='search'){
   e.preventDefault();
   dialog.close();
   return;
 }
 if(e.key!=='Tab'||e.altKey||e.ctrlKey||e.metaKey)return;
 const items=$$('a[href],button,input,textarea,select,summary,[tabindex]',dialog)
   .filter(el=>el.tabIndex>=0&&!el.matches(':disabled')&&!el.closest('[inert]')&&el.getClientRects().length&&getComputedStyle(el).visibility==='visible');
 // A native radio group contributes exactly one Tab stop. Recheck the
 // selected option every time because the final search row can disappear.
 const stops=items.filter(el=>el.type!=='radio'||!el.name||el.checked||
    (!items.some(other=>other.type==='radio'&&other.name===el.name&&other.checked)&&
     el===items.find(other=>other.type==='radio'&&other.name===el.name)));
 const first=stops[0],last=stops.at(-1);
 if(!first)return;
 if(!dialog.contains(document.activeElement)||document.activeElement===dialog||document.activeElement===(e.shiftKey?first:last)){
   e.preventDefault();
   (e.shiftKey?last:first).focus();
 }
});
// Release private previews and handlers when the shared sheet closes.
// A new dialog may already be open by the time a close event arrives.
dialog.addEventListener('close',()=>{
 if(!dialog.open)dialog.replaceChildren();
});
// Close, the backdrop and Escape all leave one level of a nested
// dialog. A deliberate site link leaves the entire dialog.
function dismiss(){
 if(dialog.dispatchEvent(new Event('cancel',{cancelable:true})))dialog.close();
}
dialog.addEventListener('click',e=>{
 if(e.target.closest('a[href^="#"]'))return dialog.close();
 if(e.target.closest('[data-close]'))return dismiss();
 if(e.target===dialog){
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();
 }
});
$('.skip').onclick=e=>{e.preventDefault();main.focus();};
const loads=new Map();
function load(file){
 if(!loads.has(file))loads.set(file,new Promise((resolve,reject)=>{
   const s=document.createElement('script');
   s.onload=resolve;
   s.onerror=()=>{loads.delete(file);reject(Error('Unable to load local resource'))};
   s.src=file;
   document.head.append(s);
 }));
 return loads.get(file);
}
const system=matchMedia('(prefers-reduced-motion: reduce)');
const prefsKey='ev39.preferences';
let prefs={};
try{
 const saved=JSON.parse(localStorage.getItem(prefsKey)||'{}');
 if(saved&&typeof saved==='object'&&!Array.isArray(saved))prefs=saved;
}catch{}
const still=()=>system.matches||Boolean(prefs.still);
const quiet=()=>Boolean(prefs.quiet);
const lightChoices=[
 ['bay','Bay dawn'],['dawn','Dawn'],['sunrise','Sunrise'],['morning','Morning'],['day','Daylight'],
 ['afternoon','Afternoon'],['evening','Evening'],['sunset','Sunset'],['moon','Moonlight']
];
const daylight=()=>lightChoices.find(([v])=>v===prefs.daylight)?.[0]||'afternoon';
const saver=()=>Boolean(prefs.saver||navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType||''));
function updatePrefs(){
 document.documentElement.classList.toggle('still',still());
 document.documentElement.classList.toggle('saver',saver());
 document.dispatchEvent(new Event('evprefs'));
}
function settings(){
 const d=sheet('Visit preferences',`
  <label class="pref"><input type="checkbox" id="still" ${still()?'checked':''} ${system.matches?'disabled':''}><span><b>Reduce motion</b><small>${system.matches?'Your device has reduced motion on.':'Still scenery and instant changes of view. Films only play when you choose.'}</small></span></label>
  <label class="pref"><input type="checkbox" id="saver" ${prefs.saver?'checked':''}><span><b>Use less data</b><small>Smaller pictures and film. The detailed 3D view loads only when you open it.</small></span></label>
  <label class="pref"><input type="checkbox" id="quiet" ${quiet()?'checked':''}><span><b>Hide people and pets in 3D</b><small>These figures are part of the scenery. They don’t represent live visitors or saved memorials.</small></span></label>
  <fieldset class="daylight">
   <legend>Light in the 3D valley</legend>
   <div>${lightChoices.map(([value,title])=>`<label><input type="radio" name="daylight" value="${value}" ${daylight()===value?'checked':''}><span class="${value}">${title}</span></label>`).join('')}</div>
  </fieldset>
  <p class="note">Preferences apply to this browser. We also respect your device’s data saver.</p>
  <button type="button" class="btn" data-close>Done</button>`);
 $$('input',d).forEach(field=>field.onchange=()=>{
   if(field.name==='daylight')prefs.daylight=field.value;
   else prefs[field.id]=field.checked;
   try{localStorage.setItem(prefsKey,JSON.stringify(prefs))}catch{notify('Preferences will last for this visit.')}
   updatePrefs();
 });
}
system.addEventListener('change',updatePrefs);
navigator.connection?.addEventListener?.('change',updatePrefs);
updatePrefs();
// Soft filtered noise, modulated in two long wave cycles. No audio until a gesture.
let audio,master,playing=false;
const sound=$('#sound');
function audioButton(){
 sound.setAttribute('aria-pressed',String(playing));
 sound.title=playing?'Mute ocean and splash sounds':'Play ocean and splash sounds';
 sound.innerHTML=icon(playing?'sound':'mute')+'<span>Sound '+(playing?'on':'off')+'</span>';
}
// A surface wash shares the existing master volume. Open water and
// submerged views use the same sound with different high-frequency loss.
// Keep all oscillators on the local audio clock, independent of frame rate.
let medium,noise,wetness=0,sourceView,lastHit,voice;
function acoustics(){
 if(!medium||!audio||audio.state==='closed')return;
 medium.frequency.setTargetAtTime(12400*Math.exp(-3.55*wetness),audio.currentTime,.096);
}
function fadeContact(){
 if(!voice)return;
 voice.gain.setTargetAtTime(0,audio.currentTime,.021);
 voice=null;
}
function splashSound(hit){
 const ctx=audio,now=ctx.currentTime,down=hit.force>0;
 const amount=Math.min(1,Math.abs(hit.force));
 const burst=ctx.createGain();
 burst.gain.value=(down?1.354:1.531)*Math.sqrt(amount);
 burst.connect(master);
 fadeContact();voice=burst;
 // A short low pressure pulse, followed by finer spray through air.
 // Shift the spray toward low frequencies as the lens goes under.
 for(const [low,high,delay,duration,level] of [
    [down?417:219,down?112:327,0,.36,.914],
    [down?3930:1376,down?513:3430,.013,.51,.188],
    [down?1063:513,down?367:1013,.063,.752,.311]
 ]){
    const wave=ctx.createBufferSource(),band=ctx.createBiquadFilter(),env=ctx.createGain();
    const at=now+delay,until=at+duration;
    wave.buffer=noise;
    band.type='bandpass';band.Q.value=.753;
    band.frequency.setValueAtTime(low,at);
    band.frequency.exponentialRampToValueAtTime(high,until);
    env.gain.setValueAtTime(0,at);
    env.gain.linearRampToValueAtTime(level,at+.018+delay*.37);
    env.gain.exponentialRampToValueAtTime(.0001,until);
    wave.connect(band).connect(env).connect(burst);
    wave.start(at,Math.random()*4,duration);
 }
 // Trapped air rings briefly at different pitches. The denser, lower
 // bubbles arrive first. A surfacing lens carries away less air.
 for(let i=0;i<(down?12:5);i++){
    const at=now+.064+i*(.029+Math.random()*.043);
    const bubble=ctx.createOscillator(),env=ctx.createGain();
    const pitch=147+61*i+Math.random()*(133+17*i);
    const end=at+.042+Math.random()*.104;
    bubble.frequency.setValueAtTime(pitch,at);
    bubble.frequency.exponentialRampToValueAtTime(pitch*1.23,end);
    env.gain.setValueAtTime(0,at);
    env.gain.linearRampToValueAtTime((.014+Math.random()*.041)/(1+i*.07),at+.004);
    env.gain.exponentialRampToValueAtTime(.0001,end);
    bubble.connect(env).connect(burst);
    bubble.start(at);bubble.stop(end);
 }
}
function waterAudio(view,cam,hit){
 if(!cam){
    if(sourceView!==view)return;
    sourceView=null;lastHit=null;
    fadeContact();
 }else sourceView=view;
 const wet=cam?.submerged||0;
 if(Math.abs(wet-wetness)>.033||(wet!==wetness&&(wet===0||wet===1))){
    wetness=wet;
    if(playing)acoustics();
 }
 if(!hit||hit===lastHit)return;
 // The renderer can repaint or pause at the instant of contact. Never
 // trigger twice, or replay an old hit when the visitor turns sound on.
 lastHit=hit;
 if(!playing||document.hidden||still()||saver()||hit.age>.16||audio.state!=='running')return;
 // A limited audio device must never interrupt navigation.
 try{splashSound(hit)}catch{fadeContact()}
}
EV.waterAudio=waterAudio;
function buildAudio(){
 const ctx=new AudioContext();
 const gain=ctx.createGain();gain.gain.value=0;gain.connect(ctx.destination);
 const buffer=ctx.createBuffer(2,ctx.sampleRate*6,ctx.sampleRate);
 for(let c=0;c<2;c++){
  const data=buffer.getChannelData(c);
  for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
 }
 medium=ctx.createBiquadFilter();medium.type='lowpass';
 medium.Q.value=-3;medium.frequency.value=12400;medium.connect(gain);
 noise=buffer;
 const waves=ctx.createBufferSource();waves.buffer=buffer;waves.loop=true;
 for(const [freq,rate,peak] of [[320,.113,.48],[1450,.068,.088]]){
   const filter=ctx.createBiquadFilter(), level=ctx.createGain(), pulse=ctx.createOscillator(),vary=ctx.createGain();
   filter.type='lowpass';filter.frequency.value=freq;filter.Q.value=-3;
   level.gain.value=peak;vary.gain.value=peak*.73;pulse.frequency.value=rate;
   pulse.connect(vary).connect(level.gain);pulse.start();
   waves.connect(filter).connect(level).connect(medium);
 }
 waves.start();audio=ctx;master=gain;
}
let quietTimer,audioRevision=0;
async function syncAudio(){
 if(!audio)return;
 const on=playing&&!document.hidden,revision=++audioRevision;
 clearTimeout(quietTimer);
 if(on){
    await audio.resume();
    if(revision!==audioRevision)return;
    acoustics();
 }else fadeContact();
 master.gain.setTargetAtTime(on?.36:0,audio.currentTime,.15);
 if(!on)quietTimer=setTimeout(()=>audio.suspend().catch(()=>{}),850);
}
sound.onclick=async()=>{
 try{if(!audio)buildAudio();playing=!playing;await syncAudio()}
 catch{playing=false;notify('Ocean sounds aren’t available in this browser.')}
 audioButton();
};
audioButton();
document.addEventListener('visibilitychange',()=>{
 syncAudio().catch(()=>{playing=false;audioButton()});
});
Object.assign(EV,{$,$$,icon,circle,escape,main,dialog,sheet,notify,load,settings,still,saver,quiet,daylight});
})();
