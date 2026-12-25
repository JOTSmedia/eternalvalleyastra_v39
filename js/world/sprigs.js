'use strict';
// Close garden leaves. Stems, petioles and flowers share the source
// sprays' position, formation, species, colours and connection to the limb.
// These short-range meshes don't alter the survey, atlas or pick routes.
(() => {
const W=EV.world;
const {sin,cos,PI,min,max}=Math;
const {lerp,unit,cross,ray,sub,TAU,span}=W;
const shapes=new Map();

function branchMesh(kind,lite){
 const key=kind*2+Number(lite);
 if(shapes.has(key))return shapes.get(key);
 const m=W.craft(),{face,vertex,tube}=m;
 const rng=W.random(53877+kind*19489);
 const r=(a,b)=>a+(b-a)*rng();
 const twig=[0,0,0,.69],knots=[];
 const lobe=[[.091,.02,0],[.243,-.024,-.028],[.239,.072,-.009],[.174,.137,-.021],
    [.392,.161,.008],[.573,.344,-.031],[.408,.346,.009],[.232,.331,-.021],
    [.359,.511,-.034],[.426,.826,.012],[.209,.629,.021],[.103,.461,-.023],[.104,.731,.021]];
 // Local +Y is the direction of growth. A willow turns this basis down.
 function blade(root,angle,reach,lift,width,tone,type=1){
    const tangent=unit([sin(angle),lift,cos(angle)]);
    const side=unit(cross([.013,1.,.096],tangent));
    const up=cross(tangent,side);
    const n=unit(ray(up,side,r(-.817,.684)));
    const across=cross(n,tangent);
    const bend=reach*(type===2?r(.194,.493):type===3?r(-.031,.196):r(-.273,.089));
    const start=vertex(root,n,[0,0,type,tone*.667]);
    const petal=type===2;
    const rounded=!lite&&type!==3;
    let before=start;
    for(const t of petal?[.262,.802]:rounded?[.265,.684]:[.478]){
       const pos=ray(ray(root,tangent,reach*t),n,bend*t*t);
       // The broad part of a cherry petal cups upward either side
       // of a shallow central crease. Leave room for the lobed tip.
       const lateral=petal?.781+.586*t:type===3?.812:rounded?1.168-.139*t:1.;
       const w=width*lateral;
       const center=ray(pos,n,w*(petal?.135:-.212));
       const index=m.count();
       for(const s of [-1,1]){
          const normal=unit(ray(ray(n,across,s*(petal?-.432:.35)),tangent,-bend/reach*t));
          vertex(ray(center,across,w*s),normal,[petal||rounded?s*lateral:s,t,type,tone*(.82+.29*t+s*.057)]);
       }
       if(before===start)face(start,index,index+1);
       else{
          face(before,index,before+1);
          face(before+1,index,index+1);
       }
       before=index;
    }
    const tip=ray(ray(root,tangent,reach*(petal?1.213:1)),n,bend);
    const end=vertex(tip,unit(ray(n,tangent,-1.418*bend/reach)),[0,1,type,1.134*tone]);
    face(before,end,before+1);
 }
 // The blade is pleated along the veins. Seven lobes radiate from
 // a single hub, with a short petiole ending at vertex zero. Its pivot
 // is shared by all twenty-nine vertices, even under a twisting wind.
 function maple(p,yaw,lift,size,tone){
    const dir=unit([sin(yaw),lift,cos(yaw)]);
    const side=unit(cross([.04,1.,.03],dir));
    const n=unit(ray(cross(dir,side),side,r(-.714,.771)));
    const right=cross(n,dir);
    const root=ray(p,dir,size*r(.241,.416));
    const mid=ray(lerp(p,root,.53),n,size*.047);
    tube([p,mid,root],[.00091,.000591,.000419],twig,3);
    const radial=r(.84,1.09),curl=r(-.257,.117),twist=r(-.206,.246);
    const start=vertex(root,n,[0,0,1.5,tone*.787]);
    const warp=sin(172.892*p[1]+37.21*p[0]);
    const vertexAt=(x,y,rise,hub=false)=>{
       const fan=x*(1.+.136*warp*Math.sign(x)+.193*sin(23.*p[2]));
       const bend=size*(rise+curl*y*y+twist*x*y-.216*x*x);
       const pos=ray(ray(ray(root,dir,y*size),right,radial*size*fan),n,bend);
       const normal=unit(ray(ray(n,right,.633*x-.54*twist*y),dir,-1.93*curl*y-twist*x));
       const value=tone*(.833+.157*y+.092*x+.193*rise);
       return vertex(pos,normal,[x,y,1.5,hub?-value:value]);
    };
    const hub=vertexAt(0,.169,.044,true);
    // Curl individual shoulders out of plane. Shallow scallops beside
    // a deep incision keep the secondary lobes small at the base.
    for(const side of [-1,1]){
       for(const [dx,dy,dz] of lobe){
          const u=1.+.076*sin(p[1]*41.+dx*3.+dy*3.31+side);
          vertexAt(dx*side*u,.169+(dy-.169)*u,dz+.039*sin(14.8*dx+8.7*dy+side+.533*warp));
       }
    }
    const tip=vertexAt(0,1,-.016);
    for(const side of [0,13]){
       let prev=start;
       for(let j=0;j<14;j++){
          const next=j<13?start+2+side+j:tip;
          if(side)face(hub,next,prev);
          else face(hub,prev,next);
          prev=next;
       }
    }
 }
 function blossom(center,angle){
    const count=5,length=r(.024,.041);
    const tone=r(.877,1.121),curl=r(-.316,.179);
    for(let j=0;j<count;j++)
       blade(center,angle+TAU*j/count,length*r(.827,1.201),curl+r(.026,.491),length*.52,tone,2);
    // Fine filaments splay out from the common centre. The amber
    // pollen sits at their ends, leaving light between the stamens.
    for(let j=0;j<(lite?4:8);j++){
       const a=angle+2.4*j,d=.087+.12*(j%3)/2;
       const side=[cos(a),0,-sin(a)],normal=[sin(a),0,cos(a)];
       const h=.37+.098*sin(a*3.56);
       const b=ray(center,normal,length*d*.21);
       const top=ray(ray(center,[0,1,0],length*h),normal,length*d);
       const i=m.count();
       for(let k=0;k<2;k++)for(const s of [-1,1]){
          const n=unit(ray(normal,side,s*.475));
          vertex(ray(k?top:b,side,s*length*(k?.054:.018)),n,[s,k,4,k?1.18:.849]);
       }
       face(i,i+1,i+2);face(i+2,i+1,i+3);
    }
 }
 if(kind===5){
    // Arching canes grow from one crown at ground level. Pairs of
    // blades change from deep green to lighter growth at the tips.
    const count=lite?4:6;
    for(let j=0;j<count;j++){
       const a=j*2.39996+.218;
       const height=j===0?.892:r(.462,.784);
       const radius=j===0?.137:r(.311,.456);
       const x=sin(a)*radius,z=cos(a)*radius;
       const heel=[x*.076,-.056,z*.075],knee=[x*.311,height*.468,z*.246];
       const shoulder=[x*.649,height*.861,z*.767],end=[x,height,z];
       const cane=[heel,knee,shoulder,end];
       tube(cane,[.0091,.00643,.0034,.00156],twig,4);
       const forks=lite?4:6;
       for(let i=0;i<forks;i++){
          const f=1.105+1.89*i/(forks-1),m=Math.floor(f);
          const from=lerp(cane[m],cane[m+1],f-m);
          const theta=a+(i%2?1.:-1.)*r(.412,1.982);
          const arm=r(.058,.142);
          const tip=ray(from,[sin(theta),r(.194,1.349),cos(theta)],arm);
          tube([from,tip],[.0032,.00086],twig,3);
          const n=lite?5:7;
          const tone=r(.674,1.113)*(.582+.711*tip[1]);
          for(let k=0;k<n;k++){
             const t=k/(n-1),reach=r(.046,.093)*(lite?1.27:1.)*(1.-.182*t);
             const start=lerp(from,tip,.104+.896*t);
             const yaw=theta+(k%2?-1:1)*r(.371,1.672)*(1.-.781*t*t);
             blade(start,yaw,reach,r(-.393,.663)+t*.284,reach*r(.271,.416),tone*(.841+.248*t));
          }
          if(i===forks-1||!lite&&i===forks-2){
             // Suppressed at the vertex stage for an unflowered bed.
             const len=r(.029,.049);
             for(let k=0;k<5;k++)
                blade(tip,theta+k*TAU/5,len,r(.158,.64),len*.529,1.017,2);
          }
       }
    }
 }else if(kind===0){
    // Flexible willow whips under tension. Leaves emerge alternately
    // from the actual polyline. Branches end at several different lengths.
    const ropes=lite?4:7;
    for(let i=0;i<ropes;i++){
       const x=(i+.439)/ropes-.5,z=r(-.342,.341);
       const length=r(.493,.913),phase=r(-PI,PI);
       const steps=lite?5:8;
       const arc=span(steps,t=>{
          const curl=1.-(1.-t)**4;
          return [x*curl+.069*sin(5.4*t+phase)*t,t*length,z*curl-.094*t*sin(t*4.03+phase)];
       });
       // Bend the wood at each ring. Give the petiole exactly the same
       // weighted shift and wave as the two rings either side of it.
       // Evaluating a nonlinear curve again at the leaf position can
       // displace it by centimetres, particularly on the mobile model.
       const weights=arc.map(([,t])=>{
          const q=min(1,t/.241),a=phase*1.493-6.34*t;
          return [1-q*q*(3-2*q),t*sin(a),t*cos(a),0];
       });
       const bind=(p,n)=>{
          const value=p.map(v=>Math.round(v*32767));
          for(let i=0;i<n;i++)knots.push(...value);
       };
       tube(arc,t=>.00223-.00171*t,twig,3);
       for(const weight of weights)bind(weight,3);
       for(let j=0;j<steps;j++){
          const n=lite?3:5;
          for(let k=0;k<n;k++){
             const t=(k+.434)/n,first=m.count();
             const p=lerp(arc[j],arc[j+1],t);
             const a=(k+j*n)*2.39996+phase;
             blade(p,a,r(.026,.056),r(.759,2.496),r(.0037,.0087),r(.728,1.169));
             bind(weights[j].map((v,i)=>W.mix(v,weights[j+1][i],t)),m.count()-first);
          }
       }
    }
 }else if(kind===4){
    // Every pair grows from a joint on the woody axis, including
    // the terminal pair. A curved leader turns towards the light,
    // and shorter shoots sag with the weight of the larger leaves.
    const forks=lite?4:5;
    for(let i=0;i<forks;i++){
       const a=i*2.399963+r(-.32,.32),s=sin(a),c=cos(a);
       const radius=i===0?.047:r(.207,.337);
       const h=i===0?.658:r(.345,.625);
       const count=lite?4:5,stem=[[0,0,0]];
       const rise=i%2?-1:1;
       for(let j=0;j<count;j++){
          const t=(j+.785+.043*sin(7.74*i+4.37*j))/(count-.173);
          const offset=sin(PI*t)*(.027*rise+.011*cos(5.74*t+2.639*i));
          const d=radius*t*(.843+.157*t)+.019*sin(PI*t)*sin(5*t+2.1*i);
          stem.push([s*d+c*offset,h*t+.013*sin(PI*t*1.79),c*d-s*offset]);
       }
       const leader=[stem[0]];
       for(let j=0;j<count;j++){
          const knuckle=lerp(stem[j],stem[j+1],.463);
          knuckle[0]+=.004*sin(3.72*i+7.79*j);
          knuckle[2]+=.007*cos(2.96*i+1.57*j);
          leader.push(knuckle,stem[j+1]);
       }
       tube(leader,(t,j)=>(.00102+.00407*(1.-t)**1.28)*(j%2?.86:1.13),twig,4);
       for(let j=0;j<count;j++){
          const start=stem[j+1],sgn=j%2?1:-1;
          const az=a+sgn*r(.74,1.329);
          const slope=r(.14,1.07),spread=r(.092,.165);
          const tone=r(.719,1.23),height=r(-.568,.39);
          const pairs=lite?2:3,arm=[start];
          for(let k=0;k<pairs;k++){
             const t=(k+.714)/(pairs-.286),arch=4*t*(1.-t);
             const angle=az+sgn*(.186*sin(i+t*3.1)+.155*(1.-t));
             const lift=t*slope+(.104+.088*sin(3.012*i+2.42*j))*arch;
             const p=ray(start,[sin(angle)*t,lift,cos(angle)*t],spread);
             arm.push(p);
             const leaf=r(.032,.056)*(lite?1.26:1.)*(1.22-.203*t);
             for(const side of [-1,1]){
                const yaw=angle+side*r(.947,1.91)*(1.216-.473*t);
                const tilt=height+side*.316*sin(1.673*k+.48*i)+r(-.221,.203)-.107*arch;
                maple(p,yaw,tilt,leaf*(1.+side*.068*sin(az+1.774*k)),tone+.149*t);
             }
          }
          tube(arm,t=>.00056+.00181*(1.-t)**1.22,twig,3);
          // Opposite buds also open on the leader. Keep them at the
          // node rather than leaving a bare length out to each fork.
          if(j===count-1||j===count-2||(j+i)%3===0){
             const fall=.19+.247*sin(1.587*j+.39*i);
             const spread=az+PI-.417;
             for(const side of [-1,1]){
                const len=(.044+.012*cos(i+j*7.323+side*1.402))*(lite?1.17:1.);
                maple(start,spread+side*.873,.42+side*fall,len,tone*.997);
             }
          }

       }
    }
 }else if(kind===3){
    // Cypress foliage grows in flattened, overlapping sprays. Along
    // a single shoot the short side branches alternate in pairs.
    const axes=lite?4:6,nodes=lite?6:9;
    for(let i=0;i<axes;i++){
       const phi=2.39996*i+r(-.281,.281);
       const h=i?r(.342,.659):.741,s=i?r(.127,.311):.043;
       const points=span(3,t=>{
          const reach=s*t*(1.362-.362*t),a=phi+.294*(1.-t);
          return [sin(a)*reach,h*t,cos(a)*reach];
       });
       tube(points,t=>.0053-.00442*t,twig,lite?3:4);
       for(let j=0;j<nodes;j++){
          const t=3*(j+r(.191,.854))/nodes,k=Math.floor(t);
          const from=lerp(points[k],points[k+1],t-k);
          const side=(j&1)?-1:1,theta=phi+side*r(.638,1.784);
          const width=r(.097,.221)*(1.-.497*(t/3)**2);
          const end=ray(from,[sin(theta),r(.459,1.149),cos(theta)],width);
          tube([from,end],[.00261,.00091],twig,3);
          // A fan is organised into pairs that get shorter and more
          // upright toward the bud. The last shoot seals the end.
          const blades=lite?9:17,light=r(.721,1.219);
          const tilt=r(.24,.89),fan=r(.76,1.39),scale=r(.813,1.223);
          for(let n=0;n<blades;n++){
             const last=n===blades-1;
             const q=last?1:(2*(n>>1)+r(.19,.691)+.422*(n%2))/(blades-1);
             const point=lerp(from,end,q);
             const a=theta+(last?0:(n%2?1:-1)*fan*(1.059-.61*q)*r(.863,1.127));
             const len=scale*r(.053,.10)*(1.-q*q*.619)*(lite?1.26:1.);
             blade(point,a,len,tilt+.442*q+r(-.137,.207),len*r(.159,.248),
                light*(.766+.473*q),3);
          }
       }
    }
 }else{
    const flower=kind===2;
    const count=lite?4:6;
    for(let j=0;j<count;j++){
       const a=j*2.39996+r(-.416,.383);
       const h=j===0?.663:r(.30,.623),radius=j===0?.065:r(.113,.358);
       const end=[sin(a)*radius,h,cos(a)*radius];
       const elbow=[sin(a-.194)*radius*.491,h*.424,cos(a-.194)*radius*.394];
       const stem=[[0,0,0],elbow,end];
       tube(stem,flower?[.00476,.00247,.00086]:[.006,.0034,.00116],twig,4);
       const twigs=lite?3:6;
       for(let i=0;i<twigs;i++){
          const t=2*(i+.765)/twigs,u=Math.floor(t);
          const from=lerp(stem[u],stem[u+1],t-u);
          const phi=a+(i%2?1:-1)*r(.713,1.871);
          const length=r(.043,.141),p=ray(from,[sin(phi),r(.216,.929),cos(phi)],length);
          tube([from,p],[.00248,.0008],twig,3);
          const leaves=lite?4:flower?6:8;
          const light=r(.69,1.079);
          for(let n=0;n<leaves;n++){
             const pos=lerp(from,p,(n+r(.112,.883))/leaves);
             const yaw=phi+(n%2?1:-1)*r(.436,1.716);
             blade(pos,yaw,r(.022,flower?.048:.075),r(-.661,.56),r(.008,flower?.016:.023),light);
          }
          if(flower){
             const bud=(at,a,reach)=>{
                const off=ray(at,[.546*sin(a),.943,.546*cos(a)],reach);
                tube([at,off],[.00114,.00086],twig,3);
                blossom(off,a);
             };
             bud(p,phi,.0146);
             if(!lite&&rng()<.783)bud(lerp(from,p,.61),phi+2.33,.039);
          }
       }
    }
 }
 const result=m.finish();
 if(knots.length)result.knots=new Int16Array(knots);
 shapes.set(key,result);
 return result;
}

// Only stream the compact local neighbourhood. The immutable source
// stays shared with the distant beds. A high camera never uploads a row.
function patches(batch,lite,field){
 const v=batch.vertices;
 const groups=Array.from({length:6},()=>new Map());
 for(let j=0;j<v.length;j+=18){
    const k=v[j+15];
    const bush=v[j+17]>=0&&k<16;
    if(bush&&k>=4&&k!==6)continue;
    const type=bush?5:k>=16?3:k===6?2:k===4||k===5?0:k===3&&v[j+14]===W.mapleTag?4:1;
    const x=Math.floor(v[j]/28),z=Math.floor(v[j+2]/28);
    const cells=groups[type],id=x*1024+z;
    let c=cells.get(id);
    if(!c){c={x:x*28+14,z:z*28+14,y0:v[j+1],y1:v[j+1],rows:[]};cells.set(id,c)}
    c.y0=min(c.y0,v[j+1]);c.y1=max(c.y1,v[j+1]);c.rows.push(j);
 }
 const result=[];
 for(const [kind,group] of groups.entries()){
    if(!group.size)continue;
    const cells=[...group.values()];
    const size=cells.reduce((n,c)=>n+c.rows.length,0);
    const count=min(size,kind===5?(lite?224:501):lite?378:792);
    const vertices=new Float32Array(count*18);
    const detail=branchMesh(kind,lite);
    if((kind===2||kind===4)&&batch.shedding&&field&&W.surveyPair)
       result.push(windfall(batch,cells,detail,field,lite,kind===2));
    const reach=kind===5?(lite?7.6:10.6):lite?12:18;
    const limit=reach*reach;
    // Keep nearer tips if two crowns overlap. Four ordered bands
    // avoid sorting the entire garden for every frame.
    const bins=Array.from({length:4},()=>new Uint32Array(count));
    const totals=new Int32Array(4);
    function visibleInstances(cam,t,cast){
       // A close shadow map resolves single maple leaves. Include
       // up-sun twigs, even those just outside the visible picture.
       const nearShadow=cast&&kind===4&&cam.shadowRadius===18;
       if(cast&&!nearShadow)return 0;
       if(cam.atlas||cam.underwater||cam.reflected)return 0;
       const [x,y,z]=cam.eye,[a,b]=cam.lens,{front,up,right}=cam;
       const w=Math.sqrt(1+a*a),h=Math.sqrt(1+b*b);
       totals.fill(0);
       for(const c of cells){
          if(Math.abs(c.x-x)>reach+14||Math.abs(c.z-z)>reach+14||
             y>c.y1+reach||y<c.y0-reach)continue;
          for(const j of c.rows){
             const X=v[j]-x,Y=v[j+1]-y,Z=v[j+2]-z,d2=X*X+Y*Y+Z*Z;
             if(d2>=limit)continue;
             const i=Math.floor(4*d2/limit);
             if(totals[i]>=count)continue;
             const r=Math.hypot(v[j+3],v[j+4],v[j+5],v[j+6],v[j+7],v[j+8])*.926+.45;
             const d=X*front[0]+Y*front[1]+Z*front[2];
             if(!nearShadow&&(d< -r||Math.abs(X*right[0]+Y*right[1]+Z*right[2])>a*d+r*w||
                Math.abs(X*up[0]+Y*up[1]+Z*up[2])>b*d+r*h))continue;
             bins[i][totals[i]++]=j;
          }
       }
       let out=0;
       for(let i=0;i<4;i++)for(let k=0;k<totals[i]&&out<count;k++){
          const at=bins[i][k],offset=out++*18;
          for(let q=0;q<18;q++)vertices[offset+q]=v[at+q];
       }
       return out;
    }
    result.push({key:'sprig',feature:batch.feature,bounds:batch.bounds,
       layout:batch.layout,vertices,instances:count,visibleInstances,
       shape:detail.vertices,shapeLayout:detail.layout,indices:detail.indices,knots:detail.knots});
 }
 return result;
}
W.nearSprays=patches;
const vertex=W.wind+W.crownMotion+`layout(location=0) in vec3 center;
layout(location=1) in vec3 branch;
layout(location=2) in vec3 stalk;
layout(location=3) in vec3 color;
layout(location=4) in vec3 flower;
layout(location=5) in vec3 info;
layout(location=6) in vec3 local;
layout(location=7) in vec3 rootNormal;
layout(location=8) in vec4 detail;
layout(location=9) in vec4 pivot;
layout(location=10) in vec4 knot;
uniform float forestRadius,brushRadius;
out vec3 world,n,paint;
out vec3 blade;
flat out float material;
flat out float variant;
void main(){
 int k=int(info.x);
 bool willow=k==4||k==5, pine=k>=16;
 bool bush=info.z>=0.&&!pine;
 if(bush&&k!=6&&detail.z==2.){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
 }
 vec3 u=normalize(branch),v=normalize(stalk)*(willow?-1.:1.);
 vec3 w=normalize(cross(u,v));
 mat3 basis=mat3(u,v,w);
 float len=length(stalk),b=length(branch),seed=info.y;
 float root=willow?.423:k==2?-.184:k==6?-.253:pine?-.319:-.272;
 vec3 origin=center+stalk*root;
 if(bush){
    // Undo the ring offset of each hedge spray. Keep the heel
    // beneath the soil even on a shallow outward-sloping cane.
    vec3 outwards=vec3(-u.z,0.,u.x);
    origin=center-vec3(.0,.391*len,.0)-outwards*(.198*b);
    v=normalize(vec3(0.,1.,0.)+outwards*(.243+.361*dot(v,outwards)));
    w=cross(u,v);
    basis=mat3(u,v,w);
    len*=.974/v.y;
 }
 vec3 air=valleyWind(center,(willow?.37:pine?.075:.19)+len*.042);
 float phase=(3.698+.924*seed)*clock+center.y*.861+seed*6.28+.742*center.z-1.016*center.x;
 float jitter=sin(phase+1.267*air.x+.49*sin(phase*.581));
 if(pine){
    vec4 rotor=pineTurn(center,v,air,len,seed,jitter);
    u=pineSweep(rotor,u);v=pineSweep(rotor,v);w=pineSweep(rotor,w);
    basis=mat3(u,v,w);
 }
 float signX=seed>.47?1.:-1.;
 float stretch=.85+.269*seed;
 bool hinged=pivot.w>1.&&detail.z>0.&&detail.z<4.;
 vec3 p=hinged?pivot.xyz/16384.:local;
 vec3 delta=local-p;
 // Let whole leaves and their supporting wood disappear into the
 // painted spray, staggered by shoot. No screen-space stipple.
 float reach=bush?(forestRadius<160.?7.6:10.6):(forestRadius<160.?12.:18.);
 float d=distance(eye,center)/reach;
 float extent=1.-smoothstep(.686+.132*seed,.943+.057*seed,d);
 float wood=1.-smoothstep(.835+.061*seed,1.,d);
 p*=wood;
 p.x*=signX;
 p.z+=.161*(seed-.5)*p.y;
 float h=p.y*len;
 if(pine){
    // A small twist follows the travelling gust out through the fan.
    // Rotate around the actual leader so that the heel and centre
    // line stay in register with the backing spray at all distances.
    float height=max(0.,p.y);
    float wave=sin(3.756*clock-2.419*h+seed*3.671+.351*center.z-.326*center.x);
    float turn=height*(.164*wave+.071*jitter)*air.z;
    vec4 q=normalize(vec4(v*(.5*turn),1.));
    u=pineSweep(q,u);w=pineSweep(q,w);
    basis=mat3(u,v,w);
 }
 world=origin+basis*vec3(p.x*b,h,p.z*min(b,len)*stretch);
 // Long side shoots bend down under their own weight. Carry
 // each petiole and its leaf around the same resting curve.
 if(k==3&&flower.b< -7.9){
    float along=max(.0,p.y);
    float load=(.174+.334*seed)*(1.-.693*abs(v.y));
    world.y-=len*load*along*along;
    world+=u*len*(.034*along)*sin(8.543*along+6.23*seed);
 }
 if(pine)world+=branchBend(origin,sprayFlex(info.z));
 else{
    // The unused petal channel of a willow records the offset back
    // to its parent fork. Open each cascading stem out from this join.
    vec3 shift=willow?flower:vec3(0.);
    float tether=knot.w<.5?mix(1.,knot.x,wood):1.-smoothstep(.0,.241,p.y);
    world+=shift*tether;
    world+=fountainBend(origin+shift)+branchBend(origin+shift,sprayFlex(info.z));
 }
 // Carry the whole whip with the broad gust. The higher frequency
 // flick at the edge is zero at the petiole and travels toward its tip.
 float strength=willow?.103:pine?.036:bush?.076:.054;
 vec2 swing=air.xy+vec2(.31,.15)*jitter*air.z;
 float gust=sin(2.54*clock-1.16*h+6.41*p.x+4.67*p.z+center.z*.65);
 if(willow){
    world+=h*willowArc(center,v,air,len,seed,jitter);
    // A transverse wave travels from the woody elbow to the loose
    // tip. Reverse the local lift on the back stroke of each whip.
    float time=2.372*clock+.621*center.z+2.944*seed+.436*air.x;
    float motion=knot.w<.5?dot(knot.yz,vec2(cos(time),sin(time)))*len*wood:h*gust;
    float wave=.039*motion*air.z;
    world.xz+=vec2(-.592,-.806)*wave;
    world.y+=wave*dot(v.xz,vec2(-.592,-.806));
 }else if(!pine){
    world.xz+=swing*strength*h;
    world.y-=.46*strength*h*dot(swing,stalk.xz)/max(len,.001);
 }
 n=basis*(rootNormal*vec3(signX,1.,1.));
 float flutter=sin((5.869+1.823*seed)*clock-1.17*world.x+1.63*world.y-.66*world.z+2.307*seed);
 float twist=(.183+.817*air.z)*(.747*flutter+.253*gust)*detail.y;
 if(hinged){
    delta.x*=signX;
    delta.z+=.161*(seed-.5)*delta.y;
    if(bush){
       vec3 lengths=vec3(b,len,min(b,len)*stretch);
       float mean=min(2.14,.50*b+.50*len);
       delta=basis*(delta*mix(vec3(mean),min(lengths,vec3(2.78)),.337));
    }else if(willow){
       // Length belongs to the supporting whip. Its blades keep
       // their proportions even on the longest waterside branches.
       float size=min(4.73,.757+.411*(len+b));
       delta=basis*(delta*vec3(.783,.928,.859)*size);
    }else if(pine){
       // Nonuniformly growing limbs cannot stretch their needles
       // into spears. Limit the anisotropy to a small growth bias.
       float size=min(3.14,b*.514+len*.486);
       delta=basis*(delta*mix(vec3(size),min(vec3(b,len,min(b,len)*stretch),vec3(4.13)),.19));
    }else delta=basis*(delta*vec3(b,len,min(b,len)*stretch));
    float a=(pivot.w-1024.)/4500.-3.14159265;
    vec3 normalAxis=basis*vec3(signX*cos(a),.176*gust,-sin(a));
    float eddy=sin(2.971*a+6.933*clock+phase*.192+center.x*.246);
    float sway=(.156+.844*air.z)*(.696*flutter+.211*gust+.272*eddy);
    float stiffness=pine?.118:willow?.213:detail.z==2.?.351:.294;
    vec3 axle=normalize(normalAxis+.417*eddy*(w+.312*v));
    turnBlade(delta,n,axle,sway*stiffness);
    float gap=max(.575,brushRadius*.67);
    float nearby=smoothstep(gap*.626,gap*1.5,distance(eye,world));
    world+=delta*(nearby*extent);
 }else{
    if(detail.z!=4.)world+=n*twist*min(.033,.0078*len)*wood;
    n+=.516*twist*(w*.721+v*.416);
 }
 gl_Position=projectPoint(world);
 paint=detail.z==0.?vec3(.261,.189,.099):detail.z==2.?flower:detail.z==4.?vec3(1.,.708,.211):color;
 if(k==6&&detail.z==1.)paint=mix(paint,vec3(.273,.396,.137),.59);
 if(bush&&detail.z==1.){
    float young=smoothstep(.314,.88,p.y);
    paint*=mix(vec3(.538,.641,.792),vec3(.913,.931,.784),young);
 }
 paint*=abs(detail.w)*clamp(abs(sprayTint(info.z)),.68,1.19);
 blade=vec3(detail.xy,detail.z==1.5?step(.0,detail.w):p.y);
 if(detail.z==2.&&detail.y==1.)blade.y=1.213;
 variant=fract(dot(pivot.xyz/16384.,vec3(8.743,21.741,14.031))+seed);
 material=detail.z;
 if(detail.z==0.)blade=local;
}`;
const frag=`in vec3 world,n,paint;
in vec3 blade;
flat in float material;
flat in float variant;
uniform float brushRadius;
out vec4 result;
void main(){
 vec3 v=normalize(eye-world),normal=normalize(n);
 if(dot(v,normal)<0.)normal=-normal;
 float span=fwidth(blade.x),spanY=fwidth(blade.y);
 float gap=max(.575,brushRadius*.67);
 if(distance(eye,world)<gap*.618)discard;
 float sh=occlusion(world,.236);
 float s=dot(normal,sun),back=pow(max(0.,-dot(v,sun)),4.);
 float forward=max(0.,s);
 float through=max(0.,-s);
 float tissue=material==0.?0.:1.;
 float bloom=material==2.?1.:0.;
 float sky=.831+.221*abs(normal.y)+.203*blade.z;
 vec3 fill=vec3(.691,.772,.886)*sky;
 fill+=tissue*vec3(.118,.126,.097)+bloom*vec3(.149,.084,.059);
 float center=1.-smoothstep(.019,.084+span,abs(blade.x));
 float edge=smoothstep(.55,.936,abs(blade.x));
 vec3 albedo=paint*mix(vec3(.837,.878,.738),vec3(1.041,1.071,1.069),blade.y);
 float detail=material==1.?.073*center+.033*edge:.389*center+.136*edge;
 albedo*=1.+tissue*detail*(1.-smoothstep(.053,.413,span));
 if(material==2.){
    // Rounded petals, a split at the lip, and veins opening like a fan.
    float x=blade.x,t=blade.y,across=abs(x);
    float throat=1.-smoothstep(.05,.677,t);
    float notch=.089*(1.-smoothstep(.008,.253,across))*smoothstep(.63,.89,t);
    float arc=(t+notch-.527)*2.063;
    float radius=(.482+.791*t)*sqrt(max(0.,1.-arc*arc));
    float ribs=x/(t+.314);
    float stripe=cos(13.64*ribs+.623*sin(6.96*t+ribs*1.847));
    float fine=1.-smoothstep(.057,.33,span+spanY);
    radius+=.013*stripe*fine;
    if(across>radius||t+notch>1.011)discard;
    // Pale capillaries fan towards a thin, crimped rim. Their forks
    // vanish before the parent veins at a grazing view.
    float split=cos(37.66*ribs+2.18*sin(t*8.97+9.517*ribs)+.307*stripe);
    float fiber=cos(153.84*ribs+1.79*sin(21.83*t+18.13*ribs)+1.064*split);
    float zoom=1.-smoothstep(.011,.093,span+spanY);
    float pigment=pow(max(0.,stripe),9.)*fine*(.43+.19*(1.-t))+
       zoom*(.167*pow(max(.0,split),5.)+.081*fiber);
    vec3 pink=mix(paint,vec3(1.063,.988,.958),smoothstep(.173,1.23,t)*.557);
    pink*=mix(vec3(1.),vec3(.847,.387,.527),throat);
    pink*=vec3(1.)-vec3(.071,.233,.192)*pigment;
    pink=mix(pink,vec3(1.016,.957,.902),t*t*zoom*(.163+.078*fiber));
    pink*=1.-.027*zoom*sin(51.37*x+19.376*t+fiber);
    albedo=pink*(.926+.137*(1.-smoothstep(.0,.17,radius-across))*fine);
    fill+=vec3(.029,.033,.047);
 }
 if(material==4.){
    float pollen=smoothstep(.662,.881,blade.y);
    if(abs(blade.x)>.446+pollen*.539)discard;
    albedo=mix(vec3(.983,.741,.581),vec3(1.051,.594,.157),pollen);
 }
 if(material==1.5){
    vec2 p=vec2(abs(blade.x),blade.y-.169);
    float spanP=max(span+spanY,.0001);
    float fine=1.-smoothstep(.031,.165,spanP);
    // Blade.z rises from the vein hub to the outside edge. Irregular
    // teeth at a slight angle to the side veins disappear with distance.
    float arc=18.6*p.x-13.2*p.y+2.*blade.z;
    float tooth=fract(arc+.202*sin(arc*1.644));
    float bite=min(tooth*1.41,(1.-tooth)*3.439);
    float rim=1.-.081*fine*bite-blade.z;
    if(rim<-.003)discard;
    float vein=min(1.917*abs(p.x*.193+p.y*.243),min(abs(p.x*.175-p.y*.573),abs(p.x*.657-p.y*.426)));
    float midrib=min(vein,p.x);
    float ribs=1.-smoothstep(.001,.004+.072*spanP,midrib);
    float trace=abs(fract(length(p)*14.55-4.273*midrib)-.5);
    float veins=1.-smoothstep(.0,.083,trace);
    float margin=1.-smoothstep(.0,.034,rim);
    albedo*=vec3(.926,.923,.839)+vec3(.069,.131,.163)*p.y;
    albedo+=vec3(.083,.054,.009)*(ribs+.187*veins+.37*margin)*fine;
    // A few tips have turned gold while the inner lobes are still
    // scarlet. The thinner margin glows against the western sky.
    float age=smoothstep(.316,.964,variant+.123*p.y-.082*blade.z);
    float sugar=age*(.23+.77*smoothstep(.11,.91,blade.z));
    albedo*=mix(vec3(.914,.731,.866),vec3(1.067,1.294,.784),age);
    albedo+=vec3(.072,.109,.023)*sugar;
    albedo+=vec3(.204,.086,.027)*through*sh;
    albedo+=vec3(.171,.053,.017)*back*(.24+.76*sh)*(.21+blade.z);
    fill+=vec3(.124,.047,.016)*back;
    albedo+=vec3(.043,.024,.014)*(.76+.24*midrib);
    fill*=vec3(.953,.966,1.062);
 }
 if(material==1.){
    float x=abs(blade.x),t=blade.y,side=sign(blade.x);
    float footprint=span+spanY;
    float fine=1.-smoothstep(.067,.381,footprint);
    float close=1.-smoothstep(.017,.121,footprint);
    float taper=max(.0,4.*t*(1.-t));
    float warp=variant-.5;
    float rim=taper*(1.041-.328*t+.131*side*warp);
    float grain=t*(6.47+3.16*variant)-x*(1.14+1.231*t)-x*x*(.743+.347*side*warp);
    grain+=side*.177+.215*sin(3.171*t+variant*6.283)+.119*sin(11.13*t+1.63*x);
    float serration=abs(fract(t*28.4+variant*.91+.311*side)-.5);
    if(x>rim+.023+fine*(.029-.064*serration+.034*sin(23.53*t+variant*36.317)))discard;
    float mid=1.-smoothstep(.001,.033*(1.21-.82*t)+.56*span,x);
    float vein=abs(fract(grain)-.5);
    float veins=1.-smoothstep(.0,.057+.364*span,vein);
    float branch=abs(fract(.5+7.164*grain-9.67*x+.414*sin(13.44*t))-.5);
    float network=(1.-smoothstep(.012,.169,branch))*close;
    float margin=1.-smoothstep(.0,.051,rim-x);
    // Damp folds either side of the central vein and the darker
    // pores of mature leaves. Pattern coordinates stay on the blade.
    vec3 pores=texture(waterTex,vec2(.113*x+.046*t,.244*t+.027*side)+vec2(.73,.27)*variant).rgb;
    float cell=clamp(pores.b-.497,-.36,.36);
    float exposed=smoothstep(.228,.966,t+.21*warp);
    albedo*=mix(vec3(.817,.918,.957),vec3(.999,1.034,.905),exposed);
    albedo*=1.+.32*warp+.094*side*warp+.443*cell*close;
    albedo+=vec3(.12,.099,.029)*(fine*(.847*mid+.241*veins+.395*margin)+.106*network);
    albedo-=vec3(.069,.073,.022)*(smoothstep(.648,.908,pores.g)*close);
    albedo*=1.-(.054+.071*(1.-t))*side*warp;
    float film=.094*mid+.129*veins+.401*cell;
    normal=normalize(normal+close*film*vec3(.674*side,.327,.711));
    fill+=vec3(.018,.033,.042);
 }
 if(material==3.){
    // Opposing scales sit close to the stem. Fine tips only break
    // the contour when their spacing can be resolved on screen.
    float t=blade.y,x=abs(blade.x);
    float frequency=5.21+variant*2.12;
    float grain=t*frequency-x*(1.452+.682*t)+sign(blade.x)*.19;
    float rib=abs(fract(.5+grain)-.5);
    float fine=1.-smoothstep(.095,.548,span+2.1*spanY);
    float ridge=1.-smoothstep(.074,.496,rib);
    float spine=1.-smoothstep(.021,.14+span,x);
    float shape=max(.01,min(t/.478,(1.-t)/.522));
    float scallop=.538*(1.-ridge)*fine;
    if(x>shape*(1.-scallop))discard;
    float wax=spine*.264+ridge*(.14+.173*t);
    albedo*=mix(vec3(.587,.753,.872),vec3(1.217,1.142,1.012),t);
    albedo*=1.+fine*(wax-.218)+.247*(variant-.5);
    albedo+=vec3(.063,.052,.019)*fine*(ridge+spine)*(.612+t);
    fill+=vec3(.059,.085,.083)*(1.-t)+vec3(.131,.117,.058)*through;
    normal=normalize(normal+fine*.419*sign(blade.x)*(ridge-.45)*vec3(.313,.714,.69));
 }
 if(material==0.){
    vec3 q=blade*vec3(5.71,.871,6.13);
    vec3 bark=texture(waterTex,q.xz+q.y*vec2(.231,-.279)).rgb;
    float streak=bark.b-.477;
    float dust=smoothstep(.449,.713,bark.r);
    albedo+=vec3(.179,.113,.076)+vec3(.203,.158,.124)*streak;
    albedo=mix(albedo,vec3(.481,.413,.301),.173*dust);
 }
 float scatter=(.16+.79*back)*through*tissue;
 vec3 beam=warmSun*sh*(.131+forward*1.21+scatter);
 float spec=pow(max(0.,dot(normal,normalize(v+sun))),19.);
 vec3 c=albedo*(fill+beam);
 c+=tissue*vec3(.032,.026,.021);
 c+=warmSun*sh*(spec*(.118-.076*bloom)+tissue*back*.061);
 result=vec4(haze(leafExposure(c),world),1.);
}`;
// Falling leaves use the same geometry and pigments as the living
// twig. Isolate one complete blade, then express it in a frame with
// the petiole along +Y and its upper side facing +Z.
function looseBlade(mesh,petal){
 const v=mesh.vertices,mat=petal?2:1.5,count=petal?6:29;
 const first=v.findIndex((n,i)=>i%10===8&&n===mat)-8;
 const at=i=>Array.from(v.subarray(first+10*i,first+10*i+3));
 const base=at(0),end=at(count-1),stem=sub(end,base);
 const size=Math.hypot(...stem),axis=unit(stem);
 const u=unit(cross(axis,Array.from(v.subarray(first+3,first+6))));
 const n=cross(u,axis),origin=lerp(base,end,petal?.48:.382);
 const shape=new Float32Array(10*count),indices=[];
 let clearance=0;
 for(let i=0;i<count;i++){
    const k=10*i,a=first+k,p=sub(at(i),origin),normal=v.subarray(a+3,a+6);
    for(const [j,q] of [u,axis,n].entries()){
       shape[k+j]=W.dot(p,q)/size;shape[k+j+3]=W.dot(normal,q);
    }
    shape.set(v.subarray(a+6,a+10),k+6);
    clearance=max(clearance,-shape[k+2]);
 }
 for(let i=0;i<mesh.indices.length;i+=3){
    const a=mesh.indices[i]-first/10;
    if(a>=0&&a<count)indices.push(a,mesh.indices[i+1]-first/10,mesh.indices[i+2]-first/10);
 }
 return {shape,indices:new Uint16Array(indices),clearance,base};
}
// Same advecting gusts as valleyWind in shaders.js. Integration is
// per release, never per vertex. The moving air is strongest along
// the ridge and turns at the edge of a gust as it enters a hollow.
function airAt(x,y,z,t,map){
 const side=.592*x+.806*z;
 const seam=sin(.046*side+.213*t+.013*y);
 const advect=t-.157*(.806*x-.592*z)+.89*seam+.021*y;
 const envelope=.5+.5*sin(.276*advect-.016*side+.29*seam);
 const crest=sin(.814*advect+.85*envelope+.488*seam);
 const eddy=sin(1.357*advect+.089*side+.65*crest);
 const gust=(.5+.5*crest)**2*(.589+.411*envelope);
 let bend=.146+.744*gust+.137*eddy+.091*seam;
 const lee=sin(.053*side-.488*advect+.684*crest);
 let veer=(.214*seam+.126*lee+.097*eddy)*(.41+.52*gust);
 const exposed=.903+.154*ease((y-31)/330);
 let energy=.187+.696*gust+.097*eddy+.037*lee;
 if(map){
    // Bilinear, clamp-to-edge and the same cell centres as windTex.
    const {pixels,width:n}=map;
    const u=max(0,min(n-1,(x+2048)*(n/4096)-.5)),v=max(0,min(n-1,(z+1776)*(n/4096)-.5));
    const i=Math.floor(u),j=Math.floor(v),s=u-i,r=v-j;
    const a=(j*n+i)*4,b=a+(i+1<n?4:0),row=j+1<n?4*n:0;
    const value=k=>((1-s)*pixels[a+k]+s*pixels[b+k])*(1-r)
                    +((1-s)*pixels[a+row+k]+s*pixels[b+row+k])*r;
    const clearance=ease((y-value(2)*4-2)/21);
    const trees=value(3)/255*(1-.93*clearance);
    const speed=value(0)/192*(1-.627*trees);
    const shear=(value(1)-128)/126;
    bend*=speed;
    veer=veer*speed+bend*(.268*shear+.257*trees*lee);
    energy*=.423+.577*speed;
 }
 return [exposed*(.806*bend+.592*veer),exposed*(-.592*bend+.806*veer),energy];
}
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
W.airAt=airAt;
const stride=.213;
function windfall(batch,cells,mesh,field,lite,petal){
 const {shape,indices,clearance,base}=looseBlade(mesh,petal);
 const v=batch.vertices,all=cells.flatMap(c=>c.rows);
 const random=W.random(petal?791315:278197);
 const mix=(a,b)=>a+(b-a)*random();
 const short=batch.bounds[3]<50;
 const count=min(all.length,Math.round((short?48:petal?137:171)*(lite?.652:1)));
 const vertices=new Float32Array(count*13);
 const records=[],level=W.lakeSampler(field);
 const detail=petal?.253:.272;
 const limit=petal?(short?24:31):lite?47:74;
 const reach=limit*limit,edge=(limit+32)**2;
 for(let i=0;i<count;i++){
    const j=all[Math.floor((i+random())*all.length/count)];
    const vec=f=>Array.from(v.subarray(j+f,j+f+3));
    const stem=vec(6),l=Math.hypot(...stem);
    const node=ray(vec(0),stem,-detail);
    const seed=v[j+16],branch=vec(3);
    const b=Math.hypot(...branch),side=unit(cross(branch,stem));
    // The live blade restores its sub-pivot offset after twisting.
    // Use the full petiole position with the same fixed sag and curl.
    const pivot=base;
    const tip=ray(ray(ray(node,branch,(seed>.47?1:-1)*pivot[0]),stem,pivot[1]),side,
       (pivot[2]+.161*(seed-.5)*pivot[1])*min(b,l)*(.85+.269*seed));
    if(!petal){
       const along=max(0,pivot[1]),load=(.174+.334*seed)*(1.-.693*Math.abs(stem[1]/l));
       tip[1]-=l*load*along*along;
       const curl=l*.034*along*sin(8.543*along+6.23*seed);
       for(let k=0;k<3;k++)tip[k]+=branch[k]*curl/b;
    }
    records.push({node,tip,j,l,seed,h:pivot[1]*l,flex:Math.floor(Math.abs(v[j+17])*.5)*.001,
       pigment:vec(petal?12:9),period:mix(95,147),phase:mix(0,1),
       speed:petal?mix(.442,.723):mix(.892,1.297),spin:mix(-1.224,1.529),
       size:petal?mix(.033,.063):mix(.116,.213),angle:mix(.0,TAU),rate:mix(3.117,5.681)});
 }
 const land=(x,z)=>W.surveyPair(field,x,z);
 function track(q,slot){
    // Stagger departures. Of several nearby release times, take
    // the one with the strongest gust at this particular twig.
    let start=slot,force=-1;
    for(let i=0;i<6;i++){
       const t=slot+i*1.31;
       const w=airAt(...q.tip,t,field.windMap)[2];
       if(w>force){force=w;start=t}
    }
    const air=airAt(...q.node,start-.198-1.76*q.flex,field.windMap);
    const recoil=sin(2.43*start+.197*q.node[2]-.851*air[0]+.296*q.node[0]-3.1*q.flex);
    const dx=air[0]+.116*air[2]*recoil,dz=air[1]+.063*air[2]*recoil;
    let [x,y,z]=ray(q.tip,[dx,-.166*(dx*dx+dz*dz)+.088*recoil*air[2],dz],q.flex);
    // The final shoot sways relative to the parent fork. Include
    // its shorter lag and local eddies in the release position.
    const {j,l,seed,h}=q;
    const gust=airAt(v[j],v[j+1],v[j+2],start-.19-l*.042,field.windMap);
    const phase=(3.698+.924*seed)*start+v[j+1]*.861+seed*6.28+.742*v[j+2]-1.016*v[j];
    const jitter=sin(phase+1.267*gust[0]+.49*sin(phase*.581))*gust[2];
    const u=gust[0]+.31*jitter,w=gust[1]+.15*jitter;
    x+=u*.054*h;z+=w*.054*h;
    y-=.46*.054*h*(u*v[j+6]+w*v[j+8])/l;
    let vx=0,vz=0,vy=0,age=0;
    const path=[x,y,z],k=petal?.644:.497;
    const lift=.0011+q.size*(clearance+.007);
    for(let i=1;i<=316;i++){
       const t=(i-.5)*stride;
       const [ax,az,w]=airAt(x,y,z,start+t-.094,field.windMap);
       // Quadratic drag limits descent. A rocking blade spills
       // air alternately over each edge as it flutters sideways.
       const rock=sin(q.angle+q.rate*t),veer=(.611+w*.811)*rock;
       const target=q.speed*(1.-.241*rock*rock-.173*w);
       const bounce=target*Math.tanh(9.81*t/target);
       vx+=k*(1.334*ax+.592*veer-vx);vz+=k*(1.334*az+.806*veer-vz);
       vy+=.763*(bounce-vy);
       x+=vx*stride;y-=vy*stride;z+=vz*stride;
       path.push(x,y,z);age=i*stride;
       const [bed,surface]=land(x,z);
       if(y-lift>max(bed,surface)+.113)continue;
       const floor=max(bed,level(x,z,start+age))+lift;
       if(y>floor)continue;
       const j=path.length-6,from=path.slice(j,j+3),to=[x,y,z];
       let a=0,b=1;
       for(let r=0;r<11;r++){
          const u=(a+b)*.5,p=lerp(from,to,u),s=(i-1+u)*stride;
          if(p[1]>max(land(p[0],p[2])[0],level(p[0],p[2],start+s))+lift)a=u;
          else b=u;
       }
       [x,y,z]=lerp(from,to,b);age=(i-1+b)*stride;
       const wet=level(x,z,start+age)>land(x,z)[0]+.005;
       return {slot,start,path,age,x,y,z,vx,vz,wet,lift};
    }
    return {slot,start,path,age:0};
 }
 // A continuous cubic over the advected positions keeps the flight
 // path independent of frame rate, pausing and direction of a seek.
 function coordinate(p,t,k){
    const f=t/stride,i=Math.floor(f),u=f-i;
    const a=p[3*max(0,i-1)+k],b=p[3*i+k],c=p[3*(i+1)+k],d=p[min(p.length-3,3*(i+2))+k];
    return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)));
 }
 function visibleInstances(cam,t,shadow){
    if(shadow||cam.atlas)return 0;
    const [cx,cy,cz]=cam.eye;
    let out=0;
    for(const q of records){
       const [u,,v]=q.tip;
       if((cx-u)**2+(cz-v)**2>edge)continue;
       const slot=(Math.floor(t/q.period+q.phase)-q.phase)*q.period;
       if(t-slot>78)continue;
       const f=q.flight?.slot===slot?q.flight:(q.flight=track(q,slot));
       const a=t-f.start,after=a-f.age;
       if(a<=0||!f.age||after>(f.wet?11:22))continue;
       let x,y,z,ground=[0,1,0];
       const fade=ease((after+.427)/.427);
       if(after<0){
          x=coordinate(f.path,a,0);y=coordinate(f.path,a,1);z=coordinate(f.path,a,2);
       }else{
          const slide=f.wet?.226*(1-Math.exp(-after*2.1))+.076*after:0;
          x=f.x+slide*(.177+.62*f.vx);z=f.z+slide*(-.194+.62*f.vz);
       }
       if(fade>0){
          const surface=(p,r)=>max(land(p,r)[0],level(p,r,t));
          const top=surface(x,z);
          const r=max(.024,.33*q.size);
          const nx=surface(x-r,z)-surface(x+r,z);
          const nz=surface(x,z-r)-surface(x,z+r);
          ground=unit([nx*fade,2*r,nz*fade]);
          if(after>=0)y=top+f.lift;
          else y=max(y,top+f.lift);
       }
       const d2=(cx-x)**2+(cy-y)**2+(cz-z)**2;
       if(d2>=reach)continue;
       const size=q.size*ease(a/.38)*ease(((f.wet?11:22)-after)/4)*ease((1-d2/reach)*2.74);
       const uTime=min(a,f.age),bob=sin(uTime*q.rate+q.angle);
       const roll=(1-fade)*(.863*bob+.297*sin(2.617*uTime+.649*q.angle));
       const spin=q.angle+q.spin*uTime+.473*bob+(f.wet&&after>0?.183*after:0);
       const pitch=(1-fade)*(.431*cos(q.angle+uTime*q.rate)+.15*sin(uTime*2.731));
       const across=unit(cross([sin(spin),0,cos(spin)],ground));
       const along=cross(ground,across);
       const horizontal=ray(ray([0,0,0],across,cos(roll)),ground,sin(roll));
       const forward=ray(ray([0,0,0],along,cos(pitch)),cross(horizontal,along),sin(pitch));
       // Set down on the lowest lobe, including the crease of a
       // petal. A tangent plane alone can leave a gap at a ridge.
       if(fade>0){
          const normal=cross(horizontal,forward);
          const support=()=>{
             let low=-Infinity;
             for(let i=0;i<shape.length;i+=10){
                const X=shape[i]*size,Y=shape[i+1]*size,Z=shape[i+2]*size;
                const a=x+X*horizontal[0]+Y*forward[0]+Z*normal[0];
                const b=z+X*horizontal[2]+Y*forward[2]+Z*normal[2];
                const top=max(land(a,b)[0],level(a,b,t));
                low=max(low,top-(X*horizontal[1]+Y*forward[1]+Z*normal[1]));
             }
             return low+.00091;
          };
          if(after>=0){
             if(!f.wet&&size===q.size)y=f.support??(f.support=support());
             else y=support();
          }else y+=fade*fade*max(-.013,support()-y);
       }
       const j=out++*13;
       vertices[j]=x;vertices[j+1]=y;vertices[j+2]=z;vertices[j+3]=size;
       vertices.set(horizontal,j+4);vertices.set(forward,j+7);
       const tint=(f.wet?.989-.247*fade:1.-.137*fade)*(petal?1.:1.089);
       for(let k=0;k<3;k++)vertices[j+10+k]=tint*q.pigment[k];
    }
    return out;
 }
 return {key:'windfall',feature:batch.feature,bounds:batch.bounds,range:short?59:278,
    layout:[4,3,3,3],vertices,instances:count,visibleInstances,shape,shapeLayout:[3,3,4],indices};
}
const drift=`layout(location=0) in vec4 at;
layout(location=1) in vec3 edge;
layout(location=2) in vec3 vein;
layout(location=3) in vec3 tint;
layout(location=4) in vec3 local;
layout(location=5) in vec3 normal;
layout(location=6) in vec4 craft;
out vec3 world,n,paint,blade;
flat out float material;
flat out float variant;
void main(){
 mat3 basis=mat3(edge,vein,cross(edge,vein));
 world=at.xyz+basis*local*at.w;
 n=basis*normal;
 blade=vec3(craft.xy,step(.0,craft.w));
 if(craft.z==2.&&craft.y==1.)blade.y=1.213;
 variant=.271;
 material=craft.z;
 paint=tint*abs(craft.w);
 gl_Position=projectPoint(world);
}`;
W.register('windfall',drift,frag);
W.register('sprig',vertex,frag);
W.register('sprigShadow',vertex,'void main(){}');
})();
