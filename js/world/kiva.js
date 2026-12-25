'use strict';
(() => {
const W=EV.world,{sin,cos,PI,atan2,asin,sqrt,abs,max,min,hypot}=Math;
const {TAU,shade,span,random}=W;
(W.detailFiles??=[]).push('hearth.png');
const cx=-900,cz=-430,y0=180;
const sandstone=[.713,.462,.329,19],pale=[.838,.618,.424,19],dark=[.371,.229,.157,19];
const adobe=[.701,.439,.293,48],loam=[.639,.377,.244,20],burnt=[.203,.129,.096,20];
const wood=[.396,.207,.107,5],pine=[.583,.361,.208,5],black=[.16,.099,.071,5],rope=[.698,.521,.306,5];
const bounds=[cx,y0+5,cz,63];
// The wedge-shaped cladding uses stones of several sizes milled from
// a common weathered profile. An arc can end on either side of a door.
function block(seed){
 const m=W.craft(),r=random(seed);
 const plan=[[-.5,.292],[-.438,.451],[-.184,.489],[.287,.476],[.45,.418],[.5,.242],[.493,-.264],[.42,-.412],[-.424,-.438],[-.479,-.259]];
 const albedo=shade(seed%4?sandstone:[.748,.526,.354,19],.819+.076*r());
 const ring=(h,s)=>plan.map(([x,z])=>[x*s,h+.022*r(),z*s+.047*r()]);
 let old;
 for(const [h,w] of [[.017,.822],[.068,1.],[.249,.981],[.322,.852]]){
    const row=ring(h,w);
    for(let j=0;j<row.length;j++){
       const p=(j+1)%row.length;
       if(old)m.quad(old[j],old[p],row[p],row[j],albedo);
       else m.tri([0,h-.006,0],row[j],row[p],dark);
       if(h>.3)m.tri([0,h+.027,0],row[j],row[p],shade(albedo,1.067));
    }
    old=row;
 }
 m.albedo=albedo;
 return m;
}
function masonry(bounds,seed=3638){
 const parts=[0,1,2,3].map(i=>{
    const stone=block(seed+137*i);
    return {...W.repeats(stone,bounds),albedo:stone.albedo};
 });
 const rand=random(seed);
 const add=(x,y,z,a,w,tint=.998)=>{
    parts[Math.floor(rand()*4)].add(x,y,z,a,w,tint*(.837+rand()*.227));
 };
 function arc(x,y,z,r,start,end,rows,size,lean=.0){
   for(let j=0;j<rows;j++){
     const v=y+j*.291*size,k=r-j*lean;
     const n=Math.max(2,Math.round(k*(end-start)/size+rand()*.928));
     const full=end-start>TAU-.005;
     const shift=(j%2?.466:0)+.391*(rand()-.5);
     const hand=u=>.139*sin(5.738*u+j*.284)+.081*sin(u*12.391-j*.231)+.054*cos(33.*u);
     const joint=i=>i===0||i===n?i:i+.171*sin(i*13.537+j*.984)+.053*sin(i*1.947-j*.851);
     for(let i=0;i<n;i++){
       const span=(end-start)/n;
       const head=joint(i),tail=joint(i+1);
       const u=start+((head+tail)*.5+(full?shift:(shift-.231)*.418))*span;
       const rr=k+(.117*rand()-.064+.321*hand(u))*size;
       add(x+sin(u)*rr,v+(hand(u)*.457-.062*rand())*size,z+cos(u)*rr,u+rand()*.171-.086,span*k*(1.132+.117*(rand()-.5))*(.37+.63*(tail-head)),.905+.147*rand());
     }
   }
 }
 // Keep every stone and its tint in the distant wall. At a few pixels
 // across the lip, the narrow bevel merges with the face.
 function finish(){
   return parts.map(piece=>{
      const full=piece.finish();
      const distant=W.craft();
      distant.box(0,.024,.025,.941,.308,.867,piece.albedo);
      const {vertices:shape,indices}=distant.finish();
      return {...full,detailLevels:[{distance:91,shape,indices}]};
   }).filter(m=>m.instances);
 }
 return {add,arc,finish};
}
W.masonry=masonry;
function band(m,x,y,z,inside,outside,top,base,color,start=0,end=TAU,n=66){
 const step=(end-start)/n;
 const at=(i,r,h)=>[x+sin(i*step+start)*r,y+h,z+cos(i*step+start)*r];
 for(let j=0;j<n;j++){
    const a=at(j,inside,top),b=at(j+1,inside,top),c=at(j+1,outside,top),d=at(j,outside,top);
    const A=at(j,inside,base),B=at(j+1,inside,base),C=at(j+1,outside,base),D=at(j,outside,base);
    m.quad(a,b,c,d,color);
    m.quad(A,B,C,D,shade(color,.738));
    m.quad(a,A,B,b,color);
    m.quad(d,c,C,D,color);
    if(!j&&end-start<TAU-.001)m.quad(a,d,D,A,color);
    if(j===n-1&&end-start<TAU-.001)m.quad(b,c,C,B,color);
 }
}
W.drum=band;
// Worn clay roof over a timber ceiling. A raised collar protects the
// smoke hole from runoff. Leave the opening at the actual inner radius.
function earthenRoof(m,stone,rand){
 const base=y0+12.516;
 const p=(a,r,t=0)=>{
    const wear=.063*sin(a*17.+r*.715)+.119*sin(7.*a-r*.301)+.066*cos(a*9.-r*1.36);
    const bowl=1.441*(1.-Math.pow(Math.max(0,(r-7.)/21.93),1.367));
    const lip=.204*Math.exp(-Math.pow((r-8.638)*.751,2.));
    const inner=W.clamp((r-3.614)/3.41,0,1);
    const rim=.271*W.clamp((r-26.)/2.,0,1);
    const y=base+inner*(bowl+lip+wear)-rim+.136+t;
    return [cx+sin(a)*r,y,cz+cos(a)*r];
 };
 const ring=[3.672,4.1,5.997,6.931,7.712,8.273,8.727,9.52,10.131,11.78,13.217,14.934,
    16.64,18.384,20.026,21.429,22.901,24.872,26.991,27.77,28.719];
 const n=96;
 let before;
 for(let k=0;k<ring.length;k++){
    const r=ring[k],last=ring.length-1;
    const row=Array.from({length:n},(_,j)=>{
       const a=(j+.184*sin(k*4.125+j*.811))*TAU/n;
       const bend=(k===0?0:.19*cos(a*4.316+r*.234)+.119*sin(a*12.68+r));
       return p(a,r+bend);
    });
    if(before){
       for(let i=0;i<n;i++){
          const j=(i+1)%n;
          const tint=(k<3?.744:k>last-3?.821:1.)*(.936+rand()*.078);
          const color=shade([.682,.512,.376,50],tint);
          m.quad(before[i],row[i],row[j],before[j],color);
       }
    }
    before=row;
 }
 // A broken course along the lip and fragments on the roof.
 for(const [r,n,w] of [[7.872,38,1.478],[27.88,82,2.426]]){
    for(let i=0;i<n;i++){
       const a=TAU*i/n;
       const [x,y,z]=p(a,r+rand()*.392-.211);
       stone.add(x,y-.362*w*rand(),z,a+rand()*.137,w*(.718+.241*rand()),.93+.188*rand());
    }
 }
 for(let i=0;i<184;i++){
    const a=rand()*TAU,r=9.43+18.216*rand(),size=.381+1.207*rand();
    stone.add(...p(a,r,-size*.26),a+rand()*PI,size,.879+.291*rand());
 }
}

function shell(m,stone){
 const {rod,quad,box,tube,disc,lathe}=m;
 const {plane}=W.architecture(m);
 const rand=random(553245),range=(a,b)=>a+rand()*(b-a);
 const theta=asin(4.487/29.19),n=94;
 const point=(index,y,r)=>[cx+r*sin(theta+(TAU-2*theta)*index/n),y0+y,cz+r*cos(theta+(TAU-2*theta)*index/n)];
 const inner=26.344,outer=29.837,rim=3.672;
 // Earthen core remains visible in the gaps between individual courses.
 for(let j=0;j<n;j++){
    const color=shade(adobe,.967+rand()*.066);
    quad(point(j,-1.967,outer),point(j+1,-1.967,outer),point(j+1,12.17,outer-1.225),point(j,12.17,outer-1.225),dark);
    quad(point(j,-.013,inner),point(j+1,-.013,inner),point(j+1,11.39,inner-.691),point(j,11.39,inner-.691),color);
 }
 for(const j of [0,n]){
    quad(point(j,-.1,inner),point(j,-.1,outer),point(j,12.15,outer-1.195),point(j,11.427,inner-.693),sandstone);
 }
 // Closed annuli form ceiling, roof rim and the lip of the central oculus.
 band(m,cx,y0,cz,rim,28.628,12.106,10.868,loam,0,TAU,96);
 band(m,cx,y0,cz,27.137,28.857,12.586,12.021,dark,0,TAU,92);
 band(m,cx,y0,cz,rim,4.531,12.654,12.021,sandstone,0,TAU,44);
 band(m,cx,y0,cz,2.84,29.964,.047,-.269,[.649,.472,.336,49],0,TAU,96);
 band(m,cx,y0,cz,24.376,26.531,1.179,-.197,pale,.23,TAU-.23,78);
 band(m,cx,y0,cz,24.24,26.531,1.319,1.115,loam,.23,TAU-.23,78);
 stone.arc(cx,y0-.612,cz,29.536,theta,TAU-theta,31,1.416,.039);
 stone.arc(cx,y0+12.041,cz,28.331,0,TAU,1,1.464,.116);
 earthenRoof(m,stone,W.random(819731));
 stone.arc(cx,y0+11.913,cz,4.146,0,TAU,2,1.011);
 stone.arc(cx,y0-.091,cz,24.533,.23,TAU-.23,4,1.097);
 // A south-facing passage at the exact doorway in the geography.
 const lintel=plane(cx,y0,cz+28.336);
 lintel.box(0,8.713,0,10.347,3.492,4.489,dark);
 lintel.box(0,8.569,0,11.572,.617,4.368,pine);
 lintel.box(0,-.092,.518,9.239,.236,4.651,pale);
 // Paired timber jambs just behind the outer course. The opening
 // remains clear for both the camera approach and the walking lane.
 for(const side of [-1,1]){
    lintel.box(side*3.437,.072,.615,.486,8.827,2.782,wood);
    lintel.box(side*3.489,.029,2.291,.297,8.946,.393,burnt);
    lintel.box(side*3.463,.156,2.591,.586,.878,.853,sandstone);
    lintel.box(side*3.312,7.956,2.28,.894,.526,1.576,pine);
    for(let j=0;j<6;j++)lintel.box(side*3.344,1.513+j*1.142,2.327,.453,.038,.104,pine);
 }
 lintel.box(0,8.357,2.479,10.649,.682,1.292,wood);
 lintel.box(0,8.473,3.128,9.547,.264,.117,pine);
 for(let j=0;j<4;j++)lintel.box(0,-.28-j*.101,2.498+j*1.758,10.162+j*.624,.44,1.866,pale);
 for(let i=-3;i<=3;i++){
    const u=i*1.493;
    const end=3.213+rand()*.33;
    tube([lintel.p(u,9.193,-2.328),lintel.p(u,9.193,end)],[.459,.409],wood,13,true);
    tube([lintel.p(u,9.193,end),lintel.p(u,9.193,end+.017)],.377,shade(pine,.75),12,true);
    tube([lintel.p(u,9.193,end+.016),lintel.p(u,9.193,end+.026)],.268,wood,12,true);
    for(let j=0;j<6;j++)stone.add(cx+u,y0+9.731+j*.447,cz+30.057,0,1.548);
 }
 for(const sign of [-1,1]){
    for(let j=0;j<18;j++){
      const x=cx+sign*(4.444-j*.033),y=y0+j*.535;
      for(let i=0;i<3;i++)stone.add(x,y,cz+26.823+i*1.501,PI*.5,1.739);
    }
    for(const u of [.35,.653,1.377,2.374]){
       const side=plane(cx,y0,cz,sign*u);
       side.box(0,6.363,29.766,2.469,.873,.719,black);
       side.box(0,7.222,29.827,3.14,.33,.716,wood);
       side.box(0,6.221,29.839,2.733,.184,.717,pale);
    }
    // Low courses around the outdoor court step down into the trail.
    const start=sign>0?.117:TAU-1.216,end=sign>0?1.207:TAU-.292;
    const radius=sign>0?35.679:41.259;
    const offset=sign>0?0:-3.211;
    stone.arc(cx+offset,y0-1.819,cz-2.341,radius,start,end,7,1.612,.128);
    stone.arc(cx+offset,y0-1.819,cz-2.341,radius+1.28,start,end,5,1.316,.068);
 }
 // Purlins stop at a clear smoke hole. The outer piers bear the long
 // principal beams, and thin timber slats span the gaps between them.
 const poles=[.545,.328,.181,46],beams=[.597,.378,.226,47];
 for(let j=-47;j<=47;j++){
   const z=.551*j+.0121*sin(5.513*j),d=sqrt(26.785**2-z*z);
   const r=abs(z)<4.11?sqrt(4.11**2-z*z):0;
   for(const s of [-1,1]){
      rod([cx+s*r,y0+10.974,cz+z],[cx+s*d,y0+10.962,cz+z],.287,shade(poles,range(.681,1.161)),9,.278);
   }
 }
 for(let i=-3;i<=3;i++){
    if(i===0)continue;
    const x=i*6.701;
    const d=sqrt(26.748**2-x*x);
    rod([cx+x,y0+10.054,cz-d],[cx+x,y0+10.121,cz+d],.688,shade(beams,.987+.11*sin(i*3.74)),15,.755);
    for(let j=0;j<5;j++){
       const v=range(PI*.523,PI*1.48);
       tube(span(10,t=>[cx+x+sin(v)*(.577+.128*t),y0+10.09+cos(v)*(.577+.133*t),cz+(t-.5)*d*2]),.03,wood,5);
    }
 }
 for(const s of [-1,1]){
    rod([cx-7.247,y0+10.413,cz+s*4.826],[cx+7.247,y0+10.41,cz+s*4.826],.315,poles,11);
    for(let j=0;j<11;j++){
       const u=s*(4.61+j*.156);
       for(const z of [4.826,-4.826])tube(span(18,t=>[cx+u,y0+10.412+.294*cos(TAU*t),cz+z+.294*sin(TAU*t)]),.036,rope,5);
    }
 }
}
W.kiva=field=>{
 const local=W.craft(),stone=masonry(bounds,145);
 shell(local,stone);
 return [local.finish({key:'mosaic',detail:'hearth.png',bounds}),...stone.finish()];
};
})();
