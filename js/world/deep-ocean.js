'use strict';
(() => {
const W=EV.world;
const {sin,cos,atan2,hypot,sqrt,min,max,abs,PI,floor}=Math;
const tau=2*PI;
const mod=(t,n)=>t-n*floor(t/n);
const mix=(a,b,t)=>a+t*(b-a);
const clamp=(v,a,b)=>max(a,min(v,b));
function smooth(a,b,x){const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
const bull=0,cow=1,calf=2,sperm=3;
const body=0,dorsal=1,arm=2,fluke=3,lid=4,eye=5,jaw=7,vent=8,knuckle=9;

// The nose points along +Z. Each row is a fraction of total length from
// rostrum to flukes, upper and lower contour, breadth on one side, and
// cross-section exponent. The sperm whale's spermaceti organ produces a
// high, blunt face. A separate, narrow lower jaw projects under it.
const orcinus=[
 [0,.009,-.006,.005,.97],[.007,.029,-.016,.026,.96],[.021,.043,-.025,.038,.94],
 [.048,.061,-.034,.051,.935],[.079,.074,-.046,.06,.947],
 [.119,.085,-.056,.066,.971],[.163,.099,-.066,.076,.978],
 [.212,.105,-.081,.088,.978],[.278,.112,-.101,.098,.984],
 [.342,.119,-.104,.103,.99],[.402,.113,-.095,.099,.986],
 [.46,.109,-.086,.093,.99],[.521,.094,-.071,.083,.995],
 [.577,.079,-.061,.07,1],[.641,.064,-.049,.058,1],
 [.706,.054,-.039,.045,.987],[.777,.037,-.035,.031,.986],
 [.834,.021,-.029,.023,.962],[.879,.013,-.023,.019,.962],
 [.908,.006,-.019,.018,.952],[.936,.001,-.013,.014,.928],[.956,-.005,-.009,.002,.94]
];
const physeter=[
 [0,.042,-.022,.029,.671],[.002,.061,-.037,.048,.645],
 [.012,.077,-.051,.064,.674],[.032,.089,-.055,.074,.713],
 [.061,.096,-.057,.081,.736],[.115,.101,-.058,.089,.746],
 [.177,.102,-.061,.093,.767],[.237,.097,-.064,.095,.806],
 [.275,.094,-.069,.097,.833],[.32,.091,-.08,.098,.864],
 [.376,.09,-.091,.098,.914],[.444,.086,-.089,.092,.952],
 [.511,.079,-.081,.087,.965],[.577,.073,-.073,.08,.962],
 [.628,.07,-.064,.072,.954],[.668,.066,-.06,.066,.952],
 [.71,.055,-.051,.057,.957],[.771,.036,-.041,.043,.963],
 [.826,.021,-.033,.031,.982],[.877,.01,-.027,.022,.981],
 [.914,.002,-.021,.023,.927],[.941,-.006,-.016,.011,.957],
 [.95,-.01,-.012,.003,.942]
];
const chin=[
 [.026,-.053,-.061,.004,.82],[.034,-.047,-.068,.011,.81],
 [.055,-.046,-.074,.014,.832],[.129,-.047,-.08,.019,.847],
 [.217,-.049,-.084,.03,.871],[.27,-.049,-.087,.039,.946],
 [.302,-.054,-.088,.052,.967],[.337,-.046,-.086,.057,.973],
 [.37,-.052,-.081,.052,.977]
];

// Closed sections with normals evaluated across both directions of the
// actual surface. Keep the same light across joins between adjacent rows.
function sweep(m,rings,material){
 const n=rings[0].length,last=rings.length-1;
 const pt=(i,k)=>rings[clamp(i,0,last)][mod(k,n)];
 const centre=i=>[0,1,2].map(k=>rings[i].reduce((s,p)=>s+p[k],0)/n);
 const normal=(i,k)=>W.cross(W.sub(pt(i,k+1),pt(i,k-1)),W.sub(pt(i+1,k),pt(i-1,k)));
 const sign=W.dot(normal(1,0),W.sub(pt(1,0),centre(1)))<0?-1:1;
 const offset=m.count();
 for(let i=0;i<=last;i++){
    for(let j=0;j<n;j++){
       const k=mod(j*sign,n);
       const p=pt(i,k),v=W.unit(normal(i,k));
       m.vertex(p,v.map(w=>w*sign),material(p,i,k));
    }
    if(i)m.bridge(offset+(i-1)*n,offset+i*n,n);
 }
 for(const i of [0,last]){
    const c=centre(i),adjacent=centre(i===0?1:i-1);
    const hub=m.vertex(c,W.unit(W.sub(c,adjacent)),material(c,i,0));
    for(let j=0;j<n;j++){
       const a=offset+i*n+j,b=offset+i*n+(j+1)%n;
       if(i)m.face(hub,a,b);else m.face(hub,b,a);
    }
 }
}
const powered=(x,k)=>Math.sign(x)*Math.pow(abs(x),k);
function profile(type,lite){
 const src=type===sperm?physeter:orcinus;
 const scale=type===calf?1.083:type===cow?.936:1;
 return W.path(src.map(([s,top,bottom,r,e])=>{
    const f=mix(scale,1,smooth(.24,.84,s));
    return [s,top*f,bottom*f,r*f,e];
 }),lite?1:2);
}
function surface(rows,s){
 let j=1;while(j<rows.length-1&&rows[j][0]<s)j++;
 const a=rows[j-1],b=rows[j];
 const t=clamp((s-a[0])/(b[0]-a[0]),0,1);
 return a.map((val,k)=>mix(val,b[k],t));
}
function roof(rows,s,side,up=0){
 const [,hi,lo,r,e]=surface(rows,s);
 const v=(1-abs(side)**(2/e))**(.5*e);
 return [side*r,.5*(hi+lo+v*(hi-lo))+up,.5-s];
}
function cheek(rows,s,y,side,raise=0){
 const [,hi,lo,r,e]=surface(rows,s);
 const v=clamp((y*2-hi-lo)/(hi-lo),-1,1);
 return [side*(r*(1-abs(v)**(2/e))**(.5*e)+raise),y,.5-s];
}
function hull(m,rows,n,part){
 const rings=rows.map(([s,hi,lo,r,e])=>Array.from({length:n},(_,i)=>{
    const a=tau*i/n;
    return [r*powered(cos(a),e),mix(lo,hi,(1+powered(sin(a),e))*.5),.5-s];
 }));
 sweep(m,rings,(_,i,k)=>[part,powered(sin(tau*k/n),rows[i][4]),powered(cos(tau*k/n),rows[i][4]),0]);
}

// Every foil has a curved leading edge, tapered aft margin, camber and
// a real return surface. Here the span runs along X, or Y for a dorsal.
function blade(m,lite,part,side,control){
 const rows=W.path(control,lite?1:2),n=lite?8:14;
 const rings=rows.map(([span,base,start,end,r])=>Array.from({length:n},(_,i)=>{
    const a=tau*i/n,u=.5-.5*cos(a);
    const s=.5-mix(start,end,u);
    const depth=base+sin(a)*r*(1+.257*cos(a));
    return side?[side*span,depth,s]:[depth,span,s];
 }));
 sweep(m,rings,(_,i,j)=>[part,sin(tau*j/n),i/(rows.length-1),.5-.5*cos(tau*j/n)]);
}
function orcaFins(m,type,lite){
 // Tall and almost straight in the bull. The matriarch and calf have
 // shorter swept fins, with separate trailing-edge nicks.
 if(type===bull){
    blade(m,lite,dorsal,0,[
      [.077,0,.298,.536,.033],[.108,0,.321,.517,.023],
      [.127,0,.346,.492,.018],[.153,0,.362,.467,.014],
      [.198,-.001,.381,.452,.011],[.228,-.002,.392,.446,.009],
      [.236,-.003,.395,.437,.008],[.243,-.003,.396,.444,.007],
      [.282,-.006,.405,.439,.005],[.308,-.009,.414,.437,.003],
      [.318,-.011,.423,.432,.0012]
    ]);
 }else{
    const short=type===calf;
    blade(m,lite,dorsal,0,[
      [.073,0,.315,.544,.025],[.102,0,.342,.527,.021],
      [.126,0,.365,.483,.016],[.152,0,.387,.456,.012],
      [.17,0,.411,.449,.008],[short?.186:.197,0,.44,.462,.005],
      [short?.191:.211,.001,.462,.481,.003],[short?.193:.214,.001,.485,.49,.001]
    ]);
 }
 for(const s of [-1,1]){
    const size=type===bull?1:type===cow?.88:.904;
    const rows=[[.052,-.024,.205,.323,.02],[.083,-.039,.21,.335,.019],
      [.109,-.055,.22,.359,.015],[.14,-.078,.236,.38,.014],
      [.173,-.103,.26,.389,.012],[.193,-.112,.286,.382,.009],
      [.206,-.116,.314,.365,.005],[.212,-.117,.335,.346,.001]];
    blade(m,lite,arm,s,rows.map(([u,h,a,b,r])=>[u*size,h*size,a,b,r]));
    blade(m,lite,fluke,s,[
      [0,-.007,.871,.947,.009],[.019,-.008,.864,.971,.012],
      [.058,-.011,.865,.976,.011],[.099,-.017,.89,.973,.008],
      [.137,-.021,.934,.977,.005],[.158,-.018,.984,.997,.002],
      [.16,-.017,.997,1,.0007]
    ]);
 }
}
function spermFins(m,lite){
 blade(m,lite,dorsal,0,[
   [.049,0,.575,.719,.035],[.066,0,.601,.695,.028],
   [.078,0,.626,.684,.022],[.091,0,.646,.673,.013],
   [.095,0,.659,.666,.004]
 ]);
 // A line of smaller knuckles continues aft from the dorsal hump.
 for(const [s,h,r] of [[.717,.052,.013],[.757,.041,.010],[.793,.029,.012],
   [.828,.021,.007],[.857,.014,.008],[.883,.009,.005]]){
    blade(m,true,knuckle,0,[[h-r,0,s-.029,s+.022,.014],[h+.005,0,s-.015,s+.013,.011],
       [h+r,0,s-.006,s+.004,.003]]);
 }
 for(const s of [-1,1]){
    blade(m,lite,arm,s,[
      [.069,-.034,.31,.389,.014],[.095,-.054,.321,.41,.012],
      [.124,-.077,.349,.438,.011],[.141,-.091,.381,.458,.009],
      [.149,-.092,.414,.46,.006],[.154,-.091,.44,.448,.001]
    ]);
    blade(m,lite,fluke,s,[
       [0,-.012,.876,.941,.01],[.026,-.013,.865,.967,.012],
       [.071,-.014,.867,.972,.011],[.105,-.016,.885,.97,.009],
       [.136,-.013,.923,.978,.005],[.157,-.011,.98,.995,.002],
       [.16,-.01,.995,1,.001]
    ]);
 }
}
function face(m,type,lite,rows){
 const deep=type===sperm;
 const line=(points,r,part)=>m.tube(points,t=>r*(.34+.66*sin(PI*t)),[part,0,0,0],lite?4:6);
 for(const s of [-1,1]){
    // The eye is separate from the pale oval behind it on an orca.
    const [u,y,w,h]=deep?[.282,-.035,.0053,.0036]:[.124,-.006,.0086,.0052];
    const n=lite?9:16;
    const contours=[[1.62,-.001],[1.17,.0014],[.862,.0019],[.65,.0023],[.18,.0029]];
    const lens=contours.map(([r,d])=>Array.from({length:n},(_,j)=>{
       const a=tau*j/n;
       return cheek(rows,u+r*w*cos(a),y+r*h*(sin(a)+.148*cos(a)),s,d*(deep?.652:1));
    }));
    sweep(m,lens,(_,i)=>[i<2?lid:eye,i===2?1:0,0,0]);
    const arc=W.span(lite?6:11,t=>cheek(rows,u+.014*cos(PI*t),y+h*(1.36*sin(PI*t)+.411),s,.00017));
    line(arc,.00121,lid);
 }
 const nose=deep?.047:.178;
 const aperture=W.span(lite?9:16,t=>roof(rows,nose+(deep?.011:.009)*sin(PI*t),
      (deep?-.291:0)+mix(-.176,.176,t),.00028));
 line(aperture,deep?.0037:.0026,vent);
 line(aperture.map(([x,y,z])=>[x,y-.0004,z-.0048]),.0028,lid);
}
function animal(type,lite){
 const m=W.craft(),rows=profile(type,lite);
 hull(m,rows,lite?18:type===sperm?42:36,body);
 if(type===sperm){
    hull(m,W.path(chin,lite?1:2),lite?10:18,jaw);
    spermFins(m,lite);
 }else orcaFins(m,type,lite);
 face(m,type,lite,rows);
 return m.finish();
}

// The single moving stream carries a centre, heading, flipper rotations,
// and eight articulated axial chords. Body and fin geometry stay resident.
const vertex=`layout(location=0) in vec4 placement;
layout(location=1) in vec4 attitude;
layout(location=2) in vec4 identity;
layout(location=3) in vec3 vertebra1;
layout(location=4) in vec3 vertebra2;
layout(location=5) in vec3 vertebra3;
layout(location=6) in vec3 vertebra4;
layout(location=7) in vec3 vertebra5;
layout(location=8) in vec3 vertebra6;
layout(location=9) in vec3 vertebra7;
layout(location=10) in vec3 vertebra8;
layout(location=11) in vec3 position;
layout(location=12) in vec3 normal;
layout(location=13) in vec4 surface;
out vec3 world,N,localPoint;
out vec4 pigment;
flat out vec2 animal;
mat2 hinge(float a){
 float s=sin(a),c=cos(a);
 return mat2(c,s,-s,c);
}
void main(){
 vec3 p=position,n=normal;
 if(abs(surface.x-2.)<.1){
    float side=sign(p.x);
    vec2 root=identity.x>2.5?vec2(.083,-.044):vec2(.071,-.036);
    root.x*=side;
    float lift=side*(side<0.?identity.z:identity.w)*smoothstep(.0,.374,surface.z);
    mat2 swing=hinge(lift);
    p.xy=root+swing*(p.xy-root);n.xy=swing*n.xy;
 }
 if(p.z<.3){
    vec3 trail[11]=vec3[11](vec3(0.,0.,.4),vec3(0.,0.,.3),vertebra1,vertebra2,vertebra3,
        vertebra4,vertebra5,vertebra6,vertebra7,vertebra8,2.*vertebra8-vertebra7);
    float station=clamp(3.-10.*p.z,0.,8.);
    int i=min(7,int(station));
    float t=station-float(i),u=1.-t;
    vec3 a=trail[i+1],b=trail[i+2];
    vec3 g=.5*(b-trail[i]),h=.5*(trail[i+3]-a);
    vec3 centre=mix(a,b,t*t*(3.-2.*t))+u*t*(u*g-t*h);
    vec3 axis=normalize((a-b)*(6.*t*u)+g*u*(3.*t-1.)+h*t*(2.-3.*t));
    vec3 lateral=normalize(vec3(axis.z,0.,-axis.x));
    mat3 frame=mat3(lateral,cross(axis,lateral),axis);
    p=centre+frame*vec3(p.xy,0.);
    n=frame*n;
 }
 mat2 bank=hinge(attitude.w),pitch=hinge(-attitude.z);
 mat2 turn=mat2(attitude.y,-attitude.x,attitude.x,attitude.y);
 p.xy=bank*p.xy;n.xy=bank*n.xy;
 p.yz=pitch*p.yz;n.yz=pitch*n.yz;
 p.xz=turn*p.xz;n.xz=turn*n.xz;
 world=placement.xyz+placement.w*p;
 localPoint=position;N=normalize(n);pigment=surface;animal=identity.xy;
 gl_Position=projectPoint(world);
}`;
const fragment=`in vec3 world,N,localPoint;
in vec4 pigment;
flat in vec2 animal;
out vec4 result;
float softEdge(float distanceToEdge,float minimumWidth){
 float a=max(minimumWidth,.54*fwidth(distanceToEdge));
 return 1.-smoothstep(-a,a,distanceToEdge);
}
float spot(vec2 p,vec2 size){
 return softEdge(length(p/size)-1.,.013);
}
vec3 orcaSkin(vec3 p,int part,float grain,float weather){
 float s=.5-p.z,v=pigment.y,t=pigment.z,seed=animal.y;
 float young=step(1.5,animal.x),side=sign(p.x);
 vec3 pale=mix(vec3(.944,.946,.928),vec3(.964,.884,.714),young*.683);
 vec3 carbon=vec3(.055,.079,.102)*(.927+.237*seed+.227*young);
 vec3 c=carbon;
 if(part==0){
    // A smoky saddle rising behind the dorsal. Open and closed saddles,
    // unequal notches and a fine shoulder stripe distinguish the animals.
    float r=s-.531+.085*(1.-v)+.008*side+.022*(weather-.5);
    float w=.066+.042*seed+.009*side;
    float saddle=smoothstep(.158,.379,v)*softEdge(abs(r)-w*sqrt(max(.0,v-.16)),.021);
    float notch=spot(vec2(s-.494-.043*v,v-.668),vec2(.041,.337));
    float backLine=1.-smoothstep(.017,.047,abs(v-.586+.33*sin(s*7.31)));
    c+=vec3(.041,.049,.066)*backLine*(1.-smoothstep(.23,.491,s));
    c=mix(c,vec3(.423,.49,.531)*(.749+.327*weather),saddle*(1.-notch*(.864-.761*seed)));
    // The ivory bib wraps under the jaw and breaks into a curved flank
    // tongue at the waist, leaving a narrow black stock behind the patch.
    float bib=-.287-.393*smoothstep(.009,.231,s)+.137*smoothstep(.397,.557,s);
    bib-=.434*smoothstep(.614,.796,s);
    bib+=.018*sin(41.7*s+seed)+.011*(grain-.5);
    float under=softEdge(v-bib,.018)*(1.-smoothstep(.781,.839,s));
    float u=(s-.611-.011*seed)/.129;
    float curve=-.452+.516*u+.172*sin(2.87*u+.331);
    float tongue=spot(vec2(u,v-curve),vec2(1.,.263+.037*seed));
    float flank=1.-(1.-under)*(1.-tongue);
    c=mix(c,pale,flank);
    // The real eye is in the dark skin, in front of the white marking.
    float a=s-.181-.004*side+.008*young;
    float b=p.y-.033-.213*a-.004*(weather-.5)+1.413*a*a;
    float white=spot(vec2(a,b),vec2(.052+.008*seed,.0191+.0026*side+.004*seed+min(.003,a*.051)));
    c=mix(c,pale,white);
    float mouth=-.007-.012*sin(20.93*s)-.004*smoothstep(.06,.144,s);
    float seam=softEdge(abs(p.y-mouth)-.00185,.00072)*(1.-smoothstep(.122,.151,s));
    c=mix(c,carbon*.383,seam);
 }else if(part==3){
    float margin=smoothstep(.039,.125,pigment.w)*(1.-smoothstep(.677,.923,pigment.w));
    float cream=(1.-smoothstep(-.72,-.146,v))*smoothstep(.048,.221,t)*(1.-smoothstep(.69,.94,t));
    c=mix(c,pale,margin*cream*.926);
 }else if(part==1){
    float nick=spot(vec2(t-.642,pigment.w-.97),vec2(.097,.146));
    c+=vec3(.116,.126,.144)*nick*(1.-seed);
 }
 return c*(.874+.147*grain+.092*weather);
}

vec3 physeterSkin(vec3 p,int part,float grain,float weather){
 float s=.5-p.z;
 vec2 st=vec2(s+.183*p.x,p.y+.196*p.x);
 float u=s+.0094*grain+.0141*weather+.009*sin(51.*st.y+13.*s);
 float fade=1.-smoothstep(.0011,.014,length(fwidth(st)));
 float furrow=sin(193.*u+1.4*cos(71.*st.y))+sin(312.*u+1.7*grain)*.45;
 float fold=1.-smoothstep(.031,.216,abs(fract(19.73*u+.223*sin(st.y*32.))-.5));
 float crease=(.051*furrow-.094*fold)*fade*smoothstep(.244,.442,s);
 vec3 ash=mix(vec3(.159,.201,.245),vec3(.435,.478,.491),.131+.476*weather);
 vec3 c=ash*(.757+.373*grain+.151*weather+crease);
 if(part==0){
    float chin=1.-smoothstep(-.944,-.556,pigment.y+.12*grain);
    c+=vec3(.113,.11,.091)*chin;
    float lip=softEdge(abs(p.y+.056+.044*s)-.0023,.00081)*(1.-smoothstep(.221,.318,s));
    c=mix(c,vec3(.04,.057,.062),lip);
    // Interrupted pale rings and old rake marks on the shoulder.
    float k=floor((s-.09)*62.);
    float radius=.0037+.00183*cos(17.21*k)+.00087*(grain-.5);
    vec2 scar=vec2(s-.09-(k+.51+.102*cos(19.71*k))/62.,p.y-.028-.024*sin(.561*k)-.011*cos(21.41*k));
    float worn=softEdge(abs(length(scar)-radius)-.000973,.00026);
    float age=(.146+.307*grain)*smoothstep(.105,.133,s)*(1.-smoothstep(.197,.263,s));
    age*=smoothstep(.11,.56,.53+.36*sin(11.*k+scar.x*457.)+.17*cos(68.*k));
    c=mix(c,vec3(.694,.701,.663),worn*age*fade);
    float scrape=s+.373*p.y+.002*cos(94.*p.y);
    float scratch=softEdge(abs(scrape-.312)-.0012,.0003)+softEdge(abs(scrape-.32)-.0008,.0004);
    c+=vec3(.143,.134,.126)*scratch*(1.-smoothstep(.011,.037,abs(p.y-.026)))*fade;
 }else if(part==7){
    c=mix(c,vec3(.641,.653,.629),(.103+.149*grain)+.508*(1.-smoothstep(-.83,.912,pigment.y)));
 }else if(part==2||part==3)c*=.753;
 return c;
}
void main(){
 vec3 n=normalize(N),v=normalize(eye-world);
 if(dot(n,v)<0.)n=-n;
 int part=int(pigment.x+.5);
 vec2 p=vec2(localPoint.z+.217*localPoint.x,localPoint.y+.373*localPoint.x);
 float grain=texture(soilTex,p*3.871+animal.y).g;
 float weather=texture(rockTex,p*1.473+.712*animal.y).r;
 vec3 c=animal.x>2.5?physeterSkin(localPoint,part,grain,weather):orcaSkin(localPoint,part,grain,weather);
 if(part==4)c*=.679;
 if(part==5)c=mix(vec3(.012,.021,.028),vec3(.237,.167,.093),pigment.y);
 if(part==8)c=vec3(.027,.034,.039);
 vec3 key=normalize(vec3(-.407,.853,.397));
 float sunlight=max(0.,dot(n,key));
 float rim=pow(clamp(1.-dot(v,n),0.,1.),3.);
 float spec=pow(max(0.,dot(n,normalize(key+v))),part==5?62.:32.);
 vec3 bounce=vec3(.577,.689,.791)+vec3(.291,.287,.256)*n.y;
 vec3 l=c*(bounce+vec3(.588,.549,.494)*sunlight);
 l+=vec3(.701,.887,.979)*(rim*.149+spec*(part==5?1.19:animal.x>2.5?.117:.226));
 if(part==8)l=mix(l,c,.841);
 result=vec4(l,1.);
}`;
W.register('odontocete',vertex,fragment);

// All depths are world metres. The orcas travel obliquely across the
// shelf edge in a staggered family formation. Each member has its own
// surfacing times and breath cadence, with the calf beside the cow.
const home=[-967,-36,1502],familyPeriod=163,approach=1.117;
function individual(type,length,mark){
 const nose=type===sperm?roof(profile(type,false),.058,-.291):roof(profile(type,false),.187,0);
 return {type,length,mark,nose};
}
function orca(type,length,mark,lag,lane,level,delay){
 const period=familyPeriod;
 const at=(tau-approach-lag)*period/tau+delay;
 return {...individual(type,length,mark),lag,lane,level,delay,period,
    breaths:[at-4.341,at+4.714]};
}
const family=[
 orca(bull,7.914,.198,0,0,0,0),
 orca(cow,6.417,.847,.083,5.692,.476,1.126),
 orca(calf,3.682,.487,.124,2.549,2.38,1.72),
 orca(cow,5.793,.59,-.108,3.718,-1.73,-1.42)
];

// The solitary bull makes a deep search pass above the lanternfish
// and squid habitat, climbs westward, ventilates, then sounds again.
// A uniform cubic B-spline keeps velocity and acceleration continuous.
// Integrating transit time along it lets short turns and long descents
// coexist without the animal accelerating between widely spaced marks.
const ascent=[
 [181,-444,1957],[229,-458,1974],[258,-465,2006],[247,-472,2043],
 [211,-475,2072],[167,-468,2081],[119,-468,2079],[52,-504,2061],
 [-7,-534,2046],[-104,-539,2029],[-177,-521,2028],[-239,-484,2034],
 [-297,-434,2048],[-349,-343,2063],[-402,-244,2075],
 [-484,-135,2068],[-539,-61,2056],[-569,-24,2048],[-589,-9,2041]
];
const recovery=[
 [-604,-4.3,2030],[-624,-4.3,2019],[-649,-4.3,1996],[-673,-4.3,1972],
 [-687,-4.3,1945],[-677,-4.3,1922],[-658,-4.3,1913],
 [-632,-4.3,1918],[-606,-4.3,1927],[-586,-4.3,1936]
];
const descent=[
 [-564,-10,1945],[-541,-27,1952],[-511,-73,1964],[-487,-126,1972],
 [-451,-189,1980],[-406,-282,1992],[-343,-385,2001],[-267,-461,2006],
 [-196,-494,1999],[-113,-492,1971],[-23,-455,1948],[64,-427,1939],[141,-428,1944]
];
const dive=[...ascent,...recovery,...descent];
function curve(u){
 const i=floor(u),t=u-i;
 const a=dive[mod(i-1,dive.length)],b=dive[i%dive.length],
       c=dive[(i+1)%dive.length],d=dive[(i+2)%dive.length];
 const point=[],v=[],acc=[];
 for(let k=0;k<3;k++){
    const p=(a[k]+4*b[k]+c[k])/6,q=(c[k]-a[k])*.5;
    const r=(a[k]-2*b[k]+c[k])*.5,s=(3*(b[k]-c[k])+d[k]-a[k])/6;
    point[k]=p+t*(q+t*(r+t*s));
    v[k]=q+t*(2*r+3*t*s);
    acc[k]=2*r+6*s*t;
 }
 const speed=1.326+.973*smooth(0,96,-point[1])-.326*smooth(345,471,-point[1])+.123*sin(u*tau*3/dive.length);
 return {point,v,acc,duration:hypot(...v)/speed,angle:atan2(v[0],v[2])};
}
const nearest=(a,b)=>a+tau*Math.round((b-a)/tau);
const samples=32;
function timetable(){
 const entries=[];
 let seconds=0,heading=curve(0).angle,previous;
 for(let i=0;i<=dive.length*samples;i++){
    const point=curve(i/samples);
    if(i){
       const half=curve((i-.5)/samples).duration;
       seconds+=(previous+4*half+point.duration)/(6*samples);
    }
    heading=nearest(point.angle,heading);
    entries.push({seconds,heading,inverse:1/point.duration});
    previous=point.duration;
 }
 return entries;
}
const table=timetable();
const period=table.at(-1).seconds;
const amount=Math.round((table.at(-1).heading-table[0].heading)/tau)*tau;
const airStart=table[(ascent.length+1)*samples].seconds+4;
const airEnd=table[(ascent.length+recovery.length-2)*samples].seconds-4;
const loner={...individual(sperm,15.874,.649),period,
   breaths:Array.from({length:7},(_,i)=>mix(airStart,airEnd,i/6))};
function transit(t){
 const lap=floor(t/period),local=t-lap*period;
 let l=0,r=table.length-1;
 while(r-l>1){
    const j=(l+r)>>1;
    if(table[j].seconds<=local)l=j;else r=j;
 }
 const a=table[l],b=table[r],span=b.seconds-a.seconds,f=(local-a.seconds)/span;
 const u=(l+f*f*(3-2*f))/samples+span*f*(1-f)*(a.inverse*(1-f)-b.inverse*f);
 const {point,v,acc,duration,angle}=curve(u);
 const run=hypot(v[0],v[2]);
 return {point,heading:nearest(angle,a.heading)+amount*lap,
    rate:(v[2]*acc[0]-v[0]*acc[2])/(run*run*duration),run:run/duration,dy:v[1]/duration};
}
function shelf(q,t){
 const w=tau/q.period,a=approach+t*w+q.lag;
 const s=sin(a),c=cos(a),g=sin(2*a+.39),h=cos(2*a+.39);
 const r=72.3+q.lane,d=60.6+q.lane;
 const x=home[0]+r*(s+.04*g),z=home[2]+d*(c+.048*h);
 const vx=r*(c+.08*h),vz=-d*(s+.096*g);
 const ax=-r*(s+.16*g),az=-d*(c+.192*h);
 const heading=nearest(atan2(vx,vz),a+PI*.5);
 const phase=a-w*q.delay;
 const u=clamp((.5-.5*cos(phase)-.038)/.924,0,1);
 const depth=u*u*(3-2*u),gradient=6*u*(1-u)*.5*sin(phase)*w/.924;
 const shift=2*phase+turnSeed(q);
 const drop=69.4-.658*sin(shift)-q.level*.73;
 const floor=-3.759+q.level*.27;
 const y=floor-depth*drop;
 return {point:[x,y,z],heading,rate:w*(vz*ax-vx*az)/(vx*vx+vz*vz),
    run:w*hypot(vx,vz),dy:-gradient*drop+depth*1.316*w*cos(shift)};
}
const turnSeed=q=>tau*q.mark;
function pose(q,t){
 const deep=q.type===sperm;
 const path=deep?transit(t):shelf(q,t);
 const [x,base,z]=path.point,{run,heading,rate}=path;
 const phase=t*tau/q.period,seed=turnSeed(q);
 let dt=Infinity;
 for(const beat of q.breaths){
    const gap=mod(t-beat+q.period*.5,q.period)-q.period*.5;
    if(abs(gap)<abs(dt))dt=gap;
 }
 // A rounded lift places the blowhole just through the surface. Most of
 // the back stays below the air-water interface, except the dorsal fin.
 const half=deep?5.281:3.86,h=dt/half,rest=max(0,1-h*h);
 const height=-q.nose[1]*q.length+.112-base;
 const y=base+height*rest**3;
 const dy=path.dy*(1-rest**3)-6*h*rest*rest*height/half;
 const submerged=smooth(.78,deep?9.4:5.31,-y);
 const cycle=deep?13:7,pace=phase*cycle+seed;
 const beats=Math.round(q.period*(deep?.219:q.type===calf?.817:q.type===bull?.491:.568));
 const beat=phase*beats+.647*sin(pace)+seed;
 const pulse=smooth(-.736,.727,cos(pace)+.257*sin(phase*3));
 const drive=(.371+.676*pulse)*(.059+.941*submerged);
 const lean=deep?.121+.193*sin(phase*9+seed):.148*sin(phase*3+seed);
 const roll=(clamp(-.51*rate*run,-.204,.204)+lean)*
    (.016+.984*submerged);
 const pitch=atan2(dy,run)*(.074+.926*submerged)+.019*drive*sin(beat);
 const dx=sin(heading),dz=cos(heading);
 const sweep=(deep?.121:.163)*sin(phase*(deep?11:4)+seed);
 return {x,y,z,heading,dx,dz,roll,pitch,beat,drive,dt,submerged,
   travelPitch:atan2(path.dy,run),left:sweep-.43*roll,right:sweep+.406*roll+.063*sin(phase*(deep?9:5)-seed),
   bend:clamp(q.length*rate/run,-.77,.77),speed:hypot(run,dy)};
}
const chord=[0,.018,.064,.124,.228,.379,.592,.531];
const stride=36,layout=[4,4,4,3,3,3,3,3,3,3,3];
function write(vertices,index,q,time){
 const state=pose(q,time),{x,y,z,dx,dz,pitch,roll,left,right}=state;
 const k=index*stride,deep=q.type===sperm;
 vertices.set([x,y,z,q.length,dx,dz,pitch,roll,q.type,q.mark,left,right],k);
 let u=0,v=0,w=.3;
 for(let j=0;j<8;j++){
    const bend=state.bend*max(0,j-.5)*.1;
    const effort=(deep&&j<3?.291:1)*chord[j]*state.drive;
    const wave=effort*sin(state.beat-.586*j-(j===7?.694:0));
    const slope=wave-.143*(1-state.submerged)*j/7;
    const run=.1*cos(slope);
    u+=sin(bend)*run;v+=sin(slope)*.1;w-=cos(bend)*run;
    vertices[k+12+3*j]=u;vertices[k+13+3*j]=v;vertices[k+14+3*j]=w;
 }
}

// A delayed veil of spray travels away from the vent in world space.
// The sperm whale's single left-hand nostril gives an oblique plume.
W.register('whaleBreath',`layout(location=0) in vec4 mistCenter;
layout(location=1) in vec4 mist;
out vec2 uv;
out float opacity;
out float seed;
out vec3 world;
void main(){
 uv=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;
 opacity=mist.x;seed=mist.y;
 world=mistCenter.xyz+mistCenter.w*(right*uv.x+up*uv.y*mist.z);
 gl_Position=opacity>0.?projectPoint(world):vec4(2.,2.,2.,1.);
}`,`in vec2 uv;
in float opacity;
in float seed;
in vec3 world;
out vec4 result;
void main(){
 vec2 st=uv*.264+vec2(seed,clock*.117);
 float fleck=texture(soilTex,st).r;
 float soft=1.-smoothstep(.03,1.,dot(uv,uv)+.219*(fleck-.5));
 float alpha=opacity*soft*smoothstep(-.054,.157,world.y)*(.47+fleck);
 result=vec4(vec3(.877,.941,.963),alpha);
}`);
function blowhole(q,p){
 const [x,y,z]=q.nose,c=cos(p.roll),s=sin(p.roll);
 const u=x*c-y*s,v=x*s+y*c;
 const a=v*cos(p.pitch)+z*sin(p.pitch),b=z*cos(p.pitch)-v*sin(p.pitch);
 return [p.x+q.length*(u*p.dz+b*p.dx),p.y+q.length*a,p.z+q.length*(b*p.dz-u*p.dx)];
}
function spray(tracks,lite){
 const deep=tracks[0].type===sperm,count=lite?14:28;
 const random=W.random(deep?8418:91876),seeds=Array.from({length:count},()=>[
    random()*.462-.21,random()*.71+1.34,random()*.43+.767,random()-.5,random()-.5,random()
 ]);
 const vertices=new Float32Array(tracks.length*count*8);
 function animate(t){
    vertices.fill(0);
    for(const [i,q] of tracks.entries()){
       const {dt}=pose(q,t);
       if(dt<-.22||dt>2.38)continue;
       for(let j=0;j<count;j++){
          const [gap,life,h,a,b,f]=seeds[j],age=dt-gap;
          if(age<0||age>=life)continue;
          const p=pose(q,t-age),[x,y,z]=blowhole(q,p);
          const u=age/life,w=u*(2-u),scale=deep?3.46:.196*q.length;
          const rise=scale*h*w;
          const side=rise*((deep?-.722:0)+a*.393),forward=rise*((deep?.571:.087)+b*.371);
          const px=x+side*p.dz+forward*p.dx+.311*age;
          const pz=z-side*p.dx+forward*p.dz-.241*age;
          const size=scale*(.022+.187*u+.155*u*f);
          const fade=smooth(0,.057,u)*(1-smooth(.17,1,u));
          vertices.set([px,y+rise,pz,size,fade*(lite?.268:.186),f,.947+f*.407,0],8*(i*count+j));
       }
    }
 }
 return {key:'whaleBreath',transparent:true,species:deep?'sperm':'orcas',animate,
    instances:count*tracks.length,vertices,layout:[4,4],range:216,subsea:surfaceRange,
    bounds:deep?[-640,2,1975,103]:[home[0],2,home[2],113]};
}
// Keep the breath and the animal in view together on surface approaches.
const surfaceRange=96;
function school(type,tracks,lite){
 const deep=type===sperm;
 const shape=animal(type,lite),vertices=new Float32Array(tracks.length*stride);
 const animate=t=>tracks.forEach((q,i)=>write(vertices,i,q,t));
 animate(0);
 return {key:'odontocete',feature:'sea',species:deep?'sperm':'orcas',tracks,
   instances:tracks.length,layout,vertices,shape:shape.vertices,indices:shape.indices,
   shapeLayout:shape.layout,animate,bounds:deep?[-212,-266,1998,584]:[...home,114],
   range:deep?832:292,subsea:surfaceRange};
}
W.deepOcean=field=>{
 const lite=field.n===513;
 return [school(bull,[family[0]],lite),school(cow,[family[1],family[3]],lite),school(calf,[family[2]],lite),
    school(sperm,[loner],lite),spray(family,lite),spray([loner],lite)];
};
function encounter(q,t,aspect){
 const deep=q.type===sperm,p=pose(q,t);
 const portrait=smooth(1.19,.48,aspect);
 const tablet=smooth(.67,1.147,aspect)*(1-smooth(1.19,1.694,aspect));
 const narrow=clamp(.452/aspect,1,1.32);
 const d=q.length*narrow*(deep?.862+.674*portrait+.141*tablet:1.591+.915*portrait+.476*tablet+1.221*portrait*portrait);
 // Ease from a side view to a slight three-quarter view through the
 // dive. Use the path tangent so each tail stroke stays out of the camera.
 const phase=t*tau/q.period;
 const bearing=deep?.226+.115*sin(phase*15+.38):.112-.128*portrait;
 const below=deep?.303+.055*cos(phase*11-.35):.137+.093*portrait;
 const bank=deep?p.travelPitch:0;
 const side=cos(bearing)*cos(below),up=-cos(bearing)*sin(below);
 const lead=sin(bearing)*cos(bank)-up*sin(bank);
 const height=sin(bearing)*sin(bank)+up*cos(bank);
 const yaw=p.heading+PI*.5-atan2(lead,side);
 const range=d*hypot(side,lead);
 return {x:p.x+range*sin(yaw),y:p.y+d*height,z:p.z+range*cos(yaw),
    yaw,pitch:atan2(d*height-(deep?.136:.411),range)};
}
W.deepEncounters=(field,time=0,aspect=16/9)=>({
 orcas:encounter(family[0],time,aspect),
 sperm:encounter(loner,time,aspect)
});
W.deepPose=pose;
W.deepBlowhole=blowhole;
})();
