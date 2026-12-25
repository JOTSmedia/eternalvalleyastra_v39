'use strict';
(() => {
const W=EV.world;
const {sin,cos,sqrt,abs,min,max,hypot,atan2,PI}=Math;
const {TAU,clamp,mix,unit,sub,cross,span}=W;

// Length is measured nose to tail. The six profiles share fin construction
// but have different proportions, insertion points and tail forks.
const trout=0,grayling=1,perch=2,sunfish=3,minnow=4,salmon=5;
const forms=[
 // half breadth, body depth, caudal span, fork depth, eye radius
 [.081,.236,.294,.053,.026],
 [.068,.214,.283,.091,.025],
 [.087,.307,.322,.069,.029],
 [.083,.419,.336,.026,.034],
 [.059,.191,.248,.095,.031],
 [.091,.274,.323,.038,.024]
];
const species=[
 // body, typical length, school size
 [trout,.81,5],   // rainbow trout
 [trout,.67,6],   // brook char
 [trout,.65,5],   // golden trout
 [grayling,.61,7],
 [perch,.56,8],   // yellow perch
 [sunfish,.46,9], // pumpkinseed
 [minnow,.32,18], // silver shiner
 [minnow,.41,13], // rudd
 [salmon,.97,5],  // kokanee
 [perch,1.06,4]   // striped bass at the river mouth
];
function body(form,lite){
 const [width,depth,spanY,fork,iris]=forms[form];
 const h=depth*.5,round=form===sunfish,spiny=round||form===perch;
 const small=form===minnow,sail=form===grayling,hook=form===salmon;
 const m=W.craft(),n=lite?10:16;
 // Breadth and depth taper independently. Keep a broad cheek and
 // a pronounced wrist between the trunk and the two tail lobes.
 const rows=[
    [-.319,.036,.103,0],[-.301,.277,.277,0],[-.247,.338,.312,0],
    [-.171,.566,round?.615:.472,.013],[-.065,.791,.764,.024],
    [.048,.939,.953,hook?.131:.049],[.138,1,1,hook?.209:.031],
    [.218,.967,.926,hook?.137:.022],[.284,.866,.793,.016],
    [.349,.704,.634,0],[.412,.473,.433,-.044],
    [.463,.249,.226,hook?.013:-.108],[.487,.088,.067,hook?.117:-.118]
 ];
 if(round||spiny)for(const row of rows)if(row[0]<-.16)row[2]*=round?.766:.876;
 if(hook){rows[6][2]=1.13;rows[7][2]=1.02}
 function at(z){
    let i=1;
    while(i<rows.length-1&&rows[i][0]<z)i++;
    const a=rows[i-1],b=rows[i],f=clamp((z-a[0])/(b[0]-a[0]),0,1);
    return [width*mix(a[1],b[1],f),h*mix(a[2],b[2],f),h*mix(a[3],b[3],f)];
 }
 function flank(z,y){
    const [w,r,c]=at(z);
    return w*sqrt(max(.005,1-((y-c)/r)**2));
 }
 const rings=rows.map(([z,w,r,c])=>Array.from({length:n},(_,i)=>
    [w*width*sin(TAU*i/n),h*(r*cos(TAU*i/n)+c),z]));
 for(let j=0;j<rings.length;j++){
    const ring=rings[j],first=m.count();
    for(let i=0;i<n;i++){
       const along=sub(rings[min(j+1,rows.length-1)][i],rings[max(j-1,0)][i]);
       const around=sub(ring[(i+1)%n],ring[(i+n-1)%n]);
       const normal=unit(cross(along,around));
       m.vertex(ring[i],normal,[cos(TAU*i/n),h,0,0]);
    }
    if(j)m.bridge(first-n,first,n);
 }
 for(const i of [0,m.count()-n])for(let j=1;j<n-1;j++)m.face(i,i+j,i+j+1);

 // Membrane coordinates follow actual fin rays from insertion to tip.
 // Both sides are illuminated, including the thin curved trailing edge.
 function fan(kind,rays,point,bands=lite?1:3){
    const grid=span(bands,v=>span(rays,u=>point(u,v)));
    for(let j=0;j<=bands;j++){
       const row=grid[j],first=m.count();
       for(let i=0;i<=rays;i++){
          const a=sub(row[min(rays,i+1)],row[max(0,i-1)]);
          const b=sub(grid[min(bands,j+1)][i],grid[max(0,j-1)][i]);
          m.vertex(row[i],unit(cross(a,b)),[i/rays,j/bands,h,kind]);
       }
       if(j)m.bridge(first-rays-1,first,rays+1,false);
    }
 }
 fan(1,lite?10:18,(u,v)=>{
    const s=u*2-1,t=abs(s);
    const reach=.529-fork*(1-t**1.53)-.014*t**11;
    return [.009*sin(PI*v)*cos(3*u),s*mix(h*rows[1][2]*.82,.5*spanY,v),
       mix(-.274,-reach,v)+.007*sin(PI*v)];
 },lite?2:4);
 function crest(z0,z1,rise,sweep,kind=2,spikes=0){
    fan(kind,spikes?spikes*2:lite?6:12,(u,v)=>{
       const z=mix(z0,z1,u),[,r,c]=at(z);
       const edge=spikes?.93+.071*cos(TAU*u*spikes):1;
       const height=(.31+.69*sin(PI*u**.58))*(1-.231*u)*edge;
       return [.008*sin(u*3.77)*v,c+Math.sign(rise)*r*.882+rise*height*v,
           z-sweep*v*(.724+.511*u)];
    });
 }
 if(spiny){
    crest(.234,round?-.052:.011,round?.094:.111,.049,2,lite?6:10);
    crest(round?-.046:-.016,-.182,.091,.078);
 }else{
    crest(sail?.227:.139,sail?-.138:-.032,sail?.181:small?.077:.094,sail?.106:.084);
    if(!small)crest(-.158,-.215,.038,.034,6);
 }
 crest(round?.005:-.056,-.186,round?-.099:-.073,.059,5);
 for(const s of [-1,1]){
    const root=spiny?.162:.001;
    fan(4,lite?4:7,(u,v)=>{
       const z=root-.061*u,[w,r,c]=at(z);
       return [s*(w*.316+.052*v),c-r*.89-(.064-.028*u)*v,z-(.073+.026*sin(PI*u))*v];
    });
    fan(3,lite?5:10,(u,v)=>{
       const z=.231-.039*u,y=h*(-.155-.29*u),reach=.812+.211*sin(PI*u);
       return [s*(flank(z,y)-.007+v*reach*(round?.091:.079)+.019*sin(PI*v)),
          y+v*(.047-.077*u)-.021*sin(PI*v),z-v*reach*(small?.125:.193)];
    });
    // Domed cornea on the curved cheek. Local UVs keep iris, pupil and
    // catchlight registered as the fish rolls, turns and pitches.
    const eyeZ=round?.331:hook?.345:.351,eyeY=h*(round?.172:.225);
    const segments=lite?9:15;
    const eye=(u,v,r)=>{
       const z=eyeZ+iris*u,y=eyeY+iris*v;
       const x=flank(z,y)+.002+iris*.389*sqrt(max(0,1-r*r));
       return m.vertex([s*x,y,z],unit([s,.226+.59*v,.247+.59*u]),[u,v,0,7]);
    };
    const center=eye(0,0,0);
    for(const radius of (lite?[1]:[.696,1])){
       const first=m.count();
       for(let j=0;j<segments;j++)eye(cos(j*TAU/segments)*radius,sin(j*TAU/segments)*radius,radius);
       if(first===center+1)for(let j=0;j<segments;j++)m.face(center,first+j,first+(j+1)%segments);
       else m.bridge(first-segments,first,segments);
    }
 }
 return m.finish();
}
const bend=`layout(location=0) in vec4 originSize;
layout(location=1) in vec4 heading;
layout(location=2) in vec4 stroke;
layout(location=3) in vec4 pattern;
layout(location=4) in vec3 position;
layout(location=5) in vec3 normal;
layout(location=6) in vec4 material;
out vec3 world,N,localPoint;
out vec4 part;
flat out vec4 coat;
mat2 rotateFish(float a){
 float s=sin(a),c=cos(a);
 return mat2(c,s,-s,c);
}
void main(){
 vec3 p=position,n=normal;
 float beat=stroke.x,power=stroke.y,turn=stroke.z;
 int k=int(material.w+.5);
 float t=material.y;
 if(k==1){
   // Elastic tips trail the wrist, opening as the tail beats harder.
   p.x+=.024*t*t*power*sin(beat-4.26+.861*material.x);
   p.y*=1.-.21*t*(1.-power)*pow(abs(cos(beat-3.17)),2.);
 }else if(k==3||k==4){
   float side=sign(p.x);
   float phase=stroke.w+.67*side*turn-1.55*t;
   float swing=sin(phase)*(.96-.49*power);
   float reach=k==3?.048:.018;
   p.y+=t*(reach*swing-.013);
   p.z+=t*reach*(.54*cos(phase)+.53*side*turn);
   p.x+=t*side*reach*(.41*swing-.19*power);
   n.xy=rotateFish(side*swing*t*.43)*n.xy;
 }else if(k==2||k==5||k==6){
   p.x+=t*t*.016*sin(beat*.71+7.3*p.z);
   p.y*=1.-.108*t*(1.-power);
 }
 // Travel a flexion wave back from the rigid head, rotate every
 // cross section along its local tangent, then bank and pitch.
 float u=max(0.,.258-p.z),a=beat-5.72*u;
 float sway=.215*power,lag=max(0.,.135-p.z);
 float dx=sway*u*u*sin(a)+.436*turn*lag*lag;
 float gradient=sway*u*(5.72*u*cos(a)-2.*sin(a))-.872*turn*lag;
 mat2 curve=rotateFish(-atan(gradient));
 vec2 across=curve*vec2(p.x,0.);
 p.x=dx+across.x;
 p.z+=across.y+.027*u*u*power*power*(1.+cos(a*2.));
 n.xz=curve*n.xz;
 mat2 bank=rotateFish(heading.w),incline=rotateFish(-heading.z);
 mat2 bearing=mat2(heading.y,-heading.x,heading.x,heading.y);
 p.xy=bank*p.xy;n.xy=bank*n.xy;
 p.yz=incline*p.yz;n.yz=incline*n.yz;
 p.xz=bearing*p.xz;n.xz=bearing*n.xz;
 world=originSize.xyz+originSize.w*p;
 N=n;localPoint=position;part=material;coat=pattern;
 gl_Position=projectPoint(world);
}`;
const scales=`in vec3 world,N,localPoint;
in vec4 part;
flat in vec4 coat;
out vec4 result;
float band(float x,float width,float fade){
 return 1.-smoothstep(width,width+fade,abs(x));
}
float mottles(vec2 uv,float seed){
 vec2 cell=floor(uv);
 vec3 p=fract(vec3(cell.xyx)*vec3(.1031,.11369,.13787)+seed*.033);
 p+=dot(p,p.yzx+33.33);
 vec2 center=.23+.54*fract((p.xx+p.yz)*p.zy);
 return length(fract(uv)-center)*(.779+.67*fract((p.x+p.y)*p.z));
}
void main(){
 vec3 v=normalize(eye-world),n=normalize(N);
 if(dot(n,v)<0.)n=-n;
 int id=int(coat.x+.5),k=int(part.w+.5);
 float z=localPoint.z,y=localPoint.y,seed=coat.y;
 float antialias=clamp(fwidth(z)+fwidth(y),.0003,.086);
 float closeUp=1.-smoothstep(.009,.034,antialias);
 float glint=0.;
 vec3 c;
 if(k==7){
   vec2 uv=part.xy;
   float r=length(uv),a=atan(uv.y,uv.x+.0001);
   vec3 iris=mix(vec3(.563,.264,.067),vec3(1.15,.874,.381),.56+.33*uv.y+.109*cos(32.*a));
   c=mix(iris,vec3(.067,.057,.043),smoothstep(.791,.953,r));
   c=mix(vec3(.007,.016,.027),c,smoothstep(.541,.591,length(uv-vec2(.08,.02))));
   c+=vec3(.124,.183,.227)*band(r-.67,.02,.051);
   glint=1.28*band(length(uv-vec2(.271,.281)),.096,.086);
 }else if(k>0){
   float u=part.x,t=part.y;
   float edges=band(u,.039,.081)+band(1.-u,.013,.071);
   float frequency=k==1?17.:k==2?12.:8.;
   float phase=6.28318*u*frequency;
   float rib=pow(.5+.5*cos(phase),5.)*(1.-smoothstep(1.31,4.65,fwidth(phase)));
   vec3 amber=vec3(.964,.569,.198),silver=vec3(.662,.794,.847);
   c=mix(amber,silver,.571);
   if(id==0)c=mix(vec3(.796,.449,.322),silver,.493);
   if(id==1||id==4||id==7)c=vec3(1.043,.324,.089);
   if(id==2)c=vec3(1.09,.671,.096);
   if(id==3)c=mix(vec3(.374,.319,.639),vec3(.831,.369,.296),t*.85);
   if(id==5)c=mix(vec3(.259,.686,.717),amber,.636);
   if(id==6||id==9)c=silver;
   if(id==8)c=vec3(.287,.302,.241);
   if((id==1||id==4)&&(k==2||k==6))c*=vec3(.576,.971,.743);
   if(id==3&&k==2){
      float studs=band(length(fract(vec2(u*11.,t*4.))-.5),.121,.153);
      c=mix(c,vec3(.437,1.,1.076),studs*closeUp);
   }
   if(id<3&&(k==1||k==2)){
      float d=mottles(localPoint.zy*34.,seed);
      c*=1.-.72*band(d,.089,.051)*closeUp;
   }
   c*=.879+.263*rib+.19*edges;
   c=mix(c,vec3(1.02,.939,.791),.23*t+.261*smoothstep(.908,1.,t));
   if(id==1&&k>=3&&k<=5){
      c=mix(c,vec3(.118,.137,.14),band(u-.139,.036,.037));
      c=mix(c,vec3(1.04,.989,.879),band(u,.061,.052));
   }
 }else{
   float h=part.x;
   float side=1.-abs(h);
   float dorsal=smoothstep(-.137,.931,h);
   float belly=1.-smoothstep(-.958,-.357,h);
   float line=h+.108-.038*cos(6.8*z+seed);
   float marks=1.-smoothstep(.193,.265,z);
   float bars=cos(76.*z+1.34*h+.3*sin(24.*z+seed)+seed);
   float noise=mottles(vec2(z,y)*vec2(29.7,32.3)+seed,seed);
   float spot=band(noise,.086,.073)*closeUp;
   vec3 pearl=vec3(.957,.93,.819),ink=vec3(.061,.102,.128);
   if(id==0||id==2){
      bool gold=id==2;
      c=mix(gold?vec3(1.137,.756,.16):vec3(.837,.889,.896),
            gold?vec3(.679,.476,.092):vec3(.147,.342,.311),dorsal);
      c=mix(c,gold?vec3(1.18,.283,.052):vec3(1.056,.361,.51),
          (.803+.121*cos(15.*z+seed))*band(line,.053,.364));
      if(gold)c*=1.-.28*smoothstep(.177,.956,bars)*marks*band(line-.26,.241,.316);
      c=mix(c,ink,spot*smoothstep(-.374,.446,h));
   }else if(id==1){
      c=mix(vec3(.987,.463,.197),vec3(.119,.298,.241),smoothstep(-.671,.532,h));
      float pale=band(noise,.098,.129)*marks;
      float d=mottles(vec2(z,y)*vec2(13.,17.)+seed,seed+4.);
      float dots=marks*band(h,.473,.318)*(1.-smoothstep(.014,.056,antialias));
      c=mix(c,vec3(1.08,.88,.479),pale*closeUp);
      c=mix(c,vec3(.289,.639,.891),band(d,.16,.092)*dots);
      c=mix(c,vec3(1.104,.194,.077),band(d,.076,.052)*dots);
   }else if(id==3){
      c=mix(vec3(.843,.792,.991),vec3(.224,.332,.453),dorsal);
      c+=vec3(.191,.131,.019)*band(line+.178,.111,.291);
      c*=1.-.781*spot*smoothstep(.047,.236,z)*smoothstep(-.211,.291,h);
   }else if(id==4){
      c=mix(vec3(1.044,.806,.219),vec3(.357,.456,.124),dorsal);
      float mask=smoothstep(-.626+.221*cos(31.*z),.187,h);
      c=mix(c,vec3(.114,.219,.124),.89*marks*mask*smoothstep(.13,.798,bars));
   }else if(id==5){
      c=mix(vec3(1.12,.553,.123),vec3(.164,.481,.431),smoothstep(-.57,.841,h));
      float marks2=cos(91.*y+2.91*sin(19.*z+seed)+1.31*sin(51.*z));
      float cheek=smoothstep(.161,.254,z);
      float blue=mix(band(noise,.119,.184),smoothstep(-.24,.36,marks2),cheek);
      c=mix(c,vec3(.234,.881,.933),blue*band(h,.422,.333)*(.31+.596*closeUp));
      vec2 ear=vec2(z-.203,y-.034);
      c=mix(c,vec3(1.114,.296,.043),band(length(ear),.033,.005));
      c=mix(c,ink,band(length(ear-vec2(.008,0.)),.028,.003));
   }else if(id==6||id==7){
      c=mix(id==6?vec3(.849,.966,1.069):vec3(.99,.737,.317),
          id==6?vec3(.113,.376,.536):vec3(.508,.427,.204),dorsal);
      if(id==6){
         c=mix(c,vec3(.081,.198,.346),band(line,.087,.118));
         c+=vec3(.116,.369,.543)*band(line-.21,.08,.126);
      }else c+=vec3(.203,.079,.04)*band(line,.281,.311);
   }else if(id==8){
      c=mix(vec3(1.117,.224,.142),vec3(.486,.084,.094),dorsal);
      c=mix(c,vec3(.316,.427,.253),smoothstep(.187,.28,z+.057*h*h));
      c=mix(c,ink,.57*spot*smoothstep(.538,.869,h));
   }else{
      c=mix(vec3(.894,.941,.916),vec3(.191,.286,.308),dorsal);
      float stripes=cos(26.*line);
      c=mix(c,ink,marks*band(line-.109,.52,.219)*smoothstep(.31,.741,stripes));
   }
   c=mix(c,pearl,belly*.923);
   // The operculum and jaw are on the rigid part of the head.
   float lid=z-.222-.086*h*h;
   float mouth=y+part.y*.146+.114*(z-.457);
   if(id==8)mouth-=.029*smoothstep(.431,.496,z);
   c*=1.-.43*band(lid,.001,.005+antialias)*band(h,.466,.146);
   c+=vec3(.178,.134,.085)*band(lid-.011,.005,.015)*side;
   c=mix(c,vec3(.153,.082,.076),band(mouth,.002,.003+antialias)*smoothstep(.373,.412,z)*(.39+.61*closeUp));
   c*=1.-.13*marks*band(line,.008,.035)*closeUp;
   // Staggered cycloid scales disappear smoothly below a pixel.
   vec2 uv=vec2(z,y)*vec2(51.,77.);
   uv.x+=.5*mod(floor(uv.y),2.);
   float arc=fract(uv.x)-.39-.927*pow(abs(fract(uv.y)-.5),2.);
   c*=1.+(.161*band(arc,.028,.081)-.097*band(arc-.139,.038,.126))*marks*closeUp;
   glint=.135*marks*band(arc,.018,.076)*closeUp;
 }
 float wrap=.5+.5*dot(n,normalize(vec3(-.51,.78,.42)));
 float rim=pow(1.-clamp(dot(n,v),0.,1.),2.33);
 float flash=pow(max(0.,dot(n,normalize(v+vec3(-.541,.81,.257)))),33.);
 vec3 light=c*(.548+.254*n.y+.544*wrap)*coat.z;
 light+=vec3(.849,.941,1.)*(glint+.221*rim+.486*flash);
 result=vec4(light,1.);
}`;
W.register('pondFish',bend,scales);

// Nested paths keep the group clear of itself even on the inside of
// tight bends. In the unscaled plane each lane is a concentric arc.
// Reserve clearance for individual lateral, vertical and timing drift.
function followers(s,count,rnd){
 const school=[],L=s.length,b=s.b;
 for(let i=0;i<80*count&&school.length<count;i++){
    const size=L*(.807+.31*rnd());
    const phase=(2*rnd()-1)*min(1.113,.512+count*.036);
    const side=(2*rnd()-1)*s.width;
    const rise=(2*rnd()-1)*s.height;
    if(school.some(q=>{
       const dl=.5*(size+q.size);
       const along=max(0,abs(phase-q.phase)*.5-.068*L/b);
       const arc=2*sqrt((b+side)*(b+q.side))*sin(along);
       const offset=max(0,abs(side-q.side)-.146*L);
       const up=max(0,abs(rise-q.rise)-.141*L);
       const radial=arc*arc+offset*offset;
       if(radial/1.197+up*up/.501<dl*dl)return true;
       // On a grade a lower lane can catch a higher one on the
       // upstream half of a turn. Bound their closest 3D approach
       // over all headings, including lateral and timing drift.
       const r=max(sqrt(radial),2*up*s.slope/(1+2*s.slope*s.slope));
       const dy=max(0,up-r*s.slope);
       return r*r+2*dy*dy<.7056*dl*dl;
    }))continue;
    school.push({size,phase,side,rise,mark:rnd()*TAU,brightness:.881+.221*rnd(),
       beat:TAU*(.56+.754*sqrt(s.speed/size)+rnd()*.23)});
 }
 return school;
}
// The same absolute clock drives a common acceleration pulse and each
// follower's independent fin strokes. No integration or catch-up is
// needed as a school comes back into view, or when animation is paused.
function swim(s,t,out,i,cam){
 const a=s.seed+t*s.rate,b=s.seed*.57+t*.286;
 const theta=s.phase+s.omega*(t+.267*sin(a)/s.rate+.483*sin(b));
 const speed=s.omega*(1+.267*cos(a)+.138*cos(b));
 const L=s.length,w=s.b;
 const tide=.239*t+s.seed;
 const driftX=.107*w*sin(tide),driftZ=.081*w*cos(tide*.691);
 const flowX=.025573*w*cos(tide),flowZ=-.013377*w*sin(tide*.691);
 const level=s.lift*sin(b),rise=.286*s.lift*cos(b);
 for(const q of s.fish){
    const p=t*q.beat+q.mark+q.beat*(.121*sin(a)/s.rate+.216*sin(b));
    const f=.767*t+q.mark,sway=.581*t+q.mark;
    const dir=theta+q.phase+.067*L/w*sin(f);
    const spin=speed+.051389*L/w*cos(f);
    const r=w+q.side+.072*L*cos(sway),dr=-.041832*L*sin(sway);
    const u=cos(dir),v=sin(dir);
    const px=s.aspect*r*u+driftX,pz=r*v+driftZ;
    const dx=s.c*px-s.s*pz,dz=s.s*px+s.c*pz;
    const x=s.x+dx,z=s.z+dz;
    const y=s.y+s.gx*dx+s.gz*dz+level+q.rise+.069*L*sin(f);
    if(cam){
       const X=x-cam.eye[0],Y=y-cam.eye[1],Z=z-cam.eye[2];
       const F=cam.front,R=cam.right,U=cam.up;
       const d=X*F[0]+Y*F[1]+Z*F[2],margin=q.size*1.357;
       if(d+.59*q.size<.75||abs(X*R[0]+Y*R[1]+Z*R[2])>d*cam.lens[0]+margin||
         abs(X*U[0]+Y*U[1]+Z*U[2])>d*cam.lens[1]+margin)continue;
    }
    const ax=s.aspect*(dr*u-r*v*spin)+flowX,az=dr*v+r*u*spin+flowZ;
    const vx=s.c*ax-s.s*az,vz=s.s*ax+s.c*az;
    const vy=s.gx*vx+s.gz*vz+rise+.052923*L*cos(f);
    const v2=vx*vx+vz*vz,velocity=sqrt(v2);
    const turn=clamp(-q.size*s.aspect*r*r*spin*spin*spin/(v2*velocity),-1.09,1.09);
    const push=clamp(.39+1.19*(velocity/s.speed-.836)+.146*cos(f),.045,.941);
    out[i++]=x;out[i++]=y;out[i++]=z;out[i++]=q.size;
    out[i++]=vx/velocity;out[i++]=vz/velocity;
    out[i++]=atan2(vy,velocity);out[i++]=-.229*turn+.042*sin(f);
    out[i++]=p%TAU;out[i++]=.19+.772*push;out[i++]=turn;
    out[i++]=(p*.419+q.mark)%TAU;
    out[i++]=s.id;out[i++]=q.mark;out[i++]=q.brightness;out[i++]=0;
 }
 return i;
}
function batch(sets,shape,lite){
 const first=sets[0],instances=sets.reduce((count,s)=>count+s.fish.length,0);
 const vertices=new Float32Array(instances*16);
 const {x,y,z}=first;
 let radius=0,water=first.water;
 for(const s of sets){
    radius=max(radius,hypot(s.x-x,s.y-y,s.z-z)+s.radius);
    water=max(water,s.water);
 }
 function visibleInstances(cam,t){
    let i=0;
    for(const s of sets){
       if(cam){
          const X=s.x-cam.eye[0],Y=s.y-cam.eye[1],Z=s.z-cam.eye[2];
          const F=cam.front,R=cam.right,U=cam.up;
          const d=X*F[0]+Y*F[1]+Z*F[2],r=s.radius;
          const range=lite?36+24*s.length:48+31*s.length;
          if(d< -r||X*X+Y*Y+Z*Z>(range+r)**2||
             abs(X*R[0]+Y*R[1]+Z*R[2])>d*cam.lens[0]+r*2.4||
             abs(X*U[0]+Y*U[1]+Z*U[2])>d*cam.lens[1]+r*2.4)continue;
       }
       i=swim(s,t,vertices,i,cam);
    }
    return i/16;
 }
 return {key:'pondFish',feature:first.feature,layout:[4,4,4,4],instances,vertices,
    shape:shape.vertices,indices:shape.indices,shapeLayout:shape.layout,
    bounds:[x,y,z,radius],range:radius+102,subsea:water,visibleInstances};
}

// Index the actual bank stones, rooted plants and existing swimmer
// envelopes once, while the scene is being assembled. A search checks
// only the nine adjacent 32 m squares. Nothing survives into playback.
function occupied(rock,seabed){
 const cells=new Map();
 const key=(x,z)=>Math.floor(x/32)+Math.floor(z/32)*128;
 function add(x,z,r,top,base=-Infinity){
    if(x< -1536||x>1240||z>1091)return;
    const id=key(x,z);
    if(!cells.has(id))cells.set(id,[]);
    cells.get(id).push({x,z,r,top,base});
 }
 if(rock)for(let j=0,v=rock.vertices;j<v.length;j+=9)
    add(v[j],v[j+2],1.371*max(v[j+3],v[j+5]),v[j+1]+1.39*v[j+4]);
 for(const m of seabed){
    if(!m.bedSolid&&m.feature!=='underwater-plunge-pool'&&m.feature!=='underwater-koi')continue;
    if(m.tracks)for(const {d,lift} of m.tracks){
       const extent=1.31*lift+.489*d[6];
       add(d[0],d[2],1.104*max(d[3],d[8])+.689*d[6],d[1]+extent,d[1]-extent);
    }
    if(m.key!=='inlay')continue;
    const shape=m.shape;
    let r=0,top=-Infinity,base=Infinity;
    for(let j=0;j<shape.length;j+=10){
       r=max(r,hypot(shape[j],shape[j+2]));
       top=max(top,shape[j+1]);base=min(base,shape[j+1]);
    }
    for(let j=0,v=m.vertices;j<v.length;j+=7){
       const k=v[j+5],y=v[j+1];
       add(v[j],v[j+2],r*k,y+top*k,y+base*k);
    }
 }
 function check(s,low,high){
    const id=key(s.x,s.z),r=s.reach;
    for(let j=-128;j<=128;j+=128)for(let i=-1;i<=1;i++){
       const row=cells.get(id+i+j);
       if(!row)continue;
       for(const q of row){
          const dx=q.x-s.x,dz=q.z-s.z;
          if(dx*dx+dz*dz>(r+q.r)**2)continue;
          const delta=dx*s.gx+dz*s.gz,slack=q.r*s.slope+.081;
          const bottom=q.base-delta-slack,top=q.top-delta+slack;
          if(bottom>=low+2*s.half&&(s.y<bottom||top+2*s.half>high))high=min(high,bottom);
          else low=max(low,top);
          if(low+2*s.half>high)return false;
       }
    }
    s.y=clamp(s.y,low+s.half,high-s.half);
    const rise=s.half+r*s.slope;
    add(s.x,s.z,r,s.y+rise,s.y-rise);
    s.radius=hypot(r,rise);
    return true;
 }
 return check;
}
const rivers={
 'alpine-spring':[2,1,3,6,2],
 'upper-channel':[1,6,0,2,6],
 'high-tarn':[1,3,6,1,0,6],'mirror-cascade':[6,0,3,1,6],
 'western-spring':[1,3,6,1,6],'west-falls':[6,0,3,1,6],'willow-gorge':[0,3,4,6,1],
 'headwater-reservoir':[8,0,6,3,8,1],
 'lower-basin':[1,2,6,3,6],
 'north-channel':[0,3,4,6,1],
 'waterfall-lake':[5,7,4,6,5,0],
 'rainbow-river':[0,4,7,6,5,0],
 estuary:[9,6,7,9,6]
};
function region(x,z,w){
 const inlet=W.inletSite(x,z);
 if(inlet)return inlet;
 if(z< -1397)return x<399?'upper-channel':'alpine-spring';
 if(z< -913)return 'headwater-reservoir';
 if(z< -596)return 'lower-basin';
 if(w>80)return 'north-channel';
 if(x>434&&w>53&&z<505)return 'waterfall-lake';
 if(z>948&&abs(x-185)<106)return 'estuary';
 return 'rainbow-river';
}
// A few faces of the cliffs extend below the waterline. Test their
// boxes against the swept school envelopes, including the bases of
// submerged ledges. A sparse grid avoids building a second rock mesh.
function clearCliffs(sets,scenery){
 const cells=[];
 for(const s of sets){
    const r=s.reach;
    for(let i=Math.floor((s.x-r)/32);i<=Math.floor((s.x+r)/32);i++)
    for(let j=Math.floor((s.z-r)/32);j<=Math.floor((s.z+r)/32);j++)
       (cells[128*(j+56)+i+64]??=[]).push(s);
 }
 for(const m of scenery){
    if(m.key!=='outcrop')continue;
    const v=m.vertices,ids=m.indices;
    for(let p=0;p<ids.length;p+=3){
       const a=8*ids[p],b=8*ids[p+1],c=8*ids[p+2];
       const top=max(v[a+1],v[b+1],v[c+1]);
       if(top< -23)continue;
       const low=min(v[a+1],v[b+1],v[c+1]);
       if(low>608)continue;
       const x0=min(v[a],v[b],v[c]),x1=max(v[a],v[b],v[c]);
       if(x0>1240||x1< -1536)continue;
       if(x0> -827&&(low>125&&top<261||low>305&&top<461))continue;
       const z0=min(v[a+2],v[b+2],v[c+2]),z1=max(v[a+2],v[b+2],v[c+2]);
       if(z0>1060)continue;
       for(let i=Math.floor(x0/32);i<=Math.floor(x1/32);i++)
       for(let j=Math.floor(z0/32);j<=Math.floor(z1/32);j++){
          const candidates=cells[128*(j+56)+i+64];
          if(!candidates)continue;
          for(const s of candidates){
             if(s.blocked||s.x+s.reach<x0||s.x-s.reach>x1||s.z+s.reach<z0||s.z-s.reach>z1)continue;
             if(abs(s.y-(top+low)*.5)<(top-low)*.5+s.half+s.reach*s.slope)s.blocked=true;
          }
       }
    }
 }
 return sets.filter(s=>!s.blocked);
}
function populate(field,rock,seabed,scenery=[]){
 const lite=field.n===513,rnd=W.random(373712);
 const check=occupied(rock,seabed),sets=[];
 const level=(x,z)=>field.height(x,z,true);
 function stock(x,z,id,count,length,b,aspect,angle,depth,phase){
    const water=level(x,z),space=water-field.height(x,z);
    if(space<2.28||water<.22&&(abs(x-185)>=101||z>1054))return;
    // The cascades themselves are sheets of falling water. Reserve
    // the pools at their feet and the quieter approach above each lip.
    if(x>896?(z> -188&&z< -140):(z> -1418&&z< -1351||z> -903&&z< -857))return;
    if(x< -1096&&x> -1177&&abs(z-392)<45)return;
    const feature=region(x,z,water);
    const rnd=W.random(Math.imul(32*x|0,73856093)^Math.imul(32*z|0,19349663));
    const slopeX=(level(x+1.8,z)-level(x-1.8,z))/3.6;
    const slopeZ=(level(x,z+1.8)-level(x,z-1.8))/3.6;
    const slope=hypot(slopeX,slopeZ);
    if(slope>.522)return;
    const head=z< -1418&&water<605;
    if(id==null){
       const list=rivers[feature];
       id=list[Math.floor(rnd()*list.length)];
       const [form,L,n]=species[id];
       const adult=rnd()<.189&&form!==minnow;
       count=adult?1+Math.floor(rnd()*2):Math.round(n*(.741+.75*rnd()));
       length=L*(adult?1.26+.218*rnd():.834+.341*rnd());
       if(head)length*=.793;
       b=(head?1.39:2.315)+length*.727+rnd()*(head?.63:1.66);
       aspect=1.013+rnd()*.482;
       angle=rnd()*TAU;
       depth=space*(.142+rnd()*.547);
       if(space>20&&rnd()<.64)depth=2.8+rnd()*8.38;
       if(rnd()<.092)depth=space*.812;
       phase=rnd()*TAU;
    }
    const width=min(length*1.147,b*(count<4?.173:.312));
    const height=min((count<4?.294:.704)*length,space*.102);
    const lift=min(.448,.233*length+.084,space*.047);
    const reach=(b+width+.073*length)*aspect+.138*b+.697*length;
    const half=height+lift+(.598+.387*slope)*length;
    // Reserve the complete lily garden, except for selected open
    // water among the stems. Keep clear of both masonry abutments.
    if(feature==='waterfall-lake'){
       const dx=x-634.196,dz=z-152.917;
       const side=.447214*dx+.894427*dz,along=.894427*dx-.447214*dz;
       if(abs(side)<28+reach&&abs(along-16)<34+reach&&!(abs(side)<.13&&along>2&&along<4))return;
    }
    if(abs(x)<9+reach&&abs(z-540)>36-reach&&abs(z-540)<62+reach)return;
    const s={x,z,water,y:water-depth,gx:slopeX,gz:slopeZ,slope,reach,half,id,feature};
    let low=water-space,high=water;
    // Fit the *whole* path into a sloping water column. Surface and
    // bed are sampled independently so shelves never flatten a river.
    for(let i=0;i<24;i++){
       const a=i*TAU/16,r=i<16?reach:reach*.519;
       const dx=r*cos(a),dz=r*sin(a),dy=dx*s.gx+dz*s.gz;
       low=max(low,field.height(x+dx,z+dz)-dy);
       high=min(high,level(x+dx,z+dz)-dy);
       if(low+2*half+.569>high)return;
    }
    // A narrow submerged ridge can occupy a single interior vertex,
    // especially on the low-bandwidth grid. Include each such vertex.
    const step=field.step,r=reach+.81;
    for(let u=Math.ceil((x-r)/step)*step;u<=x+r;u+=step)
    for(let v=Math.ceil((z-r)/step)*step;v<=z+r;v+=step){
       const dx=u-x,dz=v-z;
       if(dx*dx+dz*dz>r*r)continue;
       const dy=dx*s.gx+dz*s.gz;
       low=max(low,field.height(u,v)-dy);
       high=min(high,level(u,v)-dy);
    }
    if(low+2*half+.569>high)return;
    if(!check(s,low+.279,high-.29))return;
    const speed=(.257+.743*length)*(.799+rnd()*.52);
    Object.assign(s,{b,aspect,width,height,lift,length,phase,c:cos(angle),s:sin(angle),
       rate:.581+.496*rnd(),speed,seed:rnd()*TAU,omega:(rnd()<.5?1:-1)*speed/(b*sqrt(aspect))});
    s.fish=followers(s,lite&&count>3?Math.ceil(count*.663):count,rnd);
    sets.push(s);
 }
 // First encounters at the standard dive sites. Small fish travel
 // in the upper light, with larger, slower individuals below them.
 for(const args of [
    // Rainbow Bridge
    [-5.3,541.4,0,2,1.146,1.89,1.24,1.277,2.26,1.642],
    [-11.9,536.4,7,16,.407,2.09,1.247,1.288,1.134,1.555],
    [-13.1,548.5,4,9,.642,2.369,1.29,1.354,2.99,.317],
    [3.1,535.91,0,3,.967,1.65,1.217,.641,1.931,1.58],
    [8.12,541.5,6,22,.344,2.089,1.198,1.86,1.761,.269],
    [1.02,529.36,7,18,.419,1.886,1.177,.294,1.184,5.05],
    [10.76,532.011,4,9,.591,1.973,1.271,1.044,2.19,1.65],
    // Spring, the pool below Upper Falls and the deep reservoir
    [635.44,-1669.1,2,3,.861,1.691,1.276,.076,1.91,1.347],
    [630.12,-1676.1,6,23,.327,2.376,1.226,.229,1.318,1.328],
    [641.63,-1676.4,3,8,.649,2.227,1.327,-.51,2.832,5.393],
    [635.19,-1680.78,1,6,.526,1.437,1.218,.179,2.47,2.337],
    [304.9,-1337.1,1,6,.696,1.926,1.262,.154,2.61,4.712],
    [298.7,-1331.3,6,22,.373,2.251,1.261,.567,1.134,3.235],
    [311.7,-1331.2,8,4,1.033,2.391,1.28,-.419,3.952,1.242],
    [304.71,-1327.89,2,7,.611,1.794,1.172,.147,3.519,4.471],
    [330.59,-1125.7,8,3,1.157,2.136,1.236,.116,7.797,1.443],
    [325.59,-1132.8,3,9,.791,2.86,1.277,.372,5.871,1.266],
    [337.36,-1131.4,6,25,.393,2.641,1.329,-.756,9.106,2.336],
    [331.4,-1121.6,0,4,.97,3.61,1.44,.094,19.9,2.142],
    // Above the existing trout at the foot of the cataract
    [255.7,-826.63,6,19,.335,1.578,1.386,.104,1.795,1.221],
    [249.36,-833.86,1,4,.712,1.885,1.387,.266,1.334,4.11],
    // Mirror Lake and the narrow open channel before the lilies
    // Let the shiners pass below the lily pads and in front of the
    // stone channel. Do not silhouette them against a patch of sky.
    [636.37582,151.82709,6,14,.204,.64,1.15,1.061,2.154,1.586],
    [848.29,174.96,5,8,.578,1.909,1.27,-.31,4.899,1.604],
    [841.1,168.36,7,16,.469,2.608,1.261,-.625,3.566,1.283],
    [853.34,167.15,4,7,.732,2.954,1.112,.419,6.26,4.726],
    [842.77,159.98,0,2,1.241,3.451,1.56,.211,7.542,1.281],
    // Two quiet coves on the east fork, away from the tumbling lip.
    [1216.81,-829.14,1,5,.747,1.812,1.151,.261,4.13,1.35],
    [1210.54,-837.34,6,23,.317,2.271,1.213,.211,2.59,1.334],
    [1221.93,-838.3,3,8,.622,2.067,1.327,-.53,5.63,5.389],
    [1214.83,-843.24,0,4,.929,1.778,1.311,.39,3.87,2.17],
    [1104.3,-125.61,0,4,.973,1.794,1.164,.051,3.61,1.41],
    [1098.9,-133.26,6,23,.333,2.374,1.248,.24,1.519,1.311],
    [1110.91,-130.8,3,8,.713,2.039,1.338,-.55,4.3,5.39],
    [1104.12,-136.82,1,6,.544,1.336,1.217,.17,2.494,2.37],
    // Resting water out of the west plunge, the spring and the gorge bend.
    [-1388.12,185.3,1,4,.584,1.472,1.173,.357,2.733,2.143],
    [-1382.45,181.62,6,18,.261,1.603,1.154,-.613,2.558,1.706],
    [-1396.23,183.31,3,7,.396,1.577,1.224,.491,2.949,3.814],
    [-1403.61,185.18,6,18,.302,2.248,1.133,.313,3.932,4.623],
    [-1387.8,197.97,2,5,.698,1.615,1.093,.796,2.795,3.133],
    [-1384.1,201.94,6,16,.296,1.584,1.134,.642,2.789,3.874],
    [-1070.83,391.83,1,6,.764,1.974,1.114,.319,3.284,2.883],
    [-1075.69,395.04,6,21,.351,2.237,1.167,.716,4.651,2.141],
    [-1076.1,388.67,0,4,.974,2.197,1.217,-.532,5.718,3.827],
    [-947.57,421.1,4,6,.732,2.412,1.244,.327,4.739,2.647],
    [-1064.63,385.14,3,9,.496,1.944,1.331,-.256,2.226,2.723],
    [-1068.26,381.57,6,21,.286,1.876,1.367,.723,1.591,5.152],
    [-944.58,425.47,0,4,.872,1.724,1.353,.201,2.658,1.97],
    [-940.77,421.24,6,19,.322,2.021,1.265,.821,1.735,1.58],
    // Brackish water inside the headlands
    [186.51,970.88,9,3,1.096,1.832,1.274,-.737,2.19,1.58],
    [194.27,970.18,7,17,.493,1.748,1.129,.573,1.617,1.478],
    [177.21,972.62,6,24,.393,2.341,1.361,-1.062,1.23,3.151],
    [187.11,963.24,6,23,.387,2.186,1.182,-.217,2.337,1.431],
    [196.81,961.79,9,4,.943,2.017,1.212,.187,2.192,4.716]
 ])stock(...args);
 // Follow the mountain stream even where the wetted width is less
 // than the spacing used for open water.
 const west=EV.headwaters.westernBranch;
 for(const line of [EV.headwaters.river,EV.headwaters.mirrorInlet.river,EV.headwaters.mirrorInlet.inlet,
    west.river,west.pool,west.outlet])for(let j=1;j<line.length;j++){
    const [x,,z]=line[j-1],[u,,v]=line[j];
    const length=hypot(u-x,v-z);
    for(let k=7;k<length;k+=13.93)stock(mix(x,u,k/length),mix(z,v,k/length));
 }
 for(let z=-1702;z<1051;z+=16.034)for(let x=-91;x<1197;x+=16.713)
    stock(x+(rnd()-.5)*12.3,z+(rnd()-.5)*11.49);
 for(let z=150;z<473;z+=14.715)for(let x=-1440;x< -866;x+=14.19)stock(x,z);
 // Shorter nursery runs fit narrow side channels and gravel shelves
 // where an adult patrol would reach dry ground.
 const filled=new Map(),bin=(x,z)=>Math.floor(x/17)+128*Math.floor(z/17);
 function record(s){
    const id=bin(s.x,s.z);
    if(!filled.has(id))filled.set(id,[]);
    filled.get(id).push(s);
 }
 for(const s of sets)record(s);
 function near(x,z){
    const id=bin(x,z);
    for(let i=-128;i<=128;i+=128)for(let j=-1;j<=1;j++){
       const list=filled.get(id+i+j);
       if(list&&list.some(s=>(x-s.x)**2+(z-s.z)**2<241))return true;
    }
    return false;
 }
 for(let v=-1702;v<972;v+=9.872)for(let u=-94;u<712;u+=10.067){
    const x=u+6*rnd(),z=v+6*rnd(),water=level(x,z);
    if(water<.29||water-field.height(x,z)<2.62||near(x,z))continue;
    const before=sets.length;
    const id=rnd()<.587?6:z< -600?1:7;
    stock(x,z,id,id===6?11:6,id===6?.254:.389,1.14,1.217,rnd()*TAU,1.36,rnd()*TAU);
    if(sets.length>before)record(sets.at(-1));
 }
 return clearCliffs(sets,scenery);
}
W.pondlife=(field,rock,seabed=[],scenery=[])=>{
 const lite=field.n===513,shapes=new Map(),groups=new Map();
 for(const s of populate(field,rock,seabed,scenery)){
    const form=species[s.id][0];
    if(!shapes.has(form))shapes.set(form,body(form,lite));
    const key=[s.feature,form,Math.floor(s.x/238),Math.floor(s.z/238)].join('/');
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(s);
 }
 return Array.from(groups.values(),sets=>batch(sets,shapes.get(species[sets[0].id][0]),lite));
};
})();
