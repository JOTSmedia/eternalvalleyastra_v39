'use strict';
(() => {
const W=EV.world;
const {abs,max,min,sqrt,cos,sin,floor,hypot,ceil}=Math;
const indexes=new WeakMap();
const R=.81,block=16*3,cell=8,pad=1.06;
const key=(x,z)=>floor(x/cell)+floor(z/cell)*1024;
const nearWater=new Set(['torii','kaya-causeway','kaya-island','rainbow-bridge','zen-pagoda','lake-walk']);
const include=m=>{
 if(m.bedSolid||m.seepSolid||m.gardenSolid)return true;
 if(['boulder','outcrop','grove','tidal'].includes(m.key))return true;
 if(!m.indices||!['inlay','mosaic','craft','prism'].includes(m.key))return false;
 if(!m.feature&&m.key==='craft'&&m.vertices[9]===8)return true;
 if(!m.feature?.startsWith('underwater-'))return nearWater.has(m.feature);
 // Soft aquatic grasses, lilies, blossom sprays and pin lights do not
 // behave as stone. Animal meshes have their own draw programs.
 const v=m.shape||m.vertices,kind=v[9];
 return ![7,37,39,40,41].includes(kind);
};

// Closest point on a triangle to the origin. The scalar tests reject
// most faces by bounds without allocating per-face or per-edge arrays.
function face(hit,ax,ay,az,bx,by,bz,cx,cy,cz){
 const r=hit.r;
 if(min(ax,bx,cx)>r||max(ax,bx,cx)<-r||min(ay,by,cy)>r||max(ay,by,cy)<-r||
    min(az,bz,cz)>r||max(az,bz,cz)<-r)return;
 const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;
 const a=ux*ux+uy*uy+uz*uz,b=ux*vx+uy*vy+uz*vz,c=vx*vx+vy*vy+vz*vz;
 const d=-(ax*ux+ay*uy+az*uz),e=-(ax*vx+ay*vy+az*vz),det=a*c-b*b;
 const s=d*c-e*b,t=e*a-d*b;
 if(det>1e-16&&s>=0&&t>=0&&s+t<=det){
    best(hit,ax+(ux*s+vx*t)/det,ay+(uy*s+vy*t)/det,az+(uz*s+vz*t)/det);
 }else{
    const i=max(0,min(1,d/(a||1))),j=max(0,min(1,e/(c||1)));
    const k=max(0,min(1,(e-d+a-b)/(a+c-2*b||1)));
    best(hit,ax+ux*i,ay+uy*i,az+uz*i);
    best(hit,ax+vx*j,ay+vy*j,az+vz*j);
    best(hit,bx+(cx-bx)*k,by+(cy-by)*k,bz+(cz-bz)*k);
 }
}
function best(h,x,y,z){
 const d=x*x+y*y+z*z;
 if(d<h.d){h.d=d;h.x=-x;h.y=-y;h.z=-z}
}
function faces(h,v,stride,idx,start,end,x,y,z){
 for(let j=start;j<end;j+=3){
    const a=idx[j]*stride,b=idx[j+1]*stride,c=idx[j+2]*stride;
    face(h,v[a]-x,v[a+1]-y,v[a+2]-z,v[b]-x,v[b+1]-y,v[b+2]-z,v[c]-x,v[c+1]-y,v[c+2]-z);
 }
}
// Drops can otherwise start inside a cliff with its nearest face many
// metres away. An upward ray checks the actual cap on grounded solids.
function covered(v,stride,idx,start,end,x,y,z){
 for(let j=start;j<end;j+=3){
    const a=(idx?idx[j]:j)*stride,b=(idx?idx[j+1]:j+1)*stride,c=(idx?idx[j+2]:j+2)*stride;
    const px=x-v[a],pz=z-v[a+2],ux=v[b]-v[a],uz=v[b+2]-v[a+2],vx=v[c]-v[a],vz=v[c+2]-v[a+2];
    const det=ux*vz-uz*vx;if(abs(det)<1e-10)continue;
    const u=(px*vz-pz*vx)/det,w=(pz*ux-px*uz)/det;
    if(u>=0&&w>=0&&u+w<=1&&v[a+1]*(1-u-w)+v[b+1]*u+v[c+1]*w>=y)return true;
 }
 return false;
}
// Match the rotation and fractured silhouette in banks.js, including
// the asymmetric crown. Only rocks that actually approach the eye are
// expanded, and the small cache is bounded independently of world size.
function boulder(v,i,q){
 const a=v[i+6],c=cos(a),s=sin(a),out=new Float32Array(q.length);
 const power=x=>Math.sign(x)*abs(x)**.78;
 for(let j=0;j<q.length;j+=3){
    const x=q[j],y=q[j+1],z=q[j+2];
    const f=1+sin(a*51+x*1.8-y*6.23+z*12.71)*.116+sin(y*2.37+a*11)*.085;
    const dx=power(x)*f*v[i+3],dz=power(z)*f*v[i+5];
    out[j]=c*dx-s*dz;
    out[j+1]=(power(y)*f+.24*x*sin(a*18)+.074*z*cos(a*6))*v[i+4];
    out[j+2]=s*dx+c*dz;
 }
 return out;
}
function bounds(v,stride,idx,start,end,out,i){
 let l=Infinity,b=Infinity,n=Infinity,r=-Infinity,t=-Infinity,s=-Infinity;
 for(let j=start;j<end;j++){
    const p=idx[j]*stride,x=v[p],y=v[p+1],z=v[p+2];
    l=min(l,x);b=min(b,y);n=min(n,z);r=max(r,x);t=max(t,y);s=max(s,z);
 }
 out[i]=l;out[i+1]=b;out[i+2]=n;out[i+3]=r;out[i+4]=t;out[i+5]=s;
}
const outside=(v,i,x,y,z,r)=>x<v[i]-r||y<v[i+1]-r||z<v[i+2]-r||x>v[i+3]+r||y>v[i+4]+r||z>v[i+5]+r;

// A bucket holds compact references into existing mesh buffers. Static
// walls are indexed in short runs of adjacent faces. Repetitions share
// one shape in local coordinates and one placement per rigid object.
function swimObstacles(field,meshes){
 const records=meshes.filter(include).map(m=>({m}));
 // Soft lily stems let a swimmer pass. The lens needs clear space
 // between floating leaves when the swimmer stops at the surface.
 const leaves=meshes.filter(m=>m.shape?.[9]===39&&m.bounds?.[0]===653).map(m=>m.vertices);
 function clearRim(x,z,y,top){
    if(abs(x-649)<72&&abs(z-145)<72){
       for(const v of leaves)for(let i=0;i<v.length;i+=7){
          const reach=1.24+1.12*v[i+5];
          if((x-v[i])**2+(z-v[i+2])**2<reach*reach)return false;
       }
    }
    // A bank or drop may be clear at the centre but cut a corner
    // of the view after a turn. Leave an apron around the column.
    for(let k=0;k<8;k++){
       const u=x+1.65*cos(k*Math.PI/4),v=z+1.65*sin(k*Math.PI/4);
       if(abs(field.height(u,v,true)-y)>.087||field.height(u,v)>y-1.32)return false;
    }
    for(let i=0;i<=12;i++)if(near(x,W.mix(y-1.126,top,i/12),z,1.022))return false;
    return true;
 }
 const buckets=new Map(),rocks=new Map();
 const pending=new Set(records.keys()),tiles=new Set(),geology=[],forest=[];
 let lastTile=null,references=0,storage=0,mask=null;
 // 32 m coarse cells from the original elevation pairs. A one-cell
 // apron admits narrow channels and both nonuniform waterfall rows.
 function wetMask(){
    const {data,n,step}=field;
    const result=new Uint8Array(132*132);
    if(!data)return result.fill(1);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
       const k=2*(j*n+i);
       if(data[k+1]-data[k]<32)continue;
       result[(2+floor(j*step/32))*132+2+floor(i*step/32)]=2;
    }
    for(let i=133;i<result.length-133;i++)if(result[i]===2){
       for(const d of [-133,-132,-131,-1,1,131,132,133])if(!result[i+d])result[i+d]=1;
    }
    return result;
 }
 function add(id,l,n,r,s){
    l=floor((l-pad)/cell);n=floor((n-pad)/cell);
    r=floor((r+pad)/cell);s=floor((s+pad)/cell);
    for(let z=n;z<=s;z++)for(let x=l;x<=r;x++){
       if(!mask[(2+floor((z+222)/4))*132+2+floor((x+256)/4)])continue;
       const hash=x+1024*z;
       let list=buckets.get(hash);
       if(!list)buckets.set(hash,list=[]);
       if(list[list.length-1]===id)continue;
       list.push(id);references++;
    }
 }
 function build(index){
    const g=records[index],m=g.m,v=m.vertices,idx=m.indices;
    const base=index*4194304;
    if(m.key==='boulder'||m.key==='grove'){
       const tree=m.key==='grove';
       if(tree&&m.cells){forest.push(index);g.seen=new Set();return}
       for(let i=0;i<v.length;i+=tree?6:9){
          const x=v[i],z=v[i+2],size=v[i+3];
          if(tree&&v[i+1]-size*.18>field.height(x,z,true)+1.5)continue;
          const r=tree?size*.065:1.34*max(size,v[i+5]);
          add(base+i,x-r,z-r,x+r,z+r);
       }
    }else if(m.shape){
       const box=g.box=new Float32Array(6);
       bounds(m.shape,10,idx,0,idx.length,box,0);
       const radius=hypot(max(abs(box[0]),abs(box[3])),max(abs(box[2]),abs(box[5])));
       for(let i=0;i<v.length;i+=7){
          const x=v[i],z=v[i+2],size=v[i+5],r=radius*size;
          if(r<.11||size<=0)continue;
          if(!m.feature?.startsWith('underwater-')&&v[i+1]+box[1]*size>field.height(x,z,true)+2)continue;
          add(base+i,x-r,z-r,x+r,z+r);
       }
    }else{
       const stride=g.stride=m.layout.reduce((a,b)=>a+b,0);
       const box=g.box=new Float32Array(ceil(idx.length/block)*6);
       storage+=box.byteLength;
       const tri=new Float32Array(6);
       if(m.key==='outcrop')geology.push(index);
       for(let j=0,i=0;j<idx.length;j+=block,i+=6){
          const end=min(idx.length,j+block);
          bounds(v,stride,idx,j,end,box,i);
          if(m.key==='outcrop')continue;
          const x=(box[i]+box[i+3])*.5,z=(box[i+2]+box[i+5])*.5;
          const span=max(box[i+3]-box[i],box[i+5]-box[i+2]);
          // A face run can end on a different island from where it
          // began. Do not fill the intervening water with empty bins.
          if(span>44){
             for(let k=j;k<end;k+=3){
                bounds(v,stride,idx,k,k+3,tri,0);
                add(base+i,tri[0],tri[2],tri[3],tri[5]);
             }
             continue;
          }
          if(!m.feature?.startsWith('underwater-')){
             if(box[i+1]>field.height(x,z,true)+16+span*3||box[i+4]<field.height(x,z)-1.5-span*3)continue;
          }
          add(base+i,box[i],box[i+2],box[i+3],box[i+5]);
       }
    }
 }
 function activate(x,z){
    const tile=floor(x/64)+floor(z/64)*128;
    if(tile===lastTile)return;
    lastTile=tile;
    if(tiles.has(tile))return;
    tiles.add(tile);
    if(!mask)mask=wetMask();
    for(const i of pending){
       const {m}=records[i],b=m.bounds;
       if(b&&(abs(b[0]-x)>b[3]+72||abs(b[2]-z)>b[3]+72))continue;
       build(i);pending.delete(i);
    }
    // The crags cover most of the map. Populate fine buckets only for
    // the 64 m tile actually visited by the swimmer.
    const L=floor(x/64)*64-pad,N=floor(z/64)*64-pad,H=L+64+2*pad,S=N+64+2*pad;
    for(const index of forest){
       const {m,seen}=records[index],v=m.vertices;
       for(const c of m.cells){
          if(c.x<L-53||c.x>H+53||c.z<N-53||c.z>S+53||seen.has(c))continue;
          seen.add(c);
          for(let i=c.start;i<c.end;i+=6){
             const a=v[i],b=v[i+2],w=v[i+3],r=w*.065;
             if(v[i+1]-.18*w<=field.height(a,b,true)+1.5)add(index*4194304+i,a-r,b-r,a+r,b+r);
          }
       }
    }
    for(const index of geology){
       const {box,m,stride}=records[index],tri=new Float32Array(6);
       const append=(id,l,n,r,s)=>add(id,max(l,L+2*pad),max(n,N+2*pad),min(r,H-2*pad-.001),min(s,S-2*pad-.001));
       for(let i=0;i<box.length;i+=6){
          const l=box[i],n=box[i+2],r=box[i+3],s=box[i+5];
          if(l>H||r<L||n>S||s<N)continue;
          const id=index*4194304+i;
          if(r-l<44&&s-n<44)append(id,l,n,r,s);
          else{
             const start=i*(block/6),end=min(start+block,m.indices.length);
             for(let j=start;j<end;j+=3){
                bounds(m.vertices,stride,m.indices,j,j+3,tri,0);
                if(tri[0]<=H&&tri[3]>=L&&tri[2]<=S&&tri[5]>=N)append(id,tri[0],tri[2],tri[3],tri[5]);
             }
          }
       }
    }
 }
 function near(x,y,z,r=R,drop=false){
    activate(x,z);
    const list=buckets.get(key(x,z));
    if(!list)return null;
    const h={r,d:r*r},local={};
    for(let k=0;k<list.length;k++){
       const id=list[k],i=id%4194304,g=records[floor(id/4194304)],m=g.m;
       const v=m.vertices,prev=h.d;
       if(m.key==='grove'){
          const dx=x-v[i],dz=z-v[i+2],w=v[i+3];
          const dy=y-W.clamp(y,v[i+1]-.154*w,v[i+1]+.52*w);
          const d=hypot(dx,dy,dz),f=max(0,1-.056*w/(d||1));
          best(h,-dx*f,-dy*f,-dz*f);
       }else if(m.key==='boulder'){
          const dx=x-v[i],dy=y-v[i+1],dz=z-v[i+2];
          const span=1.34*max(v[i+3],v[i+5])+r;
          if(abs(dy)>v[i+4]*1.52+r||abs(dx)>span||abs(dz)>span)continue;
          let q=rocks.get(id);
          if(!q){
             if(rocks.size===32)rocks.delete(rocks.keys().next().value);
             rocks.set(id,q=boulder(v,i,m.shape));
          }
          if(drop&&covered(q,3,null,0,q.length/3,dx,dy,dz))return {mesh:m,d:0};
          for(let j=0;j<q.length;j+=9)face(h,q[j]-dx,q[j+1]-dy,q[j+2]-dz,
             q[j+3]-dx,q[j+4]-dy,q[j+5]-dz,q[j+6]-dx,q[j+7]-dy,q[j+8]-dz);
       }else if(m.shape){
          const dx=x-v[i],dz=z-v[i+2],c=v[i+3],s=v[i+4],scale=v[i+5];
          const u=(dx*c-dz*s)/scale,w=(dz*c+dx*s)/scale,b=(y-v[i+1])/scale;
          if(outside(g.box,0,u,b,w,r/scale))continue;
          if(drop&&(m.key==='tidal'||m.shape[9]===42)&&covered(m.shape,10,m.indices,0,m.indices.length,u,b,w))return {mesh:m,d:0};
          // The long open-ended causeway piers have a solid core much
          // wider than the eye radius. Reject drops inside that core.
          if(m.feature==='kaya-causeway'&&g.box[1]<-30&&u*u/7.18+w*w/3.35<1)best(h,0,0,0);
          local.r=r/scale;local.d=h.d/(scale*scale);
          const previous=local.d;
          faces(local,m.shape,10,m.indices,0,m.indices.length,u,b,w);
          if(local.d<previous){
             h.d=local.d*scale*scale;
             h.x=scale*(local.x*c+local.z*s);h.y=scale*local.y;h.z=scale*(local.z*c-local.x*s);
          }
       }else{
          const j=i*(block/6);
          if(drop&&m.key==='outcrop'&&y<=g.box[i+4]&&
             !outside(g.box,i,x,g.box[i+1],z,0)&&covered(v,g.stride,m.indices,j,min(m.indices.length,j+block),x,y,z))return {mesh:m,d:0};
          if(outside(g.box,i,x,y,z,r))continue;
          faces(h,v,g.stride,m.indices,j,min(m.indices.length,j+block),x,y,z);
       }
       if(h.d<prev)h.mesh=m;
    }
    if(!h.mesh)return null;
    h.d=sqrt(h.d);return h;
 }
 // First contact on a vertical swim. Refine just the final short step.
 function vertical(x,z,start,end){
    if(start===end)return end;
    const count=ceil(abs(end-start)/.38);
    let safe=start;
    for(let i=1;i<=count;i++){
       let next=i===count?end:start+(end-start)*(i/count);
       if(near(x,next,z)){
          for(let j=0;j<7;j++){
             const y=(safe+next)*.5;
             if(near(x,y,z))next=y;else safe=y;
          }
          return safe;
       }
       safe=next;
    }
    return end;
 }
 function landing(q,y){
    const top=q.water+.93;
    if(near(q.x,top,q.z,R,true)||vertical(q.x,q.z,top,q.high)!==q.high)return null;
    return vertical(q.x,q.z,q.high,y);
 }
 // Validate an entire underwater transfer before moving the eye. Raise
 // a blocked line over the reef with a continuous curve, then try gentle
 // lateral detours. Dry intervening land still uses normal flight.
 function course(start,finish,column){
    const [x,y,z]=start.eye,[a,b,c]=finish.eye,dx=a-x,dz=c-z;
    const d=hypot(dx,dz),length=hypot(d,b-y);
    const wing=depth=>max(.03,min(.46,(7+depth*.65)/max(d,.1)));
    const left=wing(start.depth),right=wing(finish.depth);
    const smooth=t=>t>=1?1:t*t*(3-2*t);
    const close=d<24;
    const options=close?[null,0,.85,-.85,1.75,-1.75]:[null,0,4,-4,9,-9,17,-17];
    for(const shift of options){
       if(shift&&d<1)break;
       const rise=min(d*.72,max(0,start.depth-1.41,finish.depth-1.41));
       const sample=t=>{
          const off=shift?shift*sin(Math.PI*t)/d:0;
          const px=x+t*dx+off*dz,pz=z+t*dz-off*dx;
          const q=column(field,px,pz);if(!q)return null;
          let depth=W.mix(start.depth,finish.depth,t);
          if(shift!=null){
             const lift=smooth(t/left)*smooth((1-t)/right);
             depth-=max(0,min(depth-1.41,rise))*lift;
          }
          return {q,y:W.clamp(q.water-depth,q.low,q.high)};
       };
       let clear=true;
       const n=ceil((length+2*abs(shift)+(shift==null?0:2*rise))/(close?.22:.38));
       for(let i=1;i<n;i++){
          const p=sample(i/n);
          if(!p){if(shift==null)return null;clear=false;break}
          if(near(p.q.x,p.y,p.q.z,close?.79:.831)){clear=false;break}
       }
       if(clear)return sample;
    }
    return null;
 }
 // A swimmer under a deck, vault or overhang first needs a clear
 // column of water. Check the low arc of the orbit as well as the
 // submerged part, so that lifting beside a bridge clears its rail.
 function shaft(cam,other,local,column,trail){
    const [x,y,z]=cam.eye,[a,b,c]=other.eye;
    let blockedAt=null;
    function blocked(q,h){
       const top=q.water+1;
       const u=local&&b>top?W.clamp((h-top)/(b-top),0,1):0;
       const f=u*u*(3-2*u);
       return near(W.mix(q.x,a,f),h,W.mix(q.z,c,f),.84);
    }
    function clear(q,base){
       const top=q.water+1;
       if(blockedAt!==null&&blocked(q,top+blockedAt))return false;
       if(vertical(q.x,q.z,base,top)!==top)return false;
       const h=local?min(17,b-top):17;
       const n=ceil((h+(local?hypot(a-q.x,c-q.z):0))/.5);
       for(let i=1;i<=n;i++)if(blocked(q,top+h*i/n)){
          blockedAt=h*i/n;return false;
       }
       return true;
    }
    const center=column(field,x,z);
    if(!center||clear(center,y))return null;
    // In a narrow pocket the entry may be the only exit. Reuse a
    // short history of the swimmer's actual clear strokes, travelling
    // at uniform arc-length speed even when the input rate changed.
    if(trail?.length){
       for(let back=1;;back=ceil(back*1.65)){
          const index=max(0,trail.length-back),p=trail[index];
          if(hypot(p.q.x-x,p.y-y,p.q.z-z)>.22&&clear(p.q,p.y)){
             const stops=[{q:center,y,s:0}];
             let length=0;
             for(let i=trail.length-1;i>=index;i--){
                const {q,y:h}=trail[i],a=stops.at(-1);
                const d=hypot(q.x-a.q.x,h-a.y,q.z-a.q.z);
                if(d<1e-6)continue;
                length+=d;stops.push({q,y:h,s:length});
             }
             function path(t){
                const s=length*t;
                let i=1;while(i<stops.length-1&&stops[i].s<s)i++;
                const a=stops[i-1],b=stops[i],u=(s-a.s)/(b.s-a.s);
                const q=column(field,W.mix(a.q.x,b.q.x,u),W.mix(a.q.z,b.q.z,u))||a.q;
                return {q,y:W.clamp(W.mix(a.y,b.y,u),q.low,q.high)};
             }
             path.meters=length;
             return {...p,path};
          }
          if(!index)break;
       }
    }
    for(const radius of [1.8,3.5,5.3,7.7,10.3,14,18.5,24]){
       for(let i=0;i<12;i++){
          const angle=i*Math.PI*5/6;
          const q=column(field,x+cos(angle)*radius,z+sin(angle)*radius);
          if(!q)continue;
          // A carved lip may sit lower than the centre of the arch.
          // Give the approach room to dip beneath it before rising.
          const room=max(.87,.213*radius);
          for(const change of [0,-room,room]){
             const h=W.clamp(q.water-cam.depth+change,q.low,q.high);
             if(near(q.x,h,q.z,.85)||!clear(q,h))continue;
             const via={eye:[q.x,h,q.z],depth:q.water-h};
             if(course(cam,via,column))return {q,y:h};
          }
       }
    }
    return null;
 }
 // Push only the inward part of a stroke out of the surface. Recheck
 // after each projection because an adjacent face can form a corner.
 function slide(q,y,next,altitude,column){
    let a=next,b=altitude,h=near(next.x,altitude,next.z);
    if(!h)return null;
    const dx=next.x-q.x,dy=altitude-y,dz=next.z-q.z;
    const length=hypot(dx,dy,dz);
    for(let i=0;i<4&&h.d>1e-7;i++){
       const scale=(R-h.d+.0002)/h.d;
       let x=a.x+h.x*scale,z=a.z+h.z*scale;
       a=column(field,x,z);if(!a)break;
       b=W.clamp(b+h.y*scale,a.low,a.high);
       const u=x-q.x,v=b-y,w=z-q.z;
       if(u*dx+v*dy+w*dz<=1e-9)break;
       const span=hypot(u,v,w);
       if(span>length){
          const f=length/span;
          x=q.x+u*f;z=q.z+w*f;
          a=column(field,x,z);if(!a)break;
          b=W.clamp(y+v*f,a.low,a.high);
       }
       h=near(x,b,z);
       if(!h)return {q:a,y:b};
    }
    let lo=0,hi=1,result={q,y};
    for(let j=0;j<7;j++){
       const t=(lo+hi)*.5;
       a=column(field,q.x+dx*t,q.z+dz*t);
       if(!a){hi=t;continue}
       b=W.clamp(y+dy*t,a.low,a.high);
       if(near(a.x,b,a.z))hi=t;else{lo=t;result={q:a,y:b}}
    }
    return result;
 }
 const guard={near,clearRim,landing,vertical,slide,course,shaft,radius:R,stats:()=>({indexed:records.length-pending.size,
    cells:buckets.size,references,bytes:storage,rocks:rocks.size})};
 indexes.set(field,guard);
 return guard;
}
W.swimObstacles=swimObstacles;
W.swimGuard=field=>indexes.get(field);
})();
