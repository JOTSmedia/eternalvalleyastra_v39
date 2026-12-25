'use strict';
(() => {
const {$,$$,geography:g,icon,circle,main,sheet,dialog,escape,saver,still}=EV;
const upper=EV.headwaters.landmarks;
const captions={
 'alpine-spring':['Alpine Spring','A high pool feeds the upper river between the snowfields.'],
 'upper-falls':['Upper Falls','The mountain river drops into the reservoir above the Great Cataract.'],
 'headwater-reservoir':['Headwater Reservoir','Water from the Upper Falls gathers here before spilling south over the Great Cataract.'],
 'valley-overview':['The whole valley','From the mountains to the sea, the river winds through gardens, past temples and under the Rainbow Bridge.'],
 'grand-gate-closed':['Grand Gate','Gold doors stand between sunlit columns. A path through the flowers leads to the threshold.'],
 'grand-gate-open':['Beyond the gate','Through the open arch you can see the river and the mountains beyond.'],
 'rainbow-river':['Rainbow River','Clear water runs over smooth stones, catching the colors of the bridge.'],
 'rainbow-bridge':['Rainbow Bridge','A single arch spans the river. Sunlight falls through the colored glass onto the water below.'],
 'central-plaza':['Tree Fountain','The paths meet under a spreading tree. Its roots rest in the middle of a stone fountain.'],
 'moorish-oasis':['Moorish Oasis','A long reflecting pool leads through the courtyard, sheltered by palms and arches.'],
 'moorish-interior':['The vaulted sanctuary','Sunlight reaches across the patterned floor. A little fountain stands beneath the vaults.'],
 'sun-kiva-exterior':['Sun-Kiva','A low, round chamber sits on a ledge of warm sandstone above the canyon.'],
 'kiva-interior':['The hearth','A circle of sky opens above the embers of a small fire.'],
 'desert-canyon':['Desert Canyon','The Phantasm Tree shimmers on a red stone ledge, high above the western valley.'],
 'cathedral':['Cathedral Citadel','Round towers and slate roofs rise from the cliff above the falls.'],
 'cathedral-interior':['Cathedral nave','Light filters through tall windows onto rows of empty benches.'],
 waterfall:['Great Cataract','Water from the reservoir falls 182 meters into the pool below, filling the air with mist.'],
 'underwater-plunge-pool':['Plunge Pool','Below the falls, bubbles drift between mossy rocks.'],
 'waterfall-lake':['Mirror Lake','Branches frame the still water. Across the lake, a pagoda rests among the trees.'],
 'underwater-koi':['Koi Shallows','Koi drift through stems of water lilies in the shallows of Mirror Lake.'],
 'zen-pagoda':['Zen Pagoda','Five timber roofs stand above a quiet shore lined with flowering trees.'],
 'pagoda-interior':['The lake room','Through an open doorway, the shade of the pagoda gives way to a sunlit lake.'],
 'kaya-island':['Kaya Island','A husky stands watch over the island. A stone causeway crosses the water to the mainland.'],
 'starlight-pavilion':['Starlight Pavilion','An open rotunda on Kaya Island, north of the guardian.'],
 'baal-temple':['Temple of Baal','A stone sanctuary with a row of columns on the southeastern side of Kaya Island.'],
 'underwater-bathymetric':['Coastal Memorial Shelf','A weathered stone arch stands among seagrass just off the coast of Kaya Island.'],
 'underwater-coral-reef':['Kaya Coral Reef','Fish pass among the corals and a stone shrine in the blue water beyond the island.'],
 'underwater-abyss':['Ocean Abyss','A few points of light mark the deep sanctuary among the rock spires.']
};
const places=g.scenes.map((s,i)=>({...s,index:i,title:captions[s.id][0],text:captions[s.id][1],
 photo:!['baal-temple','starlight-pavilion'].includes(s.id),
 plannedDistricts:(s.districts||[]).filter(key=>!g.sceneDistricts[s.id]?.includes(key)),
 districts:g.sceneDistricts[s.id]||[],landmark:g.landmarks.find(l=>l.id===s.site)}));
// Original v39 scenery with no catalog associations, historical stills or film chapters.
for(const loc of upper)places.push({id:loc.id,site:loc.id,title:loc.name,name:loc.name,text:captions[loc.id][1],
 index:places.length,landmark:loc,districts:[],photo:false,extension:true,kind:'exterior'});
const place=id=>places.find(p=>p.id===id);
// Only p.photo designates a reference scene with a separate film view.
// Every public stop also has a portrait-card render from this 3D build.
function photo(id,size){
 const p=place(id);
 if(!p)return '';
 const width=size||(saver()?320:innerWidth<=720&&devicePixelRatio<=1.5?960:1920);
 if(p.photo)return 'assets/scenes/'+p.id+'-'+width+'.jpg';
 const prefix=width>320?'card-':p.garden?'':'view-';
 return 'assets/world/'+prefix+p.id+'.webp?v='+EV.world.rev;
}
const heading=(s)=>s.title;
function guide(onChoose,opts={}){
 const list=places.filter(p=>!opts.onlyPhoto||p.photo);
 const filters=[['all','All'],['land','Landmarks'],['garden','Gardens'],['water','Underwater']];
 const categories=opts.onlyPhoto?'':`<fieldset class="place-scope"><legend class="sr">Filter places</legend>
   ${filters.map(([key,title])=>`<label><input type="radio" name="scope" value="${key}" ${key===(opts.gardens?'garden':'all')?'checked':''}><span>${title}</span></label>`).join('')}
 </fieldset>`;
 const d=sheet(opts.title||'Places in the valley',`
 <label class="search">${icon('search')}<input type="search" placeholder="Search places" aria-label="Search places" autofocus></label>
 ${categories}
 <p class="note found" role="status"></p>
 <div class="place-list"></div>`,'places-sheet');
 const input=$('input',d), result=$('.place-list',d);
 function filter(){
   const group=$('.place-scope :checked',d)?.value||'all';
   const words=input.value.toLowerCase().trim().split(/\s+/);
   const matches=list.filter(p=>{
      const water=p.id.startsWith('underwater-')||p.garden?.water!=null;
      if(group==='water'&&!water||group==='garden'&&!p.garden||group==='land'&&(water||p.garden))return false;
      const terms=[p.title,p.name,p.id==='central-plaza'?'tree of life':'',water?'underwater':'',p.text,...p.districts].join(' ').toLowerCase();
      return words.every(w=>terms.includes(w));
   });
   const found=$('.found',d);
   found.textContent=matches.length?matches.length+(matches.length===1?' place':' places')+
      (group==='garden'?' · 3D samples only. Plot locations and availability are unverified.':''):
      'No matching places. Try a shorter search'+(group==='all'?'.':' or choose All.');
   result.scrollTop=0;
   result.innerHTML=matches.map(p=>{
      const src=photo(p.id,320);
      const detail=p.garden?((group==='garden'?'':'Sample · ')+p.garden.area):p.photo?'':p.extension?'New in 3D':'In 3D';
      return `<button type="button" data-pick="${p.id}" class="place-choice" ${opts.current===p.id?'aria-current="true"':''}>
       ${src&&!saver()?`<img src="${src}" loading="lazy" decoding="async" alt="">`:icon(p.photo?'landscape':p.garden?'leaf':'map',26)}
       <span>${escape(p.title)}${detail?`<small>${escape(detail)}</small>`:''}</span>${icon(opts.current===p.id?'check':'right',17)}
      </button>`;
   }).join('');
 }
 input.oninput=filter;
 const scope=$('.place-scope',d);
 if(scope)scope.onchange=filter;
 result.onclick=e=>{
   const b=e.target.closest('[data-pick]');if(!b)return;
   dialog.close();onChoose(place(b.dataset.pick));
 };
 filter();
}
const focusX={'kaya-island':76,waterfall:74,'zen-pagoda':65,'desert-canyon':52};
function background(p){
 const f=$('.scenery');
 f.style.setProperty('--focal',(focusX[p.id]||50)+'%');
 f.innerHTML=`<img src="${photo(p.id)}" alt="${escape(p.text)}" fetchpriority="high">`;
}
function home(signal){
 main.innerHTML=`<div class="arrival on-dark">
   <div class="scenery opening-stage">
     <img fetchpriority="high" src="assets/world/opening${saver()||innerWidth<=640?'-small':''}.webp?v=${EV.world.rev}" alt="">
   </div>
   <div class="welcome">
    <h1>A place to<br>remember.</h1>
    <p>A peaceful sanctuary beyond the Rainbow Bridge to honor the memory of a beloved pet.</p>
    <div class="line">
     <a class="btn light" href="#remember">${icon('heart')}Remember a pet</a>
     <a class="btn ghost" id="opening-roam" href="#world/valley-overview">${icon('compass')}Explore the valley</a>
    </div>
   </div>
   <div class="dock" data-ui>
    <a class="watch" href="#film"><span class="circle">${icon('play')}</span>Watch the film <small>2:10</small></a>
    <button id="more" type="button" aria-label="About personal memorials and plots" title="More about Eternal Valley">${icon('down',26)}</button>
    <div class="opening-tools" role="group" aria-label="Live valley tour">
     <button id="opening-play" type="button" aria-label="Play 3D tour"></button>
     <a id="opening-enter" href="#world/valley-overview/tour" title="Open tour controls">
       <span><small id="opening-status">3D tour · Prototype</small><b id="opening-name">The whole valley</b></span>
       ${icon('full',17)}
     </a>
     <button id="opening-places" type="button" aria-haspopup="dialog" aria-label="Places in the valley" title="Choose a place">${icon('grid',20)}</button>
    </div>
   </div>
 </div>${EV.directory()}`;
 EV.opening(signal);
}
function showPlace(p,signal){
 if(!p?.photo){location.replace('#map/'+(p?.id||''));return}
 const scenes=places.filter(s=>s.photo);
 const n=scenes.indexOf(p);
 main.innerHTML=`<div class="visit on-dark">
   <div class="scenery"></div>
   <div class="visit-controls">
    <button class="scene-name" id="other" aria-haspopup="dialog">${icon('grid')}All places ${icon('down',16)}</button>
    <a class="scene-name" id="compare" href="#world/${p.id}/compare">${icon('cube',18)}Compare<span> in 3D</span></a>
    ${circle('full','Hide details','id="hide"')}
   </div>
   <div class="visit-foot">
    <div class="visit-text"><h1>${p.title}</h1><p>${p.text}</p>
     <div class="line">
      <a class="btn light" href="#remember/${p.id}">${icon('heart')}Remember a pet here</a>
      <a class="btn ghost" href="#world/${p.id}">${icon('cube')}Explore in 3D</a>
     </div>
     <div class="line visit-options">
      <a class="film-link" id="play-scene" href="#world/valley-overview/tour" title="Start the continuous 3D tour from the beginning" aria-label="Play scene · Start 3D tour from the beginning">${icon('play',17)}Play scene<span>3D tour</span></a>
      <a class="film-link" href="#map/${p.id}">${icon('map',17)}Map</a>
      <a class="film-link" href="#film/${p.id}" title="Original film clip">${icon('film',17)}Film clip</a>
      ${p.districts.length?`<button class="film-link" aria-haspopup="dialog" id="related">${icon('list',18)}Plot catalog</button>`:''}
     </div>
    </div>
    <div class="line browse">${circle('left','Previous place','id="prev"')}<span>${n+1} / ${scenes.length}</span>${circle('right','Next place','id="next"')}</div>
   </div>
 </div>`;
 background(p);
 $('#play-scene').onclick=playTour;
 if($('#related'))$('#related').onclick=()=>EV.districtGuide(p);
 $('#other').onclick=()=>guide(next=>{location.hash='place/'+next.id},{current:p.id,onlyPhoto:true});
 const go=d=>{location.hash='place/'+scenes[(n+d+scenes.length)%scenes.length].id};
 $('#prev').onclick=()=>go(-1);
 $('#next').onclick=()=>go(1);
 $('#hide').onclick=()=>{
   const quiet=main.classList.toggle('quiet');
   $('#mast').inert=quiet;
   $('.visit-foot').inert=quiet;
   $('#other').inert=$('#compare').inert=quiet;
   $('#hide').innerHTML=icon(quiet?'close':'full');
   $('#hide').setAttribute('aria-label',quiet?'Show details':'Hide details');
   $('#hide').title=$('#hide').getAttribute('aria-label');
 };
 document.addEventListener('keydown',e=>{
   if(dialog.open||e.metaKey||e.ctrlKey||e.altKey)return;
   if(e.key==='Escape'&&main.classList.contains('quiet'))$('#hide').click();
   if(e.key==='ArrowLeft')go(-1);
   if(e.key==='ArrowRight')go(1);
 },{signal});
 document.addEventListener('evprefs',()=>background(p),{signal});
}
// Play is an intentional motion request, even with automatic motion
// disabled. Do not carry that consent into refreshes or shared links.
let playOnce=false;
function playTour(e){
 if(!e.defaultPrevented&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&e.button===0)playOnce=true;
}
EV.takeTourPlay=()=>{
 const start=playOnce;
 playOnce=false;
 return start;
};
function film(id,signal){
 const clips=g.film;
 let start=0;const timeline=clips.map(c=>{const t=start;start+=c.duration;return t});
 const index=clips.findIndex(c=>c.sceneIds.includes(id));
 const initial=Math.max(0,index);
 const quality=saver()?'small':'valley';
 const chapter=index>=0?clips[index]:null;
 const scene=place(chapter?id:clips[initial].sceneId);
 main.innerHTML=`<div class="theater on-dark">
  <h1 class="sr">The valley film</h1>
  <div class="cinema"><video playsinline controls poster="${photo(scene.id,960)}" aria-label="Original valley film, silent" aria-describedby="film-info"></video></div>
  <div class="film-controls">
    <div><button class="scene-name" id="chapters" aria-haspopup="dialog"></button><p id="film-info">${chapter?'Original scene · '+chapter.duration+' seconds · Silent':'Original film · 26 short scenes · Silent'}</p></div>
    <div class="line">
     ${chapter?'<a class="film-link" href="#film">Full film</a>':''}
     <a class="film-link" id="film-tour" href="#world/valley-overview/tour" title="Start the 3D tour from the beginning">3D tour</a>
     <button class="film-link" id="quality"></button>
     <a class="btn ghost" id="visit-shot">${icon('pin')}Visit place</a>
     <a class="circle" href="#home" aria-label="Exit film">${icon('close')}</a>
    </div>
  </div>
 </div>`;
 const video=$('.theater video');
 let now=initial;
 function update(){
  const s=chapter?scene:place(clips[now].sceneId);
  $('#chapters').innerHTML=icon('list')+s.title+icon('down',16);
  $('#visit-shot').href='#place/'+s.id;
  $('#film-tour').onclick=playTour;
 }
 function play(){video.play().catch(()=>{})}
 function source(type,resume){
   const prefix=chapter?'chapters/'+chapter.id+'-':'';
   video.src='assets/film/'+prefix+type+'.mp4';
   video.onloadedmetadata=()=>{if(resume&&!signal.aborted)play()};
   video.onerror=()=>{if(!signal.aborted)$('#film-info').textContent='This browser could not play the film. Visit the still scenes instead.'};
   $('#quality').textContent=type==='small'?'480p · Change':'720p · Change';
   $('#quality').title='Change quality and restart playback';
   $('#quality').onclick=()=>source(type==='small'?'valley':'small',!video.paused);
 }
 update();
 source(quality,!still());
 video.ontimeupdate=()=>{
   if(chapter||signal.aborted||!video.readyState)return;
   const n=timeline.findLastIndex(t=>t<=video.currentTime);
   if(n!==now&&n>=0){now=n;update()}
 };
 $('#chapters').onclick=()=>{
   video.pause();
   guide(p=>{
     if(p.id===id){video.currentTime=0;play()}
     else location.hash='film/'+p.id;
   },{current:chapter?id:clips[now].sceneId,title:'Film scenes',onlyPhoto:true});
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause()},{signal});
 signal.addEventListener('abort',()=>{video.pause();video.removeAttribute('src');video.load()},{once:true});
}
Object.assign(EV,{places,place,photo,guide,home,showPlace,film});
})();
