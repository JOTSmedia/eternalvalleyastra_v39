'use strict';
(() => {
const W=EV.world;
// The gate faces the southwest bend. The clear channel through its
// middle is shared by the camera, swimmers, reflections and the atlas.
W.structures=field=>{
 const m=W.craft(),lite=field?.n===513;
 const {sin,cos}=Math,{TAU,span}=W;
 const {box,quad,ball,lathe,tube}=m;
 const {gold,bronze,iron}=W.palette;
 const char=[.146,.12,.105,5],copper=[.341,.234,.14,1],stone=[.331,.333,.339,3];
 const lacquer=[.735,.19,.067,5],lacquerEdge=[.54,.121,.056,5];
 const cap=[.149,.153,.164,6],rim=[.342,.354,.322,6];
 const n=lite?20:32;
 for(const z of [-5,5]){
    // Dark stone shoes extend into the lake bed. Iron hoops and a
    // water-darkened collar separate the painted wood from the wet base.
    lathe(0,48,z,[[0,1.263],[13.707,1.263],[13.923,1.273],[14.072,1.142],
       [15.863,1.121],[16.328,1.15],[16.413,1.112],[16.536,1.072],[16.563,.893],[16.563,0]],stone,n);
    lathe(0,64.49,z,[[0,1.086],[.098,1.106],[.283,1.084],[.296,1.012],[.86,.981],
       [.876,1.019],[.934,1.017,copper],[.963,.933],[1.031,.921,lacquerEdge]],iron,n);
    lathe(0,65.48,z,[[0,.932],[.322,.929],[6.25,.808],[8.918,.779]],lacquer,n);
    for(const [y,r] of [[65.64,.944],[71.671,.821],[74.3,.799]]){
       lathe(0,y,z,[[0,r],[.04,r+.027],[.117,r+.026],[.14,r]],copper,n);
       for(let j=0;j<8;j++)ball(r*sin(j*TAU/8),y+.078,z+r*cos(j*TAU/8),.053,.053,.053,gold,6,4);
    }
    lathe(0,74.38,z,[[0,.786],[.131,.89],[.147,.89],[.226,1.06],[.37,1.061],
        [.398,.954,bronze],[.468,.952],[.571,1.165],[.662,1.163]],char,n);
    box(0,75.01,z,1.612,.364,1.73,lacquerEdge);
    for(const u of [-1,1]){
       box(0,72.713,z+u*.926,.661,.128,.51,char);
       box(0,72.799,z+u*.83,.58,.117,.36,copper);
    }
 }
 box(0,71.884,0,.903,.861,16.392,lacquer);
 box(0,71.815,0,.863,.09,16.361,lacquerEdge);
 box(0,72.702,0,.925,2.65,1.143,lacquer);
 for(const s of [-1,1]){
    box(0,71.859,8.12*s,.948,.925,.213,bronze);
    box(0,71.922,8.232*s,.824,.749,.041,char);
    // A raised blossom fills the inset between the two beams.
    box(.504*s,72.91,0,.16,1.962,1.352,bronze);
    box(.596*s,72.984,0,.16,1.813,1.207,char);
    for(const sign of [-1,1]){
       box(.69*s,73.044,sign*.508,.047,1.673,.045,gold);
       box(.69*s,73.86+sign*.793,0,.047,.047,1.019,gold);
    }
    for(let j=0;j<5;j++){
       const a=j*TAU/5;
       const petal=span(14,t=>{
          const k=t*TAU,r=.214-.159*cos(k),h=.113*sin(k);
          return [.713*s,73.867+r*cos(a)-h*sin(a),r*sin(a)+h*cos(a)];
       });
       tube(petal,.026,gold,5);
    }
    ball(.718*s,73.867,0,.046,.086,.086,gold,9,5);
 }
 // Stack the deep lintel, shadow line, roof skirt and folded ridge.
 // Close the exposed end grain so the crest also holds from below.
 function beam(width,y0,y1,r0,r1,material,endpoint=material){
    const p=(t,side,top)=>[side*(top?r1:r0),(top?y1:y0)+1.328*(.1*t)**4,t];
    const steps=lite?28:42;
    for(let j=0;j<steps;j++){
       const a=width*(2*j/steps-1),b=width*(2*(j+1)/steps-1);
       for(const s of [-1,1])quad(p(a,s,0),p(b,s,0),p(b,s,1),p(a,s,1),material);
       quad(p(a,-1,1),p(a,1,1),p(b,1,1),p(b,-1,1),material);
       quad(p(a,-1,0),p(b,-1,0),p(b,1,0),p(a,1,0),material);
    }
    for(const t of [-width,width])quad(p(t,-1,0),p(t,1,0),p(t,1,1),p(t,-1,1),endpoint);
 }
 beam(9.683,75.022,75.154,.806,.862,lacquerEdge);
 beam(9.764,75.142,75.775,.842,.876,lacquer,bronze);
 beam(9.925,75.743,75.826,.931,.955,copper);
 beam(9.982,75.811,76.16,1.027,1.113,char);
 beam(10.152,76.134,76.242,1.162,1.164,rim);
 beam(10.156,76.237,76.599,1.163,.17,cap);
 beam(10.173,76.581,76.713,.197,.159,iron,bronze);
 for(let k=-13;k<=13;k++){
    const z=k*.738,y=1.328*(z*.1)**4;
    for(const s of [-1,1])tube([[s*.144,76.619+y,z],[s*1.159,76.264+y,z]],.037,rim,5,true);
 }
 const architecture=m.finish({bounds:[1130,65,190,24]});
 const v=architecture.vertices,c=cos(Math.PI/4),s=sin(Math.PI/4);
 for(let j=0;j<v.length;j+=10){
    const x=v[j],z=v[j+2],u=v[j+3],w=v[j+5];
    v[j]=1130+x*c+z*s;v[j+2]=190+z*c-x*s;
    v[j+3]=u*c+w*s;v[j+5]=w*c-u*s;
 }
 return {architecture,plantings:[]};
};
})();
