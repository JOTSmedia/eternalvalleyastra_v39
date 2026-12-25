'use strict';
(() => {
const W=EV.world,root='assets/world/';
// Sprigs and fountain sprays are shared between many stands. Store
// the base and bearing of each blade once for the whole instance set.
// The stem is fixed in the local branch frame. The free end of a leaf
// has a separate motion, just as on the larger forest models.
const joints=new WeakMap();
W.sprayPivots=(key,v)=>{
 if(joints.has(v))return joints.get(v);
 const arbor=key==='arbor',factor=arbor?4096:16384;
 const packed=new Int16Array(v.length/10*4);
 for(let i=0;i<v.length;){
    const start=arbor?v[i+9]===1.125:v[i+8]>0&&v[i+8]<4&&v[i+7]===0;
    if(!start){i+=10;continue}
    const diamond=arbor?v[i+29]===2.125:v[i+37]===1;
    const maple=!arbor&&v[i+8]===1.5;
    const count=maple?29:diamond?4:6,end=i+count*10;
    const tip=arbor&&diamond?i+20:end-10;
    const a=Math.atan2(v[tip]-v[i],v[tip+2]-v[i+2]);
    const heading=Math.round((a+Math.PI)*4500)+1024;
    const x=Math.round(v[i]*factor),y=Math.round(v[i+1]*factor),z=Math.round(v[i+2]*factor);
    for(;i<end;i+=10){
       const u=i/10*4;
       packed[u]=x;packed[u+1]=y;packed[u+2]=z;packed[u+3]=heading;
    }
 }
 joints.set(v,packed);
 return packed;
};
function lampSites(v,id){
    const blobs=[];
    for(let i=0;i<v.length;i+=10){
       if(v[i+9]!==id||v[i+6]<.54||v[i+8]>v[i+6])continue;
       const x=v[i],y=v[i+1],z=v[i+2];
       let b=blobs.find(a=>Math.abs(x-a[0])<1.69&&Math.abs(y-a[1])<1.93&&Math.abs(z-a[2])<1.69);
       if(!b)blobs.push(b=[x,y,z,x,y,z,x,y,z]);
       for(let j=0;j<3;j++){
          b[j+3]=Math.min(b[j+3],v[i+j]);b[j+6]=Math.max(b[j+6],v[i+j]);
          b[j]=(b[j+3]+b[j+6])*.5;
       }
    }
    return blobs.map(([x,y,z,l,b,t,r,h,d])=>[x,y,z,Math.hypot(r-l,h-b,d-t)]);
}
function pack(source){
   const data=new ArrayBuffer(source.length/10*24);
   const xyz=new Float32Array(data),n=new Uint32Array(data),paint=new Float16Array(data);
   for(let i=0,d=0;i<source.length;i+=10,d+=6){
      xyz[d]=source[i];xyz[d+1]=source[i+1];xyz[d+2]=source[i+2];
      const x=source[i+3],y=source[i+4],z=source[i+5];
      if(Math.max(Math.abs(x),Math.abs(y),Math.abs(z))>1.0001)return source;
      n[d+3]=(Math.round(x*511)&1023)|((Math.round(y*511)&1023)<<10)|((Math.round(z*511)&1023)<<20);
      const j=d*2+8;
      paint[j]=source[i+6];paint[j+1]=source[i+7];
      paint[j+2]=source[i+8];paint[j+3]=source[i+9];
   }
   return new Uint8Array(data);
}
// The player, layered atlas and design view share the same model. Keep
// a single copy of immutable masonry in the exact format sent to WebGL.
// XYZ are still 32-bit coordinates. The other three words hold a normal
// and four half floats. Bounds and swim queries read only XYZ. Collect
// light locations and material IDs from the original, before rounding.
function keepStone(m){
 if((m.key!=='mosaic'&&m.key!=='craft')||m.feature==='sample'||m.animate||
    m.visibleInstances||m.instances!=null||m.shape||!m.indices||
    m.layout.length!==3||m.layout[0]!==3||m.layout[1]!==3||m.layout[2]!==4)return;
 const original=m.vertices,bytes=pack(original);
 if(bytes===original)return;
 m.surfaceData={bytes,layout:m.layout,material:original[9],lights:lampSites(original,9)};
 m.vertices=new Float32Array(bytes.buffer);
 m.layout=[3,3];
}
// A small lighting directory for the night walk. The same glass
// geometry drives the lamp and its pool of light. Read it once and
// share the result across views, without querying any rendered pixels.
const lights=new WeakMap();
W.lampGrid=meshes=>{
 if(lights.has(meshes))return lights.get(meshes);
 const bins=new Map(),forms=new Map();
 let samples=0,peak=0,count=0;
 function shape(v,id){
    if(forms.has(v))return forms.get(v);
    const lamps=lampSites(v,id);
    forms.set(v,lamps);
    return lamps;
 }
 function place(x,y,z,span){
    if(y<=0)return;
    const radius=Math.max(4.32,Math.min(11.4,3.23+span*4.27));
    const lamp=[x,y,z,radius];
    count++;
    const x0=Math.floor((x-radius)/16),x1=Math.floor((x+radius)/16);
    const z0=Math.floor((z-radius)/16),z1=Math.floor((z+radius)/16);
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
       const cell=(j+128)*256+i+128;
       let bin=bins.get(cell);
       if(!bin)bins.set(cell,bin=[]);
       bin.push(lamp);samples++;peak=Math.max(peak,bin.length);
    }
 }
 for(const m of meshes){
    // The Phantasm Tree has hundreds of pinpricks of gold. Their
    // light is confined to the edges of the crystals.
    if(m.feature==='desert-canyon'&&m.detail==='life.jpg')continue;
    if(m.key==='inlay'){
       const v=m.vertices;
       for(const [x,y,z,width] of shape(m.shape,9))for(let i=0;i<v.length;i+=7){
          const a=v[i+3],b=v[i+4],s=v[i+5];
          place(v[i]+(a*x+b*z)*s,v[i+1]+y*s,v[i+2]+(a*z-b*x)*s,width*s);
       }
    }else if(m.key==='mosaic'||m.key==='craft'||m.key==='prism'){
       for(const lamp of m.surfaceData?.lights||shape(m.vertices,m.key==='prism'?10:9))place(...lamp);
    }
 }
 // 16 m squares, then packed XYZ/range records. Store every light
 // touching a cell so a branch can sway across a cell boundary.
 const height=256+Math.ceil(samples/256);
 const data=new Float32Array(256*height*4);
 let next=65536;
 for(const [cell,list] of bins){
    data[4*cell]=next;data[4*cell+1]=list.length;
    for(const lamp of list)data.set(lamp,4*next++);
 }
 const grid={data,height,peak,count};
 lights.set(meshes,grid);
 return grid;
};
let model=null;
function image(url){
 return new Promise((resolve,reject)=>{
   const im=new Image();
   im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Texture unavailable'));
   im.src=url;
 });
}
// The Earth curtain and the 3D canvas share the page's event loop.
// Hand control back between CPU batches without waiting an entire
// display interval after each tiny batch.
function breathe(){
 if(!EV.intro||document.hidden)return globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0));
 return new Promise(resolve=>{
   let frame=requestAnimationFrame(finish),timer=setTimeout(finish,68);
   function finish(){
      cancelAnimationFrame(frame);clearTimeout(timer);
      resolve();
   }
 });
}
W.reliefMap=field=>{
 // A reduced height map allows a thin layer of valley mist to follow
 // the river and stay below the higher crags. No additional downloads.
 const n=field.n===513?256:512;
 const pixels=new Uint8Array(4*n*n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(i+.5)/n*4096-2048,z=(j+.5)/n*4096-1776;
    const v=field.top(x,z);
    const k=4*(j*n+i);
    pixels[k]=W.clamp(Math.round(v*.25),0,255);
    pixels[k+1]=W.clamp(Math.round(196*(v-field.height(x,z))),0,255);
    pixels[k+2]=W.clamp(Math.round((Math.max(v,0)+53.-field.top(x-124.65,z+87.28))*2.404+124),0,255);
    pixels[k+3]=255;
 }
 return {pixels,width:n,height:n};
};
async function prepare(){
 // Wait for the embedded pack only when opening a local file. On a
 // web preview start the height grid and core materials immediately.
 // The scenery scripts need the craft helpers at evaluation time.
 if(location.protocol==='file:')await EV.load(root+'offline.js');
 const geometry=EV.load('js/world/craft.js?v='+W.rev).then(()=>Promise.all(['geology','falls','bridge','banks','garden','cherry','sprigs','understory','pools','tree','plaza','architecture','terraces','gate','promenade','mosaic','oasis','citadel','nave','mesa','kiva','hearth','phantasm','pagoda','meditation','guardian','island','causeway','seabed','coral','aquatic','shelf','abyss','shallows','plunge','arbor','fountain','avenue','gilding','flowers','visitors','wildlife','walks','canopy','east','foot','strand','tidelands','hound','swim-collision','cetaceans','pondlife','twilight','midwater','deep-ocean','seep','fetch','courts'].map(name=>EV.load('js/world/'+name+'.js?v='+W.rev))));
 const embedded=W.embedded;
 const lite=EV.saver()||matchMedia('(max-width: 740px)').matches;
 const file=lite?'terrain-lite.bin.gz':'terrain.bin.gz';
 const sources=Object.values(W.textures).map(f=>image(embedded?.[f]||root+f+'?v='+W.rev));
 const unpack=async file=>{
   const res=await fetch(embedded?.[file]||root+file+'?v='+W.rev);
   if(!res.ok)throw Error('Terrain unavailable');
   let bytes=new Uint8Array(await res.arrayBuffer());
   if(bytes[0]===31&&bytes[1]===139){
     const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
     bytes=new Uint8Array(await new Response(stream).arrayBuffer());
   }
   return bytes.buffer;
 };
 const weather=lite?'weathering-lite.webp':'weathering.webp';
 // Each model registers its own material at script evaluation.
 // Collect the list only after the last module has registered.
 const fine=geometry.then(()=>Promise.all([...(W.detailFiles||[]),'sunlight.jpg','twilight.jpg',weather].map(async f=>[
   f,await image(embedded?.[f]||root+f+'?v='+W.rev)
 ])));
 // The outcrop is static mesh data. Load it in parallel with the height
 // grid. A missing optional material must leave the main valley usable.
 const mineral=lite?'crag-lite.webp':'crag.webp';
 const crag=Promise.all([
    unpack('crag.bin.gz'),image(embedded?.[mineral]||root+mineral+'?v='+W.rev),geometry
 ]).then(([bytes,texture])=>[W.unpackCrag(bytes),texture]).catch(()=>{
    console.warn('Rock detail unavailable. Showing the underlying ridge.');
    return [];
 });
 const barkName='bark.webp';
 const bark=EV.saver()?null:image(embedded?.[barkName]||root+barkName+'?v='+W.rev).catch(()=>null);
 const [textures,packed,files,[stone,atlas],grain]=await Promise.all([Promise.all(sources),unpack(file),fine,crag,bark]);
 const field=W.decode(packed);
 if(stone){field.crag=stone;files.push(['crag',atlas])}
 const details=Object.fromEntries(files);
 details.bark=grain||{pixels:new Uint8Array([158,128,128,255]),width:1,height:1};
 details.weather=details[weather];delete details[weather];
 details.relief=W.reliefMap(field);
 details.current=W.currentMap(field);
 const parts=[];
 let since=performance.now();
 for(const part of W.sceneParts(field)){
    if(part.length)parts.push(part);
    if(performance.now()-since>7){
       await breathe();
       since=performance.now();
    }
 }
 const meshes=W.scene(field,parts);
 const grove=meshes.find(m=>m.key==='trees');
 if(grove){
    grove.beds=meshes.filter(m=>m.rootSites).map(m=>m.rootSites);
    grove.meadows=meshes.filter(m=>m.groundCover).map(m=>m.groundCover);
    details.roots=W.treeRoots(grove.vertices,grove.beds);
    await breathe();
    field.windMap=details.windMap=W.windGrid(details.relief,details.roots);
 }
 // The flight and orbit height maps above have already used the full
 // mesh. Keep animated, instanced and editable models in their own form.
 if(typeof Float16Array==='function'&&globalThis.WebGL2RenderingContext?.HALF_FLOAT){
    for(const m of meshes){
       keepStone(m);
       if(performance.now()-since>7){await breathe();since=performance.now()}
    }
 }
 W.swimObstacles(field,meshes);
 return {textures,field,details,meshes};
}
// Keep an immediate return through Map or the catalog cheap. Once no
// active page needs 3D, let the decoded field, meshes and textures go.
// Only the shared in-memory cache is dropped. Visitor records are separate.
const users=new Set();
const idleLifetime=30000;
let expiry=0;
function release(){
 expiry=0;
 if(!users.size)model=null;
}
async function data(signal){
 if(signal?.aborted)return null;
 if(expiry){clearTimeout(expiry);expiry=0}
 if(signal&&!users.has(signal)){
   users.add(signal);
   signal.addEventListener('abort',()=>{
     users.delete(signal);
     if(!users.size)expiry=setTimeout(release,idleLifetime);
   },{once:true});
 }
 if(!model){
   const pending=prepare().catch(err=>{
     if(model===pending)model=null;
     throw err;
   });
   model=pending;
 }
 return model;
}
// Local tangent plane on the nearest visible body of water. During this
// pass the camera is reflected, and projection uses the water as near clip.
function mirrorPlane(cam,field){
 if(cam.atlas||cam.distance>820||cam.underwater||(cam.inside&&!cam.inside.focus&&!cam.inside.mirror))return null;
 const [x,y,z]=cam.target;
 const {unit,dot,ray}=W;
 let best=null,cost=Infinity;
 function consider(x,z){
   const h=field.height(x,z,true),bed=field.height(x,z);
   if(h-bed<.18||Math.abs(y-h)>126||cam.eye[1]<h+1)return;
   const pt=[x,h,z],dist=W.dot(cam.front,W.sub(pt,cam.eye));
   if(dist<1)return;
   const [u,v]=W.project(pt,cam);
   const score=Math.hypot(x-cam.target[0],z-cam.target[2])+(Math.abs(u-.5)+Math.abs(v-.5))*40;
   if(u<-.14||v<-.14||u>1.14||v>1.14||score>=cost)return;
   const slope=(a,b)=>(field.height(x+a,z+b,true)-field.height(x-a,z-b,true))/16;
   const normal=unit([-slope(8,0),1,-slope(0,8)]);
   if(normal[1]<.969)return;
   best=[...normal,-dot(normal,pt)];cost=score;
 }
 if(Math.abs(x+790)<43&&z<56&&z>-86&&y<202&&cam.eye[1]>113.2){
   best=[0,1,0,-112.362];cost=0;
 }
 if(Math.hypot(x,z+70)<42&&y<141&&cam.eye[1]>89.8){
   best=[0,1,0,-88.85];cost=0;
 }
 if(cam.inside?.mirror||Math.hypot(cam.eye[0]+790,cam.eye[2]+97.375)<18.&&cam.eye[1]<123.){
    best=[0,1,0,-(cam.inside?.mirror||112.454)];cost=0;
 }
 if(Math.abs(cam.eye[0]-620.)<18.2&&cam.eye[2]< -939.&&cam.eye[2]> -1034.&&cam.eye[1]<345.41){
   best=[0,1,0,-331.205];cost=0;
 }
 consider(x,z);
 if(!best)for(const f of [.17,.36,.56,.88,1.24])for(const r of [0,.7854,1.571,2.356,3.142,3.927,4.712,5.498]){
   consider(x+Math.cos(r)*cam.distance*f,z+Math.sin(r)*cam.distance*f);
 }
 return best;
}
// There is one reflected view per frame. Keep its surface while it fades
// into the sky and screen-space reflection, then bring in the new surface.
// Blending the two planes themselves would sweep a false horizon across
// the river. Ignore isolated one-frame changes between neighbouring lakes.
function reflection(cam,field,state,time=0){
 const {dot,ray,clamp}=W;
 const ease=x=>(x=clamp(x,0,1),x*x*(3-2*x));
 let plane=mirrorPlane(cam,field),strength=1;
 if(state){
   const dt=time-state.time,old=state.plane;
   if(dt>0&&dt<.24&&!cam.underwater&&!cam.atlas&&cam.inside?.water==null){
      const compatible=old&&plane&&plane[0]*old[0]+plane[1]*old[1]+plane[2]*old[2]>.99992&&
         Math.abs(dot(cam.target,plane)+plane[3]-dot(cam.target,old)-old[3])<1.38;
      const elapsed=Math.min(.05,dt);
      if(old&&!compatible&&state.level>0){
         // A plane just crossed by the eye has already faded to zero.
         state.level=dot(cam.eye,old)+old[3]>1.15?Math.max(0,state.level-elapsed/.21):0;
         plane=state.level>0?old:null;
      }else state.level=plane?Math.min(1,state.level+elapsed/.29):0;
   }else state.level=plane?1:0;
   state.time=time;state.plane=plane;
   strength=ease(state.level);
 }
 if(!plane)return null;
 const n=plane.slice(0,3);
 const height=dot(cam.eye,n)+plane[3];
 // Give long, low passes more time to fade as the eye approaches
 // the reflecting plane. Preserve close-up pool and inlaid floor views.
 // A low view along Mirror Lake still sees its opposite bank. These
 // ripples share a level plane. Keep the submerged camera behind the
 // crest, then bring back the shore as soon as the lens clears it.
 const calm=ease((cam.eye[0]-708)/170)*ease((cam.eye[2]+28)/98)*
     ease((490-cam.eye[2])/75)*ease((1.1-Math.abs(plane[3]+64))/.88);
 const fadeHeight=(1.75+8*ease((cam.distance-156)/143))*(1.-calm)+.973*calm;
 strength*=ease((820-cam.distance)/190)*ease((height-1.15)/fadeHeight);
 if(strength<=.0001)return null;
 function flip(a){return ray(a,n,-2*dot(a,n))}
 return {...cam,eye:ray(cam.eye,n,-2*height),front:flip(cam.front),right:flip(cam.right),up:flip(cam.up),
         plane,hidden:null,reflected:true,mirrorWeight:strength};
}
// Atlas captures and diagnostics can still construct a renderer in
// one call. The interactive view yields between GPU submissions and
// releases partial resources if the visitor chooses another page.
// Sample the actual water mesh, including the curved banks and the
// two irregular rows at the falls. A short-lived cache holds only the
// cells close to a single camera entry, never the whole landscape.
function contactSurface(field){
 const {step,n,data}=field;
 const {abs,floor,min,max}=Math;
 const row=j=>j*step-1776-(n===513&&(j===110||j===115)?4:0);
 const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
 const cells=new Map();
 function cell(i,j){
    const index=j*(n||4096)+i;
    let c=cells.get(index);
    if(c)return c;
    const fine=W.waterPatch?.(field,index),side=fine?.side||2;
    const lo=row(j),dz=row(j+1)-lo;
    const points=[];
    for(let b=0;b<side;b++)for(let a=0;a<side;a++){
       const x=(i+a/(side-1))*step-2048,z=lo+b*dz/(side-1);
       const k=2*(index+b*n+a);
       const off=fine?fine.offset+2*(b*side+a):0;
       const bed=fine?fine.values[off]:data?data[k]/16-256:field.height(x,z);
       const h=fine?fine.values[off+1]:data?data[k+1]/16-256:field.height(x,z,true);
       const d=h-bed;
       // A positive coefficient selects the sea swell and a negative
       // one the lake. Both fade at the same depth as the main grid.
       let wave=0;
       if(h<.031&&z>630)wave=smooth((d-.05)/4.15)*(1-smooth((max(abs(x),abs(z-272))-1560)/488));
       if(h>36&&d>.24){
          let diff=min(abs(h-606),abs(h-118),abs(h-300),abs(h-64));
          if(x>900&&z< -698)diff=min(diff,abs(h-248));
          if(x< -850&&z>88)diff=min(abs(h-319),abs(h-56),abs(h-38));
          wave=-(1-smooth((diff-.03)/.9))*smooth((d-.31)/3.03)*(h<80&&x>=-850?smooth((x-381)/191):1);
       }
       points.push({x,z,bed,h,wave});
    }
    c={points,side,lo,dz};
    cells.set(index,c);
    return c;
 }
 const q={};
 return (x,z)=>{
    let u=(x+2048)/step,v=(z+1776)/step;
    if(n===513){
       if(v>=109.5&&v<110)v=110;
       if(v>=114.5&&v<115)v=115;
    }
    const i=floor(u),j=floor(v);
    const {side,points,lo,dz}=cell(i,j);
    const parts=side-1;
    // Adding the terrain offset can round a point just below a seam
    // onto the next cell. Keep its barycentric weights inside it.
    u=max(0,min(parts,(u-i)*parts));
    v=max(0,min(parts,(z-lo)*(parts/dz)));
    const a=min(floor(u),parts-1),b=min(floor(v),parts-1);
    u-=a;v-=b;
    let s=1,k=b*side+a;
    if(u+v>1){u=1-u;v=1-v;s=-1;k+=side+1}
    const A=points[k],B=points[k+s],C=points[k+s*side],w=1-u-v;
    q.a=A;q.b=B;q.c=C;
    q.va=w*A.wave;q.vb=u*B.wave;q.vc=v*C.wave;
    q.bed=w*A.bed+u*B.bed+v*C.bed;
    q.h=w*A.h+u*B.h+v*C.h;
    return q;
 };
}
function swell(p,weight,t){
 if(!weight)return 0;
 const {sin,cos}=Math,{x,z}=p;
 return weight>0?weight*(.151*sin(.056*x+.121*z+t*1.148)+.092*sin(-.067*x+.213*z+t*1.511)+.068*cos(.264*x+.151*z+t*1.708)):
    -weight*(.067*sin(.043*x+.166*z+1.117*t)+.036*cos(.161*x-.201*z+1.313*t));
}
function movingLevel(q,t){
 return q.h+swell(q.a,q.va,t)+swell(q.b,q.vb,t)+swell(q.c,q.vc,t);
}
// Keep one small cache of the water triangles under each shedding
// tree. Petals settle on the same moving surface as a dive entry.
W.lakeSampler=field=>{
 const samples=contactSurface(field);
 return (x,z,t)=>movingLevel(samples(x,z),t);
};
W.entryLevel=(field,x,z,h,t)=>{
 if(Math.abs(x)>2039||z< -1767||z>2311)return h;
 const q=contactSurface(field)(x,z);
 if(!field.data&&Math.abs(h-q.h)>.014)return h;
 return movingLevel(q,t);
};
// Follow the local surface across the near plane. A short symmetric
// difference softens the transition between adjacent triangle normals.
W.waterFrame=(field,x,z,h,t,out)=>{
 out[0]=h;out[1]=out[2]=out[3]=0;
 if(Math.abs(x)>2039||z< -1767||z>2311)return;
 const sample=contactSurface(field),q=sample(x,z);
 if(Math.abs(q.h-h)>.71||q.h-q.bed<.51)return;
 const center=movingLevel(q,t),d=.321;
 const slope=(a,b)=>(movingLevel(sample(x+a,z+b),t)-movingLevel(sample(x-a,z-b),t))/(2*d);
 const dx=slope(d,0),dz=slope(0,d);
 if(Math.hypot(dx,dz)>.73)return;
 out[0]=center;out[1]=dx;out[2]=dz;out[3]=1;
};
// One clock and one contact per rendered view. Resuming a still frame,
// jumping to another stop or dissolving between cameras is not a dive.
W.entryTracker=field=>{
 const {abs,min,max,hypot}=Math;
 let previous=null,impact=null,side=0;
 return (cam,t,disabled=false)=>{
    if(disabled||!Number.isFinite(cam.waterline)||cam.atlas||cam.reflected){
       previous=impact=null;side=0;return null;
    }
    const [x,y,z]=cam.eye,h=cam.waterline;
    const p=previous;
    const dt=p?t-p.t:0;
    const dx=p?x-p.x:0,dy=p?y-p.y:0,dz=p?z-p.z:0,d=hypot(dx,dy,dz);
    // When the swimmer takes the same camera from a timed shot,
    // keep its wake and its side of the interface. A new shot, jump
    // or destination still resets the tracker below.
    if(cam.swimmer&&p?.take!=null&&cam.take==null&&d<.118&&abs(p.h-h)<.044&&dt>=0&&dt<=.165){
       p.take=cam.take;
       if(impact)impact.take=cam.take;
    }
    if(p&&dt===0&&d<.0001&&cam.take===p.take)return impact;
    const cut=!p||dt<=0||dt>.165||p.take!==cam.take||d>max(.145,dt*49)||abs(h-p.h)>.94;
    if(cut){
       impact=null;side=0;
    }
    const level=abs(h-y)<4.75?W.entryLevel(field,x,z,h,t):h;
    const above=y-level;
    if(impact){
       impact.age=t-impact.time;
       if(impact.age>3.07||hypot(x-impact.x,y-impact.y,z-impact.z)>58)impact=null;
    }
    // The front dome touches before the centre goes under. Make the
    // contact continuous even between two rendered frames.
    // The lens already straddles a wave at a waterline lookout.
    // A dip pushes the remaining cap under water. Use the same
    // immersed section in reverse when rising back to this lookout.
    // Only deliberate travel can arm it. A bobbing wave cannot.
    const stroke=cam.lineStroke||0;
    const rim=stroke?-.14:side>0?.386:0.;
    if(stroke&&!cut&&p.stroke!==stroke&&stroke*(p.above-rim)>0)side=stroke;
    if(side&&side*(above-rim)<=0&&side*(p.above-rim)>0&&abs(dy)>.065*dt){
       const speed=side*(p.above-above)/dt;
       const f=(p.above-rim)/(p.above-above);
       const ix=p.x+dx*f,iz=p.z+dz*f;
       const base=field.height(ix,iz,true);
       if(-side*dy>0&&speed>.13&&abs(base-h)<.65&&base-field.height(ix,iz)>.55){
          const gain=min(1.34,.21+.229*Math.sqrt(speed)+.028*hypot(dx,dz)/dt)*(side>0?1:.56)*(stroke?.75:1);
          const age=(1-f)*dt;
          const drag=min(1,10.5*dt/max(.0001,d));
          const plane=[];
          W.waterFrame(field,ix,iz,base,t-age,plane);
          impact={x:ix,y:plane[0],z:iz,base,age,time:t-age,gx:plane[1],gz:plane[2],
             vx:dx*drag/dt,vy:dy*drag/dt,vz:dz*drag/dt,force:side*gain,take:cam.take};
       }
       side=0;
    }
    // A short dead band rejects the bracketing waves of one impact.
    if(above>.452||above<-.341)side=above>0?1:-1;
    previous={x,y,z,h,above,t,stroke,take:cam.take};
    return impact;
 };
};

