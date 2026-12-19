'use strict';
(() => {
const W=EV.world;
const {sin,cos,min,max,PI}=Math;
function garden(field,seed=469109){
 const {palette:P,shade,TAU,path}=W;
 const random=W.random(seed),range=(a,b)=>a+(b-a)*random();
 const bark=W.craft();
 const lite=field.n===513;
 const {rod,tube}=bark;
 const layers=[];
 const green=[.28,.424,.108],olive=[.393,.48,.145],pine=[.113,.257,.172];
 const petals=[[.98,.49,.45],[1.,.674,.72],[.954,.857,.792],[.958,.677,.181],[.49,.414,.764],[.78,.415,.67],[.85,.896,.962]];
 function sprite(x,y,z,w,h,a,lean,kind,col,flower=col,ambient=1){
   const u=sin(a),v=cos(a),f=sin(lean);
   layers.push(x,y,z,w*v,0,-w*u,h*u*f,h*cos(lean),h*v*f,
     col[0],col[1],col[2],flower[0],flower[1],flower[2],kind,random(),ambient);
 }
 function tuft(x,y,z,s,kind=8,base=green,flower=petals[0],clear=false){
   const mark=layers.length;
   const q=range(0,PI);
   const shade=range(.65,1.14);
   for(let i=0;i<(lite?2:3);i++){
      const h=range(.89,1.24)*s;
      sprite(x,y+h*.412,z,h*range(.8,1.43),h,q+i*2.08,range(-.26,.31),kind,base,flower,shade);
   }
   // Clear a localized patch without reseeding the rest of the riverbank.
   if(clear)layers.length=mark;
 }
 function shrub(x,y,z,w,h,col=green,flower=null,count=6){
   const kind=flower?6:Math.floor(random()*4);
   for(let i=0;i<count;i++){
     const a=TAU*i/count+range(-.21,.21);
     sprite(x+sin(a)*w*.19,y+h*.46,z+cos(a)*w*.19,w*range(.78,1.06),h*1.18,a,range(-.77,.93),kind,col,flower||col,range(.64,1.09));
   }
 }
 function crown(x,y,z,s,col=green,flower=null,count=9){
    for(let i=0;i<count;i++){
      const a=i*2.3999683+range(-.27,.27),lift=range(-.29,.29);
      const rad=range(.06,.38)*s;
      const height=s*range(.79,1.29);
      const kind=flower?6:Math.floor(random()*4);
      sprite(x+rad*sin(a),y+lift*s,z+rad*cos(a),s*range(.91,1.34),height,a,range(-1.39,1.39),kind,col,flower||col,range(.75,1.16)+lift*.47);
    }
 }
 function tree(x,z,h,kind='willow',y=field.height(x,z),tint=null,twigs=null){
   const willow=kind==='willow',blossom=kind==='cherry';
   const flower=blossom?petals[Math.floor(range(0,3))]:null;
   const color=shade(tint|| (willow?[.377,.452,.105]:blossom?[.401,.307,.126]:green),range(.71,1.22));
   const angle=range(0,TAU);
   const point=(f,r,a)=>[x+(r*sin(a)+sin(angle+f*5)*.046)*h,y+f*h,z+(r*cos(a)+cos(angle+f*3)*.038)*h];
   const start=[x,y-h*.132,z],fork=point(.347,.031,angle);
   tube(path([start,[x,y,z],point(.19,.013,angle+.3),fork,point(.63,.067,angle-1)],3),t=>h*(.044-.035*t),P.bark,8);
   for(let j=0;j<6;j++){
    const a=angle+j*1.047;
    const p=point(-.028,range(.096,.15),a);
    tube([point(.17,.016,angle),point(.03,.066,a),p],t=>h*(.021-.017*t),P.bark,5);
   }
   const branches=lite?8:12;
   for(let j=0;j<branches;j++){
     const a=angle+j*2.4,reach=range(.18,willow?.409:.461),dy=range(willow?.628:.492,.859);
     const high=point(dy,reach,a);
     const knee=point(dy*.76,reach*.44,a+range(-.365,.36));
      tube(path([fork,knee,point(dy-.124,reach*.76,a+.12),high],2),t=>h*(.022-.02*t),P.bark,6);
     for(let k=0;k<3;k++){
       const r=reach*range(.67,1.14),q=a+range(-.47,.47);
       const f=dy+range(-.071,.116);
       const p=point(f,r,q);
       rod(knee,p,h*.007,P.bark,5,h*.001);
       const scale=h*range(.176,.34);
       crown(...p,twigs?scale*.72:scale,color,flower,lite?4:7);
       if(twigs)twigs.bud(p,scale*1.34);
       if(willow)for(let n=0;n<(lite?5:8);n++){
          const turn=q+range(-1.02,1.02);
          const pt=[p[0]+sin(turn)*scale*.31,p[1]+range(.03,.2)*scale,p[2]+cos(turn)*scale*.31];
          const len=h*min(f*.985,range(.287,.725)),width=scale*range(.411,.884);
          sprite(pt[0],pt[1]-len*.436,pt[2],width,len,turn+range(-.42,.42),range(-.29,.051),4+(n%2),color,color,range(.682,1.21));
       }
     }
   }
   crown(...point(.863,.035,angle),h*.335,color,flower,lite?7:14);
 }
 // Garden cypresses use the same 45 sprays and two random draws per
 // spray. Keep the stream aligned for every planting after each tree.
 function spire(x,y,z,h,r=.113,col=pine){
    rod([x,y-.5,z],[x,y+h*.9,z],h*.026,P.bark,7,h*.005);
    const radius=h*r,turn=sin(x*2.314+z*1.09)*PI;
    const green=col[1]*.76+.081;
    for(let j=0;j<15;j++){
       // Spiral forks rise out of the sheltered middle of the crown.
       // A central leader and two shorter, angled shoots form each fork.
       const t=j/14,roll=random(),a=turn+2.39996*j+.407*(roll-.5);
       const level=.173+.778*t+.031*(roll-.5)*(1-t);
       const envelope=(.91+.09*sin(PI*min(1,t*1.57)))*(1.-.703*t*t*t);
       const w=radius*envelope*(1.033+.113*roll);
       const lean=radius*t*t*.064;
       const cx=x+sin(turn)*lean,cz=z+cos(turn)*lean;
       for(let k=0;k<3;k++){
          const side=k===0?0:k===1?1:-1;
          const pick=k===0?roll:random(),seed=random();
          const angle=a+side*(.47+.35*pick);
          const u=sin(angle),v=cos(angle),yaw=angle+side*(.468+.306*seed);
          const lateral=k!==0;
          const width=w*(lateral?.752:.961);
          const reach=w*(lateral?.269:.238)*(1.-.84*t*t);
          const length=h*(lateral?.181-.062*t:.231-.098*t)*(.902+.176*seed);
          const offset=w*(lateral?.33:.284)*(1.-.67*t*t*t*t);
          const rise=max(.062+.5*length/h,level+(lateral?(pick-.59)*.077-.026*t*t:0));
          const kind=16+((j+k)%2);
          const open=(lateral?1.:.896)*(.916+.177*pick);
          // The flower channel holds the outward direction and height
          // here. The conifer cutouts carry no petal coverage.
          layers.push(cx+u*offset,y+h*rise,cz+v*offset,
            width*cos(yaw),0,-width*sin(yaw),u*reach,length,v*reach,
            col[0]*.73+.071,green,col[2]*.776+.024,
            u,level,v,kind,seed,open);
       }
    }
 }
 function finish(bounds=null){
   const result=[];
   if(bark.count())result.push(bark.finish({bounds}));
   if(layers.length)result.push({key:'garden',vertices:new Float32Array(layers),layout:[3,3,3,3,3,3],instances:layers.length/18,bounds});
   return result;
 }
 return {tree,crown,tuft,shrub,spire,sprite,petals,green,olive,pine,finish};
}
const plantVS=`layout(location=0) in vec3 center;
layout(location=1) in vec3 branch;
layout(location=2) in vec3 stalk;
layout(location=3) in vec3 color;
layout(location=4) in vec3 flower;
layout(location=5) in vec3 info;
out vec3 world,C,F;
out vec4 localInfo;
out vec2 tex;
void main(){
 int k=int(info.x);
 vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));
 vec3 r=branch*(q.x-.5)+stalk*(q.y-.5);
 localInfo=vec4(q.y,info.z,info.x,info.y);
 if(k>=16){
    vec3 outside=vec3(flower.x,0.,flower.z);
    // Fold the spray along its diagonal, with sun on the outward tips.
    r-=outside*(length(branch)*.122*abs(q.x+q.y-1.));
    vec3 normal=normalize(outside+vec3(0.,.124+.417*q.y,0.)+normalize(branch)*(.9*q.x-.45));
    localInfo.w=dot(normal,sun);
    localInfo.y*=.919+.155*flower.y;
 }
 float a=clock*.91+center.z*.62+info.y*11.;
 float gust=(sin(a)+.57*cos(clock*1.55+info.y*8.6+center.x*.29));
 float progress=(k==4||k==5)?1.-q.y:q.y;
 float wind=length(stalk)*progress*progress*.0174;
 world=center+r+vec3(.84,.048,-.51)*gust*wind;
 gl_Position=projectPoint(world);
 if(!shadowMode&&atlas.z==0.&&distance(eye,center)>(k>=8&&k<14?421.:1190.))gl_Position=vec4(2.,2.,2.,1.);
 if(shadowMode&&distance(lightBox.xyz,center)>lightBox.w*2.21+84.)gl_Position=vec4(2.,2.,2.,1.);
 vec2 uv=vec2(info.y>.47?q.x:1.-q.x,1.-q.y);
 if(k>=16){
    // Sample the dense evergreen branches above the bare lower stem.
    vec2 cell=k==16?vec2(0.):vec2(1.);
    tex=(cell+mix(vec2(.105,.008),vec2(.889,.847),uv))*vec2(.25,.5);
 }else tex=.25*(vec2(k%4,k/4)+mix(vec2(.011),vec2(.989),uv));
 C=color;F=flower;
}`;
const plantFS=`in vec3 world,C,F;
in vec4 localInfo;
in vec2 tex;
out vec4 result;
void main(){
 vec4 l=localInfo.z>15.5?texture(crownsTex,tex,-.43):texture(botanyTex,tex,-.62);
 if(l.a<.355)discard;
 float value=clamp(l.r/l.a,.04,1.);
 vec3 tint=mix(vec3(.234,.146,.078),mix(C,F,clamp(l.b/l.a,0.,1.)),clamp(l.g/l.a,0.,1.));
 vec3 v=normalize(eye-world);
 float low=localInfo.z>=8.?1.:0.;
 float sh=.22+.78*occlusion(world,.416);
 float trans=pow(max(0.,dot(-v,sun)),3.);
 if(localInfo.z>15.5){
    // Tufts receive cool sky light lower down and warm, translucent
    // highlights where the needles catch the sun high on a branch.
    value=.18+.712*value;
    float side=smoothstep(-.418,.838,localInfo.w);
    float tips=smoothstep(.18,.888,localInfo.x);
    float open=localInfo.y*(.741+.367*tips);
    float mottling=(.486+.921*value)*(.827+.173*smoothstep(.35,.83,l.a));
    vec3 needle=mix(C,C*vec3(1.237,1.113,.868),tips);
    vec3 sky=vec3(.547,.672,.774)*(.673+.326*open);
    vec3 direct=warmSun*sh*(.298+1.11*side+.331*trans)*(.211+1.13*value*value);
    vec3 col=needle*mottling*(sky+direct)*open;
    col+=warmSun*sh*open*smoothstep(.549,.832,value)*(.015+.045*side+.084*trans);
    result=vec4(haze(col,world),1.);return;
 }
 float bright=value*value*localInfo.y*.86;
 float edge=clamp(localInfo.x*1.29,0.,1.);
 float shadow=mix(.73,.47,low)+.29*edge;
 float bounce=.469+.6*bright;
 vec3 ambient=vec3(.654,.749,.817)*bounce*shadow;
 vec3 light=vec3(1.32,1.064,.668)*(.43+.24*trans+.41*edge)*bright*sh*1.41;
 vec3 col=tint*(ambient+light)*(.46+.55*localInfo.y);
 float fringe=smoothstep(.197,.746,trans)*sh;
 float tip=smoothstep(.2,.883,localInfo.x)*.52+.67;
 col+=vec3(.29,.142,.067)*trans*sh*bright;
 col+=tint*vec3(1.37,1.116,.437)*fringe*bright*.84*tip;
 if(localInfo.z==4.||localInfo.z==5.)col*=vec3(1.248,1.117,.846);
 result=vec4(haze(col,world),1.);
}`;
const plantDepth=`in vec2 tex;
in vec4 localInfo;
void main(){
 float cover=localInfo.z>15.5?texture(crownsTex,tex).a:texture(botanyTex,tex).a;
 if(cover<.44)discard;
}`;
W.register('garden',plantVS,plantFS);
W.register('gardenShadow',plantVS,plantDepth);
W.garden=garden;
})();
(() => {
const W=EV.world;
W.riverGarden=(field,bank)=>{
 const garden=W.garden(field),lite=field.n===513;
 const {tuft,shrub,petals,olive,green,tree}=garden;
 const rng=W.random(652658);
 const rnd=(a,b)=>a+(b-a)*rng();
 const {abs,min,max,sin,cos}=Math;
 const paint=i=>petals[(i+21)%7];
 for(const [x,z,s,c,w] of bank){
   const near=abs(x)<198&&abs(z-540)<191;
   const selected=near||Math.hypot(x-1131,z-181)<185||Math.hypot(x-244,z+755)<184;
   if(!selected&&rng()>.31)continue;
   const off=rnd(0,7);
   const amount=near?(lite?12:28):selected?7:3;
   for(let j=0;j<amount;j++){
     const p=off+rnd(-2.91,3.19),d=rnd(-5,5);
     const px=x+s*p+c*d,pz=z+c*p-s*d;
     const y=field.height(px,pz);
     if(y<w-.24||y<w+.41&&field.top(px,pz)-y>.24)continue;
     if(px>1206.1&&px<1232&&abs(pz-170)<8.67)continue;
     const flower=near&&p>3&&sin(px*.5+pz*.14)>.35;
     const type=flower?10+(j%4):p<1?9:8;
     const color=W.shade(olive,rnd(.56,1.36));
     // Low, individually modeled grasses take over along the Fetch lens.
     // A metre-high crossed card here can intersect the close camera.
     const clear=near&&abs(px-139.25)<2.35&&Math.hypot(px-139.25,pz-557.29)<2.35;
     tuft(px,y,pz,rnd(.29,1.52)*(flower?1.26:1),type,color,flower?paint(Math.floor(pz*.133+px*.111+200)):paint(3),clear);
     if(j===0&&p>=1.28)shrub(px,y-.21,pz,rnd(1.8,4.5),rnd(1.12,2.32),green,flower?paint(1):null);
   }
 }
 const groves=[
   [35,490,13.57],[58,486,17.87],[66,484,11.699],[86,482,14.628],
   [46,564,6.943],[67,552,8.1],[-54,525,12.65],[-77,552,8.451],[-31,597,9.4],
   [34.13,562,4.274],[58,555,13],[76,552,8],[25,490,10.5],[50,485,15.1],[73,482,12.9],
   [-41,609,17],[-69,570,11],[-22,502,12],[-56,524,14],[-94,658,11],
   [1118,112,13],[1147,110,19],[1157,262,18],[1134,307,16],[1064,357,16],
   [73,700,14],[126,751,19],[182,684,17],
   [144,530,12.44],[139,533,9.73],[126,534,8.161],[167,526,7.153],
   [164,479,8.895],[139,482,10.113],[127,483,7.443],[213,513,11.171]
 ];
 for(const [x,z,h] of groves){
   if(field.top(x,z)-field.height(x,z)<.28)tree(x,z,h);
 }
 for(const [x,z,h] of [[17.3,605.5,8.7],[40,574,6.13],[54,567,7.7],[25,480,8.8],[43,469,12.6],[62,481,6.4],[-24,482,9.5],[-26,595,12.6],[1117,121,12],[1182,229,11],[1168,202,9.7],[1182,133,11.2]]){
   if(field.top(x,z)-field.height(x,z)<.1)tree(x,z,h,'cherry');
 }
 for(const sign of [1,-1]){
   for(let i=0;i<11;i++){
     const x=rnd(13,91),z=532-x*.19+sign*rnd(61,108),h=rnd(8,19);
     if(field.top(x,z)===field.height(x,z))tree(x,z,h,'oak');
   }
   // Flowering drifts around the newels, broken by low box hedges.
   for(let i=0;i<(lite?240:476);i++){
     const x=rnd(-29,79),z=538-.17*x+sign*rnd(36,57);
     if(abs(x)<9)continue;
     const y=field.height(x,z);
     if(y<field.top(x,z))continue;
     const hue=paint(Math.floor(180+x*.087+z*.153));
     if(i%4===0)shrub(x,y-.22,z,rnd(1,4.23),rnd(.82,2.3),green,i%3?hue:null);
     else tuft(x,y,z,rnd(.42,1.81),10+(i%4),olive,hue);
   }
 }
 // Lower branching trees keep the view open from the footpath.
 const pass=(x,z)=>abs(x)<12.4||z>592&&z<835&&abs(x-W.clamp((630-z)*.923,-120,0))<11.5;
 for(const [x,z] of [[-17.1,506],[-27.5,506],[-13,593],[15,601],[24.4,595],
    [29.7,483],[42.66,481],[35,591.5],[47,564],[72,475],[63,561],[-49,612],[-46,638]]){
    if(field.top(x,z)<=field.height(x,z)+.041&&!pass(x,z))tree(x,z,rnd(5.3,9.61),'cherry');
 }
 for(const side of [-1,1]){
    const near=side===-1?489:554;
    for(let i=0;i<(lite?51:89);i++){
       const x=rnd(12.6,96),z=near-(x-51)*.224+side*rnd(3.3,53.89);
       const y=field.height(x,z);
       if(y<field.top(x,z)||pass(x,z))continue;
       const h=rnd(4.1,13.7);
       if(i%6===1)garden.spire(x,y,z,side>0&&x<36.8&&z<596?min(h,3.65):h,.183);
       else if(i%4===1)tree(x,z,h*.84,'oak');
       else shrub(x,y-.294,z,rnd(2.271,7.2),h*.421,olive);
    }
    for(let i=0;i<(lite?417:852);i++){
       const x=rnd(-67.,78.);
       const bank=side>0?573.:511.;
       const z=bank-x*.397+side*rnd(.213,33.761);
       const y=field.height(x,z);
       if(y<field.top(x,z)||pass(x,z))continue;
       const color=W.shade(green,rnd(.65,1.391));
       const bloom=sin(.288*x+.366*z)+cos(.146*z-.194*x);
       const hue=paint(Math.floor(196+x*.131+z*.266));
       if(i%7===3)shrub(x,y-.136,z,rnd(1.449,4.67),rnd(.638,2.06),color,bloom>.18?hue:null);
       else tuft(x,y,z,rnd(.616,1.877),bloom>.27?10+i%4:8,color,hue);
    }
 }
 // A seasonal border frames the approach. Place it from the bank, so it
 // stays on land in both terrain grids. The central crossing is unobstructed.
 const bounds=[0,64,536,131];
 const blossoms=W.craft(),distantPetals=W.craft();
 for(let k=0;k<(lite?13:27);k++){
    const a=k*2.39996,r=rnd(.079,.943);
    const x=r*sin(a),z=r*cos(a),y=rnd(-.32,.56);
    const c=W.shade(k%3===2?[1.,.534,.557,.4]:[1.,.783,.828,.4],rnd(.718,1.136));
    const size=rnd(.044,.163);
    // A tiny four-petal blossom shares one flared quad at distance.
    const w=size*.734;
    distantPetals.quad([x-w,y,z-w],[x-w,y+.43*w,z+w],[x+w,y,z+w],[x+w,y+.43*w,z-w],c,W.unit([sin(a),.534,cos(a)]));
    for(let j=0;j<4;j++){
       const q=a+1.571*j;
       const pos=(s,h,d)=>[x+size*(s*cos(q)+d*sin(q)),y+size*h,z+size*(d*cos(q)-s*sin(q))];
       blossoms.quad(pos(-.124,-.32,0),pos(-.596,.391,.912),pos(.464,.693,.924),pos(.214,.04,0),c,W.unit([sin(q),.493,cos(q)]));
    }
 }
 const arbor=W.arbor(lite,bounds);
 const petals3=W.repeats(blossoms,bounds,'arbor');
 let count=0;
 const tips={bud(p,size){
    if(count++%(lite?8:5)===0)arbor.bud(p,size*.731);
    const q=rnd(-3.14,3.14);
    for(let j=0;j<(lite?2:4);j++){
      const a=q+j*2.4;
      const u=Math.max(1.042,size);
      const h=rnd(.033,.319)*u;
      petals3.add(p[0]+h*sin(a),p[1]+u*rnd(-.156,.262),p[2]+h*cos(a),a,rnd(.223,.38)*u,rnd(.755,1.283));
    }
 }};
 const flowerBank=[
    [14.41,488,9.43],[17.63,474.57,11.23],[22.85,492.38,7.26],[30.51,489.39,10.27],
    [33.194,482.735,12.021],[39.236,485.123,6.246],[40.32,476.817,9.518],
    [14.35,578.38,3.47],[16.12,583.7,3.61],[33.762,562.65,6.611],
    [-17.28,484.17,11.71],[-21.23,497.46,9.26],[-21.04,597.16,8.21]
 ];
 for(const [x,z,h] of flowerBank){
    if(field.top(x,z)-field.height(x,z)>.16||pass(x,z))continue;
    tree(x,z,h,'cherry',field.height(x,z),[.347,.294,.127],tips);
 }
 for(const [x,z,h] of [[-28.13,490.83,16.1],[-42.337,488.022,13.96],[-31.83,509.886,19.638],[-43.199,635.05,14.71],[40.397,578.34,9.91],[-41.63,617.447,12.91]]){
    if(field.top(x,z)-field.height(x,z)<.26&&!pass(x,z))tree(x,z,h,'willow');
 }
 // Scale down the blossom nearest the north shore so the small
 // abutment windows stay open when looking along the river.
 for(const [x,z,h,flower] of [[17.341,493.713,5.194,1],[22.74,494.5,3.74,1],[28.294,491.13,6.98,1],
    [51.76,564.917,10.644,0],[54.62,565.,11.841,0],[28.1,560.92,3.441,1],
    [-58.737,617.418,16.234,0],[-75.176,493.37,17.172,0],[-86.679,503.531,16.887,0]]){
    const y=field.height(x,z);
    if(field.top(x,z)>y+.03||pass(x,z))continue;
    tree(x,z,h,flower?'cherry':'willow',y,flower?[.694,.561,.345]:[.379,.450,.143],flower?tips:null);
 }
 // Reflections of low boughs at the two bends. Leave the road and
 // the openings in the abutments clear from water level.
 for(const [x,z,h,flower] of [[55.78,556.06,10.77,0],[47.993,556.071,4.159,1],[44.27,560.37,6.24,1],
    [18.25,496.201,4.027,1],[26.862,495.617,5.217,1],[31.117,491.784,9.253,1],
    [-30.41,590.43,14.55,0],[-46.113,606.883,12.41,0],[-17.407,588.319,8.679,1]]){
    const y=field.height(x,z);
    if(field.top(x,z)>y+.02||pass(x,z))continue;
    tree(x,z,h,flower?'cherry':'willow',y,flower?[.719,.573,.451]:[.399,.471,.142],flower?tips:null);
 }
 // Low bands of azalea, bankside grasses and willowherb break up
 // the large areas of stone. Do not place them over open water.
 for(const [x,z,s,hue] of [[14.59,498.7,4.1,4],[16.472,495.23,4.63,1],[19.736,497.4,4.41,5],
    [21.316,494.6,5.14,2],[26.145,493.7,4.117,1],[28.63,493.14,4.372,6],
    [13.73,572.3,4.163,0],[16.361,569.61,3.687,1],[22.91,564.23,4.196,4],
    [26.161,564.643,5.021,1],[31.713,562.71,4.26,0],[38.271,560.17,4.492,6],
    [45.17,554.074,3.375,5],[48.131,553.572,3.427,1],[53.27,553.113,4.713,4]]){
   for(let i=0;i<(lite?18:36);i++){
     const t=2.39996*i,d=rnd(.27,.84)*s;
     const a=x+d*sin(t),b=z+.824*d*cos(t),y=field.height(a,b);
     if(field.top(a,b)>y)continue;
     const f=paint(hue);
     if(i<5)shrub(a,y-.38,b,rnd(.57,.97)*s,rnd(.317,.694)*s,green,i===3?null:f,8);
     else tuft(a,y-.07,b,rnd(1.,2.231),10+(i%4),W.shade(green,rnd(.697,1.075)),W.shade(f,rnd(.967,1.573)));
   }
 }
 const {vertices:shape,indices}=distantPetals.finish();
 return [...garden.finish(),{...petals3.finish(),detailLevels:[{shape,indices,distance:89}]},...arbor.finish()];

};
})();
