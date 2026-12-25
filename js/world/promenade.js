'use strict';
(() => {
const W=EV.world;
const {abs,hypot,atan2,max,min,sin,cos,PI}=Math;
const route=[
 [-120,18.208,834],[-120,18.179,828],[-120,17.65,822],[-120,16.55,815],
 [-120,16.233,806],[-120,17.75,797],[-120,20.655,788],[-120,23.494,780],
 [-120,26.85,772],[-120,30.012,764],[-118,32.854,756],[-109,35.173,748],
 [-102,37.585,740],[-94,40.409,732],[-86,42.22,724],[-79,43.148,716],
 [-72,42.947,708],[-64,41.715,700],[-58,40.394,692],[-50,39.116,684],
 [-42,38.338,676],[-35,38.15,668],[-28,38.037,660],[-20,38.077,652],
 [-13,38.382,644],[-5,39.399,636],[-.569,42.669,628],[0,46.482,620],
 [0,51.196,612],[0,54.061,604],[0,54.204,597],[0,54.052,594.9]
];
function promenade(field){
 const {gold,bronze,white,lime,stone,ivory,gilt,timber,cedar,path,lantern}=W.palette;
 const m=W.craft(),garden=W.garden(field,3768);
 const {box,rod,quad,tube,lathe}=m;
 const lite=field.n===513,random=W.random(2796),range=(a,b)=>a+(b-a)*random();
 // A continuous arrival promenade along the specified centre line. The
 // cedar portion clears the tidal channel on piles and has no arches.
 const walk=W.path(route,18);
 function place(i,side=0,lift=0){
    const [x,y,z]=walk[i];
    const [a,,b]=walk[max(0,i-1)],[c,,d]=walk[min(walk.length-1,i+1)];
    const u=(b-d)/hypot(c-a,b-d),v=(c-a)/hypot(c-a,b-d);
    const width=3.326+min(1,max(0,(z-802)/31))*6.97+min(1,max(0,(614-z)/20))*3.114;
    return [x+side*width*u,y+lift,z+side*width*v];
 }
 for(let i=0;i<walk.length-1;i++){
   const [x,y,z]=walk[i];
   const span=z<=705&&z>=639;
   const at=(s,h=0)=>place(i,s,h),next=(s,h=0)=>place(i+1,s,h);
   const a=at(-1),b=at(1),c=next(1),d=next(-1);
   const rise=c[1]-a[1];
   const step=abs(rise)>.041&&!span;
   if(step){
     const nn=c.slice(),dd=d.slice();
     nn[1]=dd[1]=a[1];
     quad(a,b,nn,dd,path);
     quad(dd,nn,c,d,stone);
   }else quad(a,b,c,d,span?W.shade(timber,1.292+random()*.368):path);
   if(span){
     const p=at(-1.078,-.017),q=at(1.078,-.017);
     rod(p,q,.042,bronze,4);
     quad(at(-1,-.293),at(1,-.293),next(1,-.293),next(-1,-.293),timber);
   }
   for(const s of [-1,1]){
     const mat=span?timber:stone;
     const h=span?-.303:-4.896;
     quad(at(s),next(s),next(s,h),at(s,h),mat);
     // A side stair at the lower garden turn. The long promenade is
     // already stepped, so begin each strip at its own tread height.
     // Extend its risers through the soil and close the exposed ends.
     const gardenTurn=s===-1&&i>=217&&i<227;
     if(gardenTurn){
        const front=at(s),end=next(s),top=front[1];
        for(let j=0;j<10;j++){
           const d=j*.83,y=top-.141*j;
           const p=(v,u,h=0)=>[v[0]-u,y+h,v[2]];
           const z=d+.833,edge=j%2?stone:lime;
           quad(p(front,d),p(end,d),p(end,z),p(front,z),edge,[0,1,0]);
           quad(p(front,z),p(end,z),p(end,z,-2.92),p(front,z,-2.92),stone);
           quad(p(front,d),p(front,z),p(front,z,-2.92),p(front,d,-2.92),stone);
           quad(p(end,d),p(end,z),p(end,z,-2.92),p(end,d,-2.92),stone);
           if(j<7)quad(p(front,z-.119,.009),p(end,z-.119,.009),p(end,z,.009),p(front,z,.009),ivory,[0,1,0]);
        }
     }else{
       quad(at(s,.129),next(s,.129),next(s*1.149,.129),at(s*1.149,.129),span?cedar:ivory);
       quad(at(s*1.149,.129),next(s*1.149,.129),next(s*1.149,h),at(s*1.149,h),mat);
       quad(at(s,.129),next(s,.129),next(s),at(s),mat);
     }
     if(span||z>805||z<642){
       for(const t of [.634,1.226])rod(at(s*1.085,t),next(s*1.085,t),t===.634?.043:.073,t===.634?bronze:gilt,5);
       if(i%3===0){
         const [u,v,w]=at(s*1.088);
         box(u,v-.138,w,.196,1.456,.209,mat);
         box(u,v+1.306,w,.236,.111,.234,gold);
       }
     }
     if(span){
       if(i%12===0){
         const a=at(s*.827,-.293);
         rod(a,[a[0],field.height(a[0],a[2])-2,a[2]],.346,timber,8,.472);
         rod(at(s*1.13,-.286),at(s*.82,-2.974),.21,cedar,6);
         rod(a,at(-s*.826,-.293),.25,timber,6);
         rod(at(s*.81,-.584),at(-s*.821,-3.519),.1,timber);
       }
     }else if(z<825&&z>605){
       if(i%2===0){
         const [u,h,k]=at(s*range(1.287,2.446));
         const w=s===-1&&abs(k-735.72)<3.73?735.72+(k<735.72?-1:1)*(3.73+abs(k-735.72)*.41):k;
         const y=field.height(u,w);
         if(y>=field.top(u,w)-.06){
           const scale=range(.62,2.01);
           const col=garden.petals[Math.floor((z+173.)/5)%7];
           garden.shrub(u,y-.24,w,scale*1.848,scale,garden.olive,random()>.48?col:null,5);
           garden.tuft(u,y,w,scale,10+(i%4),garden.green,col);
         }
       }
       if(i%27===0){
         const [u,h,k]=at(s*1.817);
         const w=s===-1&&abs(k-735.72)<5.3?k-6.55:k;
         const low=field.height(u,w);
         if(low>=field.top(u,w)-.24)garden.spire(u,low,w,range(5.217,9.808),.118);
       }
     }
     if(i%21===5){
       const [u,h,w]=at(s*1.092);
       lathe(u,h,w,[[0,.385],[.261,.384],[.352,.247],[1.556,.172],[1.728,.263,gilt],[2.061,.314,lantern],[2.188,.369,bronze],[2.517,.018,gilt]],span?timber:stone,8);
     }
   }
 }
 for(let j=0;j<93;j++){
   const i=Math.floor(range(41,247));
   const [x,,k]=place(i,range(3.575,12.624)*(j%2?-1:1));
   const z=x< -102&&abs(k-735.4)<8.?k+(k>735.4?8.6:-8.6):k;
   if(field.top(x,z)>field.height(x,z)+.01||z>832||abs(x+120)<9.452)continue;
   if(j%4===0)garden.tree(x,z,range(6.776,11.118),j%8?'cherry':'oak');
   else garden.spire(x,field.height(x,z)-.18,z,range(7.268,20.974),range(.093,.181));
 }
 const bounds=[-61,31,716,158];
 return [m.finish({bounds}),...garden.finish(bounds)];
}
W.arrivalPath=()=>W.path(route,18);
W.promenade=promenade;
})();