// Only a seed, an angle and a class per instance. All positions and
// velocities are evaluated in world space on the shared scene clock.
function spraySeeds(lite){
 // Rim, airborne spray, rising pockets, mist, then a small group
 // of ejecta and bubbles for each of the eight returning droplets.
 const counts=lite?[288,245,624,123,8*12]:[512,569,1177,239,8*20];
 const vertices=new Float32Array(counts.reduce((a,b)=>a+b)*4);
 let seed=129731,i=0;
 const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let k=0;k<counts.length;k++)for(let j=0;j<counts[k];j++){
    // Reserve eight airborne instances for the return splashes.
    const heavy=k===1&&j<8;
    vertices[i++]=heavy?1+(j+1)/32:k===4?4+j%8/16:k;
    const angle=k?next()*2*Math.PI:j*2*Math.PI/counts[k];
    vertices[i++]=heavy?j*2.399963+.041:angle;
    vertices[i++]=k?next():2*Math.PI/counts[k];vertices[i++]=next();
 }
 return {key:'sprayEntry',layout:[4],vertices,instances:vertices.length/4,transparent:true};
}

// Refine the wet area around contact. The fine vertices carry the
// three original swell samples, so the edge stays attached to moving
// water. Stop short of exposed banks and sheer vertical drops.
function entryTile(field,lite){
 const edge=6.5,steps=lite?78:104,n=steps+1;
 const spacing=2*edge/steps;
 const vertices=new Float32Array(n*n*14);
 const indices=new Uint16Array(steps*(2*n+1));
 for(let j=0,k=0;j<steps;j++){
    for(let i=0;i<n;i++){indices[k++]=j*n+i;indices[k++]=(j+1)*n+i}
    indices[k++]=65535;
 }
 const tile={vertices,indices,strip:true,layout:[3,1,1,3,3,3],key:'water',entrySurface:true};
 function place({x,z,base}){
    const {abs,min,round,sqrt}=Math;
    if(abs(x)>2039||z< -1767||z>2311)return 0;
    const sample=contactSurface(field),center=sample(x,z);
    if(abs(base-center.h)>.71||center.h-center.bed<1.27)return 0;
    const X=round(x/spacing)*spacing-edge,Z=round(z/spacing)*spacing-edge;
    let radius=edge-.15;
    for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++){
       const px=X+i*spacing,pz=Z+j*spacing;
       const q=sample(px,pz);
       const rr=(px-x)**2+(pz-z)**2;
       if(q.h-q.bed<1.27||abs(q.h-base)>.37+.635*sqrt(rr)){
          radius=min(radius,sqrt(rr)-.34);
          if(radius<1.35)return 0;
       }
       vertices[k++]=px;vertices[k++]=q.bed;vertices[k++]=pz;
       vertices[k++]=q.h;vertices[k++]=1;
       vertices[k++]=q.a.x;vertices[k++]=q.a.z;vertices[k++]=q.va;
       vertices[k++]=q.b.x;vertices[k++]=q.b.z;vertices[k++]=q.vb;
       vertices[k++]=q.c.x;vertices[k++]=q.c.z;vertices[k++]=q.vc;
    }
    return radius;
 }
 // Locate the actual contact triangle, including the diagonal of each
 // strip cell. Read the same three swell weights sent to the GPU.
 function surface(hit,radius,X,Z,t,records,skip){
    const x=hit.x+X,z=hit.z+Z;
    let u=(x-vertices[0])/spacing,v=(z-vertices[2])/spacing;
    const i=Math.floor(u),j=Math.floor(v);
    u-=i;v-=j;
    let k=i+j*n,s=1;
    if(u+v>1){k+=n+1;s=-1;u=1-u;v=1-v}
    const point={x:0,z:0};
    function height(index){
       const a=14*index;
       let h=vertices[a+3];
       for(let k=a+5;k<a+14;k+=3){
          point.x=vertices[k];point.z=vertices[k+1];
          h+=swell(point,vertices[k+2],hit.time+t);
       }
       return h+impactLift(hit,radius,vertices[a]-hit.x,vertices[a+2]-hit.z,t,records,skip);
    }
    return (1-u-v)*height(k)+u*height(k+s)+v*height(k+s*n);
 }
 return {tile,place,surface};
}

// Match the water vertex displacement at a drop's possible landing.
// This runs only for the eight return paths on a new contact. The wet
// mask, slope drift and radial phases follow entryOffset and entryWave
// in shaders.js. The browser test compares with visible water depth.
function impactLift(hit,radius,x,z,t,rings,skip){
 const {abs,max,min,sqrt,sin,cos,exp,hypot}=Math;
 const {vx,vz,gx,gz}=hit,power=abs(hit.force);
 const smooth=q=>q<=0?0:q>=1?1:q*q*(3-2*q);
 const rim=max(.44,radius-.858);
 const wet=1-smooth((hypot(x,z)-rim)/(radius-.128-rim));
 if(!wet)return 0;
 const flow=.113*t/(1+1.63*t),run=4.905*t*t/(1+1.38*t);
 let u=x-vx*flow+gx*run,v=z-vz*flow+gz*run;
 const r0=hypot(u,v);
 if(r0<6.22){
    const f=(vx*u+vz*v)/(8+vx*vx+vz*vz)*(.119/(1+1.86*t));
    u-=f*vx;v-=f*vz;
    const crest=sin(7.61*(.721*u+.612*v)-7.28*t+4.57*v)*cos(9.36*u+6.8*t);
    const cap=sin(14.97*u+12.22*v+4.718*t);
    const w=1+(.051*crest+.017*cap)*(1-smooth((r0-1.46)/4.36))/(1+1.6*t);
    u*=w;v*=w;
 }
 const r=hypot(u,v),d=r-.36-1.826*t;
 const a=(r-.734-(2.316+.62*power)*t)/(.19+.19*t),b=a+1.469;
 const train=exp(-d*d/(.109+.26*t))*smooth((t-.081)/.47);
 let h=exp(-a*a)-.713*exp(-b*b)+.511*train*sin(10.3*(r-.517)-15.8*t);
 // A pad may still be riding the tail after every drop has landed.
 h*=.142*power*exp(-.933*t)*(1-smooth((r-5.317)/.79))*smooth(t/.057)*(1-smooth((t-1.68)/1.34));
 if(rings)for(let i=0;i<32;i+=4){
    const age=t-rings[i+2];
    if(i===skip||!rings[i+2]||age<=0||age>=1.01)continue;
    const drift=2.36*age*age/(1+1.33*age);
    const dx=x-rings[i]+gx*drift,dz=z-rings[i+1]+gz*drift;
    const r2=dx*dx+dz*dz;
    if(r2>3.841)continue;
    const p=(sqrt(r2)-.146-age*(1.319+.173*power))/(.148+.113*age);
    if(abs(p)>4.1)continue;
    const k=smooth(age/.037)*(1-smooth((age-.41)/.6))*power*exp(-2.81*age);
    h+=.036*k*(exp(-p*p)-.924*exp(-1.14*(p+1.28)*(p+1.28)));
 }
 return h*wet;
}

