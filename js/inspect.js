'use strict';
(() => {
// A single transient label across the site. All information comes from
// the public scene guide and the catalog snapshot, never from the book.
const {dialog,place,money}=EV;
const counts=new Map(),byDistrict=new Map();
for(const p of EV.plots){
   counts.set(p.legacyId,1+(counts.get(p.legacyId)||0));
   if(!byDistrict.has(p.district))byDistrict.set(p.district,[]);
   byDistrict.get(p.district).push(p);
}
const title=id=>EV.catalog.DISTRICTS[id]?.name;
const entries=n=>n+' original '+(n===1?'record':'records');
const record=p=>{
   if(!p)return;
   const flags=[p.status==='occupied'?'Marked occupied':'',counts.get(p.legacyId)>1?'Repeated ID':''].filter(Boolean);
   const price=Number.isFinite(p.price)?money(p.price)+' listed':'No listed price';
   if(counts.get(p.legacyId)>1)flags.push('X '+p.x+' · Z '+p.z);
   return {tag:title(p.district),heading:p.legacyId+' · '+p.size,
      detail:price,note:flags.join(' · ')||'Availability unknown'};
};
function region(id){
   if(!title(id))return;
   const records=byDistrict.get(id)||[];
   const prices=records.map(p=>p.price).filter(Number.isFinite);
   let range='';
   if(prices.length){
      const low=Math.min(...prices),high=Math.max(...prices);
      range=money(low)+(high>low?' – '+money(high):'');
   }
   return {tag:'Plot district',heading:title(id),detail:entries(records.length)+(range?' · '+range:''),note:'Availability unknown'};
}
function landmark(p,settings={}){
   if(!p)return;
   if(p.garden)return {tag:'Sample garden',heading:p.title,detail:p.garden.area,
      note:'Preview a design · No parcel assigned'};
   const areas=settings.linked||p.districts||[];
   const records=areas.reduce((n,k)=>n+(byDistrict.get(k)?.length||0),0);
   const description=p.text?.split(/(?<=\.) /)[0];
   return {tag:settings.tag||(p.kind==='interior'?'Interior':p.id.startsWith('underwater-')?'Underwater':'Valley landmark'),
      heading:settings.title||p.title,detail:settings.detail||description,
      note:areas.length?(areas.length===1?title(areas[0]):areas.length+' linked districts')+' · '+entries(records):''};
}

const label=document.createElement('div'),ring=document.createElement('div');
label.className='field-label';
label.id='valley-tip';label.setAttribute('role','tooltip');
label.innerHTML='<span></span><b></b><div></div><small></small>';
ring.className='field-ring';ring.setAttribute('aria-hidden','true');
let anchor=null,off=null,identity=null,focus=false,position='';
const offset=()=>[scrollX,scrollY,dialog.scrollTop,dialog.scrollLeft,anchor?.closest('.place-list')?.scrollTop].join('/');
const clip=(v,low,high)=>Math.max(low,Math.min(high,v));
function hide(node){
   if(!anchor||node&&node!==anchor)return;
   const last=anchor,stop=off;
   anchor=null;off=null;identity=null;focus=false;
   last.classList.remove('in-sight');
   if(last.getAttribute('aria-describedby')?.split(' ').includes(label.id)){
      const prev=last.getAttribute('aria-describedby').split(' ').filter(v=>v!==label.id).join(' ');
      if(prev)last.setAttribute('aria-describedby',prev);else last.removeAttribute('aria-describedby');
   }
   label.remove();ring.remove();stop?.();
}
function show(node,info,x,y,options={}){
   if(!info||!node?.isConnected||dialog.open&&!dialog.contains(node))return hide(node);
   const parent=node.closest('dialog')||document.body;
   const key=options.key||node;
   if(node!==anchor||key!==identity||!label.isConnected){
      hide();
      anchor=node;identity=key;off=options.off;focus=!!options.focus;
      node.classList.add('in-sight');
      label.classList.toggle('region-cue',!!options.quiet);
      const lines=[info.tag,info.heading,info.detail,info.note];
      for(let i=0;i<4;i++)label.children[i].textContent=lines[i]||'';
      if(focus)node.setAttribute('aria-describedby',[(node.getAttribute('aria-describedby')||''),label.id].filter(Boolean).join(' '));
      parent.append(label);
      if(options.dot)parent.append(ring);
      options.on?.();
   }
   if(options.dot){
      const [u,v]=options.dot;
      ring.style.left=u+'px';ring.style.top=v+'px';
   }
   position=offset();
   const w=label.offsetWidth,h=label.offsetHeight;
   const margin=10;
   let a=x+19,b=y-h-17;
   if(a+w>innerWidth-margin)a=x-w-19;
   if(b<margin)b=y+18;
   if(options.rect){
      const r=options.rect;
      if(r.right+w+14<innerWidth-margin){a=r.right+14;b=r.top+(r.height-h)*.5}
      else if(r.left-w-14>margin){a=r.left-w-14;b=r.top+(r.height-h)*.5}
      else{
         a=focus?r.left:x-w*.5;
         b=r.top>h+margin+10?r.top-h-8:r.bottom+8;
      }
   }
   label.style.left=Math.round(clip(a,margin,innerWidth-w-margin))+'px';
   label.style.top=Math.round(clip(b,margin,innerHeight-h-margin))+'px';
}
// Mouse or hovering pen only. Touch already has an explicit, stable
// selection below the chart and keyboard users can step through the IDs.
function points(node,find,signal){
   const opt={signal};
   node.addEventListener('pointermove',e=>{
      if(e.pointerType==='touch'||e.buttons||e.defaultPrevented)return;
      const hit=find(e);
      if(!hit)return hide(node);
      show(node,record(hit.row),e.clientX,e.clientY,{key:hit.row,dot:hit.point});
   },opt);
   node.addEventListener('pointerleave',()=>hide(node),opt);
   signal?.addEventListener('abort',()=>hide(node),{once:true});
}
const records=new WeakMap(),markers=new WeakMap();
function marker(el,on,off){markers.set(el,{on,off})}
function associate(el,row){records.set(el,row)}
function describe(node){
   if(records.has(node))return record(records.get(node));
   const {pick,scene,region:area,district,landmark:id,dive}=node.dataset;
   if(dive)return landmark(place(dive));
   if(area||district)return region(area||district);
   if(!scene&&!id&&!pick)return;
   const p=place(scene||id||pick);
   return landmark(p,id?{linked:EV.plotLocations.forSite(p.site)}:{});
}
function enter(e){
   if(e.pointerType==='touch'||e.buttons)return;
   const node=e.target.closest?.('.geo-pin,.district-row,.plot-row[data-plot],.compare-entry,.place-choice,button[data-district],.dive-place');
   if(!node||anchor===node&&label.isConnected)return;
   const keyboard=e.type==='focusin';
   if(keyboard&&!node.matches(':focus-visible'))return;
   const rect=node.getBoundingClientRect();
   if(node.classList.contains('geo-pin')&&(!node.dataset.plotSite||document.querySelector('#fly-pick:not([hidden])')))return;
   show(node,describe(node),e.clientX??rect.left,e.clientY??rect.top,{rect,focus:keyboard,...markers.get(node)});
}
document.addEventListener('pointerover',enter);
document.addEventListener('focusin',enter);
document.addEventListener('pointerout',e=>{if(anchor&&!focus&&!anchor.contains(e.relatedTarget))hide()});
document.addEventListener('focusout',()=>{if(focus)hide()});
document.addEventListener('pointerdown',()=>hide(),true);
document.addEventListener('keydown',e=>{
   if(e.key!=='Escape'||!anchor)return;
   if(!dialog.open&&e.target.type==='search'&&!e.isComposing)e.preventDefault();
   hide();
},true);
for(const event of ['resize','hashchange','blur','pagehide'])window.addEventListener(event,()=>hide());
document.addEventListener('scroll',e=>{if(anchor&&offset()!==position)hide()},{capture:true,passive:true});
dialog.addEventListener('close',()=>hide());
EV.inspect={show,hide,points,record,region,landmark,associate,marker};
})();

