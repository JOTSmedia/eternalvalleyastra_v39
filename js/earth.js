'use strict';
(() => {
const {$,$$,main,icon,circle,escape:esc,money,catalog,world:W}=EV;
const rad=Math.PI/180;
const wrap=n=>((n+180)%360+360)%360-180;
const fixed=n=>Number(n.toFixed(4));
function unproject(x,y,lat,lon,flat){
 if(flat){
   const a=lat+y*90;
   if(Math.abs(a)>90)return null;
   return {lat:fixed(a),lon:fixed(wrap(lon+x*90))};
 }
 if(x*x+y*y>1)return null;
 const z=Math.sqrt(Math.max(0,1-x*x-y*y)),s=Math.sin(lat*rad),c=Math.cos(lat*rad);
 return {lat:fixed(Math.asin(W.clamp(y*c+z*s,-1,1))/rad),lon:fixed(wrap(lon+Math.atan2(x,z*c-y*s)/rad))};
}
function project(pt,lat,lon,flat){
 const delta=wrap(pt.lon-lon);
 if(flat)return [delta/90,(pt.lat-lat)/90];
 const a=pt.lat*rad,b=delta*rad,s=Math.sin(lat*rad),c=Math.cos(lat*rad);
 const y=Math.sin(a),z=Math.cos(b)*Math.cos(a);
 if(y*s+z*c<0)return null;
 return [Math.cos(a)*Math.sin(b),y*c-z*s];
}
function earth(id,signal){
 const prior=EV.visitPoint;EV.visitPoint=null;
 let point=EV.memory.validPoint(prior)?{lat:prior.lat,lon:prior.lon,label:prior.label}:null;
 let lat=point?.lat??(id==='map'?0:26),lon=point?.lon??-52,flat=id==='map',zoom=1,render=null,fallback=false;
 main.innerHTML=`<section class="earth-stage">
   <div class="earth-copy">
    <div class="earth-heading"><span class="eyebrow">A favorite walk, a familiar shore</span><h1>A place on Earth</h1>
    <p>Choose a spot on the globe or enter its coordinates. You can keep it with a private remembrance.</p></div>
    <form id="earth-form" autocomplete="off">
     <div class="field-pair">
     <label class="field"><span>Latitude</span><input id="lat" type="number" inputmode="decimal" min="-90" max="90" step="any" placeholder="−90 to 90" required></label>
     <label class="field"><span>Longitude</span><input id="lon" type="number" inputmode="decimal" min="-180" max="180" step="any" placeholder="−180 to 180" required></label>
     </div>
     <label class="field"><span>Place name (optional)</span><input id="where" maxlength="90" placeholder="A name you’ll remember" value="${esc(point?.label||'')}"></label>
     <p class="earth-hint" role="status" id="current-point"></p>
     <div class="line"><button class="btn light" type="submit">${icon('heart',18)}${EV.pinAction(prior)}</button>
     ${prior?.id?`<a class="text-link" href="#tribute/${esc(prior.id)}">Return to memorial</a>`:''}</div>
     <p class="error" id="pin-error" role="alert" hidden></p>
    </form>
    <p class="earth-note">No location lookup or sharing. This local pin is separate from the <button class="under" id="earth-details" aria-haspopup="dialog">${money(catalog.EARTH_PLOT.price)} Earth memorial</button>.</p>
   </div>
   <div class="earth-frame">
    <div class="earth-controls">
     <div class="modes" role="group" aria-label="Earth view"><button id="orbit">${icon('globe',18)}Globe</button><button id="plane">${icon('map',18)}Map</button></div>
     <div class="line">${circle('minus','Zoom out','id="out"')}${circle('plus','Zoom in','id="in"')}${circle('reset','Reset Earth view','id="reset-earth"')}</div>
    </div>
    <div id="planet" role="region" tabindex="0" aria-label="Earth view" aria-describedby="earth-help"><canvas aria-hidden="true"></canvas><div id="earth-image" hidden></div>
    <span class="reticle" aria-hidden="true">${icon('plus',19)}</span><span id="marker" hidden aria-hidden="true">${icon('pin',31)}</span><span class="earth-focus" aria-hidden="true">Arrows move · Enter pins the center</span></div>
    <p id="earth-help">Drag or use arrows to move. Click to pin, or press Enter for the center. Use + and − to zoom.</p>
    <button class="center-pin" type="button" id="center-pin">${icon('pin',17)}Mark center</button>
   </div>
 </section>`;
 const panel=$('#planet'),canvas=$('canvas',panel),background=$('#earth-image'),marker=$('#marker');
 const latitude=$('#lat'),longitude=$('#lon'),status=$('#current-point');
 const radius=()=>Math.min(panel.clientWidth*(flat?.246:.48),panel.clientHeight*.46)*zoom;
 function draw(){
   if(signal.aborted)return;
   const w=panel.clientWidth,h=panel.clientHeight,r=radius();
   if(w<1||h<1)return;
   if(flat)lat=W.clamp(lat,-90,90);
   if(fallback){
     background.style.backgroundSize=4*r+'px '+2*r+'px';
     background.style.backgroundPosition=(w/2-2*r-lon*r/90)+'px '+(h/2-r+lat*r/90)+'px';
   }else render?.(w,h,r,lat,lon,flat,0,EV.saver()?1:undefined);
   const pos=point&&project(point,lat,lon,flat);
   marker.hidden=!pos;
   if(pos){marker.style.left=w/2+pos[0]*r+'px';marker.style.top=h/2-pos[1]*r+'px'}
   $('#orbit').setAttribute('aria-pressed',String(!flat));$('#plane').setAttribute('aria-pressed',String(flat));
   $('#out').disabled=zoom<=1;$('#in').disabled=zoom>=6;
 }
 function focusPoint(next,center=false){
    point=next;
    if(point){
      if(center){lat=point.lat;lon=point.lon}
      latitude.value=point.lat;longitude.value=point.lon;
      status.textContent=`Selected ${point.lat}°, ${point.lon}°. Positions on the image are approximate.`;
    }else status.textContent='Choose an approximate location. Use negative numbers for south and west.';
    draw();
 }
 function switchMode(next){
   if(fallback&&!next)return;
   flat=next;zoom=1;
   if(point){lat=point.lat;lon=point.lon}else if(flat)lat=0;
   history.replaceState(null,'',flat?'#earth/map':'#earth');draw();
 }
 function useMap(){
   if(signal.aborted)return;
   fallback=true;canvas.hidden=true;background.hidden=false;$('#orbit').disabled=true;
   $('#orbit').title='Globe rendering is unavailable in this browser';
   $('#earth-help').textContent='Flat map only. Drag or use arrows to move. Click or press Enter to mark a point.';
   switchMode(true);
 }
 function reset(){lat=point?.lat??(flat?0:26);lon=point?.lon??-52;zoom=1;draw()}
 const adjust=k=>{zoom=W.clamp(zoom*k,1,6);draw()};
 function move(dx,dy){
   const factor=(flat?90:57.296)/Math.max(1,radius());
   lon=wrap(lon+dx*factor);lat=W.clamp(lat+dy*factor,-90,90);draw();
 }
 const center=()=>focusPoint({lat:fixed(lat),lon:fixed(lon)});
 let pressed=null;
 panel.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   panel.setPointerCapture(e.pointerId);
   pressed={x:e.clientX,y:e.clientY,moved:0};
 };
 panel.onpointermove=e=>{
   if(!pressed||!e.isPrimary)return;
   const dx=pressed.x-e.clientX,dy=e.clientY-pressed.y;
   pressed.x=e.clientX;pressed.y=e.clientY;pressed.moved+=Math.abs(dx)+Math.abs(dy);
   if(pressed.moved>4)move(dx,dy);
 };
 panel.onpointerup=e=>{
   if(!pressed||!e.isPrimary)return;
   if(pressed.moved<=4){
      const {left,top,width,height}=panel.getBoundingClientRect();
      const pt=unproject((e.clientX-left-width*.5)/radius(),(top+height*.5-e.clientY)/radius(),lat,lon,flat);
      if(pt)focusPoint(pt);
   }
   pressed=null;
 };
 panel.onlostpointercapture=()=>{pressed=null};
 panel.onwheel=e=>{
    if(e.ctrlKey||e.metaKey||document.activeElement!==panel)return;
    e.preventDefault();adjust(Math.exp(-.002*W.clamp(e.deltaY,-120,120)));
 };
 panel.onkeydown=e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   const step=e.shiftKey?4:24;
   const map={ArrowLeft:()=>move(-step,0),ArrowRight:()=>move(step,0),ArrowUp:()=>move(0,step),ArrowDown:()=>move(0,-step),Enter:center,' ':center,'+':()=>adjust(1.3),'=':()=>adjust(1.3),'-':()=>adjust(1/1.3),Home:reset,r:reset};
   if(Object.hasOwn(map,e.key)){e.preventDefault();map[e.key]()}
 };
 $('#orbit').onclick=()=>switchMode(false);$('#plane').onclick=()=>switchMode(true);
 $('#in').onclick=()=>adjust(1.4);$('#out').onclick=()=>adjust(1/1.4);
 $('#center-pin').onclick=center;$('#reset-earth').onclick=reset;
 function change(){
   const a=latitude.valueAsNumber,b=longitude.valueAsNumber;
   if(!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a)>90||Math.abs(b)>180){focusPoint(null);return}
   focusPoint({lat:a,lon:b},true);
 }
 latitude.onchange=longitude.onchange=change;
 const submit=$('#earth-form [type=submit]'),warning=$('#pin-error');
 $('#earth-form').onsubmit=async e=>{
   e.preventDefault();
   if(submit.getAttribute('aria-busy')==='true')return;
   change();if(!point)return;
   warning.hidden=true;
   submit.setAttribute('aria-busy','true');
   try{
     const issue=await EV.attachPoint({...point,label:$('#where').value.trim()},prior,signal);
     if(issue&&!signal.aborted){warning.textContent=issue;warning.hidden=false}
   }finally{submit.removeAttribute('aria-busy')}
 };
 $('#earth-details').onclick=()=>EV.sheet(catalog.EARTH_PLOT.name,`<div class="product-detail">
   <p>The listed plot price is ${money(catalog.EARTH_PLOT.price)}. Ownership requires membership. Earth plots, public placement and community guestbooks are unavailable here.</p>
   <p>You can save a free location with a remembrance in this browser. Consider using a general area rather than a home address.</p>${EV.breakdown('plot',catalog.EARTH_PLOT.price)}
   ${EV.link('catalog/memberships','Compare memberships')}</div>`);
 focusPoint(point);
 const resize=new ResizeObserver(draw);resize.observe(panel);signal.addEventListener('abort',()=>resize.disconnect(),{once:true});
 canvas.onwebglcontextlost=e=>{e.preventDefault();useMap()};
 const source=new Image();
 source.onload=()=>{
   if(signal.aborted)return;
   try{render=EV.globe(canvas,source,signal)}catch{}
   if(!render)useMap();else draw();
 };
 source.onerror=()=>{if(!signal.aborted){$('#earth-help').textContent='Earth imagery is unavailable. You can still enter coordinates.';panel.hidden=true;$('.earth-controls').hidden=true;$('#center-pin').hidden=true}};
 source.src='assets/world/earth.jpg';
}
Object.assign(EV,{earthProject:project,earthUnproject:unproject});
EV.pages.earth=earth;
})();
