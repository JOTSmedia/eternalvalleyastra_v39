'use strict';
(() => {
const W=EV.world,{PI,cos,sin,max,min,abs,pow,sqrt}=Math;
const {TAU,shade,span,lerp}=W;
const x0=1250,z0=170,y0=70.178;
const cocoa=[.338,.205,.141,25],cedar=[.548,.349,.206,25],old=[.452,.27,.159,25],base=[.182,.116,.088,25];
const gold=[.996,.657,.198,27],brass=[.639,.374,.099,27],polish=[.918,.531,.141,27];
const white=[.941,.853,.721,0],lamp=[1.,.785,.468,9],shoji=[.968,.851,.683,28],tatami=[.819,.684,.516,29],cloth=[.157,.161,.161,30];
const bounds=[x0,77,z0,36];
// A small sculpted image in the wall niche, seated on a bronze lotus.
function lotus(m,x,y,z){
 const {tube,rod,ball,lathe,loop}=m;
 const {p}=W.architecture(m).plane(x,y,z,PI);
 const orb=(u,v,d,a,b,c,mat,n=12)=>ball(...p(u,v,d),a,b,c,mat,n);
 function cup(h,shape,c=gold,n=22,w=1,d=1){
    lathe(x,y+h,z,shape,c,n,w,d);
 }
 cup(0,[[0,2.461],[.306,2.503],[.462,2.283,gold],[.602,2.055],[.791,2.375],[.963,2.48,brass],[1.145,2.313],[1.187,0]],brass,24,1,.79);
 for(let j=0;j<22;j++){
    const a=j*TAU/22;
    const pt=(q,r,h)=>p(r*sin(a+q),.717+h,.841*r*cos(a+q));
    ball(...pt(0,2.001,.566),.419,.474,.413,polish,9,5);
    tube([pt(-.149,1.954,.571),pt(0,2.486,.892),pt(.149,1.954,.571)],.056,gold,5);
    m.tri(pt(-.15,1.98,.59),pt(0,2.44,1.056),pt(.15,1.98,.59),gold);
 }
 // Raised almond-shaped halo with an outer ring of small curling flames.
 const halo=(t,r)=>p(r*2.501*sin(t),3.867+r*3.438*cos(t)+.851*pow(max(0.,cos(t)),24.),-1.194);
 for(const q of [.89,.998,1.061])tube(span(50,t=>halo(t*TAU,q)),.066,q===.89?brass:gold,7);
 for(let j=0;j<44;j++){
   const a=j*TAU/44;
   const f=(q,r,h=0)=>{const pt=halo(a+q,r);pt[2]-=h;return pt};
   tube([f(-.072,.938),f(-.041,1.084),f(.041,1.136,.096),f(.064,1.)],.063,polish,6);
   if(j%2===1)ball(...f(0,1.007),.109,.179,.106,gold,8,4);
 }
 for(const r of [1.402,1.536])tube(span(40,t=>p(r*sin(TAU*t),5.858+r*cos(TAU*t),-.848)),.067,polish,6);
 // Gently draped robe, lap, crossed knees and cupped hands.
 orb(0,1.874,.097,2.458,.634,1.389,polish,20);
 cup(1.853,[[0,1.403],[.327,1.365],[.692,1.047],[.917,.964],[1.727,1.118],
    [2.119,1.237],[2.384,1.144],[2.583,.854],[2.747,.39],[3.141,.367]],gold,25,1,.748);
 for(const s of [-1,1]){
    orb(s*1.692,2.148,.464,.779,.569,.879,gold,16);
    const lap=W.path([p(s*1.947,2.23,.69),p(s*1.427,2.263,.944),p(s*.687,2.074,1.314),p(-s*.607,2.191,.871)],4);
    tube(lap,t=>.372-.184*t,polish,9);
    const elbow=p(s*1.246,3.031,.069),wrist=p(s*.453,2.775,.864);
    const arm=W.path([p(s*.884,4.244,0),p(s*1.237,3.887,.041),elbow,p(s*1.129,2.673,.314),wrist],4);
    tube(arm,t=>.363-.164*t,gold,11);
    orb(.253*s,2.825+s*.058,.979,.419,.143,.211,polish);
    for(let i=0;i<4;i++)orb(.179*s,2.887-i*.047+s*.051,1.064+i*.016,.242,.038,.082,gold,8);
    tube([p(s*.439,2.848,1.012),p(s*.283,3.048,1.061),p(s*.073,3.121,1.085)],.073,gold,7);
    for(let j=0;j<5;j++){
       const a2=span(12,t=>p(s*(.293+t*1.778),1.891-j*.11+.151*cos(t*TAU),1.361-.461*t+.033*j));
       tube(a2,.047,j%3?polish:brass,5);
    }
 }
 for(let j=0;j<8;j++){
    const robe=span(15,t=>p(.818-1.85*t,4.52-t*1.361-.117*j,.537+.349*sin(PI*t)-.061*t));
    tube(robe,.046,j%2?gold:polish,5);
 }
 // Smooth gilded face, closed eyes, elongated lobes and patinated curls.
 orb(0,5.316,.032,.718,.949,.701,gold,23);
 orb(0,5.018,.18,.61,.689,.558,gold,19);
 for(const s of [-1,1]){
    orb(.724*s,5.074,.044,.169,.462,.174,polish);
    orb(.239*s,5.311,.676,.191,.089,.065,polish,12);
    tube(span(8,t=>p(s*(.097+t*.321),5.243+.063*t-.032*sin(t*PI),.732-.063*t)),.018,brass,5);
    tube(span(8,t=>p(s*(.078+t*.414),5.431+.062*sin(t*PI),.708-.163*t*t)),.028,brass,6);
 }
 orb(0,5.205,.732,.101,.251,.097,gold);
 orb(0,5.029,.761,.135,.082,.112,polish);
 tube(span(9,t=>p((t-.5)*.392,4.817-.039*sin(PI*t),.729-.037*cos(t*TAU))),.031,brass,6);
 orb(0,5.565,.728,.051,.046,.034,white);
 const hair=[.206,.128,.079,25];
 orb(0,5.844,-.077,.757,.534,.757,hair,15);
 orb(0,6.371,-.094,.371,.367,.377,hair);
 for(let k=0;k<6;k++){
    for(let j=0;j<19;j++){
       const t=(j+k*.5)*TAU/19,r=.743-.018*k*k;
       orb(sin(t)*r,5.821+.112*k-.159*pow(sin(t),2),cos(t)*r-.015,.123,.123,.113,k%2?hair:shade(hair,1.22),6);
    }
 }
 orb(0,6.739,-.078,.114,.126,.122,gold);
}

function altar(m){
 const {box,lathe,ball,rod,loop,tube}=m;
 const site=W.architecture(m).plane(1251.742,y0,186.844,PI);
 const {p}=site;
 const rand=W.random(7123);
 site.box(0,.01,-1.741,14.111,11.632,.667,white);
 site.box(0,0,.247,14.53,.569,5.316,old);
 site.box(0,.546,.257,14.674,.138,5.588,cedar);
 site.box(0,.632,.503,8.121,1.207,4.145,cocoa);
 site.box(0,1.827,.511,8.372,.262,4.292,cedar);
 site.box(0,1.971,.548,8.489,.106,4.338,polish);
 site.box(0,10.648,.176,15.443,.749,5.817,cedar);
 for(const s of [-1,1]){
    const u=s*6.262;
    site.box(u,.227,.122,.56,11.493,5.077,woodTone(.821));
    site.box(u,.421,2.878,.937,11.317,1.127,cedar);
    const screen=s*10.232;
    site.box(screen,0,-.926,7.876,10.967,.314,white);
    site.box(screen,.536,.487,6.973,1.276,3.289,cocoa);
    site.box(screen,1.719,.544,7.178,.296,3.349,old);
    for(const f of [-1,1]){
       site.box(screen+f*1.657,.824,2.136,3.139,.751,.127,clayTone(.937));
       ball(...p(screen+f*.468,1.214,2.246),.093,.093,.073,base,9);
    }
    const x=s*4.627;
    lathe(...p(x,2.02,1.171),[[0,.759],[.178,.822],[.316,.527],[.464,.362],[.579,.516],
       [.687,.276],[1.751,.163],[1.964,.399],[2.121,.634],[2.323,.669]],brass,12);
    lathe(...p(x,4.283,1.171),[[0,.729],[.166,.776],[.332,.682],[1.493,.68,lamp],[1.718,.71],[1.882,.977],[2.264,.411],[2.438,.155],[2.771,.036]],brass,8);
    for(let i=0;i<6;i++){
       const t=i*TAU/6,u=x+.627*cos(t),v=1.171+.627*sin(t);
       rod(p(u,4.498,v),p(u,6.009,v),.068,brass,6);
    }
    const v=s*4.941;
    site.box(v,.369,4.191,1.106,.388,1.117,base);
    site.box(v,1.271,4.191,1.377,1.864,1.336,lamp);
    for(const i of [-1,1])for(const j of [-1,1])site.box(v+i*.652,.209,4.191+j*.639,.104,3.293,.102,cocoa);
    for(const h of [1.217,3.085])site.box(v,h,4.191,1.417,.144,1.426,base);
    // Cut branches in the side vase.
    lathe(...p(screen,2.03,.952),[[0,.413],[.331,.623],[.74,.469],[1.031,.331],[1.171,.382]],base,11);
    for(let j=0;j<13;j++){
       const r=rand()*1.572;
       const u=screen+r*sin(j*2.376),v=.976+r*cos(j*2.376);
       const b=p(u,4.31+rand()*1.256,v);
       tube([p(screen,2.438,.952),p(screen+(u-screen)*.514,3.819,.961),b],[.055,.029,.02],[.19,.303,.142,7],5);
       ball(...b,.303,.242,.267,j%2?[.899,.482,.442,0]:white,7,4);
    }
 }
 function woodTone(v){return shade(cedar,v)}
 function clayTone(v){return shade(white,v)}
 site.box(0,.862,5.187,6.937,.187,1.773,cocoa);
 site.box(0,1.049,5.187,6.98,.046,1.788,polish);
 for(const s of [-1,1]){
    for(const k of [-1,1])site.box(s*3.161,0,5.201+k*.59,.243,.893,.261,old);
    site.box(s*3.161,.165,5.18,.121,.149,1.371,brass);
    lathe(...p(2.083*s,1.084,5.21),[[0,.23],[.126,.22],[.231,.113],[.772,.087],[.836,.171],[1.02,.182]],brass,9);
    m.disc(...p(2.083*s,2.041,5.21),.117,.535,white,9);
    ball(...p(2.083*s,2.695,5.21),.074,.189,.058,lamp,8,4);
 }
 lathe(...p(0,1.089,5.24),[[0,.327],[.067,.393],[.236,.599],[.368,.608],[.381,.545],[.147,.496]],brass,11);
 lotus(m,...p(0,2.094,.074));
}
function cushion(){
 const m=W.craft(),{lathe,tube}=m;
 const at=(a,f,k)=>{
   const curve=v=>Math.sign(v)*pow(abs(v),.268);
   const u=curve(sin(a)),v=curve(cos(a));
   return [u*f*1.828,k+.031*cos(9.*a),v*f*1.49];
 };
 const profile=[[.7,.034],[.941,.059],[1.024,.189],[1.018,.319],[.89,.469],[.617,.502],[.0,.289]];
 let last;
 for(const [r,y] of profile){
    const first=m.count();
    for(let j=0;j<28;j++){
       const q=TAU*j/28;
       const point=at(q,r,y);
       const n=W.unit([sin(q),r<1.?2.43:.073,cos(q)]);
       m.vertex(point,n,shade(cloth,.917+.133*sin(17.43*q)));
    }
    if(last!=null)m.bridge(last,first,28);
    last=first;
 }
 tube(span(28,t=>at(t*TAU,1.009,.275)),.027,shade(cloth,1.47),5);
 lathe(0,.449,0,[[0,.858],[.067,.98],[.216,1.021],[.48,1.013],[.664,.871],[.698,.714],[.653,.438],[.64,0]],cloth,28);
 for(let j=0;j<32;j++){
    const a=j*TAU/32;
    tube([[sin(a)*.96,.516,cos(a)*.96],[sin(a)*1.022,.697,cos(a)*1.022],[sin(a)*.997,.967,cos(a)*.997],[sin(a)*.804,1.131,cos(a)*.804]],.013,shade(cloth,.481),5);
 }
 return m;
}
function brackets(){
 const m=W.craft(),{box,rod,tube}=m;
 for(const s of [-1,1]){
    for(let j=0;j<3;j++){
       const v=.231+j*.201,w=.49+.38*j;
       box(0,v,s*w,1.49+j*.26,.303,.617,old);
       box(0,v+.267,s*w,1.686+j*.42,.194,.621,cedar);
       box(0,v+.49,s*w,.699,.196,.679,cocoa);
    }
    box(0,1.261,s*1.669,1.133,.363,.736,old);
 }
 box(0,1.468,0,.593,.349,4.571,cedar);
 return m;
}

W.meditation=field=>{
 const m=W.craft(),{box,tube,lathe,rod,disc}=m;
 const pillows=W.repeats(cushion(),bounds);
 const carved=W.repeats(brackets(),bounds);
 const y=y0+.064;
 box(x0,y0-.021,z0,39.63,.086,39.657,tatami);
 for(let j=0;j<2;j++)for(let i=0;i<3;i++){
   pillows.add(1251.71+(i-1)*5.733,y,164.221+7.887*j,sin(j+i*23.6)*.063,1.,.871+.113*cos(i*6.682));
 }
 for(let j=-3;j<4;j++)box(1250+j*5.66,y,170.091,.116,.033,39.283,base);
 for(let j=-3;j<4;j++)box(1250,y,167.709+j*6.177,39.303,.034,.123,base);
 for(const u of [1230.986,1231.197,1231.436])box(u,y,170,.087,.051,38.572,base);
 for(const s of [-1,1]){
   const z=z0+s*18.937;
   box(x0,y0,z,39.707,12.239,.41,white);
   box(x0,y0+1.106,z-s*.286,39.711,.339,.247,cocoa);
   for(let i=-2;i<=2;i++)box(x0+i*7.241,y0,z-s*.31,.471,11.371,.463,old);
   for(const h of [8.676,10.841])box(x0,y0+h,z-s*.317,39.727,.831,.443,cocoa);
 }
 // Lower light through translucent shoji along the long eastern wall.
 box(1268.94,y+.157,z0,.113,10.54,38.311,shoji);
 for(let j=-20;j<=20;j++){
    const r=j%4===0?.323:.096;
    box(1268.802,y,z0+.942*j,r,10.87,r,old);
 }
 for(let j=0;j<10;j++)box(1268.781,y+1.034*j,z0,.113,.094,37.701,old);
 for(const x of [1231.28,1242.191,1261.243,1268.306]){
   for(const z of [154.748,180.368]){
      lathe(x,y,z,[[0,.995],[.477,.942],[.613,.817],[.736,.862],[.853,.756],[8.433,.691],[8.681,.789],[9.24,.834]],cedar,17);
      carved.add(x,y+8.876,z,0,1.212);
   }
   box(x,y+9.211,170.172,1.244,1.23,37.132,cedar);
 }
 for(const z of [155.017,166.723,180.328]){
    box(x0,y+10.207,z,38.987,1.496,1.342,old);
    for(let i=-3;i<=3;i++)carved.add(x0+i*5.24,y+10.055,z,PI*.5,.893);
 }
 for(let i=-22;i<=22;i++){
    box(1250+i*.872,y+11.642,170,.866,.348,38.189,shade(cedar,.783+.19*sin(i*3.42)));
    if(i%3===0)box(1250+i*.872,y+11.364,170,.26,.438,38.312,old);
 }
 for(let j=-3;j<=3;j++){
   const z=z0+j*5.21;
   for(const s of [-1,1]){
     tube(span(15,t=>[1230.609,80.03+.267*sin(TAU*t),z+s*(.61+.46*cos(TAU*t))]),.066,cocoa,5);
   }
 }
 altar(m);
 const parts=[m.finish({key:'mosaic',bounds}),pillows.finish(),carved.finish()];
 for(const p of parts)p.range=205;
 return parts;
};
})();
