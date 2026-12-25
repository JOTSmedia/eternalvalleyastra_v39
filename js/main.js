'use strict';
(() => {
const {$,$$,main,dialog,sheet,icon}=EV;
const titles={shop:'Keepsake studio',account:'Your account',home:'A pet memorial sanctuary',film:'Valley film',map:'Valley map',world:'Valley in 3D',place:'Visit a place',remember:'Remember a pet',memorials:'Memorials',edit:'Edit remembrance',tribute:'Remembrance',giving:'Giving',catalog:'Catalog',design:'Memorial garden',visit:'3D memorial preview',earth:'Earth',about:'About the sanctuary'};
const menuSections=[
 ['Memorials',[
    ['remember','heart','Remember a pet'],['memorials','book','My memorials'],
    ['catalog','list','Plots & catalog'],['earth','globe','A place on Earth']]],
 ['Giving & keepsakes',[
    ['giving','leaf','How giving works'],['giving/guest','heart','Guest donation'],
    ['giving/ball','paw','Leave a tennis ball'],['shop','bag','Keepsake shop']]],
 ['The valley',[
    ['home','home','Home'],['map','map','Valley map'],
    ['world','cube','Explore in 3D'],['world/valley-overview/tour','compass','Guided 3D tour'],
    ['places','grid','Places in the valley'],['film','film','Watch the film']]],
 ['Your visit',[
    ['account','lock','Account & sign-in'],['settings','settings','Visit preferences'],
    ['about','info','About & privacy']]]
];
function menu(){
 // If the view link was just activated, let its hashchange mount the
 // destination first so the menu cannot steer a departing camera.
 const next=location.hash.slice(1).split('/')[0];
 if(next&&next!==document.body.dataset.page&&Object.hasOwn(titles,next)){
   addEventListener('hashchange',menu,{once:true});
   return;
 }
 // The tour and free exploration have different entry points. Reuse
 // the live map's 3D link, including its district and pending handoff.
 const live=$('#model',main);
 const [view,scene]=location.hash.slice(1).split('/');
 const inPlace=['place','film','world'].includes(view)&&EV.place(scene);
 const explore=live?.hash||'#world/'+(inPlace?scene:'valley-overview');
 const back=$('#return-tour');
 const shortcut=back?`<a id="nav-return" class="menu-item" href="${back.hash}">${icon('back')}${EV.escape(back.title)}${icon('right',16)}</a>`:'';
 const current=location.hash||'#home';
 function link([key,symbol,title]){
    const inner=icon(symbol,20)+`<span>${title}</span>`;
    if(key==='settings'||key==='places')
       return `<button class="menu-item" id="nav-${key}" aria-haspopup="dialog">${inner}</button>`;
    const url=key==='world'?explore:'#'+key;
    const here=url===current?' aria-current="page"':'';
    return `<a${key==='world'?' id="nav-world"':''} class="menu-item" href="${EV.escape(url)}"${here}>${inner}</a>`;
 }
 const groups=menuSections.map(([heading,items])=>
    `<div class="menu-group"><h3>${heading}</h3><div>${items.map(link).join('')}</div></div>`);
 const d=sheet('Eternal Valley',`<nav aria-label="Site menu" class="menu-list">${shortcut}
    <div class="menu-columns"><div>${groups[0]}${groups[1]}</div><div>${groups[2]}${groups[3]}</div></div>
 </nav>`,'site-menu');
 if(back)$('#nav-return',d).onclick=back.onclick;
 $('#nav-world',d).onclick=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.button||!live?.isConnected)return;
    e.preventDefault();d.close();
    if(!main.dispatchEvent(new Event('evexplore',{cancelable:true})))return;
    if(live.hash===location.hash)$('#surface')?.focus({preventScroll:true});
    else live.click();
 };
 $('#nav-settings',d).onclick=EV.settings;
 $('#nav-places',d).onclick=()=>{
    // Let a mounted map or tour fly directly from its current viewpoint.
    if(main.dispatchEvent(new Event('evplaces',{cancelable:true})))
       EV.guide(p=>{location.hash='world/'+p.id});
 };
}
$('#menu').onclick=menu;
// Keep the last few public lists in this tab only. The history entry
// carries a number. Text searches and article positions stay in RAM.
// Each route replaces the document's main region. Scroll the new
// content only after it is mounted, including Back and Forward.
if('scrollRestoration' in history)history.scrollRestoration='manual';
const visits=new Map();
let sequence=Math.floor(performance.timeOrigin);
function listVisit(view,signal){
 if(view!=='home'&&view!=='catalog')return;
 let key=history.state?.evList;
 const prior=visits.get(key);
 const entry=prior?.view===view?prior:{view};
 if(entry!==prior){
    key=++sequence;
    try{history.replaceState({evList:key},'')}catch{return}
 }
 visits.delete(key);visits.set(key,entry);
 if(visits.size>16)visits.delete(visits.keys().next().value);
 // Use only a control's position in the public list, never its text.
 const controls=()=>$$('a[href],button,input,select,summary',view==='home'?$('.welcome-more',main):main);
 let last;
 function mark(e){
    const node=e.target.closest('a[href],button,input,select,summary');
    if(node)last=node;
 }
 main.addEventListener('focusin',mark,{signal});
 main.addEventListener('click',mark,{signal});
 signal.addEventListener('abort',()=>{
    const box=last?.isConnected?last.getBoundingClientRect():null;
    const visible=box&&box.height&&box.bottom>0&&box.top<innerHeight;
    entry.point={y:scrollY,index:visible?controls().indexOf(last):-1,top:box?.top};
 },{once:true});
 return {entry,restore(){
    const point=entry.point;
    if(!point)return false;
    const target=point.index<0?null:controls()[point.index];
    if(target&&target.getClientRects().length){
       target.focus({preventScroll:true});
       const y=target.getBoundingClientRect().top+scrollY;
       const top=Math.min(innerHeight*.75,Math.max(0,point.top));
       window.scrollTo(0,y-top);
    }else window.scrollTo(0,point.y);
    return true;
 }};
}
let page;
function render(){
 // No fragment means a fresh visit. Keep explicit Home, place and business
 // links intact. Data Saver opts in to downloading the world from Home.
 if(!location.hash&&!EV.saver())history.replaceState(null,'','#world/valley-overview/tour');
 const [key='home',id,detail]=location.hash.slice(1).split('/'),view=key||'home';
 if(!Object.hasOwn(titles,view)){location.replace('#home');return}
 const focus=!!page;
 page?.abort();page=new AbortController();
 EV.enterPlanRoute(view);
 const signal=page.signal;
 const visit=listVisit(view,signal);
 if(dialog.open)dialog.close();
 $('#mast').inert=false;
 main.className='';
 document.body.dataset.page=view;
 document.body.className=['home','film','place','world','map','earth'].includes(view)?'immersive':'';
 document.title=(view==='place'?EV.place(id)?.title||titles.place:titles[view])+' · Eternal Valley';
 for(const link of $$('#mast nav a')){
   const group=({design:'catalog',world:'map',place:'map',remember:'memorials',edit:'memorials',tribute:'memorials',visit:'memorials',film:'home'})[view]||view;
   if(link.hash==='#'+group)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
 }
 EV.tourReturn?.(view,signal);
 EV.welcomeTour(signal,view==='world'&&(!id||detail==='tour'));
 if(view==='home')EV.home(signal);
 else if(view==='film')EV.film(id,signal);
 else if(view==='place')EV.showPlace(EV.place(id),signal);
 else if(EV.pages[view])EV.pages[view](id,signal,detail,visit?.entry);
 else{
  document.body.className='';
  main.innerHTML=`<section class="pending"><h1>${titles[view]}</h1><p role="status">This page couldn’t load. Try reloading the site.</p><div class="line"><button class="btn" type="button" id="retry-page">Reload page</button><a class="btn soft" href="#home">Return home</a></div></section>`;
  $('#retry-page').onclick=()=>location.reload();
 }
 if(focus&&!dialog.open)main.focus({preventScroll:true});
 if(!visit?.restore())window.scrollTo(0,0);
}
document.addEventListener('click',e=>{
 if(location.hash!=='#home'||!e.target.closest('a[href="#home"]')||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 e.preventDefault();
 if(dialog.open)dialog.close();
 main.focus({preventScroll:true});
 window.scrollTo({top:0,behavior:EV.still()?'instant':'smooth'});
});
EV.pages=EV.pages||{};
EV.render=render;
addEventListener('hashchange',render);
render();
})();
