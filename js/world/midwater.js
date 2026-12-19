'use strict';
(() => {
const W=EV.world;
const {sin,cos,abs,min,max,sqrt,hypot,atan2,PI}=Math;
const {TAU,unit,sub,cross,mix,clamp,span}=W;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

// Giant squid. The paired eyes define the origin. +Z points towards the
// tapered end of the mantle, which leads during a sustained jet and glide.
const home=[250,-578,2030];
const limbs=[
 // angle about the crown, length, individual phase
 [.364,1.718,.341],[1.069,2.038,1.864],[1.758,2.173,3.719],[2.809,1.856,5.288],
 [2.298,6.149,2.613]
];
const armPairs=limbs.slice(0,4).flatMap(([a,d,k],i)=>[
 [a,d,k],[-a,d*(1.014-.028*(i%2)),k+2.817]
]);
const lines=[[limbs[4][0],limbs[4][1],limbs[4][2]],[-limbs[4][0],5.766,4.711]];
const shell=0,hood=1,collar=2,siphon=3,membrane=4,orbit=5,cornea=6,beak=7;
const arm=8,palm=9,sucker=10,keel=11;
function profile(m,rows,n,kind,closed=true){
 // Cross sections [axial position, width radius, height radius, centre Y].
 const points=rows.map(([z,w,h,y=0])=>Array.from({length:n},(_,i)=>
    [w*sin(i*TAU/n),y+h*cos(i*TAU/n),z]));
 for(let j=0;j<rows.length;j++){
    const first=m.count(),ring=points[j];
    for(let i=0;i<n;i++){
       const axis=sub(points[min(j+1,rows.length-1)][i],points[max(j-1,0)][i]);
       const across=sub(ring[(i+1)%n],ring[(i+n-1)%n]);
       m.vertex(ring[i],unit(cross(axis,across)),[j/(rows.length-1),cos(i*TAU/n),0,kind]);
    }
    if(j)m.bridge(first-n,first,n);
 }
 if(closed)for(const first of [m.count()-rows.length*n,m.count()-n])
    for(let i=1;i<n-1;i++)m.face(first,first+i,first+i+1);
}
function eye(m,side,n){
 const start=m.count();
 function iris(u,v,offset,kind){
    const r=hypot(u,v);
    const x=.275-.048*r*r+offset;
    const p=[side*(x+.018*u),.024+.153*v,-.052+.158*u];
    const normal=unit([side,.746*v,.765*u-.131]);
    return m.vertex(p,normal,[u,v,side,kind]);
 }
 // A shallow transparent-looking corneal dome sits just inside two
 // folds of skin. The pupil and the reflection share the optical axis.
 iris(0,0,.123,cornea);
 for(let j=1;j<=6;j++){
    const first=m.count(),r=sin(j*PI/12);
    for(let i=0;i<n;i++){
       const a=i*TAU/n;
       iris(r*cos(a),r*sin(a),.039+.084*cos(j*PI/12),cornea);
    }
    if(j===1)for(let i=0;i<n;i++)m.face(start,first+i,first+(i+1)%n);
    else m.bridge(first-n,first,n);
 }
 const rim=[[.962,.064],[1.009,.066],[1.06,.049],[1.12,.042],[1.19,.048],[1.244,.032],[1.313,-.036]];
 for(let j=0;j<rim.length;j++){
    const first=m.count(),[r,z]=rim[j];
    for(let i=0;i<n;i++){
       const a=i*TAU/n,u=r*cos(a),v=r*sin(a);
       iris(u,v,z+.005*sin(3*a),orbit);
    }
    if(j)m.bridge(first-n,first,n);
 }
}
function fin(m,side,lite){
 const along=lite?18:32,span=lite?6:12;
 const first=m.count();
 // The posterior fins are short rounded lobes, with a thicker root
 // where the translucent edge folds back onto the muscle wall.
 for(const plane of [1,-1]){
    for(let i=0;i<=along;i++){
       const row=m.count(),u=i/along;
       const chord=sin(PI*(.018+.96*u))**.713;
       for(let j=0;j<=span;j++){
          const v=j/span;
          const x=mix(.206*(1-u)+.008,.213*(1-u)+.017+.456*chord,v);
          const back=.139*v*sin(PI*u);
          const z=mix(1.506,2.497,u)+back;
          const center=.016+.053*v*sin(4.3*u-.66)-.017*v*v+.028*u;
          const h=.006+.047*(1-v)*(.418+.582*chord);
          const p=[side*x,center+plane*h,z];
          m.vertex(p,unit([side*(.027+.13*v),plane,.06*sin(5.28*u)]),[u,v,side,membrane]);
       }
       if(i)m.bridge(row-span-1,row,span+1,false);
    }
 }
 const offset=(span+1)*(along+1);
 for(let i=0;i<along;i++){
    const a=first+i*(span+1)+span,b=a+span+1;
    m.face(a,b,a+offset);m.face(b,b+offset,a+offset);
 }
 for(const i of [first,first+along*(span+1)])m.bridge(i,i+offset,span+1,false);
}
function mantle(lite){
 const m=W.craft(),n=lite?26:46;
 // The mantle flares at its opening, then tapers to a long blunt point.
 profile(m,[
   [.187,.284,.276,.027],[.172,.364,.343,.03],[.181,.391,.373,.034],
   [.216,.402,.379,.037],[.262,.396,.369,.039],[.347,.407,.381,.04],
   [.529,.426,.393,.043],[.743,.423,.389,.041],[.978,.402,.363,.037],
   [1.239,.369,.324,.034],[1.526,.316,.278,.036],[1.771,.257,.221,.038],
   [1.978,.202,.166,.042],[2.17,.149,.127,.047],[2.315,.104,.097,.052],
   [2.434,.064,.061,.05],[2.513,.031,.032,.043],[2.548,.009,.01,.039]
 ],n,shell);
 profile(m,[
   [-.328,.107,.098,-.018],[-.287,.193,.188,-.014],[-.221,.243,.227,-.011],
   [-.159,.269,.246],[-.046,.283,.265,.009],[.036,.281,.258,.013],
   [.11,.272,.261,.016],[.221,.294,.27,.02],[.265,.267,.241,.022]
 ],n,hood);
 // The inner collar casts a narrow shadow behind the eye.
 profile(m,[[.096,.267,.256,.018],[.121,.297,.285,.017],
    [.144,.296,.298,.018],[.177,.349,.322,.021],[.206,.313,.296,.021]],n,collar);
 // Ventrally mounted funnel. Double back inside its lip so the open
 // aperture remains hollow in a three-quarter view.
 profile(m,[[-.058,.021,.021,-.323],[-.153,.048,.046,-.348],[-.164,.058,.053,-.351],
    [-.157,.071,.069,-.35],[-.124,.077,.073,-.343],[-.057,.084,.082,-.326],
    [.07,.102,.098,-.287],[.166,.144,.122,-.238],[.253,.148,.133,-.203]],lite?14:23,siphon);
 for(const side of [-1,1]){
    fin(m,side,lite);
    eye(m,side,lite?23:39);
 }
 // A recessed beak lies inside the crown. The limbs hide it from
 // broadside, while a frontal view shows the darker upper mandible.
 profile(m,[[-.377,.021,.008,-.017],[-.364,.045,.026,-.004],
    [-.338,.061,.053,.011],[-.29,.069,.072]],14,beak);
 return m.finish();
}

// A normalized longitudinal coordinate maps each limb mesh to its own
// arc-length chain. Transverse coordinates remain in metres, even on
// the thin stalk and the flattened terminal club of a feeding tentacle.
function section(t,long){
 if(!long){
    const muscle=.421+.579*smooth(0,.058,t);
    const r=.0039+.077*muscle*(1-t)**.765*(.942+.103*sin(t*PI));
    return [r,r*.913];
 }
 const blade=smooth(.798,.881,t)*(1.-smooth(.931,1,t));
 const taper=1.-.877*smooth(.971,1,t);
 const stalk=(.024+.027*(1.-smooth(0,.167,t)))*(.596+.404*smooth(0,.022,t));
 return [(stalk+.062*blade)*taper,(stalk+.022*blade)*taper];
}
function limb(long,lite){
 const m=W.craft(),n=lite?10:16,steps=long?(lite?60:98):lite?30:52;
 const length=long?5.99:1.931;
 for(let j=0;j<=steps;j++){
    const first=m.count(),t=j/steps,[x,y]=section(t,long);
    const [x0,y0]=section(max(0,t-.003),long),[x1,y1]=section(min(1,t+.003),long);
    for(let i=0;i<n;i++){
       const a=TAU*i/n,c=cos(a),s=sin(a);
       const slope=((x0-x1)*s*s+(y0-y1)*c*c)/(.006*length);
       m.vertex([x*s,y*c,t],unit([s*y/x,c,slope]),[t,c,long?1:0,long&&t>.784?palm:arm]);
    }
    if(j)m.bridge(first-n,first,n);
 }
 for(const end of [0,m.count()-n])for(let i=1;i<n-1;i++)m.face(end,end+i,end+i+1);
 // Two alternating rows of muscular cups on each arm. The broad
 // manus supports four, with the larger cups in the central rows.
 const sides=lite?6:9;
 function cup(t,a,r){
    const [width,height]=section(t,long),c=cos(a),s=sin(a);
    const cx=width*s,cy=-height*c;
    const ox=height*s/width,oy=-c,scale=hypot(ox,oy);
    const nx=ox/scale,ny=oy/scale;
    const rings=lite?[[.764,-.137],[1,.343],[.646,.421]]:[[.698,-.226],[.866,.247],[1,.363],[.847,.59],[.663,.528],[.538,.253]];
    for(let j=0;j<rings.length;j++){
       const [size,h]=rings[j],first=m.count();
       for(let i=0;i<sides;i++){
          const u=sin(TAU*i/sides),v=cos(TAU*i/sides);
          const around=r*size*u,z=t+r*size*v/length;
          const normal=unit([nx-ny*u*.41,ny+nx*u*.41,v*.41]);
          m.vertex([cx+nx*r*h-ny*around,cy+ny*r*h+nx*around,z],normal,
             [t,j/(rings.length-1),0,sucker]);
       }
       if(j)m.bridge(first-sides,first,sides);
    }
    const middle=m.vertex([cx+nx*r*.061,cy+ny*r*.061,t],[nx,ny,0],[t,1,0,sucker]);
    for(let j=0;j<sides;j++)m.face(middle,middle-sides+j,middle-sides+(j+1)%sides);
 }
 if(long){
    const rows=lite?10:16;
    for(let j=0;j<rows;j++)for(const k of [-3,-1,1,3]){
       const t=.843+.137*(j+(k>0?.25:0))/rows;
       const w=section(t,true)[0];
       cup(t,.228*k,min(.018,w*(abs(k)===1?.217:.161)));
    }
    // A thin swimming keel runs along the back of each club.
    const n=lite?12:22;
    for(let i=0;i<=n;i++){
       const f=i/n,t=.803+.195*f,first=m.count();
       const [w,h]=section(t,true);
       for(const s of [-1,1]){
          m.vertex([s*.071*w,h*.78,t],[s,0,0],[f,0,s,keel]);
          m.vertex([s*.018*w,h+.042*sin(PI*f),t],[s,0,0],[f,1,s,keel]);
       }
       if(i)for(const j of [0,2])m.bridge(first-4+j,first+j,2,false);
    }
 }else{
    const rows=lite?18:32;
    for(let j=0;j<rows;j++)for(const side of [-1,1]){
       const t=.093+.821*(1-(1-(j+(side>0?.317:0))/rows)**1.28);
       cup(t,.438*side,section(t,false)[0]*.323);
    }
 }
 return m.finish();
}

const squidVertex=`layout(location=0) in vec4 origin;
layout(location=1) in vec4 direction;
layout(location=2) in vec4 jet;
layout(location=3) in vec4 joint0;
layout(location=4) in vec4 joint1;
layout(location=5) in vec4 joint2;
layout(location=6) in vec4 joint3;
layout(location=7) in vec4 joint4;
layout(location=8) in vec4 joint5;
layout(location=9) in vec4 joint6;
layout(location=10) in vec4 joint7;
layout(location=11) in vec4 joint8;
layout(location=12) in vec4 joint9;
layout(location=13) in vec3 position;
layout(location=14) in vec3 normal;
layout(location=15) in vec4 material;
out vec3 world,N,model;
out vec4 part;
mat2 turn(float x){
 float c=cos(x),s=sin(x);
 return mat2(c,s,-s,c);
}
void main(){
 vec3 p=position,n=normal;
 if(origin.w>.5){
   // Cubic interpolation of the moving chain preserves the continuous
   // tangent. Cup rims and club membranes ride the same frame as skin.
   vec4 bones[10]=vec4[10](joint0,joint1,joint2,joint3,joint4,joint5,joint6,joint7,joint8,joint9);
   float s=clamp(position.z,0.,1.)*9.;
   int i=min(8,int(s));
   float f=s-float(i);
   vec4 b=bones[i],c=bones[i+1];
   vec4 a=i==0?2.*b-c:bones[max(0,i-1)];
   vec4 d=i==8?2.*c-b:bones[min(9,i+2)];
   vec4 h1=.5*(c-a),h2=.5*(2.*a-5.*b+4.*c-d),h3=.5*(3.*(b-c)+d-a);
   vec4 q=b+f*(h1+f*(h2+f*h3));
   vec3 axis=normalize(h1.xyz+f*(2.*h2.xyz+3.*f*h3.xyz));
   vec3 outward=vec3(sin(q.w),cos(q.w),0.);
   vec3 across=normalize(cross(axis,outward));
   outward=cross(across,axis);
   p=q.xyz+position.x*across+position.y*outward;
   n=normal.x*across+normal.y*outward+normal.z*axis;
 }else{
   int k=int(material.w+.5);
   if(k==0){
      // The circular muscle contracts before the animal accelerates.
      float squeeze=jet.x*smoothstep(.14,.51,p.z)*(1.-smoothstep(1.47,2.38,p.z));
      p.xy=(p.xy-vec2(0.,.034))*(1.-.081*squeeze)+vec2(0.,.034);
      p.z+=.024*squeeze;
   }else if(k==4){
      float u=material.x,v=material.y,side=material.z;
      float phase=jet.y-3.79*u-.83*v+.221*side;
      float angle=(.326+.136*jet.x)*sin(phase);
      float span=v*v*(.196+.804*sin(3.14159*u));
      p.y+=span*(.438*sin(angle)-.028);
      p.x+=span*side*.421*(cos(angle)-1.);
      n.xy=turn(side*v*angle)*n.xy;
   }else if(k==3){
      float mouth=1.-smoothstep(-.099,.232,p.z);
      p.x*=1.-.172*jet.x*mouth;
      p.y+=mouth*.019*sin(jet.z);
      p.z-=mouth*.017*jet.x;
   }
 }
 model=p;part=material;
 mat2 bank=turn(direction.w),incline=turn(-direction.z);
 mat2 bearing=mat2(direction.y,-direction.x,direction.x,direction.y);
 p.xy=bank*p.xy;n.xy=bank*n.xy;
 p.yz=incline*p.yz;n.yz=incline*n.yz;
 p.xz=bearing*p.xz;n.xz=bearing*n.xz;
 world=origin.xyz+p;N=n;
 gl_Position=projectPoint(world);
}`;
const squidSkin=`in vec3 world,N,model;
in vec4 part;
out vec4 result;
float flecks(vec2 uv){
 vec2 cell=floor(uv);
 vec3 h=fract(vec3(cell.xyx)*vec3(.1031,.1039,.1387));
 h+=dot(h,h.yzx+33.33);
 vec2 center=.206+.588*fract((h.xy+h.yz)*h.zy);
 float r=length(fract(uv)-center);
 return 1.-smoothstep(.091,.156+.137*fract(h.x*h.y),r);
}
void main(){
 int k=int(part.w+.5);
 vec3 v=normalize(eye-world),n=normalize(N);
 if(dot(n,v)<0.)n=-n;
 vec3 key=normalize(v+.552*up-.396*right);
 float grazing=pow(1.-clamp(dot(n,v),0.,1.),2.76);
 float shine=max(0.,dot(n,normalize(v+key)));
 float radius=length(part.xy);
 vec2 uv=vec2(model.z,model.y+.456*model.x);
 float fade=1.-smoothstep(.003,.026,fwidth(uv.x)+fwidth(uv.y));
 float grain=texture(soilTex,uv*.643).g;
 float tint=texture(rockTex,uv*vec2(.244,.538)).r;
 float cells=flecks(uv*vec2(48.,51.)+.92*grain);
 float pale=flecks(uv*vec2(19.,22.)+.44*tint);
 vec3 brown=vec3(.344,.054,.024),rust=vec3(.894,.274,.124);
 vec3 pearl=vec3(1.032,.798,.643);
 float pigment=clamp(.617+1.183*(tint-.483)+.843*(grain-.462),0.,1.);
 vec3 c=mix(brown,rust,pigment);
 float throat=k>=8?1.-smoothstep(-.837,.126,part.y):1.-smoothstep(-.301,.04,model.y);
 c=mix(c,pearl,.537*throat);
 c*=1.-.371*cells*fade;
 c=mix(c,pearl,pale*(.114+.139*fade));
 float gloss=.287,rim=.181,light=1.;
 if(k==0){
   float crossLine=sin(81.*model.z+.44*grain+1.871*model.y);
   c*=.989+.039*crossLine*fade;
   c=mix(c,pearl,.31*(1.-smoothstep(.038,.181,part.x)));
   // Slightly paler strips where the fins join the mantle.
   float root=1.-smoothstep(.011,.044,abs(model.y-.036));
   c=mix(c,pearl,.316*root*smoothstep(1.5,2.09,model.z));
 }else if(k==1){
   c*=1.-.221*smoothstep(.13,.23,model.x*model.x+model.y*model.y);
 }else if(k==2){
   c=mix(vec3(.177,.043,.029),pearl,.17+.48*smoothstep(.31,.67,part.x));
 }else if(k==3){
   c=mix(pearl,c,.371+.396*part.x);
   c*=.108+.892*smoothstep(.121,.311,part.x);
 }else if(k==4||k==11){
   float streak=.5+.5*cos(113.*part.x+4.73*part.y);
   c=mix(c,pearl,.134+.46*part.y+.143*streak*fade);
   c*=.729+.348*part.y;
   rim=.391;gloss=.497;
 }else if(k==5){
   float ring=smoothstep(.991,1.049,radius)*(1.-smoothstep(1.06,1.173,radius));
   c=mix(c,pearl,.419*ring+.103);
   c*=.623+.377*smoothstep(.973,1.094,radius);
 }else if(k==6){
   // Dark, round pupil and a wet cornea above the silver iris.
   vec2 pupil=part.xy-vec2(.02*sin(.437*clock),.029*cos(.32*clock));
   float r=length(pupil);
   float angle=atan(pupil.y,pupil.x+.00001);
   float strands=.531+.199*sin(83.*angle+2.96*r)+.233*cos(39.*angle-4.034*r);
   vec3 iris=mix(vec3(.261,.213,.151),vec3(.963,.894,.754),strands);
   c=mix(vec3(.008,.018,.026),iris,smoothstep(.719,.776,r));
   c=mix(c,vec3(.06,.07,.077),smoothstep(.889,.956,r));
   c+=vec3(.119,.203,.262)*smoothstep(.112,.636,pupil.y);
   gloss=.691;rim=.356;
   c+=vec3(1.041,1.12,1.179)*pow(shine,126.);
 }else if(k==7){
   c=vec3(.146,.084,.056);
 }else if(k==10){
   float lip=smoothstep(.113,.43,part.y)*(1.-smoothstep(.671,.872,part.y));
   c=mix(vec3(.436,.167,.092),vec3(1.112,.949,.806),lip);
   gloss=.371;
 }else{
   c=mix(c,pearl,throat*.344);
   if(k==9)c=mix(c,pearl,.177+.219*smoothstep(.953,1.,part.x));
   light=.704+.296*smoothstep(.019,.317,part.x);
 }
 float diffuse=max(0.,dot(n,key));
 float fill=.5+.5*dot(n,normalize(vec3(-.57,.691,-.428)));
 vec3 lit=c*light*(.272+.706*diffuse+.241*fill);
 lit+=vec3(.911,.93,.968)*(gloss*pow(shine,39.)+rim*grazing);
 result=vec4(lit,1.);
}`;
W.register('giantSquid',squidVertex,squidSkin);

// Absolute time makes the camera and the animal agree across pauses,
// hidden views and frame-rate changes. Integrate a short jet pulse
// analytically rather than stepping a simulation forward between draws.
function pose(t){
 const pulse=1.217*t+.52,drift=.186*t;
 const travel=t+.417*sin(pulse)/1.217+.139*sin(2*pulse)/2.434+.182*sin(drift)/.186;
 const speed=.02216*(1+.417*cos(pulse)+.139*cos(2*pulse)+.182*cos(drift));
 const a=.02216*travel+.173,b=2*a-.527,c=1.702*a+.671;
 const x=home[0]+41.42*sin(a)+2.621*sin(b);
 const z=home[2]+28.39*cos(a)+2.372*sin(c);
 const vx=41.42*cos(a)+5.242*cos(b),vz=-28.39*sin(a)+4.037144*cos(c);
 const ax=-41.42*sin(a)-10.484*sin(b),az=-28.39*cos(a)-6.871219*cos(c);
 const v=hypot(vx,vz);
 const dx=vx/v,dz=vz/v;
 const curvature=(vz*ax-vx*az)/(v*v*v);
 const dive=1.281*a-.251,glide=.742*a+.41;
 const y=home[1]+10.6*sin(dive)+3.72*sin(glide);
 const vy=(13.5786*cos(dive)+2.76024*cos(glide))*speed;
 const pitch=atan2(vy,speed*v);
 const roll=.108*sin(.319*t+.461)+.207*cos(1.17*a+.143);
 const push=smooth(-.456,.931,cos(pulse+.305));
 const fins=2.537*t+.261*sin(pulse)+.231*sin(drift);
 return {x,y,z,dx,dz,pitch,roll,curvature,a,pulse,push,fins};
}
const layout=Array(13).fill(4),stride=52;
function attach(vertices,index,animal,limb,type,t){
 const {x,y,z,dx,dz,pitch,roll,pulse,push,fins,curvature}=animal;
 let k=index*stride;
 vertices.set([x,y,z,type,dx,dz,pitch,roll,push,fins%TAU,pulse%TAU,limb?.[1]||0],k);
 if(!limb)return;
 const [angle,length,seed]=limb,side=Math.sign(angle);
 const step=length/9;
 let px=0,py=0,pz=-.211;
 // Progressively align the arms with the wake. The two lines extend
 // between arms III and IV and turn away from one another beyond the
 // crown. Each section keeps its length as the transverse offsets vary.
 for(let i=0;i<=9;i++){
    const f=i/9,d=length*f;
    const open=1.-Math.exp(-d*.976);
    const trail=.643*t-1.27*d;
    const bend=seed-.871*t+3.241*f;
    const theta=angle+open*(.116*sin(trail)+.084*sin(.394*t));
    const spread=.188+.061*smooth(0,.226,d)+open*(.388-.081*push+.058*sin(.471*t+angle));
    const shift=type===1?.119*f*f*sin(bend):0;
    const radius=spread+shift;
    let u=radius*sin(theta),h=radius*cos(theta)-.009;
    if(type===2){
       const split=smooth(1.99,4.471,d);
       u+=side*split*(.167+.128*cos(bend));
       h+=side*split*(.466+.079*sin(bend));
       h+=.164*split*cos(1.813*d-.669*t+seed);
    }else{
       u+=.122*f*f*sin(bend+.714*angle);
       h+=.116*f*f*cos(bend+angle);
    }
    u+=.438*curvature*d*d+.048*d*sin(trail*.837);
    h+=d*(.043*cos(trail)-.043);
    if(i)pz-=sqrt(max(.00001,step*step-(u-px)**2-(h-py)**2));
    const twist=theta+open*(.221*sin(bend)+.327*side*f);
    vertices.set([u,h,pz,twist],k+12+4*i);
    px=u;py=h;
 }
}
function giant(field){
 const lite=field.n===513;
 const parts=[mantle(lite),limb(false,lite),limb(true,lite)];
 return parts.map((shape,type)=>{
    const list=[ [null],armPairs,lines ][type];
    const vertices=new Float32Array(stride*list.length);
    function animate(t){
       const p=pose(t);
       for(let i=0;i<list.length;i++)attach(vertices,i,p,list[i],type,t);
    }
    animate(0);
    return {key:'giantSquid',feature:'sea',bounds:[...home,61],range:134,subsea:-477,
      shape:shape.vertices,shapeLayout:shape.layout,indices:shape.indices,
      instances:list.length,vertices,layout,animate};
 });
}
function squidView(t,aspect){
 const p=pose(t);
 const lens=Math.tan((34.713+7.5*clamp((1.25-aspect)/.8,0,1))*PI/180);
 const distance=clamp(6.123/(lens*aspect)+.453,5.963,22.61);
 const along=-1.887;
 const centerX=p.x+along*p.dx*cos(p.pitch),centerZ=p.z+along*p.dz*cos(p.pitch);
 const centerY=p.y+along*sin(p.pitch)-.219;
 const orbit=PI+p.a;
 const diff=atan2(p.dz,-p.dx)-orbit;
 const yaw=orbit+atan2(sin(diff),cos(diff))+.108+.038*sin(.137*t);
 const x=centerX+distance*sin(yaw),z=centerZ+distance*cos(yaw);
 const y=centerY-.637-.243*sin(.161*t);
 return {x,y,z,yaw,pitch:atan2(y-centerY,distance)};
}
// Lanternfish have a short blunt head, very large eyes and an adipose
// fin. The small flank lights are part of the skin, never point lights.
function lanternBody(lite){
 const m=W.craft(),n=lite?10:16;
 profile(m,[[-.323,.013,.018],[-.288,.024,.029],[-.188,.038,.052,.009],
   [-.05,.059,.083,.016],[.106,.074,.103,.013],[.233,.081,.109,.009],
   [.319,.079,.102,.006],[.389,.067,.086,-.001],[.453,.042,.059,-.009],
   [.482,.018,.031,-.019],[.493,.004,.012,-.023]],n,0);
 function sheet(kind,n,fn){
    for(let j=0;j<=2;j++){
       const k=m.count();
       for(let i=0;i<=n;i++){
          const u=i/n,t=j*.5;
          const a=sub(fn(u+.001,t),fn(u-.001,t));
          const b=sub(fn(u,t+.001),fn(u,t-.001));
          m.vertex(fn(u,t),unit(cross(a,b)),[u,t,0,kind]);
       }
       if(j)m.bridge(k-n-1,k,n+1,false);
    }
 }
 sheet(1,12,(u,t)=>{
    const side=u*2-1;
    return [.009*t*sin(4.3*u),side*mix(.019,.141,t),
      mix(-.274,-.422-.11*abs(side)+.019*side**10,t)];
 });
 sheet(2,7,(u,t)=>[.009*u*t,.11-.041*u+t*(.088-.057*u+.018*sin(PI*u)),.133-.137*u-.091*t]);
 sheet(2,5,(u,t)=>[.003*t,.055-.013*u+.031*t*sin(.23+2.741*u),-.164-.059*u-.031*t]);
 sheet(2,7,(u,t)=>[.003*t,-.064+.042*u-t*(.059-.033*u),-.019-.207*u-.069*t]);
 for(const side of [-1,1]){
    sheet(3,7,(u,t)=>[side*(.061+.081*t),-.006-.057*u+.026*t*cos(PI*u),.217-.051*u-.159*t]);
    sheet(3,5,(u,t)=>[side*(.019+.049*t),-.072-.071*t+.017*u,.12-.071*u-.082*t]);
    const steps=lite?8:14,levels=lite?2:4;
    const center=m.vertex([side*.097,.029,.338],[side,0,0],[0,0,side,4]);
    for(let j=1;j<=levels;j++){
       const r=j/levels,first=m.count();
       for(let i=0;i<steps;i++){
          const a=i*TAU/steps,u=sin(a)*r,v=cos(a)*r;
          m.vertex([side*(.097-.032*r*r),.029+.047*u,.338+.047*v],
             unit([side,u*.683,v*.683]),[0,0,side,4]);
       }
       if(j===1)for(let i=0;i<steps;i++)m.face(center,first+i,first+(i+1)%steps);
       else m.bridge(first-steps,first,steps);
    }
 }
 return m.finish();
}
const lanternVertex=`layout(location=0) in vec4 positionSize;
layout(location=1) in vec4 heading;
layout(location=2) in vec4 stroke;
layout(location=3) in vec4 pattern;
layout(location=4) in vec3 position;
layout(location=5) in vec3 normal;
layout(location=6) in vec4 material;
out vec3 world,N,model;
out vec4 part;
flat out float mark;
mat2 rotary(float a){
 float s=sin(a),c=cos(a);
 return mat2(c,s,-s,c);
}
void main(){
 vec3 p=position,n=normal;
 if(material.w==3.)p.y+=.027*material.y*sin(stroke.w+.79*sign(p.x));
 float u=max(.0,.266-p.z);
 float a=stroke.x-5.76*u;
 float gain=stroke.y*.196;
 float offset=gain*u*u*sin(a)+.39*stroke.z*u*u;
 float derivative=gain*u*(5.76*u*cos(a)-2.*sin(a))-.78*stroke.z*u;
 mat2 flex=rotary(-atan(derivative));
 vec2 q=flex*vec2(p.x,0.);
 p.x=q.x+offset;p.z+=q.y;
 n.xz=flex*n.xz;
 mat2 roll=rotary(heading.w),pitch=rotary(-heading.z);
 mat2 course=mat2(heading.y,-heading.x,heading.x,heading.y);
 p.xy=roll*p.xy;n.xy=roll*n.xy;
 p.yz=pitch*p.yz;n.yz=pitch*n.yz;
 p.xz=course*p.xz;n.xz=course*n.xz;
 world=positionSize.xyz+p*positionSize.w;
 N=n;part=material;model=position;mark=pattern.w;
 gl_Position=projectPoint(world);
}`;
const lanternSkin=`in vec3 world,N,model;
in vec4 part;
flat in float mark;
out vec4 result;
void main(){
 vec3 v=normalize(eye-world),n=normalize(N);
 if(dot(n,v)<0.)n=-n;
 int k=int(part.w+.5);
 float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
 vec3 light=normalize(v+.43*up-.362*right);
 float spec=pow(max(0.,dot(normalize(v+light),n)),31.);
 float glint=.24+.72*max(0.,dot(n,light))+.24*rim;
 vec3 c;
 if(k==0){
    float h=part.y,z=model.z;
    float side=1.-smoothstep(-.39,.611,h);
    c=mix(vec3(.104,.134,.151),vec3(.756,.787,.801),side);
    c+=vec3(.093,.101,.104)*(1.-smoothstep(.008,.12,abs(h-.032)));
    float jaw=abs(model.y+.034+.012*(z-.361));
    c*=1.-.741*(1.-smoothstep(.003,.009,jaw))*smoothstep(.231,.29,z);
    float gill=abs(z-.241-.081*h*h);
    c*=1.-.38*(1.-smoothstep(.002,.011,gill));
    c=c*glint+vec3(.24,.246,.263)*spec;
    // Two distinct photophore series. A few catch the light as the
    // fish banks, retaining the nearly black dorsal silhouette.
    float first=abs(fract((z+.164)*18.)-.5);
    float second=abs(fract((z+.051)*24.)-.5);
    float d=length(vec2(first,(h+.618)*1.64));
    float e=length(vec2(second,(h+.931)*1.84));
    float row=(1.-smoothstep(.104,.218,d))*step(-.174,z)*step(z,.226);
    row+=.623*(1.-smoothstep(.085,.186,e))*step(-.097,z)*step(z,.284);
    float pearl=.81+.103*cos(mark+32.6*z);
    c=mix(c,vec3(.46,.923,1.034)*pearl,clamp(row,0.,1.));
 }else if(k==4){
    float r=length((model.zy-vec2(.338,.029))/.047);
    vec3 iris=mix(vec3(.297,.281,.164),vec3(.913,.837,.486),.5+.5*n.y);
    c=mix(vec3(.006,.016,.021),iris,smoothstep(.584,.739,r));
    c*=1.-.61*smoothstep(.829,1.,r);
    c+=vec3(.832,.901,.928)*spec*spec;
 }else{
    float phase=part.x*(k==1?79.:41.);
    float ribs=.051*cos(phase)*(1.-smoothstep(1.,4.1,fwidth(phase)));
    c=mix(vec3(.139,.202,.236),vec3(.429,.466,.478),part.y*.76+ribs)*glint;
 }
 result=vec4(c,1.);
}`;
W.register('midwaterFish',lanternVertex,lanternSkin);
function lanterns(field){
 const lite=field.n===513,shape=lanternBody(lite);
 // One loose crescent beside the comb jellies, a smaller group higher
 // in the column and four widely separated individuals beneath them.
 const groups=[];
 function group(x,y,z,n,speed,phase,seed){
    const bounds=[x,y,z,6.5];
    const shoal=W.shoal({finish:()=>shape},bounds);
    if(n){
       shoal.school({seed,position:[x,y,z],axes:n>16?[2.638,1.752]:[1.679,1.341],
          angle:n>16?-.04:.784,kind:6,speed,phase,n:lite?Math.ceil(n*.712):n,
          length:n>16?.218:.176,spread:[.879,.367,2.312]});
    }else{
       for(let i=0;i<4;i++)shoal.add(x+1.09*cos(4.38*i),y+.686*i-1,z+.84*sin(2.41*i),
           1.482,1.17,phase+2.324*i,.196+.023*i,.176+.017*i,6,.31*i);
    }
    const m=shoal.finish();
    groups.push({...m,key:'midwaterFish',feature:'sea',range:66,subsea:y+64});
 }
 group(260.31,-315.19,2019.13,23,.163,1.477,92371);
 group(209.86,-271.38,2078.71,12,-.197,2.314,15627);
 group(309.13,-356.42,1991.68,0,.237,1.942,18213);
 return groups;
}

// Cydippid comb jellies. Eight meridional comb rows carry travelling
// bands of reflected colour. The paired feeding tentacles trail below
// the animal as it changes direction, without a medusa-like bell pulse.
function jellyBody(lite){
 const m=W.craft(),n=lite?40:72,steps=lite?21:34;
 function point(t,a,gap=0){
    const angle=.016+(PI-.032)*t;
    const r=sin(angle)*(1+.021*cos(a*8))*(1+.061*cos(angle));
    const y=-.126*cos(angle);
    const p=[(.096*r+gap)*sin(a),y,(.079*r+gap)*cos(a)];
    const normal=unit([.894*sin(a)*sin(angle),-.684*cos(angle),1.087*cos(a)*sin(angle)]);
    return [p,normal];
 }
 for(let j=0;j<=steps;j++){
    const t=j/steps,first=m.count();
    for(let i=0;i<=n;i++)m.vertex(...point(t,TAU*i/n),[t,8*i/n,0,0]);
    if(j)m.bridge(first-n-1,first,n+1,false);
 }
 for(const row of [0,m.count()-n-1]){
    for(let i=1;i<n-1;i++)m.face(row,row+i,row+i+1);
 }
 for(let row=0;row<8;row++){
    const a=TAU*row/8;
    for(let i=0;i<=steps;i++){
       const t=mix(row%2?.216:.146,.927,i/steps),first=m.count();
       for(let j=0;j<3;j++){
          const phi=a+(j-1)*.046;
          m.vertex(...point(t,phi,j===1?.0023:.0004),[t,j*.5,row,1]);
       }
       if(i)m.bridge(first-3,first,3,false);
    }
 }
 for(const side of [-1,1]){
    const w=side>0?.481:.413;
    const at=t=>[side*(.057+.062*t+.021*sin(6.78*t)),.011-t*w,.026*cos(6.19*t+side)];
    m.tube(span(lite?21:36,at),t=>.0023-.0014*t,[0,0,side,2],lite?4:6,true);
    for(let j=0;j<(lite?6:11);j++){
       const t=.31+.051*j,p=at(t),length=.023+.026*sin(PI*j/12);
       const q=[p[0]+side*.31*length,p[1]-.75*length,p[2]+.42*length];
       m.tube([p,q,[p[0]+side*length,p[1]-1.27*length,p[2]+.497*length]],
         [.00095,.00079,.00029],[0,0,side,2],4);
    }
 }
 return m.finish();
}
const jellyVertex=`layout(location=0) in vec4 originSize;
layout(location=1) in vec4 orientation;
layout(location=2) in vec3 position;
layout(location=3) in vec3 normal;
layout(location=4) in vec4 material;
out vec3 world,N,model,sight;
out vec4 part;
flat out float phase;
mat2 rotary(float a){
 float c=cos(a),s=sin(a);
 return mat2(c,s,-s,c);
}
void main(){
 vec3 p=position,n=normal;
 if(material.w==2.){
    float s=max(0.,-.023-p.y);
    float t=orientation.z+s*9.31+.634*material.z;
    p.x+=s*(.208*sin(t)-.13);
    p.z+=s*.121*cos(t*.773);
    p.y+=s*.045*sin(t+.56*material.z);
 }
 mat2 bank=rotary(orientation.x),turn=rotary(orientation.y);
 vec3 e=eye-originSize.xyz;
 e.xy=transpose(bank)*e.xy;
 e.xz=transpose(turn)*e.xz;
 model=p;sight=e-p*originSize.w;
 p.xz=turn*p.xz;n.xz=turn*n.xz;
 p.xy=bank*p.xy;n.xy=bank*n.xy;
 world=originSize.xyz+p*originSize.w;N=n;
 part=material;phase=orientation.w;
 gl_Position=projectPoint(world);
}`;
const jellySkin=`in vec3 world,N,model,sight;
in vec4 part;
flat in float phase;
out vec4 result;
void main(){
 vec3 v=normalize(eye-world),n=normalize(N);
 float facing=clamp(abs(dot(n,v)),0.,1.);
 float rim=pow(1.-facing,2.31);
 vec3 axis=normalize(v+.257*up-.184*right);
 float shine=pow(abs(dot(n,axis)),87.);
 int k=int(part.w+.5);
 vec3 c;
 if(k==0){
    // Approximate the view through an almost clear ellipsoid. Trace
    // the far ribs and the central digestive tract in its local frame.
    vec3 radii=vec3(.096,.126,.079);
    vec3 q=model/radii,ray=normalize(sight/radii);
    vec3 rear=q-2.*ray*max(0.,dot(ray,q));
    float a=1.27323954*atan(rear.x,rear.z+.00001);
    float back=1.-smoothstep(.013,.057,abs(fract(a+.5)-.5));
    float edge=1.-smoothstep(.047,.106,abs(fract(part.y+.5)-.5));
    vec3 ratio=vec3(3.98,1.53,4.73);
    vec3 stem=(q-vec3(0.,.061,0.))*ratio;
    vec3 d=normalize(ray*ratio);
    float gut=length(stem-dot(stem,d)*d);
    c=vec3(.016,.047,.068)+vec3(.081,.137,.171)*facing;
    c+=vec3(.153,.204,.237)*back*(1.-smoothstep(.77,.987,abs(rear.y)));
    c+=vec3(.147,.179,.201)*edge;
    vec3 amber=mix(vec3(.654,.251,.164),vec3(.961,.716,.41),.5+.5*cos(16.71*q.y));
    c=mix(c,amber,(1.-smoothstep(.291,.891,gut))*.61);
    c+=vec3(.47,.563,.636)*rim+vec3(.599,.686,.726)*shine;
 }else if(k==1){
    float t=part.x;
    float wave=4.191*clock+28.2*t+phase+.611*part.z;
    float row=.5+.5*sin(188.5*t+.56*sin(wave));
    float glimmer=pow(.5+.5*sin(wave),3.);
    vec3 pearl=vec3(.652,.693,.724)+.137*cos(vec3(.17,2.239,4.365)+wave*.78+21.8*t);
    c=pearl*(.523+.26*row+.429*glimmer);
    c+=vec3(.177,.184,.212)*(1.-abs(part.y-.5)*2.);
 }else{
    c=vec3(.403,.443,.48)*(.692+.349*rim+.263*shine);
 }
 result=vec4(c,1.);
}`;
W.register('combJelly',jellyVertex,jellySkin);
const drift=[
 [260,-315,2026,1.264,.349],
 [259.343,-314.712,2025.351,.837,2.869],
 [260.854,-315.253,2025.697,.914,1.716],
 [258.763,-315.431,2024.719,.737,3.778],
 [260.496,-314.671,2023.813,1.022,5.321]
];
function floatAt([x,y,z,s,k],t){
 const phase=.194*t+k,turn=.261*t+k*.716;
 return [x+.14*sin(phase),y+.112*cos(turn),z+.093*sin(.727*phase),
    s,.174*sin(turn)+.081*cos(.519*turn),k+.173*sin(.671*phase),(.79*t+k)%TAU,k];
}
function jellies(field){
 const shape=jellyBody(field.n===513),vertices=new Float32Array(drift.length*8);
 function animate(t){drift.forEach((q,i)=>vertices.set(floatAt(q,t),8*i))}
 animate(0);
 return {key:'combJelly',feature:'sea',bounds:[260,-315,2025,4],range:49,subsea:-263,
   shape:shape.vertices,shapeLayout:shape.layout,indices:shape.indices,vertices,
   layout:[4,4],instances:drift.length,animate};
}
function jellyView(time,aspect){
 const [x,y,z]=floatAt(drift[0],time),r=1.337+.209*clamp(1.-aspect,0,1);
 const yaw=.063+.061*sin(.178*time);
 return {x:x+r*sin(yaw),y:y+.021,z:z+r*cos(yaw),yaw,pitch:atan2(.143,r)};
}
W.midwater=field=>[...giant(field),...lanterns(field),jellies(field)];
W.midwaterEncounters=(field,time=0,aspect=16/9)=>({
   squid:squidView(time,aspect),jellies:jellyView(time,aspect)
});
})();
