'use strict';
(() => {
const W=EV.world;
// An intertwined trunk and buttress roots grown around the fountain's
// raised planter. Every leader continues into radial limbs and small twigs.
W.lifeTree=(grove,field)=>{
 const m=W.craft();
 const {sin,cos,PI,max,min}=Math;
 const {path,lerp,ray,unit,dot,cross,sub,TAU,mix,shade,palette:P}=W;
 const rnd=W.random(779353),range=(a,b)=>a+(b-a)*rnd();
 const z0=-70,level=96.63;
 const lite=field.n===513;
 const arbor=W.arbor(lite);
 const buds=[],leaders=[],laterals=[];
 const bark=[.402,.294,.202,8],light=[.627,.443,.287,8],shadow=[.235,.159,.091,8];
 const moss=[.241,.284,.085,7];
 const pt=(a,r,h)=>[r*sin(a),level+h,z0+r*cos(a)];
 const wood=()=>shade(bark,range(.76,1.24));
 // Ridges in a parallel-transport frame follow the twist of each limb.
 function limb(control,radii,color,n=10,steps=4,twist=0){
   const center=path(control.map((p,i)=>[...p,radii[i]]),steps);
   const points=center.map(p=>p.slice(0,3));
   let side;
   const phase=range(0,TAU),repeat=Math.max(1,Math.round(TAU*radii[Math.floor(radii.length*.4)]/3.246));
   let vTex=phase;
   for(let i=0;i<points.length;i++){
     const p=points[i],v=i/(points.length-1);
     const axis=unit(sub(points[min(points.length-1,i+1)],points[max(0,i-1)]));
     if(!side||Math.abs(dot(axis,side))>.991)side=Math.abs(axis[1])>.7?[1,0,0]:[0,1,0];
     const up=unit(cross(axis,side));side=cross(up,axis);
     const first=m.count();
     if(i)vTex+=Math.hypot(...sub(p,points[i-1]))/min(8.61,2.395+2.74*center[i][3]);
     const lo=max(0,i-1),hi=min(points.length-1,i+1);
     const taper=W.clamp((center[lo][3]-center[hi][3])/max(.001,Math.hypot(...sub(points[lo],points[hi]))),-.43,.43);
     for(let j=0;j<=n;j++){
       const q=j*TAU/n,d=q+v*twist;
       const knot=sin(q*4+phase+.48*sin(v*10))+sin(q*9-v*1.76)*.37;
       const ridge=.096*knot+sin(q*3+v*7)*.053;
       const r=max(.003,center[i][3])*(1+ridge);
       const at=a=>ray(side.map(e=>e*cos(a)),up,sin(a));
       const normal=unit(ray(at(d-.263*cos(4*q+phase+.48*sin(v*10))),axis,taper));
       const pos=ray(p,at(d),r);
       const c=shade(color,1.+.118*knot+.061*range(-1,1));
       m.vertex(pos,normal,[c[0],phase+j*repeat/n,vTex,c[3]]);
     }
     if(i)m.bridge(first-n-1,first,n+1,false);
   }
 }
 limb([pt(0,0,-.83),[-.39,level+4,z0],[.91,level+9,z0-.14],[-.83,level+14,z0+.84],pt(0,.1,18.6)],
      [4.43,3.27,2.77,2.447,1.719],shadow,22,5,2.68);
 for(let j=0;j<19;j++){
   const a=j*TAU/19+range(-.089,.089),h=range(3.8,10.3);
   const root=[pt(a,range(7.45,8.43),-.54),pt(a-.056,6.35,.29),pt(a+.138,5.1,.988),
     pt(a-.11,4.163,2.53),pt(a+.22,3.43,h*.71+1),pt(a+.59,2.16,h+2)];
   const r=range(.448,.984);
   limb(root,[.089,r*.61,r,r*.996,r*.716,.32],j%4?wood():moss,9,3,1.47);
   for(const sign of [-1,1]){
     const a0=a+sign*.17;
     limb([pt(a0,range(6.12,8.),-.21),pt(a0+.14,5.78,.34),root[2],root[3]],[.05,r*.31,r*.33,.09],wood(),7,2);
   }
 }
 for(let k=0;k<9;k++){
    const phi=k*TAU/9+.21;
    const m1=range(.86,1.223),m2=k%4===1?-.911:1.16;
    const q=phi+1.4*m2;
    const c=[pt(phi-.651,5.66,-.26),pt(phi-.24,4.12,2.03),pt(phi,3.06,5.44),
     pt(phi+.57*m2,2.26,8.),pt(phi+1.21*m2,2.27,10.75),pt(phi+1.68*m2,2.56,13.4),pt(q,3.37,16.31),pt(q-.31,4.89,18.51)];
    c[4][0]+=.85;c[5][0]-=.43;c[6][0]-=.62;
    const radii=[1.67,1.485,1.29,1.1,1.13,1.19,1.24,.931].map(r=>r*m1);
    limb(c,radii,k%4===0?shade(light,.764):wood(),lite?12:19,5,2.16);
    leaders.push([c[7],radii[7]]);
    for(let i=0;i<(lite?2:5);i++){
      const a=TAU*i/5+jitter();
      const thread=c.map((p,j)=>{
        const f=a+j*.46;
        return ray(p,[sin(f),0,cos(f)],radii[j]*.86);
      });
      limb(thread,radii.map(r=>r*range(.107,.26)),i===1?shadow:wood(),6,3,.5);
    }
 }
 function jitter(){return range(-.18,.18)}
 function crown(p,s){
    const c=shade([.293,.409,.153,7],range(.781,1.231));
    grove.crown(...p,s*.458,c,null,lite?3:4);
    arbor.bud(p,s);
    buds.push([p,s]);
 }
 // Long reaching boughs and multi-order forks. Keep some openings in the canopy.
 for(let i=0;i<15;i++){
    const a=i*2.39996+.42;
    const turn=range(-.56,.56);
    const high=i>9;
    const reach=high?range(8,19):range(18.371,28.961);
    const end=range(high?32.7:19.73,high?44:31.7);
    const start=pt(a-.15,1.38,range(10.71,15.31)),elbow=pt(a+.087,reach*.369,range(17.392,21.69));
    const outer=pt(a+turn,reach,end);
    const knot=pt(a+turn-.15,reach*.682,end*(.909+.061*cos(i*4.786)));
    const ri=range(.941,1.563);
    limb([start,pt(a,4.08,15.896+.97*cos(i*3.718)),elbow,knot,outer],[ri*1.18,ri,ri*.769,ri*.42,.14],wood(),lite?8:13,3,1.53);
    crown(outer,range(6.732,11.113));
    for(let j=0;j<4;j++){
      const f=(j+1)*.21,r=reach*(.61+.49*f);
      const dir=a+turn*f+range(-.635,.635);
      const base=lerp(elbow,knot,f);
      const middle=pt(dir,r*.91,mix(base[1]-level,end,.52)+range(-.11,2.33));
      const tip=pt(dir+range(-.164,.19),r+range(-.46,2.841),end+range(-2.63,3.741));
      limb([base,middle,tip],[.634-.34*f,.362,.052],wood(),7,3);
      crown(tip,range(6.125,9.07));
      for(let k=0;k<4;k++){
         const phase=range(0,TAU),spread=range(1.145,5.35);
         const high=[tip[0]+sin(phase)*spread,tip[1]+range(-2.81,5.582),tip[2]+cos(phase)*spread];
         const from=lerp(middle,tip,range(.11,.74));
         const to=lerp(from,high,.53);to[1]+=range(-1.,1.);
         limb([from,to,high],[.141,.083,.013],wood(),5,1,.18);
         if(k<2||!lite)crown(high,range(3.682,7.11));
      }
    }
 }
 // Three older stems wind around the live centre. Their main ridges
 // follow each leader over the crossings and split into small side roots.
 function leader(a,turn,spread,tone,roll){
    const f=(u,r,h)=>pt(a+turn*u,r*spread,h);
    const base=[
      f(-1.486,7.881,-.372),f(-1.266,5.851,.833),f(-.947,4.463,3.164),
      f(-.454,3.311,5.913),f(.089,3.867,8.461),f(.383,3.532,10.892),
      f(.681,3.754,13.071),f(.642,4.031,14.697),f(.817,4.951,16.393),
      f(.761,8.637,18.761),f(1.012,12.693,20.288),f(.837,16.973,23.879)
    ];
    const radii=[.168,.718,.946,1.213,1.17,1.261,1.021,.916,.763,.61,.351,.118];
    limb(base,radii,tone,lite?12:18,5,roll);
    for(let i=0;i<(lite?4:7);i++){
       const offset=i*TAU/7+.21;
       const rib=base.map((p,j)=>{
          const q=offset+j*.294*turn+.253*sin(j*1.231+i);
          const along=unit(sub(base[min(base.length-1,j+1)],base[max(0,j-1)]));
          const c=unit(cross(along,[cos(a),0,-sin(a)]));
          const d=cross(along,c);
          return ray(p,ray(c.map(l=>l*cos(q)),d,sin(q)),radii[j]*.962);
       });
       const width=range(.109,.22);
       limb(rib,radii.map((r,k)=>r*width*(1.06-.051*k)),shade(tone,range(.713,1.263)),6,3,roll*.72);
    }
    for(const s of [-1,1]){
       const tip=f(-1.157+s*.363,7.911,-.181);
       limb([base[3],f(-.942,.538+4.43,3.491),f(-1.126+s*.14,5.776,.992),tip],[.261,.417,.368,.081],tone,8,4);
    }
    const spur=base[9];
    const e=f(.489,14.683,23.11),end=f(.327,18.314,27.381);
    limb([spur,f(.537,12.941,20.733),e,end],[.382,.307,.179,.041],tone,8,4);
    crown(base.at(-1),6.32);
    crown(end,4.616);
 }
 leader(2.662,-.954,1.019,shade(light,.819),1.926);
 leader(2.579,1.328,.917,shade(bark,1.27),-1.818);
 leader(-.618,1.357,1.099,shade(light,.864),-1.966);
 // Lateral twigs carry leafy fans into the gaps between upright forks.
 // Keep daylight visible beneath the crown and above the water.
 const leafRandom=W.random(431022);
 const rng=(a,b)=>a+leafRandom()*(b-a);
 for(const [point,s] of buds){
   const span=point[1]-level;
   if(span<22.1&&Math.hypot(point[0],point[2]-z0)<19.1)continue;
   const count=span>33?(lite?7:6):span>27?4:1;
   for(let i=0;i<count;i++){
       const a=rng(0,TAU),radius=rng(.147,.796)*s;
       const tip=[point[0]+sin(a)*radius,point[1]+rng(-.316,.379)*s,point[2]+cos(a)*radius];
       const tone=shade(i%3===2?[.235,.365,.157,7]:[.341,.437,.143,7],rng(.767,1.277));
       const size=(lite?.568:.421)*s*rng(.594,1.27);
       grove.crown(...tip,size,tone,null,lite?4:6);
       if(i%2===0&&span>28){
          const stem=lerp(point,tip,.521);stem[1]+=.829;
          limb([point,stem,tip],[.082,.052,.009],wood(),4,1);
       }else laterals.push([point,tip]);
   }
 }
 for(let i=0;i<118;i++){
   const a=range(0,TAU),r=range(5.,8.68);
   grove.tuft(...pt(a,r,-.257),range(.34,.891),8,[.255,.347,.096]);
 }
 // Continue each thick leader to a nearby live fork instead of leaving
 // an open end in the underside of the crown. Resolve this after the
 // original plantings so none of the paths or sight lines are reseeded.
 const taken=new Set();
 for(const [p,radius] of leaders){
   let end,nearest=Infinity;
   for(const [q] of buds){
      if(taken.has(q)||q[1]<p[1]+3.79)continue;
      const cost=Math.hypot(...sub(q,p))-.19*(q[1]-p[1]);
      if(cost<nearest){nearest=cost;end=q}
   }
   if(!end)continue;
   taken.add(end);
   const knee=lerp(p,end,.374),joint=lerp(p,end,.741);
   knee[1]+=.963;joint[0]+=range(-.716,.716);
   limb([p,knee,joint,end],[radius*.971,radius*.763,radius*.346,.069],wood(),lite?7:10,3,.621);
 }
 // A small woody link under every outlying spray keeps it attached
 // against the sky, including from a camera below the fountain canopy.
 for(const [point,tip] of laterals){
   const stem=lerp(point,tip,.537);
   stem[1]+=.163*Math.hypot(...sub(tip,point));
   limb([point,stem,tip],[.062,.037,.006],wood(),3,1);
 }
 return [m.finish({bounds:[0,118,-70,48],key:'lifeBark',detail:'life.jpg'}),...arbor.finish()];
};
})();
