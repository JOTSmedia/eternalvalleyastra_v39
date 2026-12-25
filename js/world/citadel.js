'use strict';
(() => {
const W=EV.world;
const {PI,sin,cos,atan2,abs,hypot,max,min,pow,sqrt}=Math;
const cx=620,y0=331.171,north=-1069,front=-944.14;
const bath=[.816,.638,.452,3],sand=[.918,.757,.527,3],grit=[.621,.494,.369,3];
const trim=[.888,.774,.609,0],dark=[.241,.178,.115,0],lead=[.188,.171,.15,1],slate=[.259,.313,.369,6];
const pane=[.194,.293,.344,14],gold=[.87,.578,.222,1],honey=[.861,.644,.387,0];
// Local +z is the outside of each elevation. Carved pointed openings
// contain a reveal, a shadow line, stone tracery and a narrow drip edge.
function lancet(m,x,y,z,a,r,s,h,t,glass=pane,large=false,fill=false){
 const {p,box}=W.architecture(m).plane(x,y,z,a);
 const {rod,quad,ball,tube}=m;
 const n=large?30:16;
 const high=k=>sqrt(max(0,1.-(1.+abs(k))**2*.25))*1.1547;
 const at=(u,f,d)=>p(-cos(u*PI)*(r+f),s+high(cos(u*PI))*(h+f*1.38),d);
 const ridge=(u,d)=>p(-cos(u*PI)*(r+t),s+h+1.382*t,d);
 const line=(f,d,w,c)=>tube(W.span(n,u=>at(u,f,d)),w,c,5);
 for(const sign of [-1,1]){
   box(sign*(r+t*.5),0,.249*t,t,s,t*1.088,sand);
   box(sign*(r+t*.144),0,.674*t,t*.264,s,t*.649,trim);
   box(sign*(r+t*.383),s-t*.343,.397*t,t*1.228,t*.427,t*1.276,honey);
   if(large){
     for(const f of [.103,.613,.932]){
       const u=sign*(r+t*f);
       rod(p(u,0,t*.799),p(u,s,t*.799),t*.134,trim,7);
     }
   }
 }
 for(let i=0;i<n;i++){
    const u=i/n,v=(i+1)/n;
    const c=i%6?bath:sand;
    quad(at(u,0,t*.792),at(v,0,t*.792),at(v,t,t*.792),at(u,t,t*.792),c);
    quad(at(u,0,t*.792),at(u,0,-.079),at(v,0,-.079),at(v,0,t*.792),grit);
    if(glass)quad(at(u,0,-.023),at(v,0,-.023),p(-cos(v*PI)*r,s,-.023),p(-cos(u*PI)*r,s,-.023),glass);
    if(fill)quad(at(u,t,0),at(v,t,0),ridge(v,0),ridge(u,0),bath);
 }
 line(t*.055,t*.79,t*.136,trim);
 line(t*.922,t*.815,t*.157,trim);
 if(large)line(t*.518,t*.849,t*.099,grit);
 if(!glass)return;
 quad(p(-r,0,-.023),p(r,0,-.023),p(r,s,-.023),p(-r,s,-.023),glass);
 const b=large?4:1;
 const bar=r*(large?.024:.053);
 for(let i=-b+1;i<b;i++){
   const u=i*r/b;
   const crown=large?s+h*.316*(1.-abs(u/r)):s+h*.645;
   rod(p(u,0,.07),p(u,crown,.07),bar*(i%2===0?1.34:.727),honey,6);
 }
 box(0,-.683*t,.22*t,2*r+2.783*t,t*.721,t*2.19,trim);
 if(!large)return;
 for(let i=1;i<8;i++)box(0,i*s/8,.033,r*2.017,bar*.571,.168,lead);
 for(let i=0;i<4;i++){
   const u=(i-1.5)*r*.5;
   m.tube(W.span(13,t=>p(u-.248*r*cos(t*PI),s+.324*r*sin(PI*t),.131)),bar*.76,trim,5);
 }
 // Radiating rose window over the six stone mullions.
 const scale=min(r*.427,h*.317),v=s+h*.456;
 for(const l of [.32,.933,1.087])tube(W.span(29,t=>p(l*scale*sin(t*W.TAU),v+l*scale*cos(t*W.TAU),.176)),bar,trim,6);
 for(let j=0;j<12;j++){
    const q=j*W.TAU/12;
    const radial=(d,f=0)=>p(scale*d*sin(q+f),v+scale*d*cos(q+f),.181);
    rod(radial(.331),radial(.921),bar*.561,trim,5);
    tube([radial(.872),radial(.654,.218),radial(.921,.456)],bar*.514,trim,4);
 }
}
function pinnacle(m,x,y,z,r,h,spire=true){
 const {lathe,ball}=m;
 lathe(x,y,z,[[0,r*1.226],[.062*h,1.237*r],[h*.099,r,trim],[h*.436,.773*r],
    [.449*h,r,honey],[.464*h,r],[.494*h,1.113*r,trim],[.514*h,1.138*r],
    [.527*h,1.324*r,lead],[h,.027,spire?slate:bath]],sand,8);
 ball(x,y+h-.273,z,r*.218,r*.32,r*.212,gold,6,4);
}
function buttress(){
 const m=W.craft(),{box,rod}=m;
 for(const [y,w,h,d] of [[-1.4,3.038,7.41,4.467],[5.93,2.643,10.114,3.508],[16.031,2.346,12.157,2.792],[28.168,2.018,8.811,2.396]]){
    box(0,y,0,w,h,d,bath);
    box(0,y+h-.233,0,w+.461,.512,d+.453,trim);
    box(0,y+h+.253,0,w+.277,.292,d+.271,grit);
    for(const s of [-1,1])rod([s*w*.367,y,d*.5],[s*w*.367,y+h-.194,d*.5],.144,honey,6);
 }
 pinnacle(m,0,37.407,0,1.084,13.835);
 return m;
}
// Two open ribs transfer each high bay to a separate pier. Model
// the soffits as well as the top stones, visible on the ascent.
function flyingPier(){
 const m=W.craft(),{box,rod,quad,tube}=m;
 for(const [h,w,d,r] of [[-.67,3.17,4.023,8.219],[7.458,2.645,3.411,10.743],[18.189,2.185,2.564,10.345]]){
   box(0,h,0,w,r,d,bath);
   box(0,h+r-.11,0,w+.33,.41,d+.37,trim);
   box(0,h+r+.3,0,w+.18,.21,d+.21,grit);
   for(const side of [-1,1])rod([side*w*.378,h,d*.485],[side*w*.378,h+r,d*.485],.149,honey,6);
 }
 for(const [h,span,drop] of [[13.23,9.31,5.53],[25.21,9.31,6.26]]){
    const section=(t,side,edge)=>{
       const v=1.-Math.cos(t*PI*.5);
       const soffit=Math.sin(t*PI*.5);
       return [side*.769,h+drop*(edge?v:soffit)-(!edge?1.818:0.)+edge*2.328,-1.114-v*span];
    };
    for(let i=0;i<12;i++){
       const a=i/12,b=a+1/12;
       for(const s of [-1,1])quad(section(a,s,0),section(b,s,0),section(b,s,1),section(a,s,1),i%4?bath:sand);
       for(const u of [0,1])quad(section(a,-1,u),section(a,1,u),section(b,1,u),section(b,-1,u),u?trim:grit);
    }
    for(const s of [-1,1]){
       rod(section(0,s,1),section(1,s,1),.24,trim,6);
       tube(W.span(12,t=>section(t,s,0)),.163,honey,6);
    }
 }
 // Project the dark glazing just beyond the face of each stepped pier.
 for(const [y,depth] of [[1.38,4.023],[9.421,3.411],[20.541,2.564]])lancet(m,0,y,depth*.5+.058,0,.579,2.16,1.267,.227,dark);
 pinnacle(m,0,29.047,0,1.25,13.993);
 return m;
}
function sideWindow(){
 const m=W.craft();
 lancet(m,0,0,0,0,2.783,11.229,5.483,.895,pane,true);
 return m;
}
function tower(tall=false){
 const m=W.craft(),art=W.architecture(m);
 const {box,rod,disc,ball,lathe}=m;
 const h=tall?84.913:54.255,r=tall?7.946:5.067;
 lathe(0,0,0,[[-1.29,r*1.128],[h*.061,r*1.118],[h*.099,r,trim],[h*.743,r*.968],[.758*h,r,trim],
      [h*.774,r,grit],[.783*h,r*.949],[h*.922,r*.929],[h*.938,r*.962,grit],[h*.959,r*1.058],
      [h*.963,r*1.163,trim],[h*.982,r*1.173],[h,r*1.188,trim],[h,0,grit]],bath,22);
 const n=tall?18:14;
 for(let i=0;i<n;i++){
   const a=i*W.TAU/n,side=art.plane(0,0,0,a);
   if(tall){
     side.box(0,h-.1,r*1.043,1.588,2.946,2.197,bath);
     side.box(0,h+2.679,r*1.043,1.694,.377,2.44,trim);
   }
   for(const [v,d] of [[.483,.978],[.855,.945]]){
     if(v<.5&&i%2)continue;
     const x=r*d*sin(a),z=r*d*cos(a);
     lancet(m,x,h*v-2.613,z,a,r*.075,2.826,1.166,r*.044,dark,false);
   }
   side.box(0,h*.909,r,.837,2.997,r*.205,grit);
   side.box(0,h*.942,r,1.213,.598,r*.292,trim);
 }
 if(!tall){
   lathe(0,h,0,[[0,r*1.236],[.647,r*1.167],[16.268,.192],[17.411,.043,gold]],slate,16);
   for(let j=0;j<8;j++){
     const a=j*PI/4;rod([sin(a)*r*1.183,h+.309,cos(a)*r*1.183],[0,h+16.928,0],.126,lead,6,.058);
   }
   ball(0,h+17.457,0,.429,.469,.438,gold);
 }else{
   rod([0,h,0],[0,h+18.721,0],.226,gold,8,.107);
   ball(0,h+18.778,0,.398,.523,.411,gold);
 }
 return m;
}
function parapet(m,a,b,bottom,y,r=1.872,merlons=true){
 const {box}=m;
 const angle=atan2(a[1]-b[1],b[0]-a[0]),length=hypot(a[0]-b[0],a[1]-b[1]);
 const wall=W.architecture(m).plane(a[0],bottom,a[1],angle);
 const h=y-bottom;
 wall.box(length*.5,0,0,length+.155,h,r,bath);
 for(const [v,d,w,c] of [[h-.933,r+.363,.217,grit],[h-.743,r+.662,.41,trim],[h-.348,r+.338,.499,sand]]){
    wall.box(length*.5,v,0,length+.186,w,d,c);
 }
 const n=Math.max(1,Math.round(length/3.431));
 for(let i=0;i<n;i++){
   const u=(i+.5)*length/n;
   if(merlons){
     wall.box(u,h,0,1.616,1.347,r*.697,bath);
     wall.box(u,h+1.307,0,1.787,.233,r*.766,trim);
   }
   if(i%2===0&&h>8.81){
      wall.box(u,h-6.974,r*.501,.555,2.241,.142,dark);
      wall.box(u,h-6.141,r*.523,1.193,.24,.227,dark);
   }
 }
}
function bastion(){
 const m=W.craft(),{box,lathe,disc,rod}=m;
 const r=6.549;
 lathe(0,0,0,[[-42.18,r*1.46],[-17.77,r],[-4.097,r],[-3.241,r*1.043,sand],
    [-2.649,r*1.117,grit],[-2.412,r*1.197,trim],[-.228,r*1.167],[0,r*1.199,trim],[0,0,grit]],bath,17);
 for(let i=0;i<14;i++){
    const theta=W.TAU*i/14;
    const p=W.architecture(m).plane(0,0,0,theta);
    p.box(0,-.11,7.13,1.712,1.957,1.36,bath);
    p.box(0,1.792,7.13,1.796,.284,1.47,trim);
    if(i%2===0)p.box(0,-9.541,r,.542,3.22,.18,dark);
    p.box(0,-4.227,r,1.227,2.026,1.082,grit);
 }
 return m;
}

// The north elevation faces Bell Terrace. Its shallow, five-sided
// choir stays inside the upper rampart, clear of the garden and nave.
function choir(m,wall,light){
 const {box,tri,quad,tube,rod,ball}=m;
 const art=W.architecture(m),face=north-1.421,y=y0,r=7.86;
 const out=(a,level,d)=>[cx+sin(a)*d,y+level,face-cos(a)*d];
 const sweep=PI/5;
 for(let k=-2;k<=2;k++){
    const a=k*sweep,angle=PI-a,width=r*2*sin(sweep*.5),d=r*cos(sweep*.5);
    const p=art.plane(...out(a,0,d),angle);
    p.box(0,-1.143,-.336,width+.21,20.766,.748,bath);
    for(const [height,w,depth,c] of [[.078,.602,.637,grit],[.652,.352,.856,trim],
        [4.317,.447,.756,trim],[17.731,.291,.572,honey],[18.443,.86,.842,trim],[19.201,.373,.963,lead]]){
       p.box(0,height,.015,width+depth*.364,w,depth,c);
    }
    light.add(...p.p(0,5.141,.083),angle,.638);
    for(let j=-1;j<=1;j++)lancet(m,...p.p(j*1.172,1.374,.179),angle,.382,1.293,.796,.193,dark);
    const l=out(a-.5*sweep,19.554,r+.482),u=out(a+.5*sweep,19.554,r+.482);
    const apex=[cx,y+24.329,face+.054];
    tri(l,u,apex,slate);
    rod(l,apex,.153,lead,6);
    for(const f of [-1,1]){
       const pier=out(a+f*sweep*.5,0,r);
       if(k===2||f===-1)wall.add(...pier,angle-f*sweep*.5,.478);
    }
 }
 for(const s of [-1,1]){
    wall.add(cx+s*17.958,y,face-.318,PI,1.034);
    wall.add(cx+s*8.698,y,face-.418,PI,.875);
    light.add(cx+s*13.415,y+9.001,face-.16,PI,1.018);
    for(const [h,w,depth,c] of [[0,1.72,1.123,grit],[1.772,.351,1.256,trim],[7.478,.721,1.137,trim],
      [27.93,.561,1.19,honey],[33.695,.583,.819,sand],[36.924,1.14,1.36,trim]]){
       box(cx+s*13.386,y+h,face,11.638,w,depth,c);
    }
    for(let k=-1;k<=1;k++){
       const x=cx+s*13.392+k*2.214;
       lancet(m,x,y+2.471,face-.197,PI,.727,2.593,1.414,.248,pane);
       lancet(m,x,y+28.986,face-.238,PI,.775,2.039,1.317,.276,dark);
    }
    const peak=[cx,y+59.524,face-.281],end=[cx+s*20.471,y+37.266,face-.291];
    rod(peak,end,.492,trim,8);
    for(let k=0;k<11;k++)ball(...W.lerp(peak,end,(k+.352)/11),.412,.525,.417,honey,6,4);
    pinnacle(m,cx+s*18.393,y+37.989,face-.502,1.463,17.135);
    for(let k=0;k<4;k++)lancet(m,cx+s*(1.481+2.787*k),y+40.916-k*1.037,face-.192,PI,
        1.014,8.141-k*1.997,1.788,.329,pane);
 }
 // Twelve radiating petals, pale ribs, a brass centre and a double
 // stone surround. The lead sits just proud of the coloured glazing.
 const rose=art.plane(cx,y+32.18,face-.221,PI),{p}=rose;
 const ring=(a,r,d)=>p(sin(a)*r,cos(a)*r,d);
 const rim=(r,depth,size,mat)=>tube(W.span(60,t=>ring(t*W.TAU,r,depth)),size,mat,6);
 const blue=[.115,.282,.417,14],ruby=[.453,.149,.124,14],amber=[.726,.421,.184,14];
 for(let j=0;j<60;j++){
    const a=j*W.TAU/60,b=(j+1)*W.TAU/60;
    tri(p(0,0,.019),ring(a,7.172,.019),ring(b,7.172,.019),blue);
    quad(ring(a,7.057,.12),ring(b,7.057,.12),ring(b,8.06,.12),ring(a,8.06,.12),j%3?bath:sand);
 }
 for(const [radius,d,size,c] of [[.713,.278,.177,gold],[1.43,.292,.199,honey],[6.807,.255,.163,dark],
       [7.09,.403,.284,trim],[7.539,.318,.151,grit],[7.942,.374,.222,trim]])rim(radius,d,size,c);
 ball(...p(0,0,.117),.549,.549,.448,gold,10,6);
 for(let k=0;k<12;k++){
    const a=k*PI/6;
    rod(ring(a,1.476,.136),ring(a,7.019,.136),.137,trim,6);
    const middle=a+PI/12;
    const petal=W.span(16,t=>{
       const u=t*W.TAU;
       return ring(middle+.204*sin(u),4.138-2.494*cos(u),.198);
    });
    for(let i=0;i<16;i++)tri(ring(middle,4.193,.106),petal[i],petal[i+1],k%2?ruby:amber);
    tube(petal,.093,trim,5);
    ball(...ring(middle,5.191,.364),.316,.316,.106,blue,7,4);
 }
}

function cathedral(m,bounds){
 const {ivory,white,bronze,path,timber}=W.palette;
 const {box,lathe,ball,disc,quad,tri,tube,rod}=m,art=W.architecture(m);
 const wall=W.repeats(buttress(),bounds),light=W.repeats(sideWindow(),bounds);
 const slender=W.repeats(tower(false),bounds),keeps=W.repeats(tower(true),bounds);
 const exterior=W.repeats(flyingPier(),bounds);
 const y=y0,w=18.939;
 const roofEnd=north-2.37,roofFront=front+.674;
 const top=y+59.335,gutter=y+37.686;
 // Hollow nave with a gabled roof, two flanking aisles and a raised apse.
 box(cx,325.467,-1008.717,57.872,y-325.472,126.807,path);
 box(cx,y-.223,north,2*w,38.317,2.827,bath);
 choir(m,wall,light);
 for(const s of [-1,1]){
    const x=cx+s*w;
    // The west transept is a real opening, including the courses,
    // jambs and portal beyond the inner arcade. No wall is hidden.
    const flank=(h,z,thick,rise,span,c)=>{
       if(s>0||h>=10)return box(x,y+h,z,thick,rise,span,c);
       const a=z-span*.5,b=z+span*.5,u=W.transept-3.69,v=W.transept+3.69;
       box(x,y+h,(a+u)*.5,thick,rise,u-a,c);
       box(x,y+h,(v+b)*.5,thick,rise,b-v,c);
       if(h+rise>10)box(x,y+9.881,W.transept,thick,h+rise-9.881,7.386,c);
    };
    flank(0,-1006.851,1.676,37.978,126.662,bath);
    if(s<0){
       const z=W.transept;
       lancet(m,x-.804,y,z,-PI*.5,3.526,5.328,4.161,.776,null,true,true);
       box(x-.76,y-.12,z,5.637,.151,8.475,trim);
       for(let i=0;i<5;i++)box(x-3.469-i*.463,y-.244-.183*i,z,.552,.242,8.617+.423*i,bath);
    }
    for(const [h,t] of [[.036,1.936],[3.316,.644],[10.197,.556],[33.776,.809],[36.319,.844]]){
      flank(h,-1006.418,2.736,t,126.237,h<2?grit:trim);
    }
    const eaves=cx+s*(w+1.288);
    quad([cx,top,roofEnd],[cx,top,roofFront],[eaves,gutter,roofFront],[eaves,gutter,roofEnd],slate);
    for(let k=0;k<36;k++){
      const z=roofEnd+(roofFront-roofEnd)*k/35;
      rod([cx,top+.06,z],[eaves,gutter+.119,z],.085,lead,5);
      if(k%6===1){
        const p=art.plane(cx+s*15.228,gutter+4.418,z,PI*s*.5);
        p.box(0,0,0,3.967,3.933,3.086,bath);
        lancet(m,...p.p(0,.421,1.596),PI*s*.5,.815,1.53,1.31,.303,dark);
        tri(p.p(-2.,3.933,1.521),p.p(2.,3.933,1.521),p.p(0,6.121,1.521),bath);
        for(const k of [-1,1])quad(p.p(2.279*k,3.677,2.014),p.p(2.279*k,3.677,-3.167),p.p(0,6.22,-3.167),p.p(0,6.22,2.014),slate);
      }
    }
    for(let i=0;i<9;i++){
      const z=front-1.515-13.661*i;
      // Keep the wide lower cornice of the pier behind the chapel lining.
      if(s>0||i!==4)wall.add(x+1.119*s,y,z,s*PI*.5);
      if(i<8)light.add(x+.943*s,y+9.826,z-6.836,s*PI*.5,1.256,1.075);
      if(i===1||i===5||i===6||i===8)exterior.add(x+11.381*s,y,z,s*PI*.5);
    }
    // Lower side chapel and its half-octagonal end.
    const tx=cx+24.576*s,tz=-979.131;
    const side=art.plane(tx,y,tz,s*PI*.5);
    side.box(0,0,0,31.281,32.239,11.334,bath);
    W.pitched(m,tx,y+32.229,tz,35.216,15.759,14.711,s*PI*.5,slate);
    for(let k=-1;k<=1;k++){
       const z=tz+k*9.618;
       light.add(tx+s*5.809,y+6.373,z,s*PI*.5,1.203,1.042);
       wall.add(tx+s*5.64,y,z-4.811,s*PI*.5,.876);
    }
    for(const sg of [-1,1])light.add(tx,y+6.162,tz+sg*15.787,sg===1?0:PI,1.213);
    for(const offset of [6.612,27.796,30.98]){
       side.box(0,offset-.864,5.623,31.432,.65,1.041,honey);
       side.box(0,offset-.274,5.763,31.488,.201,1.113,trim);
    }
    for(const z of [tz+14.473,tz-14.613,-1049.625])slender.add(tx,y,z,0,z<-1000?.944:.839);
    keeps.add(cx+s*13.142,y,-1057.737,0,s>0?1.179:1.094);
    for(const z of [-1034.051,-946.142])pinnacle(m,cx+19.828*s,y+33.17,z,1.337,22.147);
    // Corner turrets of the gable above the south entrance.
    wall.add(cx+s*16.347,y,front+1.886,0,1.112);
    box(cx+s*15.682,y,front,6.496,37.965,2.854,bath);
    pinnacle(m,cx+s*16.159,y+36.672,front+1.834,2.014,26.233);
    pinnacle(m,cx+s*11.336,y+34.125,front+1.282,1.133,15.978,false);
    const gable=(z0,d,c)=>tri([cx,gutter+21.649,z0],[cx+s*(w+.97),gutter-.2,z0],[cx,gutter-.2,z0],c);
    gable(front+1.38,0,sand);gable(north-1.34,0,bath);
    rod([cx,top+.731,front+1.418],[cx+s*20.42,gutter-.152,front+1.418],.584,trim,9);
    for(let j=1;j<10;j++){
      const k=j/10;
      const px=cx+19.945*s*k,py=W.mix(top+.616,gutter,k);
      m.ball(px,py+.312,front+1.422,.382,.54,.371,trim,7,4);
    }
    for(const u of [4.149,7.691]){
      const height=u<6?3.72:1.41;
      lancet(m,cx+u*s,gutter+2.172,front+1.633,0,.897,height,1.479,.317,dark);
    }
    // The open nave begins inside a recessed wooden pair of doors.
    box(cx+s*8.205,y,front,8.296,15.592,2.721,sand);
    art.column(cx+s*5.263,y,front+3.11,11.185,.716,trim,12);
    art.column(cx+s*7.127,y,front+3.076,11.779,.64,honey,12);
    for(let j=0;j<3;j++){
       const x=cx+(4.205+.174*j)*s;
       box(x,y,front+1.641-.546*j,.468,8.785,.676,j%2?bath:timber);
    }
    const a=art.plane(cx+s*4.147,y,front+.966,s*1.331);
    const sign=s;
    a.box(2.09*sign,.149,0,4.154,8.844,.397,timber);
    for(let i=0;i<5;i++){
      a.box(2.091*sign,.306+1.668*i,.139,3.895,1.522,.117,[.541,.294,.157,5]);
      a.box(2.091*sign,.461+1.668*i,.181,3.485,1.181,.146,[.319,.162,.077,5]);
    }
    for(const u of [.238,3.915])a.box(u*sign,.07,.196,.259,8.855,.212,bronze);
    ball(...a.p(3.481*sign,3.488,.423),.243,.243,.243,gold,8);
 }
 // Portal, entrance balcony, glazed transept and gilded ridge.
 lancet(m,cx,y,front+2.491,0,4.128,7.57,5.291,1.117,null,true,true);
 box(cx,y+13.859,front,24.771,24.207,2.76,sand);
 box(cx,y+12.411,front+2.62,17.231,1.628,4.692,bath);
 art.cornice(cx,y+13.968,front+2.496,17.881,4.263,1.087);
 for(let j=-11;j<=11;j++)m.rod([cx+j*.727,y+14.939,front+4.293],[cx+j*.727,y+16.964,front+4.293],.137,honey,7);
 box(cx,y+16.861,front+4.293,17.742,.412,.691,trim);
 lancet(m,cx,y+17.462,front+1.632,0,7.821,11.103,11.337,1.086,pane,true);
 lancet(m,cx,gutter+4.398,front+1.622,0,1.211,4.297,2.481,.414,pane);
 for(const z of [front+.382,north-.262]){
    const t=top+.129;
    box(cx,t,z,.566,6.637,.516,gold);
    box(cx,t+4.35,z,3.749,.488,.507,gold);
    ball(cx,t+.26,z,1.089,.94,1.077,honey,9);
 }
 rod([cx,top+.087,roofEnd],[cx,top+.087,roofFront],.26,gold,8);
 return [slender.finish(),keeps.finish(),light.finish(),wall.finish(),exterior.finish()];
}

function fort(m,garden,field,bounds){
 const {box,quad,tri,rod,lathe,disc}=m;
 const {ivory,white,lime,path,bronze,gilt}=W.palette;
 const towers=W.repeats(bastion(),bounds);
 const lamps=W.repeats(W.lantern(),bounds);
 const random=W.random(732),range=(a,b)=>a+(b-a)*random();
 // The crowning level wraps around the main nave. Smaller bastions
 // descend towards the gorge on terraces connected by flights of steps.
 box(cx,314.191,-1008.15,79.356,15.88,140.491,grit);
 box(cx,329.917,-1008.14,78.948,.472,140.43,path);
 const perimeter=[[580,-938.012],[580,-1078.017],[602,-1085],[637,-1085],[660,-1078.017],[660,-938.012]];
 for(let i=0;i<perimeter.length;i++){
   const p=perimeter[i];
   if(i<perimeter.length-1)parapet(m,p,perimeter[i+1],293.632,333.374);
   towers.add(p[0],i===0||i===5?337.551:336.292,p[1],0,i===0||i===5?.932:.842);
 }
 for(const s of [-1,1]){
    for(let j=0;j<6;j++){
       const u=cx+s*(12.81+j*4.48);
       box(u,298.791,-930.331,1.363,28.934,2.541,grit);
       box(u,326.671,-930.331,1.747,1.741,2.947,trim);
    }
    const fr=(x,z)=>[cx+s*x,z];
    parapet(m,fr(40,-938.02),fr(26.41,-931.17),294.113,333.051);
    parapet(m,fr(26.41,-931.17),fr(9.188,-931.131),302.013,333.051);
    // Ranks of lit torches along both side aisles.
    for(let i=0;i<11;i++){
       const z=-944.713-i*12.441;
       lamps.add(cx+35.732*s,330.341,z,0,.872);
       if(i>1&&i<5||i>7)continue;
       garden.spire(cx+33.641*s,330.441,z,range(6.19,10.76),.125);
       garden.shrub(cx+33.614*s,330.337,z,3.22,1.979,garden.olive);
    }
    for(let i=0;i<6;i++){
       const x=cx+s*(11.86+4.083*i);
       garden.shrub(x,330.384,-934.216,4.856,2.339,garden.green,garden.petals[(i+1)%3]);
    }
 }
 box(cx,302.667,-938.259,55.172,27.468,13.872,bath);
 box(cx,330.134,-938.246,55.018,.254,13.728,path);
 for(let j=0;j<6;j++){
    box(cx,330.323+.135*j,-939.611-j*.716,16.657-j*.527,.173,.772,sand);
 }
 for(const s of [-1,1]){
    lamps.add(cx+8.446*s,330.379,-939.78);
    towers.add(cx+25.731*s,334.791,-931.407,0,.612);
    towers.add(cx+39.977*s,338.463,-1016.94,0,.681);
    parapet(m,[cx+s*8.933,-932.215],[cx+s*8.933,-903.732],273.219,308.459,1.578);
 }
 function steps(x,z,h,x2,z2,h2,width,n){
   const dx=x2-x,dz=z2-z,angle=atan2(dx,dz),length=hypot(dx,dz);
   const side=W.architecture(m).plane(x,h,z,angle);
   for(let j=0;j<=n;j++){
      const t=j/n,k=t*(h2-h),s=length*t;
      side.box(0,k-21.274,s,width,21.273,length/n+.014,j%5?sand:trim);
      for(const sign of [-1,1]){
         const u=sign*(width*.5+.41);
         side.box(u,k-16.112,s,.944,17.454,length/n+.013,bath);
         side.box(u,k+1.317,s,1.088,.161,length/n+.08,trim);
         if(j%9===1)side.box(u,k+1.417,s,1.112,1.247,1.142,sand);
      }
   }
 }
 steps(cx,-931.558,330.395,cx,-905.754,308.66,15.147,78);
 const line=(points,base,y)=>{
   for(let j=0;j<points.length-1;j++)parapet(m,points[j],points[j+1],base,y,1.691);
 };
 box(626.907,277.471,-901.611,61.279,31.208,10.833,bath);
 box(627.108,308.546,-901.531,61.198,.254,10.821,path);
 line([[584.702,-938.311],[587.424,-919.223],[596.146,-906.214],[596.146,-896.335],[614.048,-896.335]],260.352,312.773);
 line([[626.446,-896.337],[657.838,-896.337],[661.168,-933.677]],275.092,312.868);
 for(const [x,z] of [[596.341,-896.507],[657.265,-896.486]])towers.add(x,315.996,z,0,.671);
 steps(cx,-896.624,308.744,601.986,-873.719,290.218,9.507,64);
 box(611.221,252.273,-869.517,38.126,37.963,8.991,grit);
 box(611.221,290.216,-869.517,38.126,.246,9.461,path);
 line([[596.016,-905.512],[591.931,-885.946],[591.93,-864.572],[599.626,-864.572]],244.492,293.281);
 line([[606.814,-864.572],[629.952,-864.572],[652.006,-896.071]],244.492,293.281);
 towers.add(592.121,298.777,-864.481,0,.78);
 towers.add(629.881,294.114,-864.612,0,.682);
 for(let j=0;j<33;j++){
   const x=range(660.365,690.743),z=range(-1081.784,-915.582);
   const h=field.height(x,z);
   garden.spire(x,h-1.349,z,range(9.045,22.433),.176);
 }
 for(let i=0;i<240;i++){
   const x=range(539.251,690.143),z=range(-963.235,-776.461);
   if(abs(x-620)<43&&z< -855.27||abs(x-620)<57.69&&z< -945.481||W.ridgeRoute().close(x,z,17))continue;
   const h=field.height(x,z);
   if(abs(field.height(x+2.388,z)-h)>8||h<112||field.top(x,z)>h)continue;
   if(i%5===1)garden.spire(x,h-2,z,range(6.918,18.411),range(.101,.161));
   else garden.shrub(x,h-1.311,z,range(3.744,9.124),range(2.733,7.193),i%4?garden.olive:garden.green);
 }
 // Bell Terrace looks across a high, sheltered apron to the
 // battlements. Keep the garden approach to the north-west open.
 for(const [x,z,h,r] of [[577,-1088,14,.132],[581,-1091,9,.15],[587,-1084,11,.106],
    [594,-1088,8.4,.119],[609,-1090,10,.092],[630,-1089,12.17,.122],[633,-1093,8,.137],
    [645,-1087,11.63,.107],[652,-1086,8.64,.126],[636,-1098,6.34,.188]]){
    garden.spire(x,field.height(x,z)-.431,z,h,r);
 }
 const spruce=[.204,.338,.147],rose=[.841,.354,.365],pale=[.994,.911,.799];
 for(let j=0;j<151;j++){
    const x=range(573,662),z=-1087.298-max(abs(x-619)-17,0)*-.292-range(0.,4.681);
    const y=field.height(x,z);
    if(y<316||field.top(x,z)>y||abs(field.height(x-1.7,z)-y)>2.43)continue;
    garden.shrub(x,y-.544,z,range(2.118,4.178),range(1.117,3.483),j%3?spruce:garden.olive,
       j%8===1?pale:j%11===3?rose:null,4);
 }
 for(let i=0;i<200;i++){
    const s=i%2?1:-1;
    const x=600+s*range(15.616,34.726),z=range(-1114.59,-1089.35);
    const y=field.height(x,z);
    if(y<313||field.top(x,z)>y||abs(field.height(x,z+1.75)-y)>2.3)continue;
    const h=range(1.61,4.19);
    if(i%8===2)garden.spire(x,y-.47,z,h*2.379,.159);
    else garden.shrub(x,y-.496,z,h,h*.78,i%5===0?garden.pine:spruce,i%9===3?pale:null,4);
 }
 for(let i=0;i<140;i++){
    const a=range(-1.646,1.99),r=range(13.82,17.53);
    const x=600+sin(a)*r,z=-1106+cos(a)*r;
    const h=field.height(x,z);
    garden.tuft(x,h-.079,z,range(.511,1.173),i%2?8:11,garden.olive,i%3?rose:pale);
 }
 return [towers.finish(),lamps.finish()];
}
function banners(){
 const m=W.craft();
 const colors=[[.146,.132,.094,0],[.692,.126,.073,0],[1.,.756,.152,0]];
 const cloth=[[.944,.887,.728,0],[.712,.211,.154,0],[.937,.873,.691,0]];
 for(const s of [-1,1]){
   const size=s>0?1.179:1.094;
   const x=cx+s*13.142,y=y0+102.718*size,z=-1057.737;
   for(let i=0;i<12;i++)for(let j=0;j<3;j++){
     const p=(u,v)=>[x+u*1.06,y-v*2.04+sin(.51*u)*.713-u*.093,z-u*.42+.67*cos(u*.842+v*.171)];
     m.quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),(s>0?colors:cloth)[j]);
   }
 }
 return m.finish({key:'standard',bounds:[620,441,-1058,37]});
}
const vs=`layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 surface;
out vec3 world,N;
out vec4 pigment;
void main(){
 float root=position.x<620.?606.858:633.142;
 float span=clamp((position.x-root)/12.56,0.,1.);
 world=position;
 world.z+=span*(1.2*sin(position.x*.91-clock*2.69)+.612*cos(position.x*1.517-clock*3.89));
 world.y+=span*.59*sin(position.x*.472-clock*2.038+position.y*.25);
 N=normal;pigment=surface;
 gl_Position=projectPoint(world);
}`;
W.register('standard',vs,`in vec3 world,N;in vec4 pigment;out vec4 result;
void main(){
 vec3 n=normalize(cross(dFdx(world),dFdy(world)));
 result=vec4(haze(pigment.rgb*(.729+.46*abs(dot(n,sun))),world),1.);
}`);
W.lancet=lancet;
W.citadel=field=>{
 const bounds=[620,341,-983,171],m=W.craft(),garden=W.garden(field,141127);
 const pieces=[...cathedral(m,bounds),...fort(m,garden,field,bounds),banners()];
 return [m.finish({key:'mosaic',bounds}),...pieces,...garden.finish(bounds)];
};
})();
