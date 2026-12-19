'use strict';
(() => {
const W=EV.world;
const {sin,cos,hypot,abs,min,max,sqrt,floor,exp}=Math;
const {unit,sub,cross,ray,mix,clamp,TAU,shade}=W;
const X=528,Z=2096,bounds=[X,-905,Z,19];
// The observation lamp and its falloff are applied once in the water
// pass. Keep every surface here non-emissive, even in complete darkness.
const light=`
vec3 lit(vec3 p,vec3 N,vec3 albedo,float spec,float sharpness){
 vec3 v=normalize(eye-p);
 vec3 n=normalize(N+vec3(0.,.0001,0.));
 if(dot(n,v)<0.)n=-n;
 vec3 key=normalize(v+.41*up-.31*right);
 float diffuse=max(0.,dot(n,key));
 float bounce=.163+.128*max(n.y,0.)+.125*dot(n,v);
 float highlight=pow(max(0.,dot(n,normalize(key+v))),sharpness);
 return albedo*(bounce+.588*diffuse)+vec3(1.,.98,.961)*spec*highlight;
}`;
W.register('seepCrust',W.craftVertex,`
in vec3 world,N;
in vec4 pigment;
out vec4 result;
`+light+`
void main(){
 vec3 p=world-vec3(528.,-907.625,2096.);
 vec3 n=normalize(N+vec3(0.,.0001,0.));
 vec3 c;
 float spec=.038;
 if(pigment.a<.5){
   // Sulphide-rich sediment, a grey fringe and white bacterial films.
   // Both the field and the dark contact shadows follow the actual bed.
   vec3 pore=texture(soilTex,p.xz*1.92).rgb;
   float rock=texture(rockTex,p.xz*.82).g;
   vec2 fleck=texture(stoneNormalTex,p.xz*1.12).xy-.5;
   float granule=texture(soilTex,p.xz*.33).g;
   float ragged=texture(rockTex,p.xz*.46+.086*pore.gb).r;
   float richness=pigment.g+1.14*(ragged-.57)+.72*(granule-.43)+.58*(pore.r-.47);
   float pale=smoothstep(.48,.73,richness);
   float dense=smoothstep(.71,.886,richness);
   vec3 mud=mix(vec3(.193,.179,.147),vec3(.506,.464,.389),granule);
   vec3 sulphur=mix(vec3(.475,.476,.442),vec3(.927,.9,.821),dense);
   c=mix(mud,sulphur,pale);
   c=mix(c,vec3(.579,.553,.451),pigment.b);
   c*=pigment.r*(.569+.674*pore.g+.284*rock);
   n=normalize(n+(.42+.34*pale)*vec3(fleck.x,.03,fleck.y));
 }else{
   // Project into the three local planes so even an overhang retains
   // the same grain size as a horizontal face.
   vec3 axis=n*n;
   axis*=axis;
   axis/=max(.001,axis.x+axis.y+axis.z);
   vec3 rock=texture(rockTex,p.zy*.78).rgb*axis.x+
             texture(rockTex,p.xz*.78).rgb*axis.y+
             texture(rockTex,p.xy*.78).rgb*axis.z;
   float pore=texture(soilTex,p.zy*1.71).g*axis.x+
              texture(soilTex,p.xz*1.71).g*axis.y+
              texture(soilTex,p.xy*1.71).g*axis.z;
   vec2 a=texture(stoneNormalTex,p.zy*1.41).rg-.5;
   vec2 b=texture(stoneNormalTex,p.xz*1.41).rg-.5;
   vec2 d=texture(stoneNormalTex,p.xy*1.41).rg-.5;
   vec3 fleck=vec3(0.,a.y,a.x)*axis.x+vec3(b.x,0.,b.y)*axis.y+vec3(d,0.)*axis.z;
   float fault=texture(wallTex,vec2(.321*(p.x+p.z),1.524*(p.y+.174*p.x-.135*p.z))+.113*rock.rg).r;
   float cavity=smoothstep(.278,.631,.57*rock.r+.43*pore);
   float lace=smoothstep(.518,.766,.266*fault+.547*rock.g+.28*pore+.112*n.y);
   c=pigment.rgb*(.538+.657*rock.g+.306*fault+.33*pore)*(.643+.461*cavity);
   c*=1.+.67*lace;
   n=normalize(n+1.33*fleck);
   spec=.055*cavity;
 }
 result=vec4(lit(world,n,c,spec,17.),1.);
}`);
const lifeVertex=`
layout(location=0) in vec3 origin;
layout(location=1) in vec4 transform;
layout(location=2) in vec3 position;
layout(location=3) in vec3 normal;
layout(location=4) in vec4 surface;
out vec3 world,N,model;
out vec4 pigment;
out float tone;
void main(){
 mat2 spin=mat2(transform.x,-transform.y,transform.y,transform.x);
 vec3 p=position;
 float phase=dot(origin.xz,vec2(17.11,6.75))+clock*1.34;
 if(surface.w<2.5){
   float soft=max(0.,p.y-1.016);
   p.x+=.007*sin(phase*.33+p.y*3.)*p.y*p.y+soft*.068*sin(phase);
   p.z+=soft*.076*cos(phase*.87);
 }else if(surface.w>4.5){
   // The walking legs stay planted. Only the antennae, claws and
   // mouthparts sweep through the passing water.
   float reach=max(0.,p.z-.085);
   if(surface.w>5.5)p.x+=sin(phase+7.*p.z)*reach*.178;
   p.y+=sin(phase*.79+3.8*p.z+10.*p.x)*reach*.072;
 }
 model=position;
 p.xz=spin*p.xz;
 world=origin+p*transform.z;
 N=normal;
 N.xz=spin*normal.xz;
 pigment=surface;
 tone=transform.w;
 gl_Position=projectPoint(world);
}`;
W.register('seepLife',lifeVertex,`
in vec3 world,N,model;
in vec4 pigment;
in float tone;
out vec4 result;
`+light+`
void main(){
 vec3 n=normalize(N+vec3(.0001,0.,0.));
 vec3 c=pigment.rgb;
 float spec=.089,sharp=23.;
 if(pigment.a<1.5){
   float ridges=model.y*246.+7.2*sin(model.y*8.)+model.z*11.;
   float rib=sin(ridges)*(1.-smoothstep(1.,3.,fwidth(ridges)));
   float old=1.-smoothstep(.04,.983,model.y);
   c*=mix(vec3(1.),vec3(.551,.481,.365),old)+.065*rib;
   spec=.07;
 }else if(pigment.a<2.5){
   float fold=sin(646.*model.x+39.*model.y+141.*model.z);
   c*=.934+.124*fold;
   spec=.13;
 }else if(pigment.a<3.5){
   // Concentric growth marks cross both valves. The exposed lip has a
   // bronze edge and a fine dark seam where the shell closes.
   float t=pigment.r;
   float angle=abs(pigment.g);
   float arc=93.*t+1.62*sin(17.*t)+3.21*model.z;
   float grooves=sin(arc)*(1.-smoothstep(1.,3.6,fwidth(arc)));
   float rim=1.-smoothstep(.022,.25,angle);
   float seam=1.-smoothstep(.002,.075,angle);
   c=mix(vec3(.094,.09,.066),vec3(.147,.162,.184),t);
   c+=vec3(.073,.038,.009)*smoothstep(.58,.985,t);
   c=mix(c,vec3(.51,.373,.208),rim*.846);
   c*=.743+.331*t+.114*grooves-.426*seam;
   c+=vec3(.018,.033,.057)*pow(max(0.,1.-abs(dot(n,normalize(eye-world)))),2.);
   spec=.281+.057*grooves;
   sharp=32.;
 }else{
   c*=.74+.283*smoothstep(0.,.082,model.y);
   spec=pigment.a<4.5?.514:.126;
   sharp=pigment.a<4.5?51.:19.;
 }
 result=vec4(lit(world,n,c*tone,spec,sharp),1.);
}`);
// Small, pinched gas pockets. The empty centre reveals whatever is
// behind each bubble. The thin reflective rim carries real scene depth.
W.register('seepGas',`
layout(location=0) in vec3 origin;
layout(location=1) in vec4 seed;
out vec2 disc;
out float gleam;
void main(){
 float cycle=fract(clock*seed.z+seed.x);
 float h=cycle*seed.w;
 float phase=seed.x*113.+h*8.23;
 float spread=.012+.023*h;
 vec3 p=origin+vec3(.049*h+spread*sin(phase),h,spread*cos(phase*.836));
 disc=vec2(float(gl_VertexID%2),float(gl_VertexID/2))*2.-1.;
 vec2 axes=vec2(1.+.127*sin(phase),.84+.12*cos(phase));
 float r=seed.y*(1.-smoothstep(.64,1.,cycle))*(.69+.31*smoothstep(.0,.26,h));
 gl_Position=projectPoint(p+r*(right*disc.x*axes.x+up*disc.y*axes.y));
 gleam=.669+.258*sin(phase*1.32);
}`,`
in vec2 disc;
in float gleam;
out vec4 result;
void main(){
 float r=length(disc);
 float flash=1.-smoothstep(.074,.366,length(disc-vec2(-.278,.469)));
 if(r>.964||(r<.691&&flash<.161))discard;
 float edge=(1.-smoothstep(.81,.972,r))*smoothstep(.612,.827,r);
 float arc=.182+.558*abs(disc.y-.18*disc.x);
 result=vec4(vec3(.828,.894,.882)*(.103+gleam*(arc*edge+.986*flash)),1.);
}`);

// Height on the rendered triangular bottom. Both grids share this vertex
// at the centre of the terrace, so all coordinates below are local metres.
function bottom(field,x,z){
 const s=field.step,a=floor(x/s)*s,b=floor(z/s)*s,u=(x-a)/s,v=(z-b)/s;
 const l=field.height(X+a,Z+b+s),r=field.height(X+a+s,Z+b);
 return u+v<=1?field.height(X+a,Z+b)*(1-u-v)+u*r+v*l:
    field.height(X+a+s,Z+b+s)*(u+v-1)+(1-u)*l+(1-v)*r;
}
function terrain(field,lite){
 const rnd=W.random(986315),r=(a,b)=>mix(a,b,rnd()),stone=W.craft();
 const beds=new Map();
 // Cache the upper faces in half-metre cells to seat small animals
 // directly on the broken rock surface.
 function indexFace(a,b,c){
   const dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2],det=dx*ez-dz*ex;
   if(det>=-1e-8)return;
   const tri={a,ux:ez/det,uz:-ex/det,vx:-dz/det,vz:dx/det,dy:b[1]-a[1],ey:c[1]-a[1]};
   for(let i=floor(2*min(a[0],b[0],c[0]));i<=floor(2*max(a[0],b[0],c[0]));i++)
    for(let j=floor(2*min(a[2],b[2],c[2]));j<=floor(2*max(a[2],b[2],c[2]));j++){
      const id=i+128*j;
      if(!beds.has(id))beds.set(id,[]);
      beds.get(id).push(tri);
    }
 }
 function floorAt(x,z){
   const q=hypot(x,z);
   return bottom(field,x,z)+.039+.013*sin(3.143*x+1.174*z)+.009*sin(3.388*z-1.414*x)
     -.159*clamp((q+.527*sin(z*2.1)+.76*cos(x*1.81)-10.92)/1.7,0,1);
 }
 function top(x,z){
   let y=floorAt(x,z);
   const faces=beds.get(floor(2*x)+128*floor(2*z));
   if(faces)for(const f of faces){
     const dx=x-f.a[0],dz=z-f.a[2],u=dx*f.ux+dz*f.uz,v=dx*f.vx+dz*f.vz;
     if(u>=0&&v>=0&&u+v<=1)y=max(y,f.a[1]+u*f.dy+v*f.ey);
   }
   return y;
 }
 function slab(x,z,w,d,h,yaw,n,ledge=false){
   const y=bottom(field,x,z),cs=cos(yaw),sn=sin(yaw);
   const pigment=shade(rnd()<.47?[.395,.377,.323,1]:[.298,.304,.286,1],r(.753,1.22));
   const dip=ledge?.019:r(-.148,.137),strike=ledge?-.023:r(-.118,.138);
   const lean=ledge?0:r(-.179,.227),leanZ=ledge?0:r(-.189,.15);
   const large=n>10,phase=r(0,TAU);
   const profile=large?[[0,1.049],[.287,1.042],[.567,.943],[.817,.917],[.963,.737],[1,.426]]:
      [[0,1.094],[.419,1.061],[.831,.872],[1,.61]];
   const layers=profile.length,outer=[],dark=[];
   for(let i=0;i<n;i++){
      const a=TAU*(i+r(-.231,.231))/n;
      const rough=.124*sin(3*a+phase)+.061*cos(7*a-phase)+r(-.116,.106);
      const rise=.092*sin(5*a+phase)+.063*cos(2*a)+r(-.043,.07);
      const row=[];
      for(let j=0;j<layers;j++){
         const [t,s]=profile[j];
         const eroded=s*(1.+rough+r(-.101,.099));
         const u=w*(sin(a)*eroded+lean*t),v=d*(cos(a)*eroded+leanZ*t);
         const chipped=rise+r(-.069,.062);
         const alt=j?y+h*(t+chipped*(ledge&&j>=layers-2?.091:1.))+dip*u+strike*v:y-.19-h*.126;
         row.push([x+cs*u+sn*v,alt,z+cs*v-sn*u]);
      }
      outer.push(row);dark.push(rough);
   }
   const center=[x+cs*w*lean+sn*d*leanZ,y+h*(ledge?1:1.078),z+cs*d*leanZ-sn*w*lean];
   const start=stone.count();
   for(let i=0;i<n;i++){
      const prev=outer[(i+n-1)%n],next=outer[(i+1)%n],row=outer[i];
      for(let j=0;j<layers;j++){
         const [u,v,s]=row[j];
         const edge=sub(next[j],prev[j]);
         const lift=sub(j===layers-1?center:row[j+1],row[max(0,j-1)]);
         const norm=unit(cross(edge,lift));
         const tone=(.569+.431*profile[j][0])*(.986+dark[i]*.71)*r(.832,1.132);
         stone.vertex([X+u,v,Z+s],norm,shade(pigment,tone));
      }
   }
   const middle=stone.vertex([X+center[0],center[1],Z+center[2]],[0,1,0],pigment);
   for(let i=0;i<n;i++){
      const next=(i+1)%n,a=outer[i],b=outer[next],p=start+i*layers,q=start+next*layers;
      for(let j=0;j<layers-1;j++){
         stone.face(p+j,q+j,p+j+1);indexFace(a[j],b[j],a[j+1]);
         stone.face(p+j+1,q+j,q+j+1);indexFace(a[j+1],b[j],b[j+1]);
      }
      stone.face(p+layers-1,q+layers-1,middle);
      indexFace(a[layers-1],b[layers-1],center);
   }
 }
 // Fractured carbonate pavements. A shallow diagonal split between the
 // near ledges leads to a second outcrop beyond the camera lamp.
 const outcrops=[
   [-.33,1.62,.593,.456,.421,-.24,true],[-.967,.063,.842,.66,.391,-.69],
   [1.27,.56,.767,.567,.193,.41],[.91,-.63,.89,.471,.529,1.197],
   [-1.89,1.05,.851,.426,.54,-.52],[-2.64,.171,1.39,.745,.834,.92],
   [-3.19,-.831,.785,1.17,1.891,-.66],[-2.15,-1.74,1.054,.752,1.173,.147],
   [-1.81,-.69,.618,.731,.973,.69],[2.984,-1.268,1.49,.972,.886,-.78],
   [2.741,.393,.813,.697,.861,.41],[1.821,-1.382,.796,.768,.571,-.28],
   [3.463,-2.673,1.447,.89,1.734,.79],[4.587,-2.246,1.193,1.037,1.342,-.318],
   [-.433,-3.873,1.159,.864,.626,.521],[.948,-4.113,1.043,1.276,.433,.318],
   [-2.61,-4.66,1.092,1.87,1.843,-.31],[-3.43,-5.719,1.799,1.131,2.77,-.738],
   [2.36,-5.89,1.618,1.513,1.193,.81],[2.939,-6.411,.983,.947,1.949,.31],
   [5.962,2.196,1.52,1.16,1.14,.141],[-5.934,2.921,1.116,.987,1.73,.51],
   [-2.462,5.994,1.312,.993,.647,.773],[4.727,6.39,1.212,1.166,1.082,-.526],
   [-7.451,-4.116,1.966,1.126,2.067,.916],[-.34,-9.274,1.947,1.221,1.096,.373],
   [7.46,-6.34,1.327,1.67,1.441,-.85],[-7.82,6.73,1.214,.928,.98,-.644]
 ];
 for(const [x,z,w,d,h,yaw,ledge] of outcrops){
   slab(x,z,w,d,h,yaw,lite?15:21,ledge);
   if(ledge)continue;
   for(let k=0;k<(lite?2:4);k++){
     const a=r(0,TAU),s=r(.217,.621),u=w*sin(a)*r(.753,1.39),v=d*cos(a)*r(.699,1.367);
     const px=x+u*cos(yaw)+v*sin(yaw),pz=z+v*cos(yaw)-u*sin(yaw);
     slab(px,pz,w*s,d*s*r(.771,1.29),h*s*r(.61,1.338),yaw+r(-.667,.591),lite?7:9);
   }
 }
 // Chips shed from the carbonate edges gather in small fans on the
 // sediment. Their buried bases stay below the mud on both grids.
 for(const [x,z,w,d] of [
   [.034,.761,.219,.697],[.861,2.086,.417,.428],[-1.426,1.641,.56,.638],
   [-2.811,1.433,.891,.796],[2.265,1.337,.497,.624],[-.811,-2.093,.617,.826],
   [-1.109,3.544,.964,.528],[1.972,3.796,.941,.396],[-3.638,3.727,1.16,.698],
   [3.952,1.297,.73,.494],[-5.63,-1.927,.847,.765],[.516,-6.839,.938,.748],
   [-.811,6.143,.889,.763],[5.666,-4.47,.943,.81]
 ]){
    for(let i=0;i<(lite?12:22);i++){
       const phase=r(0,TAU),spread=sqrt(rnd());
       const a=x+w*spread*sin(phase),b=z+d*spread*cos(phase),h=floorAt(a,b);
       if(top(a,b)>h+.014)continue;
       const size=r(.023,.156)*(1.-spread*.576),rise=size*r(.391,.891);
       const pigment=shade([.392,.37,.333,1],r(.496,1.414));
       const first=stone.count(),n=5,points=[];
       for(let j=0;j<2;j++)for(let k=0;k<n;k++){
          const angle=phase+TAU*k/n+r(-.149,.173);
          const s=(j?.707:1)*size*r(.762,1.147);
          const u=sin(angle),v=cos(angle);
          const height=j?rise*r(.479,.936):-.025;
          points.push([a+u*s,h+height,b+.777*v*s]);
          stone.vertex([X+a+u*s,h+height,Z+b+.777*v*s],unit([u,j?1.:.16,v]),shade(pigment,j?1.:.56));
       }
       stone.bridge(first,first+n,n);
       const cap=stone.vertex([X+a+.092*size,h+rise,Z+b],[0,1,0],pigment);
       for(let k=0;k<n;k++){
          const l=(k+1)%n;
          stone.face(first+n+k,first+n+l,cap);
          indexFace(points[k],points[l],points[k+n]);
          indexFace(points[k+n],points[l],points[l+n]);
          indexFace(points[k+n],points[l+n],[a+.092*size,h+rise,b]);
       }
    }
 }
 return {rock:stone.finish({key:'seepCrust',seepSolid:true}),floorAt,top};
}
// Sweep a section through an arbitrary path. Use one shared normal at
// each crease-free vertex, including at the seam around the profile.
function skin(m,n,rows,crown){
 const k=rows.length-1;
 for(let j=0;j<=k;j++){
   const start=m.count();
   for(let i=0;i<n;i++){
      const edge=sub(rows[j][(i+1)%n][0],rows[j][(i+n-1)%n][0]);
      const rise=sub(rows[min(k,j+1)][i][0],rows[max(0,j-1)][i][0]);
      const q=rows[j][i];
      m.vertex(q[0],unit(cross(edge,rise)),q[1]);
   }
   if(j)m.bridge(start-n,start,n);
 }
 if(crown){
   for(let i=0;i<n;i++)m.tri(rows[k][i][0],rows[k][(i+1)%n][0],crown[0],crown[1]);
 }
}
const ring=(n,fn)=>Array.from({length:n},(_,i)=>fn(TAU*i/n,i));
function tubeworm(lite,id){
 const m=W.craft(),n=lite?5:6,k=lite?6:9;
 const tilt=[.124,.264,.073,.49][id],sway=[.051,.033,.072,.094][id];
 const radius=[.022,.024,.025,.019][id],height=[.151,.119,.188,.029][id];
 const tissue=id===2?[.87,.243,.166,2]:[.854,.097,.078,2];
 const tube=id===3?[.793,.723,.59,1]:[.953,.915,.827,1];
 const curve=t=>[tilt*t*t+.047*sin(t*6.5+id)*t,t,sway*sin(7.5*t+id)*t+.053*t];
 const normal=unit(sub(curve(1),curve(.971)));
 const axis=unit(cross(normal,[0,0,1])),other=cross(axis,normal);
 const mouth=curve(1);
 const point=(a,h,r)=>{
   const p=ray(mouth,normal,h);
   return ray(ray(p,axis,r*sin(a)),other,r*cos(a));
 };
 const rows=W.span(k,t=>{
    const h=mix(-.108,1,t),p=curve(h);
    return ring(n,a=>[[p[0]+sin(a)*radius*(.72+t*.28),p[1],p[2]+cos(a)*radius*(.72+t*.28)],tube]);
 });
 for(const [h,w] of [[.029,1.22],[.038,.873]]){
   rows.push(ring(n,a=>[point(a,h,radius*w),shade(tube,h>.03?.864:1.103)]));
 }
 skin(m,n,rows);
 const b=lite?6:10,plume=[];
 for(const [t,w,v] of [[0,.73,.44],[.36,1.071,1.09],[.789,1.164,.887],[1,.773,1.16],[.774,.251,.472]]){
    if(lite&&t===.36)continue;
    plume.push(ring(b,(a,i)=>{
       const crest=t*t*(.123*cos(2*a+id)+.054*sin(3*a));
       const r=radius*w*(1.+.102*cos(a*3.)-.126*(i%2));
       const tip=point(a,.021+height*(t+crest),r);
       tip[0]+=.026*t*t;
       tip[2]+=.011*sin(id+3.77*t);
       return [tip,shade(tissue,v*(i%2?.712:1.106))];
    }));
 }
 const center=point(0,.021+.703*height,0);
 center[0]+=.017;center[2]+=.011*sin(id+2.74);
 skin(m,b,plume,[center,shade(tissue,.412)]);
 return m;
}
function mussel(lite,standing){
 const m=W.craft(),n=lite?6:8,rows=[],tilt=standing?.661:1.134;
 for(const [t,w] of [[0,.19],[.29,.621],[.67,1],[.882,.849],[.971,.441]]){
    if(lite&&t===.29)continue;
    rows.push(ring(n,a=>{
       const u=sin(a),v=cos(a),s=.057*w*v+.016*t*t;
       return [[.045*w*u,.013+(t*.25-.041)*cos(tilt)-s*sin(tilt),
          (t*.25-.041)*sin(tilt)+s*cos(tilt)],[t,u,v,3]];
    }));
 }
 skin(m,n,rows,[[0,.013+.21*cos(tilt)-.016*sin(tilt),.21*sin(tilt)+.016*cos(tilt)],[1,0,0,3]]);
 return m;
}
// Anchor the narrow hinge and turn each valve onto a supported patch
// of its own ledge. A sharp step can occur inside one shell length.
function settle(top,x,z,angle,size,upright){
 let best,cost=Infinity;
 for(let j=0;j<15;j++){
   const a=angle+j*2.4,dx=sin(a)*size,dz=cos(a)*size;
   const u=x+(j>6?.107*dz:0),v=z-(j>6?.107*dx:0);
   const h=top(u,v),heel=top(u-.029*dx,v-.029*dz);
   const tip=top(u+.146*dx,v+.146*dz);
   const score=abs(h-heel)*1.31+abs(tip-h-(upright?.029:0)*size)+(j>6?.015:0);
   if(score<cost){
     cost=score;
     best=[X+u,h-(upright?.017:.009)*size,Z+v,a];
     if(cost<.018)break;
   }
 }
 return best;
}
function lobster(lite){
 const m=W.craft(),legs=lite?4:5,shell=lite?8:12;
 const pearl=[.946,.864,.754,5],pink=[.899,.59,.418,5],ivory=[1.,.962,.862,5];
 const eye=[.069,.042,.036,4],whisker=[.907,.705,.549,6];
 const segment=(a,b,ra,rb,c)=>m.rod(a,b,ra,c,legs,rb);
 function oval([x,y,z],w,h,d,c,n){
   const lower=m.vertex([x,y-h,z],[0,-1,0],c);
   const upper=m.vertex([x,y+h,z],[0,1,0],c);
   for(let j=0;j<3;j++){
      const first=m.count(),v=(j-1)*.707107,rad=sqrt(1-v*v);
      for(let i=0;i<n;i++){
        const a=TAU*i/n,u=rad*sin(a),s=rad*cos(a);
        m.vertex([x+u*w,y+h*v,z+s*d],unit([u/w,v/h,s/d]),c);
      }
      if(j)m.bridge(first-n,first,n);
      if(j===0||j===2)for(let i=0;i<n;i++){
         const a=first+i,b=first+(i+1)%n;
         if(j===0)m.face(b,a,lower);else m.face(a,b,upper);
      }
   }
 }
 const joint=(pt,r,c)=>oval(pt,r,r*.91,r*.916,c,legs);
 // The broad carapace narrows behind the eye stalks. A fan of short
 // abdominal plates turns down and under the thorax.
 const shellRows=[];
 for(const [z,y,w,h,brightness] of [
   [-.074,.044,.033,.017,.713],[-.053,.054,.051,.028,.923],[-.016,.061,.055,.032,.971],
   [.038,.064,.047,.029,1.04],[.066,.06,.034,.02,.932],[.074,.058,.018,.013,.741]
 ]){
    shellRows.push(ring(shell,a=>{
       const ridge=1+.043*cos(4*a);
       return [[w*sin(a),y-h*cos(a)*ridge,z],shade(pearl,(.847-.178*cos(a))*brightness)];
    }));
 }
 skin(m,shell,shellRows,[[0,.059,.075],pearl]);
 for(let j=0;j<5;j++){
    const f=j/4;
    const p=[0,.055-.036*f*f,-.068-.052*sin(1.67*f)];
    oval(p,.046-.016*f,.017-.007*f,.016-.005*f,shade(pearl,1-.153*f),lite?6:9);
 }
 segment([0,.071,.048],[0,.063,.108],.011,.001,pearl);
 for(const side of [-1,1]){
    const p=(x,y,z)=>[side*x,y,z];
    for(let j=0;j<3;j++){
       const z=.027-.035*j,reach=.145-.007*j;
       const hip=p(.032,.041,z),knee=p(.079,.062,z-.015*j);
       const elbow=p(reach-.032,.067,z+.049-.051*j);
       const ankle=p(reach,.026,z+.073-.072*j),toe=p(reach+.014,-.003,z+.093-.082*j);
       segment(hip,knee,.009,.007,pink);
       segment(knee,elbow,.008,.0069,pearl);
       segment(elbow,ankle,.0069,.0049,ivory);
       segment(ankle,toe,.0059,.0008,pink);
       joint(elbow,.0075,pearl);
    }
    const root=p(.031,.038,.036),knee=p(.082,.04,.059);
    const elbow=p(.117,.069,.097+(side===1?.013:0)),wrist=p(.088,.062,.15);
    const palm=p(.073,.069,.187),thumb=p(.093,.072,.222);
    segment(root,knee,.011,.009,pink);
    segment(knee,elbow,.011,.009,pearl);
    joint(elbow,.011,pink);
    segment(elbow,wrist,.009,.0115,ivory);
    segment(wrist,palm,.012,.016,pearl);
    joint(palm,.0155,pearl);
    segment(palm,thumb,.011,.005,ivory);
    segment(thumb,p(.085,.075,.239),.005,.0007,pink);
    segment(palm,p(.061,.077,.212),.008,.0057,pearl);
    segment(p(.061,.077,.212),p(.071,.074,.234),.0057,.0007,pink);
    const stalk=p(.029,.084,.076);
    segment(p(.019,.062,.048),stalk,.009,.0057,pink);
    joint(stalk,.0089,eye);
    const antenna=[p(.022,.054,.064),p(.059,.098,.113),p(.107,.122,.171),p(.157,.137,.228),p(.221,.139,.272)];
    m.tube(antenna,[.0037,.0021,.0016,.0011,.0004],whisker,4);
    m.tube([p(.009,.064,.076),p(.015,.075,.114),p(.036,.06,.15)],[.0026,.0016,.0006],whisker,4);
    for(let j=0;j<4;j++){
       const z=-.038+.018*j;
       segment(p(.044,.067,z),p(.063,.079,z+.014),.005,.0006,ivory);
    }
 }
 return m;
}
// Find contiguous support for all six walking legs. A good shelf in
// one grid may be a cleft in the other, especially near broken edges.
function perch(top,x,z,yaw,size){
 const c=cos(yaw)*size,s=sin(yaw)*size;
 let best,score=Infinity;
 for(let i=0;i<130;i++){
   const radius=.071*sqrt(i),a=x+radius*sin(2.4*i),b=z+radius*cos(2.4*i);
   const y=top(a,b);
   let low=y,high=y;
   for(const side of [-1,1])for(let j=0;j<3;j++){
     const u=side*(.159-.007*j),v=.12-.117*j;
     const h=top(a+c*u+s*v,b+c*v-s*u);
     low=min(low,h);high=max(high,h);
   }
   const front=top(a+.187*s,b+.187*c);
   const cost=high-low+.035*radius+max(0,front-y-.022);
   if(cost<score){
      best=[X+a,.5*(low+high)+.003*size,Z+b];score=cost;
      if(score<.011)break;
   }
 }
 return best;
}
function sediment(site,lite,beds,colonies,vents){
 const m=W.craft(),steps=lite?48:80,spacing=24/steps;
 const {floorAt,top}=site;
 for(let j=0;j<=steps;j++)for(let i=0;i<=steps;i++){
   const x=-12+i*spacing,z=-12+j*spacing,h=floorAt(x,z);
   const normal=unit([floorAt(x-.08,z)-floorAt(x+.08,z),.16,floorAt(x,z-.08)-floorAt(x,z+.08)]);
   let shadow=0,mat=0;
   for(const [a,b,w,d] of beds){
     const s=((x-a)/w)**2+((z-b)/d)**2;
     shadow=max(shadow,.702*exp(-1.4*s));
     mat=max(mat,.912*exp(-.466*s));
   }
   for(const [a,b,w,d] of colonies){
     const s=((x-a)/w)**2+((z-b)/d)**2;
     shadow=max(shadow,.589*exp(-s));
     mat=max(mat,.869*exp(-.231*s));
   }
   for(const [a,b] of vents)mat=max(mat,1.171*exp(-.377*((x-a)**2+(z-b)**2)));
   let rock=0;
   for(let k=0;k<6;k++){
     const a=TAU*k/6;
     rock+=clamp((top(x+.364*sin(a),z+.364*cos(a))-h)*3.,0,1);
   }
   shadow=max(shadow,min(.721,.169*rock));
   mat=max(mat,.684*exp(-.151*(x+.167*z+sin(.984*z))**2));
   const edge=clamp((hypot(x,z)-7.36)*.297,0,1);
   m.vertex([X+x,h,Z+z],normal,[1-shadow,mat*(1-edge),edge,0]);
   if(i&&j){
      const c=m.count()-1,b=c-1,a=b-steps-1;
      if(hypot(x,z)<13.6){m.face(a,b,a+1);m.face(b,c,a+1)}
   }
 }
 return m.finish({key:'seepCrust'});
}
// Bake soft, local contact into the irregular vertices under each bed.
// The shell has support at its hinge and casts shade towards the lip.
function contacts(rock,soft){
 const cells=new Map(),key=(x,z)=>floor(2*x)+128*floor(2*z);
 for(const m of soft){
    const shell=m.shape[9]===3,tube=m.shape[9]===1,t=m.vertices;
    for(let i=0;i<t.length;i+=7){
      const w=t[i+5],reach=shell?.071*w:0;
      const x=t[i]+t[i+4]*reach,z=t[i+2]+t[i+3]*reach;
      const id=key(x,z);
      if(!cells.has(id))cells.set(id,[]);
      cells.get(id).push([x,t[i+1],z,1/((shell?.163:tube?.109:.159)*w)**2]);
    }
 }
 const v=rock.vertices;
 for(let j=0;j<v.length;j+=10){
    const x=v[j],y=v[j+1],z=v[j+2],id=key(x,z);
    let shade=0;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
       const list=cells.get(id+a+128*b);
       if(list)for(const q of list){
         const d=((q[0]-x)**2+(q[1]-y)**2+(q[2]-z)**2)*q[3];
         if(d<2)shade+=.379*(1.-d*.5)**2;
       }
    }
    const tint=1.-min(.549,shade);
    v[j+6]*=tint;v[j+7]*=tint;v[j+8]*=tint;
 }
}
W.seep=field=>{
 const lite=field.n===513,site=terrain(field,lite),{top}=site;
 const rnd=W.random(287315),r=(a,b)=>mix(a,b,rnd());
 const groups=[];
 function population(shape){
   const g=W.repeats(shape,bounds,'seepLife');
   groups.push(g);return g;
 }
 const worms=[0,1,2,3].map(i=>population(tubeworm(lite,i)));
 const shells=[population(mussel(lite,true)),population(mussel(lite,false))];
 const crabs=population(lobster(lite));
 // Positions, spread, peak tube lengths and counts. Shorter generations
 // spread out from the mature inner clumps.
 const colonies=[
   [-.916,.123,.413,.409,1.437,53],[1.179,.576,.378,.29,1.184,37],
   [-1.656,-.574,.419,.375,1.11,17],[.821,-1.017,.291,.38,.927,15],
   [2.73,-1.133,.563,.571,1.294,24],[-2.831,.099,.474,.329,.926,17],
   [-.429,-3.791,.61,.569,1.184,28],[2.286,-5.477,.591,.597,1.341,18],
   [-3.768,-4.971,.586,.439,.783,14],[4.717,6.434,.44,.429,1.217,14],
   [-2.563,5.689,.493,.394,1.042,13],[-5.651,2.492,.341,.417,.958,11]
 ];
 for(const [a,b,w,d,height,count] of colonies){
   const n=lite?Math.ceil(count*.767):count;
   for(let j=0;j<n;j++){
     const f=sqrt((j+.56)/n),angle=2.39996*j+r(-.136,.136);
     const x=a+w*f*sin(angle),z=b+d*f*cos(angle);
     const size=height*r(.694,1.182)*(1-.429*f*f);
     const id=rnd()<.107?3:floor(3*rnd());
     worms[id].add(X+x,top(x,z)-.019,Z+z,angle+r(-.86,.752),size,r(.713,1.019));
   }
 }
 const beds=[
   [-.813,.972,.659,.468,59],[.458,1.541,.428,.592,42],[-1.213,1.899,.617,.633,54],
   [1.48,1.043,.481,.594,45],[.393,-.374,.426,.603,45],[-.327,-1.136,.682,.458,43],
   [1.984,.317,.41,.576,34],[-2.023,-.312,.448,.386,32],[-2.337,1.269,.683,.533,39],
   [1.954,-1.966,.791,.574,46],[-1.36,-3.474,.742,.549,43],[2.141,4.628,.612,.447,31],
   [-3.027,5.113,.726,.487,29]
 ];
 for(const [a,b,w,d,count] of beds){
   const n=lite?Math.ceil(count*.72):count,drift=r(0,TAU);
   for(let j=0;j<n;j++){
     const f=sqrt((j+.5)/n),angle=2.39996*j+r(-.158,.158);
     const x=a+w*f*sin(angle),z=b+d*f*cos(angle);
     const upright=rnd()<.76-.371*f*f;
     const scale=r(.642,1.381)*(1-.221*f*f);
     const base=settle(top,x,z,drift+r(-1.662,1.78),scale,upright);
     shells[upright?0:1].add(...base,scale,r(.697,1.284));
   }
 }
 const visitors=[
    [-.318,1.586,.654,1.43],[.498,.502,-.737,1.04],[-1.737,1.17,.454,1.142],
    [1.917,-.787,-.953,1.157],[-.286,-2.547,-2.446,1.086],[2.117,3.981,.245,.893],
    [-3.086,4.45,2.617,1.038]
 ];
 for(const [x,z,yaw,size] of visitors.slice(0,lite?5:7)){
    crabs.add(...perch(top,x,z,yaw,size),yaw,size,r(.869,1.036));
 }
 const vents=[[.026,.021,4.91,46],[-.321,-1.984,3.664,22],[1.638,-3.474,5.881,33],[-2.572,5.403,4.112,21]];
 const gas=[];
 for(const [a,b,h,count] of vents){
    for(let j=0;j<(lite?.711:1)*count;j++){
      const x=a+r(-.079,.071),z=b+r(-.057,.047);
      gas.push(X+x,top(x,z)-.019,Z+z,rnd(),r(.004,.019),r(.164,.347)/h,h);
    }
 }
 const bubbles={key:'seepGas',layout:[3,4],vertices:new Float32Array(gas),instances:gas.length/7};
 const soft=groups.map(g=>({...g.finish(),cluster:true}));
 contacts(site.rock,soft);
 return [site.rock,sediment(site,lite,beds,colonies,vents),...soft,bubbles]
    .map(m=>({...m,bounds,subsea:-863,range:55}));
};
W.seepPoint=(field,aspect=16/9)=>{
 const portrait=clamp((1.22-aspect)/.79,0,1);
 const x=X+.083,z=Z+3.023+1.224*portrait;
 const y=max(bottom(field,x-X,z-Z),field.height(x,z))+1.719;
 return {x,y,z,yaw:.054,pitch:.285-.112*portrait};
};
})();
