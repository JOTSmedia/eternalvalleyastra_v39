'use strict';
(() => {
const W=EV.world;
// West-facing torii in Mirror Lake. The foot of each post reaches
// beneath the water in the same space as the approaching camera.
W.structures=()=>{
 const m=W.craft();
 const {disc:cyl,box,quad}=m;
 const dark=[.133,.12,.104,0],gold=W.palette.gold,slate=W.palette.slate,bronze=W.palette.bronze;
 const lacquer=[.73,.203,.079,0];
 for(const z of [185,195]){
  cyl(1130,48,z,1.14,17.4,dark,12);
  cyl(1130,65.4,z,.94,9.6,lacquer,16,.76);
  for(const y of [65.4,74.25])cyl(1130,y,z,.99,.24,bronze,16);
  cyl(1130,74.52,z,1.17,.43,dark,12);
 }
 box(1130,71.85,190,.84,.86,16.2,lacquer);
 box(1130,72.7,190,1,2.65,1.34,bronze);
 box(1129.43,72.94,190,.14,1.98,1.07,gold);
 for(let j=-10;j<10;j++){
   const crown=(u,x,y)=>[1130+x,75+y+1.32*(u*.1)**4,190+u];
   for(const x of [-.79,.79]){
    quad(crown(j,x,0),crown(j+1,x,0),crown(j+1,x,.8),crown(j,x,.8),lacquer);
    quad(crown(j,x*1.24,.8),crown(j+1,x*1.24,.8),crown(j+1,x*1.24,1.32),crown(j,x*1.24,1.32),dark);
    quad(crown(j,x*1.24,1.32),crown(j+1,x*1.24,1.32),crown(j+1,0,1.65),crown(j,0,1.65),slate);
   }
   quad(crown(j,-.79,0),crown(j+1,-.79,0),crown(j+1,.79,0),crown(j,.79,0),dark);
 }

 return {architecture:m.finish({bounds:[1130,68,190,24]}),plantings:[]};
};
})();
