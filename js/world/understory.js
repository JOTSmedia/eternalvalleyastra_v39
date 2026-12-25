'use strict';
// Short-range forest floor. Spread clusters around actual trunks, following
// the triangulated ground. These locations never represent parcels.
(() => {
const W=EV.world;
const {abs,cos,sin,min,max,sqrt,floor,PI}=Math;
const {ray,lerp,unit,sub,cross,TAU}=W;
const models=new Map();
function plant(kind,lite){
 const key=2*kind+Number(lite);
 if(models.has(key))return models.get(key);
 const m=W.craft(),{tube,vertex,face}=m;
 const roll=W.random(7684+3691*kind),r=(a,b)=>a+(b-a)*roll();
 const up=[0,1,0],wood=[.278,.208,.111,.21];
 const polar=(a,s,h)=>[s*sin(a),h,s*cos(a)];
 const tone=(c,g,q)=>[c[0]*g,c[1]*g,c[2]*g,q];
 function blade(p,q,bend,w,hue,flex,broad=false){
    const forward=unit(sub(q,p));
    const lateral=unit(cross(up,forward));
    const across=unit(ray(lateral,up,r(-.894,.83)));
    const normal=unit(cross(forward,across));
    const mid=ray(lerp(p,q,.434),up,bend);
    if(broad){
       const point=(p,n,u,t,l)=>vertex(p,n,[hue[0]*l,hue[1]*l,.5+.5*u,2+t]);
       let prev=point(p,normal,0,0,.576);
       const steps=lite?2:4;
       for(let j=1;j<=steps;j++){
          const t=j/(steps+1);
          const g=lerp(p,q,t);
          g[1]+=bend*4*t*(1.-t);
          const width=w*(.806+.176*t)*sin(PI*t)**.672;
          const left=point(ray(g,across,-width),unit(ray(normal,across,-.364)),-1,t,.756+.307*t);
          const right=point(ray(g,across,width),unit(ray(normal,across,.334)),1,t,.887+.318*t);
          if(j===1)face(prev,left,right);
          else{face(prev,left,prev+1);face(prev+1,left,right)}
          prev=left;
       }
       face(prev,point(q,unit(ray(normal,forward,.427)),0,1.,1.19),prev+1);
       return;
    }
    const v=vertex(p,normal,tone(hue,.568,flex*.813));
    const b=vertex(ray(mid,across,w),unit(ray(normal,across,.437)),tone(hue,.864,flex));
    const c=vertex(ray(mid,across,-w),unit(ray(normal,across,-.49)),tone(hue,1.026,flex));
    const tip=vertex(q,unit(ray(normal,forward,.523)),tone(hue,1.188,flex));
    face(v,b,c);face(b,tip,c);
 }
 if(kind===0){
    // Pinnate fern whorls, all leaflets start along the real curved rachis.
    const n=lite?5:8,steps=lite?7:10;
    for(let j=0;j<n;j++){
       const a=2.39997*j+r(-.21,.21);
       const length=r(.335,.743),rise=r(.507,.862);
       const tilt=r(.274,.799),phase=r(-.172,.183);
       const curve=W.span(steps,t=>{
          const h=rise*(1.-(1.-t)**2)-tilt*length*t**3-.051;
          return polar(a+phase*t*t,length*(.183*t+.817*t*t),h);
       });
       const ribs=[.347,.437,.174,.942];
       tube(curve,t=>.008-.0069*t,ribs,3);
       const tint=tone([.223,.377,.106],r(.75,1.34),1);
       for(let k=1;k<steps;k++){
          const t=k/steps;
          for(const s of [-1,1]){
             const span=length*(.151+.156*sin(t*PI))*(1-t**4);
             const turn=a+s*(1.247-.389*t);
             const p=lerp(curve[k],curve[k+1],s===1?.034:.153);
             const q=ray(p,[sin(turn),r(-.43,.283)-.23*t,cos(turn)],span);
             blade(p,q,.03*length,span*.216,tint,.942);
          }
       }
    }
 }else if(kind===1){
    // Uneven grass tufts with a stiff basal sheath, blades and seed heads.
    for(let j=0;j<(lite?31:63);j++){
       const phi=j*2.39996+r(-.19,.19);
       const a=r(-PI,PI);
       const p=polar(phi,.407*sqrt(roll()),-.058);
       const h=r(.134,.472);
       const amber=j%11===4;
       const extent=r(.292,1.386),w=r(.006,.0176);
       const c=tone(amber?[.534,.414,.291]:[.328,.424,.151],r(.729,1.276),1.16);
       const q=ray(p,[sin(a)*extent,1.,cos(a)*extent],h);
       const side=polar(a+.5*PI,w,0.);
       const n=unit(polar(a,-1.,.67));
       const steps=lite?2:3;
       let root;
       for(let k=0;k<steps;k++){
          const t=k/steps;
          const mid=lerp(p,q,t*t);
          mid[1]=p[1]+h*(1.541*t-.541*t*t);
          const across=1.-.576*t*t;
          const f=.61+.66*t;
          const b=vertex(ray(mid,side,across),unit(ray(n,up,t*1.49)),tone(c,f,.33+t));
          vertex(ray(mid,side,-across),unit(ray(ray(n,side,19.),up,t*1.29)),tone(c,f+.143,.33+t));
          if(k){face(root,root+1,b);face(root+1,b+1,b)}
          root=b;
       }
       const tip=vertex(q,unit(ray(n,up,1.791)),tone(c,1.221,1.076));
       face(root,root+1,tip);
       if(amber)blade(q,ray(q,[sin(a),.483,cos(a)],.094),.004,.009,[.682,.625,.431],1.076);
    }
 }else{
   // Low woody runners and overlapping oval leaves in two cohorts.
   const n=lite?4:6;
   for(let i=0;i<n;i++){
      const a=2.39997*i,h=r(.147,.596);
      const p=polar(a,.076,-.042),mid=polar(a,.127,h*.636),top=polar(a+.413,r(.187,.42),h);
      tube([p,mid,top],[.017,.012,.004],wood,3);
      for(let j=0;j<7;j++){
         const start=lerp(mid,top,(j+.291)/7);
         const angle=a+(j%2===0?1:-1)*r(.449,1.617);
         const end=ray(start,[sin(angle),r(-.561,.326),cos(angle)],r(.168,.266));
         blade(start,end,.047,r(.038,.076),tone([.179,.286,.118],r(.571,1.29),1),.58,true);
      }
   }
 }
 const shape=m.finish();
 models.set(key,shape);
 return shape;
}


// Read the two triangles used for the fine, dry ground. Omit raised
// terraces, narrow shoreline refinements and the nonuniform spillway rows.
function soil(f,x,z){
 const {n,data,step}=f;
 let u=(x+2048)/step,v=(z+1776)/step;
 const i=floor(u),j=floor(v);
 if(i<1||j<1||i>=n-2||j>=n-2||n===513&&j>=109&&j<=116)return null;
 u-=i;v-=j;
 const back=u+v>1;
 if(back){u=1-u;v=1-v}
 const index=((j+back)*n+i+back)*2,s=back?-2:2;
 const base=data[index],dx=data[index+s]-base,dz=data[index+n*s]-base;
 const k=(back?-1:1)/(16*step);
 if(data[index+1]>base-23||data[index+s+1]>base+dx-23||data[index+n*s+1]>base+dz-23)return null;
 if((dx*dx+dz*dz)*k*k>.393)return null;
 const y=(base+u*dx+v*dz)/16-256;
 if(y<6.7||y>303)return null;
 return [y,k*dx,k*dz];
}

const stride=10;
function floorBeds(f,sites,gardens=[],meadows=[]){
 const lite=f.n===513,step=21,radius=lite?76:99;
 const reach=radius+8;
 const all=new Map(),active=new Map();
 const plots=EV.gardens.filter(q=>q.water==null).map(q=>q.position);
 const walk=W.walkMargins(f);
 function clear(x,z){
    if(walk(x,z)||W.courtTrees(x,z,2.2))return false;
    for(const [a,,b] of plots)if(abs(a-x)<14.8&&abs(b-z)<14.8&&(a-x)**2+(b-z)**2<214)return false;
    return true;
 }
 // Store a negative index for each garden root. Avoid duplicating
 // the main six-column forest array when a garden exists.
 const planted=new Float32Array(gardens.reduce((n,g)=>n+g.length,0));
 let at=0;
 for(const row of gardens){planted.set(row,at);at+=row.length}
 const scatter=new Map();
 for(const [row,v] of meadows.entries())for(let j=0;j<v.length;j+=6){
    const id=floor(v[j]/step)*4096+floor(v[j+2]/step);
    if(!scatter.has(id))scatter.set(id,[]);
    scatter.get(id).push(row,j);
    if(!all.has(id))all.set(id,[]);
 }
 for(const trees of [sites,planted])for(let i=0;i<trees.length;i+=6){
    const x=trees[i],y=trees[i+1],z=trees[i+2];
    if(trees[i+4]===3||y<6.1||y>304||z>1110||z< -1420||x< -535&&z< -202)continue;
    const key=floor(x/step)*4096+floor(z/step);
    if(!all.has(key))all.set(key,[]);
    all.get(key).push(trees===sites?i:~i);
 }
 function bed(id){
    const items=all.get(id);
    if(!items)return null;
    if(active.has(id))return active.get(id);
    // A cell is generated from its own plants on demand. The seed is
    // independent of visit order and is stable after cache eviction.
    const rows=[[],[],[]];
    for(const index of items){
       const i=index<0?~index:index,trees=index<0?planted:sites;
       const x=trees[i],z=trees[i+2],size=trees[i+3],fir=trees[i+4]===0;
       const r=W.random(((x+2114)*71399+(z+1810)*3441547+trees[i+5]*389)|0);
       const light=.5+.5*sin(x*.161+.77*cos(z*.151));
       const count=5+floor((.789+r()*.51)*min(31,size*2.078));
       const span=min(5.317,.28*size+.721);
       const roll=r()*TAU;
       const warm=r();
        for(let t=0;t<count;t++){
          const a=roll+t*2.4+(r()-.5)*.649;
          const d=.021*size+span*(.139+.847*t/count)*(.63+r()*.561);
          const u=x+sin(a)*d,v=z+cos(a)*d;
          const base=soil(f,u,v);
          if(!base||!clear(u,v))continue;
          const k=r()*.72+light*.28;
          const kind=k<.291?fir||r()>.523?0:2:k>.859?2:1;
          // Retain an air pocket near the roots of taller trees.
          const wet=d<span*.612;
          const scale=min(1.,.737+size/34)*(kind===1?.868:.986)*(.619+r()*1.043)*(wet?1.14:1.017);
          const h=base[0],angle=TAU*r();
          if(abs(f.height(u,v)-h)>.195)continue;
          const tone=(.762+r()*.619)*(wet?.937:1.14);
          rows[kind].push(u,h,v,sin(angle),cos(angle),scale,tone,base[1],base[2],warm);
       }
    }
    // The grass at the reed line is anchored on the refined shore,
    // including places where the river grid cuts diagonally across
    // a cell. Align stems to the local slope as they emerge.
    const extra=scatter.get(id);
    if(extra&&W.surveyPair)for(let i=0;i<extra.length;i+=2){
       const v=meadows[extra[i]],j=extra[i+1];
       const x=v[j],y=v[j+1],z=v[j+2],s=v[j+3],kind=v[j+4],warm=v[j+5];
       if(!clear(x,z))continue;
       const a=W.surveyPair(f,x+.5,z)[0]-W.surveyPair(f,x-.5,z)[0];
       const b=W.surveyPair(f,x,z+.5)[0]-W.surveyPair(f,x,z-.5)[0];
       if(a*a+b*b>.463)continue;
       const angle=7.961*x+3.713*z;
       rows[kind].push(x,y,z,sin(angle),cos(angle),s,.826+.362*warm,a,b,warm);
    }
    const out=rows.map(x=>new Float32Array(x));
    if(active.size>313)active.delete(active.keys().next().value);
    active.set(id,out);
    return out;
 }
 return [0,1,2].map(kind=>{
    const shape=plant(kind,lite);
    const count=(lite?164:357)*(kind===1?3:1);
    const vertices=new Float32Array(stride*count);
    const bins=Array.from({length:4},()=>new Float32Array(stride*count));
    const sizes=new Int32Array(4);
    const range=radius*.818;
    const square=range**2;
    function visibleInstances(cam){
       if(cam.underwater||cam.inside||cam.atlas||cam.reflected||cam.eye[1]>330||cam.eye[1]<3||cam.distance>237)return 0;
       const [x,y,z]=cam.eye,{front,up,right}=cam,[a,b]=cam.lens;
       const aspect=sqrt(1+a*a),vert=sqrt(1+b*b);
       sizes.fill(0);
       for(let u=floor((x-reach)/step);u<=floor((x+reach)/step);u++)
         for(let v=floor((z-reach)/step);v<=floor((z+reach)/step);v++){
          const xx=step*(u+.5)-x,zz=step*(v+.5)-z;
          if(xx*xx+zz*zz>(reach+15)**2)continue;
          const row=bed(u*4096+v)?.[kind];
          if(!row)continue;
          for(let i=0;i<row.length;i+=stride){
             const dx=row[i]-x,dy=row[i+1]+.21-y,dz=row[i+2]-z;
             const d2=dx*dx+dy*dy+dz*dz;
             if(d2>=square)continue;
             const d=dx*front[0]+dy*front[1]+dz*front[2];
             const pad=1.36*row[i+5]+.39;
             if(d< -pad||abs(dx*right[0]+dy*right[1]+dz*right[2])>a*d+pad*aspect||
                abs(dx*up[0]+dy*up[1]+dz*up[2])>b*d+pad*vert)continue;
             const j=floor(d2*4/square),bin=bins[j];
             if(sizes[j]>=bin.length)continue;
             let n=sizes[j];
             for(let k=0;k<stride;k++)bin[n++]=row[i+k];
             sizes[j]=n;
          }
       }
       let offset=0;
       for(let i=0;i<4;i++){
          const n=min(vertices.length-offset,sizes[i]);
          if(n<=0)continue;
          vertices.set(bins[i].subarray(0,n),offset);
          offset+=n;
       }
       return offset/stride;
    }
    return {key:'thicket',layout:[3,4,3],instances:count,vertices,visibleInstances,
      shape:shape.vertices,shapeLayout:shape.layout,indices:shape.indices};
 });
}


const vertex=W.wind+`layout(location=0) in vec3 root;
layout(location=1) in vec4 yaw;
layout(location=2) in vec3 slope;
layout(location=3) in vec3 local;
layout(location=4) in vec3 normal;
layout(location=5) in vec4 detail;
uniform float forestRadius;
out vec3 world,N,albedo;
out float top;
out vec2 st;
void main(){
 float end=forestRadius<160.?76.:99.;
 float distanceRatio=length(root-eye)/end;
 float fade=1.-smoothstep(.453+.145*slope.z,.803,distanceRatio);
 mat2 turn=mat2(yaw.y,-yaw.x,yaw.x,yaw.y);
 vec3 p=local*yaw.z*fade;
 p.xz=turn*p.xz;
 float lift=max(local.y,0.);
 float ground=dot(slope.xy,p.xz);
 world=root+p;
 world.y+=ground*(1.-smoothstep(.0,.619,lift))-.012;
 vec3 wind=valleyWind(root,.08+.469*lift);
 bool broad=detail.w>=2.;
 st=broad?vec2(detail.b-.5,detail.w-2.):vec2(0.,-1.);
 float gain=broad?.345+.387*st.y:detail.w;
 float bend=lift*lift*yaw.z*fade*gain;
 vec2 flutter=vec2(.414,.571)*sin(4.139*clock+world.y*3.2-2.1*world.x+world.z*.953);
 world.xz+=bend*(.237*wind.xy+.063*wind.z*flutter);
 world.y-=.039*bend*wind.z;
 N=normal;N.xz=turn*N.xz;
 N+=.211*vec3(wind.x,flutter.x,wind.y)*bend;
 top=lift;
 vec3 tint=detail.rgb;
 if(broad)tint.b=.413*tint.g;
 albedo=tint*yaw.w*mix(vec3(.716,.819,1.13),vec3(1.143,1.012,.833),slope.z);
 gl_Position=projectPoint(world);
}`;
const fragment=`in vec3 world,N,albedo;
in float top;
in vec2 st;
uniform float brushRadius;
out vec4 result;
void main(){
 vec3 v=normalize(eye-world);
 vec3 n=normalize(N);
 if(dot(n,v)<0.)n=-n;
 float dist=distance(eye,world);
 float gap=max(.374,.68*brushRadius);
 if(dist<gap+.18&&dist<gap+.18*fract(dot(gl_FragCoord.xy,vec2(.381,.613))))discard;
 float light=occlusion(world,.149);
 float s=dot(n,sun);
 float t=max(0.,-s);
 float ray=max(0.,dot(-v,sun));
 float wrap=.133+.098*n.y+.731*max(0.,s);
 vec3 sky=vec3(.586,.672,.823)*(.846+.211*abs(n.y));
 vec3 c=albedo*(sky+warmSun*light*(wrap+.668*t*(.471+pow(ray,4.))));
 if(st.y>=0.){
    float u=abs(st.x);
    float dx=max(fwidth(st.x),.003);
    float center=1.-smoothstep(.014,.033+dx,u);
    float gap=fract(6.34*st.y-u*1.68-u*u*.74);
    float ribs=1.-smoothstep(.021,.069+2.1*dx,abs(gap-.5));
    float crisp=1.-smoothstep(.054,.271,dx);
    float rim=smoothstep(.179,.412,u);
    c*=1.+crisp*(.216*rim+.137*ribs+.416*center);
    c+=vec3(.019,.051,.016)*crisp*(rim+.59*center);
 }
 float sheen=pow(max(0.,dot(n,normalize(v+sun))),12.);
 c+=warmSun*light*(.091*sheen+.036*t*ray);
 c*=.612+.484*smoothstep(-.123,.413,top);
 c+=vec3(.051,.054,.036)*(1.-light*.56);
 result=vec4(haze(c,world),1.);
}`;
W.register('thicket',vertex,fragment);
W.floorBeds=floorBeds;
})();

