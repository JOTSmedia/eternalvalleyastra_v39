'use strict';
(() => {
const W=EV.world;
(W.detailFiles??=[]).push('caustics.jpg');
const {sin,cos,abs,min,max,hypot,pow,PI}=Math;
const {span,shade,TAU,clamp,mix,sub,cross,lerp,unit,ray}=W;
const shell=[.943,.882,.739,32],chalk=[.795,.736,.641,32],sandstone=[.67,.591,.476,32],tarnish=[.499,.389,.253,32];
const quartz=[1.,.821,.556,33],glass=[.948,.897,.734,33],granite=[.421,.417,.349,35];
const mark=[.511,.37,.219,32],sand=[.838,.791,.682,32];
const reef={x:1320,y:-24,z:1710,angle:PI,bounds:[1320,-13,1700,126]};
function model(m,bounds,extras){return m.finish({key:'mosaic',bounds,range:323,...extras})}
function quartzSpire(m,xyz,diameter,h,phase=0,lateral=0,color=quartz){
 const [x,y,z]=xyz;
 const base=(a,r,f)=>[x+lateral*f+diameter*.5*r*sin(a),y+h*f,z+diameter*.5*r*cos(a)];
 const n=6;
 for(let i=0;i<n;i++){
    const a=phase+TAU*i/n,b=phase+TAU*(i+1)/n;
    const t=shade(color,.89+.184*cos(a*1.56));
    const u=base(a,1,.844),v=base(b,1,.844);
    m.quad(base(a,1.03,0),base(b,1.03,0),v,u,t);
    m.tri(u,v,base(phase,.097,1),shade(t,1.21));
 }
}
function pedestal(m,x,y,z,h,w,a){
 const site=W.architecture(m).plane(x,y,z,a);
 const {box}=site;
 box(0,-2.,0,w*1.1,2.341,w*1.1,sandstone);
 box(0,.328,0,w,.232,w,shell);
 box(0,.549,0,w*.88,h-.986,w*.88,chalk);
 box(0,h-.501,0,w*.914,.173,w*.914,shell);
 box(0,h-.338,0,w*1.073,.231,w*1.073,sandstone);
 box(0,h-.117,0,w*1.098,.117,w*1.098,shell);
 for(const s of [-1,1]){
   box(s*w*.341,.632,w*.449,.076,h-1.247,.114,shell);
   box(0,.648,w*.449,w*.709,.111,.114,shell);
   box(0,h-.703,w*.449,w*.711,.123,.114,shell);
 }
 
}
// Blank tablet forms and medallions. No memorial identity, plot number
// or inventory state is attached to the decorative stonework.
function tablet(){
 const m=W.craft(),{quad,tri,ball,tube,box}=m;
 const line=(a,r,v)=>[r*cos(a),2.127+r*.579*sin(a),v];
 box(0,-.621,0,2.529,1.083,1.129,sandstone);
 box(0,.371,0,2.114,1.773,.588,chalk);
 for(const sign of [-1,1]){
    for(let j=0;j<16;j++){
       const a=PI*j/16,b=PI*(j+1)/16,z=.291*sign;
       tri(line(a,1.057,z),line(b,1.057,z),[0,2.12,z],chalk);
       if(sign>0)quad(line(a,1.057,z),line(b,1.057,z),line(b,1.057,-z),line(a,1.057,-z),sandstone);
    }
    tube([[-.931,.441,.311*sign],...span(16,t=>line((1-t)*PI,.931,.311*sign)),[.931,.441,.311*sign]],.066,shell,6);
    tube(span(16,t=>[.278*sin(t*TAU),1.914+.271*cos(t*TAU),sign*.324]),.046,tarnish,5);
    for(let k=0;k<5;k++){
       const a=k*TAU/5;
       ball(sin(a)*.139,1.915+cos(a)*.139,sign*.347,.083,.092,.062,shell,7);
    }
 }
 return m;
}
function memorialArch(m,site,scale,crystal,beds){
 const {x,y,z,angle}=site;
 const {p:point}=W.architecture(m).plane(x,y,z,angle);
 const p=(u,v,d=0)=>point(u*scale,v*scale,d*scale);
 const box=(u,v,d,w,h,b,mat)=>m.box(...p(u,v,d),w*scale,h*scale,b*scale,mat,angle);
 const bar=(q,r,w,c)=>m.rod(q,r,w*scale,c,9);
 const {lathe,quad,tri,ball}=m;
 // The portal on the reef and the ruined arch on the shelf share a
 // family of masonry. Only the deeper reef carries mineral uprights.
 for(let i=0;i<5;i++){
    box(0,-3.+i*.419,.48,16.982-.872*i,3.393,11.823-i*1.26,shade(chalk,1.-.05*(i%3)));
 }
 for(const s of [-1,1]){
    const u=4.896*s;
    box(u,2.043,0,3.311,7.463,3.404,sandstone);
    box(u,9.46,0,3.171,6.18,3.386,chalk);
    for(const t of [-1,1]){
       const f=t*1.891;
       pedestal(m,...p(u,2.061,f),scale*2.341,scale*2.528,angle);
       lathe(...p(u,4.341,f),[[0,1.26],[.239,1.27],[.47,1.106],[.712,.909],
          [9.68,.836],[9.813,.994],[10.142,.988],[10.358,1.146],[10.467,1.363],[10.864,1.422],[11.042,1.332]]
          .map(([h,r])=>[h*scale,r*scale]),shell,15);
       for(let j=0;j<12;j++){
          const a=TAU*j/12,v=sin(a),w=cos(a);
          bar(p(u+v*.841,4.912,f+w*.841),p(u+v*.816,14.046,f+w*.816),.082,shade(chalk,1.116));
          ball(...p(u+v*1.086,14.823,f+w*1.086),.227*scale,.324*scale,.269*scale,chalk,8);
       }
       box(u,15.423,f,3.199,.517,2.876,shell);
    }
    if(crystal){
       pedestal(m,...p(8.46*s,0,5.811),3.473,3.183,angle);
       pedestal(m,...p(13.614*s,.036,6.624),2.977,2.784,angle);
       quartzSpire(m,p(8.46*s,3.122,5.809),1.713,9.458,.19*s);
       quartzSpire(m,p(13.614*s,2.825,6.624),1.391,5.231,.523*s,0,glass);
       quartzSpire(m,p(4.691*s,.478,9.137),1.173,5.566,.84*s,0,glass);
       for(let i=0;i<5;i++){
          const q=TAU*i/5;
          quartzSpire(m,p(4.691*s+.69*sin(q),.2,9.237+.679*cos(q)),.617,1.843+.418*sin(2.48*q),q,-.642*sin(q));
       }
    }
    for(const v of [2.371,5.413,9.032,11.487,15.437,18.587]){
       beds.push([p(u+s*1.29,v,1.882),scale*(v<12?1.39:.798)]);
    }
    beds.push([p(s*6.218,2.001,3.514),2.263*scale]);
    beds.push([p(s*3.951,1.682,3.948),1.376*scale]);
 }
 W.architecture(m).vault(...p(0,9.486,0),angle,3.351*scale,4.182*scale,1.024*scale,3.296*scale,'round',shell,chalk,true,21);
 box(0,14.802,0,12.71,1.042,4.262,shell);
 box(0,15.751,0,13.693,.453,5.085,sandstone);
 box(0,16.178,0,13.129,1.285,4.486,shell);
 box(0,17.491,0,14.07,.427,5.211,shell);
 box(0,17.9,0,14.484,.332,5.288,sandstone);
 for(const face of [-1,1]){
   const d=2.132*face;
   tri(p(-7.167,18.232,d),p(0,21.746,d),p(7.167,18.232,d),chalk);
   for(let i=-14;i<=14;i++)box(i*.453,16.941,2.429*face,.299,.328,.664,shell);
   for(const s of [-1,1]){
     const edge=p(7.213*s,18.228,d),peak=p(0,21.733,d);
     bar(edge,peak,.256,shell);
     bar(p(6.517*s,18.44,d),p(0,21.271,d),.119,sandstone);
     if(face>0)quad(edge,peak,p(0,21.733,-d),p(7.213*s,18.228,-d),sandstone);
     for(let i=0;i<6;i++){
       const t=i/6;
       const q=p(s*(1.367+2.16*t),19.039+.874*t-.846*t*t,d*1.051);
       ball(...q,.413*scale,.157*scale,.164*scale,shell,7);
     }
   }
   m.tube(span(24,t=>p(1.071*sin(TAU*t),19.621+.987*cos(TAU*t),d*1.081)),.164*scale,shell,8);
   ball(...p(0,19.62,d*1.148),.793*scale,.799*scale,.187*scale,sandstone,16,8,angle);
   box(0,13.492,1.971*face,1.143,1.221,.782,shell);
 }
 if(crystal){
    quartzSpire(m,p(0,2.031,2.467),1.592,7.747,.261);
    for(let i=0;i<9;i++){
       const a=i*2.417;
       quartzSpire(m,p(1.143*sin(a),1.96,2.317+1.069*cos(a)),.71+.333*cos(i),3.681+1.284*cos(a*5.99),i*.327,-1.198*sin(a),i%3?glass:quartz);
    }
 }

}

Object.assign(W,{memorialArch,tablet,quartzSpire});
W.seabed=field=>{
 const m=W.craft(),beds=[];
 const tablets=W.repeats(tablet(),reef.bounds);
 memorialArch(m,reef,1,true,beds);
 for(const s of [-1,1]){
    for(const [d,u,sc] of [[13.54,6.041,1.249],[11.256,17.128,1.013],[5.846,21.27,.89]]){
       const x=1320+s*u,z=1710-d;
       tablets.add(x,field.height(x,z)-.16,z,PI-s*.183,sc);
    }
 }
 return [...W.freshwaterBeds(field),...W.fallBubbles(field),
    ...W.labelled('underwater-plunge-pool',...W.plunge(field)),
    ...W.labelled('underwater-koi',...W.shallows(field)),
    ...W.labelled('underwater-abyss',...W.abyss(field)),
    ...W.labelled('underwater-bathymetric',...W.shelf(field),...W.sandChannel(field)),
    ...W.labelled('underwater-coral-reef',...W.inhabitants(field,reef),...W.reefGarden(field,reef,beds,true),model(m,reef.bounds),{...tablets.finish(),range:261})];
};
})();
