'use strict';
(() => {
const W=EV.world,{TAU}=W;
const {PI,abs,sin,cos,pow,max,min}=Math;
const x0=-790,y0=112.441;
const plaster=[.934,.78,.594,11],stucco=[.912,.774,.586,0],trim=[.972,.913,.774,0];
const zellij=[.954,.863,.654,10],alabaster=[.934,.847,.766,12],agate=[.788,.528,.309,3];
const windowLight=[1.,.723,.338,13],teal=[.128,.38,.356,6],bronze=[.443,.284,.133,1];
// The inner arris curls inward below the widest point. Both returns and
// the intrados have depth, so the arcade stays open as the camera moves.
function scallop(m,x,y,z,w,h,depth,frame,parts=32,teeth=true,distant=false){
 const {gilt,gold,ivory,white}=W.palette;
 const {tube,quad,tri,box,ball}=m;
 const radius=w-frame*.91;
 function point(u,off,d){
   const t=PI*(1.235*u-.1175);
   const a=sin(t),b=-cos(t);
   const k=(a+.36081)/1.36081;
   const center=.871+.129*pow(1.-abs(2.*u-1.),2.34);
   return [x+(radius+off)*b,y+(h+off)*k*center,z+d];
 }
 for(let j=0;j<parts;j++){
   const u=j/parts,v=(j+1)/parts;
   const f=depth*.5;
   quad(point(u,0,f),point(v,0,f),point(v,0,-f),point(u,0,-f),plaster);
   for(const s of [-1,1]){
     const d=f*s,b=d+.093*s;
     quad(point(u,0,b),point(v,0,b),point(v,frame,b),point(u,frame,b),j%4?trim:stucco);
     quad(point(u,frame,b),point(v,frame,b),point(v,frame,d),point(u,frame,d),trim);
     quad(point(u,0,d),point(v,0,d),point(v,0,b),point(u,0,b),trim);
     const flank=j<parts*.5?-1:1;
     const apex=[x+flank*w,y+h+frame+.12,z+d];
     tri(point(u,frame,d),point(v,frame,d),apex,plaster);
     if(j===0||j===parts-1)tri(apex,point(flank<0?0:1,frame,d),[x+flank*w,y,z+d],plaster);
   }
   if(teeth&&j%2===0){
     const a=point((j+.5)/parts,-frame*.05,depth*.5);
     ball(...a,frame*.164,frame*.232,frame*.293,trim,distant?4:6,distant?3:4);
   }
 }
 for(const side of [1,-1]){
   const zf=side*depth*.5;
   const apex=[x,y+h+frame+.12,z+zf];
   for(const s of [1,-1]){
     const corner=[x+w*s,y+h+frame+.12,z+zf];
     tri(apex,corner,point(.5,frame,zf),plaster);
   }
   for(const [r,c] of [[.11,trim],[.83,gilt]])tube(W.span(parts,t=>point(t,r*frame,zf+.127*side)),frame*.108,c,distant?3:5);
   if(teeth&&side===1)tube(W.span(parts*(distant?2:3),(t,i)=>point(t,.381*frame+frame*.173*cos(t*PI*parts),zf+.136)),frame*.089,ivory,distant?3:5);
 }
 box(x,y+h+frame+.078,z,w*2,.202,depth+.099,trim);
}
function bay(distant=false){
 const m=W.craft(),art=W.architecture(m);
 const {box,ball,rod,lathe}=m;
 const {gold,gilt,white,ochre,lime}=W.palette;
 const width=5.219;
 scallop(m,0,6.331,0,width,5.1,1.269,.845,32,true,distant);
 for(const s of [-1,1]){
    const x=s*4.768;
    art.column(x,0,0,6.37,.31,trim,distant?7:10);
    box(x,0,0,.799,1.028,1.154,zellij);
    box(x,5.603,0,.888,.789,1.43,plaster);
    box(x,6.083,0,.961,.301,1.767,trim);
    for(const d of [-1,1])ball(x,6.001,d*.781,.232,.212,.088,gilt,distant?5:8,distant?3:5);
 }
 box(0,12.382,0,10.441,.615,1.611,plaster);
 box(0,12.947,0,10.437,.422,1.626,zellij);
 art.cornice(0,13.361,0,10.337,1.833,.561,0,trim);
 for(let i=-5;i<=5;i++){
   box(i*.94,13.919,0,.553,.499,1.012,stucco);
   box(i*.94,14.418,0,.393,.144,.852,trim);
   box(i*.94,14.562,0,.245,.164,.617,trim);
 }
 return m;
}
function lamp(simple=false){
 const m=W.craft();
 const {box,rod,lathe,ball}=m;
 const {white,iron,gilt,lantern}=W.palette;
 lathe(0,0,0,[[0,.622],[.143,.612],[.222,.507],[.347,.539,gilt],[.51,.406],
    [1.747,.45,lantern],[1.821,.586],[1.923,.607,gilt],[2.013,.437],[2.331,.303],[2.536,.094],[2.594,.208,gilt],[2.823,.017]],bronze,8);
 if(simple)return m;
 for(let j=0;j<8;j++){
   const a=j*PI/4;
   const p=(r,h,d=0)=>[r*cos(a+d),h,r*sin(a+d)];
   rod(p(.457,.421),p(.503,1.837),.051,bronze,5);
   for(const h of [.522,1.408])m.tube([p(.476,h),p(.476,h+.24,.37),p(.476,h,PI/4)],.034,gilt,4);
 }
 return m;
}
function pitched(m,x,y,z,w,d,h,angle=0,mat=teal){
 const a=W.architecture(m).plane(x,y,z,angle),{p,box}=a;
 const ridge=max(.003,(w-d)*.449);
 box(0,-.361,0,w,.442,d,bronze);
 box(0,.06,0,w*.985,.236,d*.986,W.palette.gilt);
 for(const s of [-1,1]){
   m.quad(p(-w/2,0,s*d/2),p(w/2,0,s*d/2),p(ridge,h),p(-ridge,h),mat);
   m.tri(p(s*w/2,0,d/2),p(s*w/2,0,-d/2),p(s*ridge,h),mat);
   for(const v of [-1,1])m.rod(p(w*.5*s,.075,d*.5*v),p(s*ridge,h,.015),.139,bronze,6);
   for(let j=1;j<24;j++){
      const x=j/24*2-1;
      m.rod(p(x*w*.5,.09,s*d/2),p(x*ridge,h+.055),.067,W.palette.jade,4);
   }
 }
 m.rod(p(-ridge,h),p(ridge,h),.185,W.palette.gilt);
}
function tower(distant=false){
 const m=W.craft(),art=W.architecture(m);
 const {ivory,gold,gilt,lime,bronze}=W.palette;
 const {box,rod,ball,disc}=m;
 box(0,-1.024,0,13.219,32.976,13.219,stucco);
 for(const y of [1.188,14.231,19.279,21.103,30.666])art.cornice(0,y,0,13.458,13.458,.886,0,trim);
 for(let j=0;j<4;j++){
    const a=art.plane(0,0,0,j*PI*.5);
    for(let k=-1;k<=1;k++){
       const u=k*3.25;
       a.box(u,22.082,6.617,2.618,6.927,.271,plaster);
       a.box(u,22.484,6.784,2.039,4.208,.192,bronze);
       a.box(u,22.631,6.901,1.659,3.861,.134,windowLight);
       ball(...a.p(u,26.41,6.972),.842,1.206,.094,windowLight,distant?7:9,distant?4:6,j*PI*.5);
       for(const s of [-1,1]){
         const p=a.p(u+s*1.101,22.416,6.921);
         art.column(...p,4.281,.121,trim,distant?4:7);
       }
       m.tube(W.span(distant?9:13,t=>a.p(u+1.113*cos(t*PI),26.61+1.446*sin(PI*t),7.048)),.126,trim,distant?3:5);
    }
    a.box(0,17.832,6.652,10.876,.507,.246,zellij);
    for(const u of [-5.697,5.697]){
      a.box(u,.249,6.721,.697,30.434,.429,plaster);
      a.box(u,20.892,6.801,.871,.996,.642,trim);
    }
 }
 pitched(m,0,32.022,0,16.886,16.882,5.441,0,W.palette.jade);
 art.finial(0,37.438,0,3.188,gold);
 return m;
}
// Pinnate leaves bend from a central rib. A row of folded leaflets on
// each side keeps the characteristic palm silhouette from all directions.
function palm(lite,distant=false){
 const m=W.craft(),outline=distant==='outline',close=distant==='near';
 if(close)distant=false;
 m.pinnate=true;
 // Tag only palms for wind using the instance material number. The
 // inlay program restores ordinary bark (8) and leaf (7) for lighting.
 const trunkKind=108,frondKind=107;
 const {tube,vertex,face}=m;
 const count=lite?11:15;
 const trunk=t=>[.961*sin(t*2.376),t*12.734,.7*t];
 const [x,y,z]=trunk(1);
 // The old leaf scars are part of the trunk profile. Their spacing
 // tightens beneath the crown, where the younger bases still overlap.
 const rings=outline?4:distant?11:lite?27:41;
 const stem=W.span(rings,t=>trunk(t+.132*t*(1.-t)-.017*(1.-t)**6));
 const radius=(t,i)=>.421-.176*t+.071*(1.-t)**9+.107*t**8+
    (distant?0:(i%2?.039:-.013)+.012*cos(2.427*i));
 tube(stem,radius,[.451,.343,.233,trunkKind],distant?6:lite?7:9);
 if(!outline){
    // Overlapping leaf bases sheath the point where the ribs emerge.
    const husk=[.369,.251,.141,trunkKind];
    tube([trunk(.926),trunk(.964),trunk(.997),[x,y+.269,z]],
       [.241,.417,.459,.073],husk,distant?6:8,true);
    if(!distant)for(let i=0;i<9;i++){
       const a=i*2.39996;
       const side=s=>[x+.387*cos(a+s),y-.392,z+.387*sin(a+s)];
       const edge=[x+.539*cos(a),y-.174+.173*sin(1.737*i),z+.539*sin(a)];
       m.tri(side(-.341),edge,side(.341),W.shade(husk,.731+.214*cos(a)));
    }
 }
 for(let j=0;j<count;j++){
    // A separate seed per frond keeps the same age, arc and colour at
    // all three distances, regardless of the number of leaflets drawn.
    const random=W.random(9613+j*16573),r=(a,b)=>a+random()*(b-a);
    const age=j/(count-1),angle=j*2.39996+r(-.143,.143);
    const radius=(2.351+4.06*sin(.287+age*2.363))*r(.91,1.068);
    const drop=2.827-8.827*age+r(-.361,.186),lift=r(1.167,1.832)*(1.-.302*age);
    const curl=r(-.167,.167),tone=r(.916,1.117);
    const green=W.shade(age>.886?[.404,.359,.154,frondKind]:j%3?[.268,.422,.166,frondKind]:[.207,.358,.156,frondKind],tone);
    const curve=t=>{
       const a=angle+curl*t*t;
       return [x+cos(a)*radius*t,y+drop*t+4*lift*t*(1-t)-.243*age*t*t*t,z+sin(a)*radius*t];
    };
    const steps=distant?5:lite?7:10;
    const rib=W.span(steps,curve);
    if(outline){
       for(const side of [-1,1]){
          const edge=i=>{
             const t=i/steps,a=angle+curl*t*t,d=side*(.091+.82*sin(PI*t));
             return W.ray(rib[i],[sin(a),-.452*side,-cos(a)],d);
          };
          for(let i=0;i<steps;i++)m.quad(rib[i],rib[i+1],edge(i+1),edge(i),W.shade(green,side<0?.872:1.044));
       }
       continue;
    }
    tube(rib,t=>.101-.093*t,[.431,.483,.207,frondKind],distant?3:4);
    const rows=distant?(lite?7:11):(lite?11:19);
    const seed=W.random(99131+j*55771),vary=(a,b)=>a+(b-a)*seed();
    const joint=t=>{
       const u=W.clamp(t,0,1)*steps,i=min(steps-1,Math.floor(u));
       return W.lerp(rib[i],rib[i+1],u-i);
    };
    for(let i=0;i<rows;i++)for(const side of [-1,1]){
       const t=.066+.895*(i+(side<0?.219:.786))/rows;
       const a=angle+curl*t*t,len=(.207+.791*sin(t*PI)**.79)*r(.849,1.127);
       const p=joint(t),half=.394/rows;
       const baseL=joint(t-half),baseR=joint(t+half);
       const along=W.unit(W.sub(baseR,baseL));
       const outward=[side*sin(a),0,-side*cos(a)];
       const sweep=r(.294,.537)+.23*t;
       const q=W.ray(W.ray(p,outward,len*.598),along,len*sweep*.427);
       q[1]-=len*(.091+.179*t);
       const tip=W.ray(W.ray(p,outward,len),along,len*sweep);
       tip[1]-=len*r(.431,.834);
       const n=W.unit(W.cross(along,W.sub(q,p)).map(v=>v*side));
       const bend=W.unit(W.ray(n,outward,.691));
       const col=W.shade(green,r(.832,1.212));
       if(close){
          // Retain the direction and tone of the distance model. Unfold
          // each distant leaflet into a small, staggered group of pinnae.
          const count=lite?3:4,steps=lite?3:5;
          for(let k=0;k<count;k++){
             const ratio=(k+.5)/count-.5;
             const center=t+ratio*half*1.826,sep=half/count*vary(.781,1.131);
             const start=joint(center),left=joint(center-sep),right=joint(center+sep);
             const length=len*vary(.833,1.137)*(seed()<age*.095?vary(.42,.78):1);
             const lean=sweep+ratio*.267+vary(-.091,.077);
             const roll=vary(-1.18,.832);
             const pigment=col[1]/.402*vary(.823,1.117);
             const height=vary(-.024,.213)-age*.238;
             const windfall=(p[1]-tip[1])*vary(.91,1.313)+.183*age;
             const width=.522*Math.hypot(...W.sub(left,right));
             const bend=vary(-.271,.159);
             const point=d=>{
                const u=W.ray(start,outward,length*d*(1.-.17*d*d));
                const v=W.ray(u,along,length*d*(lean+bend*d*d));
                v[1]+=height*length*d-windfall*(.146*d+.854*d**2.26);
                return v;
             };
             for(let step=0;step<=steps;step++){
                const d=step/steps,base=point(d);
                const tangent=W.unit(W.sub(point(min(1,d+.002)),point(max(0,d-.002))));
                const perpendicular=W.unit(W.cross(along,tangent));
                const up=perpendicular[1]>0?perpendicular:perpendicular.map(x=>-x);
                const a=W.unit(W.cross(tangent,up));
                const across=perpendicular[1]>0?a:a.map(v=>-v);
                const v=sin(roll+.982*d)*(.213+.671*d);
                const twisted=W.unit(W.ray(across,up,v));
                const normal=W.unit(W.ray(up,across,-v));
                const rad=width*(1.-.18*d-.71*d*d);
                const id=m.count();
                for(const side of [-1,1]){
                   const pos=step?W.ray(base,twisted,side*rad):side<0?left:right;
                   vertex(pos,W.unit(W.ray(normal,twisted,side*.227)),
                     [side,d,pigment*(.751+.381*d)*(1.+.051*side),109+age*.857]);
                }
                if(step){
                   face(id-2,id-1,id);
                   face(id,id-1,id+1);
                }
             }
          }
          continue;
       }
       const b=vertex(baseL,n,W.shade(col,.707));
       vertex(baseR,n,W.shade(col,.749));
       if(distant){
          vertex(W.ray(q,along,-radius*half),n,col);
          vertex(tip,bend,W.shade(col,1.089));
          face(b,b+1,b+2);face(b+2,b+1,b+3);
       }else{
          const width=radius*half*.627;
          vertex(W.ray(q,along,-width),W.unit(W.ray(n,along,-.26)),col);
          vertex(W.ray(q,along,width),W.unit(W.ray(n,along,.26)),W.shade(col,1.067));
          vertex(tip,bend,W.shade(col,1.092));
          face(b,b+1,b+2);face(b+2,b+1,b+3);face(b+2,b+3,b+4);
       }
    }
 }
 return m;
}
W.scallop=scallop;
W.pitched=pitched;
W.palm=palm;
// Keep one shared close mesh per device profile. Physical placement,
// shadows, collision, atlas and the far silhouette retain the same model.
const datePalms=new Map();
W.palmDetail=(m,lite)=>{
 if(!datePalms.has(lite))datePalms.set(lite,palm(lite,'near').finish());
 const shape=datePalms.get(lite);
 return {...m,shape:shape.vertices,indices:shape.indices,centerY:m.centerY||7.24,
    detailLevels:[{shape:m.shape,indices:m.indices,distance:lite?16:26},...m.detailLevels||[]]};
};
W.lantern=lamp;

// A turned vessel repeated down the outer walk. The clay body keeps a
// continuous normal through the belly and neck. The rims and handles
// use separate profiles so that their highlights read as raised bands.
function gardenUrn(lite,distant=false){
 const m=W.craft(),{lathe,tube,vertex,bridge}=m;
 const {gilt,bronze}=W.palette;
 const clay=[.861,.485,.303,45],glaze=[.148,.343,.339,45],ring=[.944,.809,.613,45];
 const foot=[[0,.612],[.057,.674],[.103,.663,glaze],[.161,.537],[.214,.526,gilt],[.224,.509]];
 const n=distant?16:lite?26:48;
 lathe(0,0,0,foot,clay,n);
 const body=W.path([[.222,.506],[.316,.524],[.541,.711],[.957,.901],[1.26,.951],[1.474,.897],[1.625,.718],[1.665,.711],[1.733,.846],[1.876,.934]],distant?2:lite?3:5);
 const point=(a,r,y)=>[r*sin(a),y,r*cos(a)];
 for(let i=0;i<body.length;i++){
    const [y,r]=body[i],p=body[max(i-1,0)],q=body[min(i+1,body.length-1)];
    const tilt=(p[1]-q[1])/(q[0]-p[0]);
    const mat=y>1.584?glaze:clay;
    let row;
    for(let j=0;j<n;j++){
       const a=TAU*j/n;
       const idx=vertex(point(a,r,y),W.unit(point(a,1,tilt)),mat);
       if(!j)row=idx;
    }
    if(i)bridge(row-n,row,n);
 }
 lathe(0,0,0,[[1.87,.931],[1.904,.949],[1.954,.939],[1.979,.863,ring],
   [1.946,.815],[1.866,.803],[1.646,.63]],glaze,n);
 for(const [y,r,t,mat] of [[.453,.638,.023,glaze],[.48,.673,.012,gilt],[1.582,.782,.025,ring],
     [1.622,.728,.018,glaze],[1.827,.915,.024,bronze],[1.886,.951,.014,gilt]]){
    m.loop(0,y,0,r,t,mat,n,distant?4:6);
 }
 m.disc(0,1.712,0,.758,.093,[.221,.147,.092,3],n);
 for(let i=0;i<2;i++){
   const a=PI*i;
   tube(W.path([point(a,.86,1.785),point(a,1.061,1.831),point(a,1.17,1.661),
       point(a,1.126,1.451),point(a,.933,1.217)],distant?3:6),t=>.064+.049*cos(t*PI)**2,glaze,distant?5:8);
   m.ball(...point(a,.941,1.223),.115,.132,.096,bronze,distant?6:10,distant?4:6);
 }
 return m;
}
// At the poles of a sphere or the centre of a cap the ring has zero
// radius. Skip only faces with two exactly coincident positions. Keep
// seams, normals, material boundaries and every noncollapsed triangle.
function trimCaps(m){
 if(!m.indices||m.key!=='inlay'&&m.key!=='mosaic')return m;
 const v=m.shape||m.vertices,idx=m.indices;
 const same=(a,b)=>v[a]===v[b]&&v[a+1]===v[b+1]&&v[a+2]===v[b+2];
 let k=0,keep;
 for(let i=0;i<idx.length;i+=3){
    const a=idx[i]*10,b=idx[i+1]*10,c=idx[i+2]*10;
    if(same(a,b)||same(a,c)||same(b,c)){
       if(!keep)keep=idx.slice();
       continue;
    }
    if(keep){keep[k]=idx[i];keep[k+1]=idx[i+1];keep[k+2]=idx[i+2]}
    k+=3;
 }
 if(keep)m.indices=keep.subarray(0,k);
 return m;
}
// In the courtyard mirror, rays from below reach the paving before
// they reach most plants. Project the entire upright bounding cylinder
// onto the floor. Keep the pool, the stepped corner and every uncertain
// edge open. These limits lie inside the overlapping court slabs.
function underPaving(eye,x,z,base,top,r){
 if(base<Math.fround(y0))return false;
 const h=y0-eye[1],near=h/(base-eye[1]),far=h/(top-eye[1]);
 const ex=eye[0]-x0,ez=eye[2];
 const left=ex+min((x-r)*near,(x-r)*far);
 const right=ex+max((x+r)*near,(x+r)*far);
 const north=ez+min((z-r)*near,(z-r)*far);
 const south=ez+max((z+r)*near,(z+r)*far);
 if(left< -73.18||right>73.18||north< -135.53||south>76.81)return false;
 if(south>44.41&&right>38.74)return false;
 return north>32.4||south< -63.26||right< -12.04||left>12.04;
}

// Keep the original mesh for sunlight, atlas tiles and close views.
// In the distance the projected size of the finer facets falls below
// a pixel. Each placement belongs to exactly one list per camera.
function levels(m,coarse,limit,skyline,distance){
 const full=trimCaps(m);
 if(!coarse)return [{...full,cluster:true,drawSpan:[Infinity,0,Infinity]}];
 const low=trimCaps({...full,shape:coarse.vertices,indices:coarse.indices});
 const far=skyline?trimCaps({...full,shape:skyline.vertices,indices:skyline.indices}):null;
 let bottom=Infinity,top=-Infinity,width=0;
 for(const v of [full.shape,low.shape,far?.shape||[]])for(let i=0;i<v.length;i+=10){
    bottom=min(bottom,v[i+1]);
    top=max(top,v[i+1]);
    width=max(width,v[i]**2+v[i+2]**2);
 }
 width=Math.sqrt(width)+.09;
 full.centerY=(bottom+top)*.5;
 full.detailLevels=[{shape:low.shape,indices:low.indices,distance:limit},...m.detailLevels||[]];
 if(far)full.detailLevels.push({shape:far.shape,indices:far.indices,distance});
 full.occluded=({eye,reflected,plane},x,z,y,scale)=>reflected&&plane[1]===1&&
    abs(plane[3]+112.362)<.001&&eye[1]<y0-1&&
    underPaving(eye,x,z,y+bottom*scale,y+top*scale,width*scale);
 return [full];
}

// At long range preserve every leaf, bloom and original stem position.
// A narrow four-point blade can use one triangle of the same area and
// normal. Keep the existing tip and move both shoulders to the base.
function farFlowers(mesh){
 const v=mesh.shape.slice(),indices=mesh.indices.slice();
 let k=0;
 for(let j=0;j<indices.length;j+=3){
    const a=indices[j],b=a+1,c=a+2,d=a+3;
    if(indices[j+1]===b&&indices[j+2]===c&&indices[j+3]===a&&indices[j+4]===c&&indices[j+5]===d){
       for(let t=0;t<3;t++){
          const half=.5*(v[b*10+t]-v[d*10+t]);
          v[b*10+t]=v[a*10+t]+half;
          v[d*10+t]=v[a*10+t]-half;
          v[b*10+t+6]=.77*v[b*10+t+6]+.23*v[a*10+t+6];
          v[d*10+t+6]=.77*v[d*10+t+6]+.23*v[a*10+t+6];
       }
       indices[k++]=b;indices[k++]=c;indices[k++]=d;
       j+=3;
    }else{
       indices[k++]=indices[j];indices[k++]=indices[j+1];indices[k++]=indices[j+2];
    }
 }
 return {vertices:v,indices:indices.subarray(0,k)};
}
// At aerial distances keep the openings, glowing glass and the roof
// pitch. Both sides of the curved soffit remain open to the landscape.
function arcadeOutline(){
 const m=W.craft(),w=5.219;
 for(const sign of [-1,1]){
    const u=sign*4.768;
    m.box(u,0,0,.623,6.394,1.117,trim);
    m.box(u,0,0,.81,1.027,1.167,zellij);
    m.box(u,5.639,0,.943,.763,1.55,plaster);
 }
 const arch=(j,f,z)=>{
    const u=j/14,t=PI*(1.235*u-.1175);
    const k=(sin(t)+.36081)/1.36081;
    return [-(4.451+f)*cos(t),6.331+(5.1+f)*k*(.871+.129*pow(1.-abs(2*u-1),2.34)),z];
 };
 for(let i=0;i<14;i++){
    m.quad(arch(i,0,.647),arch(i+1,0,.647),arch(i+1,0,-.647),arch(i,0,-.647),stucco);
    for(const s of [-1,1]){
       const z=.647*s;
       const a=arch(i,.731,z),b=arch(i+1,.731,z);
       m.quad(arch(i,0,z),arch(i+1,0,z),b,a,trim);
       m.tri(a,b,[i<7?-w:w,12.439,z],plaster);
    }
 }
 m.box(0,12.184,0,10.438,.896,1.579,plaster);
 m.box(0,13.066,0,10.438,.332,1.614,zellij);
 m.box(0,13.374,0,10.438,.734,2.038,trim);
 for(let i=-5;i<=5;i++)m.box(i*.94,14.096,0,.477,.494,.929,stucco);
 return m.finish();
}
function towerOutline(){
 const m=W.craft(),art=W.architecture(m);
 m.box(0,-1.024,0,13.219,32.976,13.219,stucco);
 for(const y of [14.231,20.747,30.667])m.box(0,y,0,14.213,.83,14.213,trim);
 for(let i=0;i<4;i++){
    const f=art.plane(0,0,0,i*PI*.5);
    for(const u of [-3.25,0,3.25]){
       f.box(u,22.15,6.681,2.614,6.719,.252,plaster);
       f.box(u,22.661,6.903,1.701,4.522,.21,windowLight);
       m.tri(f.p(u-.85,27.18,7.008),f.p(u+.85,27.18,7.008),f.p(u,27.621,7.008),windowLight);
    }
    m.tri(f.p(-8.443,32.029,8.443),f.p(8.443,32.029,8.443),[0,37.46,0],W.palette.jade);
 }
 m.box(0,31.657,0,16.886,.545,16.886,bronze);
 m.rod([0,37.15,0],[0,40.616,0],.362,W.palette.gold,4,.07);
 return m.finish();
}
function palmOutline(lite){
 return palm(lite,'outline').finish();
}
function urnOutline(){
 const m=W.craft();
 m.lathe(0,0,0,[[0,.621],[.211,.533],[.961,.944],[1.498,.848],[1.734,.836],[1.852,.969],[1.919,0]],
    [.872,.481,.282,45],9);
 return m.finish();
}
function court(m,field,batches,garden,pool,bounds,farBay,outline){
 const {ivory,white,gold,gilt,bronze,lime,stone,ash,lantern,jade}=W.palette;
 const {box,rod,ball,disc,lathe,quad}=m;
 const art=W.architecture(m);
 const lite=field.n===513;
 const rng=W.random(513),range=(a,b)=>a+(b-a)*rng();
 const vessels=W.repeats(gardenUrn(lite),bounds),blooms=W.flowers(lite,bounds),pick=W.random(66791);
 const gallery=W.repeats(bay(),bounds),lamps=W.repeats(lamp(),bounds);
 const watch=W.repeats(tower(),bounds),palms=W.repeats(palm(lite),bounds);
 const y=y0,cx=x0,gate=-73.293;
 const floor=(x,z,w,d,color=alabaster,base=y)=>box(x,base-1.621,z,w,1.621,d,color);
 // Step the southeast corner back from the climbing path. The east
 // retaining wall used to cut across the road at shoulder height.
 const slab=(left,right,north,south,base=y,color=alabaster)=>
    floor(cx+(left+right)*.5,(north+south)*.5,right-left,south-north,color,base);
 slab(-78.1595,78.1595,-157.7605,44.538,y-.492,stucco);
 slab(-78.1595,38.87,44.538,77.7765,y-.492,stucco);
 floor(cx,-99.395,147.489,72.521,alabaster);
 slab(-73.7445,73.7445,32.275,44.538);
 slab(-73.7445,38.87,44.538,76.935);
 floor(cx,-146.004,147.489,20.61);
 for(const s of [-1,1]){
   const x=cx+s*30.775;
   floor(cx+s*42.605,-15.41,61.39,95.947);
   for(let j=0;j<12;j++){
     const z=gate+5.225+10.438*j;
     gallery.add(x,y,z,-s*PI*.5,1.,.966+rng()*.077);
     if(j===4){
       const a=art.plane(x,y,z,-s*PI*.5);
       a.box(0,0,-.319,12.041,15.583,1.716,plaster);
       a.box(0,1.131,.672,9.412,12.614,.863,agate);
       a.box(0,1.461,1.091,7.145,6.17,.221,windowLight);
       ball(...a.p(0,7.622,1.206),3.591,4.469,.261,windowLight,15,10,PI*.5);
       for(const u of [-5.154,5.154])art.column(...a.p(u,.024,1.061),12.731,.751,trim,12);
       art.cornice(...a.p(0,15.537,0),12.428,2.442,1.115,-s*PI*.5);
     }
   }
   // Projecting side portals interrupt the flat sweep of the arcade.
   // Both spring above the roof line. The gilded inset faces the pool.
   for(const index of [6,10]){
     const z=gate+5.225+10.438*index;
     const a=art.plane(x,y,z,-s*PI*.5);
     const tall=index===6?19.93:17.42;
     a.box(0,13.943,0,12.893,tall-13.943,7.722,stucco);
     a.box(0,14.525,3.896,10.144,tall-15.753,.183,plaster);
     a.box(0,tall-1.232,4.021,11.114,.273,.337,zellij);
     for(const d of [-1,1]){
       a.box(d*5.829,0,1.516,1.662,tall-.794,5.02,trim);
       a.box(d*5.876,0,4.026,.665,tall-.936,.26,plaster);
       a.box(d*5.876,0,4.102,.972,2.668,.289,zellij);
       art.column(...a.p(d*4.969,0,3.668),7.164,.307,trim,9);
     }
     for(let i=0;i<26;i++){
       const left=i*PI/26,right=(i+1)*PI/26;
       const arc=(t,d)=>a.p(5.01*cos(t),7.124+6.281*sin(t),d);
       const lintel=t=>a.p(5.01*cos(t),14.107,3.788);
       quad(arc(left,3.788),arc(right,3.788),lintel(right),lintel(left),plaster);
       quad(arc(left,3.788),arc(left,1.204),arc(right,1.204),arc(right,3.788),stucco);
     }
     m.tube(W.span(27,t=>a.p(4.998*cos(PI*t),7.124+6.264*sin(PI*t),3.729)),.324,ivory,7);
     m.tube(W.span(27,t=>a.p(4.946*cos(PI*t),7.124+6.183*sin(PI*t),3.948)),.103,gilt,6);
     art.cornice(...a.p(0,tall,0),13.233,8.551,.846,-s*PI*.5);
     for(let i=-6;i<=6;i++){
       a.box(i*.992,tall+.818,3.848,.577,.56,.912,stucco);
       a.box(i*.992,tall+1.37,3.848,.311,.172,.671,trim);
     }
     rod(a.p(0,10.544,1.639),a.p(0,13.153,1.639),.052,bronze,6);
     lamps.add(...a.p(0,7.589,1.639),0,1.12);
   }
   for(let j=0;j<2;j++)gallery.add(cx+s*(13.681+j*10.438),y,gate);
   box(cx+s*38.112,y,-10.532,1.272,12.512,124.592,plaster);
   box(cx+s*34.451,y+12.536,-10.533,8.359,1.047,125.628,stucco);
   box(cx+s*34.451,y+13.522,-10.533,8.627,.387,125.643,trim);
   for(const r of [12.031,12.412,25.93,29.122])box(cx+s*r,y+.01,-15.563,.352,.039,96.682,zellij);
   for(let j=0;j<7;j++)lamps.add(cx+s*20.42,y,-59.+j*14,0,.968);
   // Narrow, luminous windows on the rear loggia are visible beyond
   // the colonnade, offset from the clear central aisle.
   for(const i of [0,1]){
     const u=cx+s*(13.886+10.378*i);
     box(u,y,-79.642,10.986,13.223,2.866,plaster);
     box(u,y+3.708,-78.045,3.912,4.524,.524,agate);
     box(u,y+4.115,-77.737,3.096,3.496,.201,windowLight);
     ball(u,y+7.565,-77.636,1.557,2.287,.125,windowLight,11,8);
     art.cornice(u,y+13.017,-79.642,10.981,3.033,.724);
   }
   const rim=cx+11.619*s;
   box(rim,y-.799,-15.593,.847,.969,96.062,ivory);
   for(const j of [0,2]){
     const x=cx+s*(14.273+j*4.078);
     box(x,y+.04,-15.593,j===2?2.15:3.623,.164,92.836,[.259,.304,.14,7]);
     for(let k=0;k<38;k++){
       const z=-60.362+k*2.428+range(-.822,.861);
       const u=x+range(-.642,.704),h=range(.994,2.014);
       {
         const color=garden.petals[(k+2)%3];
         garden.shrub(u,y+.116,z,range(2.782,4.512),h,garden.green,k%5?color:null,6);
         for(let i=0;i<4;i++)garden.tuft(u+range(-1.126,1.376),y+.177,z+range(-.971,.97),h,10+i,garden.olive,color);
         if(k%3===0)for(let i=0;i<(lite?3:8);i++){
            const a=i*2.4;
            blooms.grow(k%2,x+.588*sin(a)+.36*(u-x),y+.764*h,z+.88*cos(a),.584+.22*pick());
         }
       }
     }
   }
   // A procession of tapered cypresses, trimmed low enough at the
   // front of the court to frame the reflection of the upper gallery.
   for(const d of [12.48,16.18,21.16,23.74]){
      box(cx+s*d,y+.011,-15.577,.163,.219,92.818,trim);
      box(cx+s*d,y+.227,-15.577,.213,.067,92.87,ivory);
   }
   for(let j=0;j<6;j++){
      const z=-57.41+j*15.541;
      const h=range(13.871,16.424)-.91*j;
      const u=cx+s*14.112;
      garden.spire(u,y,z,h,.142,[.224,.347,.135]);
      garden.spire(u+.141*s,y+.312,z+.296,h*.95,.134,[.178,.307,.169]);
   }
   for(let i=0;i<4;i++){
      const z=-49.732+i*23.872;
      // Stay outside the two gate returns and the clear path. Short
      // palms grow out of the planters instead of the marble pavement.
      const drift=range(0,PI*2),scale=range(.528,.687);
      const pz=[-54.771,-31.85,-17.313,13.773][i];
      const pu=cx+s*22.658;
      palms.add(pu,y,pz,drift,scale);
      // Painted ceramic planters along the walk.
      for(const offset of [-10.734,8.873]){
        const x=cx+s*27.428,v=z+offset;
        vessels.add(x,y,v,.271*(pick()-.5),1,.842+.201*pick());
        garden.shrub(x,y+1.643,v,1.748,1.37,garden.olive,garden.petals[(i+2)%6]);
        for(let j=0;j<(lite?7:16);j++){
           const a=TAU*j/(lite?7:16),d=.53+.26*pick();
           blooms.grow((j+i)%4,x+sin(a)*d,y+1.804,v+cos(a)*d,.657+.542*pick());
        }
      }
   }
   // Match the cut-back southeast court. The west garden walk
   // climbs through this corner from the fountain, outside the slab.
   for(let j=0;j<(s===1?11:13);j++){
      const x=cx+s*range(41,73.758),z=-92+12.294*j;
      palms.add(x,y-.511,z,range(0,6.28),range(.941,1.327));
      for(let k=0;k<4;k++){
         const a=cx+s*range(42.184,74.382),b=z+range(-8,9);
         garden.spire(a,y-.504,b,range(8.254,20.338),range(.099,.19));
         garden.shrub(a,y-.63,b,range(3,6.61),range(2.66,5.02));
      }
   }
   const px=cx+25.681*s;
   box(px,y+.036,48.695,9.81,.243,8.377,[.237,.28,.10,7]);
   for(const sign of [-1,1]){
      box(px+4.872*sign,y,48.695,.282,.527,8.662,trim);
      box(px,y,48.695+4.253*sign,9.862,.527,.238,trim);
   }
   palms.add(px,y+.12,48.695,range(0,6.28),.716);
   for(let i=0;i<19;i++){
      const x=px+sin(i*2.399)*3.774,z=48.695+cos(i*2.399)*3.126;
      garden.shrub(x,y+.173,z,2.246,.934+pick()*.479,garden.olive,i%3?garden.petals[2]:null);
   }
   watch.add(cx+s*32.864,y,gate-4.073,0,.739);
   for(const [u,z,k] of [[44.1,-110.052,1.315],[62.855,-144.816,1.041],[22.54,-142.762,1.233]])watch.add(cx+u*s,y-.168,z,0,k);
   for(const [u,z,w,d,h] of [[50.881,-87.064,22.12,29.348,13.435],
         [58.491,-126.541,33.284,33.911,17.442],[29.479,-122.831,23.81,30.071,21.74]]){
      const x=cx+s*u;
      box(x,y,z,w,h,d,stucco);
      art.cornice(x,y+h,z,w,d,1.075);
      pitched(m,x,y+h+1.034,z,w+1.741,d+2.081,5.734,0,jade);
      for(let i=-1;i<=1;i++){
         const t=x+w*.26*i,v=z+d*.5;
         box(t,y+h-6.447,v,3.523,4.866,.661,plaster);
         box(t,y+h-6.121,v+.35,2.326,3.51,.243,windowLight);
      }
      for(let j=0;j<3;j++)gallery.add(x+(j-1)*7.353,y,z+d*.5+2.404,0,.701);
   }
   for(let j=0;j<8;j++){
     const u=cx+s*range(28,57);
     palms.add(u,y,-133.114+j*8.91,range(0,6.28),range(.925,1.417));
   }
   for(const [u,z,h] of [[34.892,-99.27,21.126],[49.93,-137.113,26.221]]){
      const x=cx+s*u;
      disc(x,y+4.004,z,7.771,h-4.922,agate,16);
      disc(x,y+h-1.011,z,8.183,1.797,trim,16);
      art.dome(x,y+h+.79,z,7.861,6.017,gold,18,true);
   }
 }
 // Deep basin with a tinted stone lining and a real horizontal mirror.
 box(cx,y-.502,-15.511,22.584,.137,95.247,[.159,.337,.377,0]);
 for(const z of [-63.187,32.029])box(cx,y-.531,z,23.896,.698,.768,ivory);
 pool.rectangle(cx,y-.079,-15.545,22.851,95.293,.682);
 for(let j=0;j<5;j++){
   const x=cx+(j-2)*3.376;
   box(x,y+.013,51.883,3.315,.056,36.438,alabaster);
   if(j===0||j===4)box(x+(j===0?-1:1)*1.531,y+.069,51.883,.199,.011,36.438,zellij);
 }
 for(const s of [-1,1]){
   box(cx+s*.717,y+.05,41.401,.323,.447,18.641,ivory);
   lamps.add(cx+s*3.068,y,32.826);
   lamps.add(cx+s*11.213,y,32.831,0,1.103);
   // Four clay planters with white citrus blossoms. The opening
   // between the outer pots and the lamps is the footway to the hall.
   for(const z of [-60.932,30.883]){
     const x=cx+13.774*s;
     vessels.add(x,y,z,0,1.212,.974);
     garden.shrub(x,y+1.993,z,2.873,2.107,garden.olive,garden.petals[2]);
     for(let j=0;j<(lite?12:25);j++){
       const a=j*2.39996,r=1.07*Math.sqrt(pick());
       blooms.grow(2,x+r*cos(a),y+3.062-r*r*.69,z+r*sin(a),.69+.311*pick());
     }
   }
   lamps.add(cx+s*6.598,y,-65.429);
 }
 box(cx,y+.07,41.002,1.161,.154,18.125,zellij);
 pool.rectangle(cx,y+.303,41.007,1.174,17.892,.207);
 // Fluted channel feeding the shallow reflection pool from a stone lip.
 for(let j=0;j<6;j++){
   const z=32.037+j*.612;
   box(cx,y+.144+.143*j,z,1.858,.259,.752,trim);
 }
 for(const s of [-1,1]){
   const x=cx+s*.807;
   rod([x,y+.392,31.817],[x,y+1.113,35.488],.148,ivory,8);
   for(let i=0;i<3;i++)pool.arcFlow(t=>[cx+s*(.17+i*.189),y+1.057-t*t*1.232,35.371-t*3.862],.219,[1,0,0],i);
 }
 // Three small nozzles lift fresh water above the fluted stone lip.
 // Their footprints leave the approach along the west bank open.
 for(let j=-1;j<=1;j++){
   const x=cx+j*.51,z=34.12;
   disc(x,y+.732,z,.13,.364,bronze,9);
   const rise=j===0?6.78:5.18;
   pool.jet(t=>[x+j*.113*t,y+1.076+t*rise-t*t*(rise+1.34),z-3.348*t],.108,.853+j*.214,y-.079,lite);
 }
 // The central pierced portal leads straight through the colonnade.
 scallop(m,cx,y+7.27,gate,5.349,6.626,5.622,1.031,38,true);
 for(const s of [-1,1]){
   const x=cx+6.509*s;
   box(x,y,gate,4.664,20.92,5.658,plaster);
   box(cx+4.229*s,y,gate,1.273,7.315,5.71,stucco);
   art.column(cx+4.504*s,y,gate+2.781,7.422,.541,trim,11);
   box(cx+5.774*s,y+.073,gate+2.918,.421,17.897,.167,zellij);
   box(cx+s*7.986,y,gate+2.914,.237,19.599,.169,trim);
   box(x,y,gate,4.671,1.763,5.903,zellij);
   art.finial(cx+8.133*s,y+21.256,gate+1.825,2.682);
 }
 rod([cx,y+12.18,gate+1.241],[cx,y+14.728,gate+1.241],.078,bronze,6);
 lamps.add(cx,y+9.643,gate+1.241,0,.976);
 box(cx,y+15.023,gate,10.764,5.967,5.652,plaster);
 for(const h of [16.564,18.217])box(cx,y+h,gate+2.937,11.766,.279,.224,zellij);
 box(cx,y+19.605,gate,18.313,1.47,6.052,trim);
 art.cornice(cx,y+20.925,gate,17.337,5.873,.998);
 // A deep three-arch belvedere stands above the axial passage,
 // between the gate and the hall. The windows look over the pool.
 const screen=gate-2.839,ledge=y+22.185;
 const onyx=[.243,.193,.14,5];
 for(const s of [-1,1]){
    const x=cx+s*11.996;
    box(x,y+13.931,screen-2.19,6.761,8.42,6.96,stucco);
    box(x,y+15.142,screen+1.468,5.196,5.531,.431,agate);
    for(let j=-1;j<=1;j++){
       const u=x+j*1.413;
       box(u,y+15.516,screen+1.734,1.122,4.51,.251,teal);
       box(u,y+15.896,screen+1.912,.852,3.238,.118,windowLight);
       ball(u,y+19.081,screen+1.963,.421,.527,.071,windowLight,7,4);
    }
    art.column(cx+s*15.452,y+.037,screen,21.763,.593,trim,9);
    art.column(cx+s*15.452,ledge,screen,12.814,.578,trim,9);
    box(cx+s*15.079,ledge,screen-3.059,1.167,13.062,6.692,plaster);
    for(const offset of [20.44,25.43]){
       const u=cx+s*offset;
       garden.spire(u,y,-76.43,range(24.811,29.37),.097);
    }
    // Lanterns suspended over the lateral niches and the gallery.
    for(const u of [13.77,24.126]){
       const x=cx+s*u;
       rod([x,y+10.12,gate+.654],[x,y+11.871,gate+.654],.061,bronze,5);
       lamps.add(x,y+7.613,gate+.654,0,.919);
    }
 }
 box(cx,ledge-.663,screen-2.177,31.661,.688,8.526,stucco);
 art.cornice(cx,ledge-.435,screen-2.147,31.888,8.658,.672,0,ivory);
 box(cx,ledge,screen-6.013,30.884,12.198,.581,onyx);
 for(let j=-1;j<=1;j++){
    const x=cx+9.983*j;
    gallery.add(x,ledge+.087,screen,0,.956);
    box(x,ledge+.633,screen-5.591,9.01,10.679,.251,plaster);
    for(const s of [-1,0,1]){
       const u=x+2.414*s;
       box(u,ledge+1.295,screen-5.41,2.336,6.951,.241,onyx);
       box(u,ledge+1.578,screen-5.262,1.971,4.976,.121,windowLight);
       ball(u,ledge+6.416,screen-5.207,.98,1.372,.132,windowLight,9,6);
       for(const d of [-.413,.413])box(u+d,ledge+1.58,screen-5.131,.052,5.947,.054,bronze);
       box(u,ledge+4.893,screen-5.082,2.023,.145,.12,gilt);
    }
    rod([x,ledge+8.933,screen+.103],[x,ledge+11.36,screen+.103],.066,bronze,5);
    lamps.add(x,ledge+6.088,screen+.103);
    // Balustrade of carved, pierced stone over a blue-green dado.
    box(x,ledge+.127,screen+.663,10.,1.106,.512,zellij);
    box(x,ledge+1.158,screen+.664,10.,.185,.621,trim);
    for(let i=-8;i<=8;i++){
       const u=x+i*.523;
       rod([u,ledge+1.301,screen+.66],[u,ledge+2.43,screen+.66],.088,gilt,5,.108);
    }
    box(x,ledge+2.386,screen+.662,10.,.228,.4,bronze);
 }
 art.cornice(cx,ledge+12.963,screen-2.871,33.157,8.833,.793);
 pitched(m,cx,ledge+13.608,screen-2.913,35.453,10.981,3.366,0,W.palette.jade);
 // Upper residential gallery and flanking terraces.
 const facade=-112.938;
 box(cx,y+15.613,facade-14.56,39.128,17.279,22.691,stucco);
 for(const s of [-1,1]){
   box(cx+s*13.289,y,facade-14.56,12.571,15.736,22.691,stucco);
   for(const z of [-119.549,-129.003,-136.118]){
     art.column(cx+s*6.632,y,z,15.667,.775,trim,12);
     garden.shrub(cx+s*4.827,y,z,3.544,1.627,garden.olive,garden.petals[1]);
   }
   palms.add(cx+s*4.972,y,-129.735,1.865*s,.893);
   garden.spire(cx+s*6.312,y,-144.373,10.824,.193);
   lamps.add(cx+s*3.131,y,-118.446,0,.79);
 }
 for(let j=-2;j<=2;j++)gallery.add(cx+j*7.929,y+22.586,facade,0,.759);
 box(cx,y+21.712,facade-5.269,40.489,1.056,12.349,ivory);
 box(cx,y+32.919,facade-11.281,41.006,.858,26.488,plaster);
 for(let j=-2;j<=2;j++)box(cx+j*7.943,y+23.646,facade-3.246,3.973,5.531,.363,windowLight);
 pitched(m,cx,y+33.409,facade-11.668,43.292,27.455,7.171);
 for(const s of [-1,1]){
   for(let i=0;i<7;i++){
     const u=cx+s*range(18.84,25.57);
     garden.spire(u,y,-78-i*7.472,range(13.3,27.477),.092);
   }
 }
 batches.push(...levels(gallery.finish(),farBay,83,outline,222),
    ...levels(lamps.finish(),lamp(true).finish(),132),...levels(watch.finish(),tower(true).finish(),79,towerOutline(),307),
    ...levels(palms.finish(),palm(lite,true).finish(),97,palmOutline(lite),236),
    ...levels(vessels.finish(),gardenUrn(lite,true).finish(),46,urnOutline(),127));
 for(const bloom of blooms.finish())batches.push(...levels(bloom,farFlowers(bloom),39));
}
function salon(field,farBay,outline){
 const {ivory,white,ochre,gold,gilt,lime,slate}=W.palette;
 const {TAU}=W;
 const m=W.craft(),art=W.architecture(m),pool=W.pools();
 const garden=W.garden(field,11981);
 const {box,tri,ball,loop,rod,disc,lathe,tube}=m;
 const x=x0,y=y0,z=-97.375;
 const radius=12.6;
 const bounds=[x,124,z,34.48];
 const marble=W.craft();
 marble.box(x,y+.002,z,32.876,.008,32.861,alabaster);
 const arcade=W.repeats(bay(),bounds);
 const lights=W.repeats(lamp(),bounds);
 // Paired clerestory windows with a perforated screen and a second
 // carved reveal. The high vault is composed of eight fan segments.
 function upper(distant=false){
    const m=W.craft(),art=W.architecture(m);
    const {box,rod,ball,tri,tube}=m;
    box(0,13.8,-.566,10.85,11.028,1.241,plaster);
    box(0,14.19,.103,10.741,.483,.216,zellij);
    box(0,19.689,.084,10.739,.339,.371,zellij);
    art.cornice(0,14.685,0,10.533,1.196,.49);
    art.cornice(0,19.058,0,10.585,1.687,.647);
    for(const k of [-1,0,1]){
       const u=3.127*k;
       for(const [h,scale] of [[15.376,1],[20.327,1.1]]){
         const w=1.068*scale;
         box(u,h,.155,w*2.36,2.344,.351,agate);
         box(u,h+.13,.365,w*2,2.094,.147,windowLight);
         ball(u,h+2.131,.448,w,1.319,.077,windowLight,distant?7:11,distant?5:7);
         for(const s of [-1,1])art.column(u+s*w*1.16,h,.402,2.075,.136,trim,distant?4:8);
         tube(W.span(distant?10:14,t=>[u+w*1.161*cos(t*PI),h+2.014+sin(t*PI)*1.446,.419]),.166,ivory,distant?3:6);
         for(let i=0;i<13;i++){
           const a=.07+i*PI/13;
           ball(u+w*1.163*cos(a),h+2.037+sin(a)*1.431,.56,.093,.146,.119,gilt,distant?4:6,distant?3:4);
         }
       }
    }
    // Corbelled plaster drops beneath each of the eight vaults.
    for(const s of [-1,1]){
      for(let i=0;i<7;i++){
        const u=s*(4.981-i*.548);
        const base=19.833+Math.sqrt(i)*1.292;
        m.lathe(u,base,.637,[[0,.02],[.312,.196],[.856,.491],[1.187,.534],[1.717,.71]],trim,6);
        m.lathe(u,base+.616,1.343,[[0,.03],[.59,.229],[.882,.376],[1.356,.537]],plaster,7);
      }
      const pts=W.span(18,t=>[s*(5.224-4.99*t),19.155+5.79*pow(t,.484),.718+2.629*t]);
      tube(pts,.137,gilt,6);
    }
    for(const s of [-1,1]){
      for(let j=0;j<5;j++){
        const f=j/5,g=(j+1)/5;
        const at=(t,end)=>[s*(1-t)*end*5.382,24.617+4.481*sin(PI*.5*t),.017+12.6*t];
        m.quad(at(f,0),at(f,1),at(g,1),at(g,0),j%2?plaster:zellij);
        rod(at(f,1),at(g,1),.227,gold,7);
      }
    }
    return m;
 }
 const top=W.repeats(upper(),bounds);
 for(let i=0;i<8;i++){
    const theta=TAU*i/8,u=sin(theta),v=cos(theta);
    const plane=art.plane(x+u*radius,y,z+v*radius,theta+PI);
    const facing=theta+PI;
    arcade.add(x+u*radius,y,z+v*radius,facing);
    top.add(x+u*radius,y,z+v*radius,facing);
    plane.box(0,12.519,-2.19,12.306,.932,4.465,plaster);
    plane.box(0,10.817,-3.86,13.518,2.047,2.016,stucco);
    plane.box(0,12.394,-3.62,13.934,.431,2.744,trim);

    if(i!==0&&i!==4){
       plane.box(0,0,-4.412,14.756,11.204,1.129,stucco);
       plane.box(0,.008,-3.739,14.701,3.389,.335,zellij);
       plane.box(0,3.335,-3.668,14.724,.126,.582,gilt);
       for(const k of [-1,0,1]){
         const loc=k*4.064;
         plane.box(loc,4.264,-3.742,2.82,4.339,.472,agate);
         plane.box(loc,4.459,-3.421,2.281,3.754,.182,windowLight);
         ball(...plane.p(loc,8.118,-3.312),1.14,1.595,.112,windowLight,10,7,facing);
         for(const side of [-1,1])art.column(...plane.p(loc+side*1.421,4.266,-3.451),4.032,.143,trim,7);
         tube(W.span(15,t=>plane.p(loc+1.373*cos(t*PI),8.232+1.787*sin(t*PI),-3.312)),.16,ivory);
       }
       if(i%2===1){
          const b=plane.p(0,0,-2.421);
          lathe(...b,[[0,.762],[.233,.907],[.78,1.146],[1.383,1.018],[1.667,.871],[1.884,.895,gilt],[1.984,.453]],bronze,14);
          rod([b[0],y+1.131,b[2]],[b[0],y+3.441,b[2]],.16,W.palette.bark,7,.071);
          garden.shrub(b[0],y+1.523,b[2],2.938,3.499,garden.olive);
          lights.add(...plane.p(2.472,0,-1.737),0,.582);
       }
    }else{
       // Leave both portals unobstructed below the arch.
       const gateZ=z+v*16.886;
       scallop(m,x,y+5.561,gateZ,4.341,4.291,1.61,.791,28);
       for(const s of [-1,1]){
          box(x+s*5.233,y,gateZ,3.882,11.563,1.749,plaster);
          box(x+s*5.281,y,gateZ,3.831,3.303,1.932,zellij);
          art.column(x+3.584*s,y,gateZ-.86*v,5.712,.323,trim);
       }
    }
    // Broad square piers at each facet carry a glass and lapis dado.
    const side=theta+PI/8;
    const pos=[x+sin(side)*13.592,y,z+cos(side)*13.592];
    const pier=art.plane(...pos,side);
    pier.box(0,0,0,2.65,12.934,1.727,plaster);
    pier.box(0,.027,0,2.674,3.291,1.836,zellij);
    pier.box(0,3.206,0,2.727,.199,1.956,trim);
    pier.box(0,3.398,0,2.766,.244,1.957,gold);
    pier.box(0,.021,0,2.783,.154,1.983,slate);
    for(const f of [-1,1]){
       art.column(...pier.p(f*1.367,.016,-.948),6.176,.261,trim);
       pier.box(f*.986,3.721,-.812,.139,7.964,.25,agate);
    }
 }
 // North light court. The recess is separate from the gallery above it.
 box(x,y,-147.901,23.772,2.174,1.868,zellij);
 box(x,y+2.159,-147.901,24.061,.449,2.096,trim);
 for(const u of [-2.641,2.641]){
   art.column(x+u,y,-115.188,7.977,.261,trim,9);
   lathe(x+u,y,-113.121,[[0,.533],[.667,1.006],[1.337,.683],[1.423,.748,gilt],[1.453,.216]],agate);
   garden.shrub(x+u,y+1.094,-113.092,1.91,2.874,garden.olive);
   rod([x+u,y+1.18,-113.087],[x+u,y+2.94,-113.063],.131,W.palette.bark);
 }
 // This square parapet surrounds the shallow vault below the palace roofs.
 box(x,y+29.102,z,27.157,.258,27.157,stucco);
 art.cornice(x,y+29.176,z,27.041,27.041,.691);
 pitched(m,x,y+29.811,z,29.313,29.305,3.233);
 // Marble pavement, blue inlay and eight bright rays around the bowl.
 for(let j=0;j<8;j++){
   const a=j*PI/4;
   const p=art.plane(x,y,z,a);
   p.box(0,.012,8.954,.377,.061,10.696,zellij);
   for(const s of [-1,1])p.box(s*.217,.013,8.954,.066,.061,10.696,bronze);
 }
 box(x,y+.067,z,8.254,.042,8.243,zellij);
 box(x,y+.097,z,7.401,.054,7.409,bronze);
 box(x,y+.139,z,7.161,.041,7.136,[.347,.318,.261,0]);
 pool.rectangle(x,y+.231,z,7.083,7.083,.127);
 const lip=y+1.864;
 lathe(x,y,z,[[.152,.982],[.344,1.054],[.611,.757],[.738,.971,gilt],[.856,1.342],[1.527,1.958],[1.841,2.054],[1.888,1.674],[1.22,1.348],[1.193,0]],trim,46);
 for(let k=0;k<16;k++){
   const a=k*TAU/16;
   ball(x+1.719*sin(a),y+1.421,z+1.719*cos(a),.414,.423,.396,trim,8,6,a);
 }
 loop(x,lip,z,2.02,.086,ivory,52,7);
 loop(x,y+.748,z,.894,.067,gilt,36,6);
 pool.basin(x,lip-.038,z,0,1.937,.349,42);
 for(let j=0;j<9;j++){
   const a=j*TAU/9;
   pool.arcFlow(t=>[x+.261*t*cos(a),lip+1.683*t*(1-t)-.07,z+.261*t*sin(a)],.095,[sin(a),0,-cos(a)],.913*j);
 }
 return [marble.finish({key:'mosaic',polished:true,bounds}),trimCaps(m.finish({key:'mosaic',bounds})),
    ...levels(arcade.finish(),farBay,83,outline,222),...levels(top.finish(),upper(true).finish(),88),
    ...levels(lights.finish(),lamp(true).finish(),132),...pool.finish(bounds),...garden.finish(bounds)];
}
W.oasis=field=>{
 const bounds=[x0,133,-40,165],m=W.craft(),garden=W.garden(field,31985),pools=W.pools(),batches=[];
 const farBay=bay(true).finish(),outline=arcadeOutline();
 court(m,field,batches,garden,pools,bounds,farBay,outline);
 return [trimCaps(m.finish({key:'mosaic',bounds})),...batches,...garden.finish(bounds),...pools.finish(bounds),...W.labelled('moorish-interior',...salon(field,farBay,outline))];
};
})();
