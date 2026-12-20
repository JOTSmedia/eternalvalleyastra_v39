'use strict';
(() => {
const W=EV.world,root='assets/world/';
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
async function prepare(){
 // Several modules capture craft helpers at evaluation time.
 await EV.load('js/world/craft.js?v='+W.rev);
 await Promise.all(['geology','falls','bridge','banks','garden','pools','tree','plaza','architecture','terraces','gate','promenade','mosaic','oasis','citadel','nave','mesa','kiva','hearth','phantasm','pagoda','meditation','guardian','island','causeway','seabed','coral','aquatic','shelf','abyss','shallows','plunge','arbor','fountain','avenue','gilding','flowers','visitors','wildlife','walks','canopy','east','foot','strand','tidelands','hound','swim-collision','cetaceans','pondlife','twilight','midwater','deep-ocean','seep','fetch','courts'].map(name=>EV.load('js/world/'+name+'.js?v='+W.rev)));
 if(location.protocol==='file:')await EV.load(root+'offline.js');
 const embedded=W.embedded;
 const lite=EV.saver()||matchMedia('(max-width: 740px)').matches;
 const file=lite?'terrain-lite.bin.gz':'terrain.bin.gz';
 const sources=Object.values(W.textures).map(f=>image(embedded?.[f]||root+f+'?v='+W.rev));
 const geometry=async()=>{
   const res=await fetch(embedded?.[file]||root+file+'?v='+W.rev);
   if(!res.ok)throw Error('Terrain unavailable');
   let bytes=new Uint8Array(await res.arrayBuffer());
   if(bytes[0]===31&&bytes[1]===139){
     const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
     bytes=new Uint8Array(await new Response(stream).arrayBuffer());
   }
   return W.decode(bytes.buffer);
 };
 const fine=Promise.all([...(W.detailFiles||[]),'sunlight.jpg','twilight.jpg'].map(async f=>[
   f,await image(embedded?.[f]||root+f+'?v='+W.rev)
 ]));
 const [textures,field,files]=await Promise.all([Promise.all(sources),geometry(),fine]);
 const details=Object.fromEntries(files);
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
 details.relief={pixels,width:n,height:n};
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
 if(grove)details.roots=W.treeRoots(grove.vertices);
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
 const fadeHeight=1.75+8*ease((cam.distance-156)/143);
 strength*=ease((820-cam.distance)/190)*ease((height-1.15)/fadeHeight);
 if(strength<=.0001)return null;
 function flip(a){return ray(a,n,-2*dot(a,n))}
 return {...cam,eye:ray(cam.eye,n,-2*height),front:flip(cam.front),right:flip(cam.right),up:flip(cam.up),
         plane,reflected:true,mirrorWeight:strength};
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
 const buffers=new Map();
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
 // Only static sculpture and masonry use half precision. Positions stay
 // full precision at valley scale. Keep the original CPU data for picking,
 // collision and context recovery. The temporary view dies after the upload.
 const half=typeof Float16Array==='function'&&typeof gl.HALF_FLOAT==='number';
 const stone=new Set(['craft','inlay','mosaic','crystal','prism','gateDoor','footpath','fetchBank','companions','seepCrust']);
 const compact=new WeakSet();
 function pack(source){
    const data=new ArrayBuffer(source.length/10*28);
    const xyz=new Float32Array(data),paint=new Float16Array(data);
    for(let i=0,d=0;i<source.length;i+=10,d+=7){
       xyz[d]=source[i];xyz[d+1]=source[i+1];xyz[d+2]=source[i+2];
       const j=d*2+6;
       paint[j]=source[i+3];paint[j+1]=source[i+4];paint[j+2]=source[i+5];
       // Pad the normal to four components for aligned half-vector fetch.
       paint[j+4]=source[i+6];paint[j+5]=source[i+7];
       paint[j+6]=source[i+8];paint[j+7]=source[i+9];
    }
    return new Uint8Array(data);
 }
 function upload(target,typed,dynamic=false,reduce=false){
  if(!buffers.has(typed)){
   const b=object('Buffer');buffers.set(typed,b);
   gl.bindBuffer(target,b);
   if(reduce)compact.add(typed);
   gl.bufferData(target,reduce?pack(typed):typed,dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
  }else gl.bindBuffer(target,buffers.get(typed));
 }
 function attributes(m,shape,plant){
    const v=shape?m.shape:m.vertices,layout=shape?m.shapeLayout:m.layout;
    const dynamic=!shape&&!!(m.animate||m.visibleInstances);
    const instanced=!shape&&m.instances;
    const reduce=half&&!dynamic&&!instanced&&!plant&&m.feature!=='sample'&&stone.has(m.key)
      &&layout.length===3&&layout[0]===3&&layout[1]===3&&layout[2]===4;
    if(!plant)upload(gl.ARRAY_BUFFER,v,dynamic,reduce);
    const stride=layout.reduce((a,b)=>a+b),small=compact.has(v);
    let offset=0;
    layout.forEach((size,i)=>{
       const slot=shape?i+m.layout.length:i;
       gl.enableVertexAttribArray(slot);
       if(small&&i)gl.vertexAttribPointer(slot,4,gl.HALF_FLOAT,false,28,i===1?12:20);
       else gl.vertexAttribPointer(slot,size,gl.FLOAT,false,small?28:stride*4,offset*4);
       if(instanced)gl.vertexAttribDivisor(slot,1);
       offset+=size;
    });
    return v.length/stride;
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
   if(filter&&!lite&&texNames[i]==='botanyTex')
     gl.texParameterf(gl.TEXTURE_2D,filter.TEXTURE_MAX_ANISOTROPY_EXT,2);
   gl.generateMipmap(gl.TEXTURE_2D);
   yield;
 }
 // Reuse a material slot. The minimum WebGL 2 texture budget also
 // has to accommodate the depth, reflection and composite passes.
 const detailUnit=texNames.indexOf('wallTex'),surfaces={};
 for(const [name,source] of Object.entries({...assets.details,channel:assets.field.wakes})){
    if(!source)continue;
    const handle=object('Texture');
    surfaces[name]=handle;bind(detailUnit,handle);
    if(name==='current')gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,source.width,source.height,0,gl.RG,gl.UNSIGNED_BYTE,source.pixels);
    else if(source.pixels)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,source.width,source.height,0,gl.RGBA,gl.UNSIGNED_BYTE,source.pixels);
    else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    param(gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    param(gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    // The gneiss is a seamless tile in world metres. Clamping it
    // would smear a single corner across most of each exposed cliff.
    if(!['gneiss.jpg','caustics.jpg','hearth.png','sandstone.png'].includes(name)){
      param(gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);param(gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    }
    if(filter&&!lite)gl.texParameterf(gl.TEXTURE_2D,filter.TEXTURE_MAX_ANISOTROPY_EXT,4);
    gl.generateMipmap(gl.TEXTURE_2D);
    yield;
 }
 bind(detailUnit,assetHandles[detailUnit]);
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
   // Only the water needs depth. Share its slot on land, then use
   // the free ground material slot during the water pass.
   gl.uniform1i(loc('sunTex'),key==='water'?landUnit:units.depthTex);
   if(key==='water'){
      gl.uniform1i(loc('currentTex'),flowUnit);
      gl.uniform1i(loc('mirrorDepth'),mirrorDepthUnit);
   }
   gl.uniform1f(loc('forestRadius'),lite?134:201);
   gl.uniform1f(loc('wetStep'),assets.field.step);
   const p={prog,falling:loc('falling[0]'),finShade:key==='land'?loc('finShade[0]'):null,kayaPose:key==='husky'||key==='huskyShadow'||key==='whiskers'?loc('kayaPose[0]'):null};
   for(const name of ['sun','shadowX','shadowY','warmSun','eye','right','up','front','lens','clock','resolution','lightBox','economy','shadowMode','enclosed','atlas','plane','mirrorWeight','reflecting','gateAngle','immersion','clipScale','waterOnly','featureCode','hoverCode','featurePass','seaLamp','snowWeight','ballShown','entryPoint','entryVelocity','entryExtent','entryGrade','lensPlane','focusDistance','brushRadius','historyWeight','oldRight','oldUp','oldFront','planeInverse','priorRayX','priorRayY','priorRayZ','priorLens','priorVertical'])p[name]=loc(name);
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
 // Draw only the nearby cells and trees whose bounding spheres enter
 // the current camera. Reflections and the main view cull independently.
 function selectGrove(m){
   const {cells,vertices:source,reach}=m,buffer=buffers.get(source);
   const visible=new Float32Array(source.length);
   let previous=null,total=0;
   return cam=>{
      if(bake||cam.atlas)return 0;
      const [x,y,z]=cam.eye,[a,b]=cam.lens;
      if(previous&&previous.lens[0]===a&&previous.lens[1]===b&&W.dot(previous.front,cam.front)>.99999999&&Math.hypot(...W.sub(previous.eye,cam.eye))<.017)return total;
      previous=cam;
      const {front:f,right:r,up:u}=cam;
      const w=Math.sqrt(1+a*a),h=Math.sqrt(1+b*b);
      let at=0;
      for(const cell of cells){
         if(Math.abs(cell.x-x)>reach+48||Math.abs(cell.z-z)>reach+48)continue;
         for(let j=cell.start;j<cell.end;j+=6){
            const X=source[j]-x,Y=source[j+1]-y,Z=source[j+2]-z;
            if(X*X+Y*Y+Z*Z>=reach*reach)continue;
            const size=source[j+3]*1.363;
            const d=X*f[0]+Y*f[1]+Z*f[2];
            if(d+size<.48)continue;
            if(Math.abs(X*r[0]+Y*r[1]+Z*r[2])>a*d+w*size||Math.abs(X*u[0]+Y*u[1]+Z*u[2])>b*d+h*size)continue;
            for(let i=0;i<6;i++)visible[at++]=source[j+i];
         }
      }
      total=at/6;
      if(total){
         gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
         gl.bufferData(gl.ARRAY_BUFFER,visible,gl.DYNAMIC_DRAW,0,at);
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
   const pad={distant:0,outcrop:0,mosaic:.14,craft:0,lifeBark:0,prism:0,cascade:24}[m.key];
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
   if(W.distantCarvings)m=W.distantCarvings(m);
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
   const sway=m.key==='arbor'?radius*.025+.041:0;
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
       }else{
         const d=X*f[0]+Y*f[1]+Z*f[2];
         if(d+size<(plane?0:.48)||right>a*d+w*size||up>b*d+h*size)continue;
         if(boulder){
           if(X*X+Y*Y+Z*Z>(515.1+360*source[j+3])**2)continue;
         }else if(span&&d-size>Math.min(span[2],span[0]+size*span[1]))continue;
         if(plane&&source[j]*plane[0]+base*plane[1]+source[j+2]*plane[2]+plane[3]<-size-.21)continue;
         if(m.occluded&&m.occluded(cam,X,Z,source[j+1],scale))continue;
         const ratio=(d-size)*angle*(cam.reflected?1.674:1);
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
 function planting(m){
    if(bake||!m.instances||m.instances<2500||m.feature==='sample'||m.animate||m.visibleInstances)return null;
    if(m.key!=='trees'&&m.key!=='garden')return null;
    const trees=m.key==='trees',size=trees?212:64,stride=trees?6:18;
    const source=m.vertices,bins=new Map();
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
          b={x0:x,x1:x,y0:y,y1:y,z0:z,z1:z,pad:0,indices:[],far:trees?short?670:3450:short?421:1190};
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
          pad=.66*Math.sqrt(width)+.54*Math.sqrt(height);
       }
       b.pad=Math.max(b.pad,pad);
       b.indices.push(i);
    }
    const v=new Float32Array(source.length),areas=[];
    let n=0;
    for(const key of [...bins.keys()].sort((a,b)=>a-b)){
       const b=bins.get(key);
       for(const i of b.indices)for(let j=0;j<stride;j++)v[n++]=source[i+j];
       const radius=.5*Math.hypot(b.x1-b.x0,b.y1-b.y0,b.z1-b.z0)+.14;
       areas.push({x:(b.x0+b.x1)*.5,y:(b.y0+b.y1)*.5,z:(b.z0+b.z1)*.5,r:radius+b.pad,limit:(b.far+radius)**2,end:n/stride});
    }
    upload(gl.ARRAY_BUFFER,v);
    const buf=buffers.get(v);
    let offset=0;
    function run(start,end){
       if(offset!==start){
          gl.bindBuffer(gl.ARRAY_BUFFER,buf);
          for(let j=0;j<stride;j+=3)gl.vertexAttribPointer(j/3,3,gl.FLOAT,false,stride*4,(start*stride+j)*4);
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
          if(skip){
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
   const indexType=m.indices?.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT;
   if(m.layout){
     n=attributes(m,false,plant);
     if(m.offshore&&!bake)upload(gl.ELEMENT_ARRAY_BUFFER,m.offshore.indices);
     if(m.indices)upload(gl.ELEMENT_ARRAY_BUFFER,m.indices);
     if(m.shape)n=attributes(m,true,false);
   }
   const feature=m.transparent?0:W.features.ids[m.feature]||255;
   let sampledAt=NaN;
   const select=m.cells?selectGrove(m):m.cluster?cluster(m):null;
   return {key:m.key,shadow,polished:m.polished,transparent:m.transparent,run(cam,t,cast,economy){
    if(m.key==='sprayEntry'&&(!velocity[3]||contactPoint[3]>2.58)||m.entrySurface&&!extent)return;
    if(m.species==='sharks'&&W.hideSharks)return;
    if(m.visible&&!m.visible())return;
    if(m.subsea!=null&&(cam.reflected||cam.eye[1]>m.subsea+21.))return;
    if(m.range&&(bake?!m.onMap:Math.abs(m.bounds[0]-cam.eye[0])>m.range||Math.abs(m.bounds[2]-cam.eye[2])>m.range||Math.abs(m.bounds[1]-cam.eye[1])>m.range))return;
    if(m.bounds&&!bake){
      const [x,y,z,r]=m.bounds;
      if(cast){
        const dc=[x-lightBox[0],y-lightBox[1],z-lightBox[2]];
        if(Math.abs(W.dot(lightSide,dc))>lightBox[3]+r||Math.abs(W.dot(lightUp,dc))>lightBox[3]+r)return;
      }else{
        const delta=[x-cam.eye[0],y-cam.eye[1],z-cam.eye[2]];
        const d=W.dot(cam.front,delta);
        if(d<-r||Math.abs(W.dot(cam.right,delta))>d*cam.lens[0]+r*1.81||Math.abs(W.dot(cam.up,delta))>d*cam.lens[1]+r*1.81)return;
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
    // The terrain pass does not need the foliage atlas. Use its slot
    // briefly for tree footprints on the ground, including in mirrors.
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
       if(p.seaLamp)gl.uniform1i(p.seaLamp,W.seaLamp===false?0:1);
       if(p.waterOnly)gl.uniform1i(p.waterOnly,cam.waterOnly?1:0);
       if(p.gateAngle)gl.uniform1f(p.gateAngle,cam.gate??1);
       gl.uniform4fv(p.plane,cam.plane||flat);
       if(p.mirrorWeight)gl.uniform1f(p.mirrorWeight,cam.mirrorWeight??0);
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
       gl.uniform2f(p.resolution,canvas.width,canvas.height);
       gl.uniform4fv(p.lightBox,lightBox);gl.uniform1i(p.economy,economy?1:0);
       gl.uniform1i(p.shadowMode,cast?1:0);
       if(p.enclosed)gl.uniform1i(p.enclosed,cam.inside&&!cam.inside.focus?1:0);
       if(cam.atlas)gl.uniform4fv(p.atlas,cam.atlas);
    }
    if(plant)plant(cam,cast);
    else if(m.instances&&m.indices)gl.drawElementsInstanced(gl.TRIANGLES,m.indices.length,indexType,0,instances);
    else if(m.instances)gl.drawArraysInstanced(m.shape?gl.TRIANGLES:gl.TRIANGLE_STRIP,0,m.shape?n:4,instances);
    else if(tiles&&!bake&&!cam.atlas)drawTerrain(m,cam,tiles,indexType,cast);
    else if(m.indices)gl.drawElements(m.strip?gl.TRIANGLE_STRIP:gl.TRIANGLES,m.indices.length,indexType,0);
    else gl.drawArrays(gl.TRIANGLES,0,n);
    if(m.key==='land'&&!cast&&surfaces.roots)bind(glassUnit,assetHandles[glassUnit]);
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
 const shadowCasters=passes.filter(p=>p.shadow);
 const sky=passes.find(p=>p.key==='sky');
 const backgrounds=passes.filter(p=>p!==sky&&!['post','water'].includes(p.key)&&!p.transparent&&!p.polished);
 function landscape(cam,t,low){
    for(const p of backgrounds)p.run(cam,t,false,low);
    // Let the depth buffer reject sky fragments behind the valley before
    // computing clouds. At the far-plane tie the sky previously drew first.
    gl.depthFunc(gl.LEQUAL);
    sky.run(cam,t,false,low);
    gl.depthFunc(gl.LESS);
 }
 const polished=passes.filter(p=>p.polished);
 const water=passes.filter(p=>p.key==='water'),finish=passes.at(-1);
 let particleWeight=1;
 const snow=passes.find(p=>p.key==='marineSnow');
 const effects=passes.filter(p=>p.transparent&&p!==snow);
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
   sun.gate=NaN;
   if(otherSun)otherSun.gate=NaN;
 }
 // Keep a copy of just the depth under Kaya's shadow. Restore it
 // before casting her next pose. No depth is read back to the CPU.
 const guardian=shadowCasters.filter(p=>p.key==='husky');
 const edge=shadowSize*3/8;
 function backupGuardian(){
   sun.tile=null;
   if(!guardian.length||bake||lightBox[3]<44||lightBox[3]>220)return;
   const rel=[1010-lightBox[0],44.056-lightBox[1],1360-lightBox[2]];
   const x=W.dot(rel,lightSide),y=W.dot(rel,lightUp);
   if(Math.abs(x)>lightBox[3]+15||Math.abs(y)>lightBox[3]+15)return;
   // The pavilion and island cameras can see the same moving dog
   // from different angles. Each light projection owns its restore tile.
   if(!sun.base){
      sun.base=target(true);
      sun.base.resize(edge,edge);
   }
   const begin=q=>Math.max(0,Math.min(shadowSize-edge,
      Math.round((1+q/lightBox[3])*shadowSize*.5-edge*.5)));
   const tileX=begin(x),tileY=begin(y);
   sun.tile=[tileX,tileY];
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,sun.fbo);
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,sun.base.fbo);
   gl.blitFramebuffer(tileX,tileY,tileX+edge,tileY+edge,0,0,edge,edge,gl.DEPTH_BUFFER_BIT,gl.NEAREST);
   gl.bindFramebuffer(gl.FRAMEBUFFER,sun.fbo);
 }
 function updateShadows(cam,t){
   const point=cam.target;
   const range=cam.shadowRadius||(bake?2840:cam.distance>1200?1160:cam.distance>480?580:cam.distance>240?355:cam.distance>101?220:cam.distance>47?105:67);
   const cached=sun.gate===cam.gate&&cam.revision===sun.revision&&range===lightBox[3]&&Math.hypot(point[0]-lightBox[0],point[1]-lightBox[1],point[2]-lightBox[2])<range*.29;
   if(cached){
      if(!sun.tile||sun.poseTime===t||W.dot(cam.front,[1010-cam.eye[0],44.056-cam.eye[1],1360-cam.eye[2]])< -15)return;
   }else{
      sun.gate=cam.gate;sun.revision=cam.revision;
      lightBox.set([...point,range]);
   }
   bind(units.shadows,null);
   gl.bindFramebuffer(gl.FRAMEBUFFER,sun.fbo);
   gl.viewport(0,0,shadowSize,shadowSize);
   gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.3,1.6);
   if(cached){
      const [tileX,tileY]=sun.tile;
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,sun.base.fbo);
      gl.blitFramebuffer(0,0,edge,edge,tileX,tileY,tileX+edge,tileY+edge,gl.DEPTH_BUFFER_BIT,gl.NEAREST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,sun.fbo);
   }else{
      gl.clear(gl.DEPTH_BUFFER_BIT);
      for(const p of shadowCasters)if(p.key!=='husky')p.run(cam,0,true,lite);
      backupGuardian();
   }
   sun.poseTime=t;
   for(const p of guardian)p.run(cam,t,true,lite);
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
    morning:[-84.676,21.871,1.287,.937,.693],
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
   }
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
    const faint=Math.min(join.alpha,1-join.alpha)<.154;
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
   const exposureMap=surfaces[mode==='dawn'||mode==='evening'?'twilight.jpg':'sunlight.jpg'];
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
   for(const p of polished)p.run(cam,t,false,low);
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
   finish.run(cam,t,false,low);
   if(opacity)gl.disable(gl.BLEND);
   if(resolving)showResolved();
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
   displayed=cam;displayTime=t;displayLow=low;
   if(!bake)bind(detailUnit,assetHandles[detailUnit]);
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
    finish.run(displayed,displayTime,false,displayLow);
    bind(detailUnit,assetHandles[detailUnit]);
 }
 // Used only by the local atlas generator immediately after each tile.
 function exportFeatures(){
    if(!bake||!displayed)return;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    finish.run({...displayed,features:true},displayTime,false,true);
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
