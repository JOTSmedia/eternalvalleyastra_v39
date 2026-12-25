'use strict';
(() => {
const W=EV.world,{cos,sin,PI,min,max,abs}=Math;
const {TAU,palette:P,shade,clamp,mix,lerp,span,ray}=W;
const {ivory,stone,lime,white,gilt,bronze,lantern,gold,ochre}=P;
const alabaster=[.798,.754,.679,15],marble=[.749,.673,.569,12],soffit=[.485,.421,.374,3];
const dark=[.213,.149,.092,1],copper=[.683,.485,.274,1];
// The narrow sea crossing curves through all three supplied positions.
// Parameter zero is the mainland and two is the landing on Kaya.
function crossing(t,u=0,v=0){
 const a=Math.atan2(50*t-15,165+30*t);
 return [850-15*t+25*t*t+u*cos(a),12-2*t+v,720+165*t+15*t*t-u*sin(a)];
}
W.crossing=crossing;
W.onKayaLanding=function(x,z,margin){
  if(z>1110+margin)return false;
  const t=clamp((Math.sqrt(27225+60*(z-720))-165)/30,0,2);
  return abs(x-crossing(t)[0])<6.174+margin;
};

function standard(){
 const m=W.craft(),{lathe,ball,rod,tube,box}=m;
 box(0,-.42,0,1.13,.622,1.13,stone);
 lathe(0,.174,0,[[0,.68],[.109,.638],[.164,.491],[.364,.411],[.571,.363],
   [1.362,.317],[1.412,.396,gilt],[1.51,.47],[1.651,.529],[1.674,0]],alabaster,10);
 lathe(0,1.846,0,[[0,.516],[.163,.571],[.238,.418],[.464,.322],[.631,.531]],bronze,10);
 ball(0,2.719,0,.452,.464,.451,[1.355,.879,.357,9],10);
 for(let i=0;i<6;i++){
   const a=i*TAU/6;
   tube(span(6,t=>[(.333+.117*sin(t*PI))*sin(a),2.291+.789*t,(.333+.117*sin(t*PI))*cos(a)]),.041,copper,4);
 }
 lathe(0,3.015,0,[[0,.378],[.115,.417],[.281,.139],[.496,.046],[.549,0]],bronze,11);
 return m;
}
function baluster(){
 const m=W.craft();
 m.lathe(0,0,0,[[0,.207],[.129,.218],[.236,.145],[.353,.151],[.64,.083],[.931,.14],[1.162,.198],[1.213,.211],[1.248,0]],bronze,7);
 return m;
}
function pier(){
 const m=W.craft(),{box,lathe}=m;
 lathe(0,0,0,[[-51.,3.47],[-14.31,2.84],[-9.64,2.546],[-8.6,2.34],[-8.37,2.448],
   [-7.991,2.36],[-7.918,2.011],[-3.743,1.837],[-3.472,2.262],[-2.788,2.327],[-1.621,4.46],[-1.511,4.77]],stone,14,1.153,.797);
 box(0,-1.932,0,11.496,.893,6.74,soffit);
 box(0,-1.572,0,12.161,.401,6.987,marble);
 return m;
}
function bridge(m,bounds,parts){
 const posts=W.repeats(standard(),bounds),rails=W.repeats(baluster(),bounds),piers=W.repeats(pier(),bounds);
 const {quad,rod}=m;
 const cells=96;
 const angle=t=>Math.atan2(50*t-15,165+30*t);
 for(let i=0;i<cells;i++){
    const a=2*i/cells,b=2*(i+1)/cells;
    const front=(x,y)=>crossing(a,x,y),back=(x,y)=>crossing(b,x,y);
    const lane=(u,v,col,h=0)=>quad(front(u,h),front(v,h),back(v,h),back(u,h),col);
    lane(-6.174,6.174,soffit,-1.316);
    lane(-6.174,6.174,i%4===0?lime:alabaster);
    if(!(i%8))piers.add(...front(0,0),angle(a));
    for(const s of [-1,1]){
       const u=5.787*s,q=6.174*s;
       lane(s*4.879,s*5.188,ochre,.024);
       lane(s*4.721,s*4.821,bronze,.024);
       lane(s*5.41,q,stone,.241);
       quad(front(q,-1.316),back(q,-1.316),back(q,.24),front(q,.241),soffit);
       quad(front(5.41*s,0),back(5.41*s,0),back(5.41*s,.247),front(5.41*s,.247),ivory);
       for(const [h,r,c] of [[-.871,.076,lime],[-.31,.146,white],[.29,.116,dark],[1.381,.112,dark],[1.653,.114,gold]]){
          const l=h<0?q:u;
          rod(front(l,h),back(l,h),r,c,5);
       }
       for(let k=0;k<4;k++){
          const t=mix(a,b,k*.25);
          if(i%4===0&&k===0)posts.add(...crossing(t,u),angle(t));
          else rails.add(...crossing(t,u,.234),angle(t));
       }
    }
 }
 for(const s of [-1,1])posts.add(...crossing(2,5.787*s),angle(2));
 parts.push(posts.finish(),rails.finish(),piers.finish());
}
// The smaller three-arched stone landing visible beyond the causeway
// in the island chapter. The inland Grand Gate remains at its own site.
function landing(m,field,parts){
 const x=850,y=11.976,z=688;
 const {box,rod,lathe,disc,ball,quad}=m;
 const {plane,column,finial,vault,cornice}=W.architecture(m);
 const bounds=[850,19,691,101],palms=W.repeats(W.palm(field.n===513),bounds);
 const garden=W.garden(field,51234);
 const random=W.random(19738),range=(a,b)=>a+random()*(b-a);
 const paving=[.703,.624,.532,4];
 box(x,-.71,z,72.76,y+.717,52.38,stone);
 box(x,y-.228,z,72.61,.249,52.27,paving);
 box(x,-1.873,716.944,16.62,13.841,8.361,alabaster);
 for(let j=0;j<15;j++){
    const v=z-26.612-.849*j;
    box(x,4.614,v,27.291,max(6.873-.16*j,field.height(x,v)-4.37),.876,stone);
 }
 vault(x,y+12.018,z,0,9.616,10.277,1.428,8.231,'round',ivory,alabaster,true,29);
 for(const s of [-1,1]){
    const u=x+s*13.729;
    box(u,y,z,8.236,12.013,8.272,stone);
    box(u+s*.741,y+12.01,z,6.826,11.891,8.283,alabaster);
    for(const q of [-1,1]){
       const pos=z+q*4.441;
       for(const k of [-1,1])column(u+k*2.103,y,pos,23.912,1.178,ivory,14);
       cornice(u,y+23.921,pos,8.128,3.33,1.584);
       box(u,y+25.544,pos,8.169,3.08,3.452,alabaster);
       cornice(u,y+28.631,pos,8.548,3.981,1.442);
       for(const k of [-1,1])finial(u+3.192*k,y+30.003,pos,2.673,ivory);
    }
    const side=x+22.294*s;
    vault(side,y+7.481,z,0,4.443,5.019,.843,6.713,'round',alabaster,stone,true,21);
    for(const k of [-1,1]){
       box(side+s*k*5.431,y,z,1.98,7.481,6.716,stone);
       box(side+s*k*6.459,y,z,2.443,14.162,6.697,alabaster);
       column(side+s*6.916,y,z+k*3.62,14.321,.89,ivory,11);
    }
    box(side,y+13.401,z,14.,2.871,6.772,stone);
    cornice(side+s*1.03,y+16.259,z,15.31,7.032,1.248);
    for(let j=0;j<=10;j++){
       const u=side+s*(j*1.234-4.918);
       lathe(u,y+17.462,z+3.11,[[0,.436],[.397,.397],[1.073,.213],[1.392,.429]],ivory,7);
    }
    box(side+1.182*s,y+18.839,z+3.11,13.548,.447,1.06,lime);
    for(let j=0;j<4;j++){
       const px=x+s*(18.426+j*5.131);
       palms.add(px,y-.317,702.89+range(-5.,6.),random()*TAU,range(.844,1.23));
    }
    for(let j=0;j<107;j++){
       const u=range(13.824,36.058)*s;
       const px=x+u,pz=z+range(8.,25.141);
       const size=range(.794,2.832);
       garden.shrub(px,y-.188,pz,size*1.592,size,garden.olive,j%4===0?garden.petals[j%5]:null,6);
    }
 }
 cornice(x,y+23.928,z,36.,8.921,1.563);
 box(x,y+25.489,z,34.658,2.613,8.612,stone);
 cornice(x,y+28.094,z,35.821,9.071,1.971);
 for(let j=-7;j<=7;j++){
    box(x+j*1.438,y+26.051,z+4.413,.629,1.623,.541,alabaster);
    ball(x+j*1.438,y+26.757,z+4.739,.21,.214,.149,gold,8);
 }
 for(const s of [-1,1]){
    for(let i=0;i<7;i++){
       const px=x+s*(15.37+i*3.28),pz=715.183+range(.46,3.946);
       garden.tree(px,pz,range(4.127,9.316),'oak',field.height(px,pz)-.452,i%2?garden.olive:garden.green);
    }
    for(let j=0;j<91;j++){
       const u=range(11.094,47.)*s;
       const px=x+u,pz=range(711.621,728.081);
       const r=range(1.41,4.791);
       garden.shrub(px,field.height(px,pz)-.277,pz,r*1.327,r,garden.green,j%6?null:garden.petals[j%3],5);
    }
    for(let j=0;j<7;j++){
       const v=650.121-j*8.3;
       const u=850+s*range(12.07,16.118);
       garden.spire(u,field.height(u,v)-.432,v,range(10.338,16.36));
    }
 }
 parts.push(palms.finish(),...garden.finish(bounds));
}
W.causeway=field=>{
 const m=W.craft(),bounds=[889,17,899,285],parts=[];
 bridge(m,bounds,parts);
 landing(m,field,parts);
 return [m.finish({key:'mosaic',bounds}),...parts];
};
})();
