'use strict';
(() => {
const W=EV.world;
(W.detailFiles??=[]).push('gneiss.jpg');
const {sin,cos,PI}=Math;
const {mix,unit,clamp}=W;
function geology(field,plantings){return W.finishSteps(geologySteps(field,plantings))}
// Keep adjacent rock faces together for the main view, shadow and
// reflection passes. Each triangle belongs to one bucket, but the box
// contains all three vertices even if a ledge crosses a grid boundary.
function cliffMesh(vertices,source){
 const span=128,cells=32;
 const starts=new Uint32Array(cells*cells),keys=new Uint16Array(source.length/3);
 const indices=new Uint32Array(source.length);
 const order=new Uint16Array(cells);
 for(let i=0;i<cells;i++){
    let s=i;
    s=(s|(s<<4))&0xf0f;s=(s|(s<<2))&0x3333;
    order[i]=(s|(s<<1))&0x5555;
 }
 for(let i=0,j=0;i<source.length;i+=3,j++){
    const a=source[i]*8,b=source[i+1]*8,c=source[i+2]*8;
    const x=Math.floor((vertices[a]+vertices[b]+vertices[c]+3*2048)/(3*span));
    const z=Math.floor((vertices[a+2]+vertices[b+2]+vertices[c+2]+3*1776)/(3*span));
    const key=order[clamp(x,0,cells-1)]|order[clamp(z,0,cells-1)]<<1;
    keys[j]=key;starts[key]+=3;
 }
 for(let i=0,s=0;i<starts.length;i++){
    const n=starts[i];starts[i]=s;s+=n;
 }
 for(let i=0,j=0;i<source.length;i+=3,j++){
    const id=keys[j],k=starts[id];starts[id]+=3;
    indices[k]=source[i];indices[k+1]=source[i+1];indices[k+2]=source[i+2];
 }
 const bounds=[];
 for(let cell=0,i=0;cell<starts.length;cell++){
    const end=starts[cell];if(end===i)continue;
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
    for(;i<end;i++){
       const k=indices[i]*8,x=vertices[k],y=vertices[k+1],z=vertices[k+2];
       if(x<x0)x0=x;if(y<y0)y0=y;if(z<z0)z0=z;
       if(x>x1)x1=x;if(y>y1)y1=y;if(z>z1)z1=z;
    }
    bounds.push(x0,y0,z0,x1,y1,z1,end);
 }
 return {key:'outcrop',detail:'gneiss.jpg',layout:[3,3,2],vertices,indices,terrainTiles:new Float32Array(bounds)};
}
function* geologySteps(field,plantings){
 let seed;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const range=(lo,hi)=>lo+(hi-lo)*rand();
 const {height,top}=field;
 const lite=field.n===513;
 // Each public garden reserves its approach as well as its centre. Also
 // leave the landward side of the citadel open for the bell terrace.
 const gardens=(EV.gardens||[{id:'garden-bells',position:[606,330,-1094],yaw:-2.928}]).map(g=>{
    const [x,,z]=g.position,wet=g.water!=null;
    return {x,z,dx:sin(g.yaw),dz:cos(g.yaw),l:wet?17:31,r:wet?12:16,bell:g.id==='garden-bells'};
 });
 function reserved(x,z,pad=0){
   for(const g of gardens){
     const a=x-g.x,b=z-g.z;
     if(Math.abs(a)>pad+48||Math.abs(b)>pad+48)continue;
     const t=clamp(a*g.dx+b*g.dz,0,g.l);
     if((a-t*g.dx)**2+(b-t*g.dz)**2<(pad+g.r)**2||g.bell&&a*a+b*b<(pad+33)**2)return true;
   }
   return false;
 }
 const vertices=[],indices=[];
 function pine(x,y,z,h){
    const p=[x,y-h*.093,z,h,rand()<.89?0:4,rand()];
    if(x>901&&x<1371&&z>-939&&z< -70&&top(x,z)>height(x,z))return;
    if(!reserved(x,z,h*.79))plantings.push(p);
 }
 // Keep the throat of the alpine channel open even where a displaced
 // corner extends beyond an otherwise dry footprint on the coarse grid.
 function streamDistance(x,z){
    let dx=0,dz=0,d2=1.e18;
    const line=EV.headwaters.river;
    for(let i=1;i<line.length;i++){
       const [a,,b]=line[i-1],[c,,d]=line[i],u=c-a,v=d-b;
       const t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v),0,1);
       const rx=x-a-t*u,rz=z-b-t*v;
       if(rx*rx+rz*rz<d2){dx=rx;dz=rz;d2=dx*dx+dz*dz}
    }
    const r=Math.sqrt(d2);
    return [r,dx/Math.max(.001,r),dz/Math.max(.001,r)];
 }
 function streamBank(x,z,rx,rz,first){
   if(z>-1418||x<232||x>742)return;
   const [radius,nx,nz]=streamDistance(x,z);
   if(radius>17.+Math.max(rx,rz)*2.977||radius<.01)return;
   const margin=11.147;
   let scale=1;
   for(let j=first*8;j<vertices.length;j+=8){
     const r=streamDistance(vertices[j],vertices[j+2])[0];
     if(r<margin&&radius-r>.02)scale=Math.min(scale,clamp((radius-margin)/(radius-r),.221,1.));
   }
   if(scale>.998)return;
   for(let j=first*8;j<vertices.length;j+=8){
      const x0=vertices[j],z0=vertices[j+2];
      let u=mix(x,x0,scale),v=mix(z,z0,scale);
      const [r]=streamDistance(u,v);
      if(r<margin){
        u+=nx*(margin-r);
        v+=nz*(margin-r);
      }
      vertices[j]=u;
      vertices[j+2]=v;
   }
 }

 // Each buttress has its own broken rings, seams, fractures and taper.
 // Root cliff pines into the topmost triangle beneath them, including
 // any sloping sides below a narrow cap. Stream erosion moves the rings,
 // so test the final positions instead of an idealized cone.
 function shelfUnder(head,x,z,level){
   let support=-Infinity;
   for(let i=indices.length-3;i>=head;i-=3){
      const a=8*indices[i],b=8*indices[i+1],c=8*indices[i+2];
      const y=vertices[a+1];
      if(Math.max(y,vertices[b+1],vertices[c+1])<=support)continue;
      const u=vertices[b]-vertices[a],v=vertices[b+2]-vertices[a+2];
      const r=vertices[c]-vertices[a],s=vertices[c+2]-vertices[a+2];
      const det=u*s-r*v;
      if(Math.abs(det)<1e-8)continue;
      const dx=x-vertices[a],dz=z-vertices[a+2];
      const t=(dx*s-dz*r)/det,q=(dz*u-dx*v)/det;
      if(t<0||q<0||t+q>1)continue;
      support=Math.max(support,y+t*(vertices[b+1]-y)+q*(vertices[c+1]-y));
      if(support>=level)return level;
   }
   return Math.min(level,Math.max(support,height(x,z)));
 }
 function crag(x,y,z,rx,h,rz,wet=0,trees=true,root=0){
    const big=h>24,steps=big?(lite?9:14):6;
    const layers=big?Math.min(lite?9:14,6+Math.ceil(h/15)):4;
    const first=vertices.length/8,head=indices.length,stand=plantings.length;
    if(z< -550&&x<885)wet=-1-wet;
    const face=range(0,2*PI),bank=range(-.2,.2);
    const lean=range(-.295,.21),roll=big?range(-.218,.043):range(-.17,.17);
    const seed=range(0,100),base=range(.72,1.14);
    const sides=[];
    for(let i=0;i<steps;i++){
      const a=face+(i+range(-.32,.32))*Math.PI*2/steps;
      const r=range(.75,1.18),u=cos(a),w=sin(a);
      const curve=v=>Math.sign(v)*Math.pow(Math.abs(v),.69);
      sides.push([curve(u)*r,curve(w)*r,range(-.17,.17)]);
    }
    for(let j=0;j<=layers;j++){
      const v=j/layers,topEdge=j===layers;
      const ledge=range(.87,1.09);
      const shape=(topEdge?range(.4,.74):1.22-.4*v)*ledge;
      for(let i=0;i<steps;i++){
        const [u,w,slope]=sides[i];
        const fracture=shape*range(.818,1.153);
        const u0=u*fracture+sin(7*v+seed)*.092;
        const w0=w*fracture+sin(12*v+seed)*.061;
        const xx=x+(u0+lean*(v-1))*rx+Math.min(2.5,rx*.21)*sin(y*.42+v*8+seed*11.);
        // Bury the bank in the gorge without pulling small rocks
        // into long blades above the reservoir's shallow sill.
        const tuck=z> -1004&&z< -776?Math.max(0,1.-Math.abs(xx-281.)*.033)*Math.min(34.,rz*.807,h*.714)*(1.-v):0;
        // At a sheer lip, a ledge can overhang an open face. Return
        // the lower rings to the rock behind the cut, below water level.
        const anchor=root*(1-v)**3;
        const zz=z+w0*rz+roll*h*(v-1)+Math.min(6.,rz*.35)*cos(2.3*seed+v*7.)-tuck-anchor;
        const yy=y+h*v+Math.min(h*.087,rx)*(slope+bank*u0+range(-.193,.193))-(topEdge?.3*rx*(u*u+w*w):0)-anchor*.46;
        const north=unit([u,topEdge?1.27:.081+rand()*.23,w]);
        vertices.push(xx,yy,zz,...north,base*(.77+.23*v),wet);
        if(!topEdge){
         const a=first+j*steps+i,b=first+j*steps+(i+1)%steps;
         if((i+j)%2)indices.push(a,a+steps,b+steps,a,b+steps,b);
         else indices.push(a,a+steps,b,b,a+steps,b+steps);
        }
      }
    }
    const summit=vertices.length/8;
    vertices.push(x,y+h,z,0,1,0,base,wet);
    for(let i=0;i<steps;i++)indices.push(summit,first+layers*steps+(i+1)%steps,first+layers*steps+i);
    streamBank(x,z,rx,rz,first);
    if(trees&&big&&h>35&&rand()<.75&&y+h<482){
      const n=2+Math.floor(rx*.45);
      for(let i=0;i<n;i++){
       const dx=range(-.33,.33)*rx,dz=range(-.25,.37)*rz;
       pine(x+dx,shelfUnder(head,x+dx,z+dz,y+h-.14*rx),z+dz,range(5,19));
      }
    }
    if(reserved(x,z,2.7*Math.max(rx,rz)+h*.25)){
       let r=0;
       for(let j=first*8;j<vertices.length;j+=8)r=Math.max(r,Math.hypot(vertices[j]-x,vertices[j+2]-z));
       if(reserved(x,z,r)){vertices.length=first*8;indices.length=head;plantings.length=stand}
    }
 }
 // Independent local seeds keep the existing submerged stones, coastal
 // walks and eastern ridge in place when the mountain relief changes.
 for(const sign of [-1,1]){
   seed=sign<0?(lite?4186119241:3432655184):(lite?4145444735:1246015617);
   for(let i=0;i<(lite?130:248);i++){
     const a=range(-1.2,1.12);
     const x=247+sign*range(106,146)*cos(a);
     const z=-755+100*sin(a);
     const y=height(x,z);
     if(y<109||y>168)continue;
     const sz=range(1.65,9.8);
     crag(x,y-sz*.69,z,sz,sz*range(1.1,2.7),sz*range(.52,1.33),.85);
   }
   for(let i=0;i<72;i++){
      const x=250+sign*range(15,53),z=range(-925,-899);
      const y=height(x,z),r=range(.5,4.5);
      if(y<291||y>302)continue;
      crag(x,y-r,z,r,Math.min(304-y,1.6*r+2.4),r*1.21,.6);
   }
 }
 seed=lite?2587266776:3028411993;
 // Fan of talus where torrents have undercut the wall.
 for(const sign of [-1,1]){
   for(let i=0;i<(lite?145:305);i++){
     const r=range(1.1,8.4),x=250+sign*range(43,135);
     const z=-878+range(0,39)+Math.abs(x-250)*.365;
     const h=field.height(x,z);
     if(h<105||h>199)continue;
     crag(x,h-r*.8,z,r,range(1.5,2.8)*r,r*1.12,.7);
   }
 }
 yield [];
 // A band of tall conifers follows the foot and rim of the gorge.
 for(let i=0;i<5600;i++){
   const x=range(-340,840),z=range(-1190,-506);
   if(Math.abs(x-620)<57&&z< -842&&z> -1098)continue;
   const y=height(x,z);
   if(Math.abs(x-250)<44&&Math.abs(z+880)<83||y<125||y>399||top(x,z)>y)continue;
   if(Math.abs(height(x+3,z)-y)+Math.abs(height(x,z+3)-y)>5.)continue;
   pine(x,y,z,range(6,24));
 }
 const [[sourceX,level,lip]]=EV.headwaters.falls;
 for(const sign of [-1,1]){
   seed=sign<0?(lite?3998031285:1334476370):(lite?3204935169:1953381450);
   for(let i=0;i<120;i++){
     const x=sourceX+sign*range(13,52),z=lip-range(1,28);
     const y=height(x,z),r=range(.4,4.);
     if(y>level+6||y<level-6)continue;
     crag(x,y-r,z,r,1.5*r+2,r*.9,.83);
   }
 }
 // Smaller frost-shattered rocks also break the contour of the alpine stream.
 for(let i=0;i<(lite?420:880);i++){
   const x=range(137,837),z=range(-1774,-1430);
   const y=height(x,z),r=range(1.5,12.4);
   if(y<440||y>758||top(x,z)>y||Math.abs(x-304)<25&&z>-1480)continue;
   if(Math.max(Math.abs(height(x+5,z)-y),Math.abs(height(x-5,z)-y),Math.abs(height(x,z+5)-y),Math.abs(height(x,z-5)-y))>12)continue;
   crag(x,y-r*1.48,z,r,r*range(1.7,2.62),r*1.13,.24);
 }
 for(let j=0;j<1500;j++){
   const x=range(38,665),z=range(-1413,-1050),y=height(x,z);
   if(y<302||y>447||top(x,z)>y||Math.abs(x-620)<70&&z>-1112)continue;
   if(Math.abs(height(x+3,z)-y)+Math.abs(height(x,z+3)-y)<5)pine(x,y,z,range(6,23));
 }
 yield [];
 // Granite ledges and talus emerging from the eastern ridge. Contour
 // queries keep the exposed blocks rooted on steep ground. Include
 // little clumps of pines on the shelves between the fracture faces.
 for(let j=0;j<(lite?1667:3331);j++){
    const x=range(1028,1989),z=range(-887,420);
    const y=height(x,z);
    if(y<137||y>489||x<1280&&z> -271)continue;
    if(x<1371&&top(x,z)>y)continue;
    const u=height(x+8.297,z)-height(x-8.297,z);
    const v=height(x,z+8.297)-height(x,z-8.297);
    const slope=Math.hypot(u,v)/16.594;
    if(slope<.812){
       if(rand()<.461&&y<304)for(let i=0;i<4;i++){
         const a=x+range(-8,8),b=z+range(-8,8);pine(a,height(a,b),b,range(4.73,15.28));
       }
       continue;
    }
    const r=range(2.773,8.612),h=Math.min(slope,2.89)*r*range(1.39,2.41);
    // These shelves belong to the same bed as the Mirror Cascade.
    // The coastal stone mix made full-sun facets look like cut ochre.
    crag(x,y-h*.549,z,r,h,r*range(.517,1.663),-1);
 }
 yield [];
 // Restoring the shore seed keeps existing skerries and swim
 // corridors fixed through changes on the separate eastern ridge.
 seed=lite?1832807608:3014838651;
 // The headland below the mainland landfall and the footing of
 // the sea arch. Keep the full width of the walking surface clear.
 for(let i=0;i<284;i++){
    const x=850+(rand()>.5?1:-1)*range(11.43,69.42);
    const z=range(710.,747.62),y=height(x,z);
    const d=Math.abs(x-850);
    if(y<-2.87)continue;
    const r=range(1.072,5.189);
    const h=range(1.426,2.71)*r;
    const crest=Math.min(11.956,y+h*.53+range(.004,.733));
    crag(x,crest-h,z,r,h,r*range(.841,1.629),.236);
 }
 const ledges=[];
 // Shore outcrops and skerries around Kaya. Keep the bridge landing
 // and all three walks free of rocks at both terrain resolutions.
 for(let i=0;i<(lite?1620:3145);i++){
    const a=i*2.399,d=range(17.,147.);
    const x=i%3?range(773.,1361.):1010+d*sin(a);
    const z=i%3?range(1047.,1581.):1360+d*cos(a);
    const y=height(x,z),shore=y<5;
    if(y< -4.34||y>32.983||W.kayaWalk(x,z)<6.127||Math.abs(x-1190)<10.83&&z>1435)continue;
    if(x>1069&&x<1151&&z>1198&&z<1264||x>1146&&x<1234&&z>1373&&z<1454)continue;
    const radius=Math.hypot(x-1010,z-1360);
    if(radius<17.385||z<1126&&Math.abs(x-918)<21.04)continue;
    const slope=Math.hypot(y-height(x+5,z),y-height(x,z+5));
    if(slope<1.14&&!shore||rand()<.364&&!shore)continue;
    const s=range(.761,shore?5.84:4.4);
    const h=s*range(1.42,3.41);
    // Keep the 114 shape samples per small skerry in the coast seed
    // sequence even when separate dry strata replace a landward group.
    const depth=s*range(.644,1.261);
    if(!shore){
       for(let j=0;j<114;j++)rand();
       if(radius>=25.9+s)ledges.push([x,z,s]);
       continue;
    }
    const start=vertices.length,head=indices.length;
    crag(x,y-h*.681,z,s,h,depth,-1.446);
    if(radius<25.9+s){vertices.length=start;indices.length=head}
 }
 yield [];
 // Rock sills interrupt the sheet along the crown and fan into spray
 // ledges lower down. Anchor every outer group to the existing gorge.
 function shoulder(crest,foot,scale){
   const [cx,h,z]=crest;
   const dz=foot[2]-z,drop=h-foot[1];
   const shelves=[[-34,-4,5.1,9.74,11.844],[-28,1,3.3,5.44,5.61],[-18,-6,.43,3.31,3.47],
     [-9.2,-1.04,1.196,1.897,2.16],[15.612,-1.89,1.34,2.72,2.214],
     [27.12,3.174,3.11,5.711,6.281],[36.13,8.253,7.414,10.161,11.414]];
   for(const [x,b,up,w,d] of shelves){
     const y0=h+up-2.14*w;
     const root=Math.max(0,b+d*scale*1.26+3.74);
     crag(cx+scale*x,y0,z+b,w*scale,h+up-y0,d*scale,.96,false,root);
     for(let j=0;j<4;j++){
        const r=range(.71,1.38)*scale;
        crag(cx+x*scale+range(-w,w)*.9*scale,h+up-1.897*r-.28*w,z+b+range(-d,d)*.915,r,2.191*r,r*1.12,1.,false);
     }
   }
   for(const s of [-1,1]){
     for(let i=0;i<6;i++){
       const f=.119+i*.137+range(-.033,.036);
       const step=Math.sqrt(f);
       const x=cx+s*(30.224-8.2*step+range(-2.312,5.11))*scale;
       const y=h-drop*f;
       const shelf=range(7.3,16.111);
       const near=z+dz*step-6.416;
       const behind=near-z+10.31;
       crag(x+s*8*scale,y-shelf*1.473,near-13.86,12.848*scale,1.573*shelf,16.142,.874,false,behind*.731);
       crag(x,y-.451*shelf,near,range(3.11,7.121)*scale,.697*shelf,8.659,.946,false,behind);
     }
   }
 }
 const fall=EV.geography.waterEdges.find(e=>e.id==='great-cataract').points;
 shoulder(...fall,1.);
 shoulder(...EV.headwaters.falls,.682);


 // The outcrops on both gorges follow the same folded strata. The coarse
 // and fine meshes sample the same clefts, ledges and erosion patterns.
 const {abs,max,min,round,floor,hypot}=Math;
 const fade=(a,b,v)=>{const f=clamp((v-a)/(b-a),0,1);return f*f*(3-2*f)};
 function hash(n){
    n=Math.imul(n^(n>>>16),0x7feb352d);
    n=Math.imul(n^(n>>>15),0x846ca68b);
    return ((n^(n>>>16))>>>0)/2147483648-1;
 }
 function noise(a,b){
    const u=floor(a),v=floor(b),q=u+46589*v;
    const x=(a-u)**2*(3-2*(a-u)),y=(b-v)**2*(3-2*(b-v));
    return mix(mix(hash(q),hash(q+1),x),mix(hash(q+46589),hash(q+46590),x),y);
 }
 // Offset joints divide the exposed rock into tilted plates. Distance
 // to the two closest centres gives the narrow chips between faces.
 function fault(u,v){
    const a=floor(u),b=floor(v);
    let far=8,near=8,q=0,x=0,y=0;
    for(let j=b-1;j<=b+1;j++)for(let i=a-1;i<=a+1;i++){
       const c=i+33151*j;
       const dx=u-i-.5-.417*hash(c),dy=v-j-.5-.433*hash(c+17836);
       const d=dx*dx+dy*dy;
       if(d<near){far=near;near=d;q=c;x=dx;y=dy}
       else if(d<far)far=d;
    }
    const split=1.-fade(.011,.193,far-near);
    const dip=hash(q+8213)*(.67+.8*x)+hash(q-481)*(.18+.581*y);
    return [dip,split];
 }
 function grow(x,y,z,h,k){
    if(reserved(x,z,h*.79)||y<height(x,z)-.41*h||y<height(x,z,true)+.7)return;
    const family=rand()*.91+.025;
    if(k===0&&z< -659&&x<869&&h>8.16){
       // A few old leaders rise above the even-aged second growth.
       // Sheltered benches carry a taller stand than exposed rock.
       // Keep the original occupied points, soil contact and seed stream.
       const shelf=fade(176,297,y)*fade(524,403,y);
       const lee=noise(x*.023-z*.012,z*.027+y*.016);
       const damp=noise(x*.052+y*.008,z*.068);
       const grove=fade(-.59,.576,lee+.358*damp);
       const old=fade(.49,.938,family)*fade(8,21,h);
       const rise=(.031+.369*grove+.449*old)*(.49+.51*shelf);
       const size=min(40.4,h*(1.+rise*fade(8.16,16,h)));
       if(!reserved(x,z,size*.79)&&!W.ridgeRoute?.().close(x,z,size))h=size;
    }
    plantings.push([x,y-h*(k===0?.084:.204),z,h,k,family]);
 }

 // Build a connected skin. Shared vertices keep fractures closed on
 // tight turns. Light and planting density follow each real facet.
 function sheet(cols,rows,point,reverse,plant){
    const first=vertices.length/8,n=cols+1,grid=new Int32Array(n*(rows+1));
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
       const u=(i+(i&&i<cols?range(-.197,.197):0))/cols;
       const v=(j+(j&&j<rows?range(-.164,.164):0))/rows;
       const p=point(u,v);
       if(!p){grid[j*n+i]=-1;continue}
       grid[j*n+i]=vertices.length/8;
       const [x,y,z,light,water]=p;
       vertices.push(x,y,z,0,0,0,light,-1-water);
    }
    const v=vertices;
    function face(a,b,c){
       if(reverse){let t=b;b=c;c=t}
       indices.push(a,b,c);
       a*=8;b*=8;c*=8;
       const dx=v[b]-v[a],dy=v[b+1]-v[a+1],dz=v[b+2]-v[a+2];
       const ux=v[c]-v[a],uy=v[c+1]-v[a+1],uz=v[c+2]-v[a+2];
       const nx=dy*uz-dz*uy,ny=dz*ux-dx*uz,nz=dx*uy-dy*ux;
       for(const p of [a,b,c]){v[p+3]+=nx;v[p+4]+=ny;v[p+5]+=nz}
       if(ny<=0||ny*ny<(nx*nx+nz*nz)*.365)return;
       const s=rand(),t=rand()*(1-s);
       plant(v[a]+s*dx+t*ux,v[a+1]+s*dy+t*uy,v[a+2]+s*dz+t*uz,ny*.5);
    }
    function length(a,b){
       a*=8;b*=8;
       return (v[a]-v[b])**2+(v[a+1]-v[b+1])**2+(v[a+2]-v[b+2])**2;
    }
    for(let j=0;j<rows*n;j+=n)for(let i=j;i<j+cols;i++){
       const a=grid[i],b=grid[i+n],c=grid[i+n+1],d=grid[i+1];
       if(min(a,b,c,d)<0)continue;
       if(length(a,c)<length(d,b)){
          face(a,b,c);face(a,c,d);
       }else{
          face(a,b,d);face(d,b,c);
       }
    }
    for(let p=first*8;p<v.length;p+=8){
       const d=hypot(v[p+3],v[p+4],v[p+5]);
       if(d>.00001){v[p+3]/=d;v[p+4]/=d;v[p+5]/=d}
       else v[p+4]=1;
    }
 }

 // Survey sections run away from each lip. Each contains distance,
 // crest height and forward reach, then foot height and forward reach.
 // The outer banks differ in length, pitch and amount of erosion.
 const gorge=[
   [[29,301,-1,103,43],[49,304,9,102,52],[87,323,25,105,68],[116,316,8,112,56],
    [151,328,16,117,76],[200,347,39,128,102],[249,324,43,130,115],
    [285,328,16,135,94],[332,341,29,147,105],[375,321,7,155,81],[442,273,-6,150,71]],
   [[29,301,-1,103,42],[54,312,9,104,54],[82,325,32,108,78],[121,317,19,111,67],
    [148,335,33,120,97],[174,327,17,132,79],[203,308,5,172,88],
    [238,319,24,178,105],[272,301,15,197,87],[309,310,6,217,66]],
   [[20,472,0,284,64],[42,476,18,282,79],[68,482,27,284,91],[95,483,5,274,81],
    [127,495,21,281,98],[164,527,12,285,89],[201,631,9,284,94],[246,677,2,321,81]],
   [[20,473,0,284,64],[42,479,9,284,81],[63,487,28,285,93],[103,491,5,288,76],
    [131,508,13,284,96],[172,517,42,281,123],[196,512,27,282,117],
    [229,524,22,295,105],[267,558,6,346,88]]
 ];
 const rim=[];
 function escarpment(origin,sign,sections,upper,east=false){
    const [ox,h,oz]=origin;
    const lo=sections[0][0],hi=sections[sections.length-1][0];
    const offset=upper?190.7:0;
    function point(u,v){
       const d=mix(lo,hi,u),t=clamp((v-.152)/.848,0,1);
       const back=max(0,1.-v/.152);
       let k=1;
       while(k<sections.length-1&&sections[k][0]<d)k++;
       const a=sections[k-1],b=sections[k];
       const read=i=>mix(a[i],b[i],(d-a[0])/(b[0]-a[0]));
       const H=read(1)-read(3),depth=H*t;
       const open=fade(lo,lo+21,d),end=fade(hi-48,hi,d);
       const free=open*(1-end);
       // Two joint sets intersect. One leans with the rock mass and
       // cuts deep gullies. The other produces shorter broken shelves.
       const q=ox+sign*d+offset;
       const shear=(.091*sign+.166*noise(q/93,3.63))*depth+.031*depth*sin(depth*.039+q*.033);
       const x=ox+sign*d+shear*free;
       const s=q+.076*depth+9.7*noise(q*.016,depth*.012);
       const bed=depth-.227*q+7.15*noise(q*.017,depth*.026);
       const [plate,crack]=fault(s*.0493,(bed+q*.316)*.0176);
       const gash=1-fade(.014,.179,abs(noise(s*.054,depth*.0086)));
       const ledge=noise(q*.014,bed*.047);
       const step=fade(-.195,.176,ledge)-.5;
       const split=1-fade(.026,.164,abs(ledge));
       const flint=noise(s*.133,bed*.108),grain=noise(q*.317,depth*.249);
       const arch=11*noise(q*.023,depth*.017)+4.52*noise(s*.069,depth*.033);
       const wear=(arch+6.66*plate-5.62*crack-7.69*gash+5.57*step+1.64*flint+.92*grain)*(.17+.83*open);
       const rise=free*(9.28*noise(q*.028,4.11)+4.3*noise(s*.099,.11));
       const flex=sin(PI*t);
       const z=oz+mix(read(2),read(4),.74*t+.26*t*t)+wear-46*back-24*end+
         free*(upper?10.3+10.69*flex:3.1+2.84*flex);
       const y=mix(read(1)+rise,read(3),t)-8.6*back+
         (1.67*step+1.11*flint+.56*grain+flex*(2.86*noise(s*.062,bed*.021)+5.16*noise(s*.019,bed*.043)))*open;
       const sleep=max(1.-fade(lo,lo+6,d),fade(.91,1.,t),fade(.51,1.,back),end);
       const ground=east?height(z,-x):height(x,z);
       const cap=mix(y,min(y,ground-17.4),sleep);
       const light=(.957+.087*flint+.084*plate+.103*noise(q*.036,bed*.035))*(1-.32*gash-.16*split-.21*crack);
       return east?[z,cap,-x,light,1.-fade(lo,lo+91,d)]:[x,cap,z,light,1.-fade(lo,lo+105,d)];
    }
    function saplings(x,y,z,area){
       if(y<h-158||y>528||abs((east?-z:x)-ox)<lo+6)return;
       if(!east&&y>h-18&&x<526)rim.push(x,y,z,area,h);
       const patch=fade(-.51,.364,noise(x*.033+z*.012,z*.043)+.24*noise(x*.091,y*.114));
       if(rand()>area*patch*(lite?.054:.07))return;
       const tree=rand()<.61;
       const size=tree?range(7.1,22.7):range(2.36,9.38);
       grow(x,y,z,size*(y<h-31?.65:1),tree?0:rand()<.35?1:4);
    }
    sheet(round((hi-lo)/(lite?3.52:1.914)),lite?56:99,point,sign<0,saplings);
 }
 for(let i=0;i<4;i++){
    escarpment(i<2?fall[0]:EV.headwaters.falls[0],i%2?1:-1,gorge[i],i>=2);
    yield [];
 }

 // From below the waterfall, the sides of the channel are wet, carved
 // returns of the gorge. Wrap them behind the flying water and close the
 // backs of the separate, overhanging sills. Fade below the bed at both ends.
 const nextRidge=seed;
 seed=113101;
 function chute([lip,foot],s,scale,east=false){
   const [cx,h,z]=lip,H=h-foot[1],length=foot[2]-z;
   function point(u,t){
     const depth=t*(H+17),age=Math.sqrt(t),top=fade(0,.082,t);
     const rib=23.-7.7*age+33.1*u;
     const x=cx+s*(rib+1.68*noise(rib*.142,t*8))*scale;
     const [slab,split]=fault((x+depth*.059)*.094,depth*.029);
     const out=noise(x*.281,t*14.)+.56*noise(x*.47,t*30.);
     const ridge=noise(x*.163+depth*.013,t*4.17);
     const grain=4.47*slab-2.33*split+1.68*out+2.47*ridge;
     const core=fade(.025,.39,u)*(1.-fade(.637,1.,u));
     const cut=15.76*core+(grain-2.8)*scale-14.7*(1.-core);
     const dz=length*age+cut-24.32*(1.-top)-21.55*fade(.79,1.,t);
     const y=h-depth+1.567*out+2.76*slab-1.75-3.16*split;
     const value=.829+.068*ridge+.069*slab-.124*split;
     return east?[z+dz,y,-x,value,.73+.265*(1.-u)]:[x,y,z+dz,value,.73+.265*(1.-u)];
   }
   sheet(lite?11:18,lite?39:65,point,s<0,()=>{});
 }
 for(const side of [-1,1]){
    chute(fall,side,1.);
    chute(EV.headwaters.falls,side,.682);
 }
 seed=nextRidge;

 // Carry the deep joints up both sides of the reservoir. The outer
 // lip tapers back below the measured terrain, as do the edges at the
 // spring, the lake shore, the two public gardens and the snow line.
 function ridge(u,v){
    const x=-375+1284*u,z=-1604+666*v,h=height(x,z);
    if(h<297||h>755||top(x,z)>h||reserved(x,z,9))return;
    const dx=height(x+9,z)-height(x-9,z),dz=height(x,z+9)-height(x,z-9);
    const slope=hypot(dx,dz)/18;
    if(slope<.104)return;
    const river=z>lip?abs(x-sourceX):streamDistance(x,z)[0];
    const spire=max(abs(x-620)-69,-1142-z);
    if(river<16||spire<0)return;
    const coverage=min(fade(0,.067,min(u,v,1-u,1-v)),fade(299,321,h),
       fade(.147,.59,slope),fade(743,651,h),fade(16,37,river),fade(0,45,spire));
    const k=x*.877-z*.492+h*.153+14.36*noise(x*.014,z*.016);
    const bed=h*.881+z*.356+x*.137;
    const [plate,seam]=fault(k*.037,bed*.021);
    const belt=noise(k*.015,bed*.018),shale=noise(k*.084,bed*.053);
    const joint=1.-fade(.014,.238,abs(noise(k*.053,bed*.011)));
    const weight=9.67+5.88*belt+4.86*plate+1.66*shale-3.62*seam-4.43*joint;
    const lift=(.731+.744*min(slope,3.65))*max(1.43,weight);
    const edge=reserved(x,z,24)?0:reserved(x,z,31)?.45:coverage;
    const y=h+mix(-7.67,lift,min(edge,coverage));
    const tone=(.816+.113*belt+.119*plate+.079*shale)*(1.-.143*seam-.217*joint);
    return [x,y,z,tone,.086];
 }
 function firs(x,y,z,area){
    if(y>534||y<316)return;
    const patch=fade(-.43,.526,noise(x*.022,z*.031)+.34*noise(x*.107,z*.078));
    if(rand()>area*patch*fade(534,411,y)*(lite?.019:.028))return;
    const tall=rand()<.849;
    grow(x,y,z,tall?range(8.4,21.7):range(3.73,9.96),tall?0:1);
 }
 sheet(lite?211:362,lite?119:206,ridge,false,firs);
 yield [];

 // The spur rises in three steps beneath the actual parapets. Let the
 // upper ledges of schist give way to soil in the sheltered courts.
 const lowerLeft=z=>592+4*fade(-887,-902,z);
 const lowerRight=z=>630+22*clamp((-864.5-z)/31.5,0,1);
 const middleLeft=z=>596-8.6*fade(-906,-919,z)-2.7*fade(-919,-938,z);
 function crown(u,v){
    const x=481+243*u,z=-983+205*v,land=height(x,z);
    const lobe=noise((x+.31*z)*.049,z*.039);
    const shale=noise(x*.124,(z-.42*x)*.151);
    const joint=1-fade(.011,.274,abs(noise((x+.37*z)*.064,z*.027)));
    const fault=noise(x*.046,(z-.153*x)*.121);
    const step=fade(-.27,.21,fault)-.5;
    const rock=3.89*lobe+1.796*shale+3.1*step-3.79*joint;
    const d0=max(580-x,x-660,z+937);
    const d1=max(middleLeft(z)-x,x-658,z+896.2,-934-z);
    const d2=max(lowerLeft(z)-x,x-lowerRight(z),z+864.5,-897-z);
    const mass=land+3.07+1.385*rock;
    const ledge=(d,span,up)=>mix(mass,up+.7*rock,1.-fade(.7,span,d));
    let y=max(mass,ledge(d0,17,321.4),ledge(d1,24,303.6),ledge(d2,26,283.7));
    if(d0<1.7)y=min(y,327.);
    if(d1<.86)y=z< -907?min(307.87,max(y,306.17+rock*.436)):min(y,306.8);
    if(d2<1.2)y=z< -875?min(288.95,max(y,287.63+rock*.516)):min(y,288.3);
    y=mix(land-6,y,fade(0,.097,min(u,1-u,v,1-v)));
    if(land<height(x,z,true))y=land-3;
    return [x,y,z,(.941+.107*lobe+.094*shale)*(1-.257*joint),.046];
 }
 function pockets(x,y,z,area){
    const inner=x>middleLeft(z)&&x<658&&z> -933&&z< -896;
    const low=x>lowerLeft(z)&&x<lowerRight(z)&&z> -897&&z< -864;
    if(x>574&&x<666&&z< -930)return;
    if(inner||low){
       // Leave both approaches, the landings and the open doors clear.
       if(z< -928||z> -908&&z< -894||z> -876||rand()>area*.267)return;
       const h=rand()<.131?range(4.38,7.91):range(1.746,4.66);
       if(inner&&abs(x-620)<10.24+h*.54||low&&abs(x-(620-.786*(z+896.624)))<8.01+h*.73)return;
       if(x>654||inner&&x<middleLeft(z)+2||low&&(x<595||x>lowerRight(z)-2.6))return;
       grow(x,y,z,h,h>4.67?0:4);
       return;
    }
    const shrubs=noise(x*.068,z*.058)+noise(x*.117,z*.155)*.39;
    const density=fade(-.366,.316,shrubs);
    if(rand()>area*density*(lite?.047:.071))return;
    const high=rand()<.31&&abs(x-620)>46;
    const h=high?range(7,17.74):range(2.186,6.647);
    if(z< -857&&z> -934&&x>581-h*.53&&x<661+h*.53)return;
    if(z< -850&&abs(x-620)<45&&y+h>285)return;
    grow(x,y,z,h,high?0:rand()>.243?4:1);
 }
 sheet(lite?103:178,lite?88:154,crown,false,pockets);
 yield [];

 // Short tilted slabs follow contours beyond the two walls. Their
 // downhill toes are buried separately, even on very steep ground.
 const outline=[[-1,-.131],[-.674,-.82],[-.19,-.976],[.691,-.733],
   [1,.114],[.576,.93],[-.601,.828]];
 function slab(x,z,r,garden=false,coast=false){
    if(reserved(x,z,1.94*r))return;
    const y=height(x,z);
    if(top(x,z)>y)return;
    const a=height(x+5,z)-height(x-5,z),b=height(x,z+5)-height(x,z-5);
    const slope=hypot(a,b)*.1;
    if(!garden&&(slope<.551||slope>2.86))return;
    const angle=Math.atan2(b,a)+range(-.336,.329);
    const U=cos(angle),V=sin(angle);
    const d=r*range(.317,.758),rise=r*range(.303,.711);
    const dip=range(-.214,.281),value=range(.776,1.061);
    const first=vertices.length/8,sides=outline.length;
    for(let i=0;i<sides;i++){
       const [p,q]=outline[i];
       const u=p*range(.849,1.087)*r,w=q*range(.817,1.127)*d;
       const fracture=range(.617,.93);
       for(let n=0;n<4;n++){
          const f=n===3?fracture*(coast?.733:1.):n===2?(coast?.844:1.):range(.986,1.195);
          const m=u*f+.036*r*n,l=w*f+.067*d*n;
          const xx=x+m*V+l*U,zz=z-m*U+l*V;
          const floor=height(xx,zz);
          if(floor<height(xx,zz,true)){vertices.length=first*8;return}
          const y0=min(floor-3,y-.72*r);
          const h=y+rise+dip*m+.25*l;
          const yy=n===0?y0:n===1?mix(y0,h,range(.444,.683)):n===2?h-rise*range(.242,.576):h+range(-.047,.049)*r;
          const normal=unit([p*V+q*U,n===3?2.241:.177,q*V-p*U]);
          if(coast){
             const surface=W.surveyPair(field,xx,zz)[0];
             const top=y+.624*rise+dip*m+.34*l+.083*r*cos(p*4.+q*7.);
             const crest=n===3?top+yy-h:n===2?top-.41*(h-yy):n===1?min(top-.267*r,mix(surface-.131*r,top,.26)):min(y0,surface-1.);
             const shade=clamp(.66+.59*(crest-surface)/r,.51,1.02);
             vertices.push(xx,crest,zz,...normal,value*(.693+.108*n)*shade,-1.067);
          }else vertices.push(xx,yy,zz,...normal,value*(.692+.102*n),-1.067);
       }
    }
    const cap=vertices.length/8;
    vertices.push(x,y+rise*(coast?.787:1.),z,-.232*U,.9727,-.232*V,value,-1.067);
    for(let i=0;i<sides;i++){
       const a=first+4*i,b=first+4*((i+1)%sides);
       for(let n=0;n<3;n++)indices.push(a+n,a+n+1,b+n,b+n,a+n+1,b+n+1);
       indices.push(cap,b+3,a+3);
    }
    if(!coast&&y<487&&rand()<.539)grow(x,y+rise,z,range(3.23,9.235),rand()<.71?0:4);
 }
 for(let j=0;j<(lite?1252:2423);j++){
    const x=range(-375,855),z=range(-1277,-664),y=height(x,z);
    if(y<122||y>473||height(x,z,true)>y)continue;
    if(z< -1379&&x>233&&x<415||z< -1250&&abs(x-304)<224)continue;
    if(abs(x-250)<165&&abs(z+897)<103||x>521&&x<709&&z< -807&&z> -1135)continue;
    if(z> -970&&z< -839&&x> -160&&x<496)continue;
    const fold=noise(x*.013+z*.008,z*.012);
    if(fold< -.3)continue;
    const extent=range(3.8,12.92);
    slab(x,z,extent);
    if(fold>.132)slab(x+range(-1.,1.)*extent,z+range(-1.,1.)*extent,extent*range(.25,.621));
 }
 for(let i=0;i<(lite?156:333);i++){
    const x=range(491,717),z=range(-973,-793);
    if(x>552&&x<687&&z< -843)continue;
    if(height(x,z)<136||noise(x*.027,z*.039) < -.164)continue;
    slab(x,z,range(2.18,10.66),true);
 }
 // Fir and spruce grow together on sheltered upper shelves. Seed the
 // understory separately so neither the cliff nor the paths move.
 seed=297734;
 for(let i=0;i<rim.length;i+=5){
    const x=rim[i],y=rim[i+1],z=rim[i+2],area=rim[i+3],h=rim[i+4];
    const grove=fade(-.76,.337,noise(x*.031,z*.018)+.2*noise(x*.17,y*.07));
    if(rand()>area*grove*.061||y>h+46)continue;
    const size=range(9.5,26.3)*(.897+.241*grove)*(h>400?.724:1);
    grow(x,y,z,size,0);
 }
 // A taller, less uniform belt follows the cool north side of the pool.
 // Exclude the watercourse, the garden views and the cathedral approach.
 seed=112541;
 for(let j=0;j<8700;j++){
    const x=range(-252,451),z=range(-1026,-473);
    if(abs(x-250)<48&&z< -793||x>337&&z< -963)continue;
    const y=height(x,z);
    if(y<121||y>358||y<height(x,z,true)+1.24)continue;
    const bank=1-fade(-747,-499,z),scarp=fade(246,291,y);
    const clump=.394*noise(x*.041,z*.037)+.69*noise(x*.0123,z*.0167);
    const stand=fade(-.581,.311,clump+.32*bank+.21*scarp);
    if(rand()>stand*(.324+.51*bank+.201*scarp))continue;
    const slope=hypot(height(x+3,z)-height(x-3,z),height(x,z+3)-height(x,z-3))/6;
    if(slope>1.041)continue;
    const size=range(10,25)*(.72+.62*stand)*(.873+.213*scarp)*(1.-.336*slope);
    grow(x,y,z,size,0);
 }
 // Sheltered shelves around the high lake collect shallow pockets
 // of soil. Keep the spruce above the wet edge and below the masonry.
 seed=39928;
 for(let j=0;j<8300;j++){
    const x=range(4,655),z=range(-1415,-926);
    if(x>531&&z> -1085||abs(x-304)<55&&z< -1274)continue;
    const y=height(x,z),level=height(x,z,true);
    if(y<301.4||y>403||y-level<1.36||level<279||level>312)continue;
    const grade=hypot(height(x+4,z)-height(x-4,z),height(x,z+4)-height(x,z-4))/8;
    if(grade>1.231)continue;
    const belt=noise(.024*x,.019*z)+.384*noise(.063*x,.087*z);
    const density=fade(-.46,.531,belt)*(1.-fade(354,403,y))*(1.-.38*grade);
    if(rand()>density*.87)continue;
    const high=rand()<.791;
    const size=high?range(9.6,24.6):range(3.2,9.5);
    grow(x,y,z,size*(.79+.323*density),high?0:4);
    if(!high&&y<326){
       const a=x+range(-5,6),b=z+range(-7,5);
       grow(a,height(a,b),b,range(1.6,5.3),4);
    }
 }
 yield [];
 // Rock spurs on the hanging valley straddle the two smaller flumes.
 // Bury their feet inside the bank at the base of the wall.
 seed=901712018;
 const twin=EV.headwaters.mirrorInlet.falls;
 shoulder(...twin,.461);
 const [ox,brink,oz]=twin[0],bottom=twin[1][1];
 crag(ox+.44,brink-26.1,oz+1.51,2.75,28.15,6.36,.974,false);
 // Offset the western and eastern shoulders. Run the broken schist
 // into the older ridge on all sides so the face holds from above.
 escarpment(twin[0],-1,[
   [12.8,180,1,58,40],[26,195,8,57,46],[43,231,15,68,65],
   [63,248,25,69,68],[99,264,9,74,54],[133,236,14,70,69],
   [157,226,-11,78,53],[183,192,-5,76,58],[220,161,-22,84,23]
 ],false);
 yield [];
 escarpment(twin[0],1,[
   [12.8,179,-1,55,39],[28,191,4,60,49],[59,239,10,65,66],
   [91,224,3,63,54],[120,237,6,74,63],[151,216,-19,79,47],
   [182,183,-28,86,38],[206,164,-43,84,19]
 ],false);
 yield [];
 // Rockfall along the base, close to ground level. Cluster dry
 // stones under the ledges and darken the ones in the splash zone.
 for(let i=0;i<(lite?243:446);i++){
   const dx=range(11.94,146.)*(i&1?1:-1);
   const x=ox+dx,z=oz+range(44.,81.)+7.5*sin(.113*x);
   const y=height(x,z);
   if(y<bottom-2.8||y>bottom+67)continue;
   const w=range(.792,5.914);
   crag(x,y-1.531*w,z,w,w*range(1.95,3.175),w*1.12,-1.-.86*fade(59,11,abs(dx)),false);
 }
 yield [];
 // West Falls faces east. Work across the sill in -Z and rotate
 // the connected cliff skin and spray channel back into world space.
 seed=101125;
 const west=EV.headwaters.westernBranch.falls.map(([x,y,z])=>[-z,y,x]);
 for(const s of [-1,1])chute(west,s,.776,true);
 escarpment(west[0],-1,[
   [22,249,0,48,62],[38,257,12,42,71],[55,265,24,56,79],
   [78,273,28,59,91],[99,266,17,59,110],[134,249,1,73,96],
   [161,240,-11,91,64],[177,204,-36,123,36]
 ],true,true);
 yield [];
 escarpment(west[0],1,[
   [22,248,-1,49,62],[32,253,3,45,66],[53,269,24,51,92],
   [81,261,16,60,88],[99,252,23,78,113],[134,237,11,75,105],
   [155,243,15,89,77],[178,217,-16,95,55],[222,161,-27,109,31]
 ],true,true);
 // Break the rim with schist outcrops and wet boulders on the water's edge.
 for(const sign of [-1,1]){
   for(let j=0;j<5;j++){
     const u=j*3.1+19.,r=range(1.92,4.35);
     crag(-1167.+range(-5,5),225.,392+u*sign,6.,range(22.4,29.6),r,.893,false);
   }
 }
 for(let i=0;i<(lite?278:569);i++){
   const z=range(170.,928.),x=range(z<500?-1216.:-1015.,-860.);
   const y=height(x,z),level=height(x,z,true);
   if(y<level-.63||y>level+2.4||y>233||reserved(x,z,12))continue;
   const w=range(.581,2.442);
   crag(x,y-w*1.21,z,w,w*range(1.619,2.871),w*1.267,-1.-.622*fade(3,0,abs(y-level)),false);
 }
 yield [];
 // Split the exposed face into shelves that share a strike with the
 // bedrock. Keep every toe above the shoreline and away from the route.
 seed=312924;
 for(let j=0;j<(lite?163:318);j++){
    const east=j%4===0;
    const x=east?range(1319,1462):j%4===1?range(772,965):range(1246,1402);
    const z=east?range(-37,183):range(-208,-85);
    const y=height(x,z);
    if(y<82||y>241||z>142)continue;
    const g=noise(x*.0249,z*.029)+.19*noise(x*.113,z*.024);
    if(g<-.042)continue;
    const r=range(3.17,10.68)*(.809+.326*g);
    slab(x,z,r);
    if(g>.136)slab(x+range(-.862,.817)*r,z+range(-.636,.551)*r,r*range(.319,.728));
 }
 yield [];
 // The island cap is cut by seams that run along the contours. Break
 // up the exposed faces with bedded fragments, keeping the tide line,
 // paths, portico approach and memorial garden clear on both grids.
 seed=67533450;
 function shelf(x,z,r){
    const margin=2.04*r;
    if(W.kayaWalk(x,z)<5.41+margin||W.onKayaLanding(x,z,margin))return;
    if(hypot(x-1010,z-1360)<23.46+margin||hypot(x-1110,z-1230)<22.85+margin)return;
    if(abs(x-1190)<41.23+margin&&abs(z-1411)<39.+margin||abs(x-1190)<9.+margin&&z>1435)return;
    const y=height(x,z);
    if(y<5.1+margin*.41||y>36.5||height(x,z,true)+margin>y)return;
    slab(x,z,r,true,true);
 }
 for(const [x,z,r] of ledges){
    const dx=height(x+3,z)-height(x-3,z),dz=height(x,z+3)-height(x,z-3);
    const phase=Math.atan2(dz,dx)+range(-.34,.34);
    const shoulder=range(.68,1.22)*r;
    shelf(x,z,r*1.51);
    for(let j=0;j<(lite?2:4);j++){
       const a=phase+(j%2?-1.:1.)*range(1.22,2.641);
       const k=.75+range(-.392,.386);
       const size=shoulder*(j===0?1.157:j<2?.626:.357)*range(.689,1.277);
       const u=k*r+size*.468;
       shelf(x+u*cos(a),z+u*sin(a),size);
    }
 }
 // The high breaks beneath the two crowns stay visible on approach.
 for(const [cx,cz,radius] of [[1010,1360,69],[1110,1230,62],[1190,1411,76]]){
    for(let j=0;j<(lite?351:631);j++){
       const a=j*2.399,d=range(26,radius),x=cx+d*cos(a),z=cz+d*sin(a);
       const dx=height(x+4,z)-height(x-4,z),dz=height(x,z+4)-height(x,z-4);
       const grade=hypot(dx,dz)*.125;
       if(grade<.184)continue;
       const rock=noise(.064*x,.047*z)+.366*noise(.127*x,.214*z);
       if(rock+.693*grade<.495)continue;
       const r=range(1.451,5.25)*clamp(grade*1.314,.639,1.36);
       shelf(x,z,r);
       if(j%3===0)shelf(x+range(-r,r),z+range(-r,r),r*.491);
    }
 }
 const walls=[cliffMesh(new Float32Array(vertices),indices)];
 if(field.crag)walls.push(crags(field,lite));
 return walls;
}
const vs=`layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 tint;
out vec3 world;
out vec3 radial;
out vec2 info;
void main(){
 world=position;
 radial=normal;
 info=tint;
 gl_Position=projectPoint(position);
}`;
const fs=`in vec3 world;
in vec3 radial;
in vec2 info;
out vec4 result;
vec3 triplanar(sampler2D source,vec3 c,vec3 w){
 return texture(source,c.xy).rgb*w.z+texture(source,c.zy).rgb*w.x+texture(source,c.xz).rgb*w.y;
}
void main(){
 vec3 rough=normalize(cross(dFdx(world),dFdy(world)));
 // Negative moisture selects the upland gneiss. Its layers continue
 // across the faces in world space, including separate pieces of talus.
 if(info.y<-.5){
   vec3 axis=normalize(radial);
   if(dot(axis,rough)<0.)axis=-axis;
   vec3 n=normalize(mix(axis,rough,.412));
   if(dot(n,world-eye)>0.)n=-n;
   vec3 w=n*n;w*=w;
   w/=max(.01,dot(w,vec3(1)));
   vec3 q=world+vec3(.116*world.y,.205*world.x-.143*world.z,-.093*world.y);
   vec2 bed=vec2(q.y,.735*world.x+.48*world.z);
   vec3 oxide=texture(rockTex,bed*.0086).rgb;
   vec3 grains=triplanar(rockTex,q*.037,w);
   vec3 joints=triplanar(wallTex,vec3(q.x,-world.y,q.z)*vec3(.0137,.0093,.0143)+.137*oxide.g+.026*grains.g,w);
   vec3 flaws=triplanar(stoneNormalTex,q*.073+.014*joints.r,w);
   vec3 dust=triplanar(rockTex,q*.161+.079*joints.g,w);
   vec3 lichen=texture(grassTex,(world.xz+.217*world.y)*.127+.083*grains.g).rgb;
   // In cross-section the veins bend, broaden, then disappear. They
   // intersect long vertical cracks without a repeating stripe interval.
   vec3 veins=texture(wallTex,bed*vec2(.013,.008)+.19*oxide.rg+.031*joints.gb).rgb;
   // Three scales of mineral information from the film. Read the
   // cavity channel where rain widens a vertical joint. Shift the grain
   // sideways across each block to keep broken layers in register.
   vec3 wall=vec3(world.x+.083*world.y,-world.y,world.z-.104*world.y);
   vec3 trace=triplanar(wallTex,wall*vec3(.035,.018,.041)+.029*oxide.r+.019*grains.g,w);
   vec3 score=triplanar(wallTex,wall*vec3(.084,.066,.093)+.082*trace.r+.037*joints.g,w);
   float warmth=smoothstep(.193,.746,.713*joints.b+.42*trace.b+.663*(oxide.r-.55)+.271*(grains.r-.53));
   float cavity=smoothstep(.202,.689,min(joints.g+.014,trace.g+.122));
   float seam=1.-smoothstep(.178,.601,score.g+.11*(joints.r-.56));
   float vent=1.-smoothstep(.203,.576,veins.g+.274*(trace.r-.5));
   float line=smoothstep(.403,.731,.6*trace.r+.4*score.r);
   float band=mix(.597,.989,cavity)+.727*(grains.g-.592)+.553*(dust.g-.592);
   band*=clamp(.948+.313*(trace.r-.481)+.183*line-.191*vent-.322*seam,.53,1.217);
   float turf=smoothstep(.503,.967,n.y*.611+.517*grains.g+.338*joints.g+.931*(lichen.g-.533)-.23*vent);
   turf*=1.-smoothstep(419.,552.,world.y);
   // Estimate the surface gradient in metres. A fracture catches the
   // light on one edge and casts a cool line on the opposite edge.
   float relief=.457*(joints.r-.5)+.324*(trace.r-.5)+.169*(score.r-.5)+.107*(dust.r-.597);
   vec3 ds=dFdx(world),dt=dFdy(world);
   vec3 dx=cross(dt,n),dy=cross(n,ds);
   float weight=dot(dx,ds);
   vec3 grad=(dx*dFdx(relief)+dy*dFdy(relief))*sign(weight)/max(.00003,abs(weight));
   vec3 bump=vec3(flaws.r-.5+.277*(joints.r-.52),flaws.g-.5,.193*(grains.g-.6));
   n=normalize(n+2.5*(bump-n*dot(n,bump))-grad*(2.22/(1.+length(grad)*1.531)));
   vec3 rock=mix(vec3(.372,.395,.439),vec3(.607,.591,.541),warmth);
   vec3 herb=mix(vec3(.114,.164,.091),vec3(.294,.342,.161),smoothstep(.259,.711,lichen.g));
   rock=mix(rock,herb*(.713+.537*dust.r),turf*.94);
   // Weathered faces at the coast dry to a lighter, warmer granite.
   if(world.z>991.)rock*=vec3(1.246,1.136,1.016);
   // The walls immediately behind the falling water stay wet farther
   // up the rock. Rain tracks run down individual veins at the fringe.
   vec3 well=world-vec3(250.,118.,-856.);
   if(world.z< -1230.)well=world-vec3(304.,300.,-1347.);
   if(world.x>850.)well=(world-vec3(1104.,64.,-141.))*vec3(2.12,1.59,2.12);
   if(world.x< -950.)well=(world-vec3(-1099.,56.,392.))*vec3(1.282,1.,1.282);
   float stream=length(well.xz*vec2(.872,1.037))+.236*well.y+19.8*(veins.g-.583)+13.*(oxide.g-.532);
   float seep=(1.-smoothstep(53.,129.,stream))*(1.-smoothstep(121.,198.,well.y));
   float wet=max(seep,(-1.-info.y)*(1.-smoothstep(162.,272.,world.y-(world.z< -1230.?182.:0.))));
   rock*=clamp(band,.327,1.427)*info.x*(1.-.349*wet);
   rock*=mix(vec3(1.),vec3(.736,.817,.974),seep);
   float snow=smoothstep(528.,719.,world.y+grains.r*37.)*smoothstep(.24,.802,n.y+.18*grains.g);
   rock=mix(rock,vec3(.891,.926,.961)*(.716+.41*dust.r),snow);
   float sh=occlusion(world,.51);
   vec3 col=lightSurface(world,n,rock,.081+.919*sh,.769+.231*sh);
   float direct=sh*max(0.,dot(n,sun));
   col*=mix(vec3(.903,.976,1.081),vec3(.727,.801,.869),smoothstep(.091,.784,direct));
   float exposure=1.-smoothstep(23.,211.,well.y+31.*(veins.r-.49));
   col*=mix(vec3(1.),vec3(.884,.916,.967),exposure);
   col+=rock*vec3(.065,.074,.098)*(1.-sh)*cavity;
   col+=warmSun*pow(max(0.,dot(n,normalize(sun+normalize(eye-world)))),28.)*wet*.17*sh;
   result=vec4(haze(col,world),1.);
   return;
 }
 vec3 n=normalize(mix(rough,normalize(radial),.79));
 if(dot(n,world-eye)>0.)n=-n;
 vec3 weights=pow(abs(n),vec3(4.));
 weights/=max(.01,dot(weights,vec3(1)));
 vec3 q=world+vec3(.15*world.y,world.x*.15+.087*world.z,.18*world.x);
 vec3 grit=triplanar(rockTex,q*.102,weights);
 vec3 faults=triplanar(stoneNormalTex,q*.061,weights);
 // Keep vertical mineral seams in the local rock space. The two
 // scales resist repetition along exposed faces of different sizes.
 vec3 seams=triplanar(wallTex,vec3(world.x+.085*world.y, -world.y,world.z-.073*world.y)*vec3(.0164,.0126,.0171)+.056*grit.g,weights);
 vec3 slab=triplanar(wallTex,q*vec3(.047,-.032,.038)+.153*seams.r,weights);
 vec3 stains=mix(seams,slab,.271);
 float wet=info.y*(1.-smoothstep(117.,184.,world.y-(world.z< -1230.?182.:0.)));
 float micro=triplanar(stoneOrmTex,q*.047,weights).r;
 float gap=smoothstep(.16,.61,faults.b);
 float layers=sin(q.y*.982+grit.g*.74+world.x*.255);
 float split=1.-smoothstep(.0,.13,abs(sin(.74*world.x+.41*world.z+.115*world.y+.64*sin(.42*world.x+.118*world.y)+.25*stains.r)));
 float breakage=1.-smoothstep(.02,.22,abs(sin(.24*q.y+q.x*.113+.15*q.z+1.45*stains.r)));
 float chip=smoothstep(.18,.43,stains.g);
 float seam=min(1.,(.224*split+.377*breakage)*(1.-.898*chip));
 float moss=smoothstep(.31,.86,.55*n.y+.56*stains.g+grit.r*.25)*(1.-smoothstep(382.,506.,world.y));
 float gouge=(.677*seams.r+.323*slab.r-.5);
 float ochre=smoothstep(.17,.619,.636*stains.b+.427*grit.r);
 vec3 b=vec3(faults.r-.5+.361*gouge,faults.g-.5-.133*gouge,.1*(gap-.45));
 n=normalize(n+(b-dot(n,b)*n)*3.23);
 vec3 rock=mix(vec3(.433,.423,.436),vec3(.787,.675,.536),ochre);
 float roughness=.869+.853*gouge+.621*(stains.g-.358);
 rock*=clamp(roughness,.361,1.817);
 rock*=info.x*mix(.89,1.08,gap)*micro*(.54+.79*grit.g)*(.979+.027*layers)*(1.-.55*seam);
 rock=mix(rock,vec3(.191,.241,.131)*(.52+grit.g+.428*gouge),moss*.781);
 rock*=1.-.24*wet;
 float snow=smoothstep(517.,730.,world.y+grit.r*41.)*smoothstep(.22,.81,n.y+.18*grit.g);
 rock=mix(rock,vec3(.9,.931,.939)*(.72+.38*grit.g),snow);
 rock*=mix(vec3(1),vec3(.836,.918,.99),smoothstep(310.,579.,world.y));
 float sh=occlusion(world,.53);
 vec3 col=lightSurface(world,n,rock,.077+.923*sh,.73+.27*sh);
 col+=rock*vec3(.136,.099,.091)*(1.-.758*sh)*smoothstep(.25,.91,stains.r);
 col+=warmSun*pow(max(0.,dot(n,normalize(sun+normalize(eye-world)))),24.)*wet*.184*sh;
 result=vec4(haze(col,world),1.);
}`;
W.register('outcrop',vs,fs);
W.register('outcropShadow',vs,'void main(){}');
// Static mesh from a single text-only Runway generation, repacked by
// tools/crag.py. Avoid parsing glTF or compiling a model loader at runtime.
function unpackCrag(buffer){
 const head=new DataView(buffer);
 if(buffer.byteLength<20||head.getUint32(0)!==0x43524731)throw Error('Invalid crag data');
 let offset=20;
 const read=(type,count)=>{
    const values=new type(buffer,offset,count);
    offset+=values.byteLength;
    return values;
 };
 const lod=start=>{
    const count=head.getUint32(start,true),size=head.getUint32(start+4,true);
    if(!count||count>65535||!size||size%3||offset+14*count+2*size>buffer.byteLength)throw Error('Invalid crag size');
    const pos=read(Int16Array,3*count),norm=read(Int8Array,3*count),cavity=read(Uint8Array,count);
    const uv=read(Uint16Array,2*count),indices=read(Uint16Array,size);
    const shape=new Float32Array(count*10);
    for(let k=0;k<count;k++){
       const i=k*10;
       for(let j=0;j<3;j++){
          shape[i+j]=pos[3*k+j]/65534;
          shape[i+3+j]=norm[3*k+j]/127;
       }
       // Let the foot run back into the hill below the waterline.
       // Both resolutions share this deformation, in model space.
       const d=Math.max(0,-shape[i+1]-.278);
       shape[i+1]-=d*d*26.;
       shape[i+4]/=1.+52.*d;
       shape[i+6]=uv[2*k]/65535;
       shape[i+7]=uv[2*k+1]/65535;
       shape[i+8]=cavity[k]/255;
       shape[i+9]=1;
    }
    for(const id of indices)if(id>=count)throw Error('Invalid crag triangle');
    return {shape,indices};
 };
 const near=lod(4),far=lod(12);
 if(offset!==buffer.byteLength)throw Error('Unexpected crag data');
 return {near,far};
}
function crags(field,lite){
 const {near,far}=field.crag;
 // Vary the strike, scale and amount emerging above the older continuous
 // rock. The outcrops flank the channels. No changes to water or gardens.
 const sites=[
    // The cirque above the reservoir and the two sides of Upper Falls.
    [-16,402,-1301,182,-1.57,.92,0],
    [8,375,-1279,159,-2.28,1.01,0],
    [19,363,-1211,134,-.31,.87,0],
    [73,380,-1398,163,-2.884,.94,0],
    [138,349,-1366,163,.61,.76,0],
    [172,316,-1355,89,-2.713,.97,300],
    [224,333,-1382,91,1.23,.86,300],
    [119,318,-1328,62,2.89,.98,300],
    [362,410,-1412,68,-2.989,.981,300],
    [416,354,-1381,119,1.884,.983,300],
    [477,343,-1364,91,-1.592,.873,300],
    [198,287,-1331,34,2.726,1.11,300],
    [566,386,-1356,138,2.783,.98,0],
    [687,461,-1292,197,1.368,.897,0],
    [789,467,-1283,175,-2.613,.88,0],
    // Great Cataract. Keep the profile below the lip on either bank.
    [128,167,-865,129,-2.968,.914,118],
    [151,144,-839,92,-.916,.845,118],
    [130,132,-802,52,-2.426,.921,118],
    [320,138,-869,74,1.214,.946,118],
    [381,152,-813,83,-2.636,.773,118],
    [443,199,-866,122,2.864,.88,118],
    // Mirror Cascade and the southern arm of the western gorge.
    [1007,133,-174,127,-2.866,.907,64],
    [1171,101,-122,82,2.738,.824,64],
    [1202,115,-144,89,2.313,.947,64],
    [-1138,103,324,132,-2.118,.944,56],
    [-1126,109,469,111,.758,.942,56],
    // Exposed beds beneath the pavilion, shrine and temple.
    [1061,16.83,1226,24.5,1.73,0.87,0],
    [1069,24.88,1237,16.74,-0.416,0.94,0],
    [1053,18.19,1214,13.73,2.79,1,0],
    [1103,25.72,1267,23.26,2.166,0.87,0],
    [1116,25.7,1269,12.61,1.823,0.94,0],
    [1131,27.67,1259,21.44,-0.935,1,0],
    [965,4.94,1325,24.36,0.623,0.87,0],
    [974,13.52,1319,17.91,-0.962,0.94,0],
    [978,12.74,1384,18.27,1.57,1,0],
    [1021,24.98,1321,16.53,-2.83,0.87,0],
    [1028,14.74,1395,21.235,2.868,0.94,0],
    [1161,17.14,1457,18.82,2.311,1,0]
 ];
 const vertices=new Float32Array(sites.length*8);
 // Each centre uses the lower of the two clearances measured from
 // the entire foot on both terrain grids. Keep the atlas, shadows and
 // far and near models at the same location. See tests/crag.mjs.
 sites.forEach(([x,y,z,s,t,exposure,water],i)=>{
    vertices.set([x,y,z,Math.cos(t),Math.sin(t),s,exposure,water],8*i);
 });
 return {key:'crag',detail:'crag',instances:sites.length,vertices,layout:[3,3,2],
   ...near,shapeLayout:[3,3,4],detailLevels:[{...far,distance:lite?1.94:3.37}],
   drawSpan:[1041.,24.,4600.]};
}
const cragVS=`layout(location=0) in vec3 base;
layout(location=1) in vec3 size;
layout(location=2) in vec2 kind;
layout(location=3) in vec3 pos;
layout(location=4) in vec3 axis;
layout(location=5) in vec4 material;
out vec3 world,N,sampleCoord;
flat out vec2 ledge;
void main(){
 mat2 m=mat2(size.x,-size.y,size.y,size.x);
 world=pos;
 world.xz=m*pos.xz;
 world=base+world*size.z;
 N=axis;N.xz=m*axis.xz;
 sampleCoord=material.xyz;
 ledge=kind;
 gl_Position=projectPoint(world);
}`;
const cragFS=`in vec3 world,N,sampleCoord;
flat in vec2 ledge;
out vec4 result;
void main(){
 vec3 geo=normalize(N),view=normalize(eye-world);
 vec2 uv=sampleCoord.xy;
 vec3 dx=dFdx(world),dy=dFdy(world);
 vec2 u=dFdx(uv),v=dFdy(uv);
 // Preserve the tangent orientation baked into this particular asset,
 // including negative UV determinants at the island boundaries.
 vec3 t=(dx*v.y-dy*u.y)*sign(u.x*v.y-u.y*v.x);
 t-=geo*dot(geo,t);
 t*=inversesqrt(max(1.e-16,dot(t,t)));
 vec3 b=cross(geo,t);
 float texel=1./float(textureSize(wallTex,0).x);
 float edge=min(.083,max(texel*3.,1.42*max(length(u),length(v))));
 vec2 st=vec2(uv.x,.5*clamp(uv.y,edge,1.-edge));
 vec2 ux=u*vec2(1.,.5),vy=v*vec2(1.,.5);
 vec3 albedo=textureGrad(wallTex,st,ux,vy).rgb;
 vec3 relief=textureGrad(wallTex,st+vec2(0.,.5),ux,vy).rgb;
 vec2 bump=2.*relief.xy-1.;
 vec2 plane=vec2(.774*world.x+.635*world.z,world.y+.233*world.x-.216*world.z);
 vec3 grain=texture(rockTex,plane*.136).rgb;
 vec3 oxide=texture(rockTex,plane*.0096+.056*grain.rg).rgb;
 vec3 moss=texture(grassTex,(world.xz+.314*world.y)*.123+.16*grain.g).rgb;
 vec2 grainNormal=texture(stoneNormalTex,plane*.307).rg-.5;
 vec3 n=normalize(geo*sqrt(max(.027,1.-dot(bump,bump)))+t*(bump.x+grainNormal.x*.32)+b*(bump.y+grainNormal.y*.32));
 float mossy=smoothstep(.226,.703,oxide.g+.713*(grain.b-.612));
 float cover=smoothstep(.476,1.086,n.y*.452+geo.y*.233+.331*oxide.r+.882*(moss.g-.558));
 cover*=.212+.614*mossy;
 cover*=1.-smoothstep(362.,528.,world.y);
 float snow=smoothstep(551.,707.,world.y+51.*(oxide.b-.47)+35.*(grain.g-.51))
    *smoothstep(.254,.923,geo.y+.48*(moss.g-.5));
 vec3 stone=mix(albedo,vec3(.502,.516,.545),.145)*vec3(.784,.817,.867)*ledge.x;
 if(world.z>990.)stone*=vec3(1.082,1.036,.924);
 stone*=clamp(.925+.654*(grain.r-.52)+.326*(oxide.g-.46),.643,1.269);
 stone=mix(stone,vec3(.241,.287,.13)*(.639+.534*moss.g+.453*grain.r),cover*.774);
 float reach=step(.1,ledge.y)*(1.-smoothstep(.6,24.,world.y-ledge.y+21.*(oxide.g-.494)));
 stone=mix(stone,vec3(.898,.929,.972),snow)* (1.-.277*reach);
 float vis=mix(.6,1.,smoothstep(.053,.935,sampleCoord.z));
 float block=occlusion(world,.947);
 vec3 skyLight=mix(vec3(.298,.353,.395),vec3(.533,.602,.666),.535+.45*n.y);
 float face=smoothstep(-.248,.396,dot(geo,sun));
 float incidence=max(0.,dot(n,sun));
 vec3 shade=skyLight*vis+vec3(.116,.094,.071)*(1.-n.y)*vis;
 shade+=vec3(.061,.059,.052)*smoothstep(302.,520.,world.y);
 vec3 col=stone*(shade+warmSun*(.116+.814*incidence)*face*block*(.37+.63*vis));
 vec3 h=normalize(sun+view);
 float lobe=pow(max(0.,dot(h,n)),mix(18.,71.,reach));
 col+=warmSun*block*lobe*face*(.062+.087*(1.-relief.b)+.216*reach);
 result=vec4(haze(col,world),1.);
}`;
W.register('crag',cragVS,cragFS);
W.register('cragShadow',cragVS,'void main(){}');
Object.assign(W,{geology,geologySteps,unpackCrag});
})();
