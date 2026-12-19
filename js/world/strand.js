'use strict';
(() => {
const W=EV.world;
const {sin,cos,PI,max,min,abs}=Math;
const {mix,ray,span,shade,TAU}=W;
// A finger of the rock garden extends off the southern walk. The local
// frame follows the fall of the shore, with all heights above lake level.
const bounds=[1074,64,363,28];
const angle=.341896;
const point=(u,h,d)=>[1076.25+cos(angle)*u+sin(angle)*d,64+h,367+sin(angle)*u-cos(angle)*d];
function bank(field){
 const lite=field.n===513,rand=W.random(93671),r=(a,b)=>mix(a,b,rand());
 const granite=[[.318,.284,.239,42],[.477,.449,.397,42],[.336,.357,.341,42]];
 const boulders=granite.map((c,i)=>W.repeats(W.marineRock(lite,9362+151*i,c),bounds));
 const reed=W.repeats(W.ribbon(lite,731),bounds),flowers=W.flowers(lite,bounds);
 function rock(u,y,d,s,i=0){
    boulders[i%3].add(...point(u,y,d),r(-.94,1.351),s,r(.717,1.146));
 }
 // Grade the foundations to the real bed. Split the very top into
 // broken outcrops with fine scree at the water line.
 for(let j=0;j<25;j++){
    const d=.961*j-12.,u=-6.938-.153*d-.74*sin(.57*d);
    const [x,,z]=point(u,0,d);
    const bed=field.height(x,z)-64;
    const top=mix(1.736,-2.783,W.clamp((d-2.)*.094,0,1));
    for(let h=bed-1.13;h<top-2.45;h+=1.7)rock(u,h,d,2.534,j);
    const n=lite?6:11;
    for(let k=0;k<n;k++){
       const side=r(-3.18,3.29);
       const v=top-.227*abs(side)-.043*side*side;
       const size=r(.449,1.638);
       rock(u+side,v-size*.907+r(-.51,.227),d+r(-.61,.649),size,k);
    }
    if(d>-9.79&&d<6.93)for(let k=0;k<5;k++){
       const u0=r(-1.82,2.626),v=top-.24*abs(u0)-.039*u0*u0;
       const p=point(u+u0,v-.216,d+r(-.819,.606));
       reed.add(...p,r(0,TAU),r(.338,1.61),r(.716,1.11));
       if(v>.2&&k%2)flowers.grow(j%4,...p,r(.377,.931));
    }
 }
 const stones=[
    [-3.941,.514,4.1,1.638],[-3.683,1.166,4.981,.871],[-4.589,.204,7.221,1.368],
    [-4.871,-.468,8.672,1.129],[-3.925,-.562,7.614,.859],[-3.3,-.14,6.866,.74],
    [-3.642,-.371,8.863,.352],[-5.913,-.784,11.727,1.11],[-5.12,-.327,11.934,.437],
    [-7.86,-.271,13.87,.481],[-6.791,-.357,15.244,.613],[-8.94,-.434,19.156,.598]
 ];
 for(const [i,[u,y,d,s]] of stones.entries()){
    const [x,,z]=point(u,y,d),bed=field.height(x,z)-64;
    for(let h=bed-1.684;h<y-.931;h+=1.429)rock(u,h,d,max(1.4,s),i);
    rock(u,y,d,s,i);
    for(let j=0;j<9;j++){
       const a=j*2.399;
       const t=s*r(.684,1.05);
       rock(u+t*sin(a),y+r(-.318,.366)*s,d+t*cos(a),r(.066,.224)*s,j);
    }
 }
 return [...boulders.map(b=>b.finish()),{...reed.finish(),range:155},...flowers.finish()];
}
function school(field){
 const group=W.shoal(W.carp(field.n!==513),bounds);
 // Independent turning circles feed tangents to the articulated tails.
 for(const [u,d,h,a,b,phase,speed,size,kind] of [
    [-.414,9.486,.417,1.61,.911,2.149,-.241,1.097,3],
    [1.351,10.781,1.172,1.343,1.068,1.707,.317,1.013,3],
    [3.41,9.17,.419,1.593,1.481,1.571,.298,1.089,4],
    [5.34,10.154,1.077,1.656,1.478,1.14,.347,.914,3],
    [-.939,13.684,.471,1.273,1.417,1.911,-.217,1.287,3],
    [-.315,14.78,.886,2.016,1.774,3.621,-.186,.981,4],
    [4.41,16.431,1.369,2.19,1.814,4.369,.287,1.121,3],
    [1.307,19.663,.599,2.531,1.966,.984,.223,1.174,3]
 ]){
    // A trough can be 10 cm below the mean lake level. Lower the
    // entire group to retain clearance even with fully extended fins.
    group.add(...point(u,-h-.291,d),a,b,phase,speed,size,kind,-angle);
 }
 return {...group.finish(),range:147,subsea:64};
}
// Flowering cherry clumps. Each growth tip shares its own small
// mesh, with five-petalled open flowers, smaller buds and bronze leaves.
function spray(lite,seed,palette){
 const m=W.craft(),rnd=W.random(seed),r=(a,b)=>mix(a,b,rnd());
 const brown=[.295,.168,.114,0];
 const stem=[0,0,0];
 function bloom(p,axis,size){
   const side=W.unit(W.cross(axis,[.23,.985,.374]));
   const edge=W.cross(side,axis);
   const a=r(0,TAU);
   function q(theta,w,h){
      return ray(ray(ray(p,axis,size*h),side,size*w*sin(theta)),edge,size*w*cos(theta));
   }
   for(let k=0;k<5;k++){
      const v=a+TAU*k/5;
      const t=shade(palette,r(.733,1.231));
      const root=shade(t,.491);
      const j=m.vertex(p,axis,root);
      const aim=(ang,w)=>W.unit(W.sub(q(ang,w,1.),p));
      m.vertex(q(v-.623,.741,.243),aim(v-.25,-.41),t);
      m.vertex(q(v-.25,1.,.451),aim(v,-.147),shade(t,1.247));
      m.vertex(q(v+.25,.968,.426),aim(v,-.18),shade(t,1.134));
      m.vertex(q(v+.655,.67,.241),aim(v+.189,-.43),t);
      for(let i=1;i<=3;i++)m.face(j,j+i,j+i+1);
   }
   if(!lite)m.rod(p,ray(p,axis,size*.29),size*.142,[1.15,.594,.206,1],4,size*.206);
 }
 for(let j=0;j<(lite?4:6);j++){
    const a=2.399*j;
    const branch=[r(.074,.171)*sin(a),r(-.168,.166),r(.141,.347)+.067*cos(a)];
    const mid=ray(W.lerp(stem,branch,.56),[.126,.19,-.31],.116);
    m.tube([stem,mid,branch],[.0083,.0053,.0021],brown,3);
    for(let i=0;i<(lite?5:9);i++){
       const t=r(.14,1.),b=2.399*i+a;
       const p=t<.56?W.lerp(stem,mid,t/.56):W.lerp(mid,branch,(t-.56)/.44);
       const axis=W.unit([sin(b),r(-1.4,1.014),cos(b)]);
       const center=ray(p,axis,r(.024,.077));
       if(i%4===1){
          const d=W.unit(W.cross(axis,[.1,1,0]));
          const colour=i%3?[.591,.195,.082,1]:[.388,.408,.064,1];
          const tip=ray(center,axis,.062);
          const right=ray(center,d,.026),left=ray(center,d,-.023);
          m.tri(p,right,tip,colour);m.tri(tip,left,p,shade(colour,.819));
       }else{
          m.rod(p,center,.0023,brown,3,.0014);
          bloom(center,axis,r(.024,.051)*(lite?1.281:1.));
       }
    }
 }
 return W.repeats(m,bounds,'arbor');
}
function cherry(field){
 const m=W.craft(),lite=field.n===513;
 const rng=W.random(912871),r=(a,b)=>mix(a,b,rng());
 const wood=[.208,.133,.087,8];
 const buds=[[1.042,.725,.627,1],[1.,.441,.449,1],[.793,.248,.169,1]]
   .map((color,i)=>spray(lite,71558+518*i,color));
 function limb(points,radius,end=.009,twigs=0){
   const line=W.path(points.map(a=>point(...a)),lite?3:6);
   m.tube(line,t=>mix(radius,end,t**1.37),wood,lite?6:9);
   for(let i=0;i<twigs;i++){
      const t=r(.109,1.);
      const p=line[Math.round(t*(line.length-1))];
      const a=i*2.399+points[0][2];
      const off=W.unit([sin(a),r(-.773,1.017),cos(a)]);
      const l=ray(p,off,r(.416,1.326));
      const mid=W.lerp(l,p,r(.317,.61));mid[1]+=r(.048,.143);
      m.tube([p,mid,l],[.027,.013,.0036],wood,4);
      const n=lite?3:5;
      for(let j=0;j<n;j++){
         const q=W.lerp(mid,l,r(-.215,1.));
         const theta=r(0,TAU);
         const leaf=ray(q,[sin(theta),r(-.743,.97),cos(theta)],r(.121,.472));
         m.rod(q,leaf,.007,wood,4,.0029);
         const k=Math.floor(r(0,buds.length));
         buds[k].add(...leaf,theta,r(.772,1.176),r(.746,1.243));
         if(j%2===0)buds[(k+1)%3].add(...q,theta-.318,r(.686,1.214),r(.871,1.233));
      }
   }
 }
 limb([[-6.41,.61,1.09],[-6.014,1.98,1.29],[-6.35,2.707,1.852],[-6.08,3.231,2.486],[-5.985,4.139,2.727],[-5.33,5.21,4.082],[-5.13,6.839,4.955]],.416,.094);
 limb([[-6.35,2.707,1.852],[-5.984,3.18,3.315],[-5.662,3.113,4.214],[-4.827,3.971,5.147],[-3.218,4.593,6.119],[-2.353,5.347,6.134],[-1.008,5.642,6.847]],.211,.016,19);
 limb([[-4.827,3.971,5.147],[-4.441,4.633,5.321],[-4.347,5.741,5.031],[-3.739,6.165,5.281]],.114,.011,7);
 limb([[-3.218,4.593,6.119],[-2.431,4.618,6.374],[-1.475,4.945,7.272],[-.719,5.413,7.67]],.056,.008,12);
 limb([[-5.985,4.139,2.727],[-5.442,4.721,3.314],[-4.692,4.681,3.747],[-3.006,5.174,4.153]],.173,.008,11);
 limb([[-6.08,3.231,2.486],[-7.326,4.182,3.451],[-8.264,5.68,3.334],[-8.346,6.874,3.971]],.17,.006,15);
 limb([[-5.33,5.21,4.082],[-6.06,6.381,5.361],[-6.281,6.91,6.289],[-6.176,7.144,7.191]],.132,.014,21);
 limb([[-5.984,3.18,3.315],[-6.183,3.544,4.73],[-6.041,3.678,6.48],[-6.447,3.664,7.38]],.111,.01,14);
 return [m.finish({bounds}),...buds.map(g=>({...g.finish(),range:167}))];
}
W.strand=field=>[...bank(field),school(field),...cherry(field)];
})();

