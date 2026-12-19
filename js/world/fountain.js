'use strict';
(() => {
const W=EV.world;
const {PI,sin,cos}=Math;
// Marble guardians stand in pairs around the eight water outlets. Each
// is a complete sculpture, visible from the walk and from the tree well.
function guardian(lite){
 const m=W.craft(),{white,ivory,grey,lime,stone}=W.palette;
 const {ball,tube,rod,box}=m;
 const {span,TAU,shade}=W;
 const n=lite?8:14;
 const slab=[.936,.91,.859,12];
 const pit=shade(grey,.676);
 for(const [w,y,h,l,c] of [[2.92,0,.141,4.79,lime],[2.686,.132,.188,4.588,slab],[2.942,.309,.148,4.834,white]]){
   box(0,y,0,w,h,l,c);
 }
 ball(0,1.07,-.043,.913,.707,1.716,slab,n,9);
 ball(0,1.504,.713,.811,1.094,.764,ivory,n,9);
 ball(0,2.176,.922,.966,1.025,.81,lime,n,10);
 const hand=shade(white,.906);
 for(const s of [-1,1]){
   ball(s*.619,1.061,-1.226,.484,.564,.797,ivory,n,7);
   tube([[s*.699,.911,-1.61],[s*.893,.716,-1.36],[s*.926,.674,-.642],[s*.846,.673,-.376]],[.192,.274,.237,.192],hand,n);
   tube([[s*.528,1.966,.72],[s*.643,1.24,.638],[s*.718,.809,.752],[s*.766,.687,1.831]],[.461,.404,.278,.177],ivory,n);
   ball(s*.766,.719,1.928,.363,.213,.412,ivory,9,6);
   for(const k of [-1,0,1])ball(s*.768+.181*k,.652,2.163,.125,.146,.226,slab,8,5);
   // Ears, recessed eyes and brow.
   ball(s*.693,2.992,1.112,.216,.309,.149,ivory,n,6);
   ball(s*.694,3.009,1.171,.126,.192,.103,grey,n,6);
   ball(s*.326,2.561,1.797,.192,.102,.094,grey,n,5);
   tube([[s*.139,2.627,1.854],[s*.333,2.747,1.791],[s*.551,2.724,1.627]],[.081,.109,.113],slab,8);
   ball(s*.319,2.54,1.853,.079,.066,.056,pit,7,5);
   ball(s*.227,2.159,1.877,.292,.223,.276,white,10,6);
   tube([[s*.262,2.407,1.825],[s*.42,2.331,1.733],[s*.579,2.32,1.67]],[.061,.129,.191],ivory,7);
 }
 ball(0,2.456,1.368,.735,.758,.625,ivory,n,9);
 ball(0,2.375,1.893,.195,.314,.154,slab,n,6);
 ball(0,2.295,2.012,.198,.097,.087,grey,10,6);
 ball(0,1.993,1.829,.346,.233,.217,stone,11,6);
 ball(0,1.986,2.018,.198,.131,.062,pit,10,6);
 for(let i=0;i<(lite?14:25);i++){
    const q=i*TAU/(lite?14:25);
    const p=(a,r,z)=>[sin(a)*r,2.109+cos(a)*r*1.123,z];
    tube([p(q,.642,1.464),p(q+.146,.795,1.384),p(q+.063,.912,1.152),p(q+.19,1.051,.85)],[.133,.161,.162,.046],i%3?slab:lime,6);
 }
 tube(W.path([[.259,.804,-1.54],[.59,.647,-2.017],[.82,.653,-1.381],[.858,.644,-.484],[.906,.739,-.282],[.797,.925,-.56]],4),.096,ivory);
 return m;
}
W.spillways=(m,garden,pools,polar,lite,plinth)=>{
 const {TAU,span,shade,palette:P}=W;
 const {white,ivory,gilt,lime,grey,stone}=P;
 const {ball,box,rod,tube}=m,{figure}=W.architecture(m);
 const guards=W.repeats(guardian(lite),[0,93,-70,19]);
 const face=.329+PI*.75;
 for(let i=0;i<8;i++){
   const a=face+TAU*(i+.5)/8,angle=a-PI/8;
   const p=(r,y,u=0)=>[r*sin(a)+cos(a)*u,y,-70+r*cos(a)-sin(a)*u];

   for(const [r,w,y,d,h,c] of [
      [12.815,2.691,88.364,8.12,1.862,lime],[12.907,2.92,90.192,8.284,.23,white],
      [12.407,2.38,90.392,7.187,1.474,stone],[12.313,2.63,91.847,7.384,.192,lime],
      [11.743,2.511,92.04,5.047,.231,ivory],[11.741,2.753,92.262,5.172,.158,white],
      [11.646,2.481,92.402,4.456,.374,lime]
   ])box(...p(r,y),w,h,d,c,a);
   for(const s of [-1,1]){
     const side=s*1.277;
     tube(W.path([p(13.112,92.314,side),p(14.279,92.131,side),p(14.93,91.235,side),p(16.316,90.716,side),p(17.116,90.312,side),p(17.189,88.746,side)],4),.242,ivory,10);
     ball(...p(16.531,90.475,side),.336,.363,.352,white,9,6);
     const run=t=>p(16.795+t*1.188,90.481+.156*t-1.978*t*t,side*.686);
     pools.jet(run,.081,i*.592+.241*s,88.85,lite);
   }
   guards.add(...p(11.64,92.763),a);
   pools.jet(t=>p(13.656+4.986*t,94.748+.963*t-6.952*t*t),.121,i*.358,88.85,lite);
   // A carved panel, laurel scrolls and a spout between the lions.
   function relief(u,v,d=0){return polar(angle+u/9.331,9.339+d,94.453+v)}
   for(const s of [-1,1]){
     box(...relief(2.386*s,0,.038),.142,2.164,.119,ivory,angle+2.386*s/9.336);
     const scroll=t=>{
       const phi=t*TAU*1.49-.822;
       return relief(s*(1.552+cos(phi)*(.911-.613*t)),sin(phi)*(.769-.548*t),.138);
     };
     tube(span(24,scroll),.082,white,6);
     for(let j=0;j<7;j++){
        const t=j/9;
        ball(...scroll(t),.107,.174,.086,j%2?white:lime,6,5,angle);
     }
     tube(W.path([relief(s*.134,-.797,.277),relief(s*.577,-.713,.151),relief(s*1.04,-.261,.136)],3),.056,ivory);
   }
   for(const [r,h,c] of [[.796,.092,lime],[.752,.073,white],[.565,.061,gilt]]){
     tube(span(26,t=>relief(r*cos(t*TAU),r*sin(t*TAU),.182)),h,c,6);
   }
   ball(...relief(0,0,.242),.573,.579,.433,white,12,7,angle);
   ball(...relief(0,-.493,.526),.17,.153,.183,grey,9,6,angle);
   pools.jet(t=>polar(angle,9.811+t*1.61,93.994+.283*t-2.34*t*t),.083,i*.496,92.04,lite);
   if(i%2===0){
      plinth(angle,9.073,96.579,1.456,.412);
      figure(...polar(angle,9.073,96.984),angle,3.852);
   }
 }
 return guards.finish();
};
})();
