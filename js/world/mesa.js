'use strict';
(() => {
const W=EV.world;
const {TAU,clamp,shade}=W;
const {PI,sin,cos,abs,max,min,pow,hypot,round}=Math;
(W.detailFiles??=[]).push('sandstone.png');
const sage=[.406,.431,.216],olive=[.241,.329,.113],dry=[.826,.681,.419];
// Rounded fracture faces are inset in bands along an irregular plan.
// The centre of each rock extends below the terrain so that a single
// outcrop can span the discontinuity from the lip of a mesa to its foot.
function knuckle(seed,tall,lite){
 const random=W.random(seed),m=W.craft(),n=tall?(lite?14:23):(lite?9:13);
 const column=tall&&seed===7511;
 const profile=column?
     [[-3.721,1.256],[-2.716,1.169],[-2.103,1.123],[-1.721,.966],[-1.219,.959],
       [-.736,.911],[-.628,.896],[-.592,.926],[-.198,.863],[-.083,.859],
       [-.047,.873],[.174,.838],[.298,.757],[.321,.661],[.351,.346]]:
     tall?
     [[-3.34,1.37],[-2.61,1.268],[-1.821,1.11],[-1.615,1.167],[-1.581,.958],
       [-1.13,.888],[-.797,.847],[-.69,.803],[-.625,.918],[-.501,.917],
       [-.487,1.003],[-.366,1.026],[-.284,.987],[-.227,.903],[-.201,1.],
       [-.119,.978],[-.046,.81],[.036,.828],[.123,.726],[.163,.558],[.192,.261]]:
     [[-.942,1.038],[-.189,1.063],[-.064,1.018],[.039,.947],[.07,.992],[.179,.898],[.239,.729],[.268,.563],[.303,.18]];
 const pigment=tall?[.559,.391,.301,51]:[.739,.568,.418,52];
 const points=Array.from({length:n},(_,i)=>{
    const a=(i+random()*.316)*TAU/n+seed*.472;
    const radius=.792+.154*random()+.102*sin(a*3.+seed)+.072*cos(a*5.973);
    const side=(v)=>Math.sign(v)*pow(abs(v),.71);
    return [1.276*radius*side(sin(a)),.032*sin(a*3.032)+.039*random(),.884*radius*side(cos(a))];
 });
 const rows=profile.map(([y,r],j)=>points.map(([x,h,z],i)=>{
    const b=.964+.069*random()+.021*cos(i*7.+j*.738);
    const radius=Math.min(r*b,1.119);
    return [x*radius+y*.067*sin(seed),y+h+.029*random()+.011*sin(7*i+2*j)+x*(column?.103:.019),z*radius+y*.086*cos(seed)];
 }));
 let mesh=m;
 const tri=(a,b,c,na,nb,nc,albedo)=>{
    const corner=W.unit(W.cross(W.sub(b,a),W.sub(c,a)));
    const blend=tall?.597:.697;
    const add=(p,n)=>mesh.vertex(p,W.unit(W.lerp(corner,n,blend)),albedo);
    mesh.face(add(a,na),add(b,nb),add(c,nc));
 };
 const normals=rows.map((row,j)=>row.map((p,i)=>{
    const h=W.sub(row[(i+1)%n],row[(i+n-1)%n]);
    const v=W.sub(rows[min(rows.length-1,j+1)][i],rows[max(j-1,0)][i]);
    return W.unit(W.cross(h,v));
 }));
 const colors=rows.map((row,j)=>j?shade(pigment,.856+.139*random()+.052*cos(j*.671)):null);
 // Keep the original random plan and the same critical ledges in every
 // version. At a distance, collapse only intermediate rows and spokes.
 function rings(profileRows,count){
   for(let row=1;row<profileRows.length;row++){
     const j=profileRows[row],last=profileRows[row-1],tint=colors[j];
     const lo=rows[last],hi=rows[j],a=normals[last],b=normals[j];
     for(let q=0;q<count;q++){
       const i=round(n*q/count),k=round(n*(q+1)/count)%n;
       tri(lo[i],lo[k],hi[k],a[i],a[k],b[k],tint);
       tri(lo[i],hi[k],hi[i],a[i],b[k],b[i],tint);
       if(j===rows.length-1)tri(hi[i],hi[k],[0,profile[j][0]+.031,0],b[i],b[k],[0,1,0],shade(tint,1.063));
     }
   }
 }
 rings(rows.map((_,i)=>i),n);
 function reduced(distance,count,ledges){
    mesh=W.craft();
    rings(ledges,count);
    const {vertices:shape,indices}=mesh.finish();
    return {shape,indices,distance};
 }
 m.detailLevels=[
   reduced(38,tall?12:8,column?[0,2,3,5,7,9,11,13,14]:tall?[0,3,4,7,8,10,13,14,16,18,20]:[0,1,3,5,7,8]),
   reduced(77,tall?8:6,column?[0,3,7,12,14]:tall?[0,3,7,11,17,20]:[0,1,5,8]),
   reduced(188,5,column?[0,7,14]:tall?[0,11,20]:[0,1,7])
 ];
 return m;
}
function yucca(){
 const m=W.craft();
 const random=W.random(915);
 for(let j=0;j<28;j++){
    const a=j*2.39996,c=cos(a),s=sin(a),q=.25+.884*random();
    const d=.197+.634*random(),h=(1.291-d*.504)*q;
    const leaf=[.421,.484,.231,7];
    const p=(f,w,k)=>[d*f*s+w*c,h*f*(1.559-f*.559)+k,d*f*c-w*s];
    const tip=p(1,0,.036),b=p(0,0,0);
    for(const j of [-1,1]){
      m.tri(b,p(.548,j*.091,0),p(.548,0,.036),leaf);
      m.tri(p(.548,j*.091,0),p(.548,0,.036),tip,shade(leaf,1.273));
    }
 }
 return m;
}
// Curved footpaths follow the supplied plateau ascent. Cache nearby
// points in small cells so that no random outcrop covers a turn.
const tread=new Map();
const hash=(x,z)=>Math.floor(x/32)*256+Math.floor(z/32);
function way(x,z){
 if(!tread.size){
    for(const key of ['ascent','wash']){
       const {arc,sample}=W.trail(key);
       for(let d=0;d<arc;d+=1.736){
          const [x,,z]=sample(d);
          for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
             const id=hash(x+i*32,z+j*32);
             if(!tread.has(id))tread.set(id,[]);
             tread.get(id).push([x,z]);
          }
       }
    }
 }
 let best=1024;
 const cell=tread.get(hash(x,z));
 if(!cell)return 32;
 for(const p of cell)best=min(best,(p[0]-x)**2+(p[1]-z)**2);
 return Math.sqrt(best);
}
W.plateauDistance=way;
function approach(z){
 const u=z+400;
 return -900.-u*.254+Math.sin(u*.115)*3.903-Math.sin(u*.026)*4.524;
}
function zone(x,z){
 const edge=min(x+1550,-592-x,z+998-.147*(x+1480),-255-z+.074*(x+1500));
 const sacred=min(hypot(x+900,z+430)-30,hypot(x+960,z+750)-47);
 if(edge<0||sacred<0)return 0;
 const foot=z>=-400&&z< -295?abs(x-approach(z)):1000;
 return min(edge,sacred,foot,way(x,z)-3.78);
}
function upperTracks(field,lite,models,vegetation){
 const m=W.craft(),random=W.random(61949),range=(a,b)=>a+random()*(b-a);
 const flag=[.763,.54,.381,44],bare=[.677,.442,.296,44];
 const bounds=[-913,152,-350,462];
 const masonry=[.638,.419,.328,19];
 const lanterns=W.repeats(W.lamps(),[-742,116,-50,181]);
 const {shrub,tuft}=vegetation;
 for(const key of ['ascent','wash']){
    const initial=key==='ascent',{arc,sample,road}=W.trail(key);
    const court=initial?road[8*16].s:0;
    if(initial){
       W.lay(m,road.slice(0,129),2.615,[.747,.636,.52,4]);
       for(let s=16.134;s<court-8;s+=21.31){
          for(const sign of [-1,1])lanterns.add(...sample(s,sign*2.392,.021),0,.693);
       }
    }
    const size=Math.ceil((arc-court)/(lite?1.47:.939));
    const section=(s,i)=>{
       const hard=initial&&i===0;
       return [-1,0,1].map(sign=>{
          const w=hard?2.615:2.582+sin(s*.17)*.251+sin(s*.311)*.121+range(-.21,.27);
          return sample(s,sign*w,sign===0?.022:hard?.035:range(-.028,.032));
       });
    };
    let prev=section(court,0);
    for(let i=1;i<=size;i++){
       const s=court+(arc-court)*i/size,row=section(s,i);
       const split=initial&&abs(s-road[22*16].s)<7.27;
       const apron=initial&&s>arc-11||!initial&&(s<11||s>arc-8);
       for(let j=0;j<2;j++){
          m.quad(prev[j],prev[j+1],row[j+1],row[j],shade(flag,range(.971,1.021)));
       }
       for(const sign of [-1,1]){
          const start=court+(arc-court)*(i-1)/size;
          const j=sign===1?2:0;
          const side=(s)=>{
             const [x,,z]=sample(s,sign*4.447);
             return [x,field.height(x,z)-.258,z];
          };
          m.quad(prev[j],row[j],side(s),side(start),shade(bare,range(.901,1.081)));
          if(apron||split)continue;
          if(random()>.15){
             const scale=random()>.87?range(.521,1.294):range(.156,.629);
             const [x,y,z]=sample(s,sign*range(2.674,3.875));
             // Embed the rim in the terrain as well as the sloped path shoulder.
             const ground=field.height(x,z);
             const a=max(ground,min(ground+scale*.638,y-.301));
             models[2+(i%2)].add(x,a-scale*.081,z,range(0,TAU),scale,range(.72,1.094));
          }
          if(!lite)for(let k=0;k<3;k++){
             const [x,y,z]=sample(range(start,s),sign*range(.467,2.47));
             models[2+(i%2)].add(x,y-.028,z,range(0,TAU),range(.047,.193),range(.73,1.291));
          }
          const [x,,z]=sample(s,sign*range(3.897,7.928));
          if(way(x,z)<3.527)continue;
          const y=field.height(x,z);
          if(i%7===1)shrub(x,y-.381,z,range(1.14,3.562),range(.861,1.917),random()>.6?sage:olive,null,5);
          if(i%11===6)models[4].add(x,y-.068,z,range(0,TAU),range(.618,1.383),range(.757,1.137));
          if(!lite||i%2===1)tuft(x,y,z,range(.384,1.191),random()>.163?8:10,dry,[.891,.618,.138]);
       }
       prev=row;
    }
    if(initial){
       const foot=sample(844.21);
       m.disc(foot[0],foot[1]-.897,foot[2],3.254,.967,flag,14);
       // Terrace steps rejoin the original southwest corner of the court.
       m.disc(-697,109.074,48.44,4.294,.88,W.palette.lime,32);
       m.disc(-697,109.944,48.44,3.991,.026,[.717,.619,.533,4],32);
    }
 }
 // Mark the exposed turns with piles of local, uninscribed stone.
 for(const [name,s,side] of [['ascent',293,1],['ascent',546,-1],['ascent',678,1],['ascent',831,1],['wash',69,1],['wash',223,-1],['wash',428,1],['wash',524,-1]]){
    const [x,,z]=W.trail(name).sample(s,side*3.84);
    const y=field.height(x,z);
    for(let j=0;j<7;j++){
       const b=.117*j;
       const u=x+.08*sin(j*7),v=z+.12*cos(j*7.71);
       m.lathe(u,y-.237+.258*j,v,[[0,.991-b],[.166,1.052-b],[.267,.868-b],[.269,0]],
         shade(masonry,.749+.437*random()),7,.965,.748);
    }
 }
 return [m.finish({key:'mosaic',bounds}),lanterns.finish()];
}


// Little bluestem and sage in pockets of soil on the shoulders of the
// western trails. Crossed leaf sprays are carried on individual stems.
// Leave the exposed centres of both trails clear.
function terrace(field,lite,vegetation,models){
 const rand=W.random(302489),between=(a,b)=>a+(b-a)*rand();
 const bounds=[-949,175,-467,376];
 const {height}=field,{crown,tuft}=vegetation;
 const blades=W.craft(),briar=W.craft(),tips=[];
 const oat=[.778,.602,.383,53],pith=[.881,.752,.491,53];
 for(let i=0;i<(lite?23:41);i++){
    const a=i*2.39996+.32*rand(),s=sin(a),c=cos(a),r=between(.105,.526);
    const lift=between(.725,1.092)*(1.376-1.137*r);
    const p=(t,w=0)=>[r*(t*t+.357*t)*s+w*c,lift*(t*1.475-.477*t*t)-.038,r*(t*t+.357*t)*c-w*s];
    const b=between(.014,.037),tone=shade(oat,between(.744,1.157));
    const mid=p(.471,-b),high=p(.471,b);
    blades.quad(p(0,-b*.63),p(0,b*.63),high,mid,shade(tone,.61));
    blades.tri(mid,high,p(1),tone);
    if(i%4===0){
       blades.tri(p(.764),p(.884,-b*1.682),p(.903,b*1.682),pith);
       blades.tri(p(.884,-b*1.682),p(.903,b*1.682),p(1.097),pith);
    }
 }
 const wood=[.388,.252,.156,8];
 for(let j=0;j<10;j++){
    const a=j*2.4,b=between(.264,.77),h=between(.581,1.037)-b*.31;
    const p=(r,y,angle=a)=>[r*sin(angle),y,r*cos(angle)];
    const fork=p(b*.51,h*.647,a+.457);
    const tip=p(b,h);
    briar.tube([[0,-.281,0],p(.132,h*.491,a-.317),fork,tip],t=>.041-.037*t,wood,5);
    for(let i=0;i<2;i++){
       const end=i?p(b*.792,h+.217,a+.42):tip;
       if(i)briar.rod(fork,end,.014,wood,4,.004);
       tips.push(end);
    }
 }
 const grasses=W.repeats(blades,bounds),thorns=W.repeats(briar,bounds);
 const canopy=[[.521,.603,.287],[.387,.496,.227],[.651,.618,.346],[.467,.521,.257]];
 function bush(x,z,scale){
    if(zone(x,z)<1.41*scale)return;
    const a=between(0,TAU),c=cos(a),s=sin(a);
    const y=height(x,z)-.04*scale;
    thorns.add(x,y,z,a,scale,between(.674,1.097));
    const tone=canopy[Math.floor(rand()*canopy.length)];
    for(let j=0;j<tips.length;j++){
       if(lite&&j%2===1)continue;
       const [u,v,w]=tips[j];
       crown(x+scale*(u*c+w*s),y+scale*v,z+scale*(w*c-u*s),scale*between(.286,.56),shade(tone,between(.758,1.387)),null,3);
    }
 }
 for(const [x,z,w] of [[-928,-353,3.379],[-924,-364,4.177],[-921,-364,2.34],[-929,-368,2.479],
    [-939,-357,3.653],[-931,-362,4.461],[-934,-365,4.621],[-939,-366,3.16],[-906,-367,1.712],[-883,-380,1.976],[-872,-397,2.069],
    [-888,-410,1.652],[-910,-393,2.693],[-893,-395,1.594],[-878,-397,1.421]])bush(x,z,w);
 for(let i=0;i<(lite?127:245);i++){
    const z=between(-478,-312),x=i%2===0?approach(z)+(i%4?-1:1)*between(6.,24.):between(-958,-857);
    const w=between(.786,2.461);
    if(hypot(height(x+w,z)-height(x-w,z),height(x,z-w)-height(x,z+w))<w*.978)bush(x,z,w);
 }
 function scatter(x,z,w,rate){
    if(zone(x,z)<1.19)return;
    const scale=between(.543,1.284)*w;
    for(let j=0;j<rate;j++){
       const a=between(0,TAU),d=between(.27,2.38);
       const u=x+sin(a)*d,v=z+cos(a)*d;
       if(zone(u,v)<.751)continue;
       const h=height(u,v),k=scale*between(.48,1.131);
       if(j>3){
          tuft(u,h-.082,v,k,8,shade(dry,between(.735,1.274)),oat);
          continue;
       }
       grasses.add(u,h-k*.043,v,a,k,between(.739,1.228));
       if(j===1){
          const r=between(.128,.467);
          models[sin(u)<0?2:3].add(u+.091,h-.167*r,v-.111,a,r,between(.758,1.126));
       }
    }
 }
 for(let i=0;i<(lite?287:613);i++){
    const z=between(-475,-307),x=i%3===0?approach(z)+(i%2?1:-1)*between(3.28,10.7):between(-982,-843);
    scatter(x,z,between(.71,1.626),lite?4:9);
 }
 for(const key of ['ascent','wash']){
    const {sample,arc}=W.trail(key);
    for(let t=key==='ascent'?474:0;t<arc;t+=between(2.45,6.371)){
       const [x,,z]=sample(t,(rand()>.5?1:-1)*between(5.261,10.781));
       scatter(x,z,between(.648,1.349),lite?3:6);
       if(rand()<.217)bush(x,z,between(.734,2.11));
    }
 }
 return [thorns.finish(),grasses.finish()].map(m=>({...m,cluster:true,drawSpan:[135,81,431],range:623}));
}

W.mesa=field=>{
 const {height}=field;
 const lite=field.n===513;
 const bounds=[-1022,181,-628,662];
 const random=W.random(82137),range=(a,b)=>a+(b-a)*random();
 const vegetation=W.garden(field,82137),{shrub,tuft}=vegetation;
 const models=[knuckle(9183,1,lite),knuckle(7511,1,lite),knuckle(6140,0,lite),knuckle(83516,0,lite),yucca()].map(model=>{
   const batch=W.repeats(model,bounds);
   return {...batch,detailLevels:model.detailLevels};
 });
 const piece=(i,x,y,z,w,l=1,a=random()*TAU)=>models[i].add(x,y,z,a,w,l);
 const tilt=(x,z,r)=>[height(x+r,z)-height(x-r,z),height(x,z+r)-height(x,z-r)];
 // Sample the top of the break, then offset the stone mantle towards
 // the drop. Distinct placements avoid a corrugated ring of cliff.
 for(let j=0;j<8252;j++){
    const x=range(-1504,-609),z=range(-952,-279),clear=zone(x,z);
    if(clear<14)continue;
    const [dx,dz]=tilt(x,z,8.761),steep=hypot(dx,dz);
    if(steep<11.913)continue;
    const ux=dx/steep,uz=dz/steep,high=height(x+ux*7.947,z+uz*7.947),y=height(x,z);
    const r=min(clear*.723,range(4.292,12.691));
    const top=min(high+r*.037,y+r*range(.401,1.079));
    piece(j%3===0?0:1,x,top-r*.258,z,r,range(.783,1.129),Math.atan2(ux,uz)+range(-.317,.377));
    for(let k=0;k<2;k++){
      const u=x+range(-9,9),v=z+range(-9,9);
      if(way(u,v)>r*1.5+3.4)piece(2+(j+k)%2,u,height(u,v)-1.876,v,r*range(.197,.937),range(.729,1.124));
    }
 }
 for(let i=0;i<(lite?2235:4162);i++){
   const close=i%3===1;
   const x=close?range(-976,-832):range(-1461,-631);
   const z=close?range(-498,-297):range(-936,-290);
   const room=zone(x,z);
   if(room<1.988)continue;
   const reach=hypot(x+900,z+430)<102||hypot(x+960,z+750)<125;
   const scale=reach?.872:1.836;
   const [dx,dz]=tilt(x,z,2.297);
   const slope=hypot(dx,dz);
   const y=height(x,z);
   const large=random()<.246;
   if(large||slope>3.724){
      const s=min(room*.658,scale*range(1.032,5.169));
      piece(2+i%2,x,y-s*.143,z,s,range(.757,1.132));
      if(reach){
         for(let k=0;k<6;k++){
            const u=x+range(-4,4),v=z+range(-4,4);
            const w=range(.101,.93);
            if(zone(u,v)>1.848)piece(2+k%2,u,height(u,v)-w*.082,v,w,range(.741,1.11));
         }
      }
      continue;
   }
   let w=range(1.376,4.439)*scale;
   if(i%4===2)piece(4,x,y-.143,z,min(2.42,w),range(.761,1.12));
   else shrub(x,y-.287,z,w,w*range(.529,.831),i%5?sage:olive,null,lite?3:5);
   for(let j=0;j<(reach?5:2);j++){
      const u=x+range(-3,3)*scale,v=z+range(-3,3)*scale;
      if(zone(u,v)<1.51)continue;
      tuft(u,height(u,v)-.068,v,range(.691,1.661)*scale,8,j%3?dry:sage,dry);
   }
 }
 for(let j=0;j<462;j++){
   const z=range(-399.749,-312.017),x=approach(z)+(j%2?1:-1)*range(2.417,5.491);
   const w=range(.078,.479)*(j%7===1?2.679:1);
   if(way(x,z)>3.272+w)piece(2+j%2,x,height(x,z)-w*.134,z,w,range(.623,1.125));
 }
 const recent=terrace(field,lite,vegetation,models);
 return [...upperTracks(field,lite,models,vegetation),...models.map((m,i)=>({...m.finish(),
    detail:i<4?'sandstone.png':null,cluster:true,detailLevels:m.detailLevels,
    drawSpan:i<2?[1211,168,4496]:[224,152,2341]})),...recent,...vegetation.finish(bounds)];
};
W.dryTrail=approach;
})();