// Follow eight heavier globs from the breaking rim back to the water.
// The landing is solved once per contact, against the moving triangles.
// Each record is (horizontal displacement, landing age, relative height).
// A zero age suppresses droplets headed out of the wet patch.
function fallingWater(insert,hit,radius,records){
 records.fill(0);
 if(!radius)return;
 const {sin,cos,abs,min,sqrt}=Math;
 const {y,gx,gz,vx,vz,force}=hit;
 const power=abs(force);
 const paths=[];
 for(let i=0;i<8;i++){
    const a=i*2.399963+.041,ux=cos(a),uz=sin(a);
    const rate=((5*i+1)%8)/7;
    const birth=.024+.006*i,r=.693;
    const dx=ux*r,dz=uz*r,base=gx*dx+gz*dz;
    const lateral=.719+power*(1.18-.48*rate);
    const u=ux*lateral+.324*vx,v=uz*lateral+.324*vz;
    const speed=1.161+.831*rate+power*(.633+1.172*rate);
    // Search the descending arc only, and stop before it leaves the
    // fine water triangles. No ring is created on a bank or a cliff.
    const peak=(speed-gx*u-gz*v)/9.81;
    const m=u*u+v*v,b=dx*u+dz*v;
    const edge=m<1e-9?1.29:(sqrt(b*b+m*((radius-.49)**2-r*r))-b)/m;
    const end=min(1.29,edge);
    if(peak<=0||end<=.154)continue;
    paths.push({dx,dz,u,v,base,speed,birth,peak,end,k:4*i});
 }
 function land(drop,rings){
    const {dx,dz,u,v,base,speed,birth,peak,end,k}=drop;
    const gap=d=>base+d*(speed-4.905*d)+y-
       insert.surface(hit,radius,dx+u*d,dz+v*d,birth+d,rings,k);
    let lo=Math.max(.154,min(peak,.75*end)),hi=end;
    let left=gap(lo),right=gap(hi);
    if(left<=0||right>=0)return;
    // Keep a bracket even when the wave is steep. Secant steps get
    // close quickly while a minimum step prevents a stalled endpoint.
    for(let n=0;n<16;n++){
       const d=lo+(hi-lo)*Math.max(.17,min(.83,left/(left-right)));
       const error=gap(d);
       if(abs(error)<.000073){
          records[k]=dx+u*d;records[k+1]=dz+v*d;
          records[k+2]=birth+d;records[k+3]=base+d*(speed-4.905*d);
          return;
       }
       if(error>0){lo=d;left=error}
       else{hi=d;right=error}
    }
 }
 // Resolve the primary wave first, then account for rings from the
 // previous drops in time order. Each landing ignores its own ripple.
 for(const path of paths)land(path,null);
 paths.sort((a,b)=>records[a.k+2]-records[b.k+2]);
 for(const path of paths)if(records[path.k+2])land(path,records);
}
W.fallingWater=fallingWater;

