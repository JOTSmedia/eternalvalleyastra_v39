'use strict';
(() => {
const W=EV.world;
W.plaza=(field,plantings)=>{
 const {sin,cos,PI,abs,max}=Math;
 const {palette:P,TAU,shade,span}=W;
 const {ivory,lime,gold,gilt,grey,white,ochre,stone,bronze,ash}=P;
 const path=[.821,.747,.631,15];
 const m=W.craft(),pools=W.pools(),garden=W.garden(field,12073);
 const {rod,ball,box,loop,lathe,disc,tube,tri,quad}=m;
 const random=W.random(1673248),rnd=(a,b)=>a+(b-a)*random();
 const lite=field.n===513;
 const z0=-70;
 const polar=(a,r,y)=>[sin(a)*r,y,z0+cos(a)*r];
 function band(r1,r2,y,c,n=144){
   lathe(0,0,z0,[[y,r1],[y,r2]],c,n);
 }
 function paving(a,b,r1,r2,y,material,segments=14){
   for(let j=0;j<segments;j++){
     const u=W.mix(a,b,j/segments),v=W.mix(a,b,(j+1)/segments);
     quad(polar(u,r1,y),polar(u,r2,y),polar(v,r2,y),polar(v,r1,y),material);
   }
 }
 // The paths fall away just beyond the center terrace. Radial routes to
 // the west, east and south remain clear for the long garden walks.
 disc(0,86.55,z0,90,1.51,shade(path,.91),160);
 band(.02,35,88.166,path);
 band(49,60,88.169,path);
 for(const r of [23.5,24.14,25.32,33.4,34.4,49.5,50.42,57.4,58.2,65.1,66.2,79.52]){
   band(r,r+.36,88.197,r%2<1?white:grey);
   band(r+.36,r+.48,88.207,gilt);
 }
 const waterBed=[.246,.373,.38,3];
 // Submerged stone tiles, a broad coping, two spillways and the elevated tree well.
 disc(0,88.138,z0,23.92,.14,waterBed,132);
 lathe(0,0,z0,[[88.13,22.92],[88.76,22.92],[88.93,22.75,white],[89.034,22.76],[89.12,23.01,ivory],
    [89.12,23.85],[89.034,24,white],[88.91,24.02],[88.719,23.871,ivory],[88.38,23.901,lime],[88.139,24.198,stone]],ivory,154);
 loop(0,88.849,z0,24.01,.059,gilt,152);
 pools.basin(0,88.85,z0,15.3,22.986,.685);
 for(const [r,y0,y1,rIn] of [[15.61,88.86,90.44,12.54],[12.86,90.44,92.04,9.21]]){
   lathe(0,0,z0,[[y0-.95,r+.14],[y0+.19,r+.13],[y0+.4,r,white],[y0+.95,r-.283,stone],[y1-.33,r-.281],
     [y1-.17,r+.13,white],[y1-.072,r+.16],[y1-.072,r-.358],[y1-.59,r-.41],[y1-.59,0,waterBed]],ivory,144);
   pools.basin(0,y1,z0,rIn,r+.186,.57);
   pools.overflow(0,y1+.012,z0,y1-y0+.16,r+.161,.566,208);
 }
 lathe(0,0,z0,[[91.18,9.25],[92.27,9.39],[92.54,9.635,white],[92.769,9.61],[92.94,9.281],[93.18,9.219,gilt],
    [93.28,9.334],[95.527,9.331,stone],[95.822,9.365],[96.02,9.606,white],[96.124,9.541,gilt],
    [96.377,9.728],[96.631,9.73,white],[96.654,8.67,white],[96.461,8.624],[96.456,0,[.254,.337,.134,7]]],ivory,128);
 for(const y of [93.32,95.51])loop(0,y,z0,9.36,.08,white,120);
 function plinth(a,r,y,w,h){
   for(const [base,span,mult,c] of [[0,.14,1.09,grey],[.14,.15,1.04,ivory],[.29,.5,.88,stone],[.79,.11,1,lime],[.9,.1,1.075,white]]){
      box(...polar(a,r,y+h*base),w*mult,h*span,w*mult,c,a);
   }
 }
 const lions=W.spillways(m,garden,pools,polar,lite,plinth);
 // Protect the base of the basin with a low border of leaves and white flowers.
 band(24.013,25.697,88.215,[.248,.295,.139,7]);
 loop(0,88.239,z0,25.749,.152,ivory,164);
 loop(0,88.181,z0,26.072,.118,lime,164);
 for(let i=0;i<(lite?285:517);i++){
    const t=TAU*i/(lite?285:517);
    garden.shrub(...polar(t,rnd(24.449,25.113),88.201),rnd(.696,1.433),rnd(.368,.702),[.189,.25,.091],i%3?null:garden.petals[6],3);
 }
 const tree=W.lifeTree(garden,field);
 // Twelve parterres divided by pale paving and framed by low hedges.
 for(let j=0;j<12;j++){
   const a=j*TAU/12,b=(j+1)*TAU/12;
   const lo=a+.073,hi=b-.073;
   paving(lo,hi,35.71,49.3,88.233,[.228,.25,.119,7]);
   for(const q of [a-.074,a+.074]){
     rod(polar(q,34.52,88.198),polar(q,49.52,88.198),.239,ivory,6);
     for(let i=0;i<12;i++)garden.shrub(...polar(q,36.183+1.126*i,88.25),1.88,.859,[.183,.285,.081],null,4);
   }
   for(const r of [35.47,48.73]){
     tube(span(22,t=>polar(W.mix(lo,hi,t),r,88.25)),.232,ivory);
     for(let i=0;i<23;i++)garden.shrub(...polar(W.mix(lo,hi,i/22),r,88.263),2.16,.792,[.158,.269,.107],null,3);
   }
   for(let i=0;i<(lite?119:263);i++){
      const t=random(),u=random(),r=36.3+11.73*u;
      const hue=(j+Math.floor(t*4)+Math.floor(u*2.1))%7;
      const p=polar(W.mix(lo,hi,t),r,88.212);
      garden.tuft(...p,rnd(.79,1.77),10+(i%4),garden.olive,garden.petals[hue]);
      if(i%6===0)garden.shrub(...p,rnd(1.88,3.53),rnd(.93,1.58),garden.green,garden.petals[hue],5);
   }
   const angle=(lo+hi)*.5;
   plinth(angle,36.68,88.152,1.683,1.449);
   plinth(angle,56.89,88.152,1.73,1.327);
   for(const q of [a-.075,a+.075])garden.spire(...polar(q,58.82,88),rnd(8,14),.151);
   for(const q of [a-.116,a+.116])garden.spire(...polar(q,65.17,88),rnd(13,19),.138);
   for(const q of [a+.129,b-.129]){
     const [x,y,z]=polar(q,32.95,88.139);
     const seat=(u,v,d)=>[x+u*cos(q)+d*sin(q),y+v,z-u*sin(q)+d*cos(q)];
     // Slatted pale stone seats on profiled supports with bronze arms.
     for(const s of [-1,1]){
       for(const [w,h,d,v,c] of [[.432,.084,.67,0,grey],[.314,.059,.59,.084,ivory],[.249,.228,.514,.143,lime],[.36,.046,.606,.371,ivory]])
          box(...seat(s*1.113,v,0),w,h,d,c,q);
       const rail=W.path([seat(s*1.372,.476,-.279),seat(s*1.372,.693,-.171),seat(s*1.372,.719,.091),seat(s*1.372,.643,.238),seat(s*1.372,.491,.249)],3);
       tube(rail,.034,bronze,6);
       for(const d of [-.279,.249])disc(...seat(s*1.372,.498,d),.062,.06,gilt,7);
     }
     box(...seat(0,.413,0),3.095,.061,.671,stone,q);
     for(let i=-2;i<=2;i++)box(...seat(0,.474,.142*i),3.19,.062,.129,ivory,q);
   }
   const at=t=>polar(W.mix(a+.044,b-.044,t),56.89,89.876);
   tube(span(16,at),.218,ivory);
   for(let i=0;i<=22;i++){
      const p=at(i/22);
      rod([p[0],88.16,p[2]],p,.121,white);
   }
 }
 W.terraces(m,garden,field,polar);
 const bounds=[0,109,-70,117];
 return [m.finish({bounds}),lions,...W.labelled('tree',...tree),...garden.finish(bounds),...pools.finish(bounds)];
};
})();
