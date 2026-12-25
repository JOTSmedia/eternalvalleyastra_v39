'use strict';
(() => {
const W=EV.world;
const {sin,cos,max,min,PI}=Math;
const G={x:0,y:88.647,z:-40.84,bounds:[0,90,-40.84,6.3]};
G.at=(x,h,z)=>[G.x+x,G.y+h,G.z+z];
// Temporary display geometry authored at the fountain. It is only
// attached to the sample renderer and never to the atlas or an owned plot.
function sample(field,wet=false){
 const {at,bounds}=G;
 const {bronze,stone,white,grey,gilt,ivory,leaf,ochre}=W.palette;
 const m=W.craft();
 const {lathe,loop,tube,rod,ball,disc,box,quad}=m;
 const {span,TAU,shade}=W;
 const lite=field.n===513;
 const marble=[.763,.739,.661,12],slate=[.186,.24,.241,12];
 const rng=W.random(9598),r=(a,b)=>a+(b-a)*rng();
 const grass=wet?[.674,.774,.711,12]:[.318,.443,.169,7];
 lathe(...at(0,0,0),[
    [-1.475,3.459],[-.41,3.466],[-.39,3.428,gilt],[-.345,3.429],
    [-.34,3.376,slate],[-.186,3.367],[-.132,3.407,bronze],[-.091,3.387],
    [-.046,3.377,marble],[.021,3.358],[.057,3.318],[.057,3.154],[.036,3.127,gilt],
    [.036,3.093],[.023,3.071,marble],[-.051,3.061],[-.05,2.79,grass]
 ],marble,132);
 disc(...at(0,-.175,0),3.09,.17,grass,144);
 // Individual blades share a small mesh. Keep them off the paving and
 // taper the lawn at the plinth where the gravel edging begins.
 const blades=W.craft();
 for(let j=0;j<(lite?9:19);j++){
   const a=r(0,TAU),u=sin(a),v=cos(a),h=r(.055,.123);
   const s=r(.004,.016),d=r(.004,.102),bend=r(-.038,.074);
   const point=(side,h,l)=>[u*(d+l)+v*side,h,v*(d+l)-u*side];
   const n=W.unit([u,.733,v]);
   const c=shade([.438,.571,.215,7],r(.81,1.31));
   const i=blades.vertex(point(-s,-.013,0),n,shade(c,.594));
   blades.vertex(point(s,-.013,0),n,shade(c,.719));
   blades.vertex(point(-s*.53,h*.691,bend*.61),n,c);
   blades.vertex(point(s*.53,h*.691,bend*.61),n,c);
   blades.vertex(point(0,h,bend),n,shade(c,1.267));
   blades.face(i,i+1,i+2);blades.face(i+2,i+1,i+3);blades.face(i+2,i+3,i+4);
 }
 const tuft=W.repeats(blades,bounds);
 for(let j=0;j<(wet?0:lite?1278:2196);j++){
   const a=r(0,TAU),rad=Math.sqrt(r(.14,8.957));
   const x=sin(a)*rad,z=cos(a)*rad;
   if(z>.687&&Math.abs(x)<.686)continue;
   tuft.add(...at(x,0,z),r(-PI,PI),r(.571,1.144),r(.831,1.16));
 }
 const paver=[.754,.693,.564,0];
 for(let i=0;i<5;i++){
   const z=.964+.467*i;
   box(...at(.047*sin(i*1.6),-.044,z),r(1.109,1.273),.082,.411,shade(paver,r(.921,1.074)),r(-.039,.039));
 }
 for(let j=0;j<98;j++){
   const a=r(0,TAU),d=r(2.982,3.061);
   ball(...at(sin(a)*d,.007,cos(a)*d),r(.037,.078),r(.023,.057),r(.044,.086),shade(ochre,r(.69,1.51)),6,4,a);
 }
 // Water and the sky from the actual valley remain visible all around.
 const base=m.finish({key:'mosaic',bounds});
 return wet?[base]:[base,tuft.finish()];
}
// The same sample can be inspected against several parts of the live
// valley. These transforms describe stage positions only. They never
// consume a catalog ID, set a plot anchor or enter the saved plan.
const venues={
 'central-plaza':[0,G.y,G.z,0],
 'rainbow-bridge':[0,54.448,599.33,0],
 'waterfall-lake':[1199.61,65.465,170,1.559],
 'sun-kiva-exterior':[-900,180.31,-384.78,0],
 'desert-canyon':[-951.248,210.353,-766.503,2.654],
 cathedral:[620,309.031,-901.313,3.083],
 'kaya-island':[1000.24,32.91,1349.31,.537],
 'grand-gate-closed':[-122.494,18.479,886.73,-.13]
};
for(const {id,yaw,position:[x,y,z],water} of EV.gardens||[])venues[id]=[x,y+.04,z,yaw,water];
function move(m,venue){
 const [x,y,z,yaw]=venues[venue],co=cos(yaw),si=sin(yaw),dy=y-G.y;
 const stride=m.layout.reduce((a,b)=>a+b,0);
 const data=m.vertices.slice();
 function rotate(i){
   const a=data[i],b=data[i+2];
   data[i]=a*co+b*si;data[i+2]=b*co-a*si;
 }
 for(let i=0;i<data.length;i+=stride){
   const u=data[i]-G.x,v=data[i+2]-G.z;
   data[i]=x+u*co+v*si;data[i+1]+=dy;data[i+2]=z+v*co-u*si;
   switch(m.key){
     case 'garden':rotate(i+3);rotate(i+6);break;
     case 'mosaic':case 'hewn':case 'dedication':case 'craft':rotate(i+3);break;
     case 'arbor':case 'inlay':{
       const a=data[i+3],b=data[i+4];
       data[i+3]=a*co-b*si;data[i+4]=b*co+a*si;
       break;
     }
     case 'water':data[i+3]+=dy;break;
     case 'spill':break;
     default:throw Error('Unsupported garden shape '+m.key);
   }
 }
 m.bounds=[x,y+1.6,z,7.8];
 return data;
}
function lineOfSight(venue,yaw,tilt,distance,aspect,revision,roof=0,focus=.937){
 const [x,y,z,angle,water]=venues[venue];
 const target=[x,y+focus+roof*1.182,z];
 yaw+=angle;
 distance*=1+.326*roof;
 // Keep the eye inside the available space at a terrace, balustrade
 // or pavilion. Widen the lens for the remaining zoom travel.
 const free=venue==='central-plaza'||venue==='desert-canyon'||venue==='sun-kiva-exterior';
 const limit=venue.startsWith('garden-')?6.434:free?14:venue==='waterfall-lake'?6.911:venue==='kaya-island'?4.62:5.441;
 const reach=min(distance,limit);
 const v=[sin(yaw)*cos(tilt),sin(tilt),cos(yaw)*cos(tilt)];
 const eye=W.ray(target,v,reach),front=v.map(x=>-x);
 const right=W.unit(W.cross(front,[0,1,0])),up=W.cross(right,front);
 const lens=max(.498,.677/aspect)*distance/reach;
 return {eye,front,right,up,target,distance,lens:[lens*aspect,lens],gate:venue==='grand-gate-closed'?0:1,revision,shadowRadius:13.1,
   ...(water==null?{}:{underwater:true,depth:water-eye[1],waterline:water,submerged:1})};
}
G.sample=sample;
G.move=move;
G.lineOfSight=lineOfSight;
// In-world catalog sample. The renderer owns the temporary pieces.
// The catalog supplies only the visible record and its estimate action.
// It cannot change the position of an object in the shared landscape.
G.showroom=(renderer,field,surface,control,parent)=>{
 const {escape:esc,icon,$,money,dialog}=EV;
 const {groups,parts}=EV.gardenCatalog;
 const markers=groups[0][1].map(key=>parts.get(key));
 const labels={it_headstone_classic:'Granite stone',it_headstone_heart:'Marble heart',it_obelisk:'Obelisk',
   it_statue_dog:'Dog statue',it_statue_cat:'Sleeping cat',it_plaque_bronze:'Bronze plaque'};
 const explorer=surface.closest('.explorer');
 const sets=new Map();
 // Aim through the body of a sculpture, keeping the useful tap
 // target clear of any gap between the paws and the pedestal.
 const focus={it_statue_dog:1.293,it_statue_cat:.782,it_headstone_heart:1.166,it_headstone_classic:1.03};
 let current=null,serial=0,revision=0;
 function prepare(id){
    if(!sets.has(id)){
       const sample=id==='base'||id==='submerged-base';
       const items=sample?G.sample(field,id==='submerged-base'):G.monument(id,field.n===513);
       const meshes=items.map(m=>({...m,visible:()=>!!current&&(sample?current.base===id:current.marker===id)}));
       renderer.installSample(meshes);
       sets.set(id,meshes);
    }
    for(const m of sets.get(id)){
       if(m.atVenue===current.venue)continue;
       renderer.relocate(m,G.move(m,current.venue));m.atVenue=current.venue;
    }
 }
 function open({record,venue,estimate,back}){
    if(current||parent.aborted)return;
    const life=new AbortController(),{signal}=life;
    const marker=markers[0].id;
    const display=!!EV.place(venue)?.garden;
    current={venue,marker,base:venues[venue][4]!=null?'submerged-base':'base'};serial++;
    const demo=current;
    let yaw,tilt,range;
    function reset(){yaw=-.126;tilt=.211;range=6.891}
    function zoom(f){range=W.clamp(range*f,3.819,11.358)}
    function turn(x,y){yaw-=x;tilt=W.clamp(tilt+y,.025,1.278)}
    function key(k){
       if(k==='Home'||k==='r')reset();
       if(k==='+'||k==='=')zoom(.843);
       if(k==='-'||k==='_')zoom(1.186);
       if(k==='ArrowLeft'||k==='a')turn(.17,0);
       if(k==='ArrowRight'||k==='d')turn(-.17,0);
       if(k==='ArrowUp'||k==='w')turn(0,.102);
       if(k==='ArrowDown'||k==='s')turn(0,-.102);
    }
    reset();
    try{
       prepare(demo.base);prepare(marker);
       revision++;
       if(!control.inspect({
          gardenPreview:display,
          camera:aspect=>G.lineOfSight(venue,yaw,tilt,range,aspect,'sample'+revision,demo.marker==='it_obelisk'?.53:0,focus[demo.marker]),
          key,zoom,drag:(dx,dy)=>turn(dx*.0065,dy*.0046)
       }))throw Error('Camera in use');
    }catch(e){current=null;throw e}
    const panel=document.createElement('div');
    panel.className='sample-hud';
    panel.innerHTML=`<button id="end-sample" class="btn" type="button">${icon('left',18)}${display?'Back to garden':'Back to plots'}</button>
       <section class="sample-tray" aria-label="Sample garden">
        <div class="sample-title">
         <span>3D sample · ${esc(EV.place(venue).title)}</span>
         <h2>${esc(record.legacyId)} · ${money(record.price)}</h2>
         <small>Membership extra. Location and availability unverified.</small>
        </div>
        <div class="sample-actions">
         <label><span>Optional marker · <b id="sample-extra" aria-live="polite">${money(markers[0].price)}</b></span><select id="sample-marker">${markers.map(p=>`<option value="${p.id}" title="${esc(p.name)}">${esc(labels[p.id]||p.name)}</option>`).join('')}</select></label>
         <button type="button" id="sample-plan" class="btn light" aria-haspopup="dialog">Estimate ${icon('arrow',17)}</button>
        </div>
       </section>`;
    explorer.classList.add('sampling');
    explorer.append(panel);
    const select=$('#sample-marker',panel);
    const oldTitle=document.title;
    document.title='Sample garden · '+record.legacyId+' · Eternal Valley';
    const caption=$('.view-focus span'),help=$('#nav-help');
    const before=[caption.textContent,help.textContent,surface.getAttribute('aria-label')];
    surface.setAttribute('aria-label','Sample garden for '+record.legacyId);
    caption.textContent='Arrows orbit · Enter estimates · Esc closes';
    help.textContent='View the example garden. Arrows turn and tilt. Plus and minus zoom. R resets. Tap the garden or press Enter for a cost estimate. Escape returns to the '+(display?'garden.':'original records.');
    function close(){
       if(current!==demo)return;
       life.abort();serial++;current=null;
       explorer.classList.remove('sampling');
       panel.remove();
       caption.textContent=before[0];help.textContent=before[1];surface.setAttribute('aria-label',before[2]);
       document.title=oldTitle;
       control.inspect(null);
       back();
    }
    function openPlan(){
       if(!signal.aborted&&!parent.aborted&&current===demo&&!dialog.open)estimate(demo.marker);
    }
    select.onchange=()=>{
       const chosen=select.value;
       try{prepare(chosen)}catch(e){
          EV.notify('This marker could not be displayed.');select.value=demo.marker;return;
       }
       demo.marker=chosen;
       $('#sample-extra',panel).textContent=money(parts.get(chosen).price);
       revision++;serial++;control.wake();
    };
    $('#sample-plan',panel).onclick=openPlan;
    $('#end-sample',panel).onclick=close;
    document.addEventListener('keydown',e=>{
       if(dialog.open||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
       if(e.key==='Escape'&&e.target!==select){e.preventDefault();close()}
       if(e.key==='Enter'&&e.target===surface){e.preventDefault();openPlan()}
    },{signal});
    // A drag, secondary button or pinch never activates a plot. The
    // single-tap query is checked again after the GPU returns.
    let anchor;
    surface.addEventListener('pointerdown',e=>{
       serial++;
       anchor=e.isPrimary&&e.button===0?[e.clientX,e.clientY,e.pointerId]:null;
    },{signal});
    const cancel=()=>{anchor=null};
    surface.addEventListener('pointercancel',cancel,{signal});
    surface.addEventListener('pointermove',e=>{
       if(anchor&&Math.hypot(e.clientX-anchor[0],e.clientY-anchor[1])>5)cancel();
    },{signal});
    surface.addEventListener('pointerup',e=>{
       if(!anchor||anchor[2]!==e.pointerId)return;
       const d=Math.hypot(e.clientX-anchor[0],e.clientY-anchor[1]);
       cancel();
       if(d>5)return;
       const rect=surface.getBoundingClientRect(),id=++serial;
       renderer.pickSample((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height,()=>{
          if(id===serial)openPlan();
       });
       control.wake();
    },{signal});
    parent.addEventListener('abort',()=>life.abort(),{once:true,signal});
    surface.focus({preventScroll:true});
 }
 return open;
};
W.exhibit=G;
})();
