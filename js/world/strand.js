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
// A single ridge runs from dry ground to the submerged end of the
// headland. Use the rendered triangles as the planting surface, so a
// swimmer sees continuous stone below the finer gravel and reed beds.
function rockyPoint(field){
 const lite=field.n===513,width=lite?32:64,rows=lite?92:184;
 const step=16/width,grid=[],m=W.craft();
 const {clamp,unit,cross,sub}=W;
 const ease=t=>{const q=clamp(t,0,1);return q*q*(3.-2.*q)};
 function top(u,d,x,z){
    // Sink the perimeter beneath both the visible triangles and the
    // smoother land sample used outside the lake. Only the buried rim
    // needs the extra depth. Keep the rock and reed bases unchanged.
    const soil=W.surveyPair(field,x,z)[0];
    const edge=min(u+16,-u,d+24,22-d);
    const bed=soil-64-.416+(edge<.96?min(0,field.height(x,z)-soil)*(1.-ease(edge/.96)):0);
    const bend=ease((d-5)/14);
    const middle=-6.688-.403*sin(.527*d)-1.837*bend;
    const extent=u<middle?6.929:5.737-.695*bend;
    const r=abs((u-middle)/extent);
    const channel=.071*sin(2.23*d+.881*u)+.081*sin(4.638*u-1.72*d)+.176*cos(.76*u+1.33*d);
    const crest=1.489+.264*cos(.277*d)+.167*cos(.837*d)-2.047*ease((d-2)/14.6);
    let rock=crest+channel-.662*r*r-.931*ease((r-.183)*1.38);
    rock+=.535*ease((u+8.43)/3.53)*(1.-ease((d-3)/8.7));
    const open=ease((d+1.71)/6.27)*(1.-ease((d-8.3)/4));
    rock-=(.247+.956*ease((u+5.43)/1.793))*open;
    rock+=.168*sin(2.09*d+1.411*u)*open;
    const fade=ease((d+24)/10)*(1.-ease((d-16)/6));
    const shelf=mix(bed,max(bed,rock),fade*(1.-ease((r-.627)/.373)));
    // Waves have cut into the soft strata. Break the straight edge
    // below the water, leaving the exposed roots and stones undisturbed.
    const deep=ease((-shelf-.67)/1.74);
    const scallop=.37*cos(.786*d+1.021*u)+.263*sin(2.13*d-.477*u)+.133*cos(4.777*d+1.234*u);
    const bluff=r+.154*channel+.186*scallop;
    const runout=fade*(1.-ease((bluff-.539)/.554))*ease(-u/1.312)*ease((16+u)/1.87);
    return mix(shelf,max(bed,min(-.698,bed+runout*(rock-bed+.528*scallop))),deep);
 }
 for(let j=0;j<=rows;j++){
    const d=-24+j*step;
    for(let i=0;i<=width;i++){
       const u=-16+i*step,[x,,z]=point(u,0,d);
       grid.push([x,64+top(u,d,x,z),z]);
    }
 }
 const cell=(i,j)=>grid[clamp(j,0,rows)*(width+1)+clamp(i,0,width)];
 for(let j=0;j<=rows;j++){
    const offset=m.count();
    for(let i=0;i<=width;i++){
       const n=unit(cross(sub(cell(i+1,j),cell(i-1,j)),sub(cell(i,j+1),cell(i,j-1))));
       const h=cell(i,j)[1]-64;
       const a=.846+.193*clamp(h,-1,1);
       m.vertex(cell(i,j),n,[a*.334,a*.311,a*.247,42]);
    }
    if(j)m.bridge(offset-width-1,offset,width+1,false);
 }
 function bed(u,d){
    const x=(u+16)/step,z=(d+24)/step,i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j;
    const s=cell(i+1,j)[1],t=cell(i,j+1)[1];
    return (a+b<=1?s*a+t*b+cell(i,j)[1]*(1.-a-b):
       s*(1.-b)+t*(1.-a)+cell(i+1,j+1)[1]*(a+b-1.))-64;
 }
 return {mesh:m.finish({key:'mosaic',bounds,bedSolid:true}),bed};
}
// Each rush is a long folded blade. The edges follow the twist of
// its midrib. Elongating the outside leaves makes them arc over the
// water, while the thicker inner leaves support the flowering spikes.
function sedges(lite,seed,stems=0){
 const m=W.craft(),roll=W.random(seed),r=(a,b)=>mix(a,b,roll());
 const blades=lite?11:18,steps=lite?5:9;
 for(let j=0;j<blades;j++){
    const a=2.39996*j+r(-.363,.426),g=j/(blades-1);
    const h=r(.841,1.202)*(1.-.421*g);
    const off=.061*g,spread=r(.081,.234)+g*.339,fall=g*g*r(.231,.72);
    const twist=r(-1.241,1.117),curl=r(-.486,.531),age=roll();
    const half=r(.0087,.0223)*(lite?1.251:1);
    const spine=t=>{
       const q=a+curl*t;
       const reach=off+t*(.189+.811*t)*spread;
       return [sin(q)*reach,h*t*(1.-fall*t*t)-.064,cos(q)*reach];
    };
    for(let i=0;i<=steps;i++){
       const t=i/steps,origin=spine(t),first=m.count();
       const along=W.unit(W.sub(spine(t+.005),spine(t-.005)));
       const q=a+twist*t;
       const n=W.unit(W.cross([cos(q),0,-sin(q)],along));
       const side=W.cross(along,n);
       const width=half*(.021+.981*(1.-t*t)**.66)*(.617+.437*sin(t*PI));
       for(const s of [-1,0,1]){
          const p=ray(ray(origin,side,s*width),n,.317*width*abs(s));
          const normal=W.unit(ray(n,side,-s*.379));
          m.vertex(p,normal,[s,t,-1.-age,41]);
       }
       if(i)m.bridge(first-3,first,3,false);
    }
 }
 for(let i=0;i<stems;i++){
    const h=r(.807,1.124),a=r(0,TAU),lean=r(.031,.142);
    const stalk=t=>[lean*sin(a)*(t*t+.18),h*t,lean*cos(a)*(t*t+.18)];
    const mass=[0,0,-3.182,41];
    m.tube([-.066,.227,.536,.778,1,1.039].map(stalk),.0041,mass,4);
    m.tube([.81,.827,.861,.933,.993,1.004].map(stalk),[.004,.014,.016,.016,.012,.004],
       [1,0,-3.182,41],lite?5:7,true);
 }
 return W.repeats(m,bounds);
}
function bank(field){
 const lite=field.n===513,rand=W.random(93671),r=(a,b)=>mix(a,b,rand());
 const {mesh,bed}=rockyPoint(field);
 const granite=[[.348,.307,.277,42],[.494,.457,.414,42],[.396,.394,.373,42]];
 const caps=granite.map((c,i)=>W.repeats(W.cobble(lite,[828,3873,915][i],c,[.806,.656,.838][i]),bounds));
 const small=granite.map((c,i)=>W.repeats(W.marineRock(lite,9362+151*i,c),bounds));
 const g=W.garden(field,748395),flowers=W.flowers(lite,bounds);
 const head=[];
 function stone(u,d,size,kind,cover=.21){
    const h=bed(u,d);
    if(h< -1.496||u> -2.17||u> -3.811&&d>7.42)return;
    const level=h-cover*size;
    const pile=size>.487?caps:small;
    const yaw=r(-2.43,2.37),tone=r(.778,1.146);
    // Leave loose earth for the rush roots inside the outer stones.
    if(Math.hypot(u+5.28,d-7.907)<size*.923+.618)return;
    pile[kind%3].add(...point(u,level,d),yaw,size,tone);
    if(pile===caps)head.push([u,d,size]);
 }
 for(let j=0;j<38;j++){
    const d=r(-17.84,16.67),u=r(-10.388,-4.497);
    stone(u,d,r(.431,1.423),j,r(.131,.356));
 }
 // Low irregular shoals read across the reflection. Keep the open
 // water between the shelf and the nearest turning circle of carp.
 for(const [u,d,s,k] of [
    [-3.932,4.051,1.073,2],[-3.33,4.756,.57,1],[-3.65,5.618,.8,1],
    [-3.27,6.378,.456,2],[-4.613,6.026,.887,1],[-4.137,7.427,.668,0],
    [-4.215,8.213,.543,1],[-4.594,9.23,1.024,2],[-4.951,9.942,.51,1],
    [-5.336,11.089,.942,2],[-5.531,12.234,1.139,0],[-6.573,13.769,.971,2],
    [-7.338,15.518,.872,0],[-7.022,16.497,.627,1]
 ])stone(u,d,s,k,.163);
 for(let j=0;j<94;j++){
    const d=r(-17.817,18.14),u=r(-12.134,-2.771);
    if(bed(u,d)<-.67)continue;
    const size=r(.068,.417);
    for(let i=0;i<(lite?3:6);i++){
       const a=i*2.39996;
       stone(u+cos(a)*.274*i,d+sin(a)*.185*i,size*r(.416,1.138),i,r(.12,.36));
    }
 }
 // Broken stones along the submerged ledges. Avoid the open basin
 // and make each stone intersect the same triangles a swimmer sees.
 const gravel=W.random(253478);
 for(let j=0;j<97;j++){
    const d=-10.21+28.216*gravel(),u=-1.512-3.027*gravel()-.149*max(0,d-7.167);
    for(let i=0;i<(lite?3:6);i++){
       const a=i*2.39996,t=i*.141;
       const x=u+t*cos(a),z=d+t*sin(a),y=bed(x,z);
       const radius=i===0?.37+.651*gravel():.083+.34*gravel();
       if(y> -1.422||x> -1.211||y< -8.44)continue;
       const block=radius>.42?caps:small;
       block[(i+j)%3].add(...point(x,y-.18*radius,z),a+d,radius,.824+gravel()*.357);
    }
 }
 const greens=[[.246,.337,.126],[.35,.432,.111],[.374,.443,.198],[.247,.367,.204]];
 for(let j=0;j<109;j++){
    const d=r(-19.12,10.953),u=r(-11.476,-3.727);
    if(bed(u,d)<.121||head.some(([a,b,s])=>Math.hypot(u-a,d-b)<.896*s))continue;
    const col=greens[j%4];
    const size=r(.386,1.154);
    for(let i=0;i<13;i++){
       const a=i*2.39996,off=r(.012,1.569);
       const x=u+off*sin(a),z=d+off*cos(a),y=bed(x,z);
       if(y<.069||x> -3.166||lite&&i%2)continue;
       const s=size*r(.476,1.151),at=point(x,y-.064*s,z);
       if(i===0&&y>.757)g.shrub(...at,s*1.518,.917*s,col,null,5);
       else g.tuft(...at,s,y<.366||j%6?8:10+j%4,col,g.petals[j%3]);
       if(i===2&&j%4===1)flowers.grow(j%4,...at,s*.534);
    }
 }
 const sedge=W.random(89112),rush=[sedges(lite,37934),sedges(lite,99134),sedges(lite,54338,1)];
 for(const [u,d,size] of [[-5.11,7.413,1.91],[-5.638,7.847,1.658],[-4.896,8.338,1.473],
     [-6.34,8.914,1.15],[-6.92,9.25,.877],[-4.844,5.674,1.15],[-5.728,4.987,1.134],
     [-4.863,2.372,.736],[-4.36,-2.472,1.311],[-4.395,-6.452,1.447]]){
    const tone=shade([.347,.441,.113],.954+.451*sedge());
    for(let i=0;i<(lite?8:16);i++){
       const a=i*2.39996,t=.572*sedge()+.098;
       const x=u+cos(a)*t,z=d+sin(a)*t,y=bed(x,z);
       const length=size*(1.069-.516*t)*(.77+.476*sedge());
       if(y>.014&&!head.some(([a,b,s])=>Math.hypot(x-a,z-b)<1.119*s+.16))
          rush[i%6===1?2:i%2].add(...point(x,y,z),a+.67*t,length*.846,tone[1]*2.207);
    }
 }
 const blades=rush.map(row=>({...row.finish(),range:163,branches:true}));
 return [mesh,...caps.concat(small).map(b=>b.finish()),...g.finish(bounds),...flowers.finish(),...blades];
}
function school(field){
 const group=W.shoal(W.carp(field.n!==513),bounds);
 // Independent turning circles feed tangents to the articulated tails.
 for(const [u,d,h,a,b,phase,speed,size,kind] of [
    [-.154,9.538,.401,1.394,1.154,5.602,-.337,1.178,3],
    [1.351,10.781,1.172,1.343,1.068,1.707,.317,1.013,3],
    [3.813,8.937,.373,1.514,1.637,4.296,-.361,1.174,4],
    [5.34,10.154,1.077,1.656,1.478,1.14,.347,.914,3],
    [-.939,13.684,.471,1.273,1.417,1.911,-.217,1.287,3],
    [-.315,14.78,1.264,2.016,1.774,3.621,-.186,.981,4],
    [4.41,16.431,1.369,2.19,1.814,4.369,.287,1.121,3],
    [1.307,19.663,.599,2.531,1.966,.984,.223,1.174,3],
    [6.738,11.666,.387,1.571,1.417,2.126,.253,1.271,3],
    [2.646,13.473,.313,1.348,1.176,1.941,.291,1.261,3],
    [9.124,16.041,.568,1.832,1.307,1.877,.283,1.184,4],
    [4.988,16.136,.432,1.414,1.74,1.478,.217,1.183,3]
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
 const stem=[0,0,0],hinges=[];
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
    m.tube([stem,mid,branch],[.0104,.0075,.0039],brown,4);
    for(let i=0;i<(lite?5:9);i++){
       const t=r(.14,1.),b=2.399*i+a;
       const p=t<.56?W.lerp(stem,mid,t/.56):W.lerp(mid,branch,(t-.56)/.44);
       const axis=W.unit([sin(b),r(-1.4,1.014),cos(b)]);
       const center=ray(p,axis,r(.024,.077)),pin=m.count();
       if(i%4===1){
          const d=W.unit(W.cross(axis,[.1,1,0]));
          const colour=i%3?[.591,.195,.082,1]:[.388,.408,.064,1];
          const tip=ray(center,axis,.062);
          const right=ray(center,d,.026),left=ray(center,d,-.023);
          m.tri(p,right,tip,colour);m.tri(tip,left,p,shade(colour,.819));
       }else{
          m.rod(p,center,.0031,brown,3,.0024);
          bloom(center,axis,r(.024,.051)*(lite?1.281:1.));
       }
       // The pedicel and all five petals turn together where the
       // flower meets its shoot. Pin the folded leaves there too.
       const turn=Math.round((Math.atan2(axis[0],axis[2])+PI)*4500)+1024;
       hinges.push([pin,m.count(),...p.map(v=>Math.round(v*4096)),turn]);
    }
 }
 const pivots=new Int16Array(m.count()*4);
 for(const [a,b,...joint] of hinges)for(let i=a;i<b;i++)pivots.set(joint,i*4);
 return {...W.repeats(m,bounds,'arbor'),pivots};
}
function cherry(field){
 const m=W.garden(field,71582),lite=field.n===513;
 const rng=W.random(912871),r=(a,b)=>mix(a,b,rng());
 const joints=new Map();
 const buds=[[1.042,.725,.627,1],[1.,.441,.449,1],[.793,.248,.169,1]]
   .map((color,i)=>spray(lite,71558+518*i,color));
 function limb(points,radius,end=.009,twigs=0){
   const steps=lite?3:6,line=W.path(points.map(a=>point(...a)),steps);
   const base=joints.get(points[0].join())||0;
   const flex=i=>base+(twigs?.042:.017)*(i/(line.length-1))**1.927;
   for(let i=0;i<points.length;i++)joints.set(points[i].join(),flex(i*steps));
   const turn=2.398*points[0][0];
   m.wood(line,t=>mix(radius,end,t**1.37)*(1.+.138*Math.exp(-t*12)),lite?7:12,turn,3,flex);
   // The terminal spur grows beyond the last fork. Flower buds sit
   // on the nodes themselves, with the same wind weight as the wood.
   if(twigs){
      for(let j=0;j<3;j++){
         const i=line.length-1-j*(lite?1:2);
         buds[j].add(...line[i],turn+j*2.399,.954-.087*j,.972+.079*j+2*Math.round(flex(i)*1000));
      }
   }
   for(let i=0;i<twigs;i++){
      const t=r(.109,1.);
      const idx=Math.round(t*(line.length-1)),p=line[idx];
      const a=i*2.399+points[0][2];
      const tangent=W.unit(W.sub(line[min(idx+1,line.length-1)],line[idx-1]));
      const axis=W.unit([sin(a),r(-.773,1.017),cos(a)]);
      const off=W.unit(ray(axis,tangent,.437-.538*W.dot(axis,tangent)));
      const l=ray(p,off,r(.416,1.326));
      const mid=W.lerp(l,p,r(.317,.61));mid[1]+=r(.048,.143);
      const arc=W.path([p,mid,l],2),give=flex(idx);
      const spring=(_,v)=>give+.034*v*v;
      const width=max(.0112,min(.025,.776*mix(radius,end,(idx/(line.length-1))**1.37)));
      m.wood(arc,(_,i)=>width*[1,.811,.511,.347,.217][i],lite?4:5,a,3,spring);
      const n=lite?3:5;
      for(let j=0;j<n;j++){
         const t0=r(.297,.997),s=(j===0?.988:t0)*4,f=Math.floor(s);
         const q=W.lerp(arc[f],arc[f+1],s-f);
         const start=mix(spring(f,f/4),spring(f+1,(f+1)/4),s-f);
         const theta=r(0,TAU);
         const leaf=ray(q,[sin(theta),r(-.743,.97),cos(theta)],r(.121,.472));
         const crook=ray(W.lerp(q,leaf,.473),off,.044);
         crook[1]+=.017*cos(theta*2.3);
         m.wood([q,crook,leaf],t=>mix(.0076,.00389,t),4,theta,3,(_,u)=>start+.018*u);
         const k=Math.floor(r(0,buds.length));
         buds[k].add(...leaf,theta,r(.772,1.176),r(.808,1.247)+2*Math.round((start+.018)*1000));
         if(j%2===0)buds[(k+1)%3].add(...q,theta-.318,r(.686,1.214),r(.893,1.233)+2*Math.round(start*1000));
      }
   }
 }
 limb([[-6.41,.61,1.09],[-6.014,1.98,1.29],[-6.35,2.707,1.852],[-6.08,3.231,2.486],[-5.985,4.139,2.727],[-5.33,5.21,4.082],[-5.13,6.839,4.955]],.416,.094);
 limb([[-6.35,2.707,1.852],[-5.984,3.18,3.315],[-5.516,3.516,4.114],[-4.683,4.183,5.032],[-3.694,5.113,5.696],[-2.919,5.757,6.023],[-1.842,6.163,6.372]],.211,.016,19);
 limb([[-4.683,4.183,5.032],[-4.441,4.633,5.321],[-4.347,5.741,5.031],[-3.739,6.165,5.281]],.114,.011,7);
 limb([[-3.694,5.113,5.696],[-2.953,5.152,5.791],[-2.443,5.345,6.519],[-1.674,5.704,6.971]],.056,.008,12);
 limb([[-5.985,4.139,2.727],[-5.442,4.721,3.314],[-4.692,4.681,3.747],[-3.006,5.174,4.153]],.173,.008,11);
 limb([[-6.08,3.231,2.486],[-7.326,4.182,3.451],[-8.264,5.68,3.334],[-8.346,6.874,3.971]],.17,.006,15);
 limb([[-5.33,5.21,4.082],[-6.06,6.381,5.361],[-6.281,6.91,6.289],[-6.176,7.144,7.191]],.132,.014,21);
 limb([[-5.984,3.18,3.315],[-6.183,3.544,4.73],[-6.041,3.678,6.48],[-6.447,3.664,7.38]],.111,.01,14);
 return [...m.finish(bounds),...buds.map(g=>({...g.finish(),pivots:g.pivots,range:167}))];
}
W.strand=field=>[...bank(field),school(field),...cherry(field)];
})();

