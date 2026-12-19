'use strict';
(() => {
const W=EV.world;
const {PI,sin,cos}=Math;
// Local flower heads give the borders volume at standing height. The same
// mix of stems, leaves and blossoms can be planted in distant gardens.
function bouquet(lite,seed,kind,blossom,small){
 const {TAU,shade,unit,ray,cross,lerp}=W;
 const rng=W.random(seed),r=(x,y)=>x+rng()*(y-x);
 const m=W.craft();
 const base=[.448,.561,.183,7],dark=[.231,.351,.141,7];
 function blade(o,a,h,w,len,c,tip){
   const end=[o[0]+sin(a)*len,o[1]+h,o[2]+cos(a)*len];
   const mid=lerp(o,end,.521);mid[1]+=w*.67;
   const u=[w*cos(a),0,-w*sin(a)];
   const left=ray(mid,u,1.),right=ray(mid,u,-1.);
   const n=unit([.26*sin(a),.81,.26*cos(a)]);
   const first=m.vertex(o,n,shade(c,.694));
   m.vertex(left,n,c);
   m.vertex(end,n,tip||shade(c,1.264));
   m.vertex(right,n,shade(c,.856));
   m.face(first,first+1,first+2);m.face(first,first+2,first+3);
 }
 for(let i=0;i<(lite?6:9);i++){
   const a=r(0,TAU),d=r(.071,.364);
   const u=sin(a),v=cos(a);
   const h=r(.514,1.093);
   const from=[u*d*.73,-.151,v*d*.73];
   const end=[u*d*1.213,h,v*d*1.213];
   const mid=lerp(from,end,.81);
   m.rod(from,kind?mid:end,.0087,base,3,.004);
   for(let j=0;j<(lite?3:6);j++){
      const p=lerp(from,mid,r(.126,.794));
      blade(p,j*2.39+a,r(.073,.23),r(.017,.044),r(.061,.27),j%2?base:dark);
   }
   const tone=shade(blossom,r(.931,1.316));
   // Use the very same endpoints at distance. A folded, coloured
   // silhouette replaces many subpixel petals and stems.
   if(small){
      const d=[v,0,-u];
      small.tri(ray(from,d,-.019),ray(from,d,.019),end,base);
      small.tri(lerp(from,mid,.32),ray(mid,d,.078),ray(mid,d,-.079),dark);
      if(kind){
         small.tri(ray(mid,d,.066),ray(mid,d,-.065),ray(end,[0,1,0],.044),tone);
         small.tri(ray(mid,[u,0,v],.069),ray(mid,[u,0,v],-.061),end,tone);
      }else{
         for(let j=0;j<4;j++){
            const a=j*PI*.5;
            const petal=angle=>[end[0]+.1*sin(angle),end[1]+.03,end[2]+.1*cos(angle)];
            small.tri(petal(a),petal(a+PI*.5),ray(end,[0,-1,0],.04),shade(tone,.92+.12*(j%2)));
         }
      }
   }
   if(kind){
      m.rod(mid,end,.027,tone,4,.011);
      const n=lite?8:16;
      for(let j=0;j<n;j++){
        const s=j/n;
        blade(lerp(mid,end,s),a+j*2.416,.047,.023,.014+.048*(1.-s),tone);
      }
   }else{
      m.ball(...end,.046,.036,.046,[.956,.554,.111,7],5,3);
      const n=lite?6:9;
      for(let j=0;j<n;j++)blade(end,a+j*TAU/n,r(-.034,.068),.044,.104,tone);
   }
 }
 return m;
}
W.flowers=(lite,bounds)=>{
 const tints=[[.551,.384,.818,7],[.977,.916,.846,7],[.921,.47,.509,7],[.959,.712,.124,7]];
 const variants=tints.map((c,i)=>{
    const light=W.craft();
    const group=W.repeats(bouquet(lite,1331+i*373,i%2===0,c,light),bounds);
    const {vertices:shape,indices}=light.finish();
    return {...group,detailLevels:[{shape,indices,distance:89}]};
 });
 const rng=W.random(56839);
 return {
   grow(i,x,y,z,size=1){variants[i%4].add(x,y,z,rng()*W.TAU,size,.711+rng()*.564)},
   finish(){return variants.map(v=>({...v.finish(),detailLevels:v.detailLevels,centerY:.52,range:lite?120:195})).filter(v=>v.instances)}
 };
};
})();
