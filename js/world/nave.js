'use strict';
(() => {
const W=EV.world;
const {PI,cos,sin,abs,max,sqrt,pow}=Math;
const {TAU,span,shade,mix}=W;
const cx=620,y0=331.171,spacing=13.661,first=-953.238;
const pale=[.973,.864,.718,0],plaster=[.731,.566,.392,0],ink=[.109,.067,.043,5];
const jasper=[.486,.291,.261,15],red=[.344,.188,.151,15],honey=[.747,.496,.208,16];
const ormolu=[.936,.759,.432,16],glass=[.93,.863,.672,17],chalk=[.998,.953,.838,12];
const walnut=[.399,.194,.091,5],ebony=[.226,.112,.073,5],fire=[1.,.883,.551,9],black=[.13,.094,.082,0];
const bounds=[cx,y0+15,-988,67];
const zAt=i=>first-spacing*i;
// A section of the sanctuary's filmed fresco is laid onto the inner
// barrel. Surface coordinates narrow towards the distant edge of the
// painted field. These points remain fixed in space as the viewer turns.
const artVert=`layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 surface;
out vec3 world;
out vec4 detail;
void main(){
 world=position;detail=surface;
 gl_Position=projectPoint(world);
}`;
const artFrag=`in vec3 world;
in vec4 detail;
out vec4 result;
void main(){
 vec3 albedo=texture(wallTex,detail.xy).rgb;
 float dust=texture(rockTex,detail.xy*vec2(9.,2.)).r-.535;
 vec3 c=albedo*(detail.z+.076*dust);
 c+=vec3(.065,.041,.014)*detail.w;
 result=vec4(haze(c,world),1.);
}`;
W.register('fresco',artVert,artFrag);
W.register('frescoShadow',artVert,'void main(){}');
(W.detailFiles??=[]).push('vault.jpg');
function painting(){
 const m=W.craft();
 const dome=(u,z)=>[cx+sin((u-.5)*PI)*10.458,y0+21.456+cos((u-.5)*PI)*11.519,z];
 // Two long painted galleries. A separately framed section over the
 // entrance prevents a hard cut along the front ribs.
 for(const [za,zb,turn] of [[-945.014,first,1],[first,zAt(3),0],[zAt(3),zAt(5.924),1]]){
    let last;
    const n=42;
    for(let j=0;j<=11;j++){
      const t=j/11,v=turn?1-t:t;
      const y=.011+v*.966;
      const row=m.count();
      for(let i=0;i<=n;i++){
         const u=i/n,f=abs(2*u-1);
         const x=.507+(u-.5)*mix(.426,.219,v);
         m.vertex(dome(u,mix(za,zb,t)),[0,-1,0],[x,y,1.07-.437*f*f,.68-.46*f]);
      }
      if(j>0)m.bridge(last,row,n+1,false);
      last=row;
    }
 }
 return m.finish({key:'fresco',detail:'vault.jpg',bounds});
}
function twisted(){
 const m=W.craft(),{lathe,tube,box,ball,rod}=m;
 const pedestal=(base,w,h,mat)=>box(0,base,0,w,h,w,mat);
 pedestal(-.025,2.644,.364,red);
 pedestal(.314,2.433,.208,honey);
 pedestal(.514,2.188,1.59,jasper);
 for(let j=0;j<4;j++){
   const a=j*PI*.5,side=W.architecture(m).plane(0,0,0,a);
   side.box(0,.717,1.084,1.863,1.221,.094,ormolu);
   side.box(0,.783,1.112,1.682,1.083,.087,red);
   for(const d of [-1,1])side.box(d*.945,.521,1.123,.081,1.536,.092,honey);
 }
 pedestal(2.071,2.383,.245,red);
 lathe(0,2.296,0,[[0,1.291],[.168,1.293],[.277,1.142],[.391,1.168,ormolu],[.433,1.148],
   [.557,.953,red],[.659,.987],[.874,.918,ormolu],[.885,0]],honey,18);
 // An undulating shaft, chased with two finer veins. Smooth surface
 // normals come from the angular and longitudinal derivatives.
 const shaft=(a,t,offset=0)=>{
    const turn=a+TAU*3.24*t;
    const r=.854-.119*t+.119*sin(2*turn)+.043*sin(turn*4+.62)+offset;
    return [r*sin(a)+.161*cos(TAU*4.14*t),3.06+t*12.471,r*cos(a)-.151*sin(TAU*4.14*t)];
 };
 let previous;
 const n=25;
 for(let j=0;j<=89;j++){
   const t=j/89,start=m.count();
   for(let i=0;i<n;i++){
     const a=i*TAU/n;
     const da=W.sub(shaft(a+.001,t),shaft(a-.001,t));
     const dy=W.sub(shaft(a,t+.0001),shaft(a,t-.0001));
     m.vertex(shaft(a,t),W.unit(W.cross(da,dy)),jasper);
   }
   if(j)m.bridge(previous,start,n);
   previous=start;
 }
 for(let j=0;j<2;j++)tube(span(114,t=>shaft(j*PI-TAU*3.24*t-.581,t,.012)),.031,honey,4);
 lathe(0,15.453,0,[[0,.947],[.187,.973],[.22,1.079,ormolu],[.328,1.091],
    [.412,.943,red],[.633,.982],[1.544,1.379],[1.728,1.462,ormolu],[1.764,0]],honey,18);
 for(let i=0;i<12;i++){
   const a=i*TAU/12;
   const side=W.architecture(m).plane(0,15.948,0,a);
   tube([side.p(0,0,.937),side.p(0,.263,1.144),side.p(0,.754,1.238),side.p(0,.914,1.476),side.p(0,.702,1.57)],
     [.056,.152,.17,.127,.061],i%2?ormolu:honey,6);
   if(i%3===0){
      for(const sign of [-1,1]){
        const p=span(12,t=>side.p(sign*(.844+cos(t*TAU+.53)*(.399-.297*t)),1.102+sin(t*TAU+.53)*(.351-.243*t),1.271));
        tube(p,.095,ormolu,5);
      }
   }
 }
 for(const [y,w,h,col] of [[17.202,2.972,.279,honey],[17.472,3.152,.267,ormolu],[17.719,2.846,.573,red],[18.278,3.09,.135,honey],[18.409,3.366,.313,jasper],[18.716,3.604,.193,ormolu]]){
   pedestal(y,w,h,col);
 }
 return m;
}
function rib(){
 const m=W.craft(),{tube,ball}=m;
 const point=(t,r,z)=>[(10.443-r)*sin((t-.5)*PI),21.456+(11.517-r)*cos((t-.5)*PI),z];
 for(const [r,z,w,mat] of [[.104,0,.408,plaster],[.364,0,.151,jasper],[.497,0,.089,honey],[.286,.411,.123,ormolu],[.286,-.411,.123,ormolu]]){
   tube(span(42,t=>point(t,r,z)),w,mat,8);
 }
 for(let j=0;j<36;j++)ball(...point((j+.5)/36,.462,0),.135,.147,.213,ormolu,6,4);
 for(const s of [-1,1]){
    m.box(10.296*s,18.831,0,2.172,2.637,2.301,plaster);
    for(const v of [19.163,20.618,21.441])m.box(s*10.296,v,0,2.541,.213,2.518,v<20?red:ormolu);
    for(const f of [-1,1])m.rod([9.137*s,19.024,f*.871],[9.137*s,21.453,f*.871],.159,honey);
 }
 return m;
}

// Repeated side chapels, including the return wall that is visible
// through each arch when walking beside the choir stalls.
function bay(through=false){
 const m=W.craft(),art=W.architecture(m);
 const {rod,box,tube,ball,lathe}=m;
 const h=spacing/2;
 const axis=(u,v,d=0)=>[u,v,d];
 const arch=(w,y,r,z,d,face,edging)=>{
    art.vault(0,y,z,0,w,r,.542,d,'round',face,edging,true,21);
    for(const s of [-1,1]){
       box(s*(w+.213),0,z,.925,y,d,edging);
       box(s*(w+.118),y-.279,z+d*.509,.953,.217,.367,honey);
    }
 };
 const under=through?9.91:0;
 box(0,under,-7.168,spacing+.013,34.087-under,1.056,plaster);
 box(0,10.035,-3.311,spacing+.019,1.495,6.651,plaster);
 box(0,21.401,-3.212,spacing+.031,1.944,6.725,pale);
 if(through){
    // A cross aisle opens the fourth western bay to the terrace. Carry
    // the stone and gold of the arcade right through the reveal.
    for(const s of [-1,1]){
       box(s*(h+3.63)*.5,0,-7.137,h-3.63,10.06,1.164,plaster);
       art.column(3.73*s,0,-6.011,5.366,.427,jasper,12);
       art.column(4.617*s,0,-6.3,9.303,.36,pale,10);
       box(s*3.565,0,-3.512,.135,.049,8.164,red);
       for(let j=0;j<12;j++)box(s*3.565,.05,-.143-.673*j,.134,.021,.1,honey);
    }
    arch(3.496,5.339,4.402,-6.939,1.181,jasper,plaster);
    for(const [d,r,c] of [[0,.076,honey],[.228,.055,ormolu],[.451,.102,red]]){
       tube(span(26,t=>[(3.501+d)*cos(PI*t),5.339+(4.402+d)*sin(PI*t),-6.294]),r,c,6);
    }
 }else{
 // Recessed shrine, polished stone surround, gold crest and lamp.
 const reredos=[.343,.202,.161,83];
 box(0,0,-6.59,7.282,5.332,.214,reredos);
 for(let i=0;i<15;i++){
   const p=t=>[3.295*cos(t*PI),5.276+3.829*sin(t*PI),-6.466];
   m.tri([0,5.25,-6.466],p(i/15),p((i+1)/15),reredos);
 }
 art.vault(0,5.251,-6.145,0,3.247,3.876,.54,.673,'round',honey,plaster,false,16);
 for(const s of [-1,1]){
    art.column(3.362*s,0,-5.978,5.379,.442,jasper,10);
    art.column(4.369*s,0,-5.937,9.42,.316,pale,9);
    box(3.787*s,5.375,-5.807,1.733,1.071,.672,jasper);
 }
 // Gilded borders on the recess, return pilasters and raised altar panels.
 for(const s of [-1,1]){
    for(const d of [2.908,3.074])rod([d*s,.343,-6.417],[d*s,5.308,-6.417],.047,honey,5);
    const x=s*5.672;
    box(x,1.009,-6.397,1.264,7.924,.581,jasper);
    box(x,1.217,-6.058,.849,7.471,.093,red);
    for(const k of [-1,1])box(x+k*.49,1.098,-6.071,.071,7.745,.119,honey);
    for(const y of [.518,.927,8.907,9.207])box(x,y,-6.234,1.484,.143,.582,honey);
    for(const y of [5.529,6.096])box(3.818*s,y,-5.807,1.784,.102,.817,ormolu);
 }
 for(const d of [2.908,3.074]){
    tube(span(23,t=>[d*cos(t*PI),5.285+(d+.532)*sin(t*PI),-6.417]),.049,honey,5);
 }
 box(0,0,-5.795,4.781,1.423,1.778,jasper);
 for(let i=-1;i<=1;i++){
    box(i*1.474,.184,-4.876,1.358,1.087,.104,honey);
    box(i*1.474,.246,-4.828,1.229,.973,.081,red);
    const mark=t=>[i*1.474+.502*sin(t*TAU),.728+.399*cos(t*TAU),-4.761];
    for(let j=0;j<4;j++)rod(mark(j/4),mark((j+1)/4),.027,ormolu,5);
    ball(i*1.474,.728,-4.733,.136,.152,.067,ormolu,7,5);
 }
 box(0,.063,-4.915,4.927,.126,.309,honey);
 art.cornice(0,1.351,-5.795,4.884,1.91,.313);
 art.figure(0,1.66,-5.544,0,5.831,chalk);
 tube(span(26,t=>[1.333*sin(t*TAU),6.675+1.333*cos(t*TAU),-5.911]),.097,ormolu,6);
 for(const s of [-1,1])for(let k=0;k<3;k++){
    const x=s*(1.78-.36*k),v=3.251-.398*k;
    rod([x,1.662,-5.046],[x,v,-5.046],.068,honey,5);
    ball(x,v,-5.046,.084,.215,.086,fire,6,4);
 }
 }
 arch(5.086,5.466,4.569,.0,1.746,jasper,plaster);
 for(const [d,w,mat] of [[-.036,.053,honey],[.081,.064,ormolu],[.256,.077,red],[.431,.085,honey]]){
    tube(span(24,t=>[(5.077+d)*cos(PI*t),5.466+(4.569+d)*sin(PI*t),.978]),w,mat,6);
 }
 for(let i=0;i<19;i++){
    const a=(i+.5)*PI/19;
    ball(5.354*cos(a),5.469+4.886*sin(a),1.009,.161,.137,.182,honey,7,5);
 }
 for(const s of [-1,1]){
    const axis=t=>[(3.754+cos(t*TAU+.214)*(.862-.686*t))*s,9.647+sin(t*TAU+.214)*(.691-.529*t),.982];
    tube(span(14,axis),.112,honey,6);
    for(let i=0;i<6;i++){
      const [x,y,z]=axis(.12*i);
      ball(x,y,z,.166,.249,.173,ormolu,6,4);
    }
 }
 box(0,9.926,1.092,1.316,.817,.403,jasper);
 ball(0,10.252,1.362,.459,.547,.214,honey,8,6);
 
 for(const s of [-1,1]){
    const x=5.339*s;
    art.column(x,0,.991,5.547,.507,chalk,10);
    box(6.102*s,0,0,1.469,22.349,2.748,plaster);
    box(6.282*s,.487,1.364,.811,8.588,.134,jasper);
    for(const a of [-1,1])box(6.282*s+.352*a,.681,1.42,.049,8.163,.102,ormolu);
    for(const h of [.254,.61,4.879,5.24,8.81,9.07])box(6.187*s,h,1.407,1.105,.103,.191,honey);
    for(let i=0;i<12;i++)ball(s*(i+.5)*.521,11.042,.615,.118,.116,.063,ormolu,6,3);
    box(x,5.5,.532,1.296,.307,1.127,ormolu);
 }
 // Watertight upper arcade with raised round clerestory lights.
 for(const [y,w,t,d,c] of [[10.47,13.721,.232,.538,red],[10.697,13.737,.171,.666,honey],[10.822,13.744,.437,.491,jasper],[11.251,13.718,.241,.663,ormolu],[11.461,13.744,.167,.752,pale]]){
    box(0,y,0,w,t,d*2.363,c);
 }
 box(0,11.606,-.716,spacing,4.571,.624,glass);
 for(let j=0;j<23;j++){
   const point=t=>[-5.186*cos(PI*t),16.162+4.516*sin(PI*t),-.379];
   m.tri([0,16.142,-.379],point(j/23),point((j+1)/23),glass);
 }
 art.vault(0,16.162,0,0,5.179,4.512,.523,.679,'round',pale,plaster,true,17);
 for(const s of [-1,1]){
    box(s*5.436,11.535,0,.831,4.666,1.081,pale);
    box(s*5.366,11.582,.599,.159,4.867,.147,ormolu);
 }
 for(let i=-4;i<=4;i++){
    const x=i*1.037;
    const hi=16.263+4.475*sqrt(1.-(i/5)**2);
    rod([x,11.544,-.269],[x,hi,-.27],i%2?.038:.064,black,6);
 }
 for(let i=0;i<7;i++){
    const y=12.585+i*1.092;
    box(0,y,-.259,10.446*sqrt(1.-(max(0,y-16.16)/4.572)**2),.064,.065,black);
 }
 // Rail with looped floral ironwork across the gallery.
 for(const y of [11.694,12.924])box(0,y,.754,spacing,.133,.249,honey);
 for(let j=-8;j<=8;j++){
    const u=j*.643;
    rod([u,11.711,.76],[u,13.005,.76],.063,honey,6);
    tube(span(10,t=>[u+.323+.283*cos(t*TAU),12.373+.534*sin(t*TAU),.782]),.038,ormolu,4);
 }
 return m;
}
function pew(){
 const m=W.craft(),{box,rod,ball}=m;
 for(const s of [-1,1]){
   const x=3.093*s;
   box(x,0,.034,.233,1.218,.876,ebony);
   box(x,1.123,.048,.274,.136,.913,walnut);
   box(x,0,.088,.291,.178,1.048,ink);
   box(x,.212,.128,.253,.796,.394,walnut);
   box(x,.616,.472,.274,.844,.187,ebony);
   box(x,1.464,.472,.322,.093,.252,honey);
   ball(x,1.641,.465,.162,.164,.148,walnut,8,5);
   rod([x,.185,-.276],[x,1.166,-.287],.094,walnut,7);
   ball(x,1.24,-.298,.147,.128,.132,ebony,7);
   box(x+s*.134,.467,.101,.028,.414,.049,honey);
   box(x+s*.133,.713,.101,.028,.046,.294,honey);
 }
 box(0,.521,0,6.16,.172,.831,walnut);
 box(0,.711,.443,6.163,.723,.132,ebony);
 box(0,1.373,.437,6.181,.123,.252,walnut);
 box(0,1.455,.437,6.171,.057,.278,ebony);
 box(0,.734,.46,6.182,.061,.219,honey);
 box(0,.32,.713,6.101,.109,.32,ebony);
 for(let j=-3;j<=3;j++)box(j*.849,.816,.511,.759,.464,.046,ink);
 return m;
}
function candle(){
 const m=W.craft(),{rod,lathe,ball,tube}=m;
 lathe(0,0,0,[[0,.402],[.156,.391],[.276,.21],[.314,.273],[.543,.126],[1.393,.104],[1.476,.231],[1.648,.129],[1.937,.111]],honey,10);
 for(let k=-2;k<=2;k++){
   const v=2.169-abs(k)*.218,u=k*.256;
   tube([[0,1.258,0],[u*.788,1.483,0],[u,v-.148,0],[u,v,0]],.042,ormolu,5);
   m.disc(u,v,0,.113,.066,honey,7);
   rod([u,v+.04,0],[u,v+.455,0],.049,chalk,6);
   ball(u,v+.53,0,.065,.146,.06,fire,6,4);
 }
 return m;
}

function sanctuary(m,lights){
 const {box,lathe,rod,ball,tube}=m;
 const {plane,column,figure,cornice,vault,finial}=W.architecture(m);
 const z=-1025.471;
 const a=plane(cx,y0,z);
 a.box(0,0,-2.776,36.713,37.519,3.612,plaster);
 for(let j=0;j<5;j++)a.box(0,j*.275,2.947,22.326-j*.794,.278,14.385-.885*j,j%2?jasper:chalk);
 for(let j=0;j<4;j++)a.box(0,1.361+j*.231,2.469,11.384-j*.624,.251,8.443-j*.619,j%2?chalk:jasper);
 a.box(0,1.26,0,8.373,16.737,1.612,red);
 a.box(0,2.194,.967,6.319,10.161,.327,honey);
 vault(cx,y0+12.151,z+1.132,0,3.472,5.574,.637,1.982,'round',honey,red,true,27);
 a.box(0,10.804,1.078,5.983,2.783,.246,fire);
 for(let j=0;j<31;j++){
    const v=t=>a.p(-3.149*cos(t*PI),13.428+3.822*sin(t*PI),1.291);
    m.tri(a.p(0,13.157,1.291),v(j/31),v((j+1)/31),fire);
 }
 // Gilded sunburst behind the high altar.
 for(let j=0;j<48;j++){
   const v=j*TAU/48;
   const center=(r,f,d)=>a.p(r*sin(v+f),12.648+1.279*r*cos(v+f),d);
   const h=j%3===1?2.426:3.461;
   m.tri(center(.817,-.112,1.774),center(.817,.106,1.774),center(h,0,1.441),j%2?ormolu:honey);
 }
 for(const r of [.924,1.248,1.381])tube(span(35,t=>a.p(r*cos(t*TAU),12.648+r*sin(t*TAU),1.921)),.084,honey,6);
 a.box(0,10.81,1.924,.346,4.127,.31,red);
 a.box(0,13.701,1.938,2.207,.294,.317,red);
 figure(...a.p(0,4.968,2.486),0,6.091,ormolu);
 for(const s of [-1,1]){
   const side=plane(cx+s*8.419,y0+1.341,z+2.228,-s*.586);
   const sx=-s*.586;
   side.box(0,.041,0,8.174,25.614,.828,plaster);
   W.lancet(m,...side.p(0,6.49,.619),sx,2.242,9.766,5.437,.549,glass,true);
   for(const k of [-1,1]){
     const u=k*3.471;
     column(...side.p(u,0,.876),22.137,.766,jasper,13);
     column(...side.p(u+.447,0,1.563),22.419,.507,honey,9);
     side.box(u,22.32,.97,2.697,1.461,2.891,red);
     finial(...side.p(u,23.641,.949),4.863,ormolu);
     side.box(2.291*k,.233,1.384,2.242,1.885,1.612,honey);
     figure(...side.p(2.291*k,2.104,1.448),sx,4.66,chalk);
   }
   column(...a.p(s*3.478,1.926,1.656),15.216,.541,jasper,11);
   column(...a.p(s*4.173,1.927,1.741),15.318,.386,ormolu,10);
   a.box(s*3.93,17.246,1.476,2.416,.736,2.587,honey);
   for(let k=0;k<4;k++)lights.add(...a.p(s*(3.128+k*.948),1.387,6.118-k*.875),0,1.422+k*.177);
   lights.add(...a.p(s*2.411,3.728,5.448),0,1.302);
 }
 vault(cx,y0+17.954,z+.561,0,4.331,5.231,1.109,3.133,'round',ormolu,plaster,false,18);
 for(const y of [2.119,3.571,4.541])cornice(...a.p(0,y,2.012),6.387,2.348,.412);
 a.box(0,2.04,5.861,5.918,1.791,1.864,red);
 a.box(0,2.162,6.734,5.428,1.49,.268,honey);
 a.box(0,2.279,6.927,5.156,1.236,.193,jasper);
 cornice(...a.p(0,3.72,5.899),6.153,2.114,.287);
 for(let i=-3;i<=3;i++)a.box(i*.724,2.83,7.076,.448,.367,.142,ormolu);
 a.box(0,24.033,1.154,.431,6.564,.438,honey);
 a.box(0,28.261,1.173,3.738,.426,.431,honey);
}
W.nave=field=>{
 const m=W.craft(),floor=W.craft(),reps=[];
 const repeat=mesh=>{const r=W.repeats(mesh,bounds);reps.push(r);return r};
 const columns=repeat(twisted()),chapels=repeat(bay()),portal=repeat(bay(true)),ribs=repeat(rib());
 const seats=repeat(pew()),lights=repeat(candle());
 const {box,rod}=m;
 floor.box(cx,y0-.067,-987.841,36.36,.101,86.621,[1.,.96,.868,18]);
 for(const s of [-1,1]){
   box(cx+s*2.519,y0+.033,-985.699,.239,.021,75.274,red);
   for(const v of [-1,1])box(cx+s*2.519+v*.074,y0+.054,-985.699,.027,.014,75.287,ormolu);
   for(let j=0;j<=5;j++){
     const z=zAt(j),x=cx+s*8.671;
     columns.add(x,y0,z,s*PI*.5,1,.956+.051*sin(j*3.919));
     if(j<5)(s<0&&j===3?portal:chapels).add(cx+s*10.866,y0,z-spacing*.5,-s*PI*.5);
     if(j<5)lights.add(cx+s*7.421,y0,z,0,1.531);
     if(s>0)ribs.add(cx,y0,z);
   }
   for(let j=0;j<30;j++){
      const z=-959.441-1.717*j-(j>=15?2.333:0);
      if(s<0&&abs(z-W.transept)<4.23)continue;
      seats.add(cx+s*5.241,y0+.031,z,0,.844,.851+.253*Math.cos(j*14.764));
   }
   // Entrance and apse are fully enclosed except for the open doors.
   for(const [z,d] of [[-949.143,8.216],[-1024.625,7.146]]){
     box(cx+s*13.934,y0,z,7.251,27.628,d,plaster);
     for(const h of [1.579,10.775,11.359,18.813,21.129]){
        box(cx+s*10.198,y0+h,z,.781,.327,d,h>15?honey:red);
     }
   }
   box(cx+s*4.234,y0+7.452,-944.627,.551,5.836,3.124,red);
   box(cx+s*8.929,y0,-945.641,9.61,15.812,.614,red);
   for(const d of [4.128,6.983,9.551])W.architecture(m).column(cx+s*d,y0,-946.21,11.441,.557,jasper,10);
 }
 // The inside rounded reveal meets the pointed exterior portal.
 for(let j=0;j<32;j++){
   const arc=(i,z)=>[cx-4.106*cos(PI*i/32),y0+7.57+4.298*sin(PI*i/32),z];
   const top=i=>[arc(i,0)[0],y0+14.329,-943.811];
   m.quad(arc(j,-943.811),arc(j+1,-943.811),top(j+1),top(j),red);
   m.quad(arc(j,-943.811),arc(j+1,-943.811),arc(j+1,-946.082),arc(j,-946.082),plaster);
 }
 box(cx,y0+11.814,-945.628,21.24,22.112,1.476,plaster);
 W.architecture(m).vault(cx,y0+7.612,-945.979,PI,4.144,4.418,.636,.982,'round',honey,plaster,true,26);
 W.lancet(m,cx,y0+14.155,-946.517,PI,6.746,8.214,7.312,.817,glass,true);
 sanctuary(m,lights);
 const pieces=[floor.finish({key:'mosaic',bounds,polished:true}),m.finish({key:'mosaic',bounds}),painting(),...reps.map(group=>group.finish())];
 for(const part of pieces)part.range=242;
 return pieces;
};
})();
