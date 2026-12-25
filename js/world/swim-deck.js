'use strict';
(() => {
const {world:W,$,$$,place,circle,icon}=EV;
const {max,min,abs,hypot}=Math;
const aspect=el=>el.clientWidth/max(1,el.clientHeight);
// Local model cameras, never coordinates of a memorial. Large animals
// swim on their own paths. A chase samples that same animation clock.
W.habitats=[
 ['Deep ocean',['sperm','squid','jellies','seep']],
 ['Sunlit sea',['orcas','whales','dolphins','rays','sharks']],
 ['Fresh water',['koi','trout','kokanee','sunfish']]
];
const places=W.watchSites={
 rays:{name:'Spotted eagle rays',home:'underwater-bathymetric',where:'Sandy channel · Reef edge'},
 dolphins:{name:'Bottlenose dolphins',home:'underwater-bathymetric',where:'Above the shelf'},
 whales:{name:'Humpback whales',home:'underwater-abyss',where:'Open ocean'},
 sharks:{name:'Reef sharks',home:'underwater-coral-reef',where:'Coral reef'},
 orcas:{name:'Orcas',home:'underwater-bathymetric',where:'Killer whales · Offshore pod'},
 sperm:{name:'Sperm whale',home:'underwater-abyss',where:'Deep dives and surface breaths'},
 squid:{name:'Giant squid',home:'underwater-abyss',where:'Twilight zone · Below 500 m'},
 seep:{name:'Cold seep',home:'underwater-abyss',where:'Seabed · Tubeworms and mussels'},
 jellies:{name:'Comb jellies',home:'underwater-abyss',where:'Lanternfish · Twilight zone'},
 koi:{name:'Koi',home:'underwater-koi',where:'Waterline · Mirror Lake',pose:[634.25,62.874,152.92,-1.24,.195]},
 trout:{name:'Golden trout',home:'alpine-spring',where:'Alpine Spring',pose:[635.96,604.32,-1664.95,.121,.048]},
 kokanee:{name:'Kokanee salmon',home:'headwater-reservoir',where:'Headwater Reservoir',pose:[330.58,292.31,-1121.21,0,.018]},
 sunfish:{name:'Sunfish and perch',home:'waterfall-lake',where:'Mirror Lake',pose:[849.56,59.21,179.27,.287,.012]}
};
W.watchPoint=(key,field,time,aspect)=>{
 if(!Object.hasOwn(places,key)||key==='sharks'&&W.hideSharks)return null;
 if(key==='seep')return W.seepPoint?.(field,aspect)||null;
 const {pose}=places[key];
 if(pose){
    const [x,y,z,yaw,pitch]=pose;
    return {x,y,z,yaw,pitch,koiLine:key==='koi'};
 }
 const aim=W.encounter(field,key,time,aspect);
 return aim?{...aim,watch:key}:null;
};
const swimViews={
 'upper-falls':[Math.PI], 'western-spring':[-2.477,.021,3.05],
 'west-falls':[1.598,-.041,3.863], 'willow-gorge':[.144,-.016,3.613],
 'mirror-cascade':[.07,.01,3], 'high-tarn':[.08,.01,3]
};
const known={
 'rainbow-river':[0,540],'upper-falls':[304,-1342],
 'headwater-reservoir':[330,-1120],'alpine-spring':[636,-1664],
 'western-spring':[-1392,192],'west-falls':[-1064,392],'willow-gorge':[-944,432],
 'mirror-cascade':[1104,-119],'high-tarn':[1216,-824],
 'mirror-lake-aerial':[850,180],estuary:[190,975]
};
// Invert the actual atlas projection along the visible ray. Starting
// from the rear shore alone can select a bank or the wrong cascade.
function mapPoint(field,point){
 const [x,north]=point;
 let best=null,error=Infinity,trial=null,near=Infinity;
 function probe(z){
    const q=W.swimPoint(field,x,z);
    const level=q?.water??field.height(x,z,true);
    const score=abs(z-.52*max(level,0)-north);
    if(score<near){near=score;trial=z}
    if(q&&score<error){error=score;best=q}
    return north+.52*max(0,level);
 }
 for(let z=north;z<=north+320;z+=1.67)probe(z);
 let t=best?.z??trial;
 for(let i=0;i<8;i++)t=probe(t);
 if(error<2.9)return {point:best,nearby:false};
 if(trial!=null){
    const q=W.swimPoint(field,x,trial,24);
    if(q&&hypot(x-q.x,north-q.z+.52*q.water)<27)return {point:q,nearby:true};
 }
 return null;
}
// A double tap in the tour and the same gesture during a swim stop
// the same distance short of the chosen object.
W.swimToward=(field,cam,[x,y,z])=>{
    const q=W.swimPoint(field,x,z,2.4);
    if(!q)return;
    const a=cam.eye;
    const d=hypot(x-a[0],z-a[2]);
    // Leave room to see the point rather than entering a wall or fish.
    const t=W.clamp(1-1.75/max(.01,d),.276,.982);
    const near=W.swimPoint(field,W.mix(a[0],q.x,t),W.mix(a[2],q.z,t));
    if(!near)return;
    return {x:near.x,z:near.z,y:W.clamp(W.mix(a[1],y,t*.678),near.low,near.high),yaw:Math.atan2(a[0]-x,a[2]-z)};
 };
W.divePoint=(field,anchor,cam)=>{
 if(anchor?.toward)return {point:anchor.toward,nearby:false};
 if(anchor?.map)return mapPoint(field,anchor.map);
 if(anchor?.actual){
    const [x,z]=anchor.actual;
    const q=W.swimPoint(field,x,z,24);
    if(!q)return null;
    return {point:q,nearby:hypot(q.x-x,q.z-z)>.65};
 }
 // On either side of a tour waterline keep the actual column. Going
 // back up to an aerial approach here would make a second entry.
 if(anchor?.keep&&(cam?.underwater||anchor.crossing&&cam?.depth>=-1.83)){
    const [x,y,z]=cam.eye;
    const q=W.swimPoint(field,x,z);
    if(q)return {point:{x,y:Math.min(y,q.high),z,crossing:true},nearby:false};
 }
 if(W.gardenRooms?.[anchor?.id]){
    return {point:W.eyePoint(W.preset(anchor.id)),nearby:false};
 }
 if(W.rooms[anchor?.id]?.water!=null)return {point:anchor.id,nearby:false};
 // The lake and cataract have named underwater approaches of their
 // own. A specific tap or a moved crosshair above takes precedence.
 const room=anchor?.id==='waterfall-lake'?'underwater-koi':
    anchor?.id==='waterfall'||anchor?.id==='plunge-pool'?'underwater-plunge-pool':null;
 if(room)return {point:room,nearby:false};
 const at=known[anchor?.id];
 const p=at&&W.swimPoint(field,...at,21);
 if(!p)return null;
 // Frame the open lane at named dive entries. Free taps keep their
 // precise position and the visitor's bearing. Depth is below water.
 const view=swimViews[anchor.id];
 if(!view)return {point:p,nearby:false};
 const [yaw,pitch,depth]=view;
 return {point:{...p,yaw,pitch,y:depth==null?undefined:p.water-depth},nearby:false};
};
const states={
   obstacle:'Rock or structure · Turn to move past',shore:'Shallows · Turn or swim back',surface:'At the surface',bed:'Near the bed'
};
const labels={w:'Forward',s:'Back',a:'Left',d:'Right',e:'Rise',q:'Descend'};
const gestures={w:'up',s:'down',a:'left',d:'right',e:'up',q:'down'};
function button(k){
 const name=labels[k];
 return circle(gestures[k],name+' ('+k.toUpperCase()+')','data-swim="'+k+'"');
}
W.swimDeck=({field,point,from,canvas,control,signal,finish,instant=false,animal=null,released})=>{
 let name=animal;
 const driver=W.freeSwim(field,point,{from,aspect:aspect(canvas),instant,
    clock:()=>control.timing().time,paused:()=>control.paused(),onSurface:pose=>finish(pose)});
 if(!driver)return null;
 const group=new AbortController(),opt={signal:group.signal};
 const host=canvas.parentNode;
 const ui=document.createElement('section');
 ui.className='swim-deck';
 ui.setAttribute('aria-label','Swim controls');
 ui.innerHTML=`<div class="swim-status">
    <span id="water-area">3D prototype · Free swim</span>
    <b id="swim-depth" aria-live="off">Entering water</b>
    <span id="swim-state" role="status"></span>
   </div>
   <div class="swim-turn">
    <button type="button" id="swim-lamp" class="circle" hidden aria-label="Dive lamp" aria-pressed="true" title="Dive lamp (L)" aria-keyshortcuts="L">
     <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" width="24" height="24" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10h10l-2 4v6.5a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V14z"/><path d="M9 14h6m-3 2v1"/><path d="M5.5 3l2 3.5M12 1v5m6.5-3-2 3.5"/></svg>
     <span>Lamp</span>
    </button>
    <button type="button" id="koi-dive" class="circle" hidden aria-label="Dive below the surface" title="Dive below the surface (Q)" aria-keyshortcuts="Q">${icon('down',19)}<span>Dive</span></button>
    <button type="button" id="rise-water" class="btn light">${icon('up',17)}Surface</button>
    <button type="button" id="water-help" class="circle" title="Swimming guide" aria-label="Swimming guide" aria-haspopup="dialog">${icon('info',19)}</button>
   </div>
   <div class="swim-pad" role="group" aria-label="Swim on this level">
     ${button('w')}${button('a')}${button('s')}${button('d')}
   </div>
   <div class="swim-vertical" role="group" aria-label="Change depth">${button('e')}${button('q')}</div>`;
 const hint=$('.view-focus span'),notes=$('#nav-help');
 const before=[hint.textContent,notes.textContent,canvas.getAttribute('aria-label')];
 let lastPhase='',lastDepth='',lastState='',lastArea='',disposed=false;
 const lamp=$('#swim-lamp',ui),dip=$('#koi-dive',ui);
 const up=$('[data-swim=e]',ui);
 let canRise=null;
 dip.onclick=()=>{
    canvas.focus({preventScroll:true});
    driver.action('q');caption();control.wake();
 };
 function reflect(){
    lamp.setAttribute('aria-pressed',String(W.seaLamp!==false));
    lamp.title='Dive lamp · '+(W.seaLamp===false?'Off':'On')+' (L)';
 }
 reflect();
 lamp.onclick=()=>{W.seaLamp=W.seaLamp===false;reflect();control.wake()};
 function caption(){
    if(disposed)return;
    const r=driver.report();
    const moving=r.phase!=='swimming';
    if(lastPhase!==r.phase){
       lastPhase=r.phase;
       ui.classList.toggle('swim-transition',moving);
       for(const el of $$('[data-swim]',ui))el.setAttribute('aria-disabled',String(moving));
    }
    const available=!moving&&r.depth>206;
    if(lamp.hidden===available){
       if(!available&&document.activeElement===lamp)canvas.focus({preventScroll:true});
       lamp.hidden=!available;
    }
    const onLine=!moving&&r.atLine;
    if(dip.hidden===onLine){
       hint.textContent=onLine?'Arrows to look · Q to dive · Esc surfaces':'WASD to swim · E/Q change depth · Esc surfaces';
       if(!onLine&&document.activeElement===dip)canvas.focus({preventScroll:true});
       dip.hidden=!onLine;
       up.setAttribute('aria-disabled',String(onLine||moving));
    }
    ui.classList.toggle('at-depth',available||onLine);
    if(r.lineReady!==canRise){
       canRise=r.lineReady;
       up.title=canRise?'Rise to the waterline (E)':'Rise (E)';
       up.setAttribute('aria-label',up.title);
       up.classList.toggle('line-ready',canRise);
    }
    const depth=r.risingToLine&&!r.watching?'Rising…':r.phase==='entering'?(r.watching&&name==='koi'?'Approaching…':'Diving…'):
       moving?'Rising…':onLine?'Waterline':max(0,r.depth).toFixed(1)+' m deep';
    if(lastDepth!==depth)$('#swim-depth',ui).textContent=lastDepth=depth;
    const label=canRise?'Rise to look above':lastPhase==='swimming'&&!onLine&&(states[r.limit]||'')||'';
    if(lastState!==label)$('#swim-state',ui).textContent=lastState=label;
    if(name&&!moving&&!r.watching){
       name=null;
       released?.();
    }
    const area=name?(r.following&&!control.paused()?'Following · ':'3D prototype · ')+places[name].name:
       '3D prototype · '+(r.zone?place(r.zone).title:'Free swim');
    if(lastArea!==area)$('#water-area',ui).textContent=lastArea=area;
 }
 const display={
   swimming:true,
   tick(now){const active=driver.tick(now);caption();return active},
   camera:driver.camera,zoom:driver.zoom,drag:driver.drag,key:driver.action
 };
 if(!control.inspect(display))return null;
 host.classList.add('swimming');host.append(ui);
 function rise(){
    driver.release();
    if(driver.surface())control.wake();
 }
 $('#rise-water',ui).onclick=rise;
 $('#water-help',ui).onclick=()=>EV.sheet('Free swim',`
    ${name?`<p class="note"><strong>${places[name].name}</strong> · ${places[name].where}. ${({
       koi:'Look across the lily pads to the falls, or down along the old stone path. Select Dive or press Q to go below. Surface returns to the valley.',
       rays:'Watch a wave travel to the tips of the wings. Look for the spotted back and the long, narrow tail.',
       orcas:'Orca and killer whale are two names for the same species. Watch the pod surface together.',
       sperm:'This whale alternates long deep dives with trips to the surface for air.',
       seep:'Look for the red plumes of the tubeworms among the beds of mussels. Use the dive lamp to see the seabed.',
       jellies:'Watch the eight rows of beating combs and look for lanternfish beyond them.',
       squid:'Watch for the two long feeding tentacles trailing behind the eight arms.',
       whales:'Watch the calf stay near its mother as they cross the open ocean.',
       sharks:'Follow the sweep of the tail as a shark glides above the reef.',
       dolphins:'Look for groups rising to the surface together.'
    })[name]||'Turn or swim closer to watch the school change direction.'}</p>`:''}
    <p>Drag or use the arrow keys to look. Hold a direction to swim. Use W, A, S and D for movement, E to rise and Q to descend. Use two fingers or + and − to zoom.</p>
    <p>To see above and below the water, rise until the depth arrow turns gold. Tap it again or press E. This works where there is room for the camera. You can also choose Wildlife and then Koi for a view beside the lilies.</p>
    <p>Look around or zoom at the waterline. Select Dive, press Q or start swimming to go below.</p>
    <p>Double-tap a spot underwater to swim closer. R faces your original direction. Surface or Escape returns to the water above your current position.</p>
    <p>Choose Wildlife in Dive for schools of fish and ocean encounters. Move or turn to leave a follow view. Use the motion button to pause or resume the animals.</p>
    <p>Below 206 metres, a virtual dive lamp illuminates nearby life. Use the lamp or press L to switch it off or on. The twilight zone fades as you descend.</p>
    <p>The guide shows depth below the surface in this model. At the shallow edge, turn or swim back. Turn to move past rocks and piers. You can pass through fish and soft plants. Some edges are approximate.</p>
    <button type="button" data-close class="btn">Back to the water</button>`);
 hint.textContent='WASD to swim · E/Q change depth · Esc surfaces';
 notes.textContent='Drag or use arrows to look. W A S D swim. E rises. Press E again in clear water to look above. Q descends. R resets the view. Escape surfaces. L toggles the dive lamp in deep water. U opens underwater destinations.';
 canvas.setAttribute('aria-label','Free swim in the 3D valley');
 // Keep the focus outline on a direct touch visit. A hardware key
 // or tab back to the canvas reveals the keyboard guide.
 const hintHidden=hint.hidden;
 if(instant&&matchMedia('(pointer: coarse)').matches){
    hint.hidden=true;
    const reveal=()=>{hint.hidden=hintHidden};
    canvas.addEventListener('keydown',reveal,{...opt,once:true,capture:true});
    canvas.addEventListener('blur',reveal,{...opt,once:true});
 }
 const keys=new Set(['w','a','s','d','q','e','ArrowDown','ArrowUp','ArrowLeft','ArrowRight']);
 const lower=k=>k.length===1?k.toLowerCase():k;
 const moving=key=>keys.has(key);
 function press(k,hold=true){
    if(k==='e'&&driver.action('waterline')){caption();control.wake();return}
    if(driver.action(k,k.startsWith('Arrow')?1:.72)){
       if(hold)driver.hold(k);
       caption();control.wake();
    }
 }
 function release(k){driver.hold(k,false);control.wake()}
 canvas.addEventListener('keydown',e=>{
    if(EV.dialog.open||e.ctrlKey||e.altKey||e.metaKey)return;
    const k=lower(e.key);
    if(k==='l'&&!lamp.hidden){
       e.preventDefault();e.stopImmediatePropagation();
       if(!e.repeat)lamp.click();
       return;
    }
    if(!moving(k))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(!e.repeat)press(k);
 },{...opt,capture:true});
 canvas.addEventListener('keyup',e=>{
    const k=lower(e.key);
    if(moving(k))release(k);
 },opt);
 canvas.addEventListener('blur',driver.release,opt);
 document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!EV.dialog.open&&!e.defaultPrevented&&!e.repeat){e.preventDefault();rise()}
 },opt);
 for(const b of $$('[data-swim]',ui)){
    const k=b.dataset.swim;
    b.addEventListener('pointerdown',e=>{
       if(e.button!==0)return;
       // Keep the surface focused. A mouse press otherwise blurs it
       // after hold() starts, releasing the very first stroke.
       e.preventDefault();
       canvas.focus({preventScroll:true});
       b.setPointerCapture(e.pointerId);b.classList.add('held');
       press(k);
    });
    const up=()=>{b.classList.remove('held');release(k)};
    b.addEventListener('lostpointercapture',up);
    b.addEventListener('pointercancel',up);
    b.onclick=e=>{if(!e.detail)press(k,false)};
 }
 const sync=()=>{
    driver.suspend(!!(document.hidden||EV.dialog.open));
    control.wake();
 };
 const watch=new MutationObserver(sync);
 watch.observe(EV.dialog,{attributes:true,attributeFilter:['open']});
 document.addEventListener('visibilitychange',sync,opt);
 window.addEventListener('blur',driver.release,opt);
 signal.addEventListener('abort',dispose,{once:true});
 function dispose(){
    if(disposed)return;
    disposed=true;group.abort();driver.release();watch.disconnect();
    signal.removeEventListener('abort',dispose);
    host.classList.remove('swimming');ui.remove();
    hint.hidden=hintHidden;hint.textContent=before[0];notes.textContent=before[1];
    canvas.setAttribute('aria-label',before[2]);
    if(!signal.aborted)control.inspect(null);
 }
 caption();canvas.focus({preventScroll:true});
 function swimTo(point){
    if(driver.report().phase==='swimming')return W.swimToward(field,driver.camera(),point);
 }
 return {dispose,rise,report:driver.report,camera:driver.camera,swimTo,
    go(dest,animal=null){
       if(!driver.go(dest))return false;
       if(name&&!animal)released?.();
       name=animal;caption();control.wake();return true;
    },
    detach(){driver.detach();caption();control.wake()}
 };
};
})();
