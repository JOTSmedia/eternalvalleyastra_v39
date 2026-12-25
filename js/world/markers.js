'use strict';
(() => {
const W=EV.world;
const {PI,sin,cos,min,max,abs,pow}=Math;
const {span,TAU,shade}=W;
const {at,bounds}=W.exhibit;
const granite=[.271,.326,.344,40],cream=[.959,.936,.881,41],
 rose=[.946,.795,.716,41],metal=[.738,.449,.221,42],
 shadow=[.114,.131,.128,40],brass=[.986,.761,.384,42];
const surface=`in vec3 world,N;
in vec4 pigment;
out vec4 result;
void main(){
 vec3 v=normalize(eye-world),n=normalize(N);
 if(dot(n,v)<0.)n=-n;
 vec3 q=abs(n),p=world;
 vec2 st=q.y>.68?p.xz:vec2(q.z>q.x?p.x:p.z,p.y);
 vec3 fleck=texture(rockTex,st*1.22).rgb;
 float grain=texture(soilTex,st*3.034).r;
 float hazeVein=texture(soilTex,st*.416).r;
 vec3 detail=texture(stoneNormalTex,st*1.341).xyz-.5;
 float stone=pigment.a;
 float sh=occlusion(world,.009);
 float spec=.42;
 vec3 a=pigment.rgb;
 if(stone<40.5){
    a*=.261+1.138*fleck+.149*grain;
    a+=vec3(.192,.175,.161)*smoothstep(.691,.821,fleck.r*.661+grain*.539);
    n=normalize(n+detail*.119);
 }else if(stone<41.5){
    vec2 uv=st*vec2(.251,.533);
    float vein=texture(rockTex,uv+.061*grain).g;
    float deep=.139*(1.-smoothstep(.002,.048,abs(vein-.624)));
    a*=.882+.23*hazeVein+.139*(grain-.5)-deep;
    n=normalize(n+.057*detail);
    spec=.331;
 }else{
    float bronze=smoothstep(.227,.694,hazeVein*.72+fleck.b*.29);
    a=mix(a,vec3(.216,.326,.268),bronze*.219);
    a*=.86+.339*grain;
    n=normalize(n+.103*detail);
    spec=.981;
 }
 vec3 r=reflect(-v,n);
 vec3 env=mix(vec3(.168,.204,.151),sky(r),smoothstep(-.123,.294,r.y));
 float rim=pow(1.-clamp(dot(v,n),0.,1.),4.);
 float light=pow(max(dot(v,reflect(-sun,n)),0.),59.);
 vec3 c=lightSurface(world,n,a,sh,.92);
 c+=a*vec3(.148,.117,.089);
 c=mix(c,env*(stone<41.5?vec3(1.):a),spec*(.131+.55*rim));
 c+=warmSun*light*sh*spec;
 result=vec4(haze(c,world),1.);
}`;
W.register('hewn',W.craftVertex,surface);
W.register('hewnShadow',W.craftVertex,'void main(){}');

// Recessed lettering is deliberately absent. This is an anonymous display
// with a cast paw and leaves, and never reads names or private photographs.
function paw(m,p,size,c){
 for(const s of [-1,1]){
   m.ball(...p(.134*s*size,0,0),.193*size,.192*size,.047*size,c,14,8);
   m.ball(...p(.323*s*size,.297*size,0),.098*size,.137*size,.038*size,c,12,8);
   m.ball(...p(.122*s*size,.437*size,0),.105*size,.149*size,.038*size,c,12,8);
 }
 m.ball(...p(0,.082*size,0),.237*size,.174*size,.051*size,c,15,9);
}
function monument(id,lite){
 const heart=id==='it_headstone_heart',tower=id==='it_obelisk',plaque=id==='it_plaque_bronze';
 const puppy=id==='it_statue_dog',cat=id==='it_statue_cat';
 const m=W.craft();
 const {box,rod,ball,quad,tube,tri,disc,lathe}=m;
 const tint=heart?rose:tower?cream:granite;
 const cuts=[[0,1.692,.146,1.096],[.148,1.546,.083,.932],[.231,1.469,.043,.872],[.274,1.363,.183,.761]];
 for(const [h,w,r,d] of cuts)box(...at(0,h,-.202),w,r,d,h===.231?metal:tint);
 if(tower){
    const corner=(i,w,h)=>at(cos(PI*.25+i*PI*.5)*w,h,-.202+sin(PI*.25+i*PI*.5)*w);
    box(...at(0,.453,-.202),.889,.192,.883,cream);
    box(...at(0,.647,-.202),.815,.044,.792,metal);
    for(let i=0;i<4;i++){
       quad(corner(i,.512,.69),corner(i+1,.512,.69),corner(i+1,.304,2.452),corner(i,.304,2.452),cream);
       tri(corner(i,.304,2.452),corner(i+1,.304,2.452),at(0,2.833,-.202),metal);
    }
    paw(m,(u,v,d)=>at(u,1.392+v,.119+d-.084*v),.447,metal);
 }else if(plaque){
    box(...at(0,.453,-.202),1.332,.815,.414,granite);
    box(...at(0,.502,.009),1.22,.68,.039,metal);
    for(const side of [-1,1]){
       box(...at(side*.574,.533,.031),.027,.627,.028,brass);
       box(...at(0,.821+side*.303,.032),1.122,.026,.027,brass);
       for(const k of [-1,1])ball(...at(.528*side,.852+k*.235,.039),.038,.038,.029,brass,9,6);
    }
    paw(m,(x,y,z)=>at(x,.756+y,.054+z),.524,brass);
 }else if(puppy||cat){
    box(...at(0,.439,-.202),1.414,.093,1.142,granite);
    if(cat)sleeping(m);
 }else{
    const outline=heart?span(84,t=>{
       const q=t*TAU;
       return [.731*pow(sin(q),3),1.181+.041*(13*cos(q)-5*cos(2*q)-2*cos(3*q)-cos(4*q))];
    }):[[-.602,.412],[.602,.412],[.602,1.434],...span(48,t=>[.602*cos(PI*t),1.447+.417*sin(PI*t)]),[-.602,.412]];
    const contour=(i,f,z)=>at(outline[i][0]*f,1.103+(outline[i][1]-1.103)*f,z);
    const layers=[[-.423,.909],[-.393,.966],[-.344,1.],[-.074,1.],[-.042,.983],[-.006,.931]];
    for(let i=0;i<outline.length-1;i++){
       const face=(z,f)=>tri(...[contour(i,f,z),contour(i+1,f,z),at(0,1.103,z),tint]);
       face(-.423,.909);face(-.006,.931);
       for(let j=1;j<layers.length;j++){
          const [z0,k0]=layers[j-1],[z1,k1]=layers[j];
          quad(contour(i,k0,z0),contour(i+1,k0,z0),contour(i+1,k1,z1),contour(i,k1,z1),j===4?metal:tint);
       }
    }
    tube(outline.map((p,i)=>contour(i,.845,.003)),.013,metal,7);
    paw(m,(u,h,d)=>at(u,h+1.108,d+.002),heart?.539:.631,heart?metal:brass);
    for(const side of [-1,1]){
       const p=t=>at(side*(.117+t*.319),.721+t*t*.321,.013);
       tube(span(12,p),.009,metal,6);
       for(let k=1;k<=6;k++){
          const q=p(k/7);
          const r=side*(k%2?.052:-.027);
          tube([q,W.ray(q,[r,.044,0],.75),W.ray(q,[r*2.2,.084,0],.839)],[.011,.026,.002],brass,7);
       }
    }
 }
 const batch=m.finish({key:'hewn',bounds});
 return puppy?[batch,dog(lite)]:[batch];
}
function dog(lite){
 const mesh=W.guardianSculpture(lite);
 const a=.75*PI-.856,u=cos(a),v=sin(a);
 const data=mesh.vertices;
 const scale=.099;
 for(let j=0;j<data.length;j+=10){
    const x=data[j]-1010,z=data[j+2]-1360;
    const p=at((x*u+z*v)*scale,(data[j+1]-35.62)*scale+.531,(z*u-x*v)*scale-.21);
    const nx=data[j+3],nz=data[j+5];
    data.set(p,j);
    data[j+3]=nx*u+nz*v;data[j+5]=nz*u-nx*v;
    const tint=data[j+9]===0?.88+.12*Math.min(1,Math.abs(data[j+6])*.57):.627;
    data.set(shade(metal,tint),j+6);
 }
 return {...mesh,key:'hewn',detail:null,bounds};
}
function sleeping(m){
 const {ball,tube,tri}=m;
 const p=(x,h,z)=>at(x,.536+h,z-.216);
 const antique=shade(metal,.796);
 ball(...p(.041,.22,-.083),.653,.338,.444,metal,30,17);
 ball(...p(.396,.193,-.024),.288,.279,.329,metal,21,12);
 for(const s of [-1,1]){
    ball(...p(-.263,.069,.258+s*.059),.254,.082,.097,metal,18,9);
 }
 ball(...p(-.379,.267,.209),.26,.209,.212,metal,24,14);
 for(const s of [-1,1]){
    const e=(x,y,z)=>p(-.379+s*x,.267+y,.209+z);
    const a=e(.123,.081,.154),b=e(.253,.041,.027),c=e(.138,.112,-.074),d=e(.244,.294,.096);
    tri(a,b,d,antique);tri(b,c,d,metal);tri(c,a,d,metal);
    tube([a,d,b],.021,metal,8);
    tube(span(10,t=>e(.045+.108*t,.008-.031*sin(t*PI),.218-.043*t)),.009,shadow,7);
    ball(...e(.042,-.056,.19),.069,.043,.059,metal,9,7);
 }
 ball(...p(-.379,.225,.454),.043,.022,.018,antique,11,7);
 const tail=W.path([[.327,.29,-.291],[.594,.198,-.17],[.645,.133,.143],[.423,.112,.368],[.167,.128,.459],[.033,.164,.413],[-.142,.173,.418]],6);
 tube(tail.map(q=>p(...q)),t=>.088+.03*cos(t*3.18),metal,15,true);
 ball(...p(...tail.at(-1)),.064,.061,.068,metal,11,7);
}
W.exhibit.monument=monument;
})();
