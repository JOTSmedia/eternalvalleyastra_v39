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
function courtTrees(x,z,h){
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
function loggias(field){
 const sites=EV.walks.terraces;
 const bounds=[-20,80,391,941];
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
       for(let j=-2;j<=2;j++){
          const u=j*w*.438;
          if(j||s<0)box(u,bottom-2.2,s*d,1.838,1.519-bottom,.473,W.shade(stone,.876));
       }
    }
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
       for(let j=-2;j<=2;j++)if(j||s<0)box(w*.451*j,-11.61,s*d,1.42,11.048,1.017,col);
    }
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
 return [m.finish({bounds}),...garden.finish(bounds),...batches.map(b=>b())];
}
Object.assign(W,{pavement,courtConnection,lay,west,loggias,courtTrees});
})();
