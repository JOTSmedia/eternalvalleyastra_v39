'use strict';
(() => {
const W=EV.world,{TAU,palette:P,shade,span,mix,unit}=W;
const {sin,cos,PI,abs,max,min,ceil}=Math;
const {ivory,lime,gilt,bronze,gold,white}=P;
const brass=[.92,.64,.305,27],cedar=[.449,.235,.13,25],bark=[.26,.172,.107,25];
const soil=[.226,.201,.129,7],plaster=[.899,.797,.634,11],tile=[.887,.812,.644,10];
const marble=[.871,.812,.712,12],shell=[.952,.915,.812,15],sand=[.823,.581,.387,19];
const ashlar=[.713,.663,.562,3],slate=[.24,.285,.316,6],jade=[.172,.361,.337,6];
const pearl=[.817,.94,.958,33],aqua=[.22,.811,.945,9],sunlight=[1.13,.774,.351,9];
// Stone, floor, inlay, foliage, blossom. The richer hues occupy narrow
// bands of stone and irregular clusters among a much larger mass of green.
const materials={
 coast:[ashlar,marble,[.159,.363,.378,15],[.23,.395,.219],[.967,.636,.429]],
 cloister:[ashlar,[.853,.739,.619,12],[.354,.213,.192,15],[.204,.346,.126],[.892,.377,.433]],
 wood:[[.584,.557,.465,21],[.786,.718,.576,3],[.212,.355,.262,15],[.251,.384,.124],[.644,.479,.837]],
 sun:[sand,[.853,.655,.475,3],[.477,.221,.137,15],[.321,.416,.258],[.999,.654,.16]],
 oasis:[sand,marble,[.143,.343,.398,15],[.164,.334,.136],[.993,.592,.179]],
 alpine:[[.555,.54,.508,3],[.725,.718,.677,12],[.184,.252,.309,15],[.164,.29,.226],[.912,.899,.989]],
 lake:[[.556,.549,.491,21],[.807,.764,.697,12],[.232,.333,.351,15],[.27,.384,.161],[1,.655,.677]],
 lily:[[.522,.638,.553,32],[.774,.833,.727,15],[.147,.354,.307,15]],
 coral:[[.58,.577,.49,32],[.915,.833,.667,15],[.126,.384,.446,15]],
 deep:[[.326,.398,.434,32],[.38,.483,.56,15],[.084,.177,.296,15]]
};
// Yaw zero looks from the south. Angles on the border start at the
// north side so the centre of the loggia faces the arriving camera.
const polar=(a,r,h=0)=>[r*sin(a),h,-r*cos(a)];
function frame(site){
 const [x,y,z]=site.position,c=cos(site.yaw),s=sin(site.yaw);
 const at=(u,h,d)=>[x+u*c+d*s,y+h,z+d*c-u*s];
 function place(mesh){
    const v=mesh.vertices;
    for(let i=0;i<v.length;i+=10){
       const u=v[i],d=v[i+2],nx=v[i+3],nz=v[i+5];
       v[i]=x+u*c+d*s;v[i+1]+=y;v[i+2]=z+d*c-u*s;
       v[i+3]=nx*c+nz*s;v[i+5]=nz*c-nx*s;
    }
    return mesh;
 }
 return {at,place};
}
// Sweep a cut stone section around the court. Each change of slope has
// its own normal and pigment so a narrow chamfer catches the sun.
function course(m,start,end,n,section,capped=false){
 const circle=end-start>TAU-.0001;
 for(let j=1;j<section.length;j++){
   const [r,h]=section[j-1],[d,y,color]=section[j];
   const k=m.count(),dy=y-h,dr=d-r,L=Math.hypot(dy,dr);
   for(const [w,v] of [[r,h],[d,y]])for(let i=0;i<(circle?n:n+1);i++){
     const a=start+(end-start)*i/n;
     m.vertex(polar(a,w,v),[sin(a)*dy/L,-dr/L,-cos(a)*dy/L],color);
   }
   const count=circle?n:n+1;
   m.bridge(k,k+count,count,circle);
 }
 if(capped)for(const a of [start,end]){
   const closed=section[0][0]===section.at(-1)[0];
   const average=i=>section.reduce((sum,p)=>sum+p[i],0)/section.length;
   const center=polar(a,closed?average(0):.5*(section[0][0]+section.at(-1)[0]),closed?average(1):.118);
   for(let j=1;j<section.length;j++){
     const [r,h]=section[j-1],[d,y,c]=section[j];
     m.tri(center,polar(a,r,h),polar(a,d,y),c);
   }
 }
}
// All inlays stay below the removable sample lawn. The wreath is cut
// from individual leaves and each petal has a light and a shadow face.
function roundel(m,style,metal){
 const normal=[0,1,0];
 function piece(path,center,c,h=.006){
   const k=m.vertex([center[0],h,center[1]],normal,c);
   for(let i=0;i<path.length;i++){
      const [x,z]=path[i];
      m.vertex([x,h,z],normal,c);
      m.face(k,k+i+1,k+1+(i+1)%path.length);
   }
 }
 function oval(x,z,rx,rz,a,c,h=.006){
    const u=cos(a),v=sin(a);
    const outline=span(18,t=>[x+u*rx*cos(TAU*t)+v*rz*sin(TAU*t),z+u*rz*sin(TAU*t)-v*rx*cos(TAU*t)]);
    piece(outline.slice(0,-1),[x,z],c,h);
 }
 if(style==='cloister'||style==='wood'){
    const pad=[[0,-.416],[.461,-.232],[.963,.321],[1.127,.689],[.987,1.063],
       [.622,1.161],[0,1.046],[-.622,1.161],[-.987,1.063],[-1.127,.689],[-.963,.321],[-.461,-.232],[0,-.416]];
    piece(W.path(pad,4).slice(0,-1),[0,.449],gilt);
    for(const side of [-1,1]){
       oval(side*.493,-1.251,.378,.514,.186*side,gilt);
       oval(side*1.294,-.623,.33,.454,.551*side,gilt);
       const tip=(a,r,h=.006)=>[side*sin(a)*r,h,cos(a)*r];
       for(let j=0;j<18;j++){
          const a=.063+j*.139,b=a+.139;
          m.quad(tip(a,2.402),tip(b,2.402),tip(b,2.456),tip(a,2.456),brass,normal);
          if(j%2)continue;
          for(const s of [-1,1]){
             m.quad(tip(a,2.426),tip(a+.075,2.417+s*.218),tip(a+.214,2.426+s*.331),
                 tip(a+.118,2.432+s*.074),s<0?metal:ivory,normal);
          }
       }
    }
    oval(0,2.421,.122,.122,0,metal);
    return;
 }
 const sun=style==='sun',lotus=style==='lily'||style==='lake',snow=style==='alpine';
 const segments=lotus?10:snow?12:sun?24:16;
 for(let j=0;j<segments;j++){
    const a=j*TAU/segments,short=j%2===1;
    const len=short?(lotus?2.372:2.039):2.833;
    const p=(x,z)=>[z*sin(a)+x*cos(a),.006,x*sin(a)-z*cos(a)];
    const c=short?metal:shell,d=short?gilt:metal;
    if(lotus){
       const w=short?.371:.571;
       for(const s of [-1,1]){
          const k=s*w;
          m.quad(p(0,.323),p(k*.658,1.16),p(k,1.791),p(0,1.748),s>0?c:d,normal);
          m.quad(p(0,1.748),p(k,1.791),p(.822*k,2.136),p(0,len),s>0?c:d,normal);
       }
    }else if(sun){
       m.tri(p(-.124,1.172),p(.124,1.172),p(0,len),short?shell:metal,normal);
    }else{
       const w=short?.142:.316;
       m.quad(p(0,.266),p(-w*.831,.961),p(-w,1.367),p(0,len),c,normal);
       m.quad(p(0,len),p(w,1.367),p(w*.831,.961),p(0,.266),d,normal);
       if(snow&&!short)for(const s of [-1,1]){
          m.quad(p(0,1.451),p(.617*s,2.117),p(.301*s,2.035),p(0,1.763),ivory,normal);
       }
    }
 }
 const r=sun?1.024:.389;
 oval(0,0,r,r,0,metal,.008);
 oval(0,0,r*.731,r*.731,0,sun?gilt:ivory,.009);
}
function pavement(m,style,lite){
 const wet=['coral','deep','lily'].includes(style),deep=style==='deep';
 const [stone,ground,band]=materials[style],metal=deep?aqua:brass;
 const n=lite?64:96,extent=wet?8.79:10.84;
 const edge=style==='oasis'?tile:band;
 const list=[[extent,-.32],[extent,-.121,stone],[extent-.041,-.059,metal],
   [extent-.044,-.021,lime],[extent-.089,0,shell],[7.51,0,ground],
   [7.38,0,band],[7.32,0,metal],[6.97,0,edge],[6.91,0,metal],
   [6.78,0,band],[3.66,0,ground],[3.53,0,band],[3.46,0,metal],
   [3.22,0,shell],[3.14,0,metal],[2.985,0,band]];
 course(m,0,TAU,n,list);
 const k=m.vertex([0,0,0],[0,1,0],band);
 for(let i=0;i<n;i++){
   m.vertex(polar(TAU*i/n,2.985),[0,1,0],band);
   m.face(k,k+1+(i+1)%n,k+1+i);
 }
 roundel(m,style,metal);
 for(let j=0;j<8;j++){
    const a=TAU*j/8;
    const p=(x,z)=>[z*sin(a)+x*cos(a),.006,x*sin(a)-z*cos(a)];
    m.quad(p(0,3.78),p(-.163,4.184),p(0,5.48),p(.163,4.184),shade(band,1.28),[0,1,0]);
 }
 for(let j=0;j<32;j++){
   const a=TAU*j/32;
   m.quad(polar(a,6.978,.006),polar(a-.041,7.136,.006),polar(a,7.312,.006),polar(a+.041,7.136,.006),j%4?ivory:metal,[0,1,0]);
 }
 if(wet){
    // An enamelled frieze follows the submerged edge. Its returns are
    // below the swimming surface, on the solid side of the plinth.
    course(m,0,TAU,n,[[8.785,-.124],[8.896,-.169,metal],[8.926,-.253,pearl],
       [8.896,-.307,band],[8.896,-.511,band],[8.933,-.544,metal],
       [8.949,-.633,stone],[8.787,-.681,stone]]);
    for(let j=0;j<32;j++){
       const a=TAU*j/32;
       const p=(x,h)=>polar(a+x,8.927,h);
       m.quad(p(0,-.498),p(.036,-.407),p(0,-.319),p(-.036,-.407),j%4===0?metal:pearl);
    }
    return;
 }
 // The parapet follows the rear edge of the loggia.
 const rail=style==='wood'||style==='lake'||style==='alpine'?cedar:ivory;
 course(m,-1.042,1.042,lite?22:36,[[10.563,-.04],[10.563,.112,stone],[10.607,.158,stone],
   [10.607,.329,stone],[10.572,.364,metal],[10.557,.414,rail],[10.847,.414,rail],
   [10.847,.366,stone],[10.809,-.034,stone]],true);
 m.tube(span(lite?24:36,t=>polar(2.058*t-1.029,10.692,.893)),.067,rail,6);
 for(let i=-17;i<=17;i++){
    const a=i*.06;
    m.rod(polar(a,10.692,.401),polar(a,10.692,.893),i%3?.035:.076,i%3?bronze:rail,5);
 }
 // A short break in each planted crescent makes room for a bench.
 for(const s of [-1,1]){
   for(const [a,b,h] of [[.985,1.581,.467],[1.928,2.639,.326]]){
      const ends=s>0?[a,b]:[-b,-a];
      course(m,...ends,lite?7:11,[[7.941,-.02],[7.941,.105,stone],[8.012,.154,lime],
       [8.041,h,stone],[7.996,h+.026,metal],[7.979,h+.102,ivory],[8.042,h+.136,shell],
       [8.321,h+.136,shell],[8.364,h+.058,lime],[9.873,h+.058,soil],[9.929,h+.117,stone],
       [10.236,h+.117,lime],[10.261,h+.06,stone],[10.261,-.03,stone]],true);
   }
   // A short seat in each break is supported on dressed stone feet.
   const [a,b]=s>0?[1.603,1.906]:[-1.906,-1.603];
   course(m,a,b,6,[[8.218,.401],[8.218,.457,bronze],[8.259,.525,shell],
      [8.873,.525,shell],[8.91,.454,shell],[8.863,.401,stone],[8.218,.401,stone]],true);
   for(const k of [1.654,1.853])m.box(...polar(k*s,8.55),.245,.412,.582,stone,-k*s);
 }
}
function lamp(m,style,lite){
 const [stone,,band]=materials[style],lake=style==='lake',n=lite?6:10;
 m.lathe(0,0,0,[[0,.38],[.109,.379,stone],[.161,.283,lime],[.219,.298,brass],[.712,.211,stone],
     [.817,.33,band],[.856,.337,brass],[.914,.291,lime],[1.006,.248,bronze],[1.363,.21,sunlight],
     [1.397,.264,brass],[1.441,lake?.548:.347,band],[1.54,.229,lake?slate:bronze],
     [1.671,.086,band],[1.703,.105,brass],[1.814,.003,brass]],stone,n);
 for(let j=0;j<6;j++){
   const a=j*PI/3;
   m.rod(polar(a,.251,.976),polar(a,.228,1.396),.021,bronze,4);
 }
}
const radius=10.331,step=2*Math.asin(1.862/radius);
function post(m,kind,lite){
 const timber=kind==='pergola'||kind==='eaves'||kind==='ridge';
 const stone=kind==='mesa'?sand:kind==='ridge'?ashlar:lime;
 const timberMat=kind==='eaves'?[.556,.181,.086,25]:cedar;
 if(timber||kind==='mesa'){
    const h=kind==='mesa'?2.768:3.112;
    m.box(0,-.04,0,.623,.214,.626,stone);
    m.box(0,.168,0,.524,.606,.519,stone);
    m.box(0,.738,0,.578,.093,.577,brass);
    m.box(0,.817,0,timber?.321:.524,h-.818,timber?.321:.524,timber?timberMat:sand);
    m.box(0,h-.239,0,.431,.083,.445,bronze);
    m.box(0,h-.156,0,.652,.132,.626,timber?timberMat:ashlar);
    m.box(0,h-.024,0,.755,.091,.728,timber?bark:sand);
 }else{
    const h=kind==='lancet'?1.977:2.213;
    W.architecture(m).column(0,-.012,0,h+.045,.193,kind==='coast'?shell:ivory,lite?8:12);
    m.box(0,h-.126,0,.626,.172,.619,kind==='horseshoe'?plaster:lime);
    m.box(0,h+.028,0,.672,.074,.678,brass);
 }
}
function bay(m,kind,lite){
 const art=W.architecture(m),{box,rod,quad}=m;
 if(kind==='pergola'||kind==='eaves'||kind==='ridge'){
   for(const s of [-1,1]){
      box(0,3.093,s*.262,3.844,.187,.154,bark);
      rod([s*1.856,2.228,0],[s*1.056,3.205,0],.117,cedar,5);
      box(1.719*s,3.221,0,.136,.145,1.933,cedar);
   }
   if(kind==='pergola'){
     for(let i=-3;i<=3;i++)box(.453*i,3.265,.046,.13,.178,1.898,cedar);
     for(const s of [-1,1])box(0,3.427,.631*s,3.816,.069,.111,bark);
   }else{
     const lake=kind==='eaves';
     for(const s of [-1,1]){
        box(0,3.284,s*.683,3.921,.125,.142,cedar);
        // The outside of a curved roof has a longer eave than the inside.
        const p=(x,q)=>[x*(1.912-.209*q*s),3.441+(lake?.15:.48)*(1-q)+
           (lake?.489:.142)*(1-q)**2+(lake?.159*x**4*q:0),1.149*q*s];
        const pieces=lake?8:1;
        for(let i=0;i<4;i++)for(let j=0;j<pieces;j++){
           const a=2*j/pieces-1,b=a+2/pieces;
           quad(p(a,i/4),p(b,i/4),p(b,(i+1)/4),p(a,(i+1)/4),lake?jade:slate);
        }
        for(let j=-4;j<=4;j++)m.tube(span(4,q=>p(j/4,q)),.038,j%4?slate:bronze,4);
        m.tube(span(pieces,t=>p(2*t-1,1)),.075,bronze,6);
     }
     box(0,4.029,0,4.08,.132,.209,lake?jade:slate);
   }
   return;
 }
 if(kind==='mesa'){
   box(0,2.69,0,3.81,.207,.743,cedar);
   box(0,2.885,0,3.897,.377,.982,sand);
   box(0,3.254,0,3.921,.081,1.007,gilt);
   box(0,3.319,0,3.932,.175,1.063,sand);
   for(let j=-2;j<=2;j++){
     rod([j*.679,3.033,-.588],[j*.679,3.033,.708],.083,bark,7);
     m.disc(j*.679,3.474,0,.165,.187,sand,8,.133);
   }
   return;
 }
 const gothic=kind==='lancet',arab=kind==='horseshoe';
 const h=gothic?1.994:2.234,lift=gothic?1.811:kind==='coast'?1.074:1.352;
 const top=h+lift+.379;
 art.vault(0,h,0,0,1.613,lift,.246,.547,arab?'horseshoe':gothic?'gothic':'round',
    kind==='coast'?shell:ivory,arab?plaster:ashlar,true,lite?10:18);
 if(arab)for(const s of [-1,1]){
    // The horseshoe returns inside the line of the capital.
    for(const d of [-.273,.273])m.tri([s*1.338,h,d],[s*1.86,h,d],[s*1.86,top-.009,d],plaster);
    box(s*1.492,h-.041,0,.644,.133,.647,plaster);
 }
 box(0,top-.064,0,3.838,.102,.716,brass);
 box(0,top+.026,0,3.895,.189,.783,arab?tile:kind==='coast'?jade:lime);
 box(0,top+.201,0,3.965,.109,.954,ivory);
 box(0,top+.297,0,3.966,.081,1.027,arab?jade:slate);
 if(kind!=='coast'){
   for(let i=-3;i<=3;i++)box(i*.496,top+.069,.394,.144,.148,.126,arab?gilt:white);
 }
 if(gothic||arab){
    rod([0,h+lift+.032,0],[0,h+lift-.351,0],.023,bronze,4);
    m.lathe(0,h+lift-.831,0,[[0,.017],[.121,.148,brass],[.357,.141,sunlight],[.417,.182,bronze],[.51,.018,gilt]],bronze,7);
 }
}
// Model a handful of stems and folded corollas once per palette. Small
// drifts along the coping keep their volume when the camera is close.
function bloom(m,style,lite){
 const [,,,leaf,flower]=materials[style],n=lite?4:6;
 const rng=W.random(436),green=[...leaf,7],petal=[...flower,7];
 for(let j=0;j<n;j++){
    const a=2.4*j,r=.097+.242*rng(),h=.469+.303*rng();
    const base=polar(a,r*.372,-.023),end=polar(a,r,h);
    m.rod(base,end,.011,green,3,.006);
    for(let k=0;k<3;k++){
       const t=.291+k*.183,b=a+k*2.4,p=W.lerp(base,end,t);
       const q=(u,v,w)=>[p[0]+u*sin(b)+w*cos(b),p[1]+v,p[2]+u*cos(b)-w*sin(b)];
       m.quad(p,q(.058,.122,-.061),q(.218,.167,0),q(.117,.062,.033),shade(green,.893+.249*rng()));
    }
    const tone=shade(j===1?[1,.973,.808,7]:petal,1.121+.299*rng());
    const size=.083+.063*rng(),tilt=sin(a)*.73;
    for(let k=0;k<5;k++){
       const b=k*TAU/5,q=(u,d,v)=>[end[0]+size*(sin(b)*d+cos(b)*u),
          end[1]+size*(v+tilt*sin(b)*d),end[2]+size*(cos(b)*d-sin(b)*u)];
       m.quad(end,q(-.416,.564,.284),q(0,1,.168),q(.431,.665,.126),tone);
    }
    m.rod(end,[end[0],end[1]+.045,end[2]],.029,[.961,.52,.083,7],4,.017);
 }
}
// A film of crushed stone gives way to beaten soil, then ragged grass.
// Alpha blending leaves the landscape's depth and picking ID in place.
// Afternoon, morning and evening light are sampled from the very same
// rendered patch of earth, including cloud and tree shadows.
W.register('footpath',W.craftVertex,`
in vec3 world,N;
in vec4 pigment;
out vec4 result;
void main(){
 vec2 p=world.xz;
 float d=length(world-eye);
 float visibility=1.-smoothstep(62.,96.,d);
 float s=texture(soilTex,p*.279).r-.436;
 float grit=texture(rockTex,p*.837).g-.568;
 float dust=texture(soilTex,p*1.449).g-.462;
 float noise=1.287*s+.702*grit+.681*dust;
 float u=abs(pigment.x);
 if(pigment.a< -1.5){
    float a=length(pigment.xy);
    result=vec4(.065,.044,.026,visibility*pigment.z*(1.-smoothstep(.22,1.,a+.072*noise)));
    return;
 }
 if(pigment.a<0.){
    // Short contact shadow, loosening into patches of organic matter.
    float edge=u+.31*noise*u;
    float ao=.33*exp(-edge*6.55)+.24*(1.-smoothstep(.08,.87,edge+.164*noise));
    result=vec4(.089,.064,.038,visibility*ao*pigment.y);
    return;
 }
 float t=pigment.y;
 float coarse=texture(grassTex,p*.222).g-.575;
 float drift=.414*noise+.366*coarse;
 float verge=u+drift*(.53+.88*u);
 float center=1.-smoothstep(.127,.633,verge);
 float wear=(1.-smoothstep(.382,1.,t+.16*noise))*pigment.z;
 float scuff=(1.-smoothstep(.176,.924,verge+.181*t))*wear;
 float chipped=smoothstep(.192,.339,.76*grit+.66*dust+.48*coarse);
 vec2 uv=coords(world);
 vec3 land=texture(groundTex,uv).rgb;
 vec3 under=texelFetch(sceneTex,ivec2(gl_FragCoord.xy),0).rgb;
 vec3 soil=vec3(.59,.479,.344);
 if(pigment.w>3.5)soil=vec3(.498,.488,.485);
 else if(pigment.w>2.5)soil=vec3(.532,.469,.385);
 else if(pigment.w>1.5)soil=vec3(.762,.519,.332);
 else if(pigment.w>.5)soil=vec3(.691,.587,.437);
 float light=clamp(dot(under,vec3(.242,.692,.066))/max(.07,dot(land,vec3(.242,.692,.066))),.38,1.79);
 vec3 chroma=clamp((under+.098)/(land+.098),vec3(.41),vec3(1.52));
 vec3 color=soil*mix(vec3(light),chroma,.484);
 color*=.962+.15*center+.581*s+.718*grit+.461*dust;
 color+=vec3(.135,.114,.082)*chipped*(1.-.66*center);
 color=mix(color,color*vec3(.819,.873,.796),smoothstep(.36,.88,verge));
 result=vec4(color,clamp(visibility*scuff,0.,.95));
}`);
// These sites are inland or on the deep bed, away from the finer shore
// patches. Follow the two triangles in each terrain cell, including their
// shared diagonal. Bilinear height alone can miss a steep fold by a metre.
function footing(field,site,at){
 const {step,n,data}=field;
 const row=j=>j*step-1776-(n===513&&(j===110||j===115)?4:0);
 function cell(x,z){
    const [X,,Z]=at(x,0,z);
    let v=(Z+1776)/step;
    if(n===513)for(const j of [110,115])if(v>j-1&&v<j+1)v=j+(v-j+.5)/(v<j-.5?.5:1.5);
    return [(X+2048)/step,v];
 }
 function yAt(x,z){
    const i=Math.floor(x),j=Math.floor(z),k=(j*n+i)*2;
    const a=x-i,b=z-j;
    return (a+b<=1?data[k]*(1-a-b)+a*data[k+2]+b*data[k+2*n]:
      data[k+2*n+2]*(a+b-1)+(1-b)*data[k+2]+(1-a)*data[k+2*n])/16-256;
 }
 const level=(x,z)=>yAt(...cell(x,z))-site.position[1];
 const soil=W.craft();
 function edge(x,z,offset,progress,density,kind){
    return [...cell(x,z),offset,progress,density,kind];
 }
 function clip(points,dx,dz,k){
    if(points.length<3)return [];
    const q=[];
    let a=points.at(-1),f=a[0]*dx+a[1]*dz-k;
    for(const b of points){
       const g=b[0]*dx+b[1]*dz-k;
       if(f*g<0)q.push(W.lerp(a,b,f/(f-g)));
       if(g>=0)q.push(b);
       a=b;f=g;
    }
    return q;
 }
 function fill(points,j){
    if(points.length<3)return;
    const k=soil.count();
    for(const [x,z,d,t,w,type] of points){
       const p=[x*step-2048,yAt(x,z)+.008,mix(row(j),row(j+1),z-j)];
       soil.vertex(p,[0,1,0],[d,t,w,type]);
    }
    for(let i=2;i<points.length;i++)soil.face(k,k+i-1,k+i);
 }
 function stamp(a,b,c,d){
    const lo=Math.floor(min(a[0],b[0],c[0],d[0])),hi=Math.floor(max(a[0],b[0],c[0],d[0]));
    const low=Math.floor(min(a[1],b[1],c[1],d[1])),high=Math.floor(max(a[1],b[1],c[1],d[1]));
    for(let i=lo;i<=hi;i++)for(let j=low;j<=high;j++){
       let q=[a,b,c,d];
       if(i!==lo||i!==hi)q=clip(clip(q,1,0,i),-1,0,-i-1);
       if(q.length<3)continue;
       if(j!==low||j!==high)q=clip(clip(q,0,1,j),0,-1,-j-1);
       if(q.length<3)continue;
       fill(clip(q,-1,-1,-i-j-1),j);
       fill(clip(q,1,1,i+j+1),j);
    }
 }
 return {level,edge,stamp,soil};
}

// The outer courses are fitted to each terrain grid. On the steepest
// hills the stair turns into two curved flights around a shared landing.
function foundation(m,field,site,lite,at,g,rng,blooms,ground){
 const wet=site.water!=null,[stone,,band,leaf]=materials[site.style];
 const r=wet?8.79:10.84,n=lite?64:96;
 const level=wet?((x,z)=>{
   const [u,y,v]=at(x,0,z);
   return field.height(u,v)-y;
 }):ground.level;
 const base=(a,d)=>{
   const [x,,z]=polar(a,d);
   return level(x,z);
 };
 const wall=shade(stone,.861);
 const first=m.count();
 for(let i=0;i<n;i++){
   const a=i*TAU/n;
   const normal=polar(a,1);
   const bottom=base(a,r)-.717;
   m.vertex(polar(a,r,-.286),normal,stone);
   m.vertex(polar(a,r+(wet?.135:.083),bottom),normal,shade(wall,.73));
   const j=first+i*2,k=first+2*((i+1)%n);
   m.face(j,j+1,k);m.face(k,j+1,k+1);
 }
 if(wet)return;
 // Rails are fitted to the local run of each flight, with capped stone
 // newels at the ends and a bronze handrail carried over the landing.
 const rail=[.41,.273,.146,27];
 function banister(P,n){
    const points=span(n,t=>P(t,.789));
    m.tube(points,.048,rail,6);
    m.tube(span(n,t=>P(t,.241)),.027,rail,4);
    for(let j=0;j<=n;j++){
       const t=j/n,p=P(t,-.116);
       if(j===0||j===n){
          m.lathe(...p,[[0,.135],[.251,.132,stone],[.294,.1,brass],[.838,.091,stone],
            [.893,.148,lime],[.957,.148,lime],[1.03,.036,brass]],stone,6);
       }else{
          m.rod(p,P(t,.786),.029,bronze,5);
          if(j%2===0)m.rod(P(t,.514),P(t,.648),.055,brass,5,.036);
       }
    }
 }
 const drop=-level(0,13.7),turn=drop>2.224;
 const exits=[],borders=[];
 let start=-PI+.201,end=PI-.201;
 if(turn){
    const width=.147,R=12.334,going=.026,stepHeight=.172;
    course(m,PI-width,PI+width,6,[[10.682,-.006],[R,-.006,materials[site.style][1]],
       [R+.035,-.082,ivory],[R,-.143,band],[R,-drop-1.494,stone]]);
    banister((t,h)=>polar(PI+width*(2*t-1),R-.114,h),9);
    for(const s of [-1,1]){
       let i=0;
       const arc=.151;
       for(;i<62;i++){
          const a=PI+s*(width+i*going),b=a+s*going,k=-(i+1)*stepHeight;
          const d=min(base(a,10.81),base(a,R),base(b,R))-.284;
          // Leave a full-width turn onto the ground between the last
          // newel and the raised planting. The two sides can be at very
          // different elevations on a mountainside.
          if(i>=5){
             let high=-Infinity;
             for(const q of [a,a+s*arc*.5,a+s*arc])high=max(high,base(q,10.8),base(q,11.689),base(q,12.74));
             if(k<high-.019)break;
          }
          const a0=polar(a,10.738,k),a1=polar(a,R,k),b0=polar(b,10.738,k),b1=polar(b,R,k);
          m.quad(a0,a1,b1,b0,shade(lime,1.035-.072*(i%2)),[0,1,0]);
          m.quad(a1,polar(a,R,k+stepHeight),polar(a,10.738,k+stepHeight),a0,stone);
          m.quad(a1,b1,polar(b,R,d-.354),polar(a,R,d-.228),wall);
       }
       const count=i,run=count*going;
       const from=PI+s*(width+run),to=from+s*arc;
       if(s===1)start=to-TAU;
       else end=to;
       const lip=12.74,sill=-count*stepHeight-.046;
       const pad=(a,r)=>polar(a,r,max(sill,base(a,r)+.046));
       for(let j=0;j<4;j++){
          const a=mix(from,to,j*.25),b=mix(from,to,(j+1)*.25);
          const A=pad(a,lip),B=pad(b,lip);
          m.quad(pad(a,10.746),A,B,pad(b,10.746),shade(lime,1.006-.041*(j%2)));
          m.quad(A,B,polar(b,lip,base(b,lip)-.31),polar(a,lip,base(a,lip)-.31),wall);
       }
       for(const a of [from,to]){
          m.quad(pad(a,10.746),pad(a,lip),polar(a,lip,base(a,lip)-.494),polar(a,10.746,base(a,10.746)-.494),wall);
       }
       const angle=-s*(width+run+arc*.5);
       exits.push({angle,x:sin(angle)*lip,z:cos(angle)*lip,width:.95,sill});
       const flight=(t,h)=>polar(PI+s*(width+t*run),R-.114,h-count*stepHeight*t);
       banister(flight,ceil(count*.68));

       // Green terraces break up the retaining wall. Plants sit on the
       // sloping ledges and spill outwards over their dressed edges.
       const sweep=width+run-.061,parts=ceil(sweep*22);
       const tiers=drop>4.87?2:1;
       borders.push([PI,PI+s*sweep,tiers===1?13.358:13.735]);
       for(let tier=0;tier<tiers;tier++){
          const inner=tier?12.975:R-.06,outer=tiers===1?13.358:13.076+.659*tier;
          function levelAt(a){
             const stair=-max(0,abs(PI-a)-width)*stepHeight/going;
             return mix(stair,base(a,outer),tiers===1?.451:(tier+1)*.338)-.273;
          }
          for(let j=0;j<parts;j++){
             const a=PI+s*sweep*j/parts,b=PI+s*sweep*(j+1)/parts,A=levelAt(a),B=levelAt(b);
             const p=(angle,y,r)=>polar(angle,r,y);
             const edge=outer-.126;
             m.quad(p(a,A,inner),p(b,B,inner),p(b,B,edge),p(a,A,edge),soil);
             m.quad(p(a,A,edge),p(b,B,edge),p(b,B,outer),p(a,A,outer),lime);
             m.quad(p(a,A,outer),p(b,B,outer),p(b,B-.091,outer),p(a,A-.091,outer),stone);
             m.quad(p(a,A-.091,outer),p(b,B-.091,outer),
               p(b,base(b,outer)-.497,outer),p(a,base(a,outer)-.497,outer),wall);
             const q=(a+b)*.5,h=.5*(A+B),center=(inner+edge)*.5;
             g.shrub(...at(...polar(q,center,h-.087)),1.069,.617+rng()*.389,leaf,
               (j+tier)%5===0?materials[site.style][4]:null,lite?4:7);
             if(rng()<.466){
                const b=q+.04*(rng()-.5),d=.437+.729*rng(),w=.627+.521*rng();
                const top=at(...polar(b,outer+.031,h-.381*d));
                g.sprite(...top,w,d,site.yaw-b,.028,4+(j%2),shade(leaf,.714+.647*rng()));
                if(!lite)g.sprite(...at(...polar(b-.016,outer+.046,h-.292*d)),w*.791,
                    d*.814,site.yaw-b+.231,.064,5,leaf);
             }
             if(rng()<.381)blooms(...polar(q,center,h-.076),q,.787+.43*rng());
          }
       }
    }
 }else{
    // End on a level sill just above the highest corner of the slope.
    // Carry the lower face of the sill down into the deeper side.
    const depth=10.658,half=1.872;
    const reach=min(13.629,depth+drop*1.84);
    const highest=z=>max(level(-half,z),level(half,z),level(0,z));
    const last=min(-.205,max(highest(reach),highest(reach+.238))+.089);
    const count=max(2,ceil(-last/.171)),tread=(reach-depth)/count,rise=max(.086,-last/count);
    const run=t=>[half-.149+.172*t,depth+t*count*tread];
    for(let i=0;i<=count;i++){
       const [w,z]=run(i/count),y=-i*rise-.009;
       const bottom=min(level(-w,z),level(w,z),y)-.528;
       m.box(0,bottom,z,2*w,y-bottom-.071,tread+.006,shade(stone,1.05-.041*(i%2)));
       m.box(0,y-.077,z+.008,2*w+.052,.077,tread+.019,lime);
    }
    const foot=reach+tread*.5,front=min(14.094,foot+.463);
    const sill=-count*rise-.022;
    // At Sandstone Garden a mature canyon shrub grows right of
    // the sill. The worn stone turns left before its first branches.
    const shift=site.id==='garden-spire'?.787:0;
    exits.push({x:-shift,z:front,angle:0,width:half+.064-shift,sill});
    const under=min(sill,level(-half,front),level(0,front),level(half,front))-.36;
    m.box(0,under,(foot+front)*.5,half*2+.128,sill-under,front-foot+.03,stone);
    for(const s of [-1,1]){
       const x=s*(half+.32),z=front-.546;
       g.tuft(...at(x,level(x,z)-.053,z),.648,10,leaf,materials[site.style][4]);
    }
    if(count>3)for(const s of [-1,1])banister((t,h)=>{
       const [w,z]=run(t);return [(w-.127)*s,h-t*rise*count,z];
    },max(4,ceil(count*.717)));
 }
 // A lower planted ledge covers the foot of the retaining wall.
 const profile=(a,t)=>{
    const y=min(-.44,base(a,12.17)*.543);
    const r=[10.788,12.029,12.263,12.312,12.427][t];
    return polar(a,r,t===4?base(a,r)-.654:y+[0,.0,.034,-.132,0][t]);
 };
 borders.push([start,end,12.427]);
 for(let j=0;j<n;j++){
    const a=mix(start,end,j/n),b=mix(start,end,(j+1)/n);
    for(let i=0;i<4;i++)m.quad(profile(a,i),profile(b,i),profile(b,i+1),profile(a,i+1),[soil,stone,lime,wall][i]);
    const c=(a+b)*.5;
    const [x,h,z]=profile(c,1);
    const [X,Y,Z]=at(x*.956,h-.103,z*.956);
    if(j%2===0)g.shrub(X,Y,Z,1.82,1.091+rng()*.613,leaf,j%4?null:materials[site.style][4],lite?4:6);
    else g.tuft(X,Y,Z,.843+rng()*.381,8,leaf);
    if(abs(c)>1.69&&j%2===1){
       blooms(...polar(c,11.722,h-.014),rng()*TAU,.846+.71*rng());
       if(lite)g.shrub(X,Y,Z,1.39,.816,leaf,null,3);
    }
 }
 for(const a of [start,end]){
    const base=profile(a,4);
    m.quad(profile(a,0),profile(a,2),base,polar(a,10.789,base[1]),wall);
 }
 return {borders,exits};
}
// Beyond each landing the tread turns into the nearest open ground.
// Coordinates are in the frame of the court. On a hillside the first
// branch serves the left stair, the second the right stair.
const routes={
 dawn:[[-1.3,18.6],[-6.1,22.1],[-8.1,26.3],[-9.2,30.1]],
 laurel:[[.23,17.3],[-2.6,21.8],[-8.8,24.1],[-12.4,28.1]],
 shell:[[-1.66,17.4],[-6.2,18.4],[-11.6,16.9],[-17.1,17.47]],
 sundial:[[.89,16.1],[3.73,20.2],[4.31,24.6],[2.78,30.2]],
 birch:[[1.06,18.4],[4.9,22.1],[10.8,23.6],[14.1,26.4]],
 heather:[[-1.91,16.64],[-6.62,17.46],[-11.97,16.37],[-17.8,16.97]],
 willow:[[-1.21,16.91],[-5.7,19.4],[-10.64,20.35],[-13.95,24.82]],
 orchard:[[1.31,17.2],[5.34,18.28],[10.43,17.79],[16.56,20.39]],
 orange:[[-1.06,16.78],[-4.68,18.32],[-9.47,19.27],[-13.33,21.53]],
 spire:[[-4.13,15.77],[-6.03,17.61],[-6.49,20.84],[-8.15,23.88]],
 fern:[[.71,16.62],[.38,21.29],[-2.9,25.8],[-7.43,28.32]],
 lake:[[1.74,17.2],[6.9,18.34],[11.07,17.23],[15.03,16.63]],
 island:[[-.51,18.1],[.82,22.14],[1.06,25.11],[-1.27,30.47]],
 evening:[[.52,17.2],[-1.19,21.52],[-5.87,23.6],[-8.31,27.91]],
 lagoon:[[[-11.1,12.07],[-10.46,16.23],[-8.01,20.11],[-8.04,24.2]],
         [[11.29,11.76],[12.25,15.12],[14.52,17.44],[18.11,18.12]]],
 rose:[[[-9.25,14.38],[-14.77,15.96],[-19.89,14.6],[-24.71,14.91]],
       [[11.24,10.86],[10.95,14.32],[8.7,18.39],[8.25,22.46]]],
 ochre:[[[-11.15,10.17],[-13.47,7.62],[-13.41,3.18]],
        [[10.01,12.53],[14.58,12.11],[17.65,10.39],[21.61,10.91]]],
 hazel:[[[-11.83,12.28],[-14.45,16.75],[-18.31,18.05],[-22.91,17.88]],
        [[10.91,12.94],[14.63,12.42],[17.21,10.79],[21.17,10.61]]],
 bells:[[[-10.89,12.48],[-11.78,15.18],[-14.41,17.71],[-17.65,17.47]],
        [[13.26,5.36],[14.67,2.91],[16.86,.99]]],
 snow:[[[-9.76,13.46],[-11.13,17.64],[-10.45,20.81]],
       [[8.82,13.66],[7.34,16.71],[7.13,20.94]]],
 cherry:[[[-10.62,13.07],[-16.73,13.89],[-20.29,16.63],[-22.79,20.15]],
         [[13.45,11.29],[14.38,15.01],[13.07,18.23],[14.53,21.32]]],
 cypress:[[[-10.84,12.95],[-11.69,17.23],[-14.61,20.39],[-15.07,24.13]],
          [[9.16,13.72],[12.66,13.6],[16.31,11.66],[20.77,11.71]]],
 bluff:[[[-10.73,11.59],[-9.07,14.21],[-8.61,17.62]],
        [[13.23,8.43],[15.96,7.13],[17.23,5.06]]],
 west:[[[-12.47,10.93],[-16.81,12.25],[-20.24,11.31]],
       [[11.91,10.6],[13.85,8.92],[15.92,6.38]]]
};
// Curved blades with pale tips and a few seed heads. Their hue borrows
// the local ground color so the same plant reads differently on the
// coast and on a shaded hillside. Only nearby tufts are drawn.
W.register('sedge',`
layout(location=0) in vec3 origin;
layout(location=1) in vec4 transform;
layout(location=2) in vec3 position;
layout(location=3) in vec3 normal;
layout(location=4) in vec4 surface;
out vec3 world;
out vec3 dye;
out float soft;
void main(){
 mat2 turn=mat2(transform.x,-transform.y,transform.y,transform.x);
 vec3 p=position;
 float tip=clamp(position.y*2.28,.0,1.);
 float wind=sin(.673*clock+origin.x*.44+.279*origin.z)+.466*sin(1.46*clock-origin.z*.226);
 p.xz=turn*p.xz+vec2(.039,-.016)*wind*tip*tip;
 world=origin+p*transform.z*(1.-smoothstep(65.,96.,length(origin-eye)));
 float flower=step(1.3,transform.w)*surface.a;
 vec3 local=textureLod(groundTex,coords(origin),0.).rgb;
 vec3 tint=mix(surface.rgb,local*1.143,.31);
 tint=mix(tint,vec3(.632,.576,.322),surface.a);
 vec2 n=turn*normal.xz;
 float side=clamp(.5+.32*dot(n,sun.xz)+.27*tip,.1,1.);
 soft=.726+.241*side+.276*tip;
 dye=mix(tint,surface.rgb,flower)*min(1.178,transform.w);
 gl_Position=projectPoint(world);
}`,`
in vec3 world,dye;
in float soft;
out vec4 result;
void main(){
 vec2 uv=coords(world);
 float exposure=sunMask(uv,texture(surfaceTex,uv).b);
 float sh=mix(.22,1.,occlusion(world,.133))*exposure;
 float gleam=pow(max(dot(normalize(world-eye),sun),0.),5.);
 vec3 light=vec3(.526,.587,.629)+warmSun*sh*(.592+.231*gleam);
 result=vec4(haze(dye*soft*light,world),1.);
}`);
function grasses(style,lite,models,bounds){
 const key='grass-'+style;
 if(!models.has(key)){
    const m=W.craft(),rnd=W.random(77213);
    const blade=style==='alpine'?[.311,.421,.209]:style==='sun'?[.583,.527,.269]:
       style==='wood'?[.369,.495,.174]:[.462,.539,.218];
    const accent=materials[style][4];
    const n=lite?10:16;
    for(let i=0;i<n;i++){
       const a=i*2.399,s=sin(a),c=cos(a);
       const h=.216+rnd()*.278,d=.129+rnd()*.237,base=.037+rnd()*.129;
       const w=.013+rnd()*.026;
       const shape=(t,u)=>[s*(base+d*t*t)+c*u,h*(t+.136*sin(t*PI))-.051,
          c*(base+d*t*t)-s*u];
       const tint=shade(blade,.719+rnd()*.489);
       const k=m.count();
       for(const t of [0,.566])for(const sign of [-1,1]){
          m.vertex(shape(t,w*sign),[s,0,c],shade(tint,.592+.738*t));
       }
       m.vertex(shape(1,0),[s,0,c],shade(tint,1.341));
       m.face(k,k+1,k+2);m.face(k+1,k+2,k+3);m.face(k+2,k+3,k+4);
       if(i%5===1){
          const q=shape(.961,0);
          for(let j=0;j<3;j++){
             const b=j*TAU/3,U=.063*sin(b),V=.063*cos(b);
             const tint=j===1?[.992,.947,.752,1]:[...accent,1];
             m.tri(q,[q[0]+U+.487*V,q[1]+.053,q[2]+V-.487*U],
               [q[0]+U-.547*V,q[1]+.039,q[2]+V+.547*U],tint,[s,0,c]);
          }
       }
    }
    models.set(key,m.finish());
 }
 return W.repeats({finish:()=>models.get(key)},bounds,'sedge');
}

function approach(site,field,at,place,ground,gates,index,models){
 const {level,stamp,edge}=ground;
 const {style,id,position}=site,name=id.slice(7),lite=field.n===513;
 const {exits,borders}=gates;
 const rock=W.craft();
 const dry=name==='spire'||name==='ochre',ice=name==='snow',high=style==='alpine'||name==='bells';
 const marine=style==='coast'||style==='lake',tone=ice?4:high?3:dry?2:marine||style==='oasis'?1:0;
 const boulder=ice?[.762,.789,.842,20]:dry?[.746,.466,.272,19]:high?[.61,.601,.572,20]:marine?[.626,.577,.478,20]:[.547,.534,.427,20];
 const flag=dry?[.886,.627,.406,19]:ice?[.737,.724,.764,20]:high?[.692,.666,.632,20]:[.759,.711,.598,20];
 const bounds=[...position,34],range=lite?131:167;
 const sedge=ice?null:grasses(style,lite,models,bounds);
 const protectedLine=[],grassesAt=[];
 const rng=W.random(89879+index*853),roll=(a,b)=>mix(a,b,rng());
 const clamp=x=>max(0,min(1,x)),hypot=Math.hypot;
 const distance=(p,q)=>hypot(p[0]-q[0],p[1]-q[1]);
 const space=(x,z)=>!exits.some(gate=>hypot(x-gate.x,z-gate.z)<gate.width+1.194);
 function contact(x,z,r,opacity){
    const q=(a,b)=>edge(x+a*r,z+b*r,a,b,opacity,-2);
    stamp(q(-1,-1),q(1,-1),q(1,1),q(-1,1));
 }
 // The low edge of every stone follows the local slope. At the top a
 // ring of shallow facets catches the light along the worn shoulder.
 function stone(outline,top,color,bevel){
    const n=outline.length,k=rock.count();
    const x=outline.reduce((v,p)=>v+p[0],0)/n,z=outline.reduce((v,p)=>v+p[1],0)/n;
    const center=[x,top(x,z)+bevel*.143,z];
    const p=outline.map(([u,v])=>[u,top(u,v),v]);
    let N=W.cross(W.sub(p[0],center),W.sub(p[Math.floor(n*.264)],center));
    N=unit(N[1]<0?N.map(x=>-x):N);
    for(let j=0;j<n;j++){
       const [u,y,v]=p[j],dx=u-x,dz=v-z;
       const scale=1/max(.001,hypot(dx,dz));
       const side=[dx*scale,0,dz*scale];
       rock.vertex([u,min(y-bevel,level(u,v)-.075),v],side,shade(color,roll(.51,.719)));
       rock.vertex([u-bevel*.36*side[0],y,v-bevel*.36*side[2]],
          unit([N[0]+.36*side[0],N[1]+.17,N[2]+.36*side[2]]),shade(color,roll(.83,1.047)));
       const a=k+j*2,b=k+(j+1)%n*2;
       rock.face(a,a+1,b);rock.face(b,a+1,b+1);rock.face(a+1,b+1,k+n*2);
    }
    rock.vertex(center,N,shade(color,1.086));
 }
 function drift(x,z,r,breadth=1,height=.57){
    const n=r>.382&&!lite?8:6,q=roll(0,TAU);
    const ux=sin(q),uz=cos(q),s=roll(.832,1.208);
    const l=level(x,z),h=height*r*roll(.647,1.09);
    const ring=[];
    for(let j=0;j<n;j++){
       const a=(j+roll(-.21,.21))*TAU/n;
       const w=sin(a)*r*roll(.781,1.195),d=cos(a)*r*breadth*roll(.695,1.167);
       ring.push([x+w*uz+d*ux,z+d*uz-w*ux]);
    }
    const top=(u,v)=>l+h-.467*h*hypot(u-x,v-z)/r+.193*(u-x)*ux+.541*(level(u,v)-l);
    stone(ring,top,shade(boulder,s),min(.177,r*.38));
    if(r>.333)contact(x,z,r*1.646,.343);
 }

 function plants(x,z,scale,accent=false){
    if(!sedge)return;
    const size=min(1.611,max(.446,scale*1.327));
    grassesAt.push([x,z,rng()*TAU,size,accent?roll(1.414,1.711):roll(.784,1.247)]);
    if(size>1.153)contact(x,z,.51*size,.237);
 }
 // Deposit a scalloped, narrow band of soil where paving shades the
 // grass. The dry canyon and summit have fewer plants, more scree.
 for(const [a,b,r] of borders){
    const length=abs(b-a)*r,parts=ceil(length/1.27);
    const band=span(parts,(t,i)=>{
       const u=mix(a,b,t),s=sin(u),c=-cos(u);
       const volume=roll(.691,1.131),width=roll(.761,1.45);
       return [edge((r-.17)*s,(r-.17)*c,-.024,volume,0,-1),
               edge((r+width)*s,(r+width)*c,1.,volume,0,-1)];
    });
    for(let i=1;i<band.length;i++)stamp(band[i-1][0],band[i-1][1],band[i][1],band[i][0]);
    const groups=ceil(length/(ice?7.3:high?4.66:4.39));
    for(let j=0;j<groups;j++){
       const angle=mix(a,b,(j+roll(.134,.897))/groups);
       const broad=abs(angle)>1.42||length<33;
       if(!broad&&j%2)continue;
       const size=roll(.683,broad?1.241:.942);
       const extent=roll(.197,.736);
       const ledge=r+extent;
       if(!space(sin(angle)*ledge,-cos(angle)*ledge))continue;
       if(name==='orange'&&sin(angle)<-.74)continue;
       const large=high||dry||rng()<.462;
       const count=(lite?4:7)+(large?1:0);
       for(let k=0;k<count;k++){
          const u=angle+roll(-.082,.082),v=ledge+roll(-.29,.731);
          const x=sin(u)*v,z=-cos(u)*v;
          if(!space(x,z))continue;
          const scale=size*roll(.56,1.04)/(1+.116*k);
          if(large&&(k<(high?2:1)||ice)){
             drift(x,z,scale*(high?.782:.622),roll(.468,.881),roll(.354,.737));
          }else if(!dry||k%2)plants(x,z,scale,k%3===0);
       }
    }
 }
 for(const gate of exits){
    const {x,z,sill,angle,width}=gate;
    const points=routes[name],way=angle?points[angle<0?0:1]:points;
    const start=[x,z],s=sin(angle),c=cos(angle);
    const mouth=name==='spire'?[-1.947,z+.897]:
       angle>0&&name==='bells'?[x+.987,z-.087]:
       angle>0&&name==='bluff'?[x+.957,z+.264]:[x+.936*s,z+.936*c];
    const spine=W.path([start,mouth,...way],5);
    const marks=[0];
    for(let i=1;i<spine.length;i++)marks.push(marks[i-1]+distance(spine[i],spine[i-1]));
    const length=marks.at(-1);
    function center(d){
       if(d<=0)return start;
       if(d>=length)return spine.at(-1);
       let i=1;
       while(marks[i]<d)i++;
       return W.lerp(spine[i-1],spine[i],(d-marks[i-1])/(marks[i]-marks[i-1]));
    }
    function section(d){
       const p=center(d),u=center(d-1.77),v=center(d+1.77);
       const D=distance(u,v),fade=1-Math.exp(-d/1.427);
       const norm=unit([mix(c,(v[1]-u[1])/D,fade),mix(-s,(u[0]-v[0])/D,fade)]);
       return w=>[p[0]+w*norm[0],p[1]+w*norm[1]];
    }
    const trail=d=>mix(width*1.122+.436,angle?1.594:1.811,clamp(d/4.7))*(1-.446*d/length);
    const density=dry?.824:ice?.671:high?.804:.913;
    const count=ceil(length/.719);
    const film=span(count,(t,i)=>{
       const d=t*length,point=section(d);
       const w=trail(d)*(1+.046*sin(i*1.18+index)+.063*sin(i*.77));
       const n=W.sub(point(1),point(0));
       return {t,point,n,low:w,high:w};
    });
    // Intersect neighbouring transverse lines. On the inside of a
    // tight bend shorten only the verge that would otherwise fold back.
    const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
    for(let j=1;j<film.length;j++){
       const A=film[j-1],B=film[j],det=cross(A.n,B.n);
       if(abs(det)<1e-6)continue;
       const delta=W.sub(B.point(0),A.point(0));
       const limit=(q,k)=>{
          if(k<0)q.low=min(q.low,-k*.79);
          else q.high=min(q.high,k*.79);
       };
       limit(A,cross(delta,B.n)/det);
       limit(B,cross(delta,A.n)/det);
    }
    for(const q of film)protectedLine.push(q.point(0));
    const fringe=film.map(({point,t,low,high})=>[
       edge(...point(-low),-1,t,density,tone),edge(...point(high),1,t,density,tone)
    ]);
    for(let j=1;j<fringe.length;j++)stamp(fringe[j-1][0],fringe[j-1][1],fringe[j][1],fringe[j][0]);
    // Split, chamfered flags at the sill. On a falling slope the extra
    // courses continue down to the actual grade. A rubble bed fills the
    // weathered joints and supports each step on its lower side.
    const drop=sill-level(x,z);
    const steep=drop>.291||angle&&drop>.162&&sill-level(...center(1.61))>.429;
    const courses=steep?min(18,Math.floor(length/.351)):angle?3:4;
    let last=0;
    const half=d=>mix(width,angle?.681:.967,clamp(d/(steep?2.182:2.727)));
    for(let j=0;j<courses;j++){
       const next=last+(steep?.327:roll(.417,.586));
       const A=section(last),B=section(next);
       const w=half(last),v=half(next);
       const total=steep&&angle?1:max(1,Math.round(w*roll(1.71,2.166)));
       const joints=span(total,(t,i)=>2*t-1+(i===0||i===total?0:roll(-.294,.294)/total));
       const top=sill-(steep?.136:.113)-j*.166;
       const support=(point,u,t)=>{
          const [X,Z]=point(u);
          return [X,top-.034-t,Z];
       };
       const shadeStone=shade(flag,.598);
       for(const sign of [-1,1]){
          const a=support(A,w*sign,0),b=support(B,v*sign,0);
          if(steep||j<2){
             rock.quad(a,support(A,0,0),support(B,0,0),b,shadeStone);
             rock.quad(b,support(B,0,0),support(B,0,.284),support(B,v*sign,.284),shadeStone);
          }
       }
       for(let i=0;i<total;i++){
          if(!steep&&j===courses-1&&total>2&&(i===0||i===total-1)&&rng()<.61)continue;
          const side=joints[i]+.009/w,end=joints[i+1]-.009/w;
          const f=(u,t)=>W.lerp(A(w*mix(side,end,u)),B(v*mix(side,end,u)),t);
          const ring=[f(roll(.05,.19),.017),f(roll(.878,.957),.013),f(.997,.141),f(.987,.859),
             f(.933,.991),f(.096,.988),f(.004,.847),f(.013,.139)];
          const rise=roll(.017,.054);
          stone(ring,(u,d)=>max(top,level(u,d)+rise),shade(flag,roll(.857,1.064)),.033);
       }
       // A masonry cheek and a coping shelter the outer face of high
       // flights. The uphill face can disappear back into the slope.
       if(steep&&drop>.45)for(const sign of [-1,1]){
          if(!angle&&sign<0)continue;
          const q=(section,w,y,t)=>{
             const [x,z]=section((w+t)*sign);
             return [x,y??level(x,z)-.163,z];
          };
          const start=top+.216,finish=top+.05;
          const a=q(A,w,start,.117),b=q(B,v,finish,.117);
          const a0=q(A,w,start,.009),b0=q(B,v,finish,.009);
          const masonry=shade(materials[style][0],.901);
          rock.quad(a,b,q(B,v,null,.117),q(A,w,null,.117),masonry);
          rock.quad(a,a0,b0,b,lime);
          rock.quad(a0,b0,q(B,v,null,.009),q(A,w,null,.009),masonry);
          rock.quad(b,b0,q(B,v,finish-.24,.009),q(B,v,finish-.24,.117),masonry);
       }
       if(steep)for(const side of [-1,1]){
          const [X,Z]=B((v+.158)*side);
          const h=top-level(X,Z);
          if(h>.37&&j%(high?3:2)===0){
             drift(X,Z,min(.671,.228+h*.504),.798,.739);
             plants(X,Z,roll(.467,.811));
          }
       }
       last=next;
       if(steep&&j>=3&&top-level(...B(0))<.091)break;
    }
    // A few isolated stones interrupt the fine gravel. Keep the worn
    // centre mostly free and soften the shoulder with narrow clumps.
    for(let d=last+roll(.263,.536);d<length*.752;d+=roll(.523,.971)){
       const progress=d/length,point=section(d),side=rng()<.5?-1:1;
       const width=trail(d),adjacent=width*roll(.631,1.144)*side;
       const [u,v]=point(adjacent);
       if(rng()<.577)drift(u,v,roll(.084,.237)*(1.173-progress),roll(.651,.982),.338);
       if(!dry||rng()<.43)for(let i=0;i<(lite?2:4);i++){
          const [X,Z]=section(d+roll(-.49,.49))(side*width*roll(.741,1.312));
          plants(X,Z,roll(.262,.688)*(1.238-progress),i===0&&rng()<.203);
       }
       if(rng()<.758-progress*.479){
          const r=roll(.231,.489)*(1.27-progress);
          const [X,Z]=point(-side*width*roll(.02,.374));
          drift(X,Z,r,.616,.194);
       }
    }
    for(const side of [-1,1]){
       for(let i=0;i<(lite?6:10);i++){
          const d=roll(.028,3.68),w=mix(width,.932,clamp(d/3.2));
          const [u,v]=section(d)(side*(w+roll(.328,1.261)));
          const scale=roll(.42,1.059)*(1.191-d*.135);
          if(ice||i===0||i%7===2)drift(u,v,scale*.683,.716,.557);
          else plants(u,v,scale,i%4===3);
       }
    }
 }
 for(const [x,z,a,size,value] of grassesAt){
    if(protectedLine.some(([u,v])=>(x-u)**2+(z-v)**2<(.683+.472*size)**2))continue;
    sedge.add(...at(x,level(x,z),z),a,size,value);
 }
 const flags=place(rock.finish({key:'mosaic',bounds}));
 const film=ground.soil.finish({key:'footpath',bounds,transparent:true});
 return [flags,film,...(sedge?[sedge.finish()]:[])].map(m=>({...m,gardenApron:true,range}));
}

// The submerged gardens have no paths. Scattered ribbons of freshwater
// weed and shallow seagrass root in the illuminated bed on the flanks.
// The dark abyss is beyond the reach of plant growth.
function waterline(site,lite,at,level,index){
 if(site.style==='deep')return [];
 const marine=site.style==='coral';
 const m=W.craft(),rng=W.random(151632+2317*index);
 const color=marine?[.405,.587,.315,39]:[.269,.521,.304,39];
 for(let j=0;j<(lite?9:14);j++){
    const a=j*2.399,c=cos(a),s=sin(a);
    const h=.331+rng()*.569,r=.151+rng()*.254;
    const blade=shade(color,.727+rng()*.673),w=.028+.029*rng();
    let prev;
    for(let i=0;i<=4;i++){
       const t=i/4,turn=a+t*1.36,b=w*(1.-t*.843);
       const d=(.29+.78*t*t)*r+.032*sin(6.*t+a);
       const x=s*d+.147*t*t,y=h*t-.073,z=c*d+.238*t*t;
       const k=m.count();
       const tint=shade(blade,.723+t*.714);
       for(const q of [-1,1])m.vertex([x+q*b*cos(turn),y,z-q*b*sin(turn)],
          unit([s+.37*q,.119+.313*t,c-.22*q]),tint);
       if(i){m.face(prev,prev+1,k);m.face(prev+1,k+1,k)}
       prev=k;
    }
 }
 const plants=W.repeats(m,[...site.position,15]);
 for(const side of [-1,1]){
    for(let j=0;j<5;j++){
       const a=side*(.281+.449*j+.192*rng()),d=8.961+.533*rng();
       const size=.739+.604*rng(),count=(lite?4:7)+Math.floor(rng()*4);
       for(let i=0;i<count;i++){
          const q=a+.209*(rng()-.5),r=d+rng()**3*1.58;
          const x=r*sin(q),z=-r*cos(q),y=level(x,z);
          if(y>-.342||y< -4.914)continue;
          plants.add(...at(x,y,z),rng()*TAU,size*(.407+.613*rng()),.793+.376*rng());
       }
    }
 }
 return [{...plants.finish(),gardenApron:true,range:lite?64:97,subsea:site.water}];
}

const schemes={
 dawn:['coast',3,'cypress'],laurel:['round',5,'laurel'],shell:['coast',5,'palm'],
 lagoon:['pergola',4,'palm'],sundial:['mesa',2,'agave'],birch:['pergola',3,'birch'],
 rose:['round',3,'rose'],heather:['pergola',2,'birch'],willow:['pergola',4,'willow'],
 orchard:['round',4,'cherry'],orange:['horseshoe',5,'orange'],ochre:['mesa',4,'agave'],
 spire:['mesa',3,'agave'],hazel:['pergola',5,'laurel'],fern:['ridge',3,'willow'],
 bells:['lancet',5,'cypress'],snow:['ridge',4,'pine'],lake:['eaves',3,'pine'],
 cherry:['eaves',5,'cherry'],cypress:['coast',2,'cypress'],island:['pergola',3,'palm'],
 bluff:['ridge',2,'pine'],west:['ridge',3,'pine'],evening:['lancet',3,'rose']
};
function planting(m,g,site,at,rng,lite,tree){
 const [,,,leaf,bloom]=materials[site.style];
 const flower=tree==='birch'?[.954,.948,.874]:bloom;
 const fern=site.id==='garden-fern',pine=tree==='pine',evergreen=pine||tree==='cypress';
 for(const s of [-1,1]){
   for(const [a,b,h] of [[1.039,1.534,.482],[1.977,2.592,.351]]){
      const n=lite?16:27;
      for(let i=0;i<n;i++){
         const u=s*mix(a,b,(i+rng())/n),r=8.555+1.044*rng();
         const p=at(...polar(u,r,h));
         const tone=shade(flower,(i%6===0?1.288:1.043)+.148*rng());
         const green=shade(leaf,.759+.437*rng());
         if(i%3===0)g.shrub(...p,1.322,.766+.422*rng(),green,fern||i%2?null:tone,lite?4:7);
         else g.tuft(...p,.703+.515*rng(),fern?8:10+i%4,green,i%5?tone:[1,.962,.847]);
      }
   }
   // Glazed amphorae and smaller planting along the foot of the arches.
   const A=s*.728,C=9.28;
   const pot=site.style==='sun'?sand:site.style==='wood'||site.style==='lake'?jade:marble;
   m.lathe(...polar(A,C),[[0,.334],[.078,.343],[.12,.319,brass],[.194,.223],
      [.267,.192],[.408,.374],[.653,.457],[.791,.428],[.827,.452,brass],[.926,.453],
      [.971,.39,lime],[.924,.345],[.871,.003,soil]],pot,lite?7:11);
   g.shrub(...at(...polar(A,C,.819)),1.133,.743,leaf,flower,lite?5:8);
   for(let i=0;i<7;i++)g.tuft(...at(...polar(A+(i-3)*.009,C+.137*sin(i*2),.85)),
      .681+.434*rng(),10+i%4,leaf,i%4?flower:[1,.92,.81]);
   const a=s*1.248,d=9.538,p=polar(a,d,.47);
   const [x,y,z]=at(...p);
   if(evergreen){
     g.spire(x,y,z,4.083,pine?.226:.121,pine?g.pine:[.137,.299,.123]);
     g.spire(...at(...polar(s*2.147,9.331,.321)),2.463,pine?.168:.111,g.pine);
   }else if(tree==='palm'||tree==='agave'){
     const tall=tree==='palm',h=tall?2.393:.395;
     const pt=(a,r,v)=>[p[0]+r*sin(a),p[1]+v,p[2]+r*cos(a)];
     if(tall){
        m.tube(span(10,t=>pt(.19,.129*t*t,h*t)),(t,i)=>.181-.081*t+(i%2?.013:0),bark,7);
     }else m.rod(p,pt(0,0,h),.187,bark,7,.118);
     for(let j=0;j<(tall?14:21);j++){
       const q=2.4*j,u=tall?1.334:1.071,k=(j%5)*.152;
       const c=shade(leaf,.939+rng()*.412);
       if(tall){
          // Short palms growing in the loggia planters. Narrow,
          // alternating pinnae leave daylight between the lower ribs.
          const age=j/13,scale=.533+.689*sin(age*2.51),origin=pt(.19,.129,h);
          const rib=t=>[origin[0]+sin(q)*t*scale,origin[1]+(.961-1.446*age)*t+
             1.629*t*(1.-t),origin[2]+cos(q)*t*scale];
          c[3]=7;
          const rows=lite?5:8,path=span(rows,rib);
          m.tube(path,t=>.023-.019*t,c,3);
          for(let i=0;i<rows;i++)for(const sign of [-1,1]){
             const t=(i+.5)/rows,len=.043+.209*sin(PI*t),a=q+sign*(1.23-.464*t);
             const start=W.lerp(path[i],path[i+1],.5);
             const end=W.ray(start,[sin(a),-.727,cos(a)],len);
             const fold=W.lerp(end,path[i],.679);
             fold[1]+=.052;
             m.tri(path[i],path[i+1],fold,shade(c,.837));
             m.tri(fold,path[i+1],end,shade(c,1.076));
          }
          continue;
       }
       const tip=pt(q,u-k,h+.375+1.33*k);
       const mid=pt(q,.658*u-.54*k,h+.449+k);
       for(const s of [-1,1]){
          const side=pt(q+s*.31,.661*u-.536*k,h+.316+k);
          m.tri(pt(q,0,h),side,mid,c);
          m.tri(tip,side,mid,shade(c,1.15));
       }
     }
   }else if(tree==='cherry'||tree==='willow'){
      g.tree(x,z,2.573,tree,y,leaf);
   }else{
     // Forked trunks and staggered clusters keep the bed open at eye level.
     const birch=tree==='birch',wood=birch?[.819,.754,.632,0]:bark;
     const local=(x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];
     for(let j=0;j<(birch?3:1);j++){
        const x0=(j-1)*.126,z0=(j-1)*.21;
        const axis=local(x0*2,1.206,z0*1.72);
        m.rod(local(x0,0,z0),axis,.081,wood,6,.055);
        for(let k=0;k<7;k++){
           const a=k*2.399+j,r=.281+rng()*.543;
           const q=local(r*sin(a)+2*x0,1.921+rng()*.946+birch*.271,r*cos(a)+2*z0);
           m.rod(axis,q,.045,wood,4,.011);
           const color=shade(leaf,.911+rng()*.431);
           g.crown(...at(...q),.947+rng()*.287,color,tree==='rose'||tree==='orange'?bloom:null,lite?5:8);
           if(tree==='orange')for(let t=0;t<3;t++)m.ball(q[0]+.26*cos(t*2.1),q[1]-.231,q[2]+.26*sin(t*2.1),.083,.082,.08,[.957,.462,.094,7],5,3);
        }
     }
   }
 }
}
function waterCourt(m,site,lite,rng,repeat){
 const {style}=site,deep=style==='deep',coral=style==='coral';
 const [stone,,band]=materials[style],lit=deep?aqua:pearl;
 const count=site.id==='garden-mist'?3:site.id==='garden-blue'?4:5;
 const petal=site.id==='garden-pearl'?[1,.752,.674,34]:site.id==='garden-mist'?[.79,.891,1,40]:
    site.id==='garden-blue'?[.382,.712,.96,40]:coral?[1,.441,.277,34]:[.951,.581,.722,40];
 const head=deep?[.944,.712,.372,9]:[1.014,.86,.452,40];
 const glow=deep?[.217,.629,.788,9]:brass;
 const n=lite?8:12;
 // Lanterns hang from the ribs along the far edge of the court.
 for(let j=0;j<count;j++){
   const a=(j-(count-1)/2)*.414;
   const top=deep?4.071:coral?2.633:3.239;
   const arch=t=>polar(a+.414*(t-.5),8.263,.681+(top-.681)*sin(PI*t)**.771);
   m.tube(span(n,t=>arch(t)),t=>.144+.053*cos(t*TAU),deep?brass:pearl,6);
   m.tube(span(n,t=>polar(a+.414*(t-.5),8.111,.721+(top-.64)*sin(PI*t)**.771)),.037,glow,4);
   if(deep||j%2===0){
      const h=top-.531;
      m.rod(arch(.5),polar(a,8.263,h+.116),.022,brass,4);
      m.ball(...polar(a,8.263,h),.147,.219,.147,deep?sunlight:lit,7,5);
   }
 }
 for(let j=0;j<=count;j++){
    const a=(j-count/2)*.414;
    m.lathe(...polar(a,8.263),[[0,.374],[.157,.375],[.214,.301,brass],[.553,.246,stone],
       [.633,.331,brass],[.766,.297,band],[.823,.231,lit],[.853,.009,lit]],stone,8);
 }
 // Soft leaves and flowers use a single rotated and scaled model per
 // venue. Their roots fit the narrow planting shelf outside the paving.
 const leaves=repeat('leaves-'+site.id,b=>{
    const marine=deep?[.149,.651,.695,34]:coral?[.993,.416,.263,34]:[.223,.521,.316,39];
    for(let j=0;j<(lite?8:12);j++){
       const a=j*2.399,x=sin(a),z=cos(a);
       const h=.476+.605*rng(),r=.17+.326*rng();
       const point=(v,d)=>[x*v*r+z*d,h*(v+.14*sin(v*PI)),z*v*r-x*d];
       const tint=shade(marine,.716+.616*rng());
       if(coral||deep){
          const q=point(.714,0);
          b.tube([point(-.051,0),point(.339,.062),q,point(1,.045)],[.04,.034,.027,.014],tint,4);
          b.rod(q,point(.91,-.093),.028,tint,4,.011);
          b.rod(point(.981,.045),point(1.048,.045),.033,deep?aqua:head,4,.009);
       }else{
          b.quad(point(-.051,-.014),point(.611,-.121),point(1,.013),point(.611,.123),tint);
          b.rod(point(0,0),point(.649,0),.018,shade(tint,1.211),4,.006);
       }
    }
    if(!deep&&!coral){
       b.rod([0,-.049,0],[0,1.203,0],.021,marine,4);
       for(let j=0;j<12;j++){
          const a=2.4*j;
          const pt=(r,y,d=0)=>[r*sin(a)+d*cos(a),1.159+y,r*cos(a)-d*sin(a)];
          const h=.062+.242*j/11;
          b.quad(pt(0,0),pt(.167,h*.492,-.088),pt(.371-h*.36,h),pt(.167,h*.558,.09),shade(petal,.867+.042*j));
       }
       b.ball(0,1.254,0,.082,.071,.082,head,7,4);
    }
 });
 for(const s of [-1,1]){
   const lo=count*.207+.062;
   const [a,b]=s>0?[lo,2.532]:[-2.532,-lo];
   course(m,a,b,lite?14:20,[[7.624,-.014],[7.624,.117,stone],[7.657,.177,glow],[7.756,.226,band],
     [7.859,.188,stone],[8.663,.188,stone],[8.771,.214,brass],[8.803,-.15,stone]],true);
   for(let j=0;j<3;j++){
      const a=s*(lo+.183+(2.233-lo)*j*.5);
      const h=(deep?1.966:coral?1.203:1.527)-.266*j;
      const p=polar(a,8.197,.15);
      m.lathe(...p,[[0,.289],[.136,.344],[.188,.291,glow],[h-.081,.127,band],
         [h,.252,brass],[h+.117,.286,pearl],[h+.149,.01,brass]],stone,n);
      // A fluted calyx cups each sphere.
      for(let i=0;i<8;i++){
         const q=TAU*i/8;
         const pt=(v,r,h)=>[p[0]+r*sin(q+v),p[1]+h,p[2]+r*cos(q+v)];
         m.quad(pt(0,.119,h-.175),pt(-.372,.319,h+.051),pt(0,.384,h+.301),
            pt(.372,.319,h+.051),i%2?pearl:glow);
      }
      m.ball(p[0],p[1]+h+.296,p[2],.219,.237,.219,deep?sunlight:lit,n,6);
   }
   for(let j=0;j<23;j++){
      const a=s*mix(lo+.034,2.497,(j+rng())/23),r=8.123+.179*rng();
      const h=.624+.561*rng();
      leaves(...polar(a,r,.165),rng()*TAU,h,.846+rng()*.345);
   }
 }
}
W.previewCourts=field=>{
 const lite=field.n===513,models=new Map();
 return (EV.gardens||[]).flatMap((site,index)=>{
    const {style,position,id,yaw}=site,wet=site.water!=null;
    const [x,y,z]=position,bounds=[x,y,z,wet?10.9:17.5],range=wet?157:lite?510:710;
    const {at,place}=frame(site),rng=W.random(19031+index*3433);
    const m=W.craft(),g=wet?null:W.garden(field,index+5896),batches=[];
    // The renderer reuses identical typed arrays for every occurrence
    // of a mould. Each court still carries its own picking ID and bounds.
    function repeat(key,build,reach=range){
       if(!models.has(key)){
          const mesh=W.craft();
          build(mesh);
          models.set(key,mesh.finish());
       }
       const shape=models.get(key);
       const rows=W.repeats({finish:()=>shape},bounds);
       batches.push({rows,reach});
       return (u,v,w,angle=0,scale=1,brightness=1)=>rows.add(...at(u,v,w),yaw+angle,scale,brightness);
    }
    if(wet){
       pavement(m,style,lite);
       waterCourt(m,site,lite,rng,repeat);
    }else{
       const [kind,count,tree]=schemes[id.slice(7)];
       repeat('floor-'+style,q=>pavement(q,style,lite))(0,0,0);
       const arch=repeat('bay-'+kind,q=>bay(q,kind,lite));
       const column=repeat('post-'+kind,q=>post(q,kind,lite));
       const lamps=repeat('lamp-'+style,q=>lamp(q,style,lite));
       // In the split loggias the middle bay is a view of the valley.
       const split=count%2===0,n=split?count+1:count;
       for(let j=0;j<=n;j++){
          const a=(j-n*.5)*step;
          column(...polar(a,radius),-a);
          if((j===0||j===n)&&['pergola','round','horseshoe'].includes(kind)){
             const green=materials[style][3],rose=materials[style][4];
             for(let k=0;k<8;k++){
                const angle=a+.026*sin(k*1.238);
                const h=.113+.383*k;
                g.crown(...at(...polar(angle,radius-.162,h)),.431+.293*rng(),green,k%2===0?null:rose,lite?4:6);
             }
          }
          if(j===n||split&&j===(n-1)*.5)continue;
          const b=a+step*.5;
          arch(...polar(b,radius*cos(step*.5)),-b);
          if(kind==='pergola'){
             for(let k=0;k<7;k++){
                const [x,y,z]=at(...polar(b+(k-3)*step/7,radius-.164,3.299));
                g.crown(x,y,z,.554+rng()*.297,materials[style][3],k%3?null:materials[style][4],lite?4:7);
             }
          }
       }
       for(const s of [-1,1]){
          lamps(...polar(s*2.703,8.814),-s*2.703,.849);
          lamps(...polar(s*.947,8.484),-s*.947,1.108);
       }
       planting(m,g,site,at,rng,lite,tree);
    }
    const blooms=wet?null:repeat('blooms-'+style,q=>bloom(q,style,lite),lite?101:174);
    if(blooms){
       for(const s of [-1,1])for(let j=0;j<(lite?8:14);j++){
          const k=j%2===1,a=(k?1.947:1.046)+(k?.639:.497)*rng();
          blooms(...polar(s*a,8.407+.15*rng(),k?.354:.513),a+2.399*j,.734+.622*rng(),.866+.217*rng());
       }
    }
    const ground=footing(field,site,at);
    const gates=foundation(m,field,site,lite,at,g,rng,blooms,ground);
    const edges=wet?waterline(site,lite,at,ground.level,index):approach(site,field,at,place,ground,gates,index,models);
    const main=place(m.finish({key:'mosaic',bounds,gardenSolid:wet,onMap:!wet}));
    const group=[main,...batches.map(({rows,reach})=>({...rows.finish(),range:reach})),...(g?g.finish(bounds):[])];
    for(const mesh of group){
       mesh.range??=range;
       if(wet)mesh.subsea=site.water;
    }
    return W.labelled(id,...group,...edges);
 });
};
})();