function renderer(canvas,assets,gl,bake=false,signal=null){
 const deletes=[];
 const setup=initialize(canvas,assets,gl,bake,signal,deletes);
 function discard(){
    for(const remove of deletes.reverse())remove();
    deletes.length=0;
 }
 if(!signal){
    try{
       let step;
       do{step=setup.next()}while(!step.done);
       return step.value;
    }catch(e){discard();throw e}
 }
 return (async()=>{
    try{
       let since=performance.now();
       while(!signal.aborted){
          const step=setup.next();
          if(step.done)return step.value;
          if(!step.value&&performance.now()-since<7)continue;
          if(step.value)await new Promise(resolve=>setTimeout(resolve,5));
          else await breathe();
          since=performance.now();
       }
       setup.return();
       discard();
       return null;
    }catch(e){discard();throw e}
 })();
}
function* initialize(canvas,assets,gl,bake,signal,deletes){
 // Sorted copies of the garden placements are only needed for upload.
 // Keep handles for lookup by the original, still-live meshes without
 // pinning those temporary CPU arrays for the entire visit.
 const buffers=new WeakMap();
 function object(kind){
  const id=gl['create'+kind]();
  deletes.push(()=>gl['delete'+kind](id));
  return id;
 }
 function attach(program,type,src){
  const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
  if(!signal&&!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){
    const log=gl.getShaderInfoLog(sh);gl.deleteShader(sh);throw Error(log);
  }
  gl.attachShader(program,sh);gl.deleteShader(sh);
 }
 // Keep full position precision at valley scale. The signed normal
 // spans one word, with ten bits per axis. Colour, material, and
 // grain coordinates use four half floats. Other surfaces can still
 // be reduced at upload without modifying the source.
 const half=typeof Float16Array==='function'&&typeof gl.HALF_FLOAT==='number'&&typeof gl.INT_2_10_10_10_REV==='number';
 const stone=new Set(['craft','inlay','mosaic','crystal','prism','gateDoor','footpath','fetchBank','companions','seepCrust']);
 const compact=new WeakSet();
 // Write the coarse garden directly in spatial order, once. Retain
 // full precision for the moving stem, pivot, seed and dimensions.
 // Only leaf and flower pigments are short floats.
 function packBed(solid,sides,k,source,j){
    for(let i=0;i<3;i++){
       solid[k+i]=source[j+i];
       solid[k+3+i]=source[j+6+i];
       solid[k+6+i]=source[j+15+i];
       solid[k+9+i]=source[j+3+i];
       sides[2*k+24+i]=source[j+9+i];
       sides[2*k+28+i]=source[j+12+i];
    }
 }
 function upload(target,typed,dynamic=false,reduce=false){
  if(!buffers.has(typed)){
   const b=object('Buffer');buffers.set(typed,b);
   gl.bindBuffer(target,b);
   const data=reduce?pack(typed):typed;
   if(data!==typed)compact.add(typed);
   gl.bufferData(target,data,dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
  }else gl.bindBuffer(target,buffers.get(typed));
 }
 function attributes(m,shape,plant){
    const stored=m.surfaceData;
    const v=stored?stored.bytes:shape?m.shape:m.vertices;
    const layout=stored?stored.layout:shape?m.shapeLayout:m.layout;
    const dynamic=!shape&&!!(m.animate||m.visibleInstances);
    const instanced=!shape&&m.instances;
    const reduce=!stored&&half&&!dynamic&&!instanced&&!plant&&m.feature!=='sample'&&stone.has(m.key)
      &&layout.length===3&&layout[0]===3&&layout[1]===3&&layout[2]===4;
    if(!plant)upload(gl.ARRAY_BUFFER,v,dynamic,reduce);
    const stride=layout.reduce((a,b)=>a+b),small=!!stored||compact.has(v);
    let offset=0;
    layout.forEach((size,i)=>{
       const slot=shape?i+m.layout.length:i;
       gl.enableVertexAttribArray(slot);
       // A sorted planting sets pointers for the first visible run.
       if(plant){gl.vertexAttribDivisor(slot,1);return}
       if(small&&i===1)gl.vertexAttribPointer(slot,4,gl.INT_2_10_10_10_REV,true,24,12);
       else if(small&&i===2)gl.vertexAttribPointer(slot,4,gl.HALF_FLOAT,false,24,16);
       else gl.vertexAttribPointer(slot,size,gl.FLOAT,false,small?24:stride*4,offset*4);
       if(instanced)gl.vertexAttribDivisor(slot,1);
       offset+=size;
    });
    return stored?v.byteLength/24:v.length/stride;
 }
 // Submit source pairs before uploading the textures. Query link
 // status after the work has had a chance to complete. Late discovery
 // effects still compile on demand.
 const pending=new Map(),parallel=signal&&gl.getExtension('KHR_parallel_shader_compile');
 function submit(key){
    const prog=object('Program'),[vs,fs]=W.programs[key];
    attach(prog,gl.VERTEX_SHADER,vs);
    attach(prog,gl.FRAGMENT_SHADER,W.features.encode(key,fs));
    gl.linkProgram(prog);
    return prog;
 }
 if(signal){
    const keys=new Set(['sky','post']);
    if(!EV.saver()&&assets.meshes.some(m=>m.key==='trees'))keys.add('canopyShade');
    if(!bake){keys.add('overlap');keys.add('sprayEntry')}
    for(const mesh of assets.meshes)if(mesh.instances!==0){
       keys.add(mesh.key);
       if(W.programs[mesh.key+'Shadow'])keys.add(mesh.key+'Shadow');
    }
    for(const key of keys){
       pending.set(key,submit(key));
       yield;
    }
 }
 const texNames=Object.keys(W.textures);
 const lite=assets.field.n===513;
 const shadowSize=bake?4096:lite?1024:2048;
 // Preserve the energy of sunlight and small highlights through the
 // reflection and bloom passes when the device supports half-float color.
 const wide=!bake&&!lite&&gl.getExtension('EXT_color_buffer_float');
 const assetHandles=[],glassUnit=texNames.indexOf('crownsTex');
 const units={mirrorTex:glassUnit,shadows:texNames.length,sceneTex:texNames.length+1,depthTex:texNames.length+2};
 // Wind belongs only to the vertex stage. Keep it independent of
 // material and water bindings in the fragment stage.
 const windUnit=texNames.length+3;
 const landUnit=texNames.indexOf('groundTex');
 // Water borrows the grass normal slot for the two current components.
 const flowUnit=texNames.indexOf('grassNormalTex');
 const mirrorDepthUnit=texNames.indexOf('stoneOrmTex');
 const bind=(unit,tex)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex)};
 const param=(key,value)=>gl.texParameteri(gl.TEXTURE_2D,key,value);
 gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
 const filter=gl.getExtension('EXT_texture_filter_anisotropic');
 for(const [i,source] of assets.textures.entries()){
   assetHandles[i]=object('Texture');bind(i,assetHandles[i]);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
   param(gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   param(gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   if(['groundTex','surfaceTex','crownsTex'].includes(texNames[i])){
     param(gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);param(gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   }
   if(filter&&!lite&&['groundTex','grassTex','rockTex','waterTex'].includes(texNames[i]))
     gl.texParameterf(gl.TEXTURE_2D,filter.TEXTURE_MAX_ANISOTROPY_EXT,4);
   if(filter&&texNames[i]==='botanyTex')
     gl.texParameterf(gl.TEXTURE_2D,filter.TEXTURE_MAX_ANISOTROPY_EXT,lite?2:4);
   gl.generateMipmap(gl.TEXTURE_2D);
   yield;
 }
 // Reuse a material slot. The minimum WebGL 2 texture budget also
 // has to accommodate the depth, reflection and composite passes.
 const detailUnit=texNames.indexOf('wallTex'),surfaces={};
 const skyUnit=texNames.indexOf('skyTex');
 const barkUnit=texNames.indexOf('stoneOrmTex');
 const mineralUnit=texNames.indexOf('botanyTex');
 for(const [name,source] of Object.entries({...assets.details,channel:assets.field.wakes})){
    if(!source)continue;
    const handle=object('Texture');
    surfaces[name]=handle;bind(detailUnit,handle);
    if(name==='windMap'){
       gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,source.width,source.height,0,gl.RGBA,gl.UNSIGNED_BYTE,source.pixels);
       param(gl.TEXTURE_MIN_FILTER,gl.LINEAR);param(gl.TEXTURE_MAG_FILTER,gl.LINEAR);
       param(gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);param(gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
       continue;
    }
    if(name==='current')gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,source.width,source.height,0,gl.RG,gl.UNSIGNED_BYTE,source.pixels);
    else if(source.pixels)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,source.width,source.height,0,gl.RGBA,gl.UNSIGNED_BYTE,source.pixels);
    else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    param(gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    param(gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    // The gneiss is a seamless tile in world metres. Clamping it
    // would smear a single corner across most of each exposed cliff.
    if(!['bark','gneiss.jpg','caustics.jpg','hearth.png','sandstone.png','guard-coat.jpg'].includes(name)){
      param(gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);param(gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    }
    if(filter&&!lite)gl.texParameterf(gl.TEXTURE_2D,filter.TEXTURE_MAX_ANISOTROPY_EXT,4);
    gl.generateMipmap(gl.TEXTURE_2D);
    yield;
 }
 bind(detailUnit,assetHandles[detailUnit]);
 if(surfaces.windMap)bind(windUnit,surfaces.windMap);
 function target(shadow=false){
   const fbo=object('Framebuffer'),depth=object('Texture'),color=shadow?null:object('Texture');
   gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
   function texture(tex,attachment,linear){
     bind(units.sceneTex,tex);
     param(gl.TEXTURE_MIN_FILTER,linear?gl.LINEAR:gl.NEAREST);
     param(gl.TEXTURE_MAG_FILTER,linear?gl.LINEAR:gl.NEAREST);
     param(gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);param(gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
     gl.framebufferTexture2D(gl.FRAMEBUFFER,attachment,gl.TEXTURE_2D,tex,0);
   }
   if(color)texture(color,gl.COLOR_ATTACHMENT0,true);
   else{gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
   texture(depth,gl.DEPTH_ATTACHMENT,shadow);
   if(shadow){param(gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);param(gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL)}
   function resize(w,h,optional=false){
     gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
     bind(units.sceneTex,depth);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
     if(color){
       bind(units.sceneTex,color);
       gl.texImage2D(gl.TEXTURE_2D,0,wide?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,wide?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
     }
     bind(units.sceneTex,null);
     if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
        if(optional)return false;
        throw Error('World render target unavailable');
     }
     return true;
   }
   return {fbo,color,depth,resize};
 }
 function shadowMap(optional=false){
   const map=target(true);
   map.box=new Float32Array(4);
   return map.resize(shadowSize,shadowSize,optional)?map:null;
 }
 let sun=shadowMap(),otherSun;
 const opaque=target(),composite=target();
 let mirror=target(),otherMirror;
 const programs=new Map();
 const rayShadows=new Float32Array(24);
 function program(key){
   if(programs.has(key))return programs.get(key);
   const prog=pending.get(key)||submit(key);
   if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(key+' '+gl.getProgramInfoLog(prog));
   gl.useProgram(prog);
   const loc=k=>gl.getUniformLocation(prog,k);
   texNames.forEach((k,i)=>gl.uniform1i(loc(k),i));
   for(const [name,u] of Object.entries(units))gl.uniform1i(loc(name),u);
   gl.uniform1i(loc('windTex'),windUnit);
   if(key==='post')gl.uniform1i(loc('lampTex'),landUnit);
   gl.uniform1i(loc('windOn'),surfaces.windMap?1:0);
   // Water and glazing read scene depth. Water borrows the ground
   // slot for sun exposure. Bridge glass uses the local shadow map.
   gl.uniform1i(loc('sunTex'),key==='water'?landUnit:units.depthTex);
   if(key==='water'){
      gl.uniform1i(loc('currentTex'),flowUnit);
      gl.uniform1i(loc('mirrorDepth'),mirrorDepthUnit);
   }
   gl.uniform1f(loc('forestRadius'),lite?134:201);
   gl.uniform1f(loc('wetStep'),assets.field.step);
   const p={prog,sunSlot:loc('sunSlot'),falling:loc('falling[0]'),finShade:key==='land'?loc('finShade[0]'):null,kayaPose:key==='husky'||key==='huskyShadow'||key==='whiskers'?loc('kayaPose[0]'):null};
   for(const name of ['sun','shadowX','shadowY','warmSun','eye','right','up','front','lens','clock','resolution','treeLimit','lightBox','economy','shadowMode','enclosed','atlas','plane','mirrorWeight','reflecting','gateAngle','immersion','clipScale','waterOnly','featureCode','hoverCode','featurePass','seaLamp','snowWeight','wingWeight','ballShown','entryPoint','entryVelocity','entryExtent','entryGrade','lensPlane','focusDistance','aperture','brushRadius','historyWeight','oldRight','oldUp','oldFront','planeInverse','priorRayX','priorRayY','priorRayZ','priorLens','priorVertical'])p[name]=loc(name);
   programs.set(key,p);return p;
 }
 if(signal){
    // Browsers without a completion query fall back to the ordinary
    // link check, still spread over many small batches. A driver that
    // never signals completion cannot keep the page in the poll loop.
    const until=performance.now()+2100;
    for(const [key,prog] of pending){
       while(parallel&&performance.now()<until&&
           gl.getProgramParameter(prog,parallel.COMPLETION_STATUS_KHR)===false)yield true;
       program(key);
       yield;
    }
    pending.clear();
 }
 let lightBox=sun.box;
 // Reefs and cliff belts can have thousands of placements. Only submit
 // instances whose bounding sphere intersects the camera frustum.
 // Shadow and beauty passes never share a shortened instance list.
 function cluster(m){
   const buffer=buffers.get(m.vertices);
   const source=m.vertices,visible=new Float32Array(source.length);
   const stride=m.layout[0]+m.layout[1],radius=meshRadius(m);
   const span=m.drawSpan;
   let prior=null,count=0;
   function meshRadius(m){
     let r=0;
     for(let j=0;j<m.shape.length;j+=10){
       const [x,y,z]=[m.shape[j],m.shape[j+1],m.shape[j+2]];
       r=Math.max(r,x*x+y*y+z*z);
     }
     return Math.sqrt(r)+.048;
   }
   return (cam,cast)=>{
     const [x,y,z]=cam.eye,[a,b]=cam.lens;
     const {front:f,right:r,up:u}=cam;
     // Orthographic tiles need every visible ridge, including distant
     // silhouettes. Their camera projection has no perspective frustum.
     if(bake&&span)return m.instances;
     if(!cast&&prior&&prior.lens[0]===a&&prior.lens[1]===b&&W.dot(f,prior.front)>.99999997&&Math.hypot(...W.sub(cam.eye,prior.eye))<.027)return count;
     const w=Math.sqrt(1+a*a),h=Math.sqrt(1+b*b);
     prior=cast?null:cam;
     let k=0;
     if(!cast)for(let j=0;j<source.length;j+=stride){
        const X=source[j]-x,Y=source[j+1]-y,Z=source[j+2]-z;
        const d=X*f[0]+Y*f[1]+Z*f[2],size=radius*source[j+5];
        const far=span?Math.min(span[2],span[0]+size*span[1]):119.;
        if(d+size<.52||d-size>far)continue;
        if(Math.abs(X*r[0]+Y*r[1]+Z*r[2])>a*d+w*size||Math.abs(X*u[0]+Y*u[1]+Z*u[2])>b*d+h*size)continue;
        for(let i=0;i<stride;i++)visible[k++]=source[j+i];
     }
     count=cast?m.instances:k/stride;
     if(!count)return 0;
     gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
     gl.bufferData(gl.ARRAY_BUFFER,cast?source:visible,gl.DYNAMIC_DRAW,0,count*stride);
     return count;
   };
 }
 // A ridge can hide entire patches of trees, stone or water. Build
 // lower bounds from the same survey as the triangle strips. A patch
 // vertex stays within the four surrounding heights plus 7.5 cm.
 // Keeping both rows on a shared edge covers interpolation on either
 // side of a block, including the half-step shelves on the small grid.
 function reliefBlocks(field){
    if(!field?.data||bake)return null;
    const {n,step,data}=field;
    const cells=256,span=(n-1)/cells,rows=n===513?1:0;
    let last=new Int16Array(cells*cells),layers=[last];
    for(let z=0,k=0;z<n-1;z+=span)for(let x=0;x<n-1;x+=span){
       let floor=32767;
       for(let j=z;j<=Math.min(n-1,z+span+rows);j++){
          let p=2*(j*n+x);
          for(let i=0;i<=span;i++,p+=2)floor=Math.min(floor,data[p]);
       }
       last[k++]=floor;
    }
    for(let s=cells;s>8;s>>=1){
       const next=new Int16Array((s*s)>>2);
       for(let j=0,k=0;j<s;j+=2)for(let i=j*s;i<(j+1)*s;i+=2){
          next[k++]=Math.min(last[i],last[i+1],last[i+s],last[i+s+1]);
       }
       layers.push(next);last=next;
    }
    // Start above the surface even at the edge of the near clip.
    // This also excludes buried test cameras and off-survey viewpoints.
    return function ridges(cam){
       if(cam.reflected||cam.atlas)return null;
       const [x,y,z]=cam.eye;
       const near=.75*W.clipScale(cam)*Math.hypot(1,...cam.lens)+.23;
       const cx=x+2048,cz=z+1776;
       if(cx<near||cz<near||cx+near>=4096||cz+near>=4096)return null;
       const i0=Math.floor((cx-near)/step),i1=Math.ceil((cx+near)/step);
       const j0=Math.floor((cz-near)/step),j1=Math.min(n-1,Math.ceil((cz+near)/step)+rows);
       const top=(y-near+256)*16;
       for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if(data[2*(j*n+i)]>=top)return null;
       // Enclose all sight lines to a box at a common fraction of
       // their length. At the chosen resolution the section touches
       // at most four blocks. Reject only if even the highest line is
       // under the lowest point of every block. Ignore deep offshore
       // blocks, where the low resolution ocean floor can differ.
       return function blocked(px,py,pz,u,v=u,w=u){
          const dx=px-x,dz=pz-z;
          const range=Math.max(Math.abs(dx),Math.abs(dz));
          const wide=Math.max(u,w)+1.75;
          if(range<132+wide||range<wide*1.46||Math.min(py+v,y)>680)return false;
          const dy=py+v-y;
          let f=.912;
          for(let i=0;i<6&&range*f>38;i++,f*=.586){
             const high=16*(Math.max(-7.5,y+f*dy)+257.64);
             const X=cx+f*dx,Z=cz+f*dz,U=f*u+.691,V=f*w+.691;
             if(X<U||Z<V||X+U>=4096||Z+V>=4096)continue;
             const half=wide*f+.722;
             if(half>256)continue;
             const l=half<=8?0:half<=16?1:half<=32?2:half<=64?3:half<=128?4:5;
             const a=4+l,b=8-l,table=layers[l];
             const left=(X-U)>>a,right=(X+U)>>a;
             const first=((Z-V)>>a)<<b,last=((Z+V)>>a)<<b;
             if(table[first+left]>high&&table[first+right]>high&&
                table[last+left]>high&&table[last+right]>high)return true;
          }
          return false;
       };
    };
 }
 const ridges=reliefBlocks(assets.field);
 // In the two enclosed halls most of the plateau is behind masonry.
 // Bound the openings from inside each solid shell. Work in world
 // metres and round OUT around the doors, high windows and smoke hole.
 // Anything straddling the building or a sightline is still submitted.
 // Light, atlas and polished floor cameras have their own visibility.
 function openings(cam){
   const id=cam.inside?.code;
   if((id!==1&&id!==3)||cam.atlas||bake)return null;
   const floor=cam.reflected;
   if(floor&&(id!==1||Math.abs(cam.plane[3]+112.454)>.001||cam.plane[1]!==1))return null;
   const [x,y,z]=cam.eye,hearth=id===3;
   const cx=hearth?-900:-790,cz=hearth?-430:-97.375;
   const visitor=floor?224.908-y:y;
   if(Math.hypot(x-cx,z-cz)>(hearth?24.7:floor?13.2:15.9)||
       visitor<(hearth?180.7:112.96)||visitor>(hearth?190.1:122.3))return null;
   // At 26.4 m the Kiva entrance is between two radial returns.
   // At 17 m the two straight doors and the six solid facets of the
   // salon meet each other. Do not rely on the decorative arch itself.
   // A line from the virtual eye below the marble crosses either
   // a return above the slab or the real wall on its way to the
   // slab. Widen the opening for the roughness of the reflection.
   const depth=hearth?26.4:17.,gap=hearth?5.2:floor?5.66:3.61;
   const south=cz+depth-z,north=z-cz+depth;
   const left=cx-gap-x,right=cx+gap-x;
   const top=hearth?190.78:floor?122.26:123.04,lip=hearth?4.06:floor?19.57:17.6;
   const room=hearth?39:34;
   return function hidden(px,py,pz,u,v=u,w=u){
     if(Math.abs(px-cx)<room+u&&Math.abs(pz-cz)<room+w)return false;
     const X=px-x,Z=pz-z;
     u+=.14;v+=.14;w+=.14;
     // Intersect whole axis-aligned boxes with the planes that pass
     // through the camera and either jamb. The doorway can be behind
     // the visitor, so test it from both sides.
     if(Z+w>=south&&(X-u)*south<=right*Z+Math.abs(right)*w&&
        (X+u)*south>=left*Z-Math.abs(left)*w)return false;
     if(!hearth&&w-Z>=north&&(X-u)*north<=-right*Z+Math.abs(right)*w&&
        (X+u)*north>=-left*Z-Math.abs(left)*w)return false;
     // Outside the two doorways only an upward ray through the roof
     // can escape. Keep the entire upper storey of the salon open.
     if(py+v<top)return true;
     const Y=py-y,d=top-y;
     const a=cx-x,b=cz-z;
     return (X-u)*d>(a+lip)*Y+Math.abs(a+lip)*v||
            (X+u)*d<(a-lip)*Y-Math.abs(a-lip)*v||
            (Z-w)*d>(b+lip)*Y+Math.abs(b+lip)*v||
            (Z+w)*d<(b-lip)*Y-Math.abs(b-lip)*v;
   };
 }
 // Draw only the nearby cells and trees whose bounding spheres enter
 // the current camera. Reflections and the main view cull independently.
 // Switch to distant crowns by angular extent. Only tall specimens
 // need more reach. A cap protects deep aerials and narrow phone views.
 const timberCap=lite?212:369;
 const timberScale=cam=>(lite?5.17:6.16)/Math.max(.134,cam.lens[1]);
 function selectGrove(m){
   const {cells,reach,members:source=m.vertices}=m,buffer=buffers.get(m.vertices);
   const [center,bound]=W.groveBounds(source[4],m.fineShoots);
   // Small draw-local buffer. Do not retain a soil profile per tree
   // in the world. A close view typically includes only a handful.
   const root=m.rootRoute&&object('Buffer');
   let samples;
   if(root){
      samples=new Int16Array(24*32);
      gl.bindBuffer(gl.ARRAY_BUFFER,root);
      for(let slot=6;slot<12;slot++){
         gl.enableVertexAttribArray(slot);
         gl.vertexAttribPointer(slot,4,gl.SHORT,true,48,(slot-6)*8);
         gl.vertexAttribDivisor(slot,1);
      }
   }
   // A level keeps only the largest visible set it has encountered.
   // Reuse it across frames. The permanent positions are shared.
   let visible=new Float32Array(6*32);
   function grow(){
      const next=new Float32Array(visible.length*2);
      next.set(visible);visible=next;
   }
   let previous=null,total=0;
   return (cam,cast)=>{
      if(bake||cam.atlas||cast&&(m.fineShoots||lightBox[3]>105))return 0;
      // Include the sunward boughs behind the camera. Give the GPU a
      // full metre of overlap at the cutoff to avoid CPU roundoff gaps.
      const extend=!cast&&!m.fineShoots;
      const radius=cast?(lite?36:54):extend?timberCap+1:reach;
      const byHeight=extend?timberScale(cam):0;
      const [x,y,z]=cast?lightBox:cam.eye,[a,b]=cam.lens;
      if(!cast&&previous&&previous.lens[0]===a&&previous.lens[1]===b&&W.dot(previous.front,cam.front)>.99999999&&Math.hypot(...W.sub(previous.eye,cam.eye))<.017)return total;
      previous=cast?null:cam;
      const {front:f,right:r,up:u}=cam;
      const w=Math.sqrt(1+a*a),h=Math.sqrt(1+b*b);
      let at=0;
      for(const cell of cells){
         if(Math.abs(cell.x-x)>radius+48||Math.abs(cell.z-z)>radius+48)continue;
         for(let j=cell.start;j<cell.end;j+=6){
            const X=source[j]-x,Y=source[j+1]-y,Z=source[j+2]-z;
            const limit=extend?Math.min(radius,Math.max(reach,source[j+3]*byHeight)+1):radius;
            if(X*X+Y*Y+Z*Z>=limit*limit)continue;
            if(cast){
               if(at>=visible.length)grow();
               for(let i=0;i<6;i++)visible[at++]=source[j+i];
               continue;
            }
            const height=source[j+3],size=height*bound+.039;
            const cy=Y+height*center;
            const d=X*f[0]+cy*f[1]+Z*f[2];
            if(d+size<(cam.reflected?-.02:.38))continue;
            if(Math.abs(X*r[0]+cy*r[1]+Z*r[2])>a*d+w*size||Math.abs(X*u[0]+cy*u[1]+Z*u[2])>b*d+h*size)continue;
            if(at>=visible.length)grow();
            if(root){
               if(at*4>=samples.length){
                  const larger=new Int16Array(samples.length*2);larger.set(samples);samples=larger;
               }
               if(!W.rootHeights(assets.field,m.rootRoute,source,j,samples,at*4))continue;
            }
            for(let i=0;i<6;i++)visible[at++]=source[j+i];
         }
      }
      total=at/6;
      if(total){
         gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
         gl.bufferData(gl.ARRAY_BUFFER,visible,gl.DYNAMIC_DRAW,0,at);
         if(root){
            gl.bindBuffer(gl.ARRAY_BUFFER,root);
            gl.bufferData(gl.ARRAY_BUFFER,samples,gl.STREAM_DRAW,0,at*4);
         }
      }
      return total;
   };
 }
 // The land and water share static terrain positions. Test each tile's
 // furthest corner against the four side planes in projectPoint. This
 // keeps crossings of the eye plane, even with a narrow portrait lens.
 const tilePlanes=new Float64Array(35);
 function tilePlane(k,a,b,c,d){
   tilePlanes[k]=a;tilePlanes[k+1]=b;tilePlanes[k+2]=c;
   // Pad every face by 8 cm for float projection and uniforms.
   tilePlanes[k+3]=d+.08*(Math.abs(a)+Math.abs(b)+Math.abs(c));
   tilePlanes[k+4]=a>0?3:0;tilePlanes[k+5]=b>0?4:1;tilePlanes[k+6]=c>0?5:2;
 }
 // For the skyline, carved walls and cliffs, the packed shapes already
 // run together. Preserve that order for equal depths, and skip whole
 // runs outside the view. Strip indices end on a primitive restart.
 function fixedTiles(m){
   if(bake||m.terrainTiles||m.instances||m.animate||!m.indices||m.indices.length<24000||m.feature==='sample')return null;
   const pad={distant:0,outcrop:0,mosaic:.14,craft:m.branches?.41:0,lifeBark:.51,prism:0,cascade:24}[m.key];
   if(pad===undefined)return null;
   const v=m.vertices,ix=m.indices,stride=m.layout.reduce((s,n)=>s+n,0);
   const box=[],restart=0xffffffff,block=m.strip?6100:3072*3;
   for(let i=0;i<ix.length;){
      let end=Math.min(i+block,ix.length);
      if(m.strip)while(end<ix.length&&ix[end-1]!==restart)end++;
      let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
      for(;i<end;i++){
         const k=ix[i];if(k===restart)continue;
         const j=k*stride,x=v[j],y=v[j+1],z=v[j+2];
         if(x<x0)x0=x;if(x>x1)x1=x;
         if(y<y0)y0=y;if(y>y1)y1=y;
         if(z<z0)z0=z;if(z>z1)z1=z;
      }
      box.push(x0-pad,y0-pad,z0-pad,x1+pad,y1+pad,z1+pad,end);
   }
   return new Float32Array(box);
 }
 // Secondary runs only use ocean tiles wholly outside the near view.
 // Keep the fine grid for underwater, shorelines, light and map passes.
 const distantRuns=new Uint32Array(2*256);
 function drawTerrain(m,cam,b,type,cast){
   const stride=m.indices.BYTES_PER_ELEMENT;
   const {front:f,right:r,up:u,eye:e,lens:l,plane}=cam;
   for(let j=0;j<4;j++){
     if(cast){
        // Shadow coordinates are an orthographic projection about
        // lightBox. Reject only a complete block outside one light
        // plane, even if it lies behind the visitor's camera.
        const axis=j<2?lightSide:lightUp,s=j%2?1:-1;
        tilePlane(j*7,s*axis[0],s*axis[1],s*axis[2],lightBox[3]-s*W.dot(axis,lightBox));
        continue;
     }
     const axis=j<2?r:u,s=j%2?1:-1,h=l[j>>1];
     const a=f[0]*h+s*axis[0],b=f[1]*h+s*axis[1],c=f[2]*h+s*axis[2];
     tilePlane(j*7,a,b,c,-(a*e[0]+b*e[1]+c*e[2]));
   }
   // The reflected view also clips the bed behind the mirror. The
   // largest plane allowance in projectPoint is .17 m.
   const mirror=!cast&&cam.reflected&&plane;
   if(mirror)tilePlane(28,plane[0],plane[1],plane[2],plane[3]+.17);
   const p=tilePlanes,limit=mirror?35:28;
   const mode=m.strip?gl.TRIANGLE_STRIP:gl.TRIANGLES;
   const sea=!cast&&m.offshore&&!cam.underwater&&!cam.submerged&&!mirror&&e[1]>1?m.offshore:null;
   // Limit projected wave displacement to roughly a third of a pixel.
   const horizon=sea?Math.max(512,.449*height/l[1])**2:Infinity;
   let start=0,end=0,far=0;
   for(let i=0;i<b.length;i+=7){
     let skip=false;
     for(let k=0;k<limit;k+=7){
       if(p[k]*b[i+p[k+4]]+p[k+1]*b[i+p[k+5]]+p[k+2]*b[i+p[k+6]]+p[k+3]>=0)continue;
       skip=true;break;
     }
     // The distant seabed can be drawn on a wider grid than the
     // cliff above it. Keep those strips intact past the far shore.
     const shelf=sea&&m.key==='land'&&sea.ids[i/7];
     if(!skip&&!cast&&cam.hidden&&!shelf){
        const dx=(b[i+3]-b[i])*.5,dy=(b[i+4]-b[i+1])*.5,dz=(b[i+5]-b[i+2])*.5;
        skip=cam.hidden(b[i]+dx,b[i+1]+dy,b[i+2]+dz,dx,dy,dz);
     }
     if(!skip&&sea){
        const id=sea.ids[i/7];
        if(id){
           const dx=Math.max(b[i]-e[0],e[0]-b[i+3],0);
           const dz=Math.max(b[i+2]-e[2],e[2]-b[i+5],0);
           if(dx*dx+dz*dz+e[1]*e[1]>horizon){
              const first=(id-1)*sea.length;
              if(far&&distantRuns[far-1]===first)distantRuns[far-1]+=sea.length;
              else{distantRuns[far++]=first;distantRuns[far++]=first+sea.length}
              skip=true;
           }
        }
     }
     if(skip){
        if(start<end)gl.drawElements(mode,end-start,type,stride*start);
        start=b[i+6];
     }
     end=b[i+6];
   }
   if(start<end)gl.drawElements(mode,end-start,type,stride*start);
   if(far){
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffers.get(sea.indices));
      for(let k=0;k<far;k+=2){
         const offset=distantRuns[k];
         gl.drawElements(gl.TRIANGLE_STRIP,distantRuns[k+1]-offset,gl.UNSIGNED_INT,offset*4);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffers.get(m.indices));
   }
 }
 // Bin long belts of canyon stone once per view, rather than
 // transforming every facet of a distant rock. Keep placement buffers
 // private to the renderer so survey, walking and diving queries always
 // see the original geometry. Light and atlas passes use the full mesh.
 function splitLevels(m){
   if(bake||m.feature==='sample')return [m];
   if(m.key==='prism')return W.bridgeLayers(m);
   if(m.key==='trees')return [m,...W.floorBeds(assets.field,m.vertices,m.beds,m.meadows)];
   if(m.key==='garden'&&m.instances)return [m,...W.nearSprays(m,lite,assets.field)];
   if(m.shoots){
      // Keep separate GPU buffers for cached views, but start them
      // empty. Only the subset passing the camera test is uploaded.
      const stream=()=>({vertices:new Float32Array(0),members:m.vertices});
      const extra=(mesh,reach)=>({...m,...stream(),shape:mesh.vertices,
         indices:mesh.indices,reach,shoots:null,tips:null,fineShoots:true,origins:mesh.origins,
         pivots:m.tips&&!mesh.route?W.shootPivots(mesh,m.simple??lite):null});
      const levels=[{...m,...stream()},extra(m.shoots,lite?35:52)];
      if(m.tips)levels.push(extra(m.tips,lite?16:24));
      if(m.fluting){
         const roots=extra(m.fluting,lite?21:32);
         roots.rootRoute=m.fluting.route;
         levels.push(roots);
      }
      return levels;
   }
   if(m.pinnate)m=W.palmDetail(m,lite);
   else if(W.distantCarvings)m=W.distantCarvings(m);
   if(!m.detailLevels)return [m];
   const source=m.vertices,stride=m.layout.reduce((s,v)=>s+v,0);
   const tiers=[m,...m.detailLevels],lists=tiers.map(()=>new Float32Array(source.length));
   const lengths=new Uint32Array(tiers.length);
   const boulder=m.key==='boulder',span=m.drawSpan,center=m.centerY||0;
   let radius=0;
   if(!boulder){
     for(const {shape} of tiers)for(let i=0;i<shape.length;i+=10)
       radius=Math.max(radius,shape[i]**2+(shape[i+1]-center)**2+shape[i+2]**2);
     radius=Math.sqrt(radius)+.048;
   }
   // Motion of the outermost leaves is applied after scaling.
   const sway=m.key==='arbor'?radius*.053+.641:m.pinnate?1.44:0;
   function pack(cam,cast){
     lengths.fill(0);
     const [x,y,z]=cast?lightBox:cam.eye,[a,b]=cam.lens;
     const r=cast?lightSide:cam.right,u=cast?lightUp:cam.up,f=cam.front;
     const w=Math.sqrt(1+a*a),h=Math.sqrt(1+b*b);
     // Measure in screen space along the long edge, including portrait.
     const angle=Math.max(a,b),plane=cam.reflected&&!cast?cam.plane:null;
     for(let j=0;j<source.length;j+=stride){
       const X=source[j]-x,Z=source[j+2]-z;
       const scale=boulder?Math.max(source[j+3],source[j+4],source[j+5]):source[j+5];
       // For the distorted river stones allow for the shader's angular
       // offsets, flattened underside, and nonuniform axes.
       const base=source[j+1]+center*scale,Y=base-y;
       const size=boulder?1.94*scale+.08:radius*scale+sway;
       const right=Math.abs(X*r[0]+Y*r[1]+Z*r[2]),up=Math.abs(X*u[0]+Y*u[1]+Z*u[2]);
       let level=0;
       if(cast){
         if(right>lightBox[3]+size||up>lightBox[3]+size)continue;
         if(boulder&&X*X+Y*Y+Z*Z>(1.9*lightBox[3]+.1)**2)continue;
         if(m.pinnate||(m.key==='crag'&&size<lightBox[3]*.32))level=1;
       }else{
         const d=X*f[0]+Y*f[1]+Z*f[2];
         if(d+size<(plane?0:.48)||right>a*d+w*size||up>b*d+h*size)continue;
         if(boulder){
           if(X*X+Y*Y+Z*Z>(515.1+360*source[j+3])**2)continue;
         }else if(span&&d-size>Math.min(span[2],span[0]+size*span[1]))continue;
         if(plane&&source[j]*plane[0]+base*plane[1]+source[j+2]*plane[2]+plane[3]<-size-.21)continue;
         if(cam.hidden&&(cam.inside||d>183)&&cam.hidden(source[j],base,source[j+2],size))continue;
         if(m.occluded&&m.occluded(cam,X,Z,source[j+1],scale))continue;
         const ratio=(d-size)*angle*(cam.reflected?1.674:1);
         if(m.pinnate){
            const over=ratio/(tiers[1].distance*scale);
            if(over>.732&&over<1.268){
               // Both profiles share the same stem and rib locations.
               // Split pixels between them over a band, including when
               // reflected. Keep the permanent placement array intact.
               const q=(over-.732)/.536,fade=q*q*(3.-2.*q);
               const tint=Math.round(source[j+6]*1024);
               for(let l=0;l<=1;l++){
                  const row=lists[l];
                  let i=lengths[l];
                  for(let k=0;k<6;k++)row[i++]=source[j+k];
                  // Negative values are unique to temporary palm blends.
                  // Preserve the original tint to within 1 / 2048.
                  row[i++]=-(tint+2048*l+.105+.79*fade);
                  lengths[l]=i;
               }
               continue;
            }
         }
         while(level+1<tiers.length&&ratio>tiers[level+1].distance*scale)level++;
       }
       const row=lists[level];
       let i=lengths[level];
       for(let k=0;k<stride;k++)row[i++]=source[j+k];
       lengths[level]=i;
     }
   }
   return tiers.map((tier,i)=>({...m,...tier,cluster:false,vertices:lists[i],
     visibleInstances(cam,t,cast){
       if(!i)pack(cam,cast);
       return lengths[i]/stride;
     }
   }));
 }
 // Keep the immutable garden beds and distant trees in small spatial
 // groups on the GPU. Each view can skip whole beds, including behind
 // the reflecting plane, without streaming plant data on every frame.
 // Keep one channel of distant crown shade. The tree stream reuses
 // the forest's existing GPU storage. Only the scattered bank trees
 // and cliffside extras need a separate packed list.
 let groveBuffer;
 function standTarget(){
    const forest=assets.meshes.find(m=>m.key==='trees'&&m.instances);
    if(!forest||EV.saver())return null;
    const size=lite?1536:gl.getParameter(gl.MAX_TEXTURE_SIZE)>=3072?3072:2048;
    const image=object('Texture'),fbo=object('Framebuffer');
    bind(units.sceneTex,image);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,size,size,0,gl.RED,gl.UNSIGNED_BYTE,null);
    param(gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    param(gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    param(gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    param(gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    bind(units.sceneTex,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,image,0);
    const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    if(!ok)return null;
    const stream=[];
    const add=(buffer,count)=>{
       const vao=object('VertexArray');
       gl.bindVertexArray(vao);
       gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
       for(let j=0;j<2;j++){
          gl.enableVertexAttribArray(j);
          gl.vertexAttribPointer(j,3,gl.FLOAT,false,24,j*12);
          gl.vertexAttribDivisor(j,1);
       }
       stream.push({vao,count});
    };
    add(groveBuffer||buffers.get(forest.vertices),forest.instances);
    const beds=forest.beds||[];
    const length=beds.reduce((n,v)=>n+v.length,0);
    if(length){
       const soils=new Float32Array(length);
       let i=0;
       for(const bed of beds){soils.set(bed,i);i+=bed.length}
       const b=object('Buffer');
       gl.bindBuffer(gl.ARRAY_BUFFER,b);
       gl.bufferData(gl.ARRAY_BUFFER,soils,gl.STATIC_DRAW);
       add(b,length/6);
    }
    gl.bindVertexArray(null);
    const caster=program('canopyShade');
    const floor=program('land');
    gl.useProgram(floor.prog);
    gl.uniform1i(gl.getUniformLocation(floor.prog,'standShadow'),1);
    function expose(){
       gl.disable(gl.DEPTH_TEST);
       gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
       gl.viewport(0,0,size,size);
       gl.clearBufferfv(gl.COLOR,0,new Float32Array(4));
       gl.enable(gl.BLEND);
       gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);
       gl.useProgram(caster.prog);
       for(const {vao,count} of stream){
          gl.bindVertexArray(vao);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count);
       }
       gl.disable(gl.BLEND);
       gl.bindVertexArray(null);
       gl.bindFramebuffer(gl.FRAMEBUFFER,null);
       gl.enable(gl.DEPTH_TEST);
    }
    return {image,expose};
 }
 function planting(m){
    if(bake||!m.instances||m.instances<2500||m.feature==='sample'||m.animate||m.visibleInstances)return null;
    if(m.key!=='trees'&&m.key!=='garden')return null;
    const trees=m.key==='trees',size=trees?212:64,stride=trees?6:18;
    const source=m.vertices,bins=new Map();
    // One next-index per instance. One-based indices let zero be the
    // end marker without allocating a separate growable list per bed.
    const next=new Uint32Array(source.length/stride);
    // Interleave grid coordinates to keep neighbouring groups in
    // contiguous runs. Separate flowers from the longer-range shrubs.
    function spread(x){
       x=(x|(x<<4))&0x0f0f;
       x=(x|(x<<2))&0x3333;
       return (x|(x<<1))&0x5555;
    }
    for(let i=0;i<source.length;i+=stride){
       const x=source[i],y=source[i+1],z=source[i+2],k=trees?source[i+4]:source[i+15];
       const short=trees?k===4:k>=8&&k<14;
       const key=spread(128+Math.floor(x/size))|spread(128+Math.floor(z/size))<<1|(short?65536:0);
       let b=bins.get(key);
       if(!b){
          b={x0:x,x1:x,y0:y,y1:y,z0:z,z1:z,pad:0,start:0,tail:0,far:trees?short?670:3450:short?421:1190};
          bins.set(key,b);
       }
       b.x0=Math.min(x,b.x0);b.y0=Math.min(y,b.y0);b.z0=Math.min(z,b.z0);
       b.x1=Math.max(x,b.x1);b.y1=Math.max(y,b.y1);b.z1=Math.max(z,b.z1);
       // Cover the full card and its wind motion, including the folded
       // sprays and the pivot of the distant crowns in overhead views.
       let pad;
       if(trees)pad=1.84*source[i+3];
       else{
          const width=source[i+3]*source[i+3]+source[i+4]*source[i+4]+source[i+5]*source[i+5];
          const height=source[i+6]*source[i+6]+source[i+7]*source[i+7]+source[i+8]*source[i+8];
          pad=.66*Math.sqrt(width)+.54*Math.sqrt(height)+.41;
       }
       b.pad=Math.max(b.pad,pad);
       const id=i/stride+1;
       if(b.tail)next[b.tail-1]=id;
       else b.start=id;
       b.tail=id;
    }
    const small=half&&!trees;
    const packed=small?new Uint8Array(source.length/18*64):new Float32Array(source.length);
    const solid=small?new Float32Array(packed.buffer):packed;
    const sides=small?new Float16Array(packed.buffer):null;
    const areas=[];
    let n=0;
    for(const key of [...bins.keys()].sort((a,b)=>a-b)){
       const b=bins.get(key);
       for(let t=b.start;t;t=next[t-1]){
          const i=(t-1)*stride;
          if(small)packBed(solid,sides,n*16,source,i);
          else for(let j=0;j<stride;j++)solid[n*stride+j]=source[i+j];
          n++;
       }
       const radius=.5*Math.hypot(b.x1-b.x0,b.y1-b.y0,b.z1-b.z0)+.14;
       areas.push({x:(b.x0+b.x1)*.5,y:(b.y0+b.y1)*.5,z:(b.z0+b.z1)*.5,r:radius+b.pad,limit:(b.far+radius)**2,end:n});
    }
    upload(gl.ARRAY_BUFFER,packed);
    const buf=buffers.get(packed);
    if(trees)groveBuffer=buf;
    let offset=-1;
    function run(start,end){
       if(offset!==start){
          gl.bindBuffer(gl.ARRAY_BUFFER,buf);
          if(small){
             const base=start*64;
             gl.vertexAttribPointer(0,3,gl.FLOAT,false,64,base);
             gl.vertexAttribPointer(1,3,gl.FLOAT,false,64,base+36);
             gl.vertexAttribPointer(2,3,gl.FLOAT,false,64,base+12);
             gl.vertexAttribPointer(3,4,gl.HALF_FLOAT,false,64,base+48);
             gl.vertexAttribPointer(4,4,gl.HALF_FLOAT,false,64,base+56);
             gl.vertexAttribPointer(5,3,gl.FLOAT,false,64,base+24);
          }else for(let j=0;j<stride;j+=3)gl.vertexAttribPointer(j/3,3,gl.FLOAT,false,stride*4,(start*stride+j)*4);
          offset=start;
       }
       gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,end-start);
    }
    return function draw(cam,cast){
       const [x,y,z]=cast?lightBox:cam.eye,[a,b]=cam.lens;
       const right=cast?lightSide:cam.right,up=cast?lightUp:cam.up,f=cam.front;
       const horizontal=Math.sqrt(1+a*a),vertical=Math.sqrt(1+b*b),plane=!cast&&cam.reflected?cam.plane:null;
       let start=0,end=0;
       for(const cell of areas){
          const X=cell.x-x,Y=cell.y-y,Z=cell.z-z,r=cell.r;
          const d=X*f[0]+Y*f[1]+Z*f[2];
          const side=Math.abs(X*right[0]+Y*right[1]+Z*right[2]),rise=Math.abs(X*up[0]+Y*up[1]+Z*up[2]);
          const skip=cast?side>lightBox[3]+r||rise>lightBox[3]+r:
             X*X+Y*Y+Z*Z>cell.limit||d< -r||side>d*a+r*horizontal||rise>d*b+r*vertical||
             plane&&cell.x*plane[0]+cell.y*plane[1]+cell.z*plane[2]+plane[3]<-r-.19;
          if(skip||!cast&&cam.hidden&&cam.hidden(cell.x,cell.y,cell.z,r)){
             if(start<end)run(start,end);
             start=cell.end;
          }
          end=cell.end;
       }
       if(start<end)run(start,end);
    };
 }
 let frameSerial=0;
 function pass(m){
   const lit=program(m.key),shadow=W.programs[m.key+'Shadow']?program(m.key+'Shadow'):null;
   const vao=object('VertexArray');gl.bindVertexArray(vao);
   let n=3;
   const plant=planting(m),tiles=m.terrainTiles||fixedTiles(m);
   const wood=!bake&&m.key==='lifeBark'&&m.rings?W.barkProfiles(m):null;
   const indexType=m.indices?.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT;
   if(m.layout){
     n=attributes(m,false,plant);
     if(m.offshore&&!bake)upload(gl.ELEMENT_ARRAY_BUFFER,m.offshore.indices);
     if(wood)for(const tier of wood)upload(gl.ELEMENT_ARRAY_BUFFER,tier.indices);
     if(m.indices)upload(gl.ELEMENT_ARRAY_BUFFER,m.indices);
     if(m.shape)n=attributes(m,true,false);
     if(m.pivots||m.key==='arbor'||m.key==='sprig'){
        upload(gl.ARRAY_BUFFER,m.pivots||W.sprayPivots(m.key,m.shape));
        const joint=m.layout.length+m.shapeLayout.length;
        gl.enableVertexAttribArray(joint);
        gl.vertexAttribPointer(joint,4,gl.SHORT,false,0,0);
        if(m.origins){
           upload(gl.ARRAY_BUFFER,m.origins);
           gl.enableVertexAttribArray(joint+1);
           gl.vertexAttribPointer(joint+1,3,gl.SHORT,false,0,0);
        }else if(m.knots){
           upload(gl.ARRAY_BUFFER,m.knots);
           gl.enableVertexAttribArray(joint+1);
           gl.vertexAttribPointer(joint+1,4,gl.SHORT,true,0,0);
        }
     }
   }
   const feature=m.transparent?0:W.features.ids[m.feature]||255;
   let sampledAt=NaN;
   const select=m.cells?selectGrove(m):m.cluster?cluster(m):null;
   return {key:m.key,shadow,glazed:m.glazed,wind:!m.fineShoots&&(m.branches||m.pinnate||['grove','garden','lifeBark','arbor','sprig'].includes(m.key)),polished:m.polished,transparent:m.transparent,run(cam,t,cast,economy){
    if(m.key==='sprayEntry'&&(!velocity[3]||contactPoint[3]>2.58)||m.entrySurface&&!extent)return;
    if(m.species==='sharks'&&W.hideSharks)return;
    if(m.visible&&!m.visible())return;
    if(m.subsea!=null&&(cam.reflected||cam.eye[1]>m.subsea+21.))return;
    if(m.range&&(bake?!m.onMap:Math.abs(m.bounds[0]-cam.eye[0])>m.range||Math.abs(m.bounds[2]-cam.eye[2])>m.range||Math.abs(m.bounds[1]-cam.eye[1])>m.range))return;
    let profile=null;
    if(m.bounds&&!bake){
      const [x,y,z,r]=m.bounds;
      if(cast){
        const dc=[x-lightBox[0],y-lightBox[1],z-lightBox[2]];
        if(Math.abs(W.dot(lightSide,dc))>lightBox[3]+r||Math.abs(W.dot(lightUp,dc))>lightBox[3]+r)return;
      }else{
        if(cam.hidden&&cam.hidden(x,y,z,r))return;
        const delta=[x-cam.eye[0],y-cam.eye[1],z-cam.eye[2]];
        const d=W.dot(cam.front,delta);
        if(d<-r||Math.abs(W.dot(cam.right,delta))>d*cam.lens[0]+r*1.81||Math.abs(W.dot(cam.up,delta))>d*cam.lens[1]+r*1.81)return;
        if(wood&&!cam.atlas){
           // Less than two thirds of a pixel across the nearest bark.
           // Measure against the stable view, even during a moving shot.
           const pitch=2*(d-r)*cam.lens[1]/Math.max(1,canvas.clientHeight);
           for(const tier of wood)if(tier.error<=.62*pitch)profile=tier.indices;
        }
      }
    }
    if(m.animate&&sampledAt!==t){
      m.animate(t);
      relocate(m,m.vertices);
      sampledAt=t;
    }
    const instances=m.visibleInstances?m.visibleInstances(cam,t,cast):select?select(cam,cast):m.instances;
    if(!instances&&(select||m.visibleInstances))return;
    if(m.visibleInstances)relocate(m,m.vertices,instances*m.vertices.length/m.instances);
    if(m.detail&&!cast)bind(detailUnit,surfaces[m.detail]);
    // The tree trunks borrow the mineral roughness unit during
    // their colour pass only. Restore it before drawing other materials.
    const timber=!cast&&(m.key==='trees'?surfaces.roots:
        (m.key==='grove'||m.key==='lifeBark'||m.branches)&&surfaces.bark);
    if(timber)bind(barkUnit,timber);
    // Both ranges and the nearer slopes cross the same broken granite
    // beds as the cliff geometry. Reuse that material in the leaf slot.
    const mineral=!cast&&(m.key==='land'||m.key==='distant');
    if(mineral)bind(mineralUnit,surfaces['gneiss.jpg']);
    // The terrain pass does not need the foliage atlas. Use its slot
    // briefly for tree footprints on the ground, including in mirrors.
    // Rock weathering uses the sky sampler only while drawing land.
    // No extra WebGL texture unit or change of resolution per frame.
    if(m.key==='land'&&!cast&&stand)bind(units.sceneTex,stand.image);
    if(m.key==='land'&&!cast)bind(skyUnit,surfaces.weather);
    if(m.key==='land'&&!cast&&surfaces.roots)bind(glassUnit,surfaces.roots);
    const p=cast?shadow:lit;
    gl.useProgram(p.prog);gl.bindVertexArray(vao);
    if(p.historyWeight){
       gl.uniform1f(p.historyWeight,weight);
       if(weight>0){
          gl.uniform4fv(p.oldRight,oldRight);gl.uniform4fv(p.oldUp,oldUp);
          gl.uniform4fv(p.oldFront,oldFront);
       }
    }
    if(p.featureCode)gl.uniform1f(p.featureCode,feature);
    if(p.hoverCode)gl.uniform2f(p.hoverCode,highlight,Math.min(2.75,width/Math.max(1,canvas.clientWidth)));
    if(p.featurePass)gl.uniform1i(p.featurePass,cam.features?1:0);
    // Several hundred placements share these view constants. Keep IDs
    // and the final composite uniforms per draw, including hover repaints.
    if(p.frame!==frameSerial||p.cam!==cam||p.time!==t||p.economyMode!==economy||p.cast!==cast){
       p.frame=frameSerial;p.cam=cam;p.time=t;p.economyMode=economy;p.cast=cast;
       if(p.clipScale)gl.uniform1f(p.clipScale,W.clipScale(cam));
       if(p.immersion)gl.uniform4f(p.immersion,cam.waterline||0,cam.submerged||0,Math.max(0,cam.depth||0),cam.waterline>1?1:0);
       if(p.focusDistance)gl.uniform1f(p.focusDistance,cam.focusDistance||0);
       if(p.aperture)gl.uniform1f(p.aperture,cam.aperture||0);
       if(p.entryPoint)gl.uniform4fv(p.entryPoint,contactPoint);
       if(p.entryVelocity)gl.uniform4fv(p.entryVelocity,velocity);
       if(p.entryExtent)gl.uniform1f(p.entryExtent,extent);
       if(p.falling&&extent)gl.uniform4fv(p.falling,falling);
       if(p.entryGrade)gl.uniform2fv(p.entryGrade,grade);
       if(p.lensPlane)gl.uniform4fv(p.lensPlane,lensPlane);
       if(p.brushRadius)gl.uniform1f(p.brushRadius,cast||bake||cam.reflected?0:cam.brushRadius||0);
       if(p.ballShown)gl.uniform1i(p.ballShown,W.ballShown===true?1:0);
       if(p.kayaPose)gl.uniform4fv(p.kayaPose,W.kayaPose(bake?0:t));
       if(p.finShade){
          if(cam.underwater&&W.rayShadows&&Math.abs(cam.eye[0]-1184)<120&&Math.abs(cam.eye[2]-1657)<112){
             W.rayShadows(assets.field,t,rayShadows);
             gl.uniform4fv(p.finShade,rayShadows);
          }else if(rayShadows[3]){
             rayShadows[3]=0;
             gl.uniform4fv(p.finShade,rayShadows);
          }
       }
       if(p.snowWeight)gl.uniform1f(p.snowWeight,particleWeight);
       if(p.wingWeight)gl.uniform1f(p.wingWeight,particleWeight);
       if(p.seaLamp)gl.uniform1i(p.seaLamp,W.seaLamp===false?0:1);
       if(p.waterOnly)gl.uniform1i(p.waterOnly,cam.waterOnly?1:0);
       if(p.gateAngle)gl.uniform1f(p.gateAngle,cam.gate??1);
       gl.uniform4fv(p.plane,cam.plane||flat);
       if(p.mirrorWeight)gl.uniform1f(p.mirrorWeight,m.key==='mosaic'&&!cam.polished?0:cam.mirrorWeight??0);
       if(p.planeInverse){
          gl.uniform1f(p.planeInverse,planeInverse);
          if(planeInverse>0){
             gl.uniform4fv(p.priorRayX,rayX);gl.uniform4fv(p.priorRayY,rayY);gl.uniform4fv(p.priorRayZ,rayZ);
             gl.uniform3fv(p.priorVertical,priorVertical);gl.uniform2fv(p.priorLens,lastMirror.lens);
          }
       }
       gl.uniform1i(p.reflecting,cam.reflected?1:0);
       gl.uniform3fv(p.eye,cam.eye);gl.uniform3fv(p.right,cam.right);
       gl.uniform3fv(p.up,cam.up);gl.uniform3fv(p.front,cam.front);
       gl.uniform2fv(p.lens,cam.lens);gl.uniform1f(p.clock,t);
       if(p.treeLimit)gl.uniform2f(p.treeLimit,timberScale(cam),timberCap);
       gl.uniform2f(p.resolution,canvas.width,canvas.height);
       gl.uniform4fv(p.lightBox,lightBox);gl.uniform1i(p.economy,economy?1:0);
       gl.uniform1i(p.shadowMode,cast?1:0);
       if(p.enclosed)gl.uniform1i(p.enclosed,cam.inside&&!cam.inside.focus?1:0);
       if(cam.atlas)gl.uniform4fv(p.atlas,cam.atlas);
    }
    if(plant)plant(cam,cast);
    else if(m.instances&&m.indices)gl.drawElementsInstanced(gl.TRIANGLES,m.indices.length,indexType,0,instances);
    else if(m.instances)gl.drawArraysInstanced(m.shape?gl.TRIANGLES:gl.TRIANGLE_STRIP,0,m.shape?n:4,instances);
    else if(profile){
       gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffers.get(profile));
       gl.drawElements(gl.TRIANGLES,profile.length,indexType,0);
       gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffers.get(m.indices));
    }
    else if(tiles&&!bake&&!cam.atlas)drawTerrain(m,cam,tiles,indexType,cast);
    else if(m.indices)gl.drawElements(m.strip?gl.TRIANGLE_STRIP:gl.TRIANGLES,m.indices.length,indexType,0);
    else gl.drawArrays(gl.TRIANGLES,0,n);
    if(m.key==='land'&&!cast)bind(skyUnit,assetHandles[skyUnit]);
    if(m.key==='land'&&!cast&&surfaces.roots)bind(glassUnit,assetHandles[glassUnit]);
    if(m.key==='land'&&!cast&&stand)bind(units.sceneTex,null);
    if(mineral)bind(mineralUnit,assetHandles[mineralUnit]);
    if(timber)bind(barkUnit,assetHandles[barkUnit]);
    if(m.detail&&!cast)bind(detailUnit,assetHandles[detailUnit]);
   }};
 }
 const passes=[];
 const entry=W.entryTracker(assets.field),audioView={};
 let disturbance=null;
 const contactPoint=new Float32Array(4),velocity=new Float32Array(4),falling=new Float32Array(32);
 const grade=new Float32Array(2),lensPlane=new Float32Array(4);
 const insert=bake?null:entryTile(assets.field,lite);
 let loaded=null,extent=0;
 const entryEffects=bake?[]:[spraySeeds(lite),insert.tile];
 for(const source of [{key:'sky'},...assets.meshes,...entryEffects,{key:'post'}]){
    if(source.instances===0)continue;
    // Prepare each family separately so the globe keeps rotating while
    // the larger models are reduced, packed and uploaded.
    for(const mesh of splitLevels(source)){
       passes.push(pass(mesh));
       yield;
    }
 }
 const stand=standTarget();
 const shadowCasters=passes.filter(p=>p.shadow);
 const sky=passes.find(p=>p.key==='sky');
 const backgrounds=passes.filter(p=>p!==sky&&!['post','water'].includes(p.key)&&!p.transparent&&!p.polished);
 function landscape(cam,t,low){
    // Mirrors and the map receive the complete silhouette. For the eye
    // camera leave the colours and depths behind the glazing readable.
    for(const p of backgrounds)if(!p.glazed||cam.reflected)p.run(cam,t,false,low);
    // Let the depth buffer reject sky fragments behind the valley before
    // computing clouds. At the far-plane tie the sky previously drew first.
    gl.depthFunc(gl.LEQUAL);
    sky.run(cam,t,false,low);
    gl.depthFunc(gl.LESS);
 }
 const glazing=passes.filter(p=>p.glazed);
 const polished=passes.filter(p=>p.polished);
 const water=passes.filter(p=>p.key==='water'),finish=passes.at(-1);
 let particleWeight=1;
 const snow=passes.find(p=>p.key==='marineSnow');
 const wings=passes.find(p=>p.key==='cherryWing');
 const effects=passes.filter(p=>p.transparent&&p!==snow&&p!==wings);
 // Discoveries are created on the first deliberate reveal. Like spray, they
 // use the depth of the valley after the water pass. Never bake them into maps.
 const surprises=new Map();
 let revealed=null;
 function reveal(key,clock=0,fixed=false){
   revealed=null;
   if(!key)return;
   if(!surprises.has(key)){
     const draws=W.discoveries[key]().map(pass);
     surprises.set(key,draws);
     setLight(illumination||'afternoon');
   }
   revealed={draws:surprises.get(key),start:clock-(fixed?5:0)};
 }
 // Local demonstrations share the current landscape and depth buffer.
 // Only the compact sample geometry is uploaded when the visitor asks.
 const exhibit=[],queries=new Set();
 let probe=null;
 function installSample(meshes){
   invalidateShadows();
   const batch=W.labelled('sample',...meshes).filter(m=>m.instances!==0).map(pass);
   for(const draw of batch){
      exhibit.push(draw);
      backgrounds.push(draw);
      if(draw.shadow)shadowCasters.push(draw);
   }
 }
 // Ask the GPU whether a fragment of the actual sample was visible at
 // the tapped pixel. Test against the same depth as the displayed view,
 // including the water. A hidden or off-camera sample cannot be picked.
 function pickSample(u,v,done){probe={u,v,done}}
 function confirmSample(cam,t,low){
   if(!probe)return;
   const {u,v,done}=probe;probe=null;
   if(!exhibit.length||u<0||u>=1||v<0||v>=1)return;
   const q=gl.createQuery();
   if(!q)return;
   queries.add(q);
   gl.enable(gl.SCISSOR_TEST);
   gl.scissor(Math.floor(u*width),height-1-Math.floor(v*height),1,1);
   gl.depthFunc(gl.LEQUAL);gl.depthMask(false);
   gl.colorMask(false,false,false,false);
   gl.beginQuery(gl.ANY_SAMPLES_PASSED,q);
   try{
     for(const pass of exhibit)pass.run(cam,t,false,low);
   }finally{
     gl.endQuery(gl.ANY_SAMPLES_PASSED);
     gl.disable(gl.SCISSOR_TEST);
     gl.colorMask(true,true,true,true);
     gl.depthMask(true);gl.depthFunc(gl.LESS);
   }
   function check(){
      if(!queries.has(q))return;
      if(!gl.isContextLost()&&!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)){
         requestAnimationFrame(check);return;
      }
      const hit=!gl.isContextLost()&&gl.getQueryParameter(q,gl.QUERY_RESULT);
      gl.deleteQuery(q);queries.delete(q);
      if(hit)done();
   }
   requestAnimationFrame(check);
 }

 gl.enable(gl.DEPTH_TEST);
 // The two cameras in a tour dissolve can be kilometres apart. Preserve
 // each one's exact light projection while the drawing order changes.
 // Small terrain and the battery setting keep the single-map path.
 function selectShadow(take,prepare){
   if(take!=null&&prepare&&otherSun===undefined&&!lite&&!bake)otherSun=shadowMap(true);
   if(otherSun&&take!=null&&sun.take!=null&&take!==sun.take){
      const prev=sun;sun=otherSun;otherSun=prev;
      lightBox=sun.box;
      bind(units.shadows,sun.depth);
   }
   sun.take=take;
 }
 function invalidateShadows(){
   sun.valid=false;
   if(otherSun)otherSun.valid=false;
 }
 // A depth tile can be shared by distant moving subjects. Keep enough
 // space for the whole swing of both leaves, even when a hinge lies just
 // outside the light projection. No depth is read back to the CPU.
 const guardian=shadowCasters.filter(p=>p.key==='husky');
 const doors=shadowCasters.filter(p=>p.key==='gateDoor');
 const edge=shadowSize*3/8;
 function shadowCentre(x,y,z,r){
   const delta=[x-lightBox[0],y-lightBox[1],z-lightBox[2]];
   const a=W.dot(delta,lightSide),b=W.dot(delta,lightUp);
   return Math.max(Math.abs(a),Math.abs(b))<=lightBox[3]+r?[a,b]:null;
 }
 function planDepth(live,range){
   // Respect the exact batch cull for the doorway. The stationary lintel
   // projects farther than the moving parts, so it may safely be redrawn
   // on top of itself outside the tile.
   const portal=doors.length&&shadowCentre(-120,33,845,31);
   const kaya=!bake&&!live&&guardian.length&&range>=44&&range<=220&&shadowCentre(1010,44.056,1360,15);
   const hinge=portal&&!bake&&!kaya&&range>=67&&range<=220;
   sun.door=!portal?'outside':live||hinge?'moving':'fixed';
   sun.tile=live?null:kaya||(hinge&&shadowCentre(-120,29,847,31))||null;
   if(!live&&sun.door==='moving'&&!sun.tile)sun.door='fixed';
 }
 function prepareTile(owner){
   if(owner.base)return;
   owner.base=target(true);
   owner.base.resize(edge,edge);
 }
 function saveTile(){
   if(!sun.tile)return;
   const [x,y]=sun.tile;
   prepareTile(sun);
   const begin=q=>Math.max(0,Math.min(shadowSize-edge,
      Math.round((1+q/lightBox[3])*shadowSize*.5-edge*.5)));
   const tileX=begin(x),tileY=begin(y);
   sun.tile=[tileX,tileY];
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,sun.fbo);
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,sun.base.fbo);
   gl.blitFramebuffer(tileX,tileY,tileX+edge,tileY+edge,0,0,edge,edge,gl.DEPTH_BUFFER_BIT,gl.NEAREST);
   gl.bindFramebuffer(gl.FRAMEBUFFER,sun.fbo);
 }
 // One reusable depth image holds the stationary landscape. Only the
 // sunlit leaves, bending branches and Kaya are redrawn between poses.
 // Large aerial views keep the cheaper static forest silhouettes.
 let backgroundDepth,backgroundOwner;
 function updateShadows(cam,t){
   const point=cam.target;
   const range=cam.shadowRadius||(bake?2840:cam.distance>1200?1160:cam.distance>480?580:cam.distance>240?355:cam.distance>101?220:cam.distance>47?105:67);
   const close=!bake&&(!cam.inside||cam.inside.focus)&&!cam.underwater&&!EV.saver()&&!EV.still?.()&&range<=105&&cam.take==null;
   if(close&&backgroundDepth===undefined)backgroundDepth=shadowMap(true);
   const live=close&&!!backgroundDepth;
   const turned=sun.gate!==cam.gate&&sun.door!=='outside';
   const cached=sun.valid&&sun.live===live&&(!live||backgroundOwner===sun)&&
      (!turned||sun.door==='moving')&&cam.revision===sun.revision&&range===lightBox[3]&&
      Math.hypot(point[0]-lightBox[0],point[1]-lightBox[1],point[2]-lightBox[2])<range*.29;
   if(cached){
      if(!turned){
         if(sun.poseTime===t)return;
         if(live){
            const interval=t-sun.poseTime;
            if(interval>0&&interval<(lite?.052:.031))return;
         }else if(!sun.tile||sun.door==='moving'||
            W.dot(cam.front,[1010-cam.eye[0],44.056-cam.eye[1],1360-cam.eye[2]])< -15)return;
      }
   }else{
      sun.valid=true;sun.revision=cam.revision;sun.live=live;
      lightBox.set([...point,range]);
      planDepth(live,range);
   }
   sun.gate=cam.gate;
   bind(units.shadows,null);
   gl.bindFramebuffer(gl.FRAMEBUFFER,sun.fbo);
   gl.viewport(0,0,shadowSize,shadowSize);
   gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.3,1.6);
   if(cached){
      const [x,y]=live?[0,0]:sun.tile;
      const size=live?shadowSize:edge;
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,live?backgroundDepth.fbo:sun.base.fbo);
      gl.blitFramebuffer(0,0,size,size,x,y,x+size,y+size,gl.DEPTH_BUFFER_BIT,gl.NEAREST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,sun.fbo);
   }else{
      gl.clear(gl.DEPTH_BUFFER_BIT);
      for(const p of shadowCasters)if(p.key!=='husky'&&(!live||!p.wind)&&
         (p.key!=='gateDoor'||sun.door==='fixed'))p.run(cam,0,true,lite);
      if(live){
         backgroundOwner=sun;sun.tile=null;
         gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,backgroundDepth.fbo);
         gl.blitFramebuffer(0,0,shadowSize,shadowSize,0,0,shadowSize,shadowSize,gl.DEPTH_BUFFER_BIT,gl.NEAREST);
         gl.bindFramebuffer(gl.FRAMEBUFFER,sun.fbo);
      }else saveTile();
   }
   // A dive switches from moving foliage to a new static depth map.
   // Leave the island rig out when it is wholly behind that lens. The
   // time stays invalid so a paused turn back can cast the same pose.
   const skip=cam.underwater&&W.dot(cam.front,[1010-cam.eye[0],44.056-cam.eye[1],1360-cam.eye[2]])< -15;
   sun.poseTime=skip?-Infinity:t;
   if(live)for(const p of shadowCasters)if(p.wind)p.run(cam,t,true,lite);
   if(sun.door==='moving')for(const p of doors)p.run(cam,t,true,lite);
   if(!skip)for(const p of guardian)p.run(cam,t,true,lite);
   gl.disable(gl.POLYGON_OFFSET_FILL);
   bind(units.shadows,sun.depth);
 }
 const flat=new Float32Array(4);
 let width=0,height=0,mw=0,mh=0;
 // Two views can share a clock during a blend. Keep their water-plane
 // histories independent even when their draw order changes halfway.
 const reflectionState={},takeReflections=[];
 let lastMirror=null,lastTime=-1,quiet=false;
 const rayX=new Float32Array(4),rayY=new Float32Array(4),rayZ=new Float32Array(4),priorVertical=new Float32Array(3);
 let planeInverse=0;
 // Limit a reflection by its age and total change in pose. On fast
 // displays that allows two refreshes under the same 38 ms ceiling.
 // Always redraw on a change in lighting, room, plane or model state.
 let mirrorSerial=-1,displaySerial=0;
 // During a dissolve the two water planes can be kilometres apart.
 // Keep the previous image and its depth with the correct camera so
 // each view can reproject without sampling the other view's water.
 function forgetMirrors(){
    lastMirror=null;
    if(otherMirror)otherMirror.last=null;
 }
 function prepareMirrors(cam,rw,rh,second){
    if(mw!==rw||mh!==rh){
       mirror.resize(rw,rh);
       if(otherMirror&&!otherMirror.resize(rw,rh,true))otherMirror=null;
       mw=rw;mh=rh;forgetMirrors();
    }
    if(second&&otherMirror===undefined&&!lite){
       const extra=target();
       otherMirror=extra.resize(rw,rh,true)?extra:null;
       if(otherMirror)otherMirror.last=null;
    }
    if(!otherMirror||cam.take==null||!lastMirror||lastMirror.take===cam.take)return;
    mirror.last=lastMirror;mirror.time=lastTime;mirror.serial=mirrorSerial;
    mirror.reuse=planeInverse>0;
    const prev=mirror;mirror=otherMirror;otherMirror=prev;
    lastMirror=mirror.last;lastTime=mirror.time;mirrorSerial=mirror.serial;
    planeInverse=mirror.reuse?1:0;
 }
 function borrow(cam,view,t,moving){
    const old=lastMirror;
    if(!moving||!old||cam.take!==old.take||displaySerial>mirrorSerial+2||!(t>lastTime&&t-lastTime<.038)||
       cam.inside||old.inside||cam.revision!==old.revision||cam.gate!==old.gate||
       Math.abs(view.plane[3]+112.454)<.014||Math.abs(view.plane[3]+331.205)<.014||
       view.plane.some((v,i)=>Math.abs(v-old.plane[i])>1e-5)||
       W.dot(cam.front,old.front)<.99953||W.dot(cam.up,old.up)<.9994||
       Math.abs(cam.lens[1]-old.lens[1])>.007*old.lens[1]||
       Math.abs(cam.lens[0]/cam.lens[1]-old.lens[0]/old.lens[1])>1e-5)return false;
    const plane=view.plane;
    const h=W.dot(old.eye,plane)+plane[3];
    const delta=W.sub(cam.eye,old.eye);
    // At grazing angles, new occlusions along the shore dominate
    // the image error. Keep low flight and the entire dive at full rate.
    if(h<10||Math.hypot(...delta)>Math.min(4.87,.027*h+.04))return false;
    for(const [j,axis,out] of [[0,old.right,rayX],[1,old.up,rayY],[2,old.front,rayZ]]){
       const dot=W.dot(axis,plane);
       priorVertical[j]=-dot;
       for(let i=0;i<3;i++)out[i]=axis[i]-2*dot*plane[i];
       // Reflection is an isometry. Before flipping both vectors,
       // their dot product is already the old camera displacement.
       out[3]=W.dot(axis,delta);
    }
    planeInverse=1/(h-.17);
    return true;
 }
 // Rebuild shadows and the reflected scene from the same orthonormal
 // light basis. Changing time of day requires no asset or program reload.
 const lighting={
    dawn:[-44.033,14.638,1.325,.977,.697],
    sunrise:[-79.43,19.868,1.325,.977,.697],
    moon:[-108.18,20.236,.472,.597,.913],
    morning:[-108.18,20.236,1.332,.954,.652],
    bay:[-144.47,8.231,1.371,.934,.581],
    afternoon:[35,18,1.119,.894,.647],
    evening:[47.72,8.961,1.277,.942,.678],
    sunset:[40.71,5.979,1.272,.854,.531],
    day:[28,51,1.044,.991,.908]
 };
 let illumination,lightSide,lightUp;
 function setLight(mode){
   const [azimuth,elevation,...energy]=lighting[mode]||lighting.afternoon;
   const a=azimuth*Math.PI/180,e=elevation*Math.PI/180;
   const u=Math.cos(a),v=Math.sin(a),h=Math.cos(e),j=Math.sin(e);
   const direction=[-h*u,j,h*v],side=[v,0,u],up=[j*u,h,-j*v];
   for(const p of programs.values()){
      gl.useProgram(p.prog);
      gl.uniform3fv(p.sun,direction);
      gl.uniform3fv(p.shadowX,side);
      gl.uniform3fv(p.shadowY,up);
      gl.uniform3fv(p.warmSun,energy);
      if(p.sunSlot)gl.uniform1f(p.sunSlot,W.bridgeSuns.indexOf(lighting[mode]?mode:'afternoon'));
   }
   if(stand&&illumination!==mode)stand.expose();
   lightSide=side;lightUp=up;illumination=mode;invalidateShadows();forgetMirrors();
 }
 // Two colour-only targets for moving views. The fourth channel holds
 // logarithmic distance. Reproject the last draw into the current one
 // entirely on the GPU, without reading the screen back to JavaScript.
 let pair,readSide,prior,historyWidth=0,historyHeight=0;
 let weight=-1;
 const oldRight=new Float32Array(4),oldUp=new Float32Array(4),oldFront=new Float32Array(4);
 function allocateHistory(){
    const fbo=object('Framebuffer'),color=object('Texture');
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    bind(glassUnit,color);
    param(gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    param(gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    param(gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    param(gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0);
    return {fbo,color};
 }
 function previousView(cam,before,movement){
    const row=(out,axis,lens)=>{
       out[0]=W.dot(cam.right,axis)/lens;
       out[1]=W.dot(cam.up,axis)/lens;
       out[2]=W.dot(cam.front,axis)/lens;
       out[3]=W.dot(movement,axis)/lens;
    };
    row(oldRight,before.right,before.lens[0]);
    row(oldUp,before.up,before.lens[1]);
    row(oldFront,before.front,1);
 }
 function resolveTarget(cam,t,moving){
    weight=-1;
    if(!moving||bake||highlight||cam.features||EV.saver()){
       prior=null;return;
    }
    weight=0;
    if(!pair){
       pair=[allocateHistory(),allocateHistory()];
       readSide=0;
    }
    if(historyWidth!==width||historyHeight!==height){
       prior=null;
       historyWidth=width;historyHeight=height;
       for(const item of pair){
          bind(glassUnit,item.color);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
       }
    }
    if(prior&&prior.mode===illumination&&prior.quiet===quiet&&
       prior.cam.inside===cam.inside&&prior.cam.revision===cam.revision&&
       Boolean(prior.cam.submerged)===Boolean(cam.submerged)&&
       Math.abs((prior.cam.gate??1)-(cam.gate??1))<.125&&
       t>=prior.time&&t-prior.time<.126&&W.dot(cam.front,prior.cam.front)>.989){
       const before=prior.cam;
       const movement=W.sub(cam.eye,before.eye);
       const dist=Math.hypot(...movement);
       if(dist<Math.max(1.25,.12*cam.distance)&&Math.abs(Math.log(cam.lens[1]/before.lens[1]))<.125){
          previousView(cam,before,movement);
          weight=cam.submerged?.34:.642;
       }
    }
    prior={cam,time:t,mode:illumination,quiet};
    bind(glassUnit,pair[readSide].color);
    readSide=1-readSide;
    gl.bindFramebuffer(gl.FRAMEBUFFER,pair[readSide].fbo);
    return true;
 }
 function showResolved(){
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);
    gl.blitFramebuffer(0,0,width,height,0,0,width,height,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    bind(glassUnit,assetHandles[glassUnit]);
    weight=-1;
 }
 // Both cameras remain in motion during a short blend. Reuse the
 // secondary view for at most one display refresh, in its own pose.
 // Always redraw the dominant view for interaction and depth queries.
 let weak=null;
 function reprojectOverlap(cam,t){
    if(!weak||weak.serial!==displaySerial-1||weak.mode!==(EV.daylight?.()||'afternoon')||
       weak.quiet!==!!EV.quiet?.()||!(t>weak.time&&t-weak.time<.023)||
       canvas.clientWidth!==weak.w||canvas.clientHeight!==weak.h||
       width!==historyWidth||height!==historyHeight)return false;
    const before=weak.cam;
    if(cam.take!==before.take||cam.inside!==before.inside||cam.revision!==before.revision||
       cam.gate!==before.gate||W.dot(cam.front,before.front)<.99994||
       W.dot(cam.up,before.up)<.99994||Math.abs(cam.lens[1]/before.lens[1]-1.)>.008)return false;
    const shift=W.sub(cam.eye,before.eye);
    if(Math.hypot(...shift)>Math.max(.088,.009*cam.distance))return false;
    previousView(cam,before,shift);
    const p=program('overlap');
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,width,height);
    gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
    gl.useProgram(p.prog);gl.bindVertexArray(null);
    bind(units.sceneTex,pair[readSide].color);
    gl.uniform4fv(p.oldRight,oldRight);gl.uniform4fv(p.oldUp,oldUp);
    gl.uniform4fv(p.oldFront,oldFront);gl.uniform2fv(p.lens,cam.lens);
    gl.drawArrays(gl.TRIANGLES,0,3);
    return true;
 }
 function draw(cam,t,moving=false){
    displaySerial++;
    const join=cam.dissolve;
    const visible=join?.alpha>=.5?join.camera:cam;
    disturbance=entry(visible,t,bake||EV.still?.()||EV.saver());
    if(!bake)EV.waterAudio?.(audioView,visible,disturbance);
    if(!join||bake)return renderView(cam,t,moving);
    // The two nearby views use the same live clock, light and detail
    // level. Draw the dominant shot last so the depth picker follows it.
    // Never reproject temporal history across different camera tracks.
    const incoming=join.alpha>=.5;
    const secondary=incoming?cam:join.camera;
    const retain=moving&&secondary.take!=null&&!lite&&!highlight&&!probe&&
       !secondary.features&&!secondary.submerged&&!secondary.underwater&&!EV.saver();
    // At an interior arch every metre of camera travel exposes new
    // surfaces at the jambs and in the floor. Keep the fast path to
    // the tails of that transition, even when the centre barely moves.
    const faint=Math.min(join.alpha,1-join.alpha)<(secondary.inside?.081:.149);
    if(!retain||!faint||!reprojectOverlap(secondary,t))renderView(secondary,t,moving,1,retain&&faint);
    renderView(incoming?join.camera:cam,t,moving,incoming?join.alpha:1-join.alpha);
 }
 function renderView(cam,t,moving,opacity=0,retain=false){
   frameSerial++;
   const hit=disturbance;
   velocity[3]=0;extent=0;grade[0]=grade[1]=lensPlane[3]=0;
   if(W.clipScale(cam)<.784&&Number.isFinite(cam.waterline)){
      W.waterFrame(assets.field,cam.eye[0],cam.eye[2],cam.waterline,t,lensPlane);
   }
   if(hit&&hit.take===cam.take){
      if(loaded!==hit){
         loaded=hit;
         hit.extent=insert.place(hit);
         fallingWater(insert,hit,hit.extent,falling);
         if(hit.extent)relocate(insert.tile,insert.tile.vertices);
      }
      extent=hit.extent;
      grade[0]=hit.gx;grade[1]=hit.gz;
      contactPoint[0]=hit.x;contactPoint[1]=hit.y;contactPoint[2]=hit.z;contactPoint[3]=hit.age;
      velocity[0]=hit.vx;velocity[1]=hit.vy;velocity[2]=hit.vz;velocity[3]=hit.force;
   }
   const mode=bake?'afternoon':EV.daylight?.()||'afternoon';
   if(mode!==illumination)setLight(mode);
   const exposureMap=surfaces[mode==='dawn'||mode==='sunrise'||mode==='evening'||mode==='bay'?'twilight.jpg':'sunlight.jpg'];
   if(quiet!==!!EV.quiet?.()){
      quiet=!quiet;forgetMirrors();invalidateShadows();
   }
   const w=canvas.clientWidth,h=canvas.clientHeight;if(w<1||h<1||gl.isContextLost())return;
   const saver=EV.saver();
   const max=saver?720:moving?(lite?810:1160):(lite?1170:1800);
   const scale=bake?1:Math.min(devicePixelRatio||1,max/Math.max(w,h));
   const x=Math.max(1,Math.round(w*scale)),y=Math.max(1,Math.round(h*scale));
   if(width!==x||height!==y){
      canvas.width=width=x;canvas.height=height=y;
      opaque.resize(width,height);composite.resize(width,height);
   }
   const clipped=openings(cam)||ridges?.(cam);
   if(clipped)cam={...cam,hidden:clipped};
   const history=cam.take==null?reflectionState:(takeReflections[cam.take]??={});
   const mirrored=saver?null:reflection(cam,assets.field,bake?null:history,t);
   // Checking a new render target waits for queued GPU work. Prepare it with
   // the first outdoor moving frame (behind the Earth curtain on entry).
   // Waiting until the river comes into view interrupted the first descent.
   const prepare=!saver&&moving&&!bake&&!cam.atlas&&!cam.underwater&&!cam.inside;
   if(mirrored||prepare){
     const scale=Math.min(.77,(lite?508:moving?630:1000)/Math.max(width,height));
     const rw=Math.max(1,Math.round(width*scale)),rh=Math.max(1,Math.round(height*scale));
     prepareMirrors(cam,rw,rh,prepare&&cam.take!=null);
   }
   gl.enable(gl.DEPTH_TEST);
   selectShadow(cam.take,moving&&!saver);
   // Both light maps can encounter the gate or Kaya during the first
   // camera blends. Validate their small depth tiles with the initial
   // buffers while Earth still covers the view, before playback starts.
   if(prepare&&cam.take!=null){
      prepareTile(sun);
      if(otherSun)prepareTile(otherSun);
   }
   // A static projection can be made a few ticks before the dissolve.
   // Use only the spare map and restore the current projection before
   // rendering any surface or reflection. A jump or changed light will
   // still invalidate the cache and draw the new pose normally.
   const ahead=cam.lightAhead;
   if(ahead&&moving&&otherSun&&otherSun.take!==ahead.take&&!saver&&!bake&&
       !probe&&!highlight&&!cam.features&&cam.take!=null&&ahead.take!==cam.take){
      selectShadow(ahead.take,true);
      updateShadows(ahead,t);
      selectShadow(cam.take,true);
   }
   updateShadows(cam,t);
   const low=lite||moving;
   const previousBorrowed=planeInverse>0;
   planeInverse=0;
   if(mirrored){
     if(!borrow(cam,mirrored,t,moving)&&(previousBorrowed||!lastMirror||mirrored.plane.some((v,i)=>Math.abs(lastMirror.plane[i]-v)>1e-5)||lastMirror.revision!==cam.revision||lastMirror.gate!==cam.gate||t<lastTime||t-lastTime>.185||
        lastMirror.lens[0]!==cam.lens[0]||lastMirror.lens[1]!==cam.lens[1]||
        W.dot(cam.front,lastMirror.front)<.99999997||Math.hypot(...W.sub(cam.eye,lastMirror.eye))>.015)){
       gl.viewport(0,0,mw,mh);
       gl.bindFramebuffer(gl.FRAMEBUFFER,mirror.fbo);
       bind(units.sceneTex,null);bind(units.depthTex,exposureMap);
       gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
       mirrored.hidden=openings(mirrored);
       landscape(mirrored,t,true);
       lastMirror={...cam,plane:mirrored.plane};lastTime=t;mirrorSerial=displaySerial;
     }
     cam={...cam,plane:mirrored.plane,mirrorWeight:mirrored.mirrorWeight};
   }
   gl.viewport(0,0,width,height);
   gl.bindFramebuffer(gl.FRAMEBUFFER,opaque.fbo);
   bind(units.sceneTex,null);bind(units.depthTex,exposureMap);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   landscape(cam,t,low);
   if(mirrored)bind(glassUnit,mirror.color);
   // A matte slab beside a mirror can have the same stone material.
   // The reflection is bound only for these floor draws. Make a new
   // view key so shared programs refresh their mirror weight here.
   const floor=mirrored?{...cam,polished:true}:cam;
   for(const p of polished)p.run(floor,t,false,low);
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,composite.fbo);
   gl.blitFramebuffer(0,0,width,height,0,0,width,height,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);
   gl.bindFramebuffer(gl.FRAMEBUFFER,composite.fbo);
   bind(units.sceneTex,opaque.color);bind(units.depthTex,opaque.depth);
   bind(landUnit,exposureMap);bind(flowUnit,surfaces.current);
   if(planeInverse>0)bind(mirrorDepthUnit,mirror.depth);
   // During the map bake keep the opaque depth buffer for the lake mask.
   // An overhead structure, tree or rock still occludes the water below.
   if(bake&&cam.waterOnly)gl.clear(gl.COLOR_BUFFER_BIT);
   for(const p of water)p.run(cam,t,false,low);
   bind(landUnit,assetHandles[landUnit]);bind(flowUnit,assetHandles[flowUnit]);
   if(planeInverse>0)bind(mirrorDepthUnit,assetHandles[mirrorDepthUnit]);
   if(mirrored)bind(glassUnit,assetHandles[glassUnit]);
   for(const p of glazing)p.run(cam,t,false,low);
   if(bake&&cam.waterOnly){
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);
      gl.blitFramebuffer(0,0,width,height,0,0,width,height,gl.COLOR_BUFFER_BIT,gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      return;
   }
   if(effects.length||revealed){
     gl.colorMask(true,true,true,false);
     gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
     for(const p of effects)p.run(cam,t,false,low);
     if(revealed)for(const p of revealed.draws)p.run(cam,Math.max(0,t-revealed.start),false,low);
     gl.depthMask(true);gl.disable(gl.BLEND);gl.colorMask(true,true,true,true);
   }
   if(probe)confirmSample(cam,t,low);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);
   bind(units.sceneTex,composite.color);bind(units.depthTex,composite.depth);
   if(!bake){
     bind(units.sceneTex,composite.color);
     gl.generateMipmap(gl.TEXTURE_2D);
     param(gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   }
   if(!bake)bind(detailUnit,surfaces[cam.submerged?'caustics.jpg':'relief']);
   if(retain)prior=null;
   const resolving=resolveTarget(cam,t,moving&&(!opacity||retain));
   if(retain&&resolving)weak={cam,mode,quiet,time:t,serial:displaySerial,w,h};
   if(opacity>0&&opacity<1){
      gl.enable(gl.BLEND);
      gl.blendColor(0,0,0,opacity);
      gl.blendFuncSeparate(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA,gl.ZERO,gl.ONE);
   }
   finishScene(cam,t,low);
   if(opacity)gl.disable(gl.BLEND);
   if(resolving)showResolved();
   transparentDetails(cam,t,low,opacity);
   displayed=cam;displayTime=t;displayLow=low;
   if(!bake)bind(detailUnit,assetHandles[detailUnit]);
 }

 // A stopped view can redraw its outline between two animation frames.
 // Keep transparent foreground details when that outline appears or clears.
 function transparentDetails(cam,t,low,opacity=0){
   // Thin clear wings share the animal's focal plane. Render after
   // the lake's defocus and test against the body's real scene depth.
   const bough=W.closeups['cherry-bough'];
   if(wings&&!bake&&Math.abs(cam.eye[0]-bough.center[0])<19&&Math.abs(cam.eye[2]-bough.center[2])<19){
      gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
      particleWeight=opacity||1;
      wings.run(cam,t,false,low);
      gl.disable(gl.BLEND);
   }
   // Suspended particles have their own distance and read scene depth.
   // Drawing after transmission avoids using the far wall's attenuation.
   if(snow&&!bake&&cam.submerged&&cam.depth>78){
      gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
      // The first view's particles are faded by the second composite.
      // Particles added on top get just their own camera's contribution.
      particleWeight=opacity||1;
      snow.run(cam,t,false,low);
      gl.disable(gl.BLEND);
   }
 }

 // Read the tapped point from the existing depth texture. This keeps
 // a hill, tree or roof between the visitor and a place from selecting
 // something behind it. No extra geometry pass and no per-frame readback.
 let reader=null,displayed=null,displayTime=0,displayLow=false,highlight=0;
 // A paused view needs just one inexpensive post pass. There is no
 // terrain rebuild, extra scene traversal or permanent animation.
 function outline(id=0){
    id=id||0;
    if(id===highlight||bake)return;
    highlight=id;prior=null;
    if(!displayed||gl.isContextLost()||disposed)return;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);
    gl.viewport(0,0,width,height);
    bind(units.sceneTex,composite.color);bind(units.depthTex,composite.depth);
    bind(detailUnit,surfaces[displayed.submerged?'caustics.jpg':'relief']);
    finishScene(displayed,displayTime,displayLow);
    transparentDetails(displayed,displayTime,displayLow);
    bind(detailUnit,assetHandles[detailUnit]);
 }
 // Used only by the local atlas generator immediately after each tile.
 function exportFeatures(){
    if(!bake||!displayed)return;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    finish.run({...displayed,features:true},displayTime,false,true);
 }
 // Borrow the ground slot only while resolving the image. In daylight
 // there is no allocation, grid scan or upload for local lights.
 let lamps;
 function finishScene(cam,t,low){
    if(illumination!=='moon'){
       finish.run(cam,t,false,low);
       return;
    }
    if(!lamps){
       const grid=W.lampGrid(assets.meshes);
       lamps=object('Texture');
       bind(landUnit,lamps);
       gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,256,grid.height,0,gl.RGBA,gl.FLOAT,grid.data);
       param(gl.TEXTURE_MIN_FILTER,gl.NEAREST);param(gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    }else bind(landUnit,lamps);
    finish.run(cam,t,false,low);
    bind(landUnit,assetHandles[landUnit]);
 }
 let disposed=false;
 function probePoint(u,v){
    if(!displayed||u<0||v<0||u>=1||v>=1||gl.isContextLost())return null;
    if(!reader){
       const fbo=object('Framebuffer'),color=object('Renderbuffer'),program=object('Program');
       gl.bindRenderbuffer(gl.RENDERBUFFER,color);
       gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,2,1);
       gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
       gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,color);
       attach(program,gl.VERTEX_SHADER,`#version 300 es
         void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`);
       attach(program,gl.FRAGMENT_SHADER,W.pickLens+`
         uniform highp sampler2D bufferTex,featureTex;
         uniform ivec2 pix;
         out vec4 bytes;
         void main(){
           ivec2 hit=pix;
           if(clipScale<.784||entryVelocity.w<0.){
              vec2 size=vec2(textureSize(bufferTex,0));
              vec2 p=(vec2(pix)+.5)/size;
              if(entryVelocity.w<0.)p=runoff(p).xy;
              if(clipScale<.784)p=meniscus(p).xy;
              hit=ivec2(p*size);
              if(gl_FragCoord.x>1.){
                 bytes=vec4(hit.x>>8,hit.x&255,hit.y>>8,hit.y&255)/255.;
                 return;
              }
           }
           highp uint z=uint(texelFetch(bufferTex,hit,0).r*16777215.);
           bytes=vec4(float(z>>16),float((z>>8)&255u),float(z&255u),255.*texelFetch(featureTex,hit,0).a)/255.;
         }`);
       gl.linkProgram(program);
       if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Depth reader unavailable');
       gl.useProgram(program);
       gl.uniform1i(gl.getUniformLocation(program,'bufferTex'),units.depthTex);
       gl.uniform1i(gl.getUniformLocation(program,'featureTex'),units.sceneTex);
       gl.uniform1f(gl.getUniformLocation(program,'wetStep'),assets.field.step);
       gl.uniform1i(gl.getUniformLocation(program,'waterTex'),texNames.indexOf('waterTex'));
       reader={program,fbo,bytes:new Uint8Array(8),falling:gl.getUniformLocation(program,'falling[0]')};
       for(const uniform of ['pix','clipScale','eye','front','right','up','lens','clock','immersion','entryPoint','entryVelocity','entryExtent','entryGrade','lensPlane'])
          reader[uniform]=gl.getUniformLocation(program,uniform);
    }
    const {program,fbo,bytes}=reader,previous=gl.isEnabled(gl.DITHER);
    let i=Math.floor(u*width),j=height-1-Math.floor(v*height);
    // A straddling lens bends the visible waterline. Read back its true
    // sample coordinates alongside depth in the same GPU request.
    const clip=W.clipScale(displayed),count=clip<.784||velocity[3]<0?2:1;
    try{
       gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
       gl.viewport(0,0,count,1);gl.disable(gl.DITHER);
       gl.bindVertexArray(null);gl.useProgram(program);
       bind(units.depthTex,composite.depth);bind(units.sceneTex,composite.color);
       gl.uniform2i(reader.pix,i,j);
       gl.uniform1f(reader.clipScale,clip);
       gl.uniform4fv(reader.entryVelocity,velocity);
       if(count===2){
          for(const k of ['eye','front','right','up'])gl.uniform3fv(reader[k],displayed[k]);
          gl.uniform2fv(reader.lens,displayed.lens);
          gl.uniform1f(reader.clock,displayTime);
          gl.uniform4f(reader.immersion,displayed.waterline||0,0,0,0);
          gl.uniform4fv(reader.entryPoint,contactPoint);
          gl.uniform1f(reader.entryExtent,extent);
          if(extent)gl.uniform4fv(reader.falling,falling);
          gl.uniform2fv(reader.entryGrade,grade);
          gl.uniform4fv(reader.lensPlane,lensPlane);
       }
       gl.drawArrays(gl.TRIANGLES,0,3);
       gl.readPixels(0,0,count,1,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
       if(count===2){i=bytes[4]*256+bytes[5];j=bytes[6]*256+bytes[7]}
    }finally{
       if(previous)gl.enable(gl.DITHER);
       gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,width,height);
    }
    const code=bytes[0]*65536+bytes[1]*256+bytes[2];
    if(code>=16777214||!bytes[3])return null;
    const d=W.viewDepth(displayed,code/16777215);
    const c=displayed,x=(2*(i+.5)/width-1)*c.lens[0],y=(2*(j+.5)/height-1)*c.lens[1];
    const point=c.eye.map((e,k)=>e+d*(c.front[k]+c.right[k]*x+c.up[k]*y));
    return {point,depth:d,camera:c,feature:W.features.feature(bytes[3],c)};
 }

 // A live garden can move its own sample meshes without rebuilding the
 // landscape, reloading textures or changing the cached valley geometry.
 function relocate(m,vertices,count=vertices.length){
   const buf=buffers.get(m.vertices);
   if(!buf||vertices.byteLength!==m.vertices.byteLength)throw Error('Unknown display geometry');
   gl.bindBuffer(gl.ARRAY_BUFFER,buf);
   gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices,0,count);
 }
 return {draw,lastView:()=>displayed,reveal,relocate,installSample,pickSample,probePoint,outline,exportFeatures,dispose(){
    if(disposed)return;disposed=true;
    if(!bake)EV.waterAudio?.(audioView,null);
    probe=null;
    for(const q of queries)gl.deleteQuery(q);
    queries.clear();
    for(const del of deletes.reverse())del();
 }};
}
Object.assign(W,{data,renderer,reflection,entryTile});
})();
