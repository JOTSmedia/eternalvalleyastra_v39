'use strict';
(() => {
const W=EV.world;
const {sin,cos,PI,hypot,atan2,max,min,abs}=Math;
function pavement(points,parts=16){
 const nodes=W.path(points,parts);
 let arc=0;
 const road=nodes.map(([x,y,z],i)=>{
   const last=nodes[max(0,i-1)],next=nodes[min(i+1,nodes.length-1)];
   if(i)arc+=hypot(x-last[0],z-last[2]);
   const a=atan2(next[0]-last[0],next[2]-last[2]);
   return {x,y,z,a,s:arc,at:(d,h=0)=>[x+d*cos(a),y+h,z-d*sin(a)]};
 });
 const sample=(s,d=0,h=0)=>{
   s=W.clamp(s,0,arc);
   let lo=0,hi=road.length-1;
   while(lo+1<hi){const m=(lo+hi)>>1;if(s<road[m].s)hi=m;else lo=m}
   const a=road[lo],b=road[hi],f=(s-a.s)/(b.s-a.s);
   return W.lerp(a.at(d,h),b.at(d,h),f);
 };
 return {road,arc,sample};
}
function lay(m,road,w,walk=[.741,.667,.581,4],edge=W.palette.ivory){
 const {lime,stone,grey,gilt}=W.palette;
 for(let i=1;i<road.length;i++){
    const a=road[i-1].at,b=road[i].at;
    function ribbon(left,right,c,y=0,dy=y){
       m.quad(a(left,y),b(left,y),b(right,dy),a(right,dy),c);
    }
    ribbon(-w,w,walk);
    for(const s of [-1,1]){
       const u=w*s;
       ribbon(u,u,stone,.017,-1.365);
       ribbon(u*.769,u*.818,grey,.011);
       ribbon(u*.804,u*.879,lime,.019);
       ribbon(u*.877,u*.908,gilt,.024);
       ribbon(u*.903,u,edge,.039);
    }
 }
}
// Covered resting places use the local courtyard scale. No engraving,
// memorial name, inventory identifier or plot outline is attached to them.
function belfry(lite){
 const m=W.craft(),a=W.architecture(m);
 const {ivory,lime,stone,white,gilt,bronze,grey,jade}=W.palette;
 const n=lite?6:10;
 const body=[.782,.655,.505,3],shade=[.144,.184,.193,0];
 m.box(0,-.56,0,7.518,10.572,7.518,body);
 a.cornice(0,.05,0,8.64,8.64,.889);
 a.cornice(0,8.831,0,7.944,7.944,1.38);
 a.cornice(0,17.996,0,8.61,8.61,1.136);
 for(let j=0;j<4;j++){
   const yaw=j*PI*.5,{p,box}=a.plane(0,0,0,yaw);
   box(3.377,.61,3.377,1.116,8.312,1.116,stone);
   box(0,3.481,3.798,2.816,3.922,.138,ivory);
   box(0,3.598,3.846,2.393,3.609,.129,shade);
   for(let i=-1;i<=1;i++)box(.749*i,3.666,3.986,.116,3.497,.216,bronze);
   a.column(...p(3.432,10.107,3.432),7.853,.587,lime,n);
   a.vault(...p(0,14.249,3.417),yaw,2.934,3.289,.493,1.13,'round',ivory,body,true,10);
   a.finial(...p(3.605,19.098,3.605),2.538,stone);
   box(.0,17.721,3.681,7.42,.356,1.384,gilt);
 }
 m.disc(0,19.132,0,4.417,.93,white,18);
 m.disc(0,19.931,0,4.1,.58,gilt,18);
 a.dome(0,20.439,0,4.081,6.711,jade,18);
 m.lathe(0,14.703,0,[[0,1.14],[.33,.947],[1.47,.647],[1.742,.447],[1.834,.092],[3.311,.084]],bronze,12);
 m.ball(0,14.497,0,.18,.384,.18,bronze,7);
 return m;
}
function arcade(lite){
 const m=W.craft(),{column,vault}=W.architecture(m);
 const {stone,ivory,white,gilt,grey}=W.palette;
 const n=lite?6:9;
 for(const z of [-1.721,1.721]){
    for(const s of [-1,1])column(3.613*s,-.02,z,4.841,.384,ivory,n);
    vault(0,4.544,z,0,3.224,2.886,.421,.933,'round',ivory,stone,true,9);
    m.box(0,7.746,z,7.741,.342,1.06,white);
    m.box(0,8.081,z,7.841,.127,1.184,gilt);
 }
 m.box(0,7.933,0,7.831,.492,4.743,stone);
 m.box(0,8.412,0,7.846,.284,4.927,grey);
 m.box(0,8.671,0,7.778,.166,4.736,ivory);
 return m;
}
function lodge(lite,teal=false){
 const m=W.craft(),art=W.architecture(m);
 const {ivory,white,stone,lime,bronze,gilt,grey,jade}=W.palette;
 const tile=teal?[.17,.307,.268,6]:[.594,.288,.166,6],wall=teal?stone:[.817,.696,.534,3];
 const glass=[.102,.172,.181,0],reveal=[.342,.313,.268,3];
 m.box(0,-.618,0,16.461,11.84,10.126,wall);
 art.cornice(0,.024,0,16.928,10.581,.789);
 art.cornice(0,5.551,0,16.715,10.424,.437);
 art.cornice(0,10.579,0,17.487,10.956,.941);
 for(let i=0;i<4;i++){
   const a=i*PI*.5,{box,p}=art.plane(0,0,0,a);
   const n=i%2?1:2,d=i%2?8.23:5.061;
   for(let j=-n;j<=n;j++){
      const u=j*(n===1?3.064:3.161);
      for(const floor of [1.485,6.581]){
         if(j===0&&i%2===0&&floor<4)continue;
         box(u,floor,d,1.879,3.197,.323,lime);
         box(u,floor+.157,d+.184,1.56,2.828,.166,reveal);
         box(u,floor+.25,d+.277,1.357,2.643,.046,glass);
         box(u,floor+.23,d+.305,.078,2.673,.072,bronze);
         box(u,floor+1.929,d+.303,1.451,.102,.071,bronze);
         box(u,floor+3.142,d+.071,2.136,.167,.425,ivory);
         box(u,floor-.13,d+.133,2.081,.24,.506,white);
         if(!lite)for(const s of [-1,1]){
            box(u+s*1.1,floor+.127,d+.166,.372,2.822,.093,jade);
            for(let k=1;k<4;k++)box(u+s*1.1,floor+.167+k*.669,d+.242,.388,.047,.082,bronze);
         }
      }
   }
   if(i%2===0){
     box(0,.056,d+.127,2.891,4.837,.269,lime);
     box(0,.071,d+.293,2.28,4.54,.182,bronze);
     art.vault(...p(0,3.501,d+.422),a,1.363,1.3,.234,.427,'round',ivory,wall,true,8);
     for(const s of [-1,1]){
        art.column(...p(s*1.453,.065,d+.419),3.593,.215,lime,7);
        box(s*.511,.194,d+.421,.874,3.912,.092,reveal);
        box(s*.12,1.791,d+.511,.078,.501,.086,gilt);
     }
   }
 }
 for(const s of [-1,1]){
    const left=[-9.243,11.564,s*6.113],right=[9.243,11.564,s*6.113];
    const ridge=x=>[x,14.923,0];
    m.quad(left,right,ridge(3.913),ridge(-3.913),tile);
    m.tri([9.243*s,11.553,-6.113],[9.243*s,11.553,6.113],ridge(3.913*s),tile);
    for(const q of [-1,1])m.rod([s*9.243,11.588,q*6.113],ridge(3.913*s),.174,tile,6);
    m.box(s*5.273,12.249,-1.088,.965,2.693,1.02,stone);
    m.box(s*5.273,14.891,-1.088,1.231,.274,1.346,ivory);
 }
 m.rod([-4,14.961,0],[4,14.961,0],.198,tile,7);
 return m;
}
function courtConnection({sample,arc},j){
    const [x,y,z,a,,d]=EV.walks.courts[j];
    const p=(u,h,b)=>[x+u*cos(a)+b*sin(a),y+h,z-u*sin(a)+b*cos(a)];
    const front=p(0,0,d);
    let best=Infinity,start;
    for(let s=2;s<arc;s+=.5){
       const b=sample(s);
       const dist=hypot(b[0]-front[0],b[2]-front[2]);
       if(dist<best){best=dist;start=s}
    }
    const turn=j<5?-1:1;
    const back=sample(start,turn*2.984,.034);
    const approach=W.lerp(back,front,.675);
    approach[1]=W.mix(back[1],front[1],.711);
    const link=pavement([back,W.lerp(back,front,.31),approach,p(0,.017,d-1.237)],6);
    return {start,turn,link};
}
function smallTower(){
    const {stone,lime,ivory,gilt}=W.palette;
    const t=W.craft();
    t.box(0,-.51,0,7.6,10.793,7.6,stone);
    for(const s of [-1,1])for(const side of [-1,1])t.box(s*3.24,10.26,side*3.24,1.22,7.86,1.22,lime);
    t.box(0,17.632,0,8.417,1.61,8.417,ivory);
    t.lathe(0,19.158,0,[[0,4.476],[1.33,4.476],[1.331,4.09,W.palette.jade],[4.85,3.767,W.palette.jade],[7.158,2.154,W.palette.jade],[7.97,.693,W.palette.jade],[10.23,.076,gilt]],ivory,10);
    return t;
}
function smallArch(){
    const {ivory,lime,stone}=W.palette;
    const t=W.craft();
    for(const s of [-1,1])for(const z of [-1.7,1.7])t.box(s*3.612,0,z,.857,5.134,.857,ivory);
    for(const z of [-1.7,1.7]){
      const edge=u=>[u,4.75+2.739*Math.sqrt(max(0,1.-u*u/10.486)),z];
      for(let j=0;j<6;j++){
         const a=-3.242+j*1.081,b=a+1.081;
         t.quad(edge(a),edge(b),[b,8.47,z],[a,8.47,z],lime);
      }
    }
    t.box(0,7.911,0,7.846,.932,4.936,stone);
    return t;
}
function smallHouse(teal=true){
    const {stone,ivory}=W.palette;
    const roof=teal?W.palette.jade:[.594,.288,.166,6],wall=teal?stone:[.817,.696,.534,3];
    const t=W.craft();
    t.box(0,-.621,0,16.75,11.942,10.14,wall);
    t.box(0,10.597,0,17.497,.93,10.931,ivory);
    for(const s of [-1,1]){
       const corners=x=>[x,11.56,s*6.11],ridge=x=>[x,14.923,0];
       t.quad(corners(-9.24),corners(9.24),ridge(3.91),ridge(-3.91),roof);
       t.tri([9.24*s,11.56,-6.11],[9.24*s,11.56,6.11],ridge(3.91*s),roof);
       for(let j=-2;j<=2;j++)for(const floor of [1.36,6.436])
         t.box(3.161*j,floor,s*5.142,1.813,3.187,.188,W.palette.slate);
    }
    return t;
}

function smallLamp(){
 const m=W.craft(),{bronze,gilt,lantern}=W.palette;
 m.lathe(0,0,0,[[-1,.379],[.3,.261],[1.242,.121],[3.921,.096],[4.218,.286,gilt],[4.865,.347,lantern],[5.231,.034,bronze]],bronze,5);
 return m;
}
function facade(high,low,limit,bounds){
 const calls=W.repeats(high,bounds);
 function finish(){
    const {vertices:shape,indices}=low.finish();
    return {...calls.finish(),centerY:8.34,detailLevels:[{shape,indices,distance:limit}]};
 }
 return {add:calls.add,finish};
}
function west(field){
 const bounds=[-437,108,-8,403],lite=field.n===513;
 const route=pavement(EV.walks.west);
 const {road,arc,sample}=route;
 const {stone,ivory,white,lime,path,gilt,grey,bronze,leaf}=W.palette;
 const m=W.craft(),art=W.architecture(m),garden=W.garden(field,7938);
 const lamps=facade(W.lamps(),smallLamp(),105,bounds),tower=facade(belfry(lite),smallTower(),211,bounds);
 const bay=facade(arcade(lite),smallArch(),182,bounds);
 const houses=[false,true].map(teal=>facade(lodge(lite,teal),smallHouse(teal),267,bounds));
 const random=W.random(352247),range=(a,b)=>a+(b-a)*random();
 const paving=[.711,.645,.592,4],sand=[.632,.538,.408,3],grass=[.291,.382,.143,7];
 lay(m,road.slice(0,-16),3.837,paving);
 // A low arrival fan joins the existing palace landing.
 m.disc(-786.247,111.312,80.167,10.428,1.157,ivory,52);
 m.disc(-786.247,112.464,80.167,9.986,.047,paving,52);
 for(const r of [9.41,9.75])m.loop(-786.247,112.504,80.167,r,.049,gilt,58,5);
 const entries=[];
 for(const [j,[x,y,z,a,w,d]] of EV.walks.courts.entries()){
    const {box,p}=art.plane(x,y,z,a);
    const {start,turn,link}=courtConnection(route,j);
    entries.push([start,turn]);
    lay(m,link.road,2.674,[.725,.633,.506,4]);
    for(const side of [-1,1]){
       for(let i=2;i<link.road.length-1;i+=2){
          const r=link.road[i],b=r.at(2.932*side,-.373);
          m.box(...b,.516,.955,.562,stone,r.a);
          m.box(b[0],b[1]+.941,b[2],.624,.145,.667,ivory,r.a);
          if(i===8)lamps.add(...r.at(side*2.92,.913),r.a,.742);
       }
       for(let i=0;i<link.road.length-1;i++){
          const l=link.road[i].at(2.932*side,.631),r=link.road[i+1].at(2.932*side,.631);
          m.rod(l,r,.123,ivory,5);
       }
    }
    // Stone retaining courses and cross aisles divide the sloped gardens.
    box(0,-4.63,0,w*2,4.58,d*2,stone);
    box(0,-.362,0,2*w+.536,.336,2*d+.536,ivory);
    box(0,-.045,0,w*2,.045,d*2,path);
    box(0,.004,0,5.923,.017,d*2,paving);
    box(0,.007,.583,w*2,.023,4.889,paving);
    const apron=d*.51+1.116;
    for(const side of [-1,1]){
       for(let k=0;k<3;k++){
          const off=3.724+(w-5.286)*(k+.5)/3;
          const broad=(w-5.286)/3-1.06,deep=d-6.59,at=u=>p(side*off,.054,u+apron);
          box(side*off,.002,apron,broad+.54,.184,deep+.527,lime);
          box(side*off,.156,apron,broad,.08,deep,grass);
          const petals=garden.petals[(j+2*k+(side+1)*2)%7];
          for(let q=0;q<(lite?10:18);q++){
             const u=side*off+range(-.39,.39)*broad,v=apron+range(-.407,.407)*deep;
             garden.shrub(...p(u,.211,v),range(1.2,2.631),range(.662,1.59),garden.olive,q%3?petals:null,4);
          }
          if(k===1){
            const loc=at(0);
            m.disc(...loc,2.268,.312,ivory,14);
            garden.spire(loc[0],loc[1]+.23,loc[2],range(7,12),.125);
          }
       }
       const length=w-3.17;
       box(side*(w-length/2),.019,d-.284,length,.886,.472,sand);
       box(side*(w-length/2),.847,d-.284,length,.133,.645,ivory);
       for(const offset of [4.043,w-1.527]){
          const loc=p(side*offset,0,d-1.935);
          garden.spire(...loc,range(10,17),.113);
       }
       if(j%3===0||w<27||side===1&&j%3===1)tower.add(...p(side*(w-6.12),.012,-d+5.834),a,j===5?.776:range(.828,1.114));
       else houses[(j+(side<0?1:0))%2].add(...p(side*(w-9.41),.012,-d+5.916),a,d<=19?.838:range(.87,1.013),range(.851,1.093));
       box(side*(w-.26),-.01,0,.569,.67,d*2,stone);
       box(side*(w-.26),.642,0,.711,.176,d*2,ivory);
       // A stone seat and its own pair of pedestal feet face the beds.
       const seat=side*(w-.968);
       for(const t of [-1,1])box(seat,.003,.583+t*1.344,.68,.461,.379,lime);
       box(seat,.467,.583,.779,.147,3.962,ivory);
    }
    const size=j===5||d<20?.834:1.;
    houses[j%2].add(...p(0,.009,-d+5.746),a,size,range(.928,1.082));
    const count=2*Math.floor(w*.113)+1;
    for(let i=0;i<count;i++){
       bay.add(...p((i-(count-1)/2)*7.213,.013,-4.593),a,1.,range(.861,1.037));
    }
    for(const side of [-1,1])lamps.add(...p(side*3.16,.037,d-1.068),a,.846);
 }

 for(const sign of [-1,1]){
   const blocked=s=>abs(s-636.44)<12.77||entries.some(([e,k])=>k===sign&&abs(e-s)<9.167);
   for(let s=17.43;s<arc-42;s+=21.13){
      if(blocked(s))continue;
      const loc=sample(s,sign*3.692,.049);
      lamps.add(...loc,sign*PI*.5,.819);
      if(s>=arc-87)continue;
      if(!blocked(s+3)){
         const [x,,z]=sample(s+3,sign*6.876);
         if(s%80<19)garden.tree(x,z,range(6.4,9.914),s%100<55?'cherry':'oak');
         else garden.spire(x,field.height(x,z),z,range(7.78,15.106),range(.103,.163));
      }
   }
   for(let i=0;i<(lite?326:539);i++){
      const s=range(14,arc-44);
      if(blocked(s))continue;
      const [x,,z]=sample(s,sign*range(4.93,8.962));
      const y=field.height(x,z);
      const hue=Math.floor((s*.041+3+sign*1.373)%7);
      if(i%4===1)garden.shrub(x,y,z,range(1.428,2.813),range(.692,1.791),garden.olive,i%3?garden.petals[hue]:null,4);
      else garden.tuft(x,y,z,range(.388,1.441),9+i%4,garden.green,garden.petals[hue]);
   }
 }
 return [m.finish({bounds}),...garden.finish(bounds),...[tower,lamps,bay,...houses].map(row=>row.finish())];
}
// Scenic buildings flanking the lower garden tracks. Their positions,
// planting exclusions and stair directions come from the same plan.
function orangery(far){
 const m=W.craft(),a=W.architecture(m);
 const {slate,jade,iron,ivory,gilt,bronze,stone}=W.palette;
 const glass=[.242,.421,.429,14],frame=[.143,.243,.202,1],wall=[.716,.643,.52,3];
 const {box,rod,quad}=m;
 const n=far?9:20;
 const arc=(f,z,w=0)=>[-(7.394+w)*cos(f*PI),8.474+(7.18+w)*sin(f*PI),z];
 box(0,-.16,0,15.893,1.533,29.447,wall);
 box(0,1.289,0,16.224,.423,29.911,ivory);
 box(0,1.67,0,14.783,6.857,28.346,glass);
 box(0,8.389,0,15.659,.381,29.294,jade);
 for(let j=0;j<n;j++){
   const t=j/n,k=(j+1)/n;
   quad(arc(t,14.178),arc(k,14.178),arc(k,-14.178),arc(t,-14.178),glass);
   for(const s of [-1,1]){
     const z=s*14.181;
     m.tri(arc(t,z),arc(k,z),[0,8.461,z],glass);
     if(!far)rod([0,8.44,z],arc(k,z),.084,bronze,5);
   }
   if(!far||j%3===1)rod(arc(k,14.433,.082),arc(k,-14.433,.082),.082,jade,5);
 }
 // Copper trusses continue down past the clerestory to the ashlar plinth.
 for(let i=-4;i<=4;i++){
   const z=i*3.565;
   const wide=i%2===0;
   const r=wide?.179:.094;
   if(!far||wide)m.tube(W.span(n,t=>arc(t,z,.092)),r,wide?frame:bronze,far?4:6);
   for(const s of [-1,1]){
      box(s*7.476,1.548,z,r*2,6.97,r*2,frame);
      if(far)continue;
      for(const y of [3.47,6.83])box(s*7.459,y,z,.156,.151,3.572,iron);
      if(i<4)box(s*7.43,1.62,z+1.781,.073,6.761,.09,bronze);
      if(wide)a.column(s*7.793,1.624,z,6.984,.236,stone,7);
   }
 }
 for(const s of [-1,1]){
   const z=s*14.357;
   box(0,1.531,z,5.974,6.289,.57,wall);
   box(0,1.699,z+s*.287,4.921,5.732,.516,slate);
   box(0,1.699,z+s*.637,.114,5.732,.114,gilt);
   box(0,7.592,z,7.217,.628,1.512,ivory);
   if(!far){
      for(let k=-2;k<=2;k++)box(k*.947,2.141,z+s*.587,.112,4.818,.268,bronze);
      for(const u of [-1,1])a.column(u*2.946,1.581,z+s*.448,6.016,.35,ivory,7);
      a.finial(0,15.782,z,3.296,bronze);
   }
   for(let j=0;j<5;j++)box(0,.334*j,z+s*(1.183-j*.265),7.819-j*.286,.351,2.638-j*.486,stone);
 }
 // Enter along the broad front as well as through the end walls.
 for(const s of [-1,1]){
   const entry=a.plane(0,0,0,s*PI*.5);
   const {p,box}=entry;
   box(0,.127,7.783,5.53,6.963,1.162,frame);
   box(0,.154,8.46,4.47,6.301,.24,slate);
   box(0,6.562,8.791,6.471,.543,2.183,ivory);
   box(0,7.103,8.782,6.692,.193,2.359,jade);
   for(const side of [-1,1]){
      if(far)box(side*2.573,.237,9.332,.538,6.41,.569,stone);
      else a.column(...p(side*2.573,.168,9.332),6.444,.318,ivory,7);
      box(side*1.085,.287,8.592,2.087,6.117,.136,glass);
      box(side*.084,.306,8.677,.081,6.116,.139,gilt);
      if(!far)for(let j=1;j<=4;j++)box(side*1.085,j*1.227,8.658,2.153,.102,.136,bronze);
   }
   box(0,.034,8.582,6.582,.237,3.327,stone);
 }
 box(0,15.471,0,.781,.368,29.312,gilt);
 return m;
}
function galleryWing(far){
 const m=W.craft(),arch=W.architecture(m),{box,rod,quad}=m;
 const {ivory,stone,lime,bronze,white,grey,slate,jade}=W.palette;
 const roof=[.574,.265,.139,6],body=[.844,.713,.578,3],shade=[.161,.185,.178,3];
 const w=22.369,z=5.86;
 box(0,-.12,0,w*2,15.471,z*2,body);
 box(0,7.385,0,45.638,.674,12.456,stone);
 box(0,14.6,0,45.879,.918,12.898,ivory);
 for(const side of [-1,1]){
   const yard=arch.plane(0,0,0,side===1?0:PI);
   const ridge=x=>[x,19.825,0],eave=x=>[x,15.531,side*6.92];
   const edge=23.338;
   quad(eave(-edge),eave(edge),ridge(16.737),ridge(-16.737),roof);
   m.tri([side*edge,15.531,-6.92],[side*edge,15.531,6.92],ridge(16.737*side),roof);
   for(const s of [-1,1]){
      rod(eave(s*edge),ridge(16.737*s),.185,roof,5);
      box(21.986*s,.2,side*5.891,.717,14.378,.781,lime);
      if(!far&&s===1){
         for(const floor of [1.617,9.07])for(const col of [-2.271,2.271])
            box(side*w,floor,col,.146,3.931,1.875,slate);
      }
   }
   for(let j=-5;j<=5;j++){
      const x=j*3.969;
      for(const h of [1.116,9.23]){
         const door=j===0&&h<5;
         if(!far)yard.box(x,door?.027:h-.163,z,door?3.635:2.392,door?5.996:4.561,.223,lime);
         yard.box(x,door?0:h,z+.129,door?3.114:1.937,door?5.629:4.042,.143,door?bronze:shade);
         if(far)continue;
         yard.box(x,h+.103,z+.258,.087,3.864,.082,stone);
         yard.box(x,h+2.914,z+.259,1.937,.1,.097,stone);
         if(!door){
            yard.box(x,h-.203,z+.239,2.686,.244,.637,ivory);
            yard.box(x,h+4.277,z+.202,2.661,.193,.427,white);
            for(const sign of [-1,1])yard.box(x+sign*1.357,h,z+.111,.498,4.042,.141,jade);
         }
      }
   }
   box(side*11.326,16.213,-1.13,1.259,4.311,1.337,stone);
   box(side*11.326,20.291,-1.13,1.75,.368,1.619,ivory);
 }
 rod([-17,19.821,0],[17,19.821,0],.198,roof,6);
 // A deep, open arcade fronts the lawn.
 for(let i=-3;i<=3;i++){
    const x=i*6.397;
    if(far)box(x,0,9.944,.923,5.552,.942,ivory);
    else arch.column(x,0,9.944,5.554,.414,ivory,8);
    if(i===3)break;
    if(far)box(x+3.198,7.538,9.944,6.397,.901,1.013,stone);
    else arch.vault(x+3.198,5.281,9.944,0,2.793,2.437,.447,1.061,'round',ivory,body,true,10);
 }
 box(0,8.104,8.276,39.997,.704,5.369,lime);
 box(0,8.806,8.279,40.26,.249,5.547,grey);
 box(0,9.045,10.426,39.99,.633,.452,stone);
 box(0,9.671,10.426,40.13,.156,.552,ivory);
 if(!far)for(let i=-6;i<=6;i++)box(i*3.229,9.05,10.428,.522,1.064,.605,ivory);
 return m;
}

// Small houses descend in groups along the paved walks. Each surveyed
// terrace is in world coordinates, independent of the plot catalog.
// Centre, level, bearing (toward the path), half-width and half-depth.
const lanes=[
 [-692.34,47.734,637.04,-2.62267,34,15],
 [383.94,62.026,540.03,0.05931,34,15],
 [260.13,71.387,614.6,1.39219,27,12],
 [-610.35,85.788,204.09,3.70858,27,12],
 [-152.35,49.912,558.91,3.48297,27,12],
 [-564.51,60.48,553.46,6.0826,34,15],
 [-326.86,57.984,660.56,5.80528,27,12],
 [278.54,81.427,198.86,-0.15855,27,12],
 [680.27,44.234,524.49,-3.06555,27,12],
 [-258.16,50.711,608.19,0.49914,27,12],
 [470.4,65.613,585.19,-3.00042,27,12],
 [-711.8,72.56,342.76,4.06162,34,15],
 [-727.29,86.788,219.97,1.24288,34,15],
 [-220.83,84.742,92.05,3.78716,27,12],
 [132.97,73.738,310.92,-1.64969,27,12],
 [-393.84,97.241,105.37,3.48936,27,12],
 [-333.04,47.806,529.12,3.03436,27,12],
 [763.35,53.143,517.6,-2.99773,27,12],
 [-448.54,57.3,483.61,0.13363,27,12],
 [593.93,60.403,606.27,2.1584,27,12]
];
const edges=lanes.map(([x,,z,a,w,d])=>({x,z,c:cos(a),s:sin(a),w,d}));
// Scenic stone crossing on the upper river. The full 108 m opening
// is clear of piers, even on the coarser relief. All terminal masonry
// rests on dry banks. These are landscape features, never catalog sites.
const crossing={x:189,y:121.28,z:-480,r:54};
const riverCourts=[
   // Centre X, level, centre Z, half spans and depth of retaining walls.
   [120,121.28,-480,15,18,16],[255,121.28,-480,12,17,18],
   [42,104.17,-480,20,10,12],[6,105.26,-468,16,26,23],
   [290,125.08,-479,16,16,16]
];
// Shared survey for the paving, tree setback and walker. The elevation
// profile clears both terrain grids. Follow smooth grades over individual
// stair treads so the camera never bounces with the risers.
let fern;
function fernRoute(){
 if(fern)return fern;
 const centre=pavement([EV.walks.east[0],
    [85,88.34,-70.36],[90,88.39,-71.14],[95,88.37,-73.4],[98,88.28,-78],
    [101,88.25,-87],[104,88.42,-101],[110,88.84,-124],[108,89.12,-149],
    [103,86.44,-171],[94,83.08,-192],[87,80.89,-216],[68,75.72,-240],
    [46,70.51,-258],[24,64.92,-279],[11,62.46,-306],[13,65.98,-339],
    [24,70.36,-369],[31,75.16,-400],[34,84.87,-428],[40,96.69,-453],
    [42,103.83,-469],[43,104.17,-473.6],[45,104.17,-476.8],[49,104.17,-479.2],
    [53,104.17,-480],[61.93,104.17,-480]
 ],8);
 const {x:X,y:Y,z:Z,r}=crossing;
 const points=centre.road.map(({x,y,z})=>[x,z< -470?104.17:y,z]);
 points.push([82.49,112.645,Z],[84.64,112.645,Z],[105,Y,Z],[X-r,Y,Z]);
 for(let i=1;i<=96;i++){
    const t=2*i/96-1;
    points.push([X+t*r,Y+3.52*(1-t*t),Z]);
 }
 points.push(...W.path([[244,Y,Z-.271],[246.192,Y,Z-1.706],[247.18,Y,Z-4.672],
    [247.248,Y,Z-8.5],[247.21,Y,Z-14.672]],6));
 const path=pavement(points,1);
 const at=x=>path.road.find(p=>p.z<=Z+.1&&p.x>=x).s;
 const terrace=at(53),arch=at(189);
 fern={...path,centre,terrace,arch};
 return fern;
}
// A continuous footpath starts at the north parapet of Fern Crossing.
// Coordinates are scenic centre lines, independent of the plot catalog.
// Use this same survey for treads, overhead cameras and forest clearance.
let ridge;
function ridgeRoute(){
 if(ridge)return ridge;
 const points=[
   [247.21,121.28,-494.672],[247.2,121.28,-500],[249,123.21,-511],
   [255,127.15,-525],[263,131.4,-535],[278,134.79,-546],
   [291,136.202,-557],[299,135.31,-570],[299,131.33,-589],
   [296,127.36,-605],[298,123.83,-620],[305,123.9,-628],
   [315,123.9,-632],[325,123.9,-632],[337,125.8,-635],
   [351,128.31,-643],[369,129.44,-652],[390,134.56,-662],
   [412,141.633,-668],[431,146.37,-671],[446,151.21,-676],
   [457,158.51,-685],[463,168.42,-701],[473,177.67,-714],
   [489,187.62,-722],[505,197.42,-730],[523,209.023,-741],
   [542,221.093,-752],[561,233.41,-765],[578,244.861,-778],
   [583,252.26,-790],[581,257.98,-800],[572,262.529,-807],
   [558,264.055,-811],[550,265.321,-818],[549.4,266.71,-827.8],
   [555,267.74,-836.8],[563.11,269.82,-841.96],[578,275.78,-845],
   [591,281.93,-847],[600,287.871,-854],[603.22,290.462,-861],
   [603.22,290.462,-869.53]
 ];
 const grade=pavement(points,8);
 const at=i=>grade.road[8*i].s;
 // Divide the long climb into flights with level resting places. Keep
 // the original survey for the walking sightline and distribute each
 // landing's rise across the two adjacent flights.
 const levels=[];
 for(let i=18;i<=41;i++){
    const count=i===41?1:max(1,Math.round((at(i+1)-at(i))/9.31));
    for(let j=0;j<count;j++){
       const s=at(i)+(at(i+1)-at(i))*j/count;
       const flat=s<at(19)||s>at(40)?0:.755;
       levels.push({s,flat});
    }
 }
 const distances=grade.road.map(p=>p.s);
 for(const {s,flat} of levels)if(flat)distances.push(s-flat,s+flat);
 distances.sort((a,b)=>a-b);
 const nodes=[];
 for(let j=0;j<distances.length;j++){
    const s=distances[j];
    if(j>0&&s-distances[j-1]<1e-6)continue;
    const p=grade.sample(s);
    const i=levels.findIndex(b=>b.s>=s);
    if(i>0){
       const a=levels[i-1],b=levels[i];
       const u=W.clamp((s-a.s-a.flat)/(b.s-a.s-a.flat-b.flat),0,1);
       p[1]=grade.sample(a.s+u*(b.s-a.s))[1];
    }
    nodes.push(p);
 }
 const path=pavement(nodes,1);
 // Round each break in grade over the nearby steps. Integrating the
 // slope change with a cosine window avoids a camera kick at landings,
 // even at 7x. A constant grade stays exactly on its original line.
 const curve=path.road,reach=2.375;
 const slopes=curve.map((p,i)=>i?(p.y-curve[i-1].y)/(p.s-curve[i-1].s):0);
 path.eyeLevel=s=>{
    let lo=0,hi=curve.length;
    while(lo<hi){
       const m=(lo+hi)>>1;
       if(curve[m].s<s-reach)lo=m+1;
       else hi=m;
    }
    let height=path.sample(s)[1];
    for(let j=lo;j<curve.length&&curve[j].s<s+reach;j++){
       const t=abs(s-curve[j].s)/reach;
       height+=((slopes[j+1]||0)-slopes[j])*reach*((1-t)**2*.25-(1+cos(PI*t))/(2*PI*PI));
    }
    // A slight lift on the high steps keeps the inside of each bend
    // clear when walking off-centre. Match both adjoining terraces.
    const u=W.clamp(min(s-at(17),path.arc-s)/18,0,1);
    return height+.035*(1-cos(PI*u));
 };
 path.sightline=grade.sample;
 path.landings=levels;
 const land=at(10)-2.63;
 const close=(x,z,h=0)=>{
    if(x<218||x>631||z> -468||z< -894)return false;
    // Include the spreading crowns and the outer sweep of wind-bent tips.
    const reach=3.526+min(18.7,h*.694);
    const {road}=path;
    for(let i=0;i<road.length;i+=4){
       const q=road[i],end=min(i+4,road.length-1);
       if(abs(q.z-z)>reach+16||abs(q.x-x)>reach+16)continue;
       for(let j=i;j<end;j++){
          const p=road[j],k=road[j+1],dx=k.x-p.x,dz=k.z-p.z;
          const t=W.clamp(((x-p.x)*dx+(z-p.z)*dz)/(dx*dx+dz*dz),0,1);
          if((x-p.x-t*dx)**2+(z-p.z-t*dz)**2<reach*reach)return true;
       }
    }
    return false;
 };
 ridge={...path,at,land,close};
 return ridge;
}
W.ridgeRoute=ridgeRoute;
// Six metres of pale limestone, with ochre risers and a cool band
// beside each coping. Follow the survey over individual stone treads.
// Along the high spur arches leave the ground visible between piers.
function ridgeStone(field){
 const {road,arc,sample,at}=ridgeRoute();
 const bounds=[427,204,-682,334];
 const deck=W.craft(),{quad,box}=deck;
 const lamps=W.repeats(W.lantern(),bounds),garden=W.garden(field,56113);
 const sand=[.789,.684,.552,3],face=[.622,.517,.417,3],cut=[.897,.817,.676,3],
    paving=[.758,.677,.571,4],slate=[.394,.441,.397,4],band=[.636,.492,.301,3];
 const width=2.926,inset=2.459;
 const bays=[[at(23),at(32),13],[at(33),at(41),8]];
 const sides=[-1,1],random=W.random(959);
 for(let i=1;i<road.length;i++){
    const a=road[i-1],b=road[i],rise=b.y-a.y;
    if(b.s<2.28)continue;
    const over=bays.some(([lo,hi])=>a.s>=lo-1e-6&&b.s<=hi+1e-6);
    const n=abs(rise)<.136*(b.s-a.s)?1:Math.ceil(abs(rise)/.17);
    const end=i===road.length-1;
    for(let j=0;j<n;j++){
       const step=n===1?0:rise/(2*n);
       // All visible edges meet the same pair of sloping curbs.
       const q=(k,d,h=0)=>W.lerp(a.at(d,h+.016),b.at(d,h+.016),k/n);
       const lo=(d,h=0)=>q(j,d,h+step),hi=(d,h=0)=>q(j+1,d,h-step);
       const color=W.shade(paving,.916+random()*.137);
       quad(lo(-inset),hi(-inset),hi(inset),lo(inset),color);
       for(const s of sides){
          const left=s*inset,right=s*width;
          quad(lo(left),hi(left),hi(right),lo(right),j===0?cut:sand);
          quad(lo(s*2.267,.006),hi(s*2.267,.006),hi(s*2.366,.006),lo(s*2.366,.006),slate);
       }
       if(step){
          const end=rise>0?lo:hi;
          quad(end(-width),end(width),end(width,-.212),end(-width,-.212),face);
       }
    }
    for(const s of sides){
       const left=s*2.582,right=s*width;
       const join=(a0,h0,a1,h1,c)=>quad(a.at(s*a0,h0),b.at(s*a0,h0),b.at(s*a1,h1),a.at(s*a1,h1),c);
       const h=.786;
       join(2.564,-.108,2.564,h,sand);
       join(2.926,-.174,2.926,h,face);
       join(2.487,h-.022,2.487,h+.144,cut);
       join(3.011,h-.022,3.011,h+.144,sand);
       join(2.487,h+.144,3.011,h+.144,cut);
       join(2.487,h-.022,3.011,h-.022,face);
       const p=a.at(right),q=b.at(right);
       if(!over){
          const foot=v=>[v[0],min(field.height(v[0],v[2])-4.46,v[1]-.391),v[2]];
          quad(a.at(right,.08),b.at(right,.08),foot(q),foot(p),face);
       }
       join(2.951,-.054,2.951,-.431,cut);
       join(2.92,-.352,2.92,-.861,sand);
       if(a.s<2.28||end){
          const cap=end?b:a;
          quad(cap.at(left,-.07),cap.at(right,-.07),cap.at(right,.9),cap.at(left,.9),sand);
       }
    }
 }
 function pier(d){
    const [x,y,z]=sample(d),ground=field.height(x,z);
    const a=sample(d-.323),b=sample(d+.323),angle=atan2(b[0]-a[0],b[2]-a[2]);
    const base=min(ground-11,y-5.51);
    box(x,base,z,5.846,y-base-.986,1.442,face,angle);
    // The pier meets the sloping string course below the treads.
    for(const s of sides){
       const q=s*2.953,left=(v,h)=>sample(d-.866,v,h),right=(v,h)=>sample(d+.866,v,h);
       quad(left(q,-2.11),right(q,-2.11),right(q,-.352),left(q,-.352),face);
    }
    for(const s of sides){
       const [u,,v]=sample(d,s*3.071);
       box(u,base,v,.922,y-base-.457,1.796,sand,angle);
       box(u,y-1.227,v,1.144,.43,2.217,cut,angle);
       box(u,y-.798,v,1.217,.504,2.363,sand,angle);
       box(u,y-.323,v,1.321,.226,2.457,cut,angle);
    }
 }
 for(const [lo,hi,count] of bays){
    const span=(hi-lo)/count,r=span*.5-.589;
    pier(lo);
    for(let k=0;k<count;k++){
       const start=lo+k*span,end=start+span,mid=(start+end)*.5;
       const spring=min(sample(start)[1],sample(end)[1])-r-1.274;
       pier(end);
       const ring=(a,d,dr=0)=>{
          const p=sample(mid+(r+dr)*sin(a),d);
          p[1]=spring+(r+dr)*cos(a);
          return p;
       };
       for(let j=0;j<18;j++){
          const a=(j/18-.5)*PI,b=((j+1)/18-.5)*PI;
          const c=!(j%3)?cut:sand;
          quad(ring(a,-width),ring(b,-width),ring(b,width),ring(a,width),face);
          for(const s of sides){
             const d=width*s,outer=3.128*s;
             const head=u=>sample(mid+r*sin(u),d,-.396);
             const wedge=(j===8||j===9)?.602:.419;
             quad(ring(a,d),ring(b,d),head(b),head(a),face);
             quad(ring(a,d),ring(b,d),ring(b,outer),ring(a,outer),sand);
             quad(ring(a,outer),ring(b,outer),ring(b,outer,wedge),ring(a,outer,wedge),c);
             quad(ring(a,outer,wedge),ring(b,outer,wedge),ring(b,d,wedge),ring(a,d,wedge),face);
          }
       }
       // Return the two ends of each arch to the underside of the deck.
       for(const u of [start+.321,end-.321]){
          const a=sample(u,-width,-.4),b=sample(u,width,-.4);
          quad(a,b,[b[0],spring,b[2]],[a[0],spring,a[2]],face);
       }
    }
 }
 const posts=Math.round((arc-10)/6.6);
 for(let i=0;i<=posts;i++){
    const d=4.45+(arc-10)*i/posts;
    for(const side of sides){
       const [x,y,z]=sample(d,side*2.792);
       const a=sample(d-.18),b=sample(d+.18),angle=atan2(b[0]-a[0],b[2]-a[2]);
       box(x,y-.318,z,.761,1.389,.731,sand,angle);
       box(x,y+1.06,z,.863,.154,.894,cut,angle);
       if(i%4===1)lamps.add(x,y+1.206,z,angle,.686,.93);
       else box(x,y+1.215,z,.592,.083,.617,band,angle);
       if(i<2||d>at(23)||d<72&&side===1)continue;
       for(let j=0;j<3;j++){
          const [u,,v]=sample(d+j*2.461,side*(3.827+random()*.81));
          const ground=field.height(u,v);
          if(ground<y-6.833||ground<field.height(u,v,true)+.114)continue;
          garden.shrub(u,ground-.341,v,2.941,1.381+random()*1.203,garden.olive,i%3?null:garden.petals[(j+i)%6]);
       }
    }
 }
 // Carriage bolts turn the rail back into the stone at both ends.
 // Build short spans for culling, using an overlapping node at joins.
 const rails=[];
 const {bronze,gilt}=W.palette;
 const intervals=4,begin=at(15),finish=at(41)+1.62;
 const stride=(finish-begin)/intervals,per=Math.ceil(stride/2.073);
 for(let i=0;i<intervals;i++){
    const m=W.craft(),lo=begin+stride*i,hi=lo+stride;
    const [x,y,z]=sample((lo+hi)*.5),bounds=[x,y,z,stride*.724];
    for(const side of sides){
       const q=side*2.273;
       const points=road.filter(p=>p.s>lo+.003&&p.s<hi-.003).map(p=>p.at(q,.992));
       points.unshift(sample(lo,q,.992));
       points.push(sample(hi,q,.992));
       if(i===0)points.unshift(sample(lo-.097,side*2.662,.66),sample(lo-.069,q,.768),sample(lo-.048,q,.946));
       if(i===intervals-1)points.push(sample(hi+.048,q,.946),sample(hi+.069,q,.768),sample(hi+.097,side*2.662,.66));
       m.tube(points,.046,bronze,8);
       for(let j=0;j<per;j++){
          const s=lo+stride*(j+.5)/per;
          const p=(d,h)=>sample(s,side*d,h);
          m.tube([p(2.591,.646),p(2.351,.703),p(2.273,.779),p(2.273,.991)],.024,bronze,5);
          m.rod(p(2.583,.646),p(2.522,.658),.089,bronze,8,.037);
          m.rod(sample(s-.041,q,.992),sample(s+.041,q,.992),.054,gilt,8);
       }
    }
    rails.push(m.finish({key:'mosaic',bounds,range:175}));
 }
 return [deck.finish({key:'mosaic',bounds}),lamps.finish(),...rails,...garden.finish(bounds)];
}
W.ridgeStone=ridgeStone;


W.fernRoute=fernRoute;
W.fernBorder=fernBorder;
function fernBorder(x,z,h){
 if(z> -58||z< -482||x< -9||x>131)return false;
 const {road}=fernRoute().centre;
 const reach=5.19+min(6.72,h*.33);
 // Control points are ordered from south to north. Lower bound the
 // search by Z before testing the distance to individual segments.
 let lo=0,hi=road.length;
 while(lo<hi){
    const mid=(lo+hi)>>1;
    if(road[mid].z>z+reach+1)lo=mid+1;else hi=mid;
 }
 for(let i=max(0,lo-1);i<road.length;i++){
    const p=road[i];
    if(p.z<z-reach-1)break;
    if(abs(p.x-x)<reach&&(p.x-x)**2+(p.z-z)**2<reach*reach)return true;
 }
 return false;
}
function fernStairs(m,field,garden,lamps){
 const {road,sample}=fernRoute().centre;
 const {ivory,lime,stone,gilt,grey}=W.palette;
 const amber=[.871,.721,.539,4],side=[.639,.543,.452,3];
 const {quad}=m;
 const width=3.711,first=road[19].s,end=road[21*8+1].s;
 const random=W.random(7763);
 // Flat landings alternate with steps on steeper grades. Neither end
 // of a tread can differ from the smooth grade by more than half a riser.
 for(let i=0;i<road.length-1;i++){
    const a=road[i],b=road[i+1];
    if(a.s<first||a.s>=end)continue;
    const rise=b.y-a.y,run=b.s-a.s;
    const n=abs(rise)<.134*run?1:Math.ceil(abs(rise)/.166);
    const node=(k,d,rel=0)=>W.lerp(a.at(d,rel),b.at(d,rel),k/n);
    for(let j=0;j<n;j++){
       const step=n===1?0:rise/(2*n);
       const before=(d,h=0)=>node(j,d,h+step);
       const after=(d,h=0)=>node(j+1,d,h-step);
       for(const [l,r,c] of [[-width,-2.99,lime],[-2.99,-2.91,grey],[-2.91,2.91,(i+j)%3?amber:stone],[2.91,2.99,grey],[2.99,width,lime]]){
          quad(before(l),after(l),after(r),before(r),c);
       }
       if(step){
          const face=rise>0?before:after;
          quad(face(-width),face(width),face(width,-.211),face(-width,-.211),stone);
       }
       for(const s of [-1,1]){
          const q=s*width;
          quad(before(q),after(q),after(q,-.217),before(q,-.217),stone);
       }
    }
    for(const s of [-1,1]){
       const q=s*width;
       quad(a.at(q,-.119),b.at(q,-.119),b.at(q,-10),a.at(q,-10),side);
       if(i<17*8)continue;
       const w=q+s*.236;
       quad(a.at(w,.677),a.at(w,-10),b.at(w,-10),b.at(w,.677),side);
       quad(a.at(q-.298*s,.672),a.at(q-.298*s,-.167),b.at(q-.298*s,-.167),b.at(q-.298*s,.672),stone);
       quad(a.at(w,.677),b.at(w,.677),b.at(q-.298*s,.672),a.at(q-.298*s,.672),ivory);
    }
 }
 // Tie into the garden walk with a flush oval at the fork.
 const [u,h,v]=sample(first);
 m.disc(u,h-3.61,v,4.634,3.654,lime,24);
 m.disc(u,h+.041,v,3.948,.034,amber,24);
 m.loop(u,h+.076,v,3.126,.075,grey,28,4);
 m.loop(u,h+.075,v,1.471,.047,gilt,21,4);
 const wallStart=17*8;
 for(const sign of [-1,1]){
    const q=3.661*sign;
    const curve=road.slice(wallStart,21*8+2);
    m.tube(curve.map(k=>k.at(q,.736)),.107,ivory,5);
    for(const pt of curve.filter((_,i)=>i%4===0)){
       m.disc(...pt.at(q,-.446),.421,1.331,stone,6);
       m.disc(...pt.at(q,.861),.491,.128,ivory,6);
    }
    for(let j=0;j<19;j++){
       const s=first+10+j*22.156;
       const raised=s>road[wallStart].s;
       const [x,y,z]=sample(s,raised?q:q*.877);
       m.disc(x,y-.228,z,.48,raised?1.09:.381,stone,7);
       lamps(x,y+(raised?.866:.14),z,0,.746,.96);
       const pos=sample(s+3.4,sign*(5.419+random()*2.655));
       const base=field.height(pos[0],pos[2]);
       if(j%4!==1)garden.spire(pos[0],base-.23,pos[2],10.912+random()*7.1,.12,garden.pine);
       for(let k=0;k<4;k++){
          const [x,,z]=sample(s+4+3.379*k,sign*(4.447+random()*.98));
          const y=field.height(x,z);
          if(j<17||x>23)garden.shrub(x,y-.116,z,2.483,1.226+random()*.76,j%2?garden.olive:garden.green,k%3?garden.petals[(j+3)%6]:null,4);
       }
    }
 }
}

function riverMargin(x,z,h){
 if(fernBorder(x,z,h)||ridgeRoute().close(x,z,h))return true;
 if(x< -200||x>488||z< -605||z> -55)return false;
 const b=min(10,1.95+h*.315);
 const {x:X,z:Z,r}=crossing;
 if(x>=55-b&&x<X+r+b&&abs(z-Z)<9.5+b)return true;
 // Clear a narrow opening from the east parapet, leaving the low bank cover.
 if(z< -496&&z> -603&&abs(x-247)<7.56+b&&h>4.94+.036*(-z-495))return true;
 for(const [u,,v,w,d] of riverCourts){
    if(abs(x-u)<w+b&&abs(z-v)<d+b)return true;
 }
 return false;
}
function upperCrossing(field,add){
 const {tower,bay,wings,tile,gallery,lamps}=add;
 const {x:X,y:Y,z:Z,r}=crossing;
 const m=W.craft(),a=W.architecture(m);
 const garden=W.garden(field,1034);
 const {ivory,lime,grey,stone,gilt,bronze,iron,path,jade}=W.palette;
 const warm=[.776,.666,.528,3],brick=[.648,.52,.424,3],flag=[.902,.799,.672,4];
 const {box,p}=a.plane(X,Y,Z);
 const {quad}=m,lite=field.n===513;
 const n=lite?40:64;
 const crown=u=>3.52*(1-(u/r)**2);
 const spring=u=>-18.18+18.09*Math.sqrt(max(0,1-(u/r)**2));
 // Continuous intrados with independently jointed, flared voussoirs.
 for(let j=0;j<n;j++){
    const u=-r*cos(j*PI/n),v=-r*cos((j+1)*PI/n);
    const rib=(w,s,t=0)=>p(w,spring(w)+t,s);
    quad(rib(u,6.32),rib(u,-6.32),rib(v,-6.32),rib(v,6.32),brick);
    const deck=(w,s,t=0)=>p(w,crown(w)+t,s);
    quad(deck(u,6.86),deck(v,6.86),deck(v,-6.86),deck(u,-6.86),path);
    for(const s of [-1,1]){
       const z=6.32*s;
       quad(rib(u,z),rib(v,z),deck(v,z,-.31),deck(u,z,-.31),warm);
       const key=Math.abs(u+v)<6.2;
       const h=key?2.32:1.842,k=key?6.821:6.636;
       const edge=(w,t=0)=>rib(w,k*s,t);
       quad(edge(u),edge(v),edge(v,h),edge(u,h),key?ivory:j%3===1?stone:lime);
       quad(rib(u,z),edge(u),edge(v),rib(v,z),stone);
       quad(rib(u,z,h),edge(u,h),edge(v,h),rib(v,z,h),lime);
       if(j%2===0&&!lite)m.rod(edge(u),edge(u,h),.047,grey,4);
       const bands=[[-1.36,6.384,brick],[-.878,6.47,stone],[-.779,6.611,gilt],
          [-.493,6.741,ivory],[-.331,6.887,grey],[-.194,6.887,stone],[0,6.86,lime],
          [.223,6.848,stone]];
       let bottom=-1.638,b=6.319;
       for(const [top,c,col] of bands){
          quad(deck(u,s*b,bottom),deck(v,s*b,bottom),deck(v,s*c,top),deck(u,s*c,top),col);
          bottom=top;b=c;
       }
       for(const [lo,hi,c] of [[4.38,4.54,grey],[4.61,4.94,flag],[5.81,6.86,lime]]){
          quad(deck(u,s*lo,.021),deck(v,s*lo,.021),deck(v,s*hi,.021),deck(u,s*hi,.021),c);
       }
    }
 }
 // A low parapet of turned bronze balusters and pairs of stone piers.
 for(const s of [-1,1]){
    const z=s*6.367;
    for(const h of [.23,1.333,1.509]){
       m.tube(W.span(32,t=>{const u=(2*t-1)*r;return p(u,crown(u)+h,z)}),
              h<1?.286:h<1.5?.117:.067,h<1?lime:h<1.5?bronze:gilt,5);
    }
    for(let j=-48;j<=48;j++){
       const u=j*r/48,h=crown(u);
       if(j!==0&&j%8===0){
          box(u,h-.134,z,1.45,1.688,1.361,stone);
          box(u,h+1.517,z,1.719,.348,1.655,ivory);
          box(u,h+1.86,z,1.247,.146,1.283,gilt);
          if(j%16===0)lamps(...p(u,h+1.998,z),0,.764);
          else a.finial(...p(u,h+1.987,z),1.2,bronze);
       }else{
          m.rod(p(u,h+.153,z),p(u,h+1.51,z),.093,iron,4);
          if(!lite)m.disc(...p(u,h+.666,z),.173,.333,bronze,5,.12);
       }
    }
 }
 function terrace([x,y,z,w,d,foot]){
    const {box,p}=a.plane(x,y,z);
    box(0,-foot,0,2*w,foot-.543,2*d,W.shade(warm,.845));
    for(const v of [-4.64,-8.96,-13.28]){
       if(v< -foot+.5)continue;
       box(0,v,0,2*w+.543,.413,2*d+.543,brick);
       box(0,v+.41,0,2*w+.613,.126,2*d+.613,stone);
    }
    box(0,-1.477,0,2*w+.56,.714,2*d+.56,stone);
    box(0,-.799,0,2*w+.834,.569,2*d+.834,lime);
    box(0,-.297,0,2*w+.232,.297,2*d+.232,flag);
    for(const s of [-1,1]){
       const gap=x===42&&s>0,exit=x===255&&s<0;
       const n=Math.ceil(2*w/7);
       for(let j=0;j<=n;j++)box(w*(2*j/n-1),-foot,s*d,1.141,foot-1.153,.86,warm);
       if(exit){
          // Leave a clear threshold where the ridge walk leaves the terrace.
          const a=247.21-x;
          for(const [l,r] of [[-w,a-3.21],[a+3.21,w]]){
             box((l+r)/2,0,s*(d-.381),r-l,.724,.767,warm);
             box((l+r)/2,.718,s*(d-.381),r-l+.069,.18,1.066,lime);
          }
       }else for(const q of gap?[-1,1]:[0]){
          const width=gap?w-5:2*w;
          const middle=q*(w-width/2);
          box(middle,0,s*(d-.381),width,.724,.767,warm);
          box(middle,.718,s*(d-.381),width+.2,.18,1.066,lime);
       }
       for(const e of [-1,1]){
          const span=d-6.55;
          box(s*(w-.39),0,e*(d-span*.5),.781,.724,span,stone);
          box(s*(w-.39),.72,e*(d-span*.5),1.067,.18,span+.174,lime);
       }
    }
    // Window-box planting follows the wall courses. Carry narrow
    // strands of ivy down the faces, with shade below the coping.
    const pick=W.random(4215+Math.round(x*19+z));
    const wall=(u,v,du,dv,floor,room)=>{
       const outward=(h,reach)=>p(u+du*reach,h,v+dv*reach);
       const [X,,Z]=outward(0,.287);
       const ground=field.height(X,Z)-y;
       if(ground>=floor-.886)return;
       const level=min(-1.147,floor);
       const cap=outward(level,.774);
       const turn=du?PI*.5:0;
       m.box(...cap,room,.794,1.641,warm,turn);
       m.box(...outward(level+.679,.814),room+.231,.239,1.785,lime,turn);
       m.box(...outward(level+.917,.868),room-.378,.038,1.541,W.shade(grey,.577),turn);
       for(const j of [-1,1]){
          const [a,b,c]=outward(level-1.047,.673);
          m.box(a+dv*j*room*.33,b,c+du*j*room*.33,.713,1.097,1.259,stone,turn);
       }
       for(let j=-1;j<=1;j++){
          const [a,b,c]=outward(level+.819,1.188);
          const shift=j*room*.321;
          const flower=pick()<.22?garden.petals[4]:null;
          garden.shrub(a+dv*shift,b,c+du*shift,2.771,.882+pick()*.593,garden.olive,flower,4);
          const tail=(level-ground)*(.26+.69*pick());
          for(let k=0;k<tail;k+=1.32){
             const [x,q,z]=outward(.263+level-k,k<.3?1.782:.693);
             const drag=shift+.231*sin(k*1.37+j);
             garden.shrub(x+dv*drag,q-.134,z+du*drag,1.883-.83*k/tail,1.691,garden.green,k<2?flower:null,3);
          }
       }
    };
    for(const s of [-1,1]){
       const n=Math.ceil(2*w/7);
       for(let j=0;j<n;j++){
          const u=w*(2*(j+.5)/n-1);
          if(x===42&&s>0&&abs(u)<8)continue;
          wall(u,s*d,0,s,-4.417,2*w/n-1.027);
       }
       if(s>0&&(x===6||x===290))for(const v of [-d*.66,d*.66])wall((x===6?-1:1)*w,v,x===6?-1:1,0,-4.378,6.684);
    }
 }
 for(const court of riverCourts)terrace(court);
 // The west landing climbs from the fern walk. Split the steps at
 // intermediate landings, keeping a clear sightline across the bridge.
 function steps(from,to,y,h,n,width){
    const run=(to-from)/n;
    for(let j=0;j<n;j++){
       const x=from+run*(j+.5),top=y+h*(j+1)/n;
       m.box(x,90,Z,2*width,top-90,run+.017,j%3===2?stone:lime,PI/2);
       for(const s of [-1,1]){
          m.box(x,90,Z+s*(width+.37),run+.026,top-89.32,.751,warm);
          m.box(x,top+.684,Z+s*(width+.37),run+.083,.158,.965,ivory);
       }
    }
 }
 steps(61.93,82.49,104.17,8.475,51,5.25);
 steps(82.48,84.64,112.645,0,1,5.25);
 steps(84.63,105.043,112.645,8.635,52,5.25);
 steps(266.98,274.026,Y,3.8,23,5.);
 steps(21.84,25.11,105.26,-1.09,7,4.91);
 // Covered arcades are hollow along the axis of the crossing.
 for(const [x,s] of [[124,-1],[253,1]]){
    bay(x,Y,Z,PI/2,1.634,1.051);
    for(const side of [-1,1]){
       const k=s<0?1.132:.884;
       if(s<0)tower(x,Y,Z+side*11.422,PI*.5,k,.962);
       else{
          bay(x,Y,Z+side*10.88,PI/2,1.137,1.038);
          a.dome(x,Y+9.83,Z+side*10.88,2.912,3.637,jade,12,false);
       }
       const x0=x+s*8.49;
       for(let j=0;j<4;j++)
          garden.shrub(x0,Y+.01,Z+side*(7.31+2.227*j),2.162,1.684,garden.olive,j===1?garden.petals[3]:null);
       garden.spire(x0,Y,Z+side*13.464,14.71,.122,garden.pine);
    }
    a.dome(x,Y+14.313,Z,3.887,4.15,jade,16);
 }
 gallery(3.6,105.283,-468,PI/2,1.06,.974);
 tile(297.33,125.094,-485.36,-PI/2,1.092,1.004);
 wings(286.57,125.12,-469.58,0,.903,1.01);
 for(const s of [-1,1]){
    for(let j=0;j<4;j++){
       const x=26.31+6.88*j+(j>1?10.795:0);
       const z=Z+7.65*s;
       m.box(x,104.172,z,6.769,.473,2.68,stone);
       m.box(x,104.627,z,6.856,.112,2.829,ivory);
       m.box(x,104.73,z,6.391,.065,2.385,W.shade(grey,.541));
       garden.spire(x,104.764,z,11.37+4*sin(j*4.1+s),.127,garden.pine);
       for(let k=-1;k<=1;k++)garden.shrub(x+k*2.291,104.67,z,2.382,1.314,garden.green,k?null:garden.petals[4]);
    }
    for(let j=0;j<5;j++){
       const x=66+j*8.941,z=Z+s*8.672;
       garden.spire(x,field.height(x,z)-.21,z,13.3+4.3*sin(1.23*j+s),.113,garden.pine);
    }
 }
 fernStairs(m,field,garden,lamps);
 const bounds=[139,105,-304,323];
 return W.labelled('fern-crossing',m.finish({bounds}),...garden.finish(bounds));
}

function courtTrees(x,z,h){
 if(riverMargin(x,z,h))return true;
 if(z<37||z>728||x< -805||x>830)return false;
 for(const t of edges){
    const dx=x-t.x,dz=z-t.z;
    if(abs(dx)>53||abs(dz)>53)continue;
    const u=abs(dx*t.c-dz*t.s),v=dz*t.c+dx*t.s;
    const b=min(9,2+h*.29);
    if(u<t.w+b&&abs(v)<t.d+b||u<7+b&&v>=t.d&&v<t.d+12+b)return true;
 }
 return false;
}
// Daylight enters the hillside foundations through arched grilles.
// These are shallow recesses. The walkable rooms stay on their original
// floor plans. The far model retains the shadow and masonry silhouette.
function foundationArch(simple){
 const m=W.craft(),{stone,ivory,bronze,iron}=W.palette;
 const ashlar=W.shade(stone,.924),dark=W.shade(iron,.684);
 const n=simple?7:17,r=1.931,h=1.662,b=.411,depth=.42;
 const radial=(t,k,z)=>[-cos(t*PI)*(r+k),sin(t*PI)*(h+k),z];
 const fill=[.106,.137,.135,0];
 m.box(0,-2.948,.147,2*r,2.95,.189,fill);
 for(let j=0;j<n;j++){
    const t=j/n,v=(j+1)/n;
    const z=depth+(simple?0:Math.abs(j-8)<1?.112:.026*sin(4.8*j));
    const p=(d,s)=>radial(t,d,s),q=(d,s)=>radial(v,d,s);
    m.tri([0,-.006,.241],q(.001,.241),p(.001,.241),fill);
    const finish=W.shade(ashlar,.958+.059*cos(3.52*j));
    m.quad(p(0,z),q(0,z),q(b,z),p(b,z),finish);
    m.quad(p(0,z),p(0,-.041),q(0,-.041),q(0,z),W.shade(ashlar,.626));
    m.quad(p(b,z),q(b,z),q(b,-.035),p(b,-.035),finish);
    if(simple)continue;
    m.quad(p(0,z),p(b,z),p(b,depth-.038),p(0,depth-.038),W.shade(stone,.72));
    m.quad(p(b-.071,z+.044),q(b-.071,z+.044),q(b+.009,z+.044),p(b+.009,z+.044),ivory);
    m.quad(p(.07,z+.031),q(.07,z+.031),q(.143,z+.031),p(.143,z+.031),W.shade(stone,1.04));
    if(j%2===1)m.tube([[0,0,.269],radial((j+.5)/n,.004,.269)],.036,bronze,4);
 }
 for(const s of [-1,1]){
    m.box(s*(r+.202),-3.17,.164,.438,3.271,.52,ashlar);
    if(simple)continue;
    m.box(s*(r+.215),-.184,.236,.674,.208,.601,ivory);
    m.box(s*(r+.225),-.266,.197,.573,.089,.585,bronze);
    m.box(s*(r+.351),-2.966,.399,.094,2.792,.125,ivory);
 }
 if(!simple){
   for(const k of [.567,.836])m.tube(W.span(14,t=>[-r*k*cos(t*PI),h*k*sin(t*PI),.278]),.043,bronze,5);
   for(const y of [-1.703,-.99,-.062])m.box(0,y,.279,3.871,.072,.066,iron);
   for(let j=-5;j<=5;j++)m.box(.345*j,-2.818,.264,.062,2.791,.074,bronze);
   m.box(0,-.068,.28,3.9,.076,.111,ashlar);
   m.box(0,-3.065,.28,4.992,.357,.776,ashlar);
   m.box(0,-2.801,.254,5.177,.126,.858,ivory);
   m.box(0,1.622,.405,.382,.516,.338,W.shade(stone,.98));
   m.box(0,2.072,.436,.497,.109,.356,ivory);
 }
 return m;
}
function retainingPier(simple){
 const m=W.craft(),{stone,ivory,grey}=W.palette;
 m.box(0,-12,.106,1.164,12,.725,W.shade(stone,.894));
 m.box(0,-.287,.164,1.52,.29,.983,ivory);
 if(!simple){
    m.box(0,-.397,.159,1.328,.147,.878,grey);
    m.box(0,-.712,.162,1.262,.334,.749,W.shade(stone,.902));
    m.box(0,-.787,.132,1.418,.127,.905,ivory);
    for(const y of [-3.739,-6.481]){
      m.box(0,y,.137,1.34,.181,.861,W.shade(stone,.927));
      m.box(0,y+.129,.169,1.39,.081,.899,ivory);
    }
    // A wider battered foot below the string course.
    m.quad([-.57,-3.712,.466],[.57,-3.712,.466],[.768,-8.83,.98],[-.768,-8.83,.98],W.shade(stone,.782));
    for(const s of [-1,1])m.quad([.57*s,-3.712,-.12],[.57*s,-3.712,.469],[.768*s,-8.83,.98],[.768*s,-8.83,-.12],W.shade(stone,.707));
 }
 return m;
}
// The forecourt sits above sloping ground. Sample each wall separately
// so low walls have a planted toe and the exposed ones gain a stone
// ledge, buttresses and basement windows. Leave both stair cheeks free.
function hillside(m,field,bounds,group){
 const {stone,grey,ivory,leaf}=W.palette;
 const greenery=W.garden(field,331981),lite=field.n===513;
 const windows=group(foundationArch(false),foundationArch(true),126);
 const pier=group(retainingPier(false),retainingPier(true),113);
 const art=W.architecture(m);
 const soil=[.249,.212,.142,0],wall=W.shade(stone,.77);
 const washed=W.shade(stone,.921),dense=W.shade(leaf,.861);
 const layers=lite?3:5;
 function facadeAt(x,y,z,angle,w,d,stairs,site){
    for(let j=0;j<4;j++){
       const a=angle+PI*.5*j,b=j%2?d:w,s=j%2?w:d;
       const g=art.plane(x+sin(a)*s,y,z+cos(a)*s,a);
       const {box,p}=g;
       const ground=(u,v)=>{
          const [X,,Z]=p(u,0,v);
          return W.surveyPair(field,X,Z)[0]-y;
       };
       const bays=j%2?2:4;
       const span=b-1.383,step=span*2/bays;
       const hue=(site*17+j*3)%7;
       const random=W.random(298756+237103*site+37841*j);
       const range=(min,max)=>min+(max-min)*random();
       const heading=stairs+.498;
       const safe=u=>j!==0||abs(u)>heading;
       for(let k=0;k<=bays;k++){
          const u=step*k-span;
          if(!safe(u))continue;
          const h=ground(u,.691);
          if(h<-.781)pier(...p(u,-.463,0),a,1,range(.852,1));
          if(h>-.496)continue;
          const r=range(1.527,2.178);
          greenery.shrub(...p(u,h-.192,.712),r,range(1.24,2.45),dense,null,layers);
          if(!lite||h<-3.6)greenery.shrub(...p(u+.512,h-.104,1.194),r*.741,.983,greenery.olive,greenery.petals[hue],layers);
       }
       for(let k=0;k<bays;k++){
          const u=step*(k+.5)-span;
          const base=ground(u,.376);
          const left=ground(u-step*.41,.69),right=ground(u+step*.41,.69);
          const high=max(base,left,right);
          if(j===0&&abs(u)-step*.45<heading)continue;
          // Vary the spring line to follow the exposed height.
          const scale=min(1.289,step*.157,max(.8,(-base-.75)/4.884));
          if(base<-3.872&&high<-1.94){
             windows(...p(u,-.965-scale*2.155,.007),a,scale,range(.827,.99));
          }
          // Low planters are set into the slope instead of standing
          // over it. The cap, soil and planting share a surveyed level.
          const low=min(left,right,base),lip=min(-1.077,high+range(.811,1.204));
          const outer=min(2.623,1.021-.215*base);
          const length=step-.871;
          if(high<-2.12&&base<-2.72&&lip-high>.479){
             const floor=min(low,ground(u,outer),ground(u-length*.5,outer),ground(u+length*.5,outer))-1.146;
             box(u,floor,outer*.461,length,lip-floor-.183,outer*1.065,wall);
             box(u,lip-.208,outer*.531,length+.35,.235,outer*1.058,washed);
             box(u,lip-.061,outer*.522,length-.194,.11,outer-.441,soil);
             const n=Math.max(3,Math.round(length/1.52));
             for(let q=0;q<n;q++){
                const dx=length*((q+range(.33,.678))/n-.5);
                const r=range(1.016,2.243);
                const bloom=q%4!==2&&(q+k)%3?greenery.petals[hue]:null;
                greenery.shrub(...p(u+dx,lip-.067,outer*.605),r,range(.624,1.375),q%3===0?dense:greenery.green,bloom,layers);
             }
          }
          // Separate runs of climbing evergreen and small plants below
          // the ledges. Keep these on the appropriate terrain triangle.
          const n=lite?5:8;
          for(let q=0;q<n;q++){
             const du=u+length*((q+random())/n-.5);
             const v=outer+range(-.072,.914);
             const h=ground(du,v);
             if(h>.056||!safe(du))continue;
             const r=range(.965,2.75);
             greenery.shrub(...p(du,h-.168,v),r,r*range(.443,.928),q%3?greenery.olive:greenery.green,random()>.64?greenery.petals[hue]:null,lite?2:3);
             if(!lite)greenery.tuft(...p(du,ground(du,v+.638)-.079,v+.638),range(.463,.887),8,greenery.olive,greenery.petals[hue]);
          }
       }
    }
 }
 return {add:facadeAt,finish:()=>greenery.finish(bounds)};
}
function loggias(field){
 const sites=EV.walks.terraces;
 const bounds=[-36,96,118,1015];
 const lite=field.n===513;
 const {ivory,lime,bronze,stone,path,leaf,gilt,grey}=W.palette;
 const m=W.craft(),art=W.architecture(m),garden=W.garden(field,3451);
 const batches=[];
 function group(high,low,limit){
    const calls=facade(high,low,limit,bounds);
    batches.push(calls.finish);
    return calls.add;
 }
 const gallery=group(galleryWing(false),galleryWing(true),234);
 const glass=group(orangery(false),orangery(true),211);
 const tower=group(belfry(lite),smallTower(),152);
 const bay=group(arcade(lite),smallArch(),127);
 const wings=group(lodge(lite,true),smallHouse(),181);
 const tile=group(lodge(lite,false),smallHouse(false),191);
 const skirts=hillside(m,field,bounds,group);
 const random=W.random(93572),range=(a,b)=>a+random()*(b-a);
 for(const [idx,[x,y,z,a,k,length,kind]] of sites.entries()){
    const {p,box}=art.plane(x,y,z,a);
    // Each court sits just above the highest corner of its own site.
    // Bury the masonry footings behind the downhill face. Broad steps
    // meet the local trail at grade on both resolutions of the relief.
    const w=k*27,d=k*14;
    const base=(u,v)=>{
       const [X,,Z]=p(u,0,v);
       return field.height(X,Z);
    };
    let bottom=0;
    for(let j=-8;j<=8;j++){
       for(const s of [-1,1]){
          bottom=min(bottom,base(j*w/8,s*d)-y,base(s*w,j*d/8)-y);
       }
    }
    const stonework=W.shade(stone,range(.68,.84));
    box(0,bottom-2.421,0,2*w,1.61-bottom,2*d,stonework);
    box(0,-.859,0,2*w+.315,.41,2*d+.315,grey);
    box(0,-.514,0,2*w+.679,.444,2*d+.679,lime);
    box(0,-.082,0,2*w,.082,2*d,path);
    for(const s of [-1,1]){
       box(s*(w-.879),.008,0,.394,.149,2*d-.388,ivory);
       for(const sign of [-1,1])box(s*(w*.5+2.5),.006,sign*(d-.79),w-5,.136,.368,ivory);
    }
    skirts.add(x,y,z,a,w,d,k*4.79,idx);
    const end=length-1.75;
    const rise=max(.15,y-base(0,end)+.117);
    const n=max(4,Math.ceil(rise/.294));
    const run=(end-d)/n;
    for(let j=0;j<n;j++){
       const t=(j+.5)/n;
       const v=d+(j+.5)*run;
       const top=-t*rise;
       const floor=bottom-rise-1;
       box(0,floor,v,k*8.141,top-floor,run+.023,j%2?stone:lime);
       for(const s of [-1,1])box(4.396*k*s,floor,v,.77*k,top-floor+.743,run+.01,stone);
    }
    const add=(fn,u,v,turn=0,scale=1)=>fn(...p(k*u,.005,k*v),a+turn,scale*k,range(.914,1.056));
    const cypress=(u,v,h)=>{
       const outside=abs(v)>14||abs(u)>27;
       garden.spire(...p(u*k,outside?base(k*u,k*v)-y-.102:.007,v*k),k*h,range(.088,.137),garden.pine);
    };
    if(kind==='hall'){
       add(gallery,0,-3,0,1.036);
       if(idx===0||idx===5)add(tower,idx===0?-22.17:22.17,8.648,.0,1.02);
       for(const s of [-1,1])for(const v of [-9.,-.3,7.9])cypress(29.4*s,v,range(12.7,23.91));
    }else if(kind==='grove'){
       add(glass,0,-2.51,PI*.5,1.195);
       for(const s of [-1,1]){
          cypress(23*s,-6,14.45);
          cypress(23*s,4,18.71);
          box(14.38*s*k,.071,8.72*k,17.311*k,.873,3.424*k,leaf);
       }
    }else if(kind==='porch'){
       add(tower,0,-4.95,0,1.316);
       for(const s of [-1,1]){
          add(wings,s*15.729,-3.421,s*PI*.5,.971);
          for(let j=0;j<2;j++)add(bay,(8.714+j*7.817)*s,7.56);
          cypress(23.73*s,8.286,range(15.42,20.531));
       }
    }else{
       add(wings,0,-6.418,0,1.213);
       for(const s of [-1,1]){
          add(tower,s*21.087,-6.021,0,1.052);
          for(let j=0;j<2;j++)add(bay,s*21.087,2.33+j*7.826,PI*.5);
       }
       m.disc(...p(0,.034,6.371*k),4.213*k,.698,ivory,24);
       m.disc(...p(0,.738,6.371*k),3.787*k,.039,[.184,.421,.436,14],22);
       art.finial(...p(0,.74,6.371*k),3.228,bronze);
    }
    for(const s of [-1,1]){
       const reach=max(0,end-d-2.732);
       for(let j=0;j<3;j++){
          const v=d+1.926+reach*j*.438;
          const u=s*6.6*k;
          const h=base(u,v)-y;
          if(j<2)cypress(u/k,v/k,range(10.133,15.762));
          garden.shrub(...p(u,h-.148,v),2.518*k,1.72*k,garden.olive,garden.petals[(idx+j)%6]);
       }
       for(let j=0;j<10;j++){
          const u=s*(6.12+j*1.87)*k,v=d-1.611;
          garden.shrub(...p(u,.032,v),1.72*k,range(.894,1.298),garden.green,j%4===1?garden.petals[idx%6]:null,4);
       }
    }
 }
 // The cottages share the arcades, windows and bell towers used by
 // the loggias. Only sites close to the eye use their detailed mesh.
 for(const [idx,[x,y,z,a,w,d]] of lanes.entries()){
    const {p,box}=art.plane(x,y,z,a);
    const h=(u,v)=>{
       const [X,,Z]=p(u,0,v);
       return field.height(X,Z)-y;
    };
    const add=(fn,u,v,k=1,r=0)=>fn(...p(u,.018,v),a+r,k,range(.91,1.089));
    const col=W.shade(stone,range(.74,.94)),arch=idx%4===1;
    const sign=idx%2?1:-1;
    const rear=-d+7.65;
    // Shallow outer ledges catch the light and break up the downhill side.
    box(0,-12,0,2*w,11.55,2*d,col);
    box(0,-.617,0,2*w+.554,.528,2*d+.554,lime);
    box(0,-.134,0,2*w,.134,2*d,path);
    for(const s of [-1,1]){
       box(s*(w-.329),0,0,.658,.775,2*d,stone);
       box(s*(w*.5+2.694),0,d-.33,w-5.388,.722,.66,stone);
       box(s*(w*.5+2.694),.722,d-.33,w-5.328,.149,.843,lime);
    }
    skirts.add(x,y,z,a,w,d,4.81,idx+sites.length);
    const rise=max(.19,.11-h(0,d+10.44)),count=max(3,Math.ceil(rise/.32));
    const run=10.463/count;
    for(let j=0;j<count;j++){
       const top=-(j+.47)*rise/count;
       box(0,-10,d+(j+.5)*run,9.62,10+top,run+.021,j%2?stone:lime);
    }
    if(w>30){
       add(gallery,sign*4.74,-3.76,1.026);
       add(tower,-sign*24.84,-5.23,range(.97,1.234));
       for(let j=-2;j<=2;j++)add(bay,j*7.82,10.39,.986);
    }else if(arch){
       add(tower,0,-5,1.167);
       for(const s of [-1,1]){
          add(tile,16*s,-1.66,1.075,s*PI*.5);
          add(bay,4.038*s,4.183);
       }
    }else{
       const step=idx%3;
       add(step?wings:tile,0,rear,1.052);
       for(const s of [-1,1]){
          const k=range(.757,.879);
          const wing=s===sign&&idx%5!==0;
          add(s===sign?tile:wings,s*17.84,wing?-.27:rear+.481,k,wing?PI*.5*s:0);
       }
       if(step===2)add(tower,-18.32*sign,6.411,.867);
       else for(let j=-1;j<=1;j++)add(bay,6.497*j,5.671,.826);
    }
    for(const s of [-1,1]){
       garden.spire(...p(s*(w-2.572),0,d-4.12),range(12.813,19.1),.086,garden.pine);
       const u=s*7.466,v=d+2.724;
       garden.spire(...p(u,h(u,v)-.137,v),range(8.5,13.76),.11,garden.pine);
       for(let j=0;j<4;j++){
          const u=s*(6.911+j*2.14);
          garden.shrub(...p(u,.003,d-1.514),2.12,range(.931,1.244),garden.olive,j===1?garden.petals[idx%6]:null,4);
       }
    }
 }
 const lamps=group(W.lamps(),smallLamp(),105);
 const waterway=upperCrossing(field,{tower,bay,wings,tile,gallery,lamps});
 return [m.finish({bounds}),...garden.finish(bounds),...skirts.finish(),...waterway,...batches.map(b=>b())];
}
Object.assign(W,{pavement,courtConnection,lay,west,loggias,courtTrees});
})();
