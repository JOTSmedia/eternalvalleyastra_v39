'use strict';
(() => {
const {$,$$,icon,main,place,photo,circle,geography,guide,sheet,load}=EV;
const W=EV.world;
const extraSites=[...EV.headwaters.landmarks];
for(const landmark of W.inletSites){
 const {id,name,text}=landmark;
 extraSites.push(landmark);
 EV.places.push({id,site:id,name,title:name,text,index:EV.places.length,landmark,
   photo:false,districts:[],extension:true,kind:'exterior'});
}
// The viewpoint uses a station on the graded, public garden walk.
if(W.presets['west-garden-walk']){
 const id='west-garden-walk',name=geography.paths[1].name;
 const landmark={id,name,position:EV.walks.west[6]};
 extraSites.push(landmark);
 EV.places.push({id,site:id,name,title:name,index:EV.places.length,landmark,
   text:'West of Tree Fountain, a path between flower gardens and covered arcades leads to Moorish Oasis.',
   photo:false,districts:[],extension:true,kind:'exterior'});
}
if(W.presets['lake-walk']){
 const id='lake-walk',name='Lake walk';
 const landmark={id,name,position:EV.walks.east[15]};
 extraSites.push(landmark);
 EV.places.push({id,site:id,name,title:name,index:EV.places.length,landmark,
   text:'A timber walkway crosses the outflow of Mirror Lake. Follow the shore east to the pagoda and south to Kaya Causeway.',
   photo:false,districts:[],extension:true,kind:'exterior'});
}
// Name the river mouth for visitors and keep the original water node.
if(W.presets.estuary){
 const {id,position}=geography.waterNodes.find(n=>n.id==='estuary');
 const name='River mouth',landmark={id,name,position};
 extraSites.push(landmark);
 EV.places.push({id,site:id,name,title:name,index:EV.places.length,landmark,
   text:'Rainbow River flows past the Grand Gate and into the open sea.',
   photo:false,districts:[],extension:true,kind:'exterior'});
}
// The bridge is in the published geography, separate from the original
// landmarks. Its midpoint makes a useful stop along the island walk.
if(W.presets['kaya-causeway']){
 const crossing=geography.bridges.find(b=>b.id==='kaya-causeway');
 const {id,name}=crossing;
 const landmark={id,name,position:crossing.ends[1]};
 extraSites.push(landmark);
 EV.places.push({id,site:id,name,title:name,index:EV.places.length,landmark,
   text:'A curved stone crossing from the mainland to the northern garden of Kaya Island.',
   photo:false,districts:[],extension:true,kind:'exterior'});
}
// The aerial view uses the same atlas pin and does not introduce a
// new plot location. The shore and the underwater stops keep their IDs.
if(W.presets['mirror-lake-aerial']){
 const lake=place('waterfall-lake'),name='Mirror Lake from above';
 EV.places.push({id:'mirror-lake-aerial',site:lake.site,name,title:name,index:EV.places.length,
   landmark:{...lake.landmark,name},text:'See the lake and the paths to the pagoda from the air. Descend to the shore or use Dive to swim.',
   photo:false,districts:[],extension:true,kind:'exterior'});
}
const studies={
 'river-bank':{
   name:'Riverbank · Fetch',button:'view-ball',label:'Fetch',back:'River view',
   text:'Leave a free tennis ball among the flowers by Rainbow River. It stays in this browser.'},
 'cherry-bough':{
   name:'Cherry bough',button:'view-bough',label:'In bloom',back:'Mirror Lake',
   text:'A blue dragonfly rests on a flowering branch above Mirror Lake.'},
 'maple-grove':{
   name:'Maple grove',button:'view-maple',label:'Maple grove',back:'Pagoda',
   text:'Follow the light through red maple leaves above Mirror Lake, south of the pagoda.'},
 'spruce-lookout':{
   name:'Spruce lookout',button:'view-spruce',label:'Spruce lookout',back:'Oasis',
   text:'Look through the low branches of a spruce beside the path southeast of the oasis.'},
 'avenue-canopy':{
   name:'Avenue canopy',button:'view-canopy',label:'Up in the leaves',back:'Rainbow Bridge',
   text:'Among the high branches north of Rainbow Bridge, watch the light shift as the leaves turn in the breeze.'},
 'kaya-portrait':{
   name:'Kaya up close',button:'view-kaya',label:'Up close',back:'Kaya Island',
   text:'A closer look at the husky who watches over the island.'}
};
for(const [id,detail] of Object.entries(W.closeups||{})){
 const {name,text}=studies[id];
 const landmark={id,name,position:detail.center,detail:true};
 const same=id==='kaya-portrait';
 if(!same)extraSites.push(landmark);
 EV.places.push({id,site:same?detail.outside:id,name,title:name,index:EV.places.length,landmark,
   text,photo:false,districts:[],extension:true,focus:true,kind:'exterior'});
}
// Display gardens are destinations, never catalog mappings. A submerged
// garden pins to the surface directly over the underwater display.
for(const garden of EV.gardens||[]){
 const {id,name,area,water,position:[x,y,z]}=garden;
 const landmark={id,name,position:[x,water??y,z],detail:true};
 extraSites.push(landmark);
 EV.places.push({id,name,title:name,site:id,index:EV.places.length,landmark,
   text:area+' · '+(water!=null?'Underwater sample garden':'Sample garden')+'. Preview markers here with a plot estimate.',
   photo:false,extension:true,kind:water!=null?'underwater':'exterior',garden,districts:[]});
}
// The high bank and the underwater scene share one source landmark.
 // Give the exterior camera its own destination without adding a second
 // pin, a duplicate film chapter or an assumed district assignment.
if(W.presets['plunge-pool']){
 const pool=place('underwater-plunge-pool'),name='Plunge Pool Overlook';
 EV.places.push({id:'plunge-pool',site:pool.site,name,title:name,index:EV.places.length,
   landmark:{...pool.landmark,name},text:'Follow the ripples from the foot of Great Cataract to the river bend. Dive to swim below the falls.',
   districts:[],photo:false,extension:true,kind:'exterior'});
}
if(W.presets['fern-crossing']){
 const id='fern-crossing',name='Fern Crossing';
 const landmark={id,name,position:[189,124.8,-480]};
 extraSites.push(landmark);
 EV.places.push({id,site:id,name,title:name,index:EV.places.length,landmark,
   text:'Look upstream to Great Cataract from the stone arch below Fern Garden. The river flows on to Mirror Lake.',
   photo:false,districts:[],extension:true,kind:'exterior'});
}
if(W.presets['sea-landing']){
 const id='sea-landing',name='Sea Landing';
 const landmark={id,name,position:[-120,2.511,956.817]};
 extraSites.push(landmark);
 EV.places.push({id,site:id,name,title:name,index:EV.places.length,landmark,
   text:'A gold paw marks the foot of the sea stairs. Climb between the lanterns to the gardens below the Grand Gate.',
   photo:false,districts:[],extension:true,kind:'exterior'});
}
// The temple hall shares its exterior's atlas pin. It has no
// independent source record, catalog allocation or reference film.
if(W.rooms?.['baal-interior']){
 const temple=place('baal-temple'),name='Temple of Baal · Sun Hall';
 EV.places.push({id:'baal-interior',site:temple.site,name,title:name,index:EV.places.length,
   landmark:{...temple.landmark,name},text:'Walk between the cedar doors on Kaya Island. A winged sun rises above the east altar.',
   photo:false,districts:[],extension:true,kind:'interior'});
}
const connections={
 'grand-gate-closed':['grand-gate-open','Open gate','Gate closed'],
 'grand-gate-open':['grand-gate-closed','Close gate','Gate open']
};
for(const [id,room] of Object.entries(W.rooms||{})){
 if(!W.rooms[room.outside])connections[room.outside]=[id,room.enter,room.water!=null?'Shore':'Exterior'];
 connections[id]=[room.outside,room.exit,room.water!=null?'Underwater':'Interior'];
}
// Retain only the current valley viewpoint across the scene reference,
// corresponding film chapter and map. Never serialize coordinates to a URL.
let transfer=null,mapFlight=null;
// Only a number is written into the tour's history entry. Location,
// lens, chapter time and pace live in this document and expire on reload.
let visitNumber=Math.floor(performance.timeOrigin),latest=null,requestedReturn=null;
const tourVisits=new Map();
const errands=new Set(['memorials','remember','edit','tribute','visit','catalog','design','giving','shop','account','about','earth']);
function rememberTour(key,point,next){
 if(!point||!key)return;
 tourVisits.set(key,point);
 if(tourVisits.size>12)tourVisits.delete(tourVisits.keys().next().value);
 if(errands.has(next))latest=point;
}
function takeReturn(){
 const point=requestedReturn||tourVisits.get(history.state?.evTour);
 latest=requestedReturn=null;
 if(!point||location.hash!==point.hash)return null;
 return {...point,running:point.running&&!EV.still()&&!EV.saver()};
}
EV.tourReturn=(view,signal)=>{
 if(!errands.has(view)||!latest)return;
 const point=latest;
 const title='Return to tour · '+place(point.id).title;
 const back=document.createElement('a');
 back.href=point.hash;back.className='circle';back.id='return-tour';
 back.setAttribute('aria-label',title);
 back.title=title;
 back.innerHTML=icon('back',19)+'<span><span>Return to </span>tour</span>';
 back.onclick=e=>{
    if(!e.defaultPrevented&&!e.altKey&&!e.ctrlKey&&!e.shiftKey&&!e.metaKey&&e.button===0)
       requestedReturn=point;
 };
 $('#mast .tools').prepend(back);
 signal.addEventListener('abort',()=>back.remove(),{once:true});
};
addEventListener('hashchange',()=>{
 const [mode,key]=location.hash.slice(1).split('/');
 if(mode==='map'&&transfer?.id===(key||'valley-overview'))return;
 if(transfer?.viaEarth||!['map','world','place','film'].includes(mode)||transfer?.id!==key)transfer=null;
});
const north=(x,y,z)=>[x,z-.52*Math.max(0,y)];
const overview=[152,-26];
// Water on the relief is optional. First paint, navigation and all
// keyboard affordances are independent of the small animated layer.
function mapWater(surface,signal,wasPaused){
 const button=$('#map-motion'),canvas=$('#map-water');
 let paused=wasPaused||EV.still()||EV.saver(),animation=null,loading=false;
 let unavailable=false,rect=null;
 function label(){
    button.hidden=unavailable||EV.saver();
    button.innerHTML=icon(paused?'play':'pause',18);
    button.title=(paused?'Animate':'Pause')+' map water';
    button.setAttribute('aria-label',button.title);
    canvas.hidden=unavailable||EV.saver();
 }
 function fallback(){
    unavailable=true;paused=true;
    if(button===document.activeElement)surface.focus({preventScroll:true});
    label();
 }
 async function sync(){
    label();
    if(animation){animation.freeze(paused);return}
    if(loading||paused||unavailable||signal.aborted)return;
    loading=true;
    try{
       if(!W.atlasWater)await load('js/world/atlas-water.js?v='+W.rev);
       if(signal.aborted||paused)return;
       animation=await W.atlasWater(canvas,signal);
       if(!animation||signal.aborted)return;
       animation.freeze(paused);
       if(rect)animation.position(rect);
    }catch{if(!signal.aborted)fallback()}
    finally{loading=false}
 }
 canvas.addEventListener('webglcontextlost',fallback,{signal});
 button.onclick=()=>{paused=!paused;sync()};
 document.addEventListener('evprefs',()=>{
    if(EV.still()||EV.saver())paused=true;
    sync();
 },{signal});
 sync();
 return {
    position(x,z,k,w,h){rect=[x,z,k,w,h];animation?.position(rect)},
    paused:()=>paused
 };
}
function aerial(surface,signal,selected,choose,previous,track,plots,preview){
 const water=mapWater(surface,signal,previous?.map?.paused);
 const features=W.atlasFeatures(surface,signal);
 let changed=false,flight=0;
 // A tile or water layer may arrive during a keypress. Avoid taking
 // the entire missed interval in one pan step.
 const response=W.followInput(W.lerp,34),held=new Map();
 let pending=null,landing=null;
 let center=[...overview],factor=1,scale=1,active=selected;
 const tiles=$('.map-image'),pins=$('.pins');
 Object.assign(tiles.style,{width:'2048px',height:'1152px',left:'0',top:'0',transformOrigin:'0 0'});
 const sites=geography.landmarks.concat(extraSites);
 const array=sites.map(loc=>{
   const scene=EV.places.find(p=>p.site===loc.id);
   const b=document.createElement('button');
   b.className='geo-pin';
   b.dataset.landmark=scene.id;
   features.associate(b,scene);
   b.innerHTML=icon('pin',18)+'<span>'+loc.name+'</span>';
   b.setAttribute('aria-label',loc.name);
   b.onclick=e=>{
      if(!e.detail)return choose(scene);
      if(e.pointerType!=='touch')preview(b,scene);
   };
   pins.append(b);
   return {b,loc,scene,linked:EV.plotLocations.forSite(loc.id)};
 });
 function mapScale(w,h){
   const fit=Math.min((w-42)/2530,Math.max(h*.59,h-208)/3670/.9);
   // The overview is offset east. Keep one complete keyboard step on
   // either side at the widest zoom, even on a landscape phone.
   return Math.max((w+144)/(8192-2*Math.abs(overview[0])),(h-96)/4100,fit);
 }
 function contain(x,z,scale,w,h){
   const dx=w/(2*scale),dz=Math.max(0,h-240)/(1.8*scale);
   return [W.clamp(x,-4096+dx,4096-dx),W.clamp(z,-2304+dz,2816-dz)];
 }
 function draw(){
   const w=surface.clientWidth,h=surface.clientHeight;
   scale=mapScale(w,h)*factor;
   center=contain(...center,scale,w,h);
   if(!changed&&!previous?.free&&factor<=1.001&&!active.landmark)center=[...overview];
   const mast=$('#mast').offsetHeight;
   const left=w/2+(-4096-center[0])*scale,top=h/2+(-2304-center[1])*scale*.9;
   const size=scale*8192;
   const occupied=[];
   const obstructions=$$('.atlas-top>*,.atlas-side,.atlas-bottom>*').map(el=>el.getBoundingClientRect());
   // The picture, water and feature mask use one screen transform.
   // Leave the decoded relief at a constant size throughout a gesture.
   tiles.style.transform=`translate(${left}px, ${top}px) scale(${size/2048})`;
   water.position(...center,scale,w,h);
   features.setRect(left,top,size,w,h);
   const blocked=(x,y,r)=>obstructions.some(box=>box.width&&x+r>box.left-8&&x-r<box.right+8&&y+19>box.top-8&&y-19<box.bottom+8);
   // Labels are decluttered without removing sites from the searchable directory.
   const ranks=[active.site,'rainbow-bridge','kaya-island','central-plaza','cathedral','mirror-lake','waterfall','grand-gate','zen-pagoda','moorish-oasis','phantasm-tree','upper-falls',...sites.map(p=>p.id)];
   for(const {b,loc,linked} of array.sort((a,b)=>ranks.indexOf(a.loc.id)-ranks.indexOf(b.loc.id))){
     if(plots()&&!linked.length||loc.detail&&active.site!==loc.id&&factor<2.62){b.hidden=true;continue}
     const label=loc.name+(plots()&&linked.length>1?' · '+linked.length:'');
     if(b.lastElementChild.textContent!==label)b.lastElementChild.textContent=label;
     b.setAttribute('aria-label',loc.name+(plots()?' · '+linked.map(EV.plotLocations.title).join(', '):''));
     const [east,south]=north(...loc.position);
     const x=w/2+(east-center[0])*scale,anchor=h/2+(south-center[1])*scale*.9;
     const current=active.site===loc.id;
     // On a short screen the raised name can land under the mode bar.
     // In that case place the pin itself on the mapped point.
     const flush=current&&(anchor-49<=mast+23||blocked(x,anchor-49,16));
     const y=anchor-(current&&!flush?49:0);
     b.classList.toggle('flush',flush);
     b.style.left=x+'px';b.style.top=y+'px';
     b.setAttribute('aria-pressed',String(loc.id===active.site));
     const wide=label.length*3.85+27;
     const room=x>24&&x<w-24&&y>mast+23&&y<h-60&&!blocked(x,y,16);
     const free=room&&!flush&&x>wide+8&&x<w-wide-8&&!blocked(x,y,wide)&&!occupied.some(o=>Math.abs(y-o[1])<48&&Math.abs(x-o[0])<wide+o[2]);
     b.classList.toggle('dot',!free);
     if(!free)b.style.setProperty('--adjust',W.clamp(x,wide+8,w-wide-8)-x+'px');
     b.hidden=!room||(!free&&occupied.some(o=>Math.abs(y-o[1])<35&&Math.abs(x-o[0])<17+o[2]));
     if(!b.hidden)occupied.push([x,y,free?wide:15]);
   }
   track(changed||!!previous?.free);
 }
 function stop(){
    if(flight)cancelAnimationFrame(flight);
    flight=0;pending=landing=null;
    held.clear();response.clear();
 }
 signal.addEventListener('abort',stop,{once:true});
 const still=()=>EV.still()||EV.saver();
 function visit(p,instant=false,point=null){
   const origin=center.slice(),from=factor,begin=performance.now();
   stop();if(!instant)previous=null;
   active=p;changed=!!point;
   const goal=point?point.slice():p.landmark?north(...p.landmark.position):overview.slice();
   const to=point?Math.min(8.2,Math.max(2.62,1.96*factor)):
       p.landmark?Math.max(p.extension?3.52:2.65,factor):1;
   if(instant||still()){center=goal;factor=to;draw();return}
   const meters=Math.hypot(origin[0]-goal[0],origin[1]-goal[1]);
   const duration=W.clamp(415+meters*.316+75*Math.abs(Math.log(to/from)),415,1340);
   const lift=Math.min(.72,meters*.000362);
   landing={center:goal,factor:to};
   function frame(t){
     const u=still()?1:W.clamp((t-begin)/duration,0,1);
     const k=u*u*u*(10+u*(6*u-15));
     // Ease the apparent scale along a logarithmic arc. Limit the lift
     // smoothly near overview so the camera never hits a zoom floor.
     const low=W.mix(Math.log(from),Math.log(to),k);
     factor=u===1?to:Math.exp(low*(1.-lift*4*k*(1-k)));
     center=u===1?goal:W.lerp(origin,goal,k);
     draw();
     if(u===1){flight=0;landing=null}
     else flight=requestAnimationFrame(frame);
   }
   flight=requestAnimationFrame(frame);
 }
 // Interpolate inverse magnification. Keeping it linear with map
 // coordinates holds the point under the wheel or pinch midpoint.
 const current=()=>[...center,1/factor];
 function animate(now){
    if(document.hidden||EV.dialog.open)held.clear();
    for(const [key,from] of held){
       if(now<=from)continue;
       const ms=Math.min(53,now-from);
       step(key,ms*.0067);held.set(key,now);
    }
    if(response.active()){
       const [x,z,span]=response.step(now);
       center=[x,z];factor=1/span;
       draw();
    }
    if(held.size||response.active())flight=requestAnimationFrame(animate);
    else{flight=0;pending=null}
 }
 function apply(next,tau){
    if(landing)stop();
    // Clamp the destination before easing so a sustained press doesn't
    // build up hidden travel at the boundary when direction reverses.
    const [x,z,k]=next;
    next=[...contain(x,z,scale/(factor*k),surface.clientWidth,surface.clientHeight),k];
    if(still()){
       stop();center=next.slice(0,2);factor=1/next[2];draw();return;
    }
    pending=next;
    response.aim(current(),next,tau);
    if(!flight)flight=requestAnimationFrame(animate);
 }
 function zoom(k,tau=32,anchor){
    const [x,z,span]=pending||current(),next=W.clamp(span*k,1/8.2,1);
    let dx=0,dz=0;
    if(anchor&&span!==next){
       const rect=surface.getBoundingClientRect();
       const d=(span-next)*factor/scale;
       dx=(anchor.x-rect.left-rect.width*.5)*d;
       dz=(anchor.y-rect.top-rect.height*.5)*d/.9;
       if(Math.abs(dx)+Math.abs(dz)>.01)changed=true;
    }
    apply([x+dx,z+dz,next],tau);
 }
 function drag(dx,dy,multi=false,tau=13){
    const [x,z,span]=pending||current(),d=span*factor/scale;
    changed=true;
    apply([x-dx*d,z-dy*d/.9,span],multi?17:tau);
 }
 function step(k,amount=1){
    if(['+','=','-','_'].includes(k))zoom(Math.pow(k==='+'||k==='='?.79:1/.79,amount),37);
    else{
       const h=({a:1,d:-1,ArrowLeft:1,ArrowRight:-1})[k]||0;
       const v=({w:1,s:-1,ArrowUp:1,ArrowDown:-1})[k]||0;
       if(h||v)drag(h*amount*66,v*amount*66,false,35);
    }
 }
 function key(k,event){
    if(k==='r'||k==='Home'){if(plots())visit(active);else choose(place('valley-overview'));return}
    if(!event||still())return step(k);
    if(event.repeat)return;
    step(k);
    if(pending)held.set(k,performance.now()+122);
 }
 function release(){held.clear()}
 surface.addEventListener('blur',release,{signal});
 document.addEventListener('visibilitychange',release,{signal});
 document.addEventListener('evprefs',()=>{if(still())release()},{signal});
 W.gestures(surface,{key,releaseKey:k=>held.delete(k),zoom,drag,anchor:true},signal);
 const observer=new ResizeObserver(draw);observer.observe(surface);
 surface.addEventListener('layoutchange',draw,{signal});
 signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
 visit(selected,true);
 if(previous){
   if(previous.map){
     center=previous.map.center.slice();factor=previous.map.factor;changed=previous.map.changed;
   }else if(previous.pose&&(selected.landmark||previous.free)){
     center=north(...(previous.foot?.eye||previous.pose));factor=previous.foot?5.7:W.clamp(908/previous.pose[5],1.7,5.7);
   }
   draw();
 }
 return {key,visit,zoom,pan:drag,inspect:features.at,outline:features.outline,
    pointAt:(u,v)=>[center[0]+(u-.5)*surface.clientWidth/scale,center[1]+(v-.5)*surface.clientHeight/(scale*.9)],
    screenAt:([x,z])=>[.5+(x-center[0])*scale/surface.clientWidth,.5+(z-center[1])*scale*.9/surface.clientHeight],
    fly:point=>visit(active,false,point),
    // The title and URL change on departure. If a named flight is cut
    // short by a page switch, return at that destination. Water entry
    // and free exploration still use the point currently on screen.
    snapshot:(finish=false)=>{
       const at=finish&&!changed&&landing;
       return {center:[...(at?at.center:center)],factor:at?at.factor:factor,changed,paused:water.paused()};
    }};
}
// Derive the route from the room tree, including the channel below the reef.
const dives=Object.keys(W.rooms).filter(id=>W.rooms[id].water!=null).sort((a,b)=>W.rooms[b].view[1]-W.rooms[a].view[1]);
function shore(id){
 while(W.rooms[id]?.water!=null)id=W.rooms[id].outside;
 return id;
}
const waters=new Set([...dives,...Object.keys(W.gardenRooms||{}),'plunge-pool','waterfall','waterfall-lake','mirror-lake-aerial','rainbow-river','estuary',
 'upper-falls','headwater-reservoir','alpine-spring',...W.inletSites.map(s=>s.id)]);
const waves='<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6q2.5-3 5 0t5 0 5 0 5 0M12 11v10m-5-5 5 5 5-5"/></svg>';
function divesMenu(current,go,swim,surface=false,watch,refresh){
 const active=dives.includes(current);
 const back=active?place(shore(current)):null;
 const d=sheet('Underwater worlds',`
   <button class="btn" type="button" id="free-swim">${surface?icon('up',19)+'Surface here':waves+'Free swim here'}</button>
   ${back?`<button class="surface-link btn" data-dive="${back.id}">${icon('up',19)} Surface at ${back.title}</button>`:''}
   <p class="note" id="about-diving">${surface?'Come up at your current position or choose an underwater destination.':'Swim at this point or in nearby deeper water. For a guided view, choose a destination below.'}</p>
   <div role="group" aria-label="Dive guide" class="dive-tabs">
     <button id="show-worlds" type="button" aria-controls="dive-worlds" aria-pressed="true">Destinations</button>
     <button id="show-animals" type="button" aria-controls="dive-animals" aria-pressed="false">Wildlife</button>
   </div>
   <section id="dive-worlds" aria-label="Dive destinations"><div class="dives-list">${dives.map(id=>{
     const q=place(id),site=place(W.rooms[id].outside);
     return `<button type="button" class="dive-place" data-dive="${id}" ${id===current?'aria-current="true"':''}>
       ${EV.saver()?waves:`<img alt="" width="93" height="59" src="${photo(id,320)}">`}
       <span>${q.title}<small>${id===current?'Here · Reset view':dives.includes(site.id)?'Deep water':site.title}</small></span>
       ${icon(id===current?'reset':'right',18)}
     </button>`;
   }).join('')}</div>
   <p class="note">Open Dive again to surface or change worlds. On the 3D view, U opens this menu. E rises and Q descends.</p></section>
   <section id="dive-animals" aria-label="Wildlife" hidden>
     ${W.habitats.map(([title,keys])=>`<h3 class="habitat">${title}</h3><div class="dives-list">${keys.map(key=>{
       const q=W.watchSites[key];
       return `<button type="button" class="dive-place" data-animal="${key}" ${key==='sharks'&&W.hideSharks?'hidden':''}>
       ${EV.saver()?waves:`<img alt="" width="105" height="60" loading="lazy" src="assets/world/watch-${key}.webp?v=${W.rev}">`}
       <span>${q.name}<small>${q.where}</small></span>${icon('right',18)}
     </button>`}).join('')}</div>`).join('')}
     <label class="wild-choice"><input type="checkbox" id="hide-sharks" ${W.hideSharks?'checked':''}>Hide sharks for this visit</label>
     <p class="note">The animals follow modelled paths through a fictional valley. The dive lamp works below 206 metres.</p>
   </section>`,'dives-sheet');
 const about=$('#about-diving',d),blurb=about.textContent;
 for(const tab of ['worlds','animals']){
    $('#show-'+tab,d).onclick=()=>{
       for(const k of ['worlds','animals']){
          $('#show-'+k,d).setAttribute('aria-pressed',String(k===tab));
          $('#dive-'+k,d).hidden=k!==tab;
       }
       about.textContent=tab==='worlds'?blurb:EV.still()||EV.saver()?'Choose an animal to visit its habitat. Motion starts paused.':'Pick a view. Turn or swim to leave a group. Use Help in the water for field notes.';
    };
 }
 $('#hide-sharks',d).onchange=e=>{
    W.hideSharks=e.currentTarget.checked;
    $('[data-animal="sharks"]',d).hidden=W.hideSharks;
    refresh?.();
 };
 for(const b of $$('[data-animal]',d))b.onclick=()=>{d.close();watch(b.dataset.animal)};
 $('#free-swim',d).onclick=()=>{d.close();swim()};
 for(const button of $$('[data-dive]',d))button.onclick=()=>{d.close();go(place(button.dataset.dive))};
}
// Anchor the cut-glass glint to a detail on each model. Do not put it
// on the reference picture, on a map or in the district planner.
const secrets={
 'central-plaza':[[1.41,100,-64.66],'A flight of butterflies in the Tree of Life'],
 'grand-gate-closed':[[-125.617,27.067,852.82],'A paw print drawn by fireflies'],
 'rainbow-bridge':[[9.9,75.664,540],'A double rainbow beyond the bridge']
};
const found=new Set();
function help(is3D){
 sheet(is3D?'Moving in 3D':'Using the map',`
  <p>Select a point with one tap or click. Double-tap, double-click or use the button to fly there. With the view focused, Enter selects the center and Enter again flies. Choose a destination from <b>Places</b>. ${is3D?'Choose Walk at the gate, bridge, fountain, oasis or lake to visit at eye level. Paths switches between walks. W and S follow the path. A and D sidestep. Drag to look around. Use the slider to move to a point, or the arrows beside Walk to jump between stops. Escape on the scene returns you to orbit.</p><p>Follow the river from Alpine Spring to the sea using the next destination at each stop. At Rainbow Bridge you can also cross to the plaza. Choose a lake, river or waterfall in Places, or select visible water. Dive and the U shortcut appear there and let you swim freely or visit five underwater worlds. Open Dive again to surface. View scene opens the reference image. Press C in 3D to compare a place with its image or film clip.':'Earth opens the globe, where you can mark a place for a remembrance. The valley map faces north. Select a marker to focus on the site. Pan away and Explore here takes you to the crosshair. Select water first to use Dive or U for underwater destinations in 3D. Return brings you back to your selected place. Pause map water stops the shimmer. In reduced motion the water starts still.'}</p>
  ${is3D?`<p>For an unobstructed view, use the four corners above the scene or press H. Pause and restore stay available. Press H again or Escape to bring back the controls.</p>
     <p>Look for a golden glint at a landmark. Touch it or press G on the view to reveal or hide a surprise. Try the jewel on Rainbow Bridge. <b>${found.size} of ${Object.keys(secrets).length} found this visit.</b></p>`:''}
  <dl class="directions">
   <dt>Drag</dt><dd>${is3D?'Orbit the selected point, or look around indoors and underwater. Shift-drag, right-drag or use two fingers to travel.':'Move across the valley.'}</dd>
   <dt>Zoom</dt><dd>Pinch, scroll or use + and −.</dd>
   <dt>Keyboard</dt><dd>Focus the ${is3D?'3D view':'map'}. ${is3D?'Arrows turn and tilt. W A S D move. Underwater, E rises and Q dives.':'Use arrows or W A S D to pan.'} Press R to reset. ${is3D?'Press Space to pause a flight and look around with the arrows. Space resumes and Escape skips to the destination.':''}</dd>
  </dl>
  <p class="note">This is a landscape prototype. The markers represent landmarks. People and pets are decorative and can be hidden in Visit preferences. Individual memorial plots have no verified positions in this geography.</p>
  <button class="btn" data-close>Back to the valley</button>`);
}
// The reference stays separate from the live scene and is only loaded on request.
function compare(s,surface,control,signal,leave){
 const chapter=geography.film.find(c=>c.sceneIds.includes(s.id));
 const host=surface.parentNode;
 const pane=document.createElement('section');
 pane.className='compare-scene';
 pane.setAttribute('aria-label',s.title+' comparison');
 pane.innerHTML=`<div class="reference"><img alt="${EV.escape(s.text)}" src="${photo(s.id)}"></div>
   <div class="sides"><span id="compare-source">Reference image</span><span>3D prototype</span></div>
   <div class="split-line"></div>
   <input id="divider" type="range" min="0" max="100" value="50" aria-label="Reference image width" aria-describedby="compare-help">
   <div class="compare-foot">
    <div><h2>${s.title}</h2><p id="compare-help">Slide to compare. Drag the 3D view to look around.</p></div>
    <div class="compare-tools">
     <button type="button" id="compare-still">${icon('landscape',17)}Still</button>
     ${chapter?'<button id="compare-film" type="button"></button>':''}
     ${circle('reset','Reset 3D view','id="compare-reset"')}
     ${circle('close','Close comparison','id="compare-exit"')}
    </div>
   </div>
   <span role="status" class="compare-warning" hidden></span>`;
 host.classList.add('comparing');
 host.append(pane);
 const split=$('#divider',pane),image=$('.reference img',pane);
 const warning=$('.compare-warning',pane);
 const still=$('#compare-still',pane),film=$('#compare-film',pane),label=$('#compare-source',pane);
 function update(){
   const v=+split.value;
   pane.style.setProperty('--split',v+'%');
   split.setAttribute('aria-valuetext',v+'% reference, '+(100-v)+'% 3D');
   pane.classList.toggle('only-model',v===0);
   pane.classList.toggle('only-source',v===100);
 }
 split.oninput=update;
 update();
 let video=null;
 function contents(){
   const show=!!video&&!video.hidden;
   const moving=show&&!video.paused;
   if(film)film.innerHTML=icon(moving?'pause':'play',16)+(moving?'Pause film':'Play film');
   still.setAttribute('aria-pressed',String(!show));
   label.textContent=show?'Reference film':'Reference image';
 }
 function photoOnly(){
   if(video){video.hidden=true;video.pause()}
   warning.hidden=true;
   contents();
 }
 function unavailable(){
   photoOnly();
   warning.hidden=false;
   warning.textContent='Film unavailable. Showing the reference image.';
 }
 async function play(){
   if(!video){
     video=document.createElement('video');
     video.muted=true;video.playsInline=true;
     video.setAttribute('aria-label',s.title+' · Silent reference clip');
     video.onplay=video.onpause=video.onended=contents;
     video.onerror=unavailable;
     video.src='assets/film/chapters/'+chapter.id+'-'+(EV.saver()?'small':'valley')+'.mp4';
     image.after(video);
   }
   video.hidden=false;
   warning.hidden=true;
   if(video.paused){
     try{await video.play()}catch(e){if(e.name!=='AbortError'&&!signal.aborted)unavailable()}
   }else video.pause();
   contents();
 }
 image.onerror=()=>{
   warning.textContent='Reference image unavailable.';
   warning.hidden=false;
 };
 still.onclick=photoOnly;
 if(film)film.onclick=play;
 contents();
 $('#compare-reset',pane).onclick=()=>control.key('r');
 $('#compare-exit',pane).onclick=leave;
 function conceal(){if(document.hidden)video?.pause()}
 function preferences(){
   if(EV.still()||EV.saver())video?.pause();
   image.src=photo(s.id);
 }
 document.addEventListener('visibilitychange',conceal);
 document.addEventListener('evprefs',preferences);
 split.focus({preventScroll:true});
 function dispose(){
   if(video){
     video.onerror=video.onplay=video.onpause=video.onended=null;
     video.pause();video.removeAttribute('src');video.load();
   }
   document.removeEventListener('visibilitychange',conceal);
   document.removeEventListener('evprefs',preferences);
   signal.removeEventListener('abort',dispose);
   pane.remove();
   host.classList.remove('comparing');
 }
 signal.addEventListener('abort',dispose,{once:true});
 return dispose;
}
// One entrance to the book and guest options from both valley views.
// Read the current tour chapter on activation, without copying a pet's
// name, coordinates or draft text into an address or transient menu.
function memorialChoices(signal,current,plots){
 const tools=$('#mast .tools');
 const trigger=document.createElement('button');
 trigger.id='valley-heart';trigger.type='button';trigger.className='circle';
 trigger.title='Remember a pet, leave a ball or give';
 trigger.setAttribute('aria-label',trigger.title);
 trigger.setAttribute('aria-haspopup','dialog');
 trigger.innerHTML=icon('heart',20)+'<span>Remember</span>';
 tools.prepend(trigger);
 signal.addEventListener('abort',()=>trigger.remove(),{once:true});
 trigger.onclick=()=>{
   const stop=$('#tour-stops');
   const tour=stop&&(location.hash.endsWith('/scenic')?W.scenic:W.circuit);
   const p=tour?place(tour.chapters[+stop.value]?.id):current();
   const rate=k=>Math.round(100*EV.catalog.SPLITS[k].charity)+'%';
   function link(hash,symbol,title,details){
     return `<a href="#${hash}">${icon(symbol,21)}<span>${title}<small>${details}</small></span>${icon('arrow',18)}</a>`;
   }
   const label=p?EV.escape(p.title):'Exploring freely';
   const context=!p?'Choose a place from the valley':p.garden?'Sample garden · No plot assigned':'Memorial setting';
   const view=EV.saver()?'':`<img alt="" src="${photo(p?.id||'valley-overview',innerWidth>650?960:320)}">`;
   const create=p?`<a class="btn" id="remember-here" href="#remember/${p.id}">${icon('heart',18)}Remember a pet here</a>`:
       `<button type="button" class="btn" id="remember-here" aria-haspopup="dialog">${icon('grid',18)}Choose a setting</button>`;
   const ball=EV.ballPresent();
   const d=sheet('Remember a pet',`
     <div class="memory-links">
       <div class="memory-start">
         <div class="memory-here">${view}<span><small>${context}</small>${label}</span></div>
         ${create}
         <p class="note">Free and saved in this browser. Add a photo, a story or a plot idea. You can change the setting later.</p>
         <div class="memory-books">
           <a class="memory-book" href="#memorials">${icon('book',18)} My memorials</a>
           <a class="memory-book memory-demo" href="#visit/${p?.id||'central-plaza'}">${icon('cube',18)} 3D preview</a>
         </div>
       </div>
       <div class="memory-offers">
         <button id="memory-plots" type="button" aria-haspopup="dialog">${icon('list',21)}<span>Explore memorial plots<small>Compare prices or visit a sample garden</small></span>${icon('arrow',18)}</button>
         ${link('giving/ball','paw',ball?'Visit your tennis ball':'Leave a tennis ball',ball?'Rainbow River · Pick it up anytime':'Free at Rainbow River · This browser only')}
         ${link('giving/guest','leaf','Plan a guest donation',rate('donation')+' of net to charity · No account needed')}
         ${link('shop/pair','heart','Pet & owner designs','Matching bandana and T-shirt concepts')}
         ${link('shop','bag','Design a keepsake',rate('merch')+' of net to charity · Guest studio')}
       </div>
     </div>
     <p class="note memory-terms">Charity shares are estimates after processing. No payments, plot sales or orders are available here.</p>`,'valley-memory');
   if(!p)$('#remember-here',d).onclick=()=>guide(s=>{location.hash='remember/'+s.id},{title:'Choose a memorial setting'});
   $('#memory-plots',d).onclick=()=>stop?$('#tour-plots').click():plots(p);
 };
}
// Give a failed canvas its own exit. Stop motion and release the old scene
// before offering a map or a fresh canvas. No profile or storage is required.
function interrupted(at,suffix,started,tour){
 const label=started?'3D view interrupted':'3D is unavailable here';
 document.title=label+' · Eternal Valley';
 main.innerHTML=`<section class="lost-view on-dark" aria-labelledby="lost-title">
   <img src="${photo(at.id,EV.saver()?320:960)}" alt="">
   <div id="preparing">
    <p>${EV.escape(at.title)}</p>
    <h1 id="lost-title" tabindex="-1">${label}</h1>
    <div class="line">
     <a class="btn light" href="#map/${at.id}${suffix}">${icon('map',18)}Open the map</a>
     <button class="btn ghost" id="retry">Try 3D again</button>
    </div>
   </div>
 </section>`;
 $('#retry').onclick=()=>{
   if(tour)transfer={mode:'world',id:at.id,tour};
   EV.render();
 };
 $('#lost-title').focus({preventScroll:true});
}
function mount(id,page,is3D,detail){
 const scene=is3D?new AbortController():null;
 const signal=scene?.signal||page;
 const release=()=>scene.abort();
 if(scene)page.addEventListener('abort',release,{once:true});
 // A landmark can have several public stops. Accept its own atlas key
 // on an incoming link, then keep every subsequent link on the scene ID.
 const requested=place(id);
 let selected=requested||EV.places.find(p=>id&&p.site===id)||place('valley-overview');
 if(id&&!requested){
    if(selected.site!==id)detail='';
    history.replaceState(null,'','#'+(is3D?'world':'map')+'/'+selected.id+(detail?'/'+detail:''));
 }
 let control,display,sceneEngine,land,swimming=null;
 let preparingSample=false;
 async function inspectSample(request){
   if(preparingSample||signal.aborted)return;
   if(!control||!sceneEngine){EV.notify('The valley is still loading. Try again in a moment.');return}
   const origin=selected,key=district;
   preparingSample=true;
   try{
      const module=name=>load('js/world/'+name+'.js?v='+W.rev);
      if(!display){
         await module('exhibit');
         await module('markers');
         if(signal.aborted)return;
         display=W.exhibit.showroom(sceneEngine,land,surface,control,signal);
      }
      if(selected===origin&&district===key&&!free&&!journey&&!EV.dialog.open)display(request);
   }catch(e){
      if(!signal.aborted){EV.notify('The example garden could not open. You can still plan this plot.');request.back()}
   }finally{preparingSample=false}
 }
 const mode=is3D?'world':'map';
 let previous=transfer?.id===selected.id?transfer:null;
 let free=false,journey=false;
 const locations=EV.plotLocations;
 signal.addEventListener('abort',EV.removeInset,{once:true});
 const starting=detail?.startsWith('plots-')?detail.slice(6):'';
 let district=starting&&locations.key(selected,starting)===starting?starting:'';
 const mapped=is3D&&mapFlight?.id===selected.id?mapFlight:null;
 mapFlight=null;
 const arrival=EV.plotArrival?.hash===location.hash&&EV.plotArrival?.row.district===district;
 EV.plotArrival=null;
 const suffix=()=>district?'/plots-'+district:'';
 function openDistrict(p,key){
   district=locations.key(p,key);
   choose(p);
 }
 function markers(p){
   if(!district)return choose(p);
   const keys=locations.forSite(p.site);
   const use=k=>{
     const position=EV.places.find(s=>s.site===p.site&&s.districts.includes(k));
     openDistrict(position,k);
   };
   if(keys.length===1)return use(keys[0]);
   if(!keys.length)return;
   const d=sheet('Choose a district',`<p>${EV.escape(p.landmark.name)} links to these catalog districts. This marker identifies the landmark only.</p><div class="menu-list">${keys.map(k=>`<button class="menu-item" type="button" data-district="${k}"><span>${EV.escape(locations.title(k))}</span>${icon('right',18)}</button>`).join('')}</div>`);
   $$('[data-district]',d).forEach(b=>b.onclick=()=>{d.close();use(b.dataset.district)});
 }
 function toggle(){
   const places=$('.places-button'),button=$('.plots-button');
   $('.explorer').classList.toggle('plot-mode',!!district);
   places.innerHTML=icon('grid',18)+(district?'Districts':'Places');
   button.innerHTML=icon(district?'close':'list',18)+(district?'Exit':'Plots');
   if(district){
     button.removeAttribute('aria-haspopup');
     button.setAttribute('aria-label','Exit plot districts');
   }else{
     button.setAttribute('aria-haspopup','dialog');
     button.removeAttribute('aria-label');
   }
 }
 function offerDistricts(p){
   const key=locations.key(p);
   if(key)openDistrict(p,key);
   else locations.directory('',p,openDistrict);
 }

 transfer=null;
 const stageHeading=is3D?'Valley in 3D':'Valley map';
 main.innerHTML=`<div class="explorer on-dark ${mode}">
  <h1 class="sr">${stageHeading}</h1>
  ${is3D?`<canvas id="surface" tabindex="0" aria-label="3D valley" aria-describedby="nav-help"></canvas><div id="preparing" role="status"><span>Building the valley…</span></div>`:
    `<div id="surface" tabindex="0" aria-label="Map of the valley" aria-describedby="nav-help" role="region">
       <img class="map-image" src="assets/world/relief${EV.saver()?'-lite':''}.webp?v=${W.rev}" alt="" draggable="false">
       <canvas aria-hidden="true" id="map-water"></canvas><div class="pins"></div>
     </div>`}
  <p class="sr" id="nav-help">Use the arrows to ${is3D?'turn and tilt':'move'}. Use W A S D to move, plus and minus to zoom and R to reset. On water, U opens underwater worlds. Enter selects the center or flies to your selection. Double-tap or double-click to fly. The Places menu lists all destinations.</p>
  <div class="view-focus" aria-hidden="true"><span>${is3D?'3D view · Arrows orbit · WASD moves':'Map · Arrow keys pan'} · + / − zoom</span></div>
  <div class="atlas-top">
   <nav class="modes" aria-label="Valley view"><a id="flat" ${!is3D?'aria-current="page"':''}>${icon('map',18)}Map</a><a id="model" ${is3D?'aria-current="page"':''}>${icon('cube',18)}3D</a>${is3D?'<a id="walk-mode" title="Walk this path (F)" hidden>Walk</a>':'<a id="atlas-earth" href="#earth" title="A place on Earth">'+icon('globe',18)+'Earth</a>'}</nav>
   <button type="button" class="places-button" aria-haspopup="dialog">${icon('grid',18)}Places</button>
   <button type="button" class="plots-button" aria-haspopup="dialog">${icon('list',18)}Plots</button>
   <button type="button" id="dive" hidden data-control aria-haspopup="dialog" aria-keyshortcuts="U" title="Underwater worlds (U)">${waves}Dive</button>${is3D?`<button type="button" id="tour-mode" title="Guided 3D tour (T)" data-control aria-keyshortcuts="T">${icon('play',15)}Tour</button>`:''}
   ${circle('info','How to navigate','id="how"')}
  </div>
  ${is3D?`<button id="glint" type="button" aria-label="Reveal a secret" aria-pressed="false" aria-keyshortcuts="G" hidden>
      <svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40">
        <path fill="#fcd78a" stroke="#fff9df" stroke-width="1" d="M20 3Q21 19 33 20Q21 21 20 37Q19 21 7 20Q19 19 20 3Z"/>
        <path d="M20 8L21.4 18.6L28 20L21.4 21.4L20 32L18.6 21.4L12 20L18.6 18.6Z" fill="#fff"/>
        <path fill="none" stroke="#fee9af" d="M14 14l12 12m0-12L14 26"/>
      </svg></button><span id="discovery" class="sr" role="status"></span>`:''}
  <div class="atlas-side" aria-label="View controls" role="group">
    ${circle('plus','Zoom in','data-control data-zoom="0.79"')}
    ${circle('minus','Zoom out','data-control data-zoom="1.27"')}
    ${is3D?circle('up','Swim up (E)','data-depth data-control data-key="e" hidden')+circle('down','Swim down (Q)','data-depth data-control data-key="q" hidden'):''}
    ${circle('reset','Reset view','data-control data-key="r"')}
    ${is3D?circle('pause','Pause scene animation','id="motion" data-control'):circle('pause','Pause map water','id="map-motion"')}
  </div>
  ${is3D?`<div id="walk-panel" hidden>
    <div class="path-label"><div class="walk-heading">
      <span>3D prototype</span>
      <button id="path-switch" type="button" aria-haspopup="dialog">Paths ${icon('down',15)}</button>
      <button id="walk-garden" type="button" aria-haspopup="dialog" hidden><b>Sample</b> plot</button>
    </div><h2 id="walk-name" aria-live="polite"></h2></div>
    <div class="path-controls">
      <div class="walk-caption"><span id="walk-to"></span><span id="walk-count"></span></div>
      <input type="range" id="walk-distance" aria-label="Position along path" min="0" step="0.5">
      <div class="walk-buttons">
       ${circle('left','Previous stop','data-foot="prev"')}
       <button type="button" data-foot="toggle" class="btn light" id="walk-toggle">Walk</button>
       ${circle('right','Next stop','data-foot="next"')}
       <button type="button" class="circle" id="gait" data-foot="speed">1×</button>
       <button type="button" class="circle" id="walk-reverse" data-foot="reverse"><svg aria-hidden="true" width="21" height="21" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 19v-5a7 7 0 0 0-7-7H4m5-5L4 7l5 5"/></svg></button>
       ${circle('compass','Face the path','data-foot="ahead"')}
      </div>
    </div>
  </div>`:''}
  <div class="atlas-bottom">
    <div class="arrival-info"><div class="location-copy" aria-live="polite"><span id="view-type"></span><h2 id="location-title"></h2></div>
    <div class="line" id="location-actions"></div></div>
    <div class="atlas-nav">
      ${is3D?`<button class="move-mode" data-control aria-pressed="false" title="Switch arrow controls between orbit and travel">Orbit</button>`:''}
      <div class="direction-wheel">
       ${['Left','Up','Down','Right'].map(name=>circle(name.toLowerCase(),name,`data-control data-key="Arrow${name}"`)).join('')}
      </div>
    </div>
  </div>
 </div>`;
 const fromPlay=EV.takeTourPlay?.()&&is3D&&detail==='tour';
 const restored=is3D?takeReturn():null;
 const opening=is3D?W.takeOpening():null;
 const slot=$('#surface');
 const surface=opening?.canvas||slot;
 if(opening?.canvas){
    surface.removeAttribute('aria-hidden');
    for(const attr of slot.attributes)surface.setAttribute(attr.name,attr.value);
    slot.replaceWith(surface);
 }
 // On a short screen use the free end of the navigation row before
 // covering the view. The available width changes as Walk, Dive, the
 // depth controls and labels appear. Keep the keyboard order intact.
 if(is3D){
    const pane=surface.closest('.world'),bar=$('.atlas-top'),buttons=$('.atlas-side'),info=$('#how');
    const pack=new ResizeObserver(()=>{
       if(signal.aborted)return;
       const rect=bar.getBoundingClientRect();
       let fits=false;
       if(rect.width&&pane.clientHeight<=610&&pane.clientWidth<=840&&getComputedStyle(buttons).flexDirection==='row'){
          const left=Math.max(...Array.from(bar.children,el=>el===info?0:el.getBoundingClientRect().right));
          fits=left+info.offsetWidth+buttons.offsetWidth+17<=rect.right;
       }
       pane.classList.toggle('tools-inline',fits);
    });
    for(const element of [pane,bar,...bar.children,buttons])pack.observe(element);
    signal.addEventListener('abort',()=>pack.disconnect(),{once:true});
 }
 let dismiss=null;

 // A single tap offers the same action as double-tap, without moving
 // or loading a new place. Drop the offer when the camera changes.
 const chip=document.createElement('button');
 chip.type='button';chip.id='fly-pick';chip.hidden=true;
 chip.setAttribute('aria-live','polite');
 // A keyboard selection is the next Tab stop, ahead of the map pins.
 if(is3D)surface.after(chip);else $('.pins',surface).before(chip);
 let tapped=null;
 function clearPick(){
    if(!tapped)return;
    if(tapped.feature?.plot)(is3D?sceneEngine:control)?.outline();
    if(document.activeElement===chip)surface.focus({preventScroll:true});
    chip.hidden=true;tapped=null;showDive();
 }
 function offerPick(u,v,target){
    if(!target)return clearPick();
    showTools?.();
    endHover();
    tapped=target;showDive();
    const info=target.feature?.information;
    const heading=info?info.heading:target.destination?.title;
    const name=heading&&(target.label.toLowerCase().includes(heading.toLowerCase()))?info?.note||info?.tag:heading;
    chip.classList.toggle('with-caption',!!name);
    chip.innerHTML=icon('pin',16)+'<span>'+(name?'<small>'+EV.escape(name)+'</small>':'')+EV.escape(target.label)+'</span>'+icon('arrow',16);
    if(target.feature?.plot)(is3D?sceneEngine:control)?.outline(target.feature.id);
    const w=surface.clientWidth,h=surface.clientHeight;
    const x=u*w,y=v*h,head=$('#mast').clientHeight;
    chip.hidden=false;
    const half=chip.offsetWidth/2;
    const left=W.clamp(x,half+10,w-half-10);
    const radius=chip.offsetHeight*.5;
    const above=y>head+2*radius+34;
    const top=above?y-radius-28:y+radius+28;
    chip.style.left=left+'px';chip.style.top=W.clamp(top,head+radius+5,h-radius-5)+'px';
 }
 function flyPick(target){
    clearPick();
    if(target.previewGarden)return previewGarden();
    if(target.swimPoint){swimming?.go(target.swimPoint);return}
    const {destination,pose,point}=target;
    if(!is3D){
       if(destination)markers(destination);
       else control.fly(point);
       return;
    }
    if(destination)choose(destination,{direct:true,reframe:true});
    else choose(selected,{direct:true,reframe:true,pose,sight:target.sight});
 }
 function mapPick(b,p=place(b.dataset.landmark)){
    const box=b.getBoundingClientRect(),frame=surface.getBoundingClientRect();
    const u=(box.left+box.width/2-frame.left)/frame.width;
    const v=(box.top+box.height/2-frame.top)/frame.height;
    if(tapped?.destination===p&&performance.now()-tapped.when<480)flyPick(tapped);
    else offerPick(u,v,{destination:p,label:'Fly to '+p.title,when:performance.now(),
       feature:{id:W.features.ids[p.id],information:EV.inspect.landmark(p,{linked:EV.plotLocations.forSite(p.site)})}});
 }
 function mapTarget(u,v,point=control.pointAt(u,v)){
    const feature=control.inspect(u,v)?.feature;
    const destination=feature?.place;
    // A building is a direct destination. A water or terrain point
    // keeps the exact location selected on the map.
    if(destination&&feature.building&&(!district||locations.forSite(destination.site).length))
       return {feature,destination,label:'Fly to '+destination.title};
    return {feature,point,label:'Zoom here',waterAnchor:feature?.water?{map:point}:null};
 }
 chip.onclick=()=>{if(tapped)flyPick(tapped)};
 function tap(u,v,prior){
    if(!control||dismiss||walking||journey||EV.dialog.open||
       surface.closest('.sampling')||is3D&&district)return clearPick();
    if(closeTour)return tourPick?.(u,v,prior);
    if(prior&&prior===tapped){flyPick(prior);return}
    let pick;
    if(is3D){
       if(!sceneEngine)return;
       try{
          const hit=sceneEngine.probePoint(u,v);
          if(swimming){
             const swimPoint=hit&&swimming.swimTo(hit.point);
             if(swimPoint)pick={swimPoint,label:'Swim here'};
          }else{
             pick=selected.garden&&!free&&hit?.feature?.place?.id===selected.id?
                {previewGarden:true,label:'Preview a plot'}:W.flightTarget(hit,control.snapshot(),land,selected);
             if(pick&&hit?.feature?.water)pick.waterAnchor={actual:[hit.point[0],hit.point[2]]};
          }
          if(pick&&hit.feature)pick.feature=hit.feature;
       }catch(e){
          clearPick();
          EV.notify('Choose a destination from Places.');
          return;
       }
       if(pick?.destination)pick.label='Fly to '+pick.label;
    }else pick=mapTarget(u,v);
    offerPick(u,v,pick);
    return pick;
 }
 const endHover=EV.inspect.surface(surface,signal,(u,v)=>{
    if(!is3D){
       const hit=control.inspect(u,v);
       const [x,z]=control.pointAt(u,v);
       if(!hit?.feature)return null;
       return {feature:W.features.hover(hit.feature,x,z),outline:hit.outline};
    }
    if(!sceneEngine)return;
    try{
       const hit=sceneEngine.probePoint(u,v);
       if(!hit)return;
       if(!hit.feature?.plot&&(hit.camera.inside||hit.camera.underwater||hit.depth<112))return;
       return {feature:W.features.hover(hit.feature,hit.point[0],hit.point[2]),outline:sceneEngine.outline};
    }catch{ /* Free exploration remains usable without readback. */ }
 },()=>!!control&&!tapped&&!dismiss&&!journey&&!swimming&&!walking&&!closeTour&&!document.body.classList.contains('view-only'));
 const showTools=is3D?EV.scenery(surface,signal,()=>{endHover();clearPick()}):null;
 memorialChoices(signal,()=>free?null:selected,p=>EV.districtGuide(p,offerDistricts,openGardens));
 W.taps(surface,signal,tap,clearPick,is3D?null:mapPick);
 // Clear a destination before the swim controls consume movement keys
 // and turn the camera away from the selected point.
 surface.addEventListener('keydown',e=>{
    if(e.target!==surface||e.altKey||e.ctrlKey||e.metaKey||e.repeat||EV.dialog.open||dismiss||journey||walking||surface.closest('.sampling'))return;
    if(e.key==='Enter'){
       e.preventDefault();
       if(closeTour)tourPick?.(.5,.5,null,true);
       else if(tapped)flyPick(tapped);
       else tap(.5,.5,null);
    }else if(['Escape','Home','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','=','-','_'].includes(e.key)||
             e.key.length===1&&'wasdr'.includes(e.key.toLowerCase())||
             swimming&&['e','q'].includes(e.key.toLowerCase()))clearPick();
 },{signal,capture:true});
 chip.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||EV.dialog.open)return;
    if(e.key==='Escape'){e.preventDefault();clearPick()}
    if(e.key.toLowerCase()==='u'&&!diveButton.hidden){
       e.stopPropagation();e.preventDefault();diveButton.click();
    }
 },{signal});
 window.addEventListener('resize',clearPick,{signal});
 document.addEventListener('pointerdown',e=>{
    if(!chip.contains(e.target)&&e.target!==surface&&!e.target.closest('.geo-pin,#dive'))clearPick();
 },{signal});


 const glint=$('#glint');
 let discovery=null,unlocking=false,lastPin='';
 function conceal(){
    if(!glint)return;
    if(discovery)sceneEngine.reveal(null);
    if(document.activeElement===glint)surface.focus({preventScroll:true});
    discovery=null;glint.hidden=true;
    glint.setAttribute('aria-label','Reveal a secret');
    glint.setAttribute('aria-pressed','false');
    $('#discovery').textContent='';
 }
 function glintPosition(v,cam,flying){
    const secret=secrets[selected.id];
    if(!secret||district||journey||free||walking||dismiss||flying){
       if(!glint.hidden)glint.hidden=true;
       return;
    }
    const [u,j,depth]=W.project(secret[0],cam);
    const ref=W.preset(selected.id);
    // A glint belongs to the opening elevation, not the far side of
    // the building. Allow some orbit and zoom around the first view.
    const visible=depth>2&&u>.115&&u<.818&&j>.17&&j<.766&&
       Math.cos(v[3]-ref[3])>.745&&Math.abs(v[4]-ref[4])<.58;
    if(glint.hidden===visible)glint.hidden=!visible;
    if(!visible)return;
    const pos=(100*u).toFixed(4)+'% '+(100*j).toFixed(4)+'%';
    if(pos===lastPin)return;
    lastPin=pos;
    [glint.style.left,glint.style.top]=pos.split(' ');
 }
 if(glint)glint.onclick=async()=>{
    if(unlocking||glint.hidden&&!discovery||!sceneEngine)return;
    const key=selected.id;
    const feedback=$('#discovery');
    if(discovery){
       sceneEngine.reveal(null);
       discovery=null;
       glint.setAttribute('aria-pressed','false');
       glint.setAttribute('aria-label','Reveal a secret');
       feedback.textContent='Surprise hidden';control.wake();
       return;
    }
    unlocking=true;
    try{
       if(!W.discoveries)await load('js/world/discoveries.js?v='+W.rev);
       if(signal.aborted||glint.hidden||key!==selected.id||district||dismiss||walking)return;
       const state=control.timing();
       sceneEngine.reveal(key,state.time,state.paused||EV.still()||EV.saver());
       discovery=key;found.add(key);
       const title=secrets[key][1];
       feedback.textContent=title+'. '+found.size+' of '+Object.keys(secrets).length+' found.';
       glint.setAttribute('aria-label',title);
       glint.setAttribute('aria-pressed','true');control.wake();
    }catch(e){
       if(!signal.aborted)EV.notify('The surprise could not appear. Try again in a moment.');
    }finally{unlocking=false}
 };

 let closeTour=null,startingTour=false,tourPick=null,visitKey=null,recovery=null;
 async function startTour(here=true,resume=null){
   if(!is3D||!control||swimming||startingTour||closeTour||journey||walking||dismiss||district||surface.closest('.sampling')||signal.aborted)return;
   const origin=selected;
   startingTour=true;
   const entry=$('#tour-mode');
   entry.setAttribute('aria-busy','true');
   try{
      await Promise.all(['tour','tour-view'].map(k=>load('js/world/'+k+'.js?v='+W.rev)));
      // A menu can open while the route is loading. The tour driver
      // holds its first frame and watches the dialog until it closes.
      if(signal.aborted||selected!==origin||swimming||journey||walking||dismiss||district||surface.closest('.sampling'))return;
      clearPick();conceal();
      const before=location.hash,previousTitle=document.title;
      function leave(at,cam,aim){
         if(!closeTour)return;
         closeTour();closeTour=null;tourPick=null;
         history.replaceState(null,'','#world/'+origin.id);
         document.title=previousTitle;
         if(at){
            if(!cam){
               selected=at;previous=null;journey=false;
               surface.classList.remove('roaming');
               history.replaceState(null,'','#world/'+at.id);
               control.visit(at.id,true);describe();
            }else choose(at,{direct:true,reframe:true,camera:cam,pose:aim?.pose,sight:aim?.sight});
         }
         surface.focus({preventScroll:true});
      }
      const openPlots=(p,explore)=>EV.districtGuide(p,s=>{
         leave();
         offerDistricts(s);
      },()=>guide(explore,{current:p.id,gardens:true}));
      function openDive(at,cam){
         divesMenu(at.id,p=>leave(p,cam),()=>{
            leave();
            selected=at;previous=null;journey=false;
            control.visit(at.id,true);describe();
            beginSwim({id:at.id,keep:true,crossing:true},cam);
         },false,key=>{leave();watchWildlife(key,cam)},wildlifeChange);
      }
      visitKey=++visitNumber;
      closeTour=W.watchTour({surface,control,visitKey,field:land,id:here?selected.id:'valley-overview',
            signal,leave,openPlots,openDive,waters,waves,resume});
      if(!closeTour){EV.intro?.remove();history.replaceState(null,'',before);return}
      // A single tap leaves playback alone. Keep the first hit while
      // the tour camera moves. Fly from the actual last frame.
      tourPick=(u,v,prior,keyboard=false)=>{
         let chosen=prior;
         if(!chosen||chosen.owner!==closeTour){
            let hit;
            try{hit=sceneEngine.probePoint(u,v)}catch{return}
            if(!hit)return;
            const stop=W.circuit.chapters[+$('#tour-stops').value];
            chosen={hit,owner:closeTour,place:place(stop.id)};
            if(!keyboard)return chosen;
         }
         const {hit,place:at}=chosen,from=sceneEngine.lastView();
         if(!from)return;
         if(from.underwater&&hit.camera.underwater){
            const point=W.swimToward(land,from,hit.point);
            if(!point)return EV.notify('Choose a point in deeper water.');
            leave(at);
            beginSwim({toward:point},from);
            return;
         }
         const cam=hit.camera;
         const view=W.vista([...cam.eye,...cam.target]);
         if(cam.inside)view.push(cam.inside.code,1);
         const aim=W.flightTarget(hit,view,land,at);
         if(aim)leave(aim.destination||at,from,aim);
      };
   }catch(error){
      if(signal.aborted)return;
      EV.intro?.remove();control.inspect(null);
      $('.circuit')?.remove();surface.parentNode.classList.remove('touring');
      history.replaceState(null,'','#world/'+selected.id);
      EV.notify('The tour could not open. You can still explore the valley.');
   }finally{entry.removeAttribute('aria-busy');startingTour=false}
 }
 if(is3D)$('#tour-mode').onclick=()=>startTour();


 function endCompare(focus=true){
   if(!dismiss)return;
   dismiss();dismiss=null;control?.wake();
   history.replaceState(null,'','#world/'+selected.id);
   if(focus)surface.focus({preventScroll:true});
 }
 function startCompare(){
   if(!is3D||!control||swimming||!selected.photo||district||journey||free||dismiss||walking||closeTour||surface.closest('.sampling'))return;
   conceal();
   dismiss=compare(selected,surface,control,signal,endCompare);
   history.replaceState(null,'','#world/'+selected.id+'/compare');
 }
 if(is3D)document.addEventListener('keydown',e=>{
   if(EV.dialog.open||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
   if(dismiss&&(e.key==='Escape'||e.key.toLowerCase()==='c')){
     e.preventDefault();endCompare();
   }else if(e.key.toLowerCase()==='c'&&e.target===surface){
     startCompare();
   }
 },{signal});
 const controls=$$('[data-control]');
 let travel=false;
 const panel=$('#walk-panel'),enter=$('#walk-mode'),gardenStop=$('#walk-garden');
 let walking=false,lastMarker='',lastTime=-1,lastState='';
 const diveButton=$('#dive');
 let wetCenter=false,wetCheck=0;
 function showDive(){
    const wet=!!swimming||(tapped?!!tapped.feature?.water||waters.has(tapped.destination?.id):free?wetCenter:waters.has(selected.id));
    const hide=!wet||!!walking||!!journey||!!dismiss;
    if(diveButton.hidden===hide)return;
    if(hide&&document.activeElement===diveButton)surface.focus({preventScroll:true});
    diveButton.hidden=hide;
    if(!is3D&&control)surface.dispatchEvent(new Event('layoutchange'));
 }
 function probeMap(){
    if(!free||!control||signal.aborted)return;
    wetCenter=!!control.inspect(.5,.5)?.feature?.water;
    showDive();
 }
 signal.addEventListener('abort',()=>clearTimeout(wetCheck),{once:true});
 surface.addEventListener('featuresready',()=>{
    // A first tap requests the feature layer. Resolve only the still
    // selected point, retaining its identity for a second tap.
    if(!is3D&&control&&tapped?.point&&!tapped.feature){
       const [u,v]=control.screenAt(tapped.point);
       const target=mapTarget(u,v,tapped.point);
       if(target.feature)offerPick(u,v,Object.assign(tapped,target));
    }
    probeMap();
 },{signal});
 function walkAvailable(){
    showDive();
    if(!is3D)return;
    const tour=$('#tour-mode');
    tour.hidden=!!swimming||!!district||journey||walking||!!dismiss;
    const label=(selected.extension&&selected.id!=='baal-interior')||selected.garden?'Start the 3D tour from the beginning':'Start the 3D tour here';
    if(tour.getAttribute('aria-label')!==label){
       tour.setAttribute('aria-label',label);
       tour.title=label+' (T)';
    }
    enter.hidden=!!swimming||!control||!W.walks?.[selected.id]||!!district||free||journey||!!dismiss;
    enter.href='#world/'+selected.id+'/walk';
    $('.modes').classList.toggle('can-walk',!enter.hidden);
 }
 function updateWalkAddress(r){
    const detail=W.walkDetail(r);
    history.replaceState(null,'','#world/'+selected.id+'/'+detail);
    $('#flat').href='#map/'+selected.id;
    $('#model').href='#world/'+selected.id;
    walkAvailable();
    enter.href=location.hash;
 }
 function updateWalk(r){
    if(!r||!walking)return;
    const {key,arc,s,i,stations,near,pace,go,direction}=r;
    const marker=key+'-'+near[0];
    if(marker!==lastMarker){
       lastMarker=marker;
       $('#walk-name').textContent=near[1];
       document.title=near[1]+' · Walk · Eternal Valley';
       if(near[2]!==selected.id)selected=place(near[2]);
       if(selected.garden)gardenStop.setAttribute('aria-label','Sample plot at '+near[1]);
       updateWalkAddress(r);
    }
    // A station name can stay on screen for hundreds of metres. Offer
    // the sample while the visitor is actually alongside the courtyard.
    const atCourt=selected.garden&&Math.abs(s-near[0])<=24;
    if(gardenStop.hidden===!!atCourt){
       if(!atCourt&&document.activeElement===gardenStop)$('#path-switch').focus({preventScroll:true});
       gardenStop.hidden=!atCourt;
    }
    const n=Math.round(s*2);
    const state=[key,go,pace,direction,EV.still()||EV.saver(),i,s-stations[i][0]>.1,s>=arc-.1].join('-');
    if(lastState!==state){
       lastState=state;
       const still=EV.still()||EV.saver();
       const label=still?'Step':go?'Pause':'Walk';
       const action=$('#walk-toggle');
       action.innerHTML=icon(go?'pause':still?'up':'play',15)+label;
       action.setAttribute('aria-label',still?'Step along the path':go?'Pause walking':'Start walking');
       $('#gait').hidden=still;
       $('#gait').textContent=pace+'×';
       $('#gait').title='Change walking speed, currently up to '+pace+'×';
       $('#gait').setAttribute('aria-label',$('#gait').title);
       const prev=stations.findLast(row=>row[0]<s-.1);
       const next=stations.find(row=>row[0]>s+.1);
       for(const [name,row] of [['prev',prev],['next',next]]){
          const b=$('[data-foot="'+name+'"]');
          b.title=(name==='prev'?'Previous stop':'Next stop')+(row?' · '+row[1]:'');
          b.setAttribute('aria-label',b.title);
          b.setAttribute('aria-disabled',String(!row));
       }
       $('#walk-to').textContent='To '+(direction===1?stations.at(-1):stations[0])[1];
       $('#walk-reverse').title='Turn around and walk toward '+(direction===1?stations[0]:stations.at(-1))[1];
       $('#walk-reverse').setAttribute('aria-label',$('#walk-reverse').title);
       $('#walk-distance').max=Math.round(arc*2)*.5;
       lastTime=-1;
    }
    if(lastTime!==n){
       const slider=$('#walk-distance');
       slider.value=s;
       slider.setAttribute('aria-valuetext',Math.round(s)+' of '+Math.round(arc)+' metres · '+near[1]);
       slider.style.setProperty('--covered',(s/arc*100).toFixed(2)+'%');
       $('#walk-count').textContent=Math.round(s)+' / '+Math.round(arc)+' m';
       lastTime=n;
    }
 }
 function stopWalking(){
    if(!walking)return;
    walking=false;
    panel.hidden=true;
    $('.explorer').classList.remove('on-foot');
    $('#model').setAttribute('aria-current','page');
    enter.removeAttribute('aria-current');
 }
 function startWalking(previous=null,focus=true){
    if(!is3D||!control||swimming||district||free||journey||dismiss||walking)return;
    const report=control.startWalk(selected.id,previous);
    if(!report)return;
    conceal();
    walking=true;
    lastTime=-1;lastMarker=lastState='';
    $('.explorer').classList.add('on-foot');
    $('#model').removeAttribute('aria-current');
    enter.setAttribute('aria-current','page');
    panel.hidden=false;
    $('.view-focus span').textContent='W S move · Arrows look · Space walks · Esc exits';
    $('#nav-help').textContent='Walk along the path with W and S. Use A and D to sidestep. Look with the arrows or drag. Space starts or pauses walking, or takes one step with reduced motion. Plus and minus zoom. R resets. Visit the water to dive. Escape returns to the 3D overview of the nearest stop.';
    updateWalk(report);
    if(focus)surface.focus({preventScroll:true});
 }
 // Only share a named section in the address. Selected water columns
 // and a swimmer's position are transient, like the orbit camera.
 function waterAnchor(){
    if(tapped?.waterAnchor)return tapped.waterAnchor;
    if(tapped?.destination)return {id:tapped.destination.id};
    if(!free)return {id:selected.id,keep:true};
    const v=control.snapshot();
    return is3D?{actual:[v[0],v[2]]}:{map:v.center};
 }
 function waterSection(x,z){
    return place(W.inletSite(x,z)|| (z< -1475?'alpine-spring':z< -1302?'upper-falls':
       z< -918?'headwater-reservoir':z< -570?'waterfall':z>814?'estuary':
       x>432&&z<500?'waterfall-lake':'rainbow-river'));
 }
 function finishSwim(pose){
    endHover();clearPick();
    swimming.dispose();swimming=null;
    selected=waterSection(pose[0],pose[2]);
    history.replaceState(null,'','#world/'+selected.id);
    control.visit(selected.id,true,{pose});
    wetCenter=true;describe();track(true);
    surface.focus({preventScroll:true});
 }
 function wildlifeChange(){
    if(W.hideSharks&&swimming?.report().following==='sharks')swimming.detach();
    control.wake();
 }
 function leaveAnimal(){
    if(!swimming||!location.hash.includes('/watch-'))return;
    history.replaceState(null,'','#world/'+selected.id+'/swim');
    document.title='Free swim · Valley in 3D · Eternal Valley';
 }
 function watchWildlife(key,from=sceneEngine.lastView(),instant=false,resume=null){
    if(!Object.hasOwn(W.watchSites,key))return;
    const site=W.watchSites[key];
    const target=resume||W.watchPoint(key,land,control.timing().time,surface.clientWidth/Math.max(1,surface.clientHeight));
    if(!target){
       EV.notify('This group is hidden. You can change that in Dive under Wildlife.');
       history.replaceState(null,'','#world/'+selected.id+suffix());return;
    }
    const point={...target,wildlife:true};
    if(swimming){
       if(!swimming.go(point,key)){EV.notify('Choose a clearer spot to dive.');return}
    }else{
       beginSwim({resume:point,animal:key},from,instant);
       if(!swimming)return;
    }
    selected=place(site.home);previous=null;
    history.replaceState(null,'','#world/'+selected.id+'/watch-'+key);
    $('#flat').href='#map/'+selected.id;$('#model').href='#world/'+selected.id;
    document.title=site.name+' · Wildlife · Eternal Valley';
    surface.focus({preventScroll:true});
 }
 function beginSwim(anchor,from=sceneEngine.lastView(),instant=false){
    if(walking||journey||dismiss||swimming||closeTour||signal.aborted)return;
    const launch=anchor?.resume?{point:anchor.resume}:W.divePoint(land,anchor,from);
    const deck=launch&&W.swimDeck({field:land,point:launch.point,from,canvas:surface,
       control,signal,finish:finishSwim,instant,animal:anchor?.animal,released:leaveAnimal});
    if(!deck){
       history.replaceState(null,'','#world/'+selected.id+suffix());
       EV.notify('Too shallow here. Select deeper water or choose a destination in Dive.');
       surface.focus({preventScroll:true});return;
    }
    swimming=deck;
    endHover();clearPick();conceal();previous=null;district='';free=true;
    surface.classList.remove('roaming');
    EV.removeInset();toggle();
    for(const b of $$('[data-depth]'))b.hidden=true;
    walkAvailable();
    const start=anchor?.actual||anchor?.map||anchor?.resume;
    if(start||!waters.has(selected.id)){
       // The camera can still be in flight, so use the intended column.
       const q=launch.point;
       if(typeof q!=='string')selected=waterSection(q.x,q.z);
    }
    history.replaceState(null,'','#world/'+selected.id+'/swim');
    $('#flat').href='#map/'+selected.id;$('#model').href='#world/'+selected.id;
    document.title='Free swim · Valley in 3D · Eternal Valley';
    if(launch.nearby)EV.notify('Starting in deeper water beside your selection.');
 }
 if(!is3D){
    $('#dive').onclick=()=>{
       const anchor=waterAnchor();
       divesMenu(null,p=>{
          mapFlight={...control.snapshot(),id:p.id};
          location.hash='#world/'+p.id;
       },()=>{
          mapFlight={...control.snapshot(),id:selected.id,swim:anchor};
          location.hash='#world/'+selected.id+'/swim';
       },false,key=>{
          const id=W.watchSites[key].home;
          mapFlight={...control.snapshot(),id,animal:key};
          location.hash='#world/'+id+'/watch-'+key;
       });
    };
    surface.addEventListener('keydown',e=>{
       if(!diveButton.hidden&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat&&!EV.dialog.open&&e.key.toLowerCase()==='u'){
          e.preventDefault();$('#dive').click();
       }
    },{signal});
 }else{
    $('#dive').onclick=()=>{
       const anchor=waterAnchor();
       divesMenu(free||swimming?null:selected.id,p=>{
         district='';
         choose(p);
       },()=>swimming?swimming.rise():beginSwim(anchor),!!swimming,key=>watchWildlife(key),wildlifeChange);
    };
    gardenStop.onclick=previewGarden;
    $('#path-switch').onclick=()=>{
       control.step('stop');
       const {near,stations}=control.walking();
       const order=p=>p.joins?0:p.same?1:2;
       const paths=control.paths().sort((a,b)=>order(a)-order(b));
       const linked=paths.filter(p=>p.joins).length;
       const d=sheet('Walking paths',`<label for="walk-stops" class="path-field">Jump to a stop on this path</label>
         <div class="path-options"><select id="walk-stops">${stations.map(([s,title],j)=>
            `<option value="${j}" ${near===stations[j]?'selected':''}>${title}</option>`).join('')}</select>
            <button id="go-stop" class="btn dark">Go</button></div>
         <div class="menu-list paths-list">${paths.map((p,i)=>`
           ${i===linked+1?'<h3>Other starting points</h3>':''}
           <button class="menu-item" data-switch="${i}" ${p.same?'aria-current="true"':''} ${p.joins?'data-here':''}>
            <span>${p.ends[0]} to ${p.ends[1]}<small>${p.same?'Current path':p.joins?'Continue here':'Go to '+p.label} · ${Math.round(p.arc).toLocaleString('en-US')} m</small></span>
            ${icon(p.same?'check':'right',18)}
           </button>`).join('')}</div>
         <p class="note">The arrows beside Walk move between stops. At a junction you can change paths in place. Faster walks slow down at tight turns.</p>`,'path-sheet');
       $('#go-stop',d).onclick=()=>{
          const index=Number($('#walk-stops',d).value);
          d.close();
          control.step('ahead');
          control.step('seek',stations[index][0]);
          surface.focus({preventScroll:true});
       };
       $$('[data-switch]',d).forEach(b=>b.onclick=()=>{
          const p=paths[+b.dataset.switch];
          d.close();
          if(p.same){surface.focus({preventScroll:true});return}
          stopWalking();selected=place(p.id);previous=null;
          startWalking(p.state);
       });
    };
    enter.onclick=e=>{
       if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
       e.preventDefault();startWalking();
    };
    $('#model').onclick=e=>{
       if(!walking&&!swimming||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
       e.preventDefault();
       if(swimming)swimming.rise();else choose(selected);
    };
    $$('#walk-panel [data-foot]').forEach(b=>b.onclick=()=>{
       if(b.getAttribute('aria-disabled')==='true')return;
       control.step(b.dataset.foot);
    });
    const slider=$('#walk-distance');
    slider.oninput=()=>control.step('seek',+slider.value===+slider.max?Infinity:+slider.value);
    slider.addEventListener('pointerdown',()=>control.step('stop'));
    surface.addEventListener('keydown',e=>{
       if(e.metaKey||e.altKey||e.ctrlKey||e.repeat||EV.dialog.open||dismiss)return;
       if(closeTour||surface.closest('.sampling'))return;
       const k=e.key.toLowerCase();
       if(k==='t'){e.preventDefault();startTour();return}
       if(k==='g'&&(!glint.hidden||discovery)){
          e.preventDefault();glint.click();return;
       }
       if(k==='u'&&!diveButton.hidden){
          e.preventDefault();$('#dive').click();return;
       }
       if(k==='f'||k==='escape'&&walking){
          e.preventDefault();
          if(walking)choose(selected);
          else if(!enter.hidden)startWalking();
       }
    },{signal});
 }
 function renderBall(present){
    W.ballShown=present;
    const btn=$('#bank-toggle');
    if(btn)btn.textContent=present?'Pick up ball':'Leave a ball';
    control?.wake();
 }
 if(is3D){
    W.ballShown=EV.ballPresent();
    EV.watchBall(signal,renderBall);
 }
 function openGardens(){
    guide(choose,{current:selected.id,gardens:true});
 }
 function previewGarden(){
    if(!selected.garden||!is3D||journey||!control||EV.dialog.open)return;
    if(walking)control.step('stop');
    EV.gardenCatalog.showPlot(selected,inspectSample,()=>{
       const back=walking&&!gardenStop.hidden?gardenStop:$('#garden-preview');
       (back||surface).focus({preventScroll:true});
    });
 }
 function portraitActions(s){
    const panel=$('#location-actions');
    function action(id,label,fn,primary=false){
       const b=document.createElement('button');
       b.id=id;b.type='button';b.className='btn portrait-action '+(primary?'light':'ghost');
       b.textContent=label;b.onclick=fn;
       if(primary)panel.prepend(b);else panel.append(b);
    }
    if(s.garden){
       if(is3D)action('garden-preview','Preview a plot',previewGarden,true);
       action('other-gardens','Gardens',openGardens);
       for(const b of $$('.portrait-action',panel))b.setAttribute('aria-haspopup','dialog');
    }else if(s.focus){
       const parent=place(W.closeups[s.id].outside);
       panel.replaceChildren();
       if(s.id==='river-bank'){
         action('bank-toggle',W.ballShown?'Pick up ball':'Leave a ball',()=>{
            const change=!W.ballShown,saved=EV.setBall(change);
            renderBall(change);
            EV.notify((change?'Ball left by the river.':'Ball picked up.')+(saved?' Only in this browser.':' Storage unavailable. This visit only.'));
         },true);
         const link=document.createElement('a');
         link.href='#giving/ball';link.className='btn ghost portrait-action';link.textContent='Tributes';
         panel.append(link);
       }
       action('back-wide',studies[s.id].back,()=>choose(parent),s.id!=='river-bank');
    }else if(is3D&&s.id==='plunge-pool')action('above-pool','To the falls',()=>choose(place('waterfall')),true);
    else if(is3D&&s.id==='baal-temple'){
       // Enter the room, or follow the existing route to the sea.
       const portal=$('#connection');
       portal.className='btn light';panel.prepend(portal);
       $('#onward').className='btn ghost';
       action('coastal-shelf','Coastal shelf',()=>choose(place('underwater-bathymetric'),{connection:true}));
    }
    else{
       const view=Object.keys(studies).find(id=>W.closeups?.[id]?.outside===s.id);
       if(view)action(studies[view].button,studies[view].label,()=>choose(place(view)));
    }
 }
 // Recompute from the current destination on changes of place and
 // of movement mode. Close-up cameras can only orbit their subject.
 function showArrowMode(room){
   const mode=$('.move-mode');
   mode.hidden=!!room?.focus;
   if(mode.hidden)travel=false;
   const verb=room&&!room.focus?'Look':'Orbit';
   mode.textContent=travel?'Travel':verb;
   mode.setAttribute('aria-pressed',String(travel));
   mode.title=room?.water!=null?'Switch arrow controls between looking and swimming':room?
      'Switch arrow controls between looking and walking':'Switch arrow controls between orbit and travel';
   for(const b of $$('.direction-wheel button')){
      const dir=b.dataset.key.slice(5).toLowerCase();
      b.title=travel?'Move '+({up:'forward',down:'backward'}[dir]||dir):verb+' '+dir;
      b.setAttribute('aria-label',b.title);
   }
 }
 function viewKeys(room){
   const dive=room?.water!=null;
   $('.view-focus span').textContent=room?.focus?'Arrows orbit · + / − zoom · R resets':dive?'Arrows look · WASD swims · E up · Q down':room?'Interior · Arrows look · WASD walks · + / − zoom':'3D view · Arrows orbit · WASD moves · + / − zoom';
   $('#nav-help').textContent=(room?.focus?'Drag or use arrows to orbit the subject.':dive?'Use arrows to look around, W A S D to swim. E rises, Q dives.':room?'Inside, use arrows to look around. W A S D walk.':'Use arrows to turn and tilt. W A S D move.')+' Use plus and minus to zoom and R to reset. Space pauses or resumes a flight. Escape skips to the destination. Press T for a guided tour. On water, press U to dive or surface. Press C to compare with a reference if available. Enter selects the center or flies to your selection. Double-tap or double-click to fly. The Places menu lists all destinations.';
   showArrowMode(room);
 }
 function describe(){
   const s=selected;free=false;walkAvailable();
   toggle();EV.removeInset();
   $('.district-cost')?.remove();$('.district-view')?.remove();
   $('#flat').href='#map/'+s.id+suffix();
   $('#model').href='#world/'+s.id+suffix();
   surface.closest('.explorer').classList.toggle('portrait-view',is3D&&!journey&&s.id==='kaya-portrait');
   const room=W.rooms?.[s.id]||W.closeups?.[s.id]||W.gardenRooms?.[s.id];
   const route=is3D&&W.routes?.[s.id];
   const link=is3D&&connections[s.id];
   const water=s.id.startsWith('underwater');
   const dive=room?.water!=null;
   for(const b of $$('[data-depth]'))b.hidden=!dive;
   const indoor=s.id.endsWith('interior');
   $('#view-type').textContent=is3D?'3D prototype'+(s.garden?' · Sample garden':room?.focus?s.id==='river-bank'?' · This browser only':room.macro||room.canopy?' · Up close':'':link?' · '+link[2]:s.id==='mirror-lake-aerial'?' · Aerial view':s.extension?' · New landscape':water?' · Surface view':indoor?' · Exterior':''):s.garden?'Valley map · Sample garden':'Valley map · North up';
   $('#location-title').textContent=room?s.title:s.landmark?.name||'The whole valley';
   if(is3D)viewKeys(room);
   $('#location-actions').innerHTML=`${link?`<button type="button" class="btn light" id="connection">${link[1]}</button>`:''}${!is3D?`<a class="btn light" href="${$('#model').hash}">${icon('cube',18)}Explore in 3D</a>`:''}${s.photo?`<a class="btn ghost" href="#place/${s.id}">${icon('landscape',19)}View scene</a>`:''}
    ${is3D&&!link?`<a class="btn ghost" href="#map/${s.id}">${icon('map',18)}Map</a>`:''}`;
   if(!is3D&&s.id==='waterfall-lake'&&!district){
      const link=document.createElement('a');
      link.id='overhead-lake';link.href='#world/mirror-lake-aerial';link.className='btn ghost';link.textContent='From above';
      $('#location-actions .light').after(link);
   }
   if(link)$('#connection').onclick=()=>choose(place(link[0]),{connection:true});
   if(route){
     const button=(leg,id)=>{
       const next=document.createElement('button');
       next.type='button';next.className=id==='onward'?'btn light':'btn ghost';next.id=id;
       next.textContent=leg.label;
       next.setAttribute('aria-label',leg.label+' · '+place(leg.to).title);
       next.onclick=()=>choose(place(leg.to),leg);
       return next;
     };
     if(link)$('#connection').className='btn ghost';
     else $('#location-actions a[href^="#map/"]')?.remove();
     const next=button(route,'onward');
     $('#location-actions').prepend(next);
     if(route.branch)next.after(button(route.branch,'downstream'));
   }
   if((is3D||s.garden)&&!district)portraitActions(s);
   if(district)locations.districtControls(district,s,is3D,openDistrict,inspectSample);
   document.title=$('#location-title').textContent+' · '+stageHeading+' · Eternal Valley';
 }
 function track(value){
   if(value&&!is3D){clearTimeout(wetCheck);wetCheck=setTimeout(probeMap,119)}
   if(free===value){if(value)showDive();return}
   free=value;walkAvailable();
   if(value)conceal();
   const label=$('#view-type'),a=$('#location-actions a');
   surface.classList.toggle('roaming',value);
   if(!value){describe();return}
   surface.closest('.explorer').classList.remove('portrait-view');
   if(is3D&&!swimming)viewKeys(null);
   for(const b of $$('[data-depth]'))b.hidden=true;
   for(const btn of $$('.portrait-action'))btn.remove();
   $('#overhead-lake')?.remove();$('#connection')?.remove();$('#onward')?.remove();$('#downstream')?.remove();
   label.textContent=is3D?'3D prototype · Free view':'Map · Explore from the crosshair';
   $('#location-title').textContent='Exploring freely';
   if(district){EV.removeInset();$('#location-actions').replaceChildren()}
   else if(!is3D)a.innerHTML=icon('cube',18)+'Explore here';
   const home=document.createElement('button');
   home.className='btn ghost';
   home.textContent='Return to '+selected.title;
   home.onclick=()=>choose(selected);
   const photoLink=$('#location-actions a[href^="#place/"]');
   if(photoLink)photoLink.replaceWith(home);
   else $('#location-actions').append(home);
   document.title='Exploring freely · '+stageHeading+' · Eternal Valley';
 }
 function choose(p,via=null){
   endHover();clearPick();
   if(swimming){
     via={direct:true,reframe:true,camera:swimming.camera()};
     swimming.dispose();swimming=null;
   }
   if(is3D&&!via)via={direct:true,reframe:walking||free||journey};
   conceal();stopWalking();
   surface.classList.remove('roaming');
   selected=p;previous=null;
   history.replaceState(null,'','#'+mode+'/'+p.id+suffix());
   journey=control?.visit(is3D?p.id:p,false,via)??!!(control&&via&&!EV.still()&&!EV.saver());
   describe();
   if(journey){
     for(const b of $$('[data-depth]'))b.hidden=true;
     $('#view-type').textContent='3D prototype · Traveling to';
     if(via?.pose)$('#location-title').textContent='Selected view';
     $('#location-actions').innerHTML='<button class="btn light" id="hold-flight">Pause flight</button><button class="btn ghost" id="arrive">Skip flight</button>';
     $('#hold-flight').onclick=()=>{control.toggleFlight();surface.focus({preventScroll:true})};
     $('.view-focus span').textContent='Space pauses · Escape skips the flight';
     $('#arrive').onclick=()=>{control.visit(p.id,true,via);surface.focus({preventScroll:true})};
   }
   surface.focus({preventScroll:true});
 }
 surface.addEventListener('flightchange',()=>{
   if(!journey||!$('#hold-flight'))return;
   const held=control.flightHeld();
   $('#hold-flight').textContent=held?'Resume flight':'Pause flight';
   $('#view-type').textContent=held?'3D prototype · Paused on the way to':'3D prototype · Traveling to';
   $('.view-focus span').textContent=held?'Arrows look · + / − zoom · Space resumes':'Space pauses · Escape skips the flight';
 },{signal});
 main.addEventListener('evplaces',event=>{
    if(closeTour||!control||$('#retry'))return;
    event.preventDefault();
    guide(p=>{
       endCompare(false);
       const sample=$('#end-sample');
       const camera=sample&&sceneEngine?.lastView();
       if(sample){
          sample.click();
          if(EV.dialog.open)EV.dialog.close();
       }
       district='';
       choose(p,camera?{direct:true,reframe:true,camera}:null);
    },{current:selected.id});
 },{signal});
 $('.places-button').onclick=()=>district?locations.directory(district,selected,openDistrict):guide(choose,{current:selected.id});
 $('.plots-button').onclick=()=>{
   if(!district)return EV.districtGuide(free?null:selected,offerDistricts,openGardens);
   district='';
   choose(selected);
 };
 $('#how').onclick=()=>{
    if(swimming){$('#water-help').click();return}
    help(is3D);
    if(!is3D||walking||journey||district||!control)return;
    const button=document.createElement('button');
    button.type='button';button.className='btn';button.id='guide-tour';
    button.innerHTML=icon('play',16)+'Guided tour in 3D';
    $('.sheet-title',EV.dialog).after(button);
    button.onclick=()=>{EV.dialog.close();startTour(false)};
 };
 describe();
 controls.forEach(btn=>{btn.disabled=true});
 function connect(value){
   control=value;
   controls.forEach(btn=>{
    btn.disabled=false;
    if(btn.dataset.zoom)btn.onclick=()=>{clearPick();control.zoom(+btn.dataset.zoom)};
    if(btn.dataset.key)btn.onclick=()=>{
      clearPick();
      let key=btn.dataset.key;
      if(travel)key=({ArrowUp:'w',ArrowLeft:'a',ArrowDown:'s',ArrowRight:'d'})[key]||key;
      control.key(key);
    };
   });
   if(!is3D)return;
   $('.move-mode').onclick=()=>{
     travel=!travel;
     showArrowMode(free?null:W.rooms?.[selected.id]||W.closeups?.[selected.id]||W.gardenRooms?.[selected.id]);
   };
   walkAvailable();
   function motion(){
     const b=$('#motion'),paused=control.paused();
     glint.classList.toggle('rest',paused);
     b.innerHTML=icon(paused?'play':'pause',18);b.title=(paused?'Animate':'Pause')+' scene animation';b.setAttribute('aria-label',b.title);
   }
   $('#motion').onclick=()=>{control.pause();motion()};motion();
   document.addEventListener('evprefs',motion,{signal});
 }
 signal.addEventListener('abort',()=>{
   transfer=null;
   const [next,key]=location.hash.slice(1).split('/');
   const viaEarth=!is3D&&next==='earth';
   const destination=next==='map'&&!key?'valley-overview':key;
   if(closeTour){rememberTour(visitKey,recovery||closeTour.snapshot(),next);return}
   if(!control||(!viaEarth&&(!['place','film','map','world'].includes(next)||selected.id!==destination)))return;
   if(is3D){
     if(swimming){
        const r=swimming.report();
        if(r.phase==='swimming'){
           transfer={mode,id:selected.id,pose:[r.x,r.water,r.z,r.yaw,.85,231],
              timing:control.timing(),free:true,swim:{x:r.x,y:r.y,z:r.z,yaw:r.yaw,pitch:r.pitch,
                 framing:r.framing,atLine:r.atLine,koiLine:r.atLine&&r.watching}};
           return;
        }
     }
     const pose=control.snapshot();
     const same=previous?.pose?.length===pose.length&&previous.pose.every((v,i)=>v===pose[i]||Math.abs(v-pose[i])<.0001);
     transfer={mode,id:selected.id,pose,foot:control.onFoot(),timing:control.timing(),map:same&&previous.map?{...previous.map,changed:false}:null,free};
   }else{
      const map=control.snapshot(true);
      transfer={mode,id:selected.id,map,viaEarth,pose:previous?.pose,foot:previous?.foot,
         timing:previous?.timing,free,swim:!map.changed?previous?.swim:null};
   }
 },{once:true});
 if(is3D)document.addEventListener('evrecord',e=>{
    if(!control||e.detail?.district!==district)return;
    choose(selected,{direct:true,reframe:true});
 },{signal});
 if(!is3D){connect(aerial(surface,signal,selected,markers,previous,track,()=>district,mapPick));return}
 function fail(){
   if(signal.aborted)return;
   // Preserve the actual look and in-flight position before the old
   // controller is disposed. Both Retry and history must return paused
   // after a graphics loss, even if the interrupted tour was playing.
   const point=closeTour?.snapshot()||previous?.tour||restored;
   recovery=point?{...point,running:false}:null;
   const at=recovery?place(recovery.id)||selected:selected;
   EV.intro?.remove();
   if(EV.dialog.open)EV.dialog.close();
   page.removeEventListener('abort',release);
   release();
   interrupted(at,suffix(),!!control,recovery);
 }
 surface.addEventListener('webglcontextlost',e=>{e.preventDefault();fail()},{signal});
 async function start(){
   const gl=surface.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'default'});
   if(!gl)throw Error('WebGL 2 required');
   // Fetch the route while loading scenery. Its camera can then own the
   // first frame instead of briefly showing the free orbit camera.
   const route=(detail==='tour'||detail==='scenic')&&Promise.allSettled(['tour','tour-view'].map(f=>load('js/world/'+f+'.js?v='+W.rev)));
   if(!W.renderer||!W.structures||!W.programs)await Promise.all(['shaders','structures','render'].map(f=>load('js/world/'+f+'.js?v='+W.rev)));
   // Adopt the shared model before an outgoing Home visit releases it.
   const assets=await W.data(signal);
   if(route)await route;
   if(signal.aborted)return;
   const engine=opening?.engine||await W.renderer(surface,assets,gl,false,signal);
   if(signal.aborted){engine?.dispose();return}
   sceneEngine=engine;land=assets.field;
   let initial=previous?.pose?.slice()||W.preset(selected.id);
   if(previous?.map?.changed){
     const point=W.atlasPoint(land,...previous.map.center);
     // A panned map represents an outdoor point, even if the last
     // 3D visit was inside a building or beneath the water.
     const yaw=W.roomFor(initial)?0:initial[3];
     const pitch=W.roomFor(initial) ? .68 : W.clamp(initial[4],.48,1.23);
     initial=[...point,yaw,pitch,W.clamp(910/previous.map.factor,130,1020)];
   }
   track(!!previous?.free);
   connect(W.orbit(surface,engine,assets.field,selected.id,signal,(v,cam,flying,onFoot)=>{
     if(onFoot){updateWalk(onFoot);return}
     if(flying){glintPosition(v,cam,true);return}
     if(journey){
       journey=false;
       if(document.activeElement?.matches('#arrive,#hold-flight'))surface.focus({preventScroll:true});
       describe();
     }
     const ref=W.preset(selected.id);
     if(!W.roomFor?.(v))wetCenter=land.height(v[0],v[2],true)-land.height(v[0],v[2])>.26;
     track(!W.roomFor(v)&&(!!W.roomFor(ref)||Math.hypot(v[0]-ref[0],v[2]-ref[2])>Math.min(18,v[5]*.06)));
     glintPosition(v,cam,false);
   },initial,opening?{time:opening.clock}:previous?.timing,()=>choose(selected,{direct:true,reframe:true})));
   // Record the actual handoff even when the visit began on the map.
   // An untouched trip to 3D and back preserves the original projection
   // and zoom, without estimating them again from the orbit radius.
   if(previous?.map&&!mapped)previous.pose=control.snapshot();
   $('#preparing').hidden=true;
   if(mapped){
     const [x,y,z]=W.atlasPoint(land,...mapped.center);
     const from=W.bounded([x,y+52,z,.018,1.127,W.clamp(1590/mapped.factor,198,1810)]);
     if(mapped.animal)watchWildlife(mapped.animal,W.camera(from,land,surface.clientWidth/Math.max(1,surface.clientHeight)));
     else if(mapped.swim)beginSwim(mapped.swim,W.camera(from,land,surface.clientWidth/Math.max(1,surface.clientHeight)));
     else choose(selected,{direct:true,reframe:true,from});
     surface.focus({preventScroll:true});
   }
   else if(previous?.swim?.koiLine&&selected.id===W.watchSites.koi.home&&(!detail||detail==='watch-koi'))
       watchWildlife('koi',null,true,previous.swim);
   else if(detail?.startsWith('watch-')&&W.watchSites[detail.slice(6)]?.home===selected.id)
       watchWildlife(detail.slice(6),null,true);
   else if(previous?.swim&&(!detail||detail==='swim'))beginSwim({resume:previous.swim},null,true);
   else if(detail==='swim'&&waters.has(selected.id))beginSwim({id:selected.id},null,true);
   else if(previous?.tour&&!fromPlay)startTour(true,previous.tour);
   else if(restored&&!fromPlay)startTour(true,restored);
   else if(detail==='scenic')startTour(true,{scenic:true,running:!EV.still()&&!EV.saver()});
   else if(detail==='tour')startTour(!fromPlay,fromPlay?{running:true,time:0}:opening?.tour);
   else if(opening?.camera)
       choose(selected,{direct:true,reframe:true,camera:opening.camera});
   else if(arrival)choose(selected,{direct:true,reframe:true,from:W.preset('valley-overview')});
   else if(detail==='compare')startCompare();
   else if(detail?.startsWith('walk-')&&W.walkRequest(detail))startWalking(W.walkRequest(detail),false);
   else if(detail==='walk'||(!detail&&previous?.foot&&!previous?.map?.changed))startWalking(previous?.foot,false);
 }
 start().catch(e=>{if(!signal.aborted){console.warn('3D preview:',e.message);fail()}});
}
EV.pages=EV.pages||{};
EV.pages.world=(id,signal,detail)=>mount(id||'valley-overview',signal,true,detail||(!id?'tour':''));
EV.pages.map=(id,signal,detail)=>mount(id,signal,false,detail);
})();
