'use strict';
(() => {
const W=EV.world,{TAU,unit,sub,cross,dot,mix,lerp,ray}=W;
const {sin,cos,PI}=Math;
const palette={
 lime:[.839,.795,.716,0],ivory:[.956,.931,.874,0],ochre:[.669,.531,.368,0],
 grey:[.539,.515,.505,0],white:[1.,.981,.918,0],ash:[.297,.309,.311,0],
 bronze:[.46,.31,.189,1],gold:[.97,.705,.32,1],gilt:[1.,.808,.481,1],
 clear:[.79,.925,1.,2],azure:[.256,.618,.869,2],opal:[.956,.863,.773,2],
 stone:[.849,.778,.694,3],path:[.721,.637,.551,4],
 timber:[.424,.231,.141,5],cedar:[.578,.231,.083,5],
 slate:[.196,.237,.274,6],jade:[.125,.289,.242,6],
 leaf:[.254,.351,.138,7],bark:[.347,.238,.145,8],
 lantern:[1,.795,.385,9],iron:[.196,.186,.165,1]
};
function shade(c,f){return [c[0]*f,c[1]*f,c[2]*f,c[3]||0]}
function random(seed=1){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
function span(n,fn){return Array.from({length:n+1},(_,i)=>fn(i/n,i))}
function path(control,n=5){
 const out=[];
 for(let i=0;i<control.length-1;i++){
  const a=control[Math.max(0,i-1)],b=control[i],c=control[i+1],d=control[Math.min(i+2,control.length-1)];
  for(let j=0;j<n;j++){
   const t=j/n;
   out.push(b.map((q,k)=>q*(1-t*t*(3-2*t))+c[k]*t*t*(3-2*t)+.5*t*(1-t)*((c[k]-a[k])*(1-t)-(d[k]-b[k])*t)));
  }
 }
 out.push(control.at(-1));return out;
}
// Indexed surfaces with continuous normals and a world-space material channel.
// All heights, depths and ornament use the same metre scale as the landscape.
function craft(){
 let verts=new Float32Array(81920),faces=new Uint32Array(28672),vi=0,fi=0;
 function vertex(p,n,c){
   if(vi+10>verts.length){const a=new Float32Array(verts.length*2);a.set(verts);verts=a}
   const i=vi/10;
   verts[vi++]=p[0];verts[vi++]=p[1];verts[vi++]=p[2];
   verts[vi++]=n[0];verts[vi++]=n[1];verts[vi++]=n[2];
   verts[vi++]=c[0];verts[vi++]=c[1];verts[vi++]=c[2];verts[vi++]=c[3]||0;
   return i;
 }
 function face(a,b,c){
   if(fi+3>faces.length){const a=new Uint32Array(faces.length*2);a.set(faces);faces=a}
   faces[fi++]=a;faces[fi++]=b;faces[fi++]=c;
 }
 function tri(a,b,c,m,n=unit(cross(sub(b,a),sub(c,a)))){
   face(vertex(a,n,m),vertex(b,n,m),vertex(c,n,m));
 }
 function quad(a,b,c,d,m,n=unit(cross(sub(b,a),sub(d,a)))){
   // Rings converge to a point at the centre of bowls and wickerwork.
   // A collapsed edge has no cross product. Keep the remaining triangle
   // and its own normal. Zero-length normals can poison whole mip levels.
   if(dot(n,n)<1e-10){
      const first=cross(sub(b,a),sub(c,a)),last=cross(sub(c,a),sub(d,a));
      if(dot(first,first)>1e-21)tri(a,b,c,m,unit(first));
      if(dot(last,last)>1e-21)tri(a,c,d,m,unit(last));
      return;
   }
   const i=vertex(a,n,m);vertex(b,n,m);vertex(c,n,m);vertex(d,n,m);
   face(i,i+1,i+2);face(i,i+2,i+3);
 }
 function bridge(first,next,n,loop=true){
   for(let i=0;i<(loop?n:n-1);i++){
     const j=(i+1)%n;
     face(first+i,first+j,next+i);face(next+i,first+j,next+j);
   }
 }
 function box(x,y,z,w,h,d,m,angle=0){
   const u=cos(angle),v=sin(angle);
   function point(a,b,c){return [x+(a*w*u+c*d*v)*.5,y+h*b,z+(c*d*u-a*w*v)*.5]}
   const a=point(-1,0,1),b=point(1,0,1),c=point(1,0,-1),e=point(-1,0,-1);
   const A=point(-1,1,1),B=point(1,1,1),C=point(1,1,-1),E=point(-1,1,-1);
   quad(a,b,B,A,m);quad(b,c,C,B,m);quad(c,e,E,C,m);quad(e,a,A,E,m);
   quad(A,B,C,E,m);quad(e,c,b,a,m);
 }
 function tube(points,r,c,n=7,caps=false){
   const count=points.length;
   if(count<2)return;
   let frame;
   for(let i=0;i<count;i++){
     const a=points[i],d=unit(sub(points[Math.min(count-1,i+1)],points[Math.max(0,i-1)]));
     if(!frame||Math.abs(dot(frame,d))>.997)frame=Math.abs(d[1])>.83?[1,0,0]:[0,1,0];
     const next=unit(cross(d,frame));frame=cross(next,d);
     const R=typeof r==='number'?r:typeof r==='function'?r(i/(count-1),i):r[i];
     const first=vi/10;
     for(let j=0;j<n;j++){
       const phi=TAU*j/n,u=cos(phi),v=sin(phi);
       const N=[u*frame[0]+v*next[0],u*frame[1]+v*next[1],u*frame[2]+v*next[2]];
       vertex([a[0]+R*N[0],a[1]+R*N[1],a[2]+R*N[2]],N,c);
     }
     if(i)bridge(first-n,first,n);
   }
   if(caps)for(const i of [vi/10-n,vi/10-n*count])for(let j=1;j<n-1;j++)face(i,i+j,i+j+1);
 }
 function rod(a,b,r,m,n=6,r2=r){tube([a,b],[r,r2],m,n)}
 function lathe(x,y,z,profile,m,n=14,scalex=1,scalez=1){
   for(let j=1;j<profile.length;j++){
     const [h,r]=profile[j-1],[k,s,material=m]=profile[j];
     const first=vi/10,ny=r-s,dr=k-h;
     for(const [v,w] of [[h,r],[k,s]])for(let i=0;i<n;i++){
       const a=TAU*i/n,u=sin(a),b=cos(a),N=unit([dr*u/scalex,ny,dr*b/scalez]);
       vertex([x+w*u*scalex,y+v,z+w*b*scalez],N,material);
     }
     bridge(first,first+n,n);
   }
 }
 function disc(x,y,z,r,h,m,n=32,r2=r){
   lathe(x,y,z,[[0,r],[h,r2],[h,0]],m,n);
 }
 function ball(x,y,z,rx,ry,rz,m,n=10,k=Math.ceil(n*.67),angle=0){
   let old=0;
   const ca=cos(angle),sa=sin(angle);
   for(let i=0;i<=k;i++){
    const f=PI*i/k,a=sin(f),b=cos(f),first=vi/10;
    for(let j=0;j<n;j++){
      const q=TAU*j/n,u=sin(q)*a,v=cos(q)*a;
      vertex([x+rx*u*ca+rz*v*sa,y+b*ry,z+rz*v*ca-rx*u*sa],
        unit([u/rx*ca+v/rz*sa,b/ry,v/rz*ca-u/rx*sa]),m);
    }
    if(i)bridge(old,first,n);
    old=first;
   }
 }
 function loop(x,y,z,r,w,m,n=48,sides=6){tube(span(n,t=>[x+sin(TAU*t)*r,y,z+cos(TAU*t)*r]),w,m,sides)}
 function finish(extras={}){
   // WebGL 2 reserves 0xffff for primitive restart. Exactly 65,535
   // vertices still fit because the final real index is 65,534.
   const indices=vi<=655350?new Uint16Array(faces.subarray(0,fi)):faces.slice(0,fi);
   return {key:'craft',vertices:verts.slice(0,vi),indices,layout:[3,3,4],...extras};
 }
 return {vertex,face,bridge,tri,quad,box,rod,tube,lathe,disc,ball,loop,finish,count:()=>vi/10};
}
const vs=`layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 surface;
out vec3 world,N;
out vec4 pigment;
void main(){
 world=position;N=normal;pigment=surface;
 gl_Position=projectPoint(world);
}`;
const fs=`in vec3 world,N;
in vec4 pigment;
out vec4 result;
float h2(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711,.00583))));}
void main(){
 vec3 v=normalize(eye-world);
 vec3 n=normalize(N);
 n=dot(n,v)<0.?-n:n;
 vec3 c=pigment.rgb;
 int kind=int(pigment.w+.5);
 vec3 q=abs(n);
 vec2 uv=q.y>.64?world.xz:vec2(q.x>q.z?world.z:world.x,world.y);
 float grain=texture(rockTex,uv*.183).g-.593;
 float dust=texture(wallTex,uv*.081).r-.52;
 float grain2=texture(soilTex,uv*.54).g-.42;
 float ao=1.;
 float dist=length(world-eye);
 float vis=occlusion(world,.091);
 float terrain=sunMask(coords(world),texture(surfaceTex,coords(world)).b);
 float sh=vis*mix(.52,1.,terrain);
 float spec=0.;
 if(kind==0||kind==3||kind==4){
   c*=1.+.29*grain+.173*dust+.17*grain2;
   if(kind>0){
     vec2 st=uv*(kind==3?vec2(.646,1.768):vec2(2.1,3.14));
     st.x+=.5*mod(floor(st.y),2.);
     vec2 edge=.5-abs(fract(st)-.5);
     float edgeWidth=min(edge.x,edge.y);
     float joint=1.-smoothstep(.004,.032+min(.11,.5*fwidth(edgeWidth)),edgeWidth);
     float spacing=max(fwidth(st.y),fwidth(uv.x)*(kind==3?.646:2.1));
     float visible=1.-smoothstep(.223,1.19,spacing);
     joint*=visible*(1.-smoothstep(58.,173.,dist));
     ao-=.221*joint;
     c*=.974+visible*(.132*h2(floor(st))-.058);
   }
   vec3 weather=texture(stoneNormalTex,uv*.39).rgb-.5;
   n=normalize(n+.34*(weather-n*dot(n,weather)));
   spec=.091;
 }else if(kind==1){
   vec3 reflection=reflect(-v,n);
   vec3 light=mix(vec3(.145,.102,.056),sky(reflection),smoothstep(-.26,.47,reflection.y));
   c*=.87+grain*.292;
   c=mix(c,c*(.38+light*1.27),.71);
   spec=1.15;
 }else if(kind==2){
   vec3 r=reflect(-v,n);
   float angle=pow(1.-clamp(dot(n,v),0.,1.),3.);
   vec3 spectrum=.752+.245*cos(dot(r,vec3(6.,4.,3.))+world.y*.307+vec3(.1,2.19,4.4));
   float glitter=pow(max(dot(r,sun),0.),65.);
   vec3 col=mix(c,vec3(.511,.663,.716),.32)*(.64+.154*sh)+spectrum*(.18+.29*angle);
   col*=.812+grain*.377+.29*abs(dot(r,sun));
   col+=vec3(1.,.82,.61)*glitter*sh*.83;
   col=mix(col,sky(r),.21*angle+.108);
   result=vec4(haze(col,world),1.);return;
 }else if(kind==15){
   // Limestone setts follow the circumference of the fountain rather
   // than a planar grid. Use whole stone counts to close each course.
   vec2 pos=world.xz+vec2(0.,70.);
   float r=max(.1,length(pos));
   vec2 radial=pos/r,tangent=vec2(radial.y,-radial.x);
   float theta=atan(pos.y,pos.x)*.15915494+.5;
   float course=r*3.561;
   float line=floor(course);
   float count=floor((line+.5)*3.361);
   vec2 s=vec2(theta*count+.5*mod(line,2.),course);
   vec2 part=fract(s)-.5;
   vec2 edge=.5-abs(part);
   float id=h2(floor(s)*.612+vec2(12.3,71.4));
   float blur=max(length(dFdx(pos)),length(dFdy(pos)));
   float near=1.-smoothstep(.081,.514,blur);
   vec2 bevel=1.-smoothstep(vec2(.0),vec2(.041,.064)+min(.163,blur),edge);
   float join=max(bevel.x,bevel.y);
   float light=texture(rockTex,uv*.347).r;
   float stain=texture(soilTex,uv*.116).r;
   c*=.766+.157*light+.266*stain+.129*grain+.14*grain2;
   c*=.932+near*(.233*(id-.442)-.275*join);
   vec2 chip=texture(stoneNormalTex,uv*.621).rg-.5;
   vec2 slope=sign(part)*bevel*near;
   n.xz+=.514*chip+(tangent*slope.x+radial*slope.y)*.316;
   n=normalize(n);
   spec=.092+.092*light;
 }else if(kind==14){
   // Radial bond on the gate approach, laid in staggered arcs of setts.
   vec2 p=vec2(world.x+120.,world.z-854.13);
   p.x-=sin(6.283185*p.y/36.581)*3.143*(1.-smoothstep(34.,40.,p.y));
   vec2 course=vec2(p.x,p.y)*vec2(.3784,.3681);
   course.x=fract(course.x+.5)-.5;
   course.y-=.299*course.x*course.x;
   float rad=course.y*8.67;
   vec2 st=vec2((course.x+sin(course.x*2.)*.036)*7.11+.5*mod(floor(rad),2.),rad);
   vec2 across=.5-abs(fract(st)-.5);
   vec2 aa=min(vec2(.431),fwidth(course)*3.6);
   vec2 stone=smoothstep(vec2(.009)-aa,vec2(.057)+aa,across);
   float clear=1.-smoothstep(.104,.406,length(fwidth(world.xz)));
   float bevel=stone.x*stone.y;
   float p0=h2(floor(st)+vec2(851.,14.59));
   float mottling=texture(soilTex,world.xz*.29).r;
   vec3 fleck=texture(rockTex,world.xz*.651).rgb;
   c*=mix(1.,.801+p0*.32,clear*.71)*(.617+.394*fleck+.338*mottling);
   c*=mix(.942,.401+.633*bevel,clear);
   vec3 mortar=texture(stoneNormalTex,world.xz*.839).rgb-.5;
   n=normalize(n+.299*mortar+.08*clear*vec3(sign(fract(st.x)-.5)*(1.-stone.x),0.,sign(fract(st.y)-.5)*(1.-stone.y)));
   spec=.199;
   c+=vec3(.06,.033,.012);
 }else if(kind==8&&pigment.b>1.5){
   // Cylindrical coordinates on every leader and scaffold. U has a
   // duplicate seam. The same fissure continues around a bent branch.
   vec2 st=pigment.xy;
   float root=step(11.,pigment.b);
   float family=pigment.b-root*10.;
   float cherry=1.-step(.48,abs(family-3.));
   float willow=step(3.5,family);
   float age=texture(rockTex,vec2(st.x,st.y*.243)).g;
   float hollow=texture(wallTex,vec2(st.x*2.,st.y*.193)).r;
   float curve=.059*age+.024*hollow;
   vec2 uvB=vec2(st.x+curve,st.y*.188);
   float weather=texture(soilTex,uvB*vec2(3.,.73)).g;
   float grain=texture(rockTex,uvB*vec2(4.,1.69)).b;
   float relief=texture(wallTex,vec2(6.*uvB.x+weather*.142,.84*uvB.y)).g;
   float light=smoothstep(.102,.728,.428*weather+.481*grain+.271*relief);
   float split=1.-smoothstep(.209,.431,.59*weather+.41*relief);
   vec3 grey=vec3(.363,.291,.213);
   vec3 hue=mix(grey,vec3(.396,.249,.182),cherry);
   hue=mix(hue,vec3(.321,.277,.197),willow);
   float lenticel=texture(rockTex,st*vec2(1.,3.73)).r;
   float notch=smoothstep(.637,.817,lenticel)*cherry;
   vec3 lichen=vec3(.384,.429,.254);
   c=hue*(.651+.594*light+.216*hollow)*(1.-.317*split);
   c=mix(c,vec3(.578,.409,.279),notch);
   float moss=smoothstep(.548,.761,.694*age+.296*hollow+.27*grain);
   c=mix(c,lichen*(.554+.638*weather),moss*(.426+.312*willow)*(1.-.66*cherry));
   vec2 marks=texture(grassNormalTex,uvB*vec2(4.,1.96)).xy-.5;
   vec3 dx=dFdx(world),dy=dFdy(world);
   vec2 tx=dFdx(st),ty=dFdy(st);
   vec3 tan=dx*ty.y-dy*tx.y;
   // Recover local circumference from the cylindrical unwrap. Young
   // shoots have fine horizontal pores. The older bark splits into
   // interlocking plates and takes a coating of lichen on its cool side.
   float det=tx.x*ty.y-tx.y*ty.x;
   float girth=length(tan)/max(abs(det),1.e-10);
   float old=smoothstep(.163,1.824,girth);
   tan*=inversesqrt(max(dot(tan,tan),1.e-18))*sign(det);
   vec2 seam=vec2(st.x+.017*sin(2.76*st.y)+.061*(weather-.33),st.y*.636+.081*age);
   vec3 plates=texture(stoneOrmTex,seam).rgb;
   vec3 flakes=texture(stoneOrmTex,seam*vec2(3.,2.12)+vec2(.52,.98)).rgb;
   plates=mix(plates,flakes,old*(.246+.463*weather));
   vec2 fissure=plates.gb-.5;
   float cover=1.-smoothstep(29.,117.,dist);
   c=mix(c,mix(vec3(.435,.302,.237),vec3(.387,.343,.298),old),cover*(.286+.317*old));
   c*=mix(1.,.335+1.098*plates.r,cover);
   float pores=st.y*34.87+.69*grain+.546*sin(6.283*st.x)+.769*age;
   float aa=fwidth(pores);
   float line=1.-smoothstep(.031,.161+aa,abs(fract(pores)-.5));
   float cuts=line*(1.-smoothstep(.33,.739,aa))*smoothstep(.791,.946,lenticel+.181*grain);
   c=mix(c,vec3(.673,.511,.379),cherry*cuts*cover*(.617-.413*old));
   float shade=.42*n.z-.23*n.x;
   float frost=.418*age+.236*hollow+.473*weather+.291*grain+.102*shade+.091*n.y;
   float fringe=smoothstep(.841,.889,frost+.157*flakes.r);
   float crust=smoothstep(.867,.939,frost+.144*flakes.r);
   vec3 greens=mix(vec3(.307,.328,.174),vec3(.724,.739,.581),smoothstep(.723,.944,frost));
   float colony=cover*(.111+.728*old);
   c=mix(c,vec3(.261,.245,.199),colony*fringe);
   c=mix(c,greens*(.67+.541*flakes.r),colony*crust);
   // Soil staining creeps up the lower folds. Root bark uses the
   // same grain and tangent space as the bole rather than sawn wood.
   float moist=root*smoothstep(.13,.77,.46*weather+.481*grain+.121*n.y);
   c*=mix(vec3(1.),vec3(.696,.748,.711),moist);
   c=mix(c,vec3(.209,.245,.126)*(.564+.941*flakes.r),moist*fringe*max(0.,n.y));
   float strength=cover*(.759+.634*old);
   vec3 along=cross(n,tan);
   n=normalize(n+(.421*marks.x+strength*fissure.x)*tan+(.243*marks.y+strength*fissure.y+.081*cuts)*along);
   ao*=.894+.136*plates.r+.149*n.y;
   spec=(.043+.103*cherry*(1.-old))*(1.-.661*crust);
 }else if(kind==5||kind==8){
   float u=uv.x+.034*sin(uv.y*4.+grain*.58);
   if(kind==8){
     vec2 w=vec2(world.x*.91+world.z*.58,world.y);
     float f=texture(wallTex,w*vec2(.513,.073)).r;
     float grooves=texture(soilTex,vec2(w.x*.73+.216*f,w.y*.129)).g;
     float crack=smoothstep(.07,.48,f*.643+grooves*.56);
     c*=vec3(.856,.912,1.014)*(.49+.597*crack)*(.636+.94*grooves);
     n=normalize(n+vec3(sin(27.*w.x+13.*f),2.*grooves,cos(43.*w.x+11.*f))*.226);
   }
   vec3 bark=texture(wallTex,vec2(u*1.32,uv.y*.094)).rgb;
   float streak=sin(u*72.+bark.g*14.+grain*2.);
   c*=.56+1.03*bark.r+.07*streak+grain*.226;
   n=normalize(n+.18*vec3(streak,.33*grain,streak));
   spec=.042;
 }else if(kind==6){
   float seam=1.-smoothstep(.02,.12,abs(fract(uv.x*3.35)-.5));
   c*=1.+.34*grain+.11*dust-.223*seam;
   spec=.144;
 }else if(kind==7){
   c*=.68+texture(grassTex,uv*.51).g*.64+grain*.42;
 }else if(kind==9){
   result=vec4(lamplight(c*1.28,world,1.),1.);return;
 }
 if((kind==0||kind==3)&&length(world.xz+vec2(.0,70.))<25.&&world.y<101.1){
    // The inner marble stays dark under the lip of the planter.
    float radius=length(world.xz+vec2(.0,70.));
    float stains=texture(soilTex,uv*vec2(.243,.182)+grain*.058).r;
    float weather=texture(rockTex,uv*.767).r;
    float streak=texture(grassNormalTex,uv*vec2(1.21,.237)).g;
    float under=1.-smoothstep(93.1,96.3,world.y);
    // Angular joints follow the drum around the well. A damp band
    // below each spillway darkens the old stone where it meets water.
    float apron=step(9.06,radius);
    float blocks=radius>21.?96.:radius>14.?62.:radius>12.?48.:32.;
    float sector=atan(world.x,world.z+70.+(radius<.01?.02:0.))*(.159154943*blocks);
    float cut=abs(fract(sector+.5)-.5);
    float width=clamp(fwidth(sector),.006,.431);
    float joint=(1.-smoothstep(.009,.019+width*.5,cut))*.029/(.029+width*.61);
    float tier=radius>16.1?88.85:radius>13.1?90.44:radius>9.3?92.04:96.44;
    float wet=(1.-smoothstep(-.06,.27,world.y-tier-.163*(stains-.424)))*apron;
    float block=1.+.095*(h2(vec2(floor(sector+.5),blocks))-.5);
    c*=vec3(.809,.873,.922)*(.641+weather*.263+stains*.347+streak*.157);
    c*=mix(1.,block-.32*joint,apron)*(1.-.201*wet);
    spec+=.117*wet;
    float rim=1.-smoothstep(.014,.113,abs(fract(world.y*.683+.067*grain)-.5));
    c*=1.-(1.-q.y)*(.145*rim+.083*under);
    ao*=.812+.171*vis;
    sh*=.543+.15*vis;
 }
 if(abs(world.x+120.)<65.&&abs(world.z-852.)<76.&&world.y>16.87){
   float spread=1.-smoothstep(51.,72.,length(world.xz-vec2(-120.,853.)));
   if(kind==0||kind==3){
      float fine=texture(rockTex,uv*.476).r;
      float stains=texture(soilTex,uv*vec2(.473,.135)+.054*fine).r;
      float chalk=texture(rockTex,uv*.197).b;
      float film=texture(soilTex,uv*vec2(.153,.071)+.047*grain).r;
      float fleck=smoothstep(.17,.86,stains*chalk+film*.658);
      vec3 variation=mix(vec3(.605,.566,.523),vec3(.771,.766,.731),fleck)*(.864+.451*fine+.217*stains);
      c*=mix(vec3(1.),variation,spread);
   }
   sh=mix(sh,.544*sh+.181*vis,spread);
   c+=vec3(.051,.022,.006)*(1.-vis)*spread;
 }
 float facing=max(0.,dot(sun,n));
 vec3 key=mix(vec3(.535,.587,.68),vec3(.618,.673,.759),n.y*.5+.5);
 vec3 bounce=vec3(.112,.073,.043)*(1.-max(0.,n.y))*(.4+.6*vis);
 vec3 base=c*ao*sqrt(key*key*(.84+.16*vis)+warmSun*warmSun*sh*facing*1.21);
 base+=c*bounce;
 float l=max(0.,dot(normalize(v+sun),n));
 float glint=pow(l,kind==1?42.:24.);
 base+=warmSun*glint*spec*sh;
 result=vec4(haze(base,world),1.);
}`;
W.craftVertex=vs;
const branching=W.wind+vs.replace('gl_Position=projectPoint(world);',`
 if(surface.w==8.&&surface.b>=2.)world+=branchBend(position,fract(surface.b));
 gl_Position=projectPoint(world);`);
W.register('craft',branching,fs);
W.register('craftShadow',branching,'void main(){}');
Object.assign(W,{craft,palette,shade,random,span,path});
})();
