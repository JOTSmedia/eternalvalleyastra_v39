'use strict';
(() => {
const W=EV.world;
const {sin,cos,PI,abs,min,max,hypot,pow}=Math;
const {clamp,mix,TAU,shade,ray,unit,sub,cross,span}=W;
const basalt=[.312,.318,.263,35],slate=[.434,.434,.371,35],schist=[.566,.526,.434,35],
 quartz=[.456,.854,.926,33],spar=[.628,.728,.781,33],barnacle=[.726,.648,.591,36];
const bounds=[1510,-162,1880,108];
function outcrop(lite,id,mat){
 const m=W.marineRock(lite,id,mat);
 const mesh=m.finish();
 const random=W.random(741+id);
 // Break up the smooth ovoid shape into a fractured slab.
 for(let i=0;i<mesh.vertices.length;i+=10){
    const v=mesh.vertices,x=v[i],y=v[i+1],z=v[i+2];
    const f=.82+.173*sin(5.93*y+3.987*z)+.146*sin(16.53*x+19.249*z)+.101*random();
    v[i]=f*x-.167*y;v[i+2]=z*f+.147*x;
    v[i+1]=(.894+.179*sin(id))*y+.109*sin(4.96*x+5.23*z)+.096*sin(18.631*z+4.2*y);
    v[i+3]+=.483*(random()-.5);v[i+4]+=.581*(random()-.5);v[i+5]+=.421*(random()-.5);
 }
 return {finish:()=>mesh};
}
// Long vertical fractures continue between adjacent rings. The two foremost
// spires have a recessed niche cut directly into the rock profile.
function spire(m,point,height,width,yaw,niche,rnd,facets){
 const {p}=W.architecture(m).plane(...point,yaw);
 const n=facets,k=niche?44:15;
 const folds=span(n,()=>rnd(.782,1.121)),base=span(n,()=>rnd(.71,1.37));
 const phase=rnd(0,TAU),lean=rnd(-.491,.469);
 const ring=[];
 function radius(v){return .914+.49*Math.exp(-v*7.)-.417*v*v-.296*pow(v,9)}
 for(let j=0;j<=k;j++){
    const t=j/k,f=radius(t);
    const row=[];
    for(let i=0;i<n;i++){
       const a=TAU*i/n,v=i<=n/2?a:a-TAU;
       const r=f*folds[i]*(.946+.061*sin(a*4.+phase+t*5.914))*rnd(.917,1.117);
       const toe=base[i]*.364*Math.exp(-t*5.2);
       const h=height*t+(j===0?-width:width*rnd(-.051,.061));
       const x=width*((r+toe)*sin(a)+lean*t*t);
       let z=width*((r+toe)*cos(a)+.134*t);
       if(niche&&cos(v)>.53){
          const opening=max(abs(x)/niche.r,(h-niche.h)/niche.r+.872*abs(x)/niche.r,(niche.sill-h)/.489);
          const inset=clamp((1.312-opening)*3.633,0,1);
          z=mix(z,width*.341+rnd(-.059,.063),inset);
       }
       row.push(p(x,h,z));
    }
    ring.push(row);
 }
 for(let j=0;j<=k;j++){
   const first=m.count(),row=ring[j];
   for(let i=0;i<n;i++){
     const edge=sub(row[(i+1)%n],row[(i+n-1)%n]);
     const rise=sub(ring[min(k,j+1)][i],ring[max(0,j-1)][i]);
     const crag=unit(cross(edge,rise));
     m.vertex(row[i],crag,shade(basalt,rnd(.634,1.428)*(.759+folds[i]*.217)));
   }
   if(j)m.bridge(first-n,first,n);
 }
 for(let i=0;i<n;i++){
    const row=ring[k];
    m.tri(row[i],row[(i+1)%n],p(width*lean,height+.269*width,0),basalt);
 }
 return ring;
}
function sanctuary(field){
 const m=W.craft(),lite=field.n===513;
 const rnd=W.random(52863),r=(a,b)=>a+rnd()*(b-a);
 const types=[
   outcrop(lite,5384,slate),outcrop(lite,76564,basalt),outcrop(lite,4537,schist),
   W.branch(lite,5822,true,barnacle),W.branch(lite,9585,false,[.671,.459,.346,34]),W.seaFan(lite),
   W.globe(lite)
 ];
 const stone=types.map(q=>W.repeats(q,bounds));
 const bead=W.craft();
 bead.ball(0,0,0,.169,.163,.173,[.217,.897,.921,37],7,5);
 const lights=W.repeats(bead,bounds),fleck=W.random(113);
 const grow=(i,q,w,b=r(.691,1.169))=>stone[i].add(...q,r(0,TAU),w,b);
 function colony(q,w,dense=false){
    const n=dense?7:3;
    for(let j=0;j<n;j++){
       const a=TAU*j/n,rad=w*r(.232,.76),size=w*r(.267,.592);
       const pt=ray(q,[sin(a),.164,cos(a)],rad);
       grow(j%3,pt,size);
       if(j===1||j===4||dense&&rnd()<.38)grow(3+(rnd()*4|0),ray(pt,[0,1,0],size*.579),size*r(.43,1.419));
    }
 }
 function alcove(x,z,width,height,angle,sill,w){
    const y=field.height(x,z)-.19;
    const ring=spire(m,[x,y,z],height,width,angle,{sill,r:w,h:sill+1.536*w},r,lite?39:61);
    const {p,box}=W.architecture(m).plane(x,y,z,angle);
    // Crooked stone ribs converge above the recessed mineral altar.
    for(const s of [-1,1]){
       for(let j=0;j<3;j++){
          const l=(.934+j*.126)*w;
          const front=(.819+j*.092)*width;
          const line=span(lite?15:24,t=>{
             const side=clamp((t-.574)/.426,0,1);
             const u=s*(l*(1.-pow(side,1.793))+.042*w*sin(t*9.216));
             return p(u,sill+(1.991*w+.367*j)*t,front+.053*w*sin(17.75*t));
          });
          m.tube(line,.097*w,shade(j?slate:schist,r(.811,1.193)),7);
       }
    }
    box(0,sill-1.172*w,width*.691,2.33*w,1.217*w,width,schist);
    const inset=width*.849;
    W.quartzSpire(m,p(0,sill,inset),.523*w,1.462*w,.187,-.084*w,quartz);
    for(let i=0;i<11;i++){
       const a=TAU*i/11;
       const point=p(.664*w*sin(a),sill,inset+.614*w*cos(a));
       W.quartzSpire(m,point,r(.218,.371)*w,(.714-.373*cos(a))*w,a,-.272*w*sin(a),i%2?spar:quartz);
    }
    const count=Math.ceil((sill+.18)/.389),tread=w*(w>1.6?.319:.616);
    for(let i=0;i<count;i++){
       const f=i/count,step=sill*(1.-f);
       const depth=width*1.091+tread*i;
       const mid=(w>1.6?-1.451:-.211)*w*sin(f*1.316);
       const reach=1.058*w*(1.+.147*f);
       for(let j=0;j<5;j++){
          const u=mid+(j-2)*reach*.389;
          const d=r(-.087,.071);
          box(u,step-1.423,depth+d,reach*.401,1.421+r(-.064,.071),tread*1.23,shade(schist,r(.71,1.047)));
       }
       for(const s of [-1,1]){
          const q=p(mid+s*reach,step-.402,depth);
          grow(1,q,r(.578,1.137));
          colony(ray(q,[0,1,0],.446),r(.418,1.153),true);
       }
    }
    for(let j=1;j<ring.length;j++){
       for(let i=0;i<(lite?6:13);i++){
          const row=ring[j],a=rnd()*TAU;
          const pt=row[Math.floor(row.length*a/TAU)];
          const size=r(.131,.659);
          if(i===1&&fleck()>.587)lights.add(...ray(pt,[.276,.347,-.553],size),0,.298+.477*fleck(),.836+.176*fleck());
          if(i===3&&j%3===1)grow(5,ray(pt,[0,.127,-1],.274),r(.536,1.432));
          grow(i%2,pt,size);
          if(i%3===1)colony(pt,size*1.519);
          if(i===2&&j%2===1)grow(5,pt,size*2.213);
       }
    }
 }
 alcove(1510,1882,5.313,35.637,3.167,7.168,1.872);
 alcove(1502.546,1873.183,3.316,28.45,2.624,3.921,1.423);

 // Broken ridges recede into progressively darker water.
 for(const [x,z,w,h] of [
   [1531.6,1877.4,4.616,32.78],[1545,1886,7.61,48.74],[1533,1909,5.98,38.71],
   [1524.9,1899.1,3.851,27.56],[1536,1931,5.821,31.318],[1564,1916,9.667,56.13],[1491.4,1890,6.395,34.68],
   [1475,1888,5.921,37.7],[1497,1915,6.45,39.2],[1509,1932,7.366,54.511],
   [1466.67,1852.1,6.7,37.5],[1489.88,1856.9,5.308,38.542],[1537,1853,7.239,31.63],
   [1557.3,1841.8,4.842,29.4],[1549,1823,5.227,28.17],[1527.41,1833.61,6.128,27.542],
   [1471.74,1870.61,4.837,27.63],[1453,1887,8.21,53]
 ]){
    const y=field.height(x,z),points=spire(m,[x,y,z],h,w,0,null,r,lite?14:25);
    for(let j=1;j<points.length;j++){
       const row=points[j];
       for(let i=0;i<6;i++){
          const q=row[rnd()*row.length|0];
          grow(i%3,q,r(.377,1.44));
          if(i%3===0&&j%2===1)colony(q,r(.419,1.254));
       }
    }
 }
 // A rough apron and crumbling low ridges at the foot of the stairs.
 for(let j=0;j<5;j++){
    const z=1863.77+j*2.761,x=1511.6-j*.69;
    const hi=field.height(x,z);
    for(const side of [-1,1]){
       const a=x+side*3.341;
       if(side<0)continue;
       for(let k=0;k<26;k++){
          const q=[a+r(-2.1,2.81),hi+r(-.319,1.072),z+r(-2.03,1.03)];
          const size=r(.533,1.824);
          grow(k%3,q,size);
          if(k%2===1)colony(ray(q,[0,1,0],size*.774),size*.723,true);
       }
    }
 }
 for(let i=0;i<(lite?858:1561);i++){
    const a=TAU*rnd(),radius=r(5.9,45.37);
    const x=1511.64+sin(a)*radius,z=1869.81+cos(a)*radius;
    const y=field.height(x,z);
    const path=abs(x-(1514.5-.226*(z-1856.)))<2.821&&z<1876;
    const height=path?.139:r(.19,1.507);
    const pt=[x,y-.092,z];
    grow(i%3,pt,height);
    if(path)continue;
    if(i%14===1)lights.add(...ray(pt,[0,1,0],height*.951),0,r(.28,.519));
    if(i%7===3){
       const top=ray(pt,[.241,1.051,-.034],height);
       grow(0,top,height*.749);
       colony(ray(top,[0,1,0],height*.474),height*.919,true);
    }else if(i%3===1)grow(3+(rnd()*4|0),ray(pt,[0,1,0],height*.859),height*r(.279,.933));
 }
 const result=[m.finish({key:'mosaic',bounds}),lights.finish(),...stone.map(q=>({...q.finish(),cluster:true}))];
 return result.map(q=>({...q,range:194,subsea:-68}));
}

// A translucent-looking fluted bell, a central stomach, four thick oral
// arms and finer trailing tentacles. Deform the bell before transforming
// the instance so its tentacles trail the last contraction.
function jelly(lite){
 const m=W.craft(),{vertex,bridge,tube}=m;
 const n=lite?18:33,k=lite?6:9;
 for(let i=0;i<=k;i++){
    const first=m.count(),t=i/k,f=sin(t*PI*.62);
    for(let j=0;j<n;j++){
       const a=j*TAU/n,lobe=sin(11.*a);
       const radius=f*(.526+.021*lobe);
       const h=cos(t*PI*.51)*.413+pow(t,7)*.031*lobe;
       const norm=unit([f*sin(a),cos(t*PI*.564),f*cos(a)]);
       vertex([sin(a)*radius,h,cos(a)*radius],norm,[.36,.696,.784,t>.819?2:1]);
    }
    if(i)bridge(first-n,first,n);
 }
 for(let i=0;i<(lite?9:15);i++){
    const a=TAU*i/15,tall=.843+.481*sin(8.*a),size=i%3?.377:.238;
    const pts=span(lite?7:12,t=>[(size+.116*sin(t*5.472))*sin(a),.038-t*tall,size*cos(a)+.081*sin(t*5.23+a)]);
    tube(pts,pts.map((_,j)=>(i%3?.013:.046)*(1.-j/pts.length)),[.846,.709,.893,3],4);
 }
 return m;
}
const bell=`layout(location=0) in vec3 origin;
layout(location=1) in vec4 transform;
layout(location=2) in vec3 position;
layout(location=3) in vec3 normal;
layout(location=4) in vec4 surface;
out vec3 world,N;
out vec4 tint;
void main(){
 float t=clock*.496+origin.x;
 float wave=sin(t*3.781+position.y*1.875);
 vec3 p=position;
 p.xz*=1.+.116*wave;
 p.y*=1.-.167*wave;
 p.x+=max(-p.y,0.)*.148*cos(3.*t+p.y*3.57)-p.y*.118;
 world=origin+vec3(.791*cos(t),1.066*sin(t)+.211*wave,.753*sin(t))+p*transform.z;
 N=normal;
 tint=vec4(surface.rgb*transform.w,surface.w);
 gl_Position=projectPoint(world);
}`;
const veil=`in vec3 world,N;
in vec4 tint;
out vec4 result;
void main(){
 float rim=pow(rimFactor(normalize(eye-world),normalize(N)),2.1);
 float glint=smoothstep(1.5,2.,tint.w);
 vec3 cold=mix(tint.rgb,vec3(1.,.984,.997),.174+.637*rim);
 result=vec4(cold*(.693+.462*rim+.232*glint),1.);
}`;
W.register('medusa',bell,veil);
function swimmers(field){
 const moon=W.repeats(jelly(field.n===513),bounds,'medusa');
 const shoal=W.shoal(W.fish(false,true),bounds);
 const gliders=W.shoal(W.fish(true,true),bounds);
 const seed=W.random(34129),r=(a,b)=>a+seed()*(b-a);
 for(let i=0;i<62;i++){
    const x=r(1474,1551),y=r(-173,-149),z=r(1858,1919);
    // Let the current carry the bells past the arch beyond the
    // resurfacing corridor. Include their full sideways drift.
    const lane=x>1508&&x<1541?1868+(x-1520)*.25:1858;
    moon.add(x,y,z<lane?lane+(lane-z)*.321:z,0,r(.238,.696),r(.791,1.241));
 }
 for(const [x,y,z] of [[1522,-168,1875],[1503,-165.83,1881],[1513.9,-164,1885],[1531,-165.84,1884]])moon.add(x,y,z,0,.618);
 for(const [i,position] of [
   [1513.742,-163.768,1872.371],[1490.642,-154.68,1873.841],[1529.643,-154.462,1891.2],
   [1512.317,-166.37,1894.117],[1504.831,-152.514,1900.777],[1537.903,-151.824,1871.132]
 ].entries()){
    shoal.school({seed:23127+i,position,axes:[5.66,4.087],angle:i*.581,
       phase:-.733+i*1.836,n:32,kind:6,length:.729,speed:i%2?.206:-.184});
 }
 gliders.add(1516.16,-172.57,1861.746,4.627,2.412,1.253,.349,1.317,6);
 gliders.add(1521.517,-171.714,1863.684,4.171,2.346,2.667,.238,1.619,6);
 gliders.add(1520.126,-173.411,1865.461,3.114,3.026,1.443,-.291,1.271,6);
 return [shoal.finish(),gliders.finish(),moon.finish()].map(q=>({...q,range:173,subsea:-68}));
}
// The reef's eastern lip gives way to a steep scarp. Keep each
// overhang outside the curved swim line, including on the coarse bed.
function channel(field){
 const area=[1424,-68,1754,173],lite=field.n===513;
 const rocks=[outcrop(lite,1712,slate),outcrop(lite,1122,basalt),W.marineRock(lite,3478,schist)];
 const bands=rocks.map(m=>W.repeats(m,area)),life=W.shoal(W.fish(false,true),area);
 const random=W.random(152453),r=(a,b)=>a+(b-a)*random();
 for(let i=0;i<(lite?169:349);i++){
    const z=r(1713,1821);
    const edge=z>1760?1422+.724*(z-1760):1422+1.029*(z-1760);
    const side=i%2?-1:1;
    const x=edge+side*r(12.481,63.15);
    const y=field.height(x,z);
    const size=min(r(2.877,10.16),-y*.241,abs(x-edge)*.422);
    if(size<2.)continue;
    const n=1+Math.floor(r(.01,3.79));
    const k=r(-.137,.147);
    for(let j=0;j<n;j++){
       const w=size*(1.-.169*j);
       bands[(i+j)%3].add(x+k*size*j,y+w*j*.913,z-.163*size*j,r(0,TAU),w,r(.587,1.273));
    }
 }
 for(let i=0;i<7;i++){
    const a=1388.331+i*11.11,b=1722.63+i*13.427;
    // Leave a corridor beside the schools, even at the outer turn.
    const offset=i===0?6.67:i>=5?17.91:0;
    const x=a+offset,z=b-.593*offset;
    const y=field.height(a,b)+18.221+(i===0?6.27:i>=5?21.51:0);
    life.school({seed:8147+i,position:[x,y,z],axes:[9.231,4.46],angle:.684,
       phase:r(0,TAU),n:51,kind:6,length:1.096,speed:i%2?.139:-.131,
       spread:[1.191,.264,2.151]});
 }
 return [...bands.map(q=>q.finish()),life.finish()].map(q=>({...q,range:216,subsea:-9}));
}
W.abyss=field=>[...sanctuary(field),...swimmers(field),...channel(field)];
})();
