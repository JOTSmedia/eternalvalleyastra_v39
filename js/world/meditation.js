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
    for(const f of [-1,1]){
       site.box(v+f*.217,1.271,4.881,.042,1.864,.065,cocoa);
       for(let i=0;i<4;i++)site.box(v+f*.638,1.311+i*.561,4.191,.127,.06,1.431,cocoa);
    }
    site.box(v,3.22,4.191,1.521,.106,1.537,cocoa);
    // A few sprays of double blossom, waxy leaves and unopened buds.
    const body=[.141,.231,.201,27];
    lathe(...p(screen,2.027,.952),[[0,.282],[.046,.343],[.106,.321],[.251,.511],[.461,.616],
       [.687,.543],[.892,.306],[1.003,.238],[1.122,.217],[1.17,.302],[1.209,.279],[1.219,.218],[1.061,.184]],body,22);
    const leaf=[.224,.388,.211,7];
    for(let j=0;j<15;j++){
       const a=j*2.39996,r=.323+rand()*1.041;
       const u=screen+r*sin(a),v=.976+r*.656*cos(a);
       const h=4.034+rand()*1.504-.528*r+.224*sin(a+s);
       const start=p(screen,3.114,.952);
       const knot=p(screen+(u-screen)*.674,h-.441,.57+.337*v);
       const end=p(u,h,v);
       tube([start,knot,end],[.035,.026,.015],shade(leaf,.73),5);
       for(let k=0;k<3;k++){
          const b=lerp(start,knot,.14+k*.346),t=k*2.38+a;
          const q=l=>[b[0]+sin(t)*l,b[1]+.849*l,b[2]+cos(t)*l];
          const mid=q(.204),tip=q(.42+.183*rand());
          mid[1]+=.073;
          for(const side of [-1,1]){
             const d=W.ray(mid,[cos(t),-.426*side,-sin(t)],side*.127);
             m.quad(b,d,tip,mid,shade(leaf,1.+.303*side));
          }
       }
       const pink=j%3===1?[.937,.523,.434,0]:[.994,.837,.749,0];
       const w=.17+rand()*.154;
       ball(...end,w*.493,w*.637,w*.477,shade(pink,.73),7,5);
       if(j%6===2)continue;
       const face=W.unit([.327*sin(a),.525+.273*cos(a),-.723]);
       const dx=W.unit(W.cross(face,[0,1,0])),dy=W.cross(face,dx);
       for(let k=0;k<11;k++){
          const t=a+k*2.412,d=k<6?1.:.643;
          const petal=(q,r,f)=>W.ray(W.ray(W.ray(end,dx,w*r*d*sin(t+q)),dy,w*r*d*cos(t+q)),face,w*f);
          const tip=petal(.0,1.03,k<6?.419:.687);
          const lip=petal(.0,.47,k<6?.146:.271);
          for(const side of [-1,1]){
             const ear=petal(side*.549,.741,k<6?.351:.537);
             m.quad(end,ear,tip,lip,shade(pink,.896+.216*rand()));
          }
       }
       ball(...W.ray(end,face,w*.656),w*.263,w*.229,w*.246,[.982,.623,.211,0],6,4);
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
function incense(m){
 const {box,rod,lathe,ball,tube}=m;
 // Charcoal bowl on a stepped stand under the eastern lattice.
 const x=1259.18,z=177.36,y=y0+.086;
 const copper=[.421,.253,.114,27],verde=[.183,.239,.209,27];
 for(const s of [-1,1])for(const f of [-1,1]){
    const u=.631*s,v=.609*f;
    tube([[x+u,y,z+v],[x+.91*u,y+.12,z+.91*v],[x+.81*u,y+.713,z+.81*v],[x+u,y+1.209,z+v]],[.132,.128,.079,.161],cocoa,8);
    lathe(x+u,y,z+v,[[0,.131],[.061,.149],[.103,.126]],copper,10);
 }
 for(const h of [.89,1.21])box(x,y+h,z,1.57,.132,1.54,old);
 box(x,y+1.135,z,1.46,.157,1.41,cocoa);
 box(x,y+1.325,z,1.61,.064,1.569,base);
 lathe(x,y+1.38,z,[[0,.39],[.043,.434],[.095,.343],[.207,.293],[.261,.479,verde],
    [.342,.618],[.462,.634],[.512,.603,copper],[.528,.604],[.548,.603,verde],[.67,.492],
    [.737,.489,copper],[.782,.563],[.823,.566],[.829,.515],[.802,.473,verde],[.691,.432]],copper,28);
 m.disc(x,y+2.073,z,.425,.021,[.273,.267,.252,0],25);
 for(const s of [-1,1]){
   tube(span(14,t=>[x+s*(.556+.306*sin(PI*t)),y+1.998-.185*cos(PI*t)+.059*sin(PI*t),z]),.045,copper,6);
 }
 for(const [a,b,h] of [[.06,.077,.573],[-.084,-.041,.482],[.036,-.098,.51]]){
   const end=[x+a,y+2.074+h,z+b];
   rod([x+a*.61,y+2.074,z+b*.61],end,.014,cocoa,6);
   ball(...end,.016,.023,.016,[1.,.336,.048,9],6,3);
 }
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
    // Double-sided carved shoulders support the next crossing beam.
    for(const face of [-1,1]){
       tube(span(16,t=>[face*(.545-.071*cos(PI*t)),.17+.979*t-.161*sin(PI*t),s*(.321+1.174*t)]),.076,shade(cedar,.873),6);
       const spiral=(t,r)=>[face*.735,.696+sin(t)*r,s*(.927+r*cos(t))];
       tube(span(19,t=>spiral(t*TAU,.237-.144*t)),.041,shade(cedar,1.142),6);
    }
    box(0,1.261,s*1.669,1.133,.363,.736,old);
    box(0,1.269,s*2.035,.934,.331,.077,cocoa);
    rod([0,1.441,s*2.015],[0,1.441,s*2.098],.123,brass,10);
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
 for(let j=-3;j<4;j++)box(1250+j*5.66,y,170.091,.078,.023,39.283,shade(base,1.316));
 for(let j=-3;j<4;j++)box(1250,y,167.709+j*6.177,39.303,.021,.088,shade(base,1.316));
 for(const u of [1230.986,1231.197,1231.436])box(u,y,170,.087,.051,38.572,base);
 for(const s of [-1,1]){
   const z=z0+s*18.937;
   const segments=s>0?[[1230.143,1232.59],[1237.597,1269.857]]:[[1230.143,1269.857]];
   for(const [a,b] of segments){
      box((a+b)*.5,y0,z,b-a,12.239,.41,white);
      box((a+b)*.5,y0+1.106,z-s*.286,b-a,.339,.247,cocoa);
   }
   if(s>0){
      box(1235.094,y0+7.721,z,5.131,4.571,.41,white);
      for(const x of [1232.59,1237.597])box(x,y0,z,.54,8.71,1.844,cedar);
      box(1235.094,y0+7.674,z,5.392,.429,1.911,old);
   }
   for(let i=-2;i<=2;i++)if(s<0||i!==-2)box(x0+i*7.241,y0,z-s*.31,.471,11.371,.463,old);
   for(const h of [8.676,10.841])box(x0,y0+h,z-s*.317,39.727,.831,.443,cocoa);
 }
 // A kickboard under each sliding leaf, a carved rail over it, and
 // narrow transoms leave two banks of light in the cedar frame.
 box(1268.94,y+.157,z0,.113,10.54,38.311,shoji);
 for(let j=-20;j<=20;j++){
    const r=j%4===0?.296:.083;
    box(1268.802,y,z0+.942*j,r,10.87,r,old);
 }
 for(let j=0;j<=10;j++)box(1268.781,y+1.034*j,z0,.113,.083,37.701,old);
 for(const h of [.045,1.179,7.238,8.119,10.217]){
    box(1268.64,y+h,z0,.317,.241,37.818,old);
    box(1268.454,y+h+.012,z0,.103,.048,37.821,cocoa);
 }
 box(1268.857,y+7.364,z0,.214,.916,37.79,cocoa);
 for(let j=-5;j<5;j++){
    const z=z0+3.768*(j+.5);
    const wood=shade(cedar,.841+.124*cos(j*2.831));
    // Recess the two book-matched panels behind their stiles.
    box(1268.711,y,z,.26,1.191,3.768,cocoa);
    for(const k of [-1,1]){
       box(1268.522,y+.315,z+k*.83,.161,.817,1.573,wood);
       box(1268.519,y+7.51,z+k*.862,.228,.429,1.659,wood);
       box(1268.559,y+.2,z+k*1.74,.32,10.11,.127,cocoa);
    }
    for(let k=-3;k<=3;k++)box(1268.629,y+8.267,z+.471*k,.163,2.011,.074,cedar);
 }
 // Fine combs under the eaves and the sliding-door track face the lake.
 for(const s of [-1,1]){
    for(const j of [0,1]){
       const x=1230.996+.281*j,z=z0+s*(14.998+j*.389);
       box(x,y+.238,z,.228,7.474,5.123,shade(old,.863+.143*j));
       for(const h of [.239,1.517,6.938,7.429])
          box(x+.152,y+h,z,.166,.167,5.161,cocoa);
       for(let k=-2;k<=2;k++)
          box(x+.14,y+.382,z+k*1.195,.171,7.074,.13,cocoa);
    }
 }
 for(const h of [7.809,8.672]){
    box(1231.531,y+h,z0,.75,.489,30.451,old);
    box(1231.97,y+h+.084,z0,.142,.12,30.467,cocoa);
 }
 box(1231.227,y+8.113,z0,.522,.729,30.36,cocoa);
 box(1230.96,y+8.667,z0,.21,1.816,33.41,shade(white,.861));
 for(let j=-4;j<=4;j++){
    const z=z0+3.587*j;
    box(1231.376,y+8.713,z,.71,1.876,.433,cocoa);
    // Matching scrolls are set into the panel above the opening.
    for(const s of [-1,1]){
       const curl=(t,v)=>[1231.579,y+8.401+.183*sin(TAU*t*1.36+v),z+s*(.29+1.469*t)];
       tube(span(19,t=>curl(t,0)),.067,shade(cedar,.83),6);
       tube(span(19,t=>curl(t,.426)),.036,base,5);
    }
    rod([1231.578,y+8.431,z],[1231.606,y+8.431,z],.196,brass,12);
 }
 for(const x of [1231.28,1242.191,1261.243,1268.306]){
   for(const z of [154.748,180.368]){
      lathe(x,y,z,[[0,.995],[.477,.942],[.613,.817],[.736,.862],[.853,.756],[8.433,.691],[8.681,.789],[9.24,.834]],cedar,17);
      carved.add(x,y+8.677,z,0,1.122);
      carved.add(x,y+8.323,z,PI*.5,.973);
      for(const h of [.7,8.19]){
         lathe(x,y+h,z,[[0,.771],[.063,.795],[.176,.768],[.192,.698]],cocoa,23);
         lathe(x,y+h+.068,z,[[0,.791],[.033,.794]],brass,23);
      }
   }
   box(x,y+9.211,170.172,1.244,1.23,37.132,cedar);
   box(x,y+9.136,170.172,1.396,.156,37.183,cocoa);
   box(x,y+10.361,170.172,1.416,.217,37.194,old);
 }
 for(const z of [155.017,166.723,180.328]){
    box(x0,y+10.207,z,38.987,1.496,1.342,old);
    box(x0,y+10.119,z,38.972,.227,1.468,cocoa);
   for(let i=-3;i<=3;i++)carved.add(x0+i*5.24,y+9.719,z,PI*.5,.912);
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
 incense(m);
 const parts=[m.finish({key:'mosaic',bounds}),pillows.finish(),carved.finish()];
 for(const p of parts)p.range=205;
 return parts;
};
})();