// Pointer sampling is event-driven. Read one visible pixel after a short
// dwell. A drag, an active flight or leaving the surface cancels the work.
EV.inspect.surface=(canvas,signal,read,allowed)=>{
 const opt={signal};
 let pending=0,last=null;
 function stop(){
    clearTimeout(pending);pending=0;last=null;
    EV.inspect.hide(canvas);
 }
 function inspect(){
    pending=0;
    if(!allowed()||!last||signal.aborted||document.hidden||EV.dialog.open)return stop();
    const {x,y}=last;
    const rect=canvas.getBoundingClientRect();
    const top=document.elementFromPoint(x,y);
    if(!canvas.contains(top)||top.closest('.geo-pin'))return stop();
    const pick=read((x-rect.x)/rect.width,(y-rect.y)/rect.height);
    const hit=pick?.feature;
    if(!hit?.information){EV.inspect.hide(canvas);return}
    EV.inspect.show(canvas,hit.information,x,y,{key:hit.id,quiet:hit.quiet,
       on:()=>{if(hit.plot)pick.outline?.(hit.id)},off:()=>{if(hit.plot)pick.outline?.(0)}});
 }
 canvas.addEventListener('featuresready',()=>{if(last&&!pending)inspect()},opt);
 canvas.addEventListener('pointermove',e=>{
    if(e.buttons||e.pointerType==='touch'||!allowed()||e.target.closest('.geo-pin'))return stop();
    last={x:e.clientX,y:e.clientY};
    // Never read the GPU for every pixel as the pointer crosses the view.
    clearTimeout(pending);
    if(canvas.classList.contains('in-sight'))EV.inspect.hide(canvas);
    pending=setTimeout(inspect,264);
 },opt);
 for(const k of ['pointerleave','pointerdown','pointercancel','keydown','wheel','blur'])
    canvas.addEventListener(k,stop,{signal,passive:true});
 window.addEventListener('resize',stop,opt);
 signal.addEventListener('abort',stop,{once:true});
 return stop;
};
