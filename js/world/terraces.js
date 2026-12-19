'use strict';
(() => {
const W=EV.world;
const {PI,cos,sin}=Math;
W.terraces=(m,garden,field,polar)=>{
 const {TAU,palette:P,span,shade}=W;
 const {ivory,lime,white,stone,gilt,grey,ochre,jade,gold,ash,bronze,path}=P;
 const {column,plane,vault,dome,cornice,figure,finial}=W.architecture(m);
 const lite=field.n===513;
 const N=lite?8:12;
 function pavilion(a,dist,scale=1){
   const [x,y,z]=polar(a,dist,88.126),q=a+PI;
   const {p,box}=plane(x,y,z,q);
   const r=7.4*scale;
   const w=2*r;
   const h=14.1*scale;
   const d=2.38*scale;
   const above=y+h+2.09;
   for(let j=0;j<5;j++)box(0,j*.253,0,w+4-j*.74,.284,w+4-j*.74,ivory);
   for(const side of [0,1,2,3]){
      const f=q+side*PI*.5,face=plane(x,y,z,f);
      const c=r-1.34*scale;
      face.box(c,1.28,c,d,h-1.28,d,stone);
      for(const u of [-c,c]){
         column(...face.p(u,1.261,r+.25),h-1.23,scale*.725,ivory,N);
         finial(...face.p(u,h+1.715,c),3.88*scale);
      }
      vault(...face.p(0,h-5.9*scale,r-.597),f,4.85*scale,5.19*scale,.737*scale,1.27*scale,'round',ivory,stone,true,12);
      face.box(0,h-.62,r-.113,w,.635,1.829,lime);
      if(side===2){
        face.box(0,1.268,r-1.302,w-2,h-1.72,.43,shade(ochre,.567));
        for(let j=-2;j<=2;j++)face.box(j*1.74*scale,1.46,r-.748,.396*scale,h-3.63,.153,gilt);
      }
      const base=face.p(0,h+.81,r+.72);
      m.tri(face.p(-r,h+.81,r+.728),face.p(r,h+.81,r+.728),face.p(0,h+3.71*scale,r+.728),stone);
      for(const s of [-1,1])m.rod(face.p(s*r,h+1.08,r+.807),face.p(0,h+3.772*scale,r+.807),.23*scale,ivory);
      m.ball(...base,.51,.51,.356,gilt,7);
   }
   cornice(x,y+h,z,w,w,1.785*scale,q);
   m.disc(x,above-.287,z,6.41*scale,.66,jade,24);
   m.disc(x,above+.36,z,5.81*scale,2.36*scale,stone,24);
   for(let i=0;i<14;i++){
     const k=i*TAU/14;
     m.box(x+5.82*scale*sin(k),above+.539,z+5.82*scale*cos(k),.735*scale,2.*scale,.152,ash,k);
     m.rod([x+6.02*scale*sin(k),above+.53,z+6.02*scale*cos(k)],[x+6.02*scale*sin(k),above+2.69*scale,z+6.02*scale*cos(k)],.091,bronze,4);
   }
   m.disc(x,above+2.595*scale,z,6.13*scale,.373,ivory,24);
   dome(x,above+.373+2.595*scale,z,5.79*scale,5.82*scale,jade,20);
 }
 function gallery(a,b,r,n){
   const top=98.61;
   for(let j=0;j<=n;j++){
     const t=W.mix(a,b,j/n),u=W.mix(a,b,(j+1)/n);
     column(...polar(t,r,88.116),7.31,.487,ivory,N);
     if(j===n)break;
     const q=(t+u)/2,len=2*r*Math.abs(sin((u-t)/2)),offset=r*cos((u-t)/2);
     vault(...polar(q,offset,95.185),q,len/2-.402,2.811,.383,1.184,'round',ivory,lime,true,10);
     m.box(...polar(q,offset,98.172),len+.21,.63,1.834,ivory,q);
     m.box(...polar(q,offset,98.78),len+.23,.37,2.15,jade,q);
     m.box(...polar(q,offset,99.132),len+.25,.12,2.231,gold,q);
   }
 }
 for(const s of [-1,1]){
    // The side porticoes frame the distant valley. Keep the northern
    // sightline across the water open from the arrival path.
    pavilion(s*1.821,79.053,.941);
    if(s>0){
       pavilion(.689,78.03,1.092);
       gallery(.835,1.436,78.22,7);
    }
    // Raised beds step out from the two side pavilions. Vary plant
    // heights and leave gaps for the garden paths.
    for(let j=0;j<4;j++){
       const a=1.987+.269*j,b=a+.218;
       const mid=.5*(a+b);
       const inner=73.48,outer=79.3;
       for(let i=0;i<9;i++){
          const u=s*W.mix(a,b,i/9),v=s*W.mix(a,b,(i+1)/9);
          const p=(t,r,h)=>polar(t,r,88.17+h);
          m.quad(p(u,inner,.273),p(v,inner,.273),p(v,outer,.273),p(u,outer,.273),[.201,.235,.128,7]);
          for(const r of [inner,outer]){
             m.quad(p(u,r,.012),p(v,r,.012),p(v,r,.351),p(u,r,.351),stone);
             m.rod(p(u,r,.411),p(v,r,.411),.159,ivory,6);
          }
          const t=.5*(u+v),w=sin(i*.631+s+j*1.736);
          garden.shrub(...p(t,inner+1.,.33),2.54,.817+.211*w,garden.green,null,4);
          garden.shrub(...p(t,outer-2.1,.363),3.14,1.46+.514*w,garden.green,garden.petals[(i+j)%3],5);
       }
       for(const t of [s*a,s*b]){
          const p=(r,h)=>polar(t,r,88.17+h);
          m.quad(p(inner,0),p(outer,0),p(outer,.4),p(inner,.4),stone);
          m.rod(p(inner,.411),p(outer,.411),.159,ivory,6);
       }
       garden.spire(...polar(s*mid,outer-1.6,88.32),12.97+4.8*cos(j*1.74+s*.619),.159);
    }

 }
 // A balustrade and planted terraces, rather than trees emerging through paving.
 for(let j=0;j<12;j++){
   const a=TAU*j/12,b=a+PI/6,k=(a+b)*.5;
   figure(...polar(k,36.68,89.61),k+PI,3.148);
   figure(...polar(k,56.89,89.471),k+PI,3.452);
   const hole=(i=>absDistance(i,Math.round(i/(PI/2))*(PI/2))<.084);
   for(let i=0;i<14;i++){
     const t=W.mix(a,b,i/14),u=t+PI/84;
     if(hole(t+.016))continue;
     m.quad(polar(t,60,88.224),polar(t,67.1,88.224),polar(u,67.1,88.224),polar(u,60,88.224),[.247,.347,.136,7]);
     for(const r of [59.84,67.1])m.rod(polar(t,r,88.247),polar(u,r,88.247),.216,ivory,5);
     if(i%3===0)garden.shrub(...polar(t+.02,63.15,88.146),3.12,1.3,garden.green,garden.petals[(i+j)%7],5);
   }
   for(const q of [a+.123,a+.399]){
     const r=52.28;
     const [x,y,z]=polar(q,r,88.14);
     m.lathe(x,y,z,[[0,.327],[.31,.326],[.591,.184],[2.691,.077],[2.83,.174],[3.116,.158],[3.29,.342],[3.341,.346]],bronze,8);
     m.lathe(x,y,z,[[3.34,.211],[3.895,.318],[3.94,.311,bronze],[4.18,.013,bronze]],P.lantern,6);
     for(const side of [-1,1])m.rod([x+side*.204,y+3.337,z],[x+side*.318,y+3.898,z],.035,bronze,4);
   }
 }
 function absDistance(a,b){return Math.abs(b-a)}
 const z0=-70;
 for(const r of [60.411,66.84,81.187,89.036]){
   m.loop(0,88.104,z0,r,.138,ivory,144,6);
 }
 for(const a of [-.199,.199,PI-.189,PI+.189,-PI/2-.158,PI/2+.158]){
   for(let i=0;i<6;i++){
     const r=68+i*4.46;
     m.disc(...polar(a,r,88),1.38,.397,ivory,16);
     m.disc(...polar(a,r,88.31),1.18,.131,P.leaf,16);
     garden.spire(...polar(a,r,88.32),7.86+i*.42,.13,[.164,.268,.112]);
   }
 }
};
})();
