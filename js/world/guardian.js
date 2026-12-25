'use strict';
(() => {
const W=EV.world,{sin,cos,abs,sqrt,min,max,PI,pow}=Math;
const {TAU,clamp,mix,lerp,sub,cross,unit,ray,path,span,palette:C,shade}=W;
(W.detailFiles??=[]).push('guard-coat.jpg');
const cen=[1010,32,1360],turn=-.75*PI,feet=35.62;
const at=(x,y,z,a=turn)=>[cen[0]+x*cos(a)+z*sin(a),y,cen[2]+z*cos(a)-x*sin(a)];
const smooth=(a,b,x)=>{const v=clamp((x-a)/(b-a),0,1);return v*v*(3-2*v)};
const yaw=.404,tilt=-.248;
function repose(x,y,z){
 // Lengthen the bridge of the nose below the eyes and let the stop
 // taper down into the whisker pads. The eyes keep their sockets.
 const snout=smooth(6.718,8.334,z)*smooth(10.003,10.95,y);
 z+=.386*snout;
 y-=.148*snout;
 // Round the whisker pads towards the leather. The lower edge rolls
 // over the jaw and the upper surface flows into the bridge.
 z-=.097*smooth(8.32,8.781,z)*(1.-smooth(11.338,11.817,y));
 // A shallow dip in the upper bridge before the nose leather rises.
 y-=.136*smooth(6.883,7.816,z)*(1.-smooth(7.843,8.633,z))*smooth(11.937,12.566,y);
 // Bring the sockets closer at the stop while keeping the outer
 // silhouette full. Hair, rims, eyelids and snout share this warp.
 const stop=smooth(5.28,6.48,z)*(1.-smooth(6.91,7.658,z))*smooth(11.43,12.36,y);
 // Give the narrow temple and the low cheek separate contours.
 // Ease the forehead up out of the longer stop. The blend is already
 // constant over the cornea, so the lids can still meet exactly.
 const cheek=smooth(10.168,11.503,y)*(1.-smooth(12.12,13.436,y))*smooth(3.523,5.42,z);
 // A softer, broader cheek at the ear, a narrower dorsal plane at the
 // nose and a slight outward cant to the tips of the standing ears.
 const tip=smooth(13.91,15.968,y)*smooth(2.543,4.113,z);
 // The pinnae turn out from the skull. Open the bowl of each ear
 // towards its own side while keeping the base round and firmly set.
 const width=abs(x);
 if(y>13.36&&width>.54&&z>2.3&&z<5.89){
    const side=Math.sign(x);
    const f=smooth(13.36,14.38,y)*smooth(.54,1.107,width)
       *smooth(2.3,3.371,z)*(1.-smooth(5.28,5.89,z));
    const angle=f*(.413-side*.079-.047*tip);
    const u=width-1.367-.061*(y-14.046),w=z-4.219+.161*(y-14.046);
    x+=side*(u*(cos(angle)-1.)+w*sin(angle)-.102*tip*f);
    z+=w*(cos(angle)-1.)-u*sin(angle)+.121*f*tip;
 }
 // The ruff flares below the ear roots. The forward cheeks remain
 // clear of the outer lids. Keep some fullness low on the far side.
 const ruff=smooth(10.772,12.244,y)*(1.-smooth(12.648,13.996,y))
    *smooth(1.272,2.061,width)*smooth(3.087,4.743,z);
 x*=1.+ruff*(.082-.021*sin(5.037*y+.66*x));
 // Give the folded ear rims a softer inward lean near the tips.
 x-=Math.sign(x)*tip*.066*smooth(.681,1.217,width);
 y-=.089*tip;
 const nose=smooth(8.294,8.826,z)*smooth(11.309,11.808,y);
 x*=1.-.046*snout-.104*stop-.033*cheek*smooth(1.057,2.196,abs(x))-.084*nose+.019*tip;
 // Behind the jaw the ruff tapers under the cheekbone. A second
 // sweep carries the longer, less dense hair behind the white mask.
 if(width>1.16&&y>9.817&&z>3.229){
    const sweep=smooth(9.817,10.942,y)*(1.-smooth(10.943,12.765,y));
    const side=smooth(1.16,2.199,width)*smooth(3.229,5.388,z);
    x*=1.-.069*sweep*side;
    z-=side*.117*sweep;
 }
 // Flatten the middle of the almond. Perspective down the cheek
 // already lifts the outside corner. Apply to skin, rims and eyelids.
 const orbit=smooth(12.22,12.536,y)*(1.-smooth(13.093,13.54,y))
    *smooth(5.82,6.352,z)*smooth(.142,.633,width)*(1.-smooth(1.336,1.875,width));
 y-=.141*(width-.972)*orbit;
 // From the side, the shallow forehead slopes through the stop into
 // the white parting. Preserve the rims of both eye sockets and the
 // black leather at the tip while softening the abrupt change of slope.
 const brow=smooth(13.037,13.667,y)*(1.-smooth(13.48,14.681,y));
 z-=.168*brow*smooth(5.067,6.326,z)*(1.-smooth(6.74,7.382,z));
 const bridge=smooth(6.718,7.447,z)*(1.-smooth(7.51,8.652,z));
 y+=.063*bridge*smooth(11.817,12.461,y)*(1.-smooth(.321,.827,width));
 const jaw=smooth(10.396,11.432,y)*(1.-smooth(11.434,12.467,y));
 x*=1.-.052*jaw*smooth(1.126,2.051,width)*smooth(3.811,5.349,z);
 z-=.204*jaw*smooth(.891,1.634,width)*smooth(4.461,6.069,z);
 y-=.039*tip+.231*smooth(13.42,14.732,y)*(1.-tip)*smooth(3.228,5.36,z);

 y+=.142*smooth(11.48,12.463,y)*smooth(3.657,5.631,z);
 const t=smooth(7.06,11.891,y)*smooth(-1.61,1.1,z),a=yaw*t;
 const b=tilt*t,v=y-12.458,w=z-4.624,u=w*cos(b)-v*sin(b);
 return at(x*cos(a)+u*sin(a)+.226*t,feet+12.458+v*cos(b)+w*sin(b),4.624+u*cos(a)-x*sin(a));
}
// One surface across the joints, with the local coordinates retained for
// the direction of the engraved fur and the markings of this particular dog.
const lipHeight=z=>11.394-.054*smooth(6.814,7.423,z)+.064*smooth(7.612,8.247,z);
function skin(m){
 const {dims,origin,step,points}=W.hound;
 const strides=[dims[1]*dims[2],dims[2],1];
 const span=strides[0]*2;
 const cells=new Int32Array(span);
 const {face,vertex}=m;
 const map='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 const alphabet=new Uint8Array(128);
 for(let i=0;i<64;i++)alphabet[map.charCodeAt(i)]=i;
 let index=0,buffer=0,bits=0,offset=0;
 function byte(){
    while(bits<8){
       buffer=(buffer<<6)|alphabet[points.charCodeAt(index++)];bits+=6;
    }
    bits-=8;return (buffer>>bits)&255;
 }
 const length=points.length*3/4-(points.endsWith('==')?2:points.endsWith('=')?1:0);
 let read=0;
 while(read<length){
    let b=0,s=0;
    do{
       b=byte();offset+=(b&127)<<s;s+=7;read++;
    }while(b&128);
    const tag=byte();
    const x=origin[0]+(Math.floor(offset/strides[0])+byte()/255)*step;
    const y=origin[1]+(Math.floor(offset/strides[1])%dims[1]+byte()/255)*step;
    const z=origin[2]+(offset%dims[2]+byte()/255)*step;
    read+=4;
    const lower=smooth(6.703,7.044,z)*smooth(10.124,10.816,y)*(1.-smooth(-.029,.017,y-lipHeight(z)));
    const i=vertex(repose(x,y+(.102+.043*smooth(7.063,7.918,z))*lower,z),[0,0,0],[x,y,z,0]);
    cells[offset%span]=i;
    for(let a=0;a<3;a++)if(tag&(1<<a)){
       const r=strides[(a+1)%3],t=strides[(a+2)%3];
       const j=cells[(offset-r)%span],k=cells[(offset-r-t)%span],l=cells[(offset-t)%span];
       if(tag&8){face(i,j,k);face(i,k,l)}
       else {face(i,k,j);face(i,l,k)}
    }
 }
 return m.count();
}
function normals({vertices:v,indices:tris},count){
 const end=count*10;
 for(let j=0;j<tris.length;j+=3){
    const a=tris[j]*10,b=tris[j+1]*10,c=tris[j+2]*10;
    if(a>=end)break;
    const u=v[b]-v[a],p=v[b+1]-v[a+1],s=v[b+2]-v[a+2];
    const r=v[c]-v[a],q=v[c+1]-v[a+1],t=v[c+2]-v[a+2];
    const x=p*t-s*q,y=s*r-u*t,z=u*q-p*r;
    for(let k=j;k<=j+2;k++){
       const i=tris[k]*10+3;
       v[i]+=x;v[i+1]+=y;v[i+2]+=z;
    }
 }
 for(let i=3;i<end;i+=10){
    const n=Math.hypot(v[i],v[i+1],v[i+2]);
    if(n>1e-8){v[i]/=n;v[i+1]/=n;v[i+2]/=n}
    else v[i+1]=1;
 }
}
// Along an oblique section through the actual ruff, measured in the
// unturned coordinates of the sculpt. The back slopes more steeply
// than the throat. Repose the strap and its fittings with the same neck.
function collar(m,lite,gear){
 const edge=[.086,.092,.087,1];
 const brass=[.782,.567,.263,7],steel=[.259,.266,.239,7],gold=[.941,.659,.219,7];
 const r=[2.723,2.715,2.693,2.79,2.718,2.641,2.577,2.504,2.432,2.423,2.405,2.441,2.46];
 const strap=(a,h,raised=0)=>{
    const k=Math.acos(cos(a))/PI*12,i=min(11,Math.floor(k));
    const radius=mix(r[i],r[i+1],k-i)+h*(.065-.597*smooth(.5,2.72,k*PI/12))+.094+raised;
    const z=radius*cos(a),x=radius*sin(a);
    return repose(x,10.16-z*.391+h+.053*x,z+4.03);
 };
 const seg=lite?72:112;
 const ring=(h,r)=>span(seg+1,t=>strap(t*TAU,h,r));
 let first;
 for(const [h,thickness] of [[-.308,-.157],[-.308,-.04],[-.284,.0],[.284,.0],[.308,-.04],[.308,-.157]]){
    const n=m.count();
    for(let i=0;i<=seg;i++){
       const a=TAU*i/seg,pt=strap(a,h,thickness);
       const N=unit(cross(sub(strap(a+.003,h),strap(a-.003,h)),sub(strap(a,h+.01),strap(a,h-.01))));
       m.vertex(pt,N,[a*2.66,h,0,6]);
    }
    if(first!==undefined)m.bridge(first,n,seg+1,false);
    first=n;
 }
 for(const side of [-1,1])m.tube(ring(.294*side,-.021),.029,edge,7);
 // A rounded metal slider and a second webbing keeper.
 const buckle=(a,w,mat)=>{
    const corner=(s,d)=>[[s*(w-.124),d*.363],[s*(w-.046),d*.346],[s*w,d*.282],[s*w,.151*d]];
    const c=[...corner(1,1),...corner(1,-1).reverse(),...corner(-1,-1),...corner(-1,1).reverse()];
    const p=([u,v])=>strap(a+u/2.77,v,.07);
    m.tube([...c,c[0]].map(p),.052,mat,9);
    m.rod(p([0,.347]),p([0,-.347]),.055,mat,9);
 };
 buckle(-.286,.322,steel);buckle(.228,.174,edge);
 for(const a of [-.656,.542]){
    for(const side of [-1,1]){
       const h=side*.146;
       m.ball(...strap(a,h,.012),.042,.042,.042,brass,9,6);
    }
 }
 // Two interlinked rings and a plain, beveled brass tag. No inscription.
 const a=-.669;
 const center=strap(a,-.272,.13);
 const normal=unit(sub(strap(a,-.21,.44),strap(a,-.21)));
 const right=unit(cross([0,1,0],normal));
 const label=(u,v,d)=>ray(ray(ray(center,right,u),normal,d),[0,1,0],v);
 const hoop=(v,d,s,flat)=>m.tube(span(25,t=>{
    const x=s*sin(t*TAU);
    return label(flat?x:0,v+s*cos(t*TAU),d+(flat?0:x));
 }),.026,brass,8);
 hoop(-.018,-.049,.173,false);
 if(gear)gear.tag=10*m.count();
 hoop(-.274,.046,.143,true);
 const shape=[[-.177,.315],[-.114,.346],[.114,.346],[.18,.323],[.289,.175],[.293,-.191],[.253,-.27],[.137,-.319],[-.139,-.319],[-.258,-.269],[-.291,-.185],[-.294,.156]];
 const plate=(u,v,d)=>label(u-.22*v,v+.22*u-.666,d+.066);
 for(const side of [-1,1]){
    const line=(i,k=.918,z=.042*side)=>plate(shape[i][0]*k,shape[i][1]*k,z);
    for(let i=0;i<shape.length;i++){
       const j=(i+1)%shape.length;
       if(side===1)m.tri(plate(0,0,.042),line(j),line(i),gold,normal);
       else m.tri(plate(0,0,-.042),line(i),line(j),brass,normal.map(v=>-v));
       m.quad(line(i),line(j),line(j,1,0),line(i,1,0),brass);
    }
 }
 m.ball(...plate(0,.259,.05),.044,.044,.033,steel,10,7);
}
function husky(lite,gear){
 const m=W.craft(),{ball,tube}=m;
 const count=skin(m);
 const dark=[.054,.049,.053,1];
 const line=(pts,r,color=dark)=>tube(path(pts,4).map(p=>repose(...p)),r,color,7);
 // A single rounded nose plane. Each open side curls around the lower
 // rim of the nostril and out at the wing. Raise the ridge between them.
 const leather=(u,v)=>{
    const t=cos(v),s=sin(v),a=s*sin(u),b=s*cos(u);
    const x=.524*a*(1.+.141*t),y=12.02+.403*t+.032*a*a;
    const q=abs(x)-.271,H=y-12.02-.283*q;
    const radius=Math.hypot(q/.119,H/.104);
    const comma=Math.hypot((q-.102)/.115,(H+.046-.571*abs(q-.154))/.032);
    const f=min(radius,comma+.23);
    const pit=.144*(1.-smooth(.428,1.13,f));
    const rim=.038*Math.exp(-17*(radius-1.147)**2)*(1.-smooth(-.009,.14,q));
    const seam=.025*Math.exp(-x*x*1425)*(1.-smooth(11.772,11.979,y));
    const z=8.487+.414*b+.108*a*a+(rim-pit-seam)*smooth(-.201,.35,b);
    return [x,y,z];
 };
 const nNose=lite?56:84,kNose=lite?32:44;
 for(let i=0;i<=kNose;i++){
    const v=PI*i/kNose,first=m.count();
    for(let j=0;j<nNose;j++){
       const u=j*TAU/nNose,p=leather(u,v);
       const point=(a,b)=>repose(...leather(a,b));
       const across=sub(point(u+.011,v),point(u-.011,v));
       const down=sub(point(u,v+.011),point(u,v-.011));
       const normal=i&&i<kNose?unit(cross(down,across)):unit(sub(point(u,v),point(u,PI*.5)));
       m.vertex(repose(...p),normal,[...p,5]);
    }
    if(i)m.bridge(first-nNose,first,nNose);
 }
 line([[0,11.459,8.318],[0,11.519,8.462],[0,11.699,8.667]],t=>.009+.013*t,[.334,.284,.27,1]);
 for(const d of [-1,1]){
    // The almond profile is modelled as a small cornea between two
    // tapered rims. Render iris, pupil, reflection and shadow on it.
    const edge=(u,v)=>{
       const h=.202*pow(max(0,1-u*u),.752);
       const X=.972+.334*u;
       const Y=12.782+.036*u+h*v*(v>0?1.015:.874);
       const Z=6.702-.467*(X-.986)-.115*u*u-.057*v*v*(1-u*u);
       return [X*d,Y,Z];
    };
    const cuts=26,crosses=12;
    for(let a=0;a<=cuts;a++){
       const u=a*2/cuts-1;
       for(let b=0;b<=crosses;b++){
          const v=b*2/crosses-1;
          const [X,Y,Z]=edge(u,v),p=repose(X,Y,Z);
          const normal=unit(sub(repose(X+d*(.457+u*.992),Y+v*.746,Z+1),p));
          const j=m.vertex(p,normal,[(X-.971*d)/.277,(Y-12.792)/.283,v,4]);
          if(a&&b){m.face(j-crosses-2,j-1,j);m.face(j-crosses-2,j,j-crosses-1)}
       }
    }
    for(const lid of [-1,1]){
       const pts=span(23,t=>repose(...edge(2*t-1,lid)));
       tube(pts,t=>.012+(lid>0?.022:.006)*sin(t*PI),dark,8);
       if(gear){
          // A pair of folded surfaces, initially collapsed against the
          // dark rims. The front edges meet over the cornea on a blink.
          const rows=8;
          for(let i=0;i<=cuts;i++){
             const u=2*i/cuts-1;
             const [X,Y,Z]=edge(u,lid),p=repose(X,Y,Z);
             const n=unit(sub(repose(X+d*(.457+u*.992),Y+lid*.746,Z+1),p));
             for(let row=0;row<=rows;row++){
                const j=m.vertex(p,n,[u,lid,row/rows,8]);
                if(i&&row){m.face(j-rows-2,j-1,j);m.face(j-rows-2,j,j-rows-1)}
             }
          }
       }
    }
    line([edge(-1,0),[.633*d,12.708,6.758],[.578*d,12.624,6.746]],t=>.021-.017*t);
    line([edge(.63,1),edge(.954,1),[1.323*d,12.843,6.483],[1.387*d,12.869,6.447]],t=>.026-.021*t);

    for(const [x,z] of [[1.463*d,3.771+.494*d],[1.533*d,-5.267-.722*d]]){
       for(const i of [-1.5,-.5,.5,1.5]){
          ball(...at(x+i*.357,feet+.106,z+1.386-.193*abs(i)),.064,.058,.141,[.248,.207,.158,1],10,7,turn);
       }
    }
 }
 // A rounded tongue fits inside the closed jaw. The live model can
 // extend the tip over the lip. The small memorial stays at rest.
 if(gear){
    // The lining lies behind the upper lip and wraps under the
    // tongue. Keep the cheek closed when seen directly in profile.
    // Its lower edge is driven by the same hinge as the chin.
    for(const d of [-1,1]){
       const cells=18;
       for(let i=0;i<=cells;i++){
          const t=i/cells,z=6.588+1.564*t;
          // At full extension the tongue is still broad where it
          // crosses the lip. Keep the lining inside the lower jaw
          // but outside that sweep, even as it starts to retract.
          const x=d*(.558+.043*sin(t*PI)-.007*smooth(.61,1.,t));
          const lip=lipHeight(z),n=unit(sub(repose(x+d,lip,z),repose(x,lip,z)));
          const start=m.count();
          for(const v of [-1,1]){
             const y=lip+.157*v;
             m.vertex(repose(x,y,z),n,[x,y,z,10]);
          }
          if(i){
             m.face(start-2,start,start-1);
             m.face(start-1,start,start+1);
          }
       }
    }
    const n=lite?18:30,rings=lite?23:34;
    let end;
    for(let j=0;j<=rings;j++){
       const f=j/rings,start=m.count(),z=6.689+1.249*f;
       const radius=sqrt(max(.001,1.-pow(f,6.)));
       const breadth=(.397+.028*sin(PI*f))*radius;
       for(let k=0;k<n;k++){
          const a=TAU*k/n,h=cos(a),u=sin(a);
          const X=breadth*u,Y=lipHeight(z)-.01+.067*radius*h-.019*max(h,0.)*Math.exp(-134*X*X);
          const normal=unit(sub(repose(X+.309*u,Y+h,z+.961*f**7),repose(X,Y,z)));
          m.vertex(repose(X,Y,z),normal,[X,h,f,9]);
       }
       if(j)m.bridge(end,start,n);
       end=start;
    }
    gear.strap=10*m.count();
 }
 collar(m,lite,gear);
 const model=m.finish({key:'husky',detail:'guard-coat.jpg',bounds:[1010,feet+8.436,1360,14.7]});
 normals(model,count);
 return model;
}


// The memorial miniature uses the same sculpt. Only the guardian in the
// landscape gets a skeleton. Each lock inherits its root's two influences.
// Matrix slots are paws, hips, ribs, neck, skull, ears, tag, then seven
// links around the curled tail. All measurements are in the sculpt's axes.
function rigged(m,gear){
 const v=m.vertices,data=new Float32Array(v.length/10*12);
 for(let j=0,k=0;j<v.length;j+=10,k+=12){
    for(let q=0;q<10;q++)data[k+q]=v[j+q];
    let a=0,b=0,w=0;
    // Keep all six vertices tied to one follicle. The colour samples
    // advance along each lock even though their joint weights agree.
    const root=v[j+9]<0?j-j%60:j;
    const x=v[root+6],y=v[root+7],z=v[root+8];
    if(v[j+9]>0){
       // Keep the nose, eye rims and irises rigid with the skull and the
       // fittings rigid with the collar. The lower hoop and tag can swing.
       a=b=j>=gear.tag?7:j>=gear.strap?3:v[j+1]-feet>2?4:0;
    }else if(y>2.16){
       const rear=-z;
       const tail=rear>5.08&&y>6.05?max(
          smooth(5.86,7.244,rear)*smooth(6.05,6.822,y),
          smooth(10.067,11.52,y)
       ):0;
       if(tail>0){
          // The return of the plume lies over the sacrum. A distance
          // from the hip alone would pin the white tip back to the rump.
          const angle=Math.atan2(y-10.61,rear-6.14);
          const u=tail+clamp((angle+1.193)*1.931,0,6)*max(smooth(6.945,7.516,rear),smooth(8.973,10.228,y));
          const q=Math.floor(u);
          a=q===0?1:7+q;b=min(14,8+q);w=u-q;
       }else if(y<4.014){
          b=z<0?1:2;w=smooth(2.16,4.014,y);
       }else{
          // Leave a band of constant influence on the oblique collar.
          const h=y+.391*(z-4.03)-.053*x;
          const spine=1+smooth(-1.822,.062,z)
            +smooth(7.364,9.732,h)*smooth(.062,1.402,z)
            +smooth(10.574,12.461,h)*smooth(1.402,2.186,z);
          a=Math.floor(spine);b=min(4,a+1);w=spine-a;
          if(y>13.434&&abs(x)>.202&&z>3.1&&z<5.403){
             a=4;b=x<0?5:6;
             w=smooth(13.434,15.078,y)*smooth(.202,1.367,abs(x))
                *smooth(3.1,3.839,z)*(1-smooth(4.811,5.403,z));
          }
       }
    }
    data[k+10]=16*a+b;data[k+11]=w;
 }
 return {...m,layout:[3,3,4,2],vertices:data};
}

// Pivot each bone at its attachment on the moving parent. Store three
// affine rows per joint, with one extra vector for the eyelids and gaze.
// One small persistent buffer serves the body, the coat and reflections.
const pose=new Float32Array(46*4),axes=new Float64Array(9);
pose[0]=pose[5]=pose[10]=1;
function bone(index,parent,center,a,p,r,dx=0,dy=0,dz=0,sx=1,sy=1){
 const ca=cos(a),sa=sin(a),cp=cos(p),sp=sin(p),cr=cos(r),sr=sin(r);
 const A=axes;
 A[0]=(ca*cr+sa*sp*sr)*sx;A[1]=(ca*sr-sa*sp*cr)*sy;A[2]=sa*cp;
 A[3]=-cp*sr*sx;A[4]=cp*cr*sy;A[5]=sp;
 A[6]=(ca*sp*sr-sa*cr)*sx;A[7]=(-ca*sp*cr-sa*sr)*sy;A[8]=ca*cp;
 const x=center[0],y=center[1],z=center[2];
 for(let row=0;row<3;row++){
    const j=index*12+row*4,k=parent*12+row*4;
    const u=pose[k],v=pose[k+1],w=pose[k+2];
    // The tail links have absolute attitudes with a travelling delay.
    // Inherit the parent's moved pivot, without accumulating its angle.
    for(let h=0;h<3;h++)pose[j+h]=index>=8?A[row*3+h]:u*A[h]+v*A[h+3]+w*A[h+6];
    pose[j+3]=pose[k+3]+(u-pose[j])*x+(v-pose[j+1])*y+(w-pose[j+2])*z+(row===0?dx:row===1?dy:dz);
 }
}
const hips=[0,7.53,-4.07],chest=[0,7.97,2.03],neck=[0,9.81,4.03],skull=[.196,11.764,4.374];
const earL=[-1.123,13.894,4.981],earR=[1.427,13.894,3.889],tagHinge=[-1.564,8.791,6.414];
const plume=[
 [.035,8.357,-6.228],[.163,8.978,-7.937],[.316,10.113,-8.621],
 [.566,11.572,-8.606],[.959,12.675,-8.036],[1.228,13.261,-7.144],[1.392,13.476,-6.183]
];
const wagYaw=[-.242,-.221,-.102,.032,.186,.349,.402];
const wagRoll=[.026,.163,.348,.443,.446,.361,.237];
function beat(t,start,rise,hold,fall){
 const d=t-start;
 return smooth(0,rise,d)*(1-smooth(rise+hold,rise+hold+fall,d));
}
let posedAt=-1;
W.kayaPose=t=>{
 if(t===posedAt)return pose;
 posedAt=t;
 const live=smooth(0,.416,t);
 const breath=1.804*t+.21*sin(.737*t);
 const inhale=live*(.806*sin(breath)+.194*sin(2*breath-.87));
 // A look towards the garden, a small listening tilt, then two sniffs
 // into the breeze. The ears orient independently before the head moves.
 const s=t%19.684,f=t%13.261;
 const garden=beat(s,1.514,.713,2.067,1.234),listen=beat(s,2.288,.529,.813,.636);
 const breeze=beat(s,8.216,.974,2.286,1.159),nose=beat(s,9.247,.26,.711,.282)*sin(15.87*(s-9.247));
 const look=beat(s,14.674,.615,1.247,.904);
 const glance=live*(-.251*garden+.168*breeze-.133*look+.025*sin(.951*t)+.013*sin(2.022*t));
 const lift=live*(-.086*garden+.121*breeze+.025*nose-.041*look+.019*inhale+.009*sin(1.13*t));
 const tip=live*(.154*listen-.084*look+.014*sin(1.338*t));
 const twitchL=beat(f,.926,.103,.051,.242)-.241*beat(f,1.282,.086,0,.181)+.57*beat(f,7.941,.147,.036,.187);
 const twitchR=beat(f,5.528,.108,.071,.257)+.82*beat(f,10.241,.105,.044,.174);
 // Vary both the tempo and the width of a wag. Keep some motion
 // between the larger greeting beats, and let the hips lead the plume.
 const phase=7.527*t+.765*sin(1.627*t)+.442*sin(2.462*t)-.674*listen-.417*breeze;
 // Slow into the listening tilt and keep just a small movement
 // through the two sniffs. The tail opens out in greeting afterwards.
 const greeting=beat(s,3.617,.457,1.207,1.131);
 const energy=live*(.678+.227*sin(.96*t+1.439)+.104*sin(2.028*t+.621))
    *(1.-.416*listen-.379*breeze+.187*greeting);
 const sway=energy*sin(phase+.319);
 bone(1,0,hips,-.014*sway,.003*inhale,.009*sway,.098*sway+.102*glance,.013*inhale);
 bone(2,0,chest,.111*glance,.009*inhale,.092*tip,.304*glance-.022*sway,.055*inhale,.031*inhale,1+.028*inhale,1+.018*inhale);
 bone(3,0,neck,.384*glance,.343*lift,.254*tip,.383*glance-.014*sway,.078*inhale,.044*inhale);
 bone(4,3,skull,.616*glance,.657*lift,.746*tip,.204*glance,.054*lift,.039*nose);
 bone(5,4,earL,-.207*twitchL-.093*garden,.183*twitchL-.064*garden,-.161*twitchL-.027*inhale);
 bone(6,4,earR,.246*twitchR+.137*breeze,.194*twitchR-.041*listen,.168*twitchR+.024*inhale);
 bone(7,3,tagHinge,0,-.24*lift-.019*inhale,-.172*tip-.103*glance+.012*sway);
 for(let i=0;i<plume.length;i++){
    const a=phase-i*.284,reach=energy*(sin(a)+.064*sin(2*a-.47))-.049*live;
    const bob=.057*energy*sin(2*a-.503)+.034*live*sin(1.295*t-.19*i)+.022*breeze-.014*listen;
    bone(i+8,i?i+7:1,plume[i],wagYaw[i]*reach,bob,wagRoll[i]*reach);
 }
 const blink=t%16.924;
 pose[180]=beat(blink,1.374,.078,.037,.152)+beat(blink,6.023,.086,.028,.184)
           +beat(blink,9.819,.082,.04,.14)+beat(blink,15.946,.081,.041,.186);
 pose[181]=-.127*beat(s,1.31,.102,.268,.653)+.099*beat(s,8.016,.113,.369,.799)
            -.084*beat(s,14.485,.107,.369,.443)+.081*beat(s,4.529,.096,.246,.551);
 // Both eyes pick a point first, then settle as the head follows.
 // A short return glance crosses the natural pauses between breaths.
 const settle=beat(f,3.874,.103,.284,.179),check=beat(f,7.203,.092,.339,.267);
 pose[181]+=live*(.036*settle-.049*check+.012*sin(2.181*t));
 pose[182]=.061*breeze-.047*look-.042*garden+live*(.036*settle+.021*check-.012*inhale);
 // Two short, irregular bouts of panting. The lips part before the
 // tongue comes forward. Ease back to a closed mouth for each sniff.
 const pant=beat(s,3.616,.657,2.76,.944)+.88*beat(s,11.863,.639,1.296,.766);
 const cycle=13.306*t+.584*sin(3.547*t)+.19*breath;
 pose[183]=live*pant*(.898+.069*sin(cycle)+.031*sin(2*cycle-.421));
 return pose;
};

const lip=`float lipHeight(float z){
 return 11.394-.054*smoothstep(6.814,7.423,z)+.064*smoothstep(7.612,8.247,z);
}
`;
const posing=lip+`layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 surface;
layout(location=3) in vec2 joints;
uniform vec4 kayaPose[46];
out vec3 world,N,growth;
out vec4 skin;
const mat3 basis=mat3(-.7071067812,0.,.7071067812, 0.,1.,0., -.7071067812,0.,-.7071067812);
vec3 faceVector(float y,float z){
 float f=.969405*z+.245466*y;
 return vec3(.393093*f,.969405*y-.245466*z,.919496*f);
}
void main(){
 int pair=int(joints.x),a=3*(pair>>4),b=3*(pair&15);
 vec4 X=mix(kayaPose[a],kayaPose[b],joints.y);
 vec4 Y=mix(kayaPose[a+1],kayaPose[b+1],joints.y);
 vec4 Z=mix(kayaPose[a+2],kayaPose[b+2],joints.y);
 mat3 R=transpose(mat3(X.xyz,Y.xyz,Z.xyz));
 skin=surface;
 vec3 origin=transpose(basis)*(position-vec3(1010.,35.62,1360.));
 vec3 p=origin,n=transpose(basis)*normal;
 if(surface.w==0.||surface.w>8.5){
    float pant=kayaPose[45].w;
    float weight=1.;
    if(surface.w>8.5&&surface.w<9.5){
       float t=surface.z;
       float reach=smoothstep(.19,.853,pant);
       skin.y=pant;
       // Extend along the floor of the mouth before the tip curves
       // down past the lower lip. Avoid cutting across the chin.
       float z=6.689+1.249*t;
       float outZ=z+.844*reach*t;
       float beyond=smoothstep(8.229,8.933,outZ);
       float tip=beyond*(.399-.048*sin(6.18*pant));
       float arch=lipHeight(min(8.218,outZ))-lipHeight(z);
       float stop=smoothstep(6.718,8.334,outZ)-smoothstep(6.718,8.334,z);
       float lift=(.187+.037*sin(3.14159*t))*smoothstep(.047,.469,pant);
       p+=faceVector(lift+arch-.211*stop-tip,.386*stop+outZ-z);
       n=normalize(n+faceVector(.0,.832*beyond*surface.y));
    }else{
       float lower=lipHeight(surface.z)-surface.y;
       // Spread compression into the throat, leaving the hinge narrow
       // only by the corner of the lip.
       float throat=smoothstep(.139,.642,lower);
       weight=smoothstep(6.633-.213*throat,7.044+.167*throat,surface.z);
       weight*=smoothstep(9.98,10.876,surface.y)*smoothstep(-.031,.064,lower);
    }
    if(weight>0.&&pant>0.){
       vec3 hinge=vec3(.226,12.458,4.624)+faceVector(-1.064,1.863);
       vec3 axis=vec3(.919496,.0,-.393093);
       vec3 v=p-hinge;
       float angle=.279*weight*pant;
       float c=cos(angle),s=sin(angle);
       p=hinge+v*c+cross(axis,v)*s+axis*dot(axis,v)*(1.-c);
       n=n*c+cross(axis,n)*s+axis*dot(axis,n)*(1.-c);
    }
 }else if(surface.w>7.5){
    // Follow the curvature of the eye. The upper lid covers most of
    // the distance, with a smaller lift from the lower lid.
    float u=surface.x,lid=surface.y;
    float v=mix(lid,-.278,surface.z*kayaPose[45].x);
    float h=max(0.,1.-u*u);
    float dy=.202*pow(h,.752)*(v*(v>0.?1.015:.874)-lid*(lid>0.?1.015:.874));
    float dz=(.057*(1.-v*v)+.0096)*h;
    p+=faceVector(dy,dz);
    n=normalize(n+faceVector(.543*(v-lid),.0));
 }else if(surface.w>3.5&&surface.w<4.5){
    skin.xy-=kayaPose[45].yz;
 }
 world=position+basis*(R*p+vec3(X.w,Y.w,Z.w)-origin);
 N=basis*(R*n);
 gl_Position=projectPoint(world);`;
const vs=posing+`
 // Comb in head and body space. The highlight follows the same bones
 // as the hair and rolls with the head turn and the curve of the tail.
 vec3 s=surface.xyz;
 vec3 hair=mix(vec3(.03*s.x,-1.,-.2),vec3(.12*s.x,-.32,-1.),smoothstep(4.1,7.5,s.y));
 float cap=smoothstep(12.,13.476,s.y);
 float fan=smoothstep(10.6,11.5,s.y)*(1.-cap);
 vec3 head=vec3((.24+.39*fan)*s.x,-.91+.63*fan+1.86*cap,-.32-.71*cap);
 head.xz=mat2(.9195,-.3931,.3931,.9195)*head.xz;
 hair=mix(hair,head,smoothstep(1.4,3.6,s.z)*smoothstep(5.7,8.6,s.y));
 hair=mix(hair,vec3(.17,-s.z-6.27,s.y-10.566),
           (1.-smoothstep(-6.9,-5.25,s.z))*smoothstep(7.1,8.6,s.y));
 vec3 tangent=basis*(R*hair);
 growth=tangent-N*dot(tangent,N);
 if(surface.w==5.)growth=basis*R*vec3(.919496,.0,-.393093);
 if(surface.w==4.){
    // The iris turns behind a stationary clear dome. Use head space,
    // including the pose, to separate refraction from the reflection.
    mat3 frame=basis*R*mat3(vec3(.919496,.0,-.393093),faceVector(1.,0.),faceVector(0.,1.));
    vec3 view=transpose(frame)*normalize(eye-world);
    float d=sign(dot(origin-vec3(.226,12.458,4.624),vec3(.919496,0.,-.393093)));
    vec2 center=vec2(.148*d,.425);
    vec2 curvature=surface.xy*vec2(.662,.773);
    N=frame*normalize(vec3(center+curvature,1.-.193*dot(curvature,curvature)));
    skin.xy-=clamp(view.xy-center,vec2(-.764),vec2(.764))*.109;
 }
}`;
const fs=lip+`in vec3 world,N,growth;
in vec4 skin;
out vec4 result;
// The fine and coarse layers have independent lengths and phase. Sample
// each anatomical chart first so that a change of direction never makes
// stripes fold across the face or swim as a joint turns.
float nap(vec2 uv){
 float warp=.011*sin(uv.x*3.176+uv.y*4.54)+.0034*cos(8.73*uv.x-6.34*uv.y);
 uv.x+=warp;
 float coarse=texture(wallTex,uv*vec2(.154,.173)).r;
 float fine=texture(wallTex,uv*vec2(.347,.254)+vec2(.472,.197)+vec2(.00081*coarse,0.)).r;
 return (coarse-.498)*.649+(fine-.498)*.878;
}
// Rounded plates on the nose. The gap to the next cell gives each
// individual scale a fine dark crease with a domed centre. Carry the
// local gradient into lighting so the glints turn with the head.
vec3 leatherRelief(vec2 uv){
 vec2 tile=floor(uv),sampleAt=fract(uv);
 float first=4.,second=4.;
 vec2 offset=vec2(.0);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 grid=vec2(x,y);
    vec3 b=fract(vec3((tile+grid).xyx)*vec3(.12631,.09183,.09747));
    b+=dot(b,b.yzx+31.19);
    vec2 seed=fract((b.xx+b.yz)*b.zy);
    vec2 d=sampleAt-grid-(.128+.744*seed);
    float r=dot(d,d);
    if(r<first){second=first;first=r;offset=d;}
    else second=min(r,second);
 }
 float gap=sqrt(second)-sqrt(first);
 return vec3(offset*(.624+.574*smoothstep(.052,.32,gap)),smoothstep(.01,.113,gap));
}
float row(float a,float b){return 1.-smoothstep(a-.072,a+.072,abs(b));}
void main(){
 vec3 n=normalize(N);
 vec3 v=normalize(eye-world);
 float rim=pow(max(0.,1.-abs(dot(v,n))),2.25);
 vec3 r=reflect(-v,n);
 float direct=.5+.5*occlusion(world,.84);
 float side=clamp(dot(n,normalize(vec3(.278,.863,-.55))),0.,1.);
 float key=max(0.,dot(n,sun));
 float gleam=max(0.,dot(r,sun));
 float lacquer=pow(max(0.,dot(r,normalize(vec3(-.941,.884,-.143)))),18.);
 vec3 c=skin.rgb;
 float sheen=.517,oc=1.,carve=0.,graphite=0.;
 if(skin.w<.5){
   vec3 p=skin.xyz;
   float x=abs(p.x),y=p.y,z=p.z;
   float t=smoothstep(-1.,2.,z)*smoothstep(7.1,10.6,y);
   float plume=max(1.-smoothstep(-7.733,-6.264,z),smoothstep(10.448,11.678,y)*(1.-smoothstep(-4.016,-3.257,z)));
   plume*=smoothstep(7.412,8.613,y);
   float skirt=y-.238*z+.254*sin(1.16*z+y*.351);
   float neck=atan(x+.001,z-4.271);
   float angle=atan(y-10.637,-z-6.226);
   float radius=length(vec2(y-10.637,z+6.226));
   float twist=sin(.82*z+1.891*y)*.105+.152*sin(p.x*1.742+z);
   // Wide engraved channels follow the fall of the ruff and curl back
   // along the tail. Fine, shorter strokes sit on top of the cast alloy.
   vec2 uv=mix(vec2(skirt+.21*p.x,.691*z-.386*y),vec2(1.698*neck-.476*y+.293*x,y+.282*neck),t);
   uv=mix(uv,vec2(radius+p.x*.466-.284*angle,angle*3.05),plume);
   uv=mix(vec2(atan(z+.0001,x+.001)*4.978+.064*sin(y),y),uv,smoothstep(2.7,5.9,y));
   uv+=vec2(twist*.478,twist*.129);
   float noise=texture(rockTex,uv*.166).r-.478;
   // Narrow wisps comb out from the centre line into the cheeks.
   // Wind the strands independently on each side of the bridge of the nose.
   float face=smoothstep(10.,11.8,y)*smoothstep(4.598,6.27,z);
   float split=p.x*(1.-.13*(12.8-y))+.021*sin(5.4*y+z+3.4*p.x);
   vec2 flow=mix(uv,vec2(abs(split)+.036*sin(.87*y+1.43*p.x),y-.312*z),face*.734);
   // Hair sweeps out and back from the dark corners of the eyes.
   float fan=smoothstep(.616,1.49,x)*smoothstep(10.65,11.54,y)*
             (1.-smoothstep(12.94,13.892,y))*smoothstep(4.41,5.91,z);
   vec2 whisker=vec2(y+.434*x+.216*cos(2.13*x+1.6*y)+.226*z,z-1.816*x);
   vec2 weave=mix(flow,whisker,fan)*vec2(1.116,.113);
   weave.x+=noise*.053;
   float stroke=texture(soilTex,weave).g-.43;
   float line=texture(waterTex,weave*vec2(1.733,1.997)).r-.508;
   float channel=sin(uv.x*12.31+.846*sin(uv.y*3.3+uv.x*4.73)+noise*1.243);
   // A separate grain field runs down from the throat. Blend intensities
   // across the shoulders so the warp never folds into concentric rings.
   float bibHair=smoothstep(2.424,5.19,z)*smoothstep(4.068,6.032,y)*(1.-smoothstep(10.81,11.904,y));
   float crown=smoothstep(11.9,13.523,y)*smoothstep(2.846,4.478,z);
   float fall=max(bibHair,crown);
   vec2 down=vec2((x+.106)*(.867+.047*(y-9.))+.181*z+.052*sin(y*2.013-.894*z+1.671*x),
                  y+.567*x-.284*z);
   down.x+=.037*sin(.79*y+x*3.471)+.013*noise;
   float fiber=texture(rockTex,down*vec2(1.266,.171)).g-.471;
   line=mix(line,texture(waterTex,down*vec2(1.832,.341)).r-.501,fall);
   stroke=mix(stroke,fiber,fall);
   float sculpt=(channel*.011+noise*.246)*(1.-.731*fall)+.198*stroke+.2*line;
   float size=length(fwidth(p));
   float fade=1.-smoothstep(.134,.695,size);
   float wave=(.021*channel+.117*noise)*fade;
   vec2 strands=flow*vec2(1.067,.167);
   strands.x+=.0114*sin(strands.y*18.45+strands.x*3.641)+.057*line;
   float flecks=texture(rockTex,strands).g-.493;
   sculpt+=.158*mix(flecks,fiber,fall);
   // A fine nap lies over broader locks of the undercoat. Vary the
   // direction at the bridge of the nose, along the throat and over the ears.
   vec2 comb=mix(weave,down*vec2(.968,.143),fall);
   float sideClump=texture(soilTex,comb*vec2(.172,.294)).g-.414;
   comb.x+=sideClump*.145+.036*sin(3.46*p.x-3.179*y+.482*z);
   vec2 fibers=texture(rockTex,comb*vec2(1.83,1.349)).rg-vec2(.448,.493);
   float dry=texture(soilTex,comb*vec2(.398,.94)).r-.456;
   float tuft=sideClump*.23+dry*.231+fibers.x*.284;
   float lateral=smoothstep(.514,1.89,x)*smoothstep(10.9,11.82,y)*(1.-smoothstep(12.45,13.609,y));
   // The hairs fan outwards from the stop and then lie almost
   // parallel across the skull. Keep the centre part unbroken.
   float along=.853*(y-12.718)+.714*(6.61-z);
   float splay=1.364-.493*smoothstep(-1.319,2.788,along);
   vec2 browUV=vec2(p.x*splay+.026*sin(2.163*p.x+.617*along),along);
   vec2 faceUV=vec2(y+.383*x-.153*z-.061*sin(1.83*x-.471*z+1.201*y),x-.832*z-.362*y);
   vec2 earUV=vec2(p.x-.16*sign(p.x)*(y-14.3)+.114*z,y-.31*z);
   // The short hairs wrap around the bridge, flaring out beneath the eyes.
   float jaw=smoothstep(6.38,7.46,z);
   float crownFlow=nap(browUV*1.237);
   // Wrap each stream around the bridge onto the pale whisker pads.
   float archAngle=atan(p.x,max(.049,y-11.417));
   vec2 jawUV=vec2(.794*archAngle+.414*p.x+.012*z,z-.167*y-.184*x);
   float jawFlow=nap(jawUV*1.487);
   float earFlow=nap(earUV*1.21);
   float fluff=mix(crownFlow,nap(faceUV),lateral);
   fluff=mix(fluff,earFlow,smoothstep(13.344,14.069,y)*smoothstep(.718,1.196,x));
   fluff=mix(fluff,jawFlow,jaw);
   vec2 saddle=vec2(y-.431*z+.413*p.x-.153*sin(.81*z+1.3*y),y*.427+z);
   float bodyFlow=mix(nap(saddle*.821),nap(vec2(down.x,y-.482*z)*.821),bibHair);
   bodyFlow=mix(bodyFlow,nap(vec2(radius+.23*p.x-.191*angle,angle*3.13)),plume);
   // The spinal ridge and rear of the neck are convex in two directions.
   // Chart them from the centre part, apart from the tracts on each flank.
   // On a turning head, the fur should not stretch into bands at the nape.
   float nape=smoothstep(6.478,8.514,y)*smoothstep(-2.759,.053,z)
             *(1.-smoothstep(2.964,4.342,z))*(1.-smoothstep(13.281,14.204,y));
   float spinal=1.-smoothstep(.73,1.957,x);
   float part=(1.-plume)*max(nape,spinal*smoothstep(7.172,8.183,y)*smoothstep(-6.724,-4.353,z)
                       *(1.-smoothstep(2.846,3.911,z)));
   float roll=atan(p.x,abs(z-4.89)+.164);
   vec2 spindle=vec2(p.x*.594+roll*1.644+.097*sin(.742*y+.457*z+2.758*p.x)
                              +.039*sin(3.873*z-1.341*y+p.x*3.188),
                     .842*y+.79*z+.17*p.x);
   float darkEnds=nap(spindle*1.147);
   bodyFlow=mix(bodyFlow,darkEnds,part);
   // A few coarser guard hairs grow silver at the tips. They run
   // parallel at the spine and part towards the sides of the ruff.
   float underFur=texture(wallTex,spindle*vec2(.038,.079)).r-.483;
   float frost=part*(.526+.474*smoothstep(7.989,12.743,y));
   float strokeFace=smoothstep(10.152,11.608,y)*smoothstep(2.788,4.941,z);
   float coat=mix(bodyFlow,fluff,strokeFace);
   sculpt=sculpt*(.508-.4*strokeFace)+.164*tuft+coat*(.696+.113*strokeFace);
   n=normalize(n+.109*vec3(stroke*.653+coat,noise+coat,line-.82*dry)*fade);
   // Graphite crown, a pair of high white brows and a feathered
   // centre blaze. The same material field covers every lock of fur.
   vec3 silver=vec3(.361,.396,.402),coal=vec3(.074,.088,.098);
   vec3 pearl=vec3(.738,.73,.708),ice=vec3(.924,.904,.853);
   vec3 pewter=mix(coal,silver,.216+.264*smoothstep(7.66,10.83,y)+.218*noise);
   float fuzz=.118*noise+.077*line+.069*stroke+.82*wave+(.175*tuft+.317*coat)*fade;
   float band=.169*z+.319*sin(z*1.272)+.237*sin(y*1.9+p.x*.26);
   band-=.479*smoothstep(-5.73,-2.996,z)*(1.-smoothstep(1.16,3.386,z));
   float back=smoothstep(5.131,7.821,y+.376*band+x*.371+fuzz*.74);
   c=mix(pearl,mix(silver,pewter,back*.86),smoothstep(4.23,6.715,y+band+fuzz));
   float guardHair=smoothstep(5.141,6.762,y+band+fuzz)*smoothstep(1.,1.89,x)*smoothstep(2.043,4.766,z);
   c=mix(c,silver,guardHair*.375);
   float belly=smoothstep(4.67,5.37,y)*(1.-smoothstep(5.28,6.814,y-.294*band+.62*fuzz))
              *smoothstep(-5.49,-3.11,z)*(1.-smoothstep(2.16,4.05,z));
   c=mix(c,ice,.822*belly);
   // Dark hairs run along the inside of the curl. The paler
   // underside fans into a cream brush beyond the last joint.
   float guard=radius+.143*p.x+.158*coat+.257*tuft+.119*sin(angle*4.169);
   float fringe=smoothstep(2.016,3.217,guard);
   float brush=smoothstep(-8.182,-6.438,z+.421*coat+.481*tuft)*smoothstep(10.746,12.769,y);
   vec3 backCoat=mix(coal,silver,.293+.139*coat);
   vec3 whiteEnd=mix(ice,pearl,.48+.26*coat);
   c=mix(c,mix(mix(backCoat,mix(whiteEnd,silver,.267),fringe),whiteEnd,brush),plume);
   float bib=z-3.309+.358*(y-7.6)-.543*x+.126*sin(4.487*y+x);
   float throat=smoothstep(-.713,1.073,bib+1.47*fuzz)*smoothstep(4.691,6.571,y);
   c=mix(c,mix(pearl,ice,.38),throat);
   float cape=smoothstep(7.262,8.415,y+.149*sin(z*2.972)+fuzz*3.)*smoothstep(-.916,1.167,z)*(1.-smoothstep(4.291,6.246,z+.597*fuzz));
   c=mix(c,pewter*.76,cape*.729*(1.-.763*throat));
   float cap=smoothstep(9.744,12.11,y+fuzz)*t;
   // The light undercoat shows through the longer dark guard hairs,
   // with a silver parting near the crown and a darker outer mask.
   float centerStripe=1.-smoothstep(.027,.398,abs(p.x+.051*sin(y*3.61)+.216*coat));
   float sable=(1.-smoothstep(4.389,6.187,z))*.131+.054*smoothstep(1.01,1.78,x);
   float grizzle=.309+.215*smoothstep(12.37,14.91,y)+fuzz*.52
      +.164*centerStripe*smoothstep(12.812,13.866,y)-sable;
   c=mix(c,mix(coal,silver,grizzle),cap);
   // White throat and broad pale cheek sweep towards the ear.
   float contour=abs(y-11.43)-.159*p.x;
   float sweep=smoothstep(11.651,12.67,y)*(1.-smoothstep(12.717,13.491,y));
   float front=smoothstep(4.166,4.977,z-.193*contour+.279*sweep+.143*sin(3.49*y+.39*x)+1.407*fuzz);
   float upper=13.791-.327*x+.037*cos(5.213*x-2.078)-.337*exp(-pow(7.913*x,2.));
   upper-=.174*smoothstep(.947,1.53,x);
   upper-=.149*exp(-pow(4.579*abs(x-1.503),2.))+.027*smoothstep(1.67,2.06,x);
   upper+=.081*exp(-pow(4.611*abs(x-1.821),2.));
   upper+=.171*exp(-pow(3.087*abs(x-.627),2.))+.031*sin(p.x*5.29)+.056*noise;
   // Two distinct cream arches sweep over the eyes and turn back
   // below the charcoal cap, as in the front and beach profiles.
   upper+=.091*exp(-pow(3.4*abs(x-1.186),2.))*smoothstep(5.662,6.311,z);
   upper-=.087*smoothstep(.64,1.33,x)*(1.-smoothstep(1.71,2.043,x));
   float arch=1.-smoothstep(-.144,.175,y-upper+1.38*fuzz+.296*flecks);
   float stripe=abs(p.x-.017*sin(y*7.63));
   float blaze=.284*(1.-smoothstep(.016,.118,stripe+.168*(y-13.386)+fuzz*.588))*smoothstep(5.424,6.147,z);
   float cheek=smoothstep(9.72,10.976,y-.113*x+fuzz);
   // Deeper guard hairs break the edge of the cap. At the brow,
   // a paler thread follows the centre of the forehead.
   float ray=abs(p.x+.054*sin(2.64*y)+fuzz*.43);
   float banding=1.-smoothstep(.083,.297,ray);
   float high=smoothstep(12.97,13.49,y)*(1.-smoothstep(13.445,14.76,y));
   c=mix(c,mix(silver,pearl,.237),.48*banding*high*front);
   float snout=smoothstep(6.523,6.866,z-.226*x+wave)*(1.-smoothstep(12.651,13.083,y));
   float plate=max(max(cheek*arch*front,blaze),snout);
   // The grey point in the white blaze fades toward the muzzle.
   float bridge=(1.-smoothstep(.036,.251,stripe+.151*(y-13.172)+.663*fuzz))*front;
   plate=max(plate,bridge*(1.-smoothstep(12.492,13.354,y))*.914);
   c=mix(c,mix(pearl,ice,.234+.381*wave),plate);
   float liner=y-12.777-.118*(x-.975);
   float socket=length(vec2((x-.974)*2.786,liner*4.868));
   float ink=(1.-smoothstep(.903,1.137,socket+fuzz*.951))*smoothstep(6.094,6.406,z);
   float corner=(1.-smoothstep(.045,.186,length(vec2(x-.628,liner+.089))))*smoothstep(6.435,6.698,z);
   float mask=(1.-smoothstep(1.013,1.964,socket+fuzz))*front;
   float socketTop=smoothstep(-.112,.147,liner);
   float ridge0=abs(liner+.061+.179*(.834-x));
   float tearLine=(1.-smoothstep(.046,.183,ridge0+.261*fuzz))*
       smoothstep(.43,.715,x)*(1.-smoothstep(.734,.904,x))*smoothstep(6.321,6.641,z);
   c=mix(c,coal,.249*tearLine);
   c=mix(c,coal,.538*corner+(.012+.019*socketTop)*mask);
   c*=1.-.157*mask*socketTop;
   c=mix(c,vec3(.097,.089,.094),ink*.742);
   c=mix(c,coal,.556*smoothstep(1.17,1.279,x)*(1.-smoothstep(1.281,1.433,x))*row(.009,liner)*smoothstep(6.,6.35,z));
   // Bright ear rims and fine warm hairs in the recess. Keep the edge
   // graphite where the far side turns towards the viewer.
   // Confine the dark reverse of the ear to the pinna. Its base
   // blends into the grizzled cap, clear of the two white eyebrows.
   float baseOfEar=1.-smoothstep(4.732,5.398,z+.166*(y-14.176)+.259*fuzz);
   float ear=smoothstep(13.462,14.126,y+.369*fuzz)*smoothstep(.62,1.095,x)
             *smoothstep(1.48,3.182,z)*baseOfEar;
   float v0=y-14.624;
   float arc=(x-1.416-.098*v0);
   float inner=length(vec2(arc*1.942*(1.+.311*v0),v0*.889));
   float cavity=1.-smoothstep(4.089,4.792,z+.244*v0+.294*fuzz);
   float tips=smoothstep(16.039,16.27,y+fuzz*.792+.284*abs(arc));
   // The outer roll is charcoal on the back and cream along its
   // forward edge. Match the pinna's slope instead of a round patch.
   float edgeTurn=smoothstep(1.428,1.923,x-.05*v0);
   float opening=smoothstep(3.898,4.142,z+.145*v0+.38*fuzz-.172*edgeTurn)*(1.-smoothstep(4.91,5.176,z+.276*v0));
   float downy=1.-smoothstep(.271,1.107,inner+fuzz+.247*earFlow);
   vec3 shell=mix(vec3(.551,.391,.343),vec3(.851,.698,.641),smoothstep(-.716,.863,v0));
   vec3 earColor=mix(ice*.947,shell,cavity*downy);
   earColor=mix(earColor,pewter,.534*smoothstep(.494,.912,abs(arc)+.634*fuzz));
   c=mix(c,earColor,ear*opening*(1.-tips));
   c=mix(c,mix(coal,silver,.135+.168*noise),.901*ear*max(tips,1.-opening));
   // Shadow at the lower lip dips into the cheek. Keep its curvature
   // continuous even where the muzzle narrows sharply at the front.
   float lip=lipHeight(z);
   float join=smoothstep(6.55,6.73,z-.041*x)*(1.-smoothstep(1.02,1.16,x));
   // The outermost lip vertices sit 0.072 above and below the
   // crease. Leave pigment on both sides even at the rolled tip.
   float width=.086+.024*smoothstep(.459,.813,x)-.031*smoothstep(7.32,8.384,z);
   float gap=abs(y-lip+.018*coat+.018*tuft+.008*cos(p.x*11.04));
   float mouth=join*(1.-smoothstep(width*.558,width+.032,gap));
   float underlip=join*(1.-smoothstep(.026,.118,gap+tuft*.042))*(1.-smoothstep(-.006,.059,y-lip));
   c=mix(c,vec3(.194,.153,.149),underlip*.51);
   c=mix(c,vec3(.122,.096,.109),mouth*.904);
   // The upper lip overhangs the jaw. Shade where the cheek tapers
   // under the pad and keep the corner of the mouth in half light.
   float cheekFold=smoothstep(6.094,6.628,z)*(1.-smoothstep(6.777,7.49,z));
   float padLimit=1.-smoothstep(1.08,1.267,x);
   float jowl=(1.-smoothstep(.023,.371,gap))*cheekFold*padLimit;
   c=mix(c,vec3(.169,.121,.099),jowl*.43);
   carve+=mouth*.339+.135*jowl+.102*join*(1.-smoothstep(11.18,11.491,y));
   float spots=smoothstep(.26,.597,x)*smoothstep(7.146,7.703,z)*smoothstep(11.458,11.573,y)*(1.-smoothstep(11.792,12.211,y));
   vec2 roots=vec2(z*5.1+.336*sin(y*13.4)+.411*x, y*8.+.578*x+.735*z);
   vec2 holes=fract(vec2(floor(roots.x)*.637+floor(roots.y)*.943,floor(roots.x)*.429+floor(roots.y)*.293));
   vec2 pit=fract(roots)-(.323+.354*holes);
   float follicle=1.-smoothstep(.049,.217,length(pit)+.117*coat);
   float snowNose=smoothstep(7.864,8.512,z+.107*coat)*smoothstep(11.746,12.136,y);
   c*=1.-spots*(.049+.427*follicle+.173*coat)-snowNose*(.386+.269*line-.442*coat);
   // Grey flecks break the short white hair across the nose leather.
   float fleck=smoothstep(.103,.377,.41*tuft-.56*coat+.263*line);
   c=mix(c,coal,.39*fleck*snowNose);
   // Fine white tips interrupt the saddle, leaving the eye line dark.
   float salt=smoothstep(.083,.432,coat+.217*tuft+.091*line)*fade*(1.-plate)*(1.-ear*.8);
   graphite=cap*(1.-plate)*(1.-ear*.991)*smoothstep(11.864,13.609,y);
   // White and charcoal guard hairs mix at different lengths along
   // the bridge, the side of the jaw and the roots of the ears.
   float cheeks=fan*(1.-smoothstep(6.31,6.792,z));
   float hair=texture(soilTex,comb*vec2(.851,.38)).r-.451;
   float feather=hair*(.226+.313*cheeks)+sideClump*.266;
   float silverTips=smoothstep(9.3,12.895,y)*(1.-smoothstep(6.08,6.85,z));
   c=mix(c,mix(silver,pearl,.427),
         frost*fade*(.051+.121*smoothstep(.054,.291,underFur+.45*darkEnds)));
   c=mix(c,ice,(.226+.207*silverTips)*salt*smoothstep(5.331,8.76,y)*(1.-.247*graphite));
   c=mix(c,silver,.128*plate*(1.-smoothstep(-.04,.116,tuft+hair))*(.197+cheeks));
   float dapple=smoothstep(.37,.933,x)*smoothstep(6.167,6.522,z)*(1.-smoothstep(7.046,7.489,z));
   float ducts=dapple*(1.-smoothstep(.157,.439,length(vec2(x-.704,liner+.083))));
   float bristles=smoothstep(.121,.329,-coat+.154*tuft);
   c*=1.-.031*cheeks-.037*hair-.043*plate-ducts*(.09+.163*bristles);
   c*=1.-.065*smoothstep(-.03,.31,tuft+hair)*plate;
   c*=clamp(.978+(sculpt*(1.-.492*plate)+.173*feather)*fade,.542,1.377);
   if(skin.w<0.)c*=.97-.107*skin.w;
   float grain=smoothstep(.012,.064,size);
   if(skin.w<0.)c=mix(c,mix(pearl,c,.854),grain*.441);
   float throatShade=smoothstep(3.122,4.543,z)*(1.-smoothstep(5.396,6.784,z))
                   *smoothstep(8.011,10.725,y)*(1.-smoothstep(10.764,11.512,y));
   oc=(.871+.129*smoothstep(-.7,.311,n.y))*(1.-.273*throatShade);
   oc*=.681+.319*smoothstep(-.044,.781,y);
   // The strap compresses the ruff. The edge beneath it catches less
   // sky than the brushed tufts over the top.
   float strap=y+.391*(z-4.03)-.053*p.x-10.16;
   float contact=1.-smoothstep(.28,.587,abs(strap+.056)+.24*fuzz);
   oc*=1.-contact*.36*smoothstep(1.184,2.363,z);
   sheen=.482-.307*plate;
 }
 vec3 warm=vec3(1.116,.983,.863);
 vec3 light=c*(vec3(.513,.532,.538)+warm*(key*direct*.737+side*.292)+n.y*.094);
 light*=oc*(1.-carve);
 light+=sheen*vec3(.873,.648,.429)*(.083*lacquer+.073*pow(gleam,12.)+.148*pow(gleam,69.))*direct;
 light+=sky(r)*(.047+.126*rim)*sheen*oc;
 float back=smoothstep(-.37,.821,dot(n,normalize(vec3(.46,.327,.781))));
 light+=vec3(1.,.792,.53)*back*rim*(.267+.102*sheen)*oc;
 if(skin.w<.5){
    // A broad lobe along the lock, plus light passing through fine
    // guard hairs when the sun is behind the ear or ruff.
    vec3 strand=normalize(growth+.079*n);
    vec3 halfRay=normalize(v+sun);
    float slant=dot(halfRay,strand);
    float sheenBand=pow(max(0.,1.-slant*slant),8.);
    float scatter=pow(max(0.,dot(-sun,v)),3.);
    float wrap=smoothstep(-.23,.541,dot(n,sun));
    float whorl=1.-.422*abs(dot(strand,sun));
    light+=warm*direct*oc*whorl*(.096*sheenBand*wrap*(.231+sheen)+
       rim*(.067+.272*scatter)*(.591+.418*wrap)+.173*scatter*max(0.,-skin.w));
    light*=1.-.114*max(0.,-dot(n,sun))*whorl;
    // Keep the charcoal cap full of short silver fibres. The exposed
    // ends reflect light over a broader lobe than the nose or cornea.
    vec3 excess=max(light-.284,vec3(0.));
    light+=graphite*(excess*inversesqrt(1.+15.612*excess*excess)-excess);
    vec3 top=max(light-.769,vec3(0.));
    light+=top*inversesqrt(1.+10.71*top*top)-top;
 }
 if(skin.w>9.5){
    light=vec3(.039,.019,.023)*(.484+.42*side+.14*key);
 }else if(skin.w>8.5){
    float fold=1.-smoothstep(.0,.056,abs(skin.x+.009*sin(skin.z*12.76)));
    float grain=texture(soilTex,vec2(skin.x*.786,skin.z*1.972)).g-.5;
    float tip=smoothstep(.381,.832,skin.z);
    float extended=smoothstep(.318,.796,skin.y);
    vec3 tissue=mix(vec3(.201,.047,.049),vec3(.751,.411,.404),tip*extended);
    tissue*=.738+.164*side+.181*key+.116*grain-.128*fold;
    light=tissue+.091*pow(gleam,12.)+.067*rim+.182*lacquer;
    light*=smoothstep(.232,.769,skin.y)*(.371+.609*tip);
 }else if(skin.w>7.5){
    float lash=smoothstep(.628,.956,skin.z);
    float fringe=texture(rockTex,skin.xz*vec2(1.218,.071)).g-.481;
    vec3 lid=mix(vec3(.553,.536,.505),vec3(.379,.362,.352),.5-.5*skin.y);
    lid*=1.+.362*fringe-.472*skin.z;
    lid=mix(lid,vec3(.058,.057,.064),lash);
    light=lid*(.547+.684*key*direct+.315*side)+sky(r)*(.031+.067*rim);
 }else if(skin.w>6.5){
    float shine=pow(max(0.,dot(r,normalize(vec3(-.367,.743,-.19)))),5.);
    light=skin.rgb*(.514+.517*key*direct+.325*side+.53*shine+.438*rim)+
        sky(r)*(.12+.311*rim)+.341*pow(gleam,15.);
 }else if(skin.w>5.5){
    // Two interleaved directions of grey webbing. Fade the fine weave
    // by footprint, retaining the raised piping and doubled stitching.
    vec2 a=skin.xy;
    vec2 stitchUV=a*vec2(15.32,19.);
    vec2 delta=fwidth(stitchUV);
    float thread=texture(soilTex,a*vec2(.727,.88)).g;
    float x=6.283185*stitchUV.x,y=6.283185*stitchUV.y;
    float twill=cos(1.96*x-y*.93)*cos(y*1.35+.15*x);
    float ridges=cos(.51*x+.074*sin(y*.23));
    float weave=twill*(1.-smoothstep(.11,.49,max(delta.x,delta.y)));
    weave+=.461*ridges*(1.-smoothstep(.26,.96,delta.x));
    float needle=1.-smoothstep(.006,.018+min(.033,fwidth(a.y)*.267),abs(abs(a.y)-.209));
    float run=(.55+.45*cos(x*.431+.248*sin(y*.612)))*(1.-smoothstep(.616,1.31,delta.x));
    float stitch=needle*(.088+.977*run);
    float edge=smoothstep(.24,.295,abs(a.y));
    vec3 cloth=mix(vec3(.399,.398,.36),vec3(.169,.177,.172),edge);
    float warp=.644+.68*thread+.133*weave+.323*stitch-.103*smoothstep(.158,.264,abs(a.y));
    light=cloth*warp*(.614+.657*key*direct+.36*side)+sky(r)*(.046+.138*rim);
 }else if(skin.w>4.5){
    vec3 p=skin.xyz;
    float k=texture(soilTex,(p.xy+.758*p.zx)*1.98).g;
    float j=texture(rockTex,(p.xy+.539*p.z)*.37).g;
    float dx=p.x+.027-.044*sin(p.y*8.18)+.189*(j-.5)+.026*sin(47.*p.y)*sin(124.*p.x);
    float rose=length(vec2(dx*(6.317-.839*smoothstep(12.031,12.109,p.y)),
       (p.y-12.112)*4.861))+1.216*(j-.49)+1.556*(k-.355);
    float mottled=.181*sin(14.36*p.y+6.469*p.x)+.689*(k-.439)+.473*(j-.52);
    float pink=(1.-smoothstep(.489,1.287,rose+mottled))*smoothstep(8.44,8.682,p.z);
    pink*=.849+.138*sin(39.12*p.x+57.83*p.y)*smoothstep(.145,.432,rose);
    vec3 nose=mix(vec3(.154,.133,.124),vec3(.525,.352,.311),pink);
    vec3 dome=normalize((p-vec3(0.,12.02,8.487))*vec3(1.836,2.22,2.413));
    vec2 scales=32.8*dome.xy/(1.41+.59*dome.z);
    scales+=.131*sin(scales.yx*.98+2.12*scales.xy);
    float crisp=1.-smoothstep(.174,.817,max(length(dFdx(scales)),length(dFdy(scales))));
    vec3 micro=leatherRelief(scales);
    float pore=mix(.782,micro.z,crisp);
    vec3 tangent=growth-dot(growth,n)*n;
    tangent*=inversesqrt(max(.042,dot(tangent,tangent)));
    vec3 across=cross(n,tangent);
    vec3 normal=normalize(n+(micro.x*tangent+micro.y*across)*(.253*crisp));
    vec3 refl=reflect(-v,normal);
    float ridge=1.-smoothstep(.087,.37,abs(p.y-12.223)+.166*abs(p.x));
    float spec=max(0.,dot(refl,normalize(vec3(-.786,.532,-.258))));
    float film=pow(spec,13.)*.137+pow(spec,82.)*.263;
    float sparkle=pow(max(.0,dot(refl,sun)),54.)*.285*direct;
    float wet=smoothstep(.018,.443,refl.y)*(.121+.528*pore);
    nose*=.863+.399*(k-.38)+.283*pore-.062*dot(micro.xy,micro.xy)*crisp;
    nose+=vec3(.076,.085,.116)*wet*ridge;
    float cleft=1.-smoothstep(.01,.024,abs(p.x));
    nose*=1.-.612*cleft*(1.-smoothstep(11.84,11.939,p.y));
    light=nose*(.427+.61*side+.364*j+.124*key)+
          sky(refl)*(.061+.128*rim+.117*wet)+(film+sparkle)*(.487+.513*pore)+.055*lacquer;
    float q=abs(p.x)-.271,H=p.y-12.02-.283*q;
    float pit=length(vec2(q/.119,H/.104));
    float comma=length(vec2((q-.102)/.115,(H+.046-.571*abs(q-.154))/.032));
    float cavity=(1.-smoothstep(.548,1.086,min(pit,comma+.23)))*smoothstep(8.513,8.636,p.z);
    light=mix(light,vec3(.024,.018,.023),cavity*.96);
 }else if(skin.w>3.5){
    // Keep the limbal ring slightly irregular, with dark radial fibres
    // and a pale, cloudy middle layer behind the clear surface.
    vec2 uv=skin.xy;
    float rad=length(uv);
    float footprint=clamp(max(length(dFdx(uv)),length(dFdy(uv))),.003,.253);
    float acuity=1.-smoothstep(.027,.173,footprint);
    float spoke=atan(uv.y,uv.x+.00003);
    float streak=sin(22.*spoke+.76*sin(14.*spoke+2.716*rad));
    float fiber=sin(spoke*41.+1.163*streak)*sin(58.*spoke-.61*rad);
    float edge=(.017*fiber+.009*streak)*acuity;
    float whorl=sin(36.*spoke+.73*streak+.391*cos(rad*16.));
    float blue=.673-.287*uv.y+.099*streak+.041*sin(7.*spoke)+acuity*(.218*fiber+.147*whorl);
    vec3 iris=mix(vec3(.239,.352,.39),vec3(.752,.854,.892),blue);
    float pupil=moonlit()?.568:mix(.431,.359,smoothstep(.108,.785,sun.y));
    float circle=rad+.493*edge;
    iris=mix(vec3(.214,.303,.351),iris,smoothstep(pupil-.042,pupil+.147,circle));
    iris*=.954+.046*streak+.051*cos(rad*41.+streak)*acuity;
    iris=mix(iris,vec3(.061,.108,.124),smoothstep(.782,.967,circle));
    iris=mix(iris,vec3(.513,.411,.381),smoothstep(.965,1.247,rad));
    float border=.051+.381*footprint;
    iris=mix(vec3(.066,.069,.077),iris,smoothstep(pupil-border,pupil+border,circle));
    float brow=smoothstep(-.414,.744,skin.z);
    float limb=smoothstep(.692,1.021,abs(skin.z));
    float shade=(.836-.444*brow)*(1.-.471*limb);
    // A curved horizon tracks the observer independently of the
    // pupil. Occlude the reflected sky below the broken tree line.
    float trees=.046*sin(r.x*18.1+.683*sin(r.z*33.62))+.013*sin(54.18*r.z);
    float horizon=smoothstep(-.018-.322*footprint,.143+.322*footprint,r.y-trees);
    float gap=.138+.862*smoothstep(-.83,-.217,skin.z)*(1.-smoothstep(.463,.979,skin.z));
    vec3 environment=min(sky(r),vec3(1.42));
    vec3 cloud=mix(vec3(.308,.311,.324),mix(environment,vec3(.612,.669,.721),.24),horizon);
    cloud*=gap*(.198+.307*rim);
    // Resolve the solar image even where its core falls between
    // pixels. Keep a broader, softer patch of high window light.
    vec3 high=normalize(vec3(-.881,.423,-.386));
    float lash=length(r-high);
    float scale=mix(.089,.149,smoothstep(.034,.173,footprint));
    float spot=1.-smoothstep(.026,scale+.034,lash);
    float fleck=length(r-normalize(high+vec3(-.122,-.072,.108)));
    float twin=1.-smoothstep(.017,.058+.239*footprint,fleck);
    float solar=1.-smoothstep(.018,.094+.683*footprint,length(r-sun));
    float glint=(spot*.81+solar*.772*direct+twin*.527)*gap*(1.-footprint*1.346);
    vec3 catchlight=(glint+.113*gap*exp(-lash*lash*7.3))*vec3(.972,.983,1.);
    float tear=(1.-smoothstep(.029,.151,abs(skin.z+.857)))*(1.-smoothstep(.143,1.046,abs(uv.x)));
    cloud+=vec3(.131,.157,.166)*tear*(.404+.596*horizon);
    float arc=smoothstep(.402,.522,rad)*(1.-smoothstep(.559,.864,rad));
    float caustic=(1.-smoothstep(-.432,-.011,uv.y))*arc;
    light=iris*shade+cloud+catchlight+vec3(.071,.087,.093)*caustic;
 }else if(skin.w>1.5)light=skin.rgb*(.887+.39*side)+.072*pow(gleam,35.);
 else if(skin.w>.5)light=skin.rgb*(.76+.52*side)+.058*sky(r);
 result=vec4(haze(light,world),1.);
}`;
W.register('husky',vs,fs);
W.register('huskyShadow',vs,'void main(){}');

// At arm's length a whisker is less than a pixel across. A solid tube
// would break into isolated dots. Give each curved strand a soft ribbon
// projected perpendicular to its own tangent, with a tapered tip.
W.register('whiskers',posing+`
 vec2 q=gl_Position.xy;
 vec2 slope=vec2(dot(N,right),dot(N,up))/lens*gl_Position.w-q*dot(N,front);
 vec2 sideways=vec2(-slope.y,slope.x)*resolution.yx;
 vec2 axis=sideways/max(.001,length(sideways));
 float pixels=resolution.y/max(.001,gl_Position.w*lens.y);
 gl_Position.xy+=axis*surface.x*gl_Position.w*(1.517+.004*pixels)/resolution;
 skin.w=clamp(pixels*.008,0.,1.);
}`,`in vec4 skin;
out vec4 filament;
void main(){
 float density=skin.w*(1.-smoothstep(.2,.979,abs(skin.x)));
 density*=smoothstep(0.,.24,skin.y)*(1.-smoothstep(.42,1.,skin.y));
 vec3 hair=mix(vec3(.18,.144,.113),vec3(.817,.742,.609),skin.z);
 filament=vec4(hair,density*.46);
}`);
function whiskers(lite){
 const mesh=W.craft();
 for(const d of [-1,1])for(let j=0;j<(lite?6:9);j++){
    const row=j%3,u=Math.floor(j/3),phase=1.22*j+.181*d;
    const y=11.618+row*.097+.026*sin(phase),z=7.484+.222*u+.097*cos(phase);
    const spread=.988+.357*cos(j*1.84+d*.312);
    const curve=path([[.47*d,y,z],[.806*d,y+.032,z-.021],
       [d*(.738+.42*spread),y+.031+.042*row,z+.049-.031*row],
       [d*(.828+spread),y-.286+.146*row+.066*cos(phase),z-.366+.22*u]],5).map(p=>repose(...p));
    const n=curve.length-1;
    for(let i=0;i<=n;i++){
       const tangent=unit(sub(curve[min(n,i+1)],curve[max(0,i-1)]));
       const strand=side=>mesh.vertex(curve[i],tangent,[side,i/n,j%3?.192:.944,3]);
       const a=strand(-1),b=strand(1);
       if(i){mesh.face(a-2,b-2,a);mesh.face(a,b-2,b)}
    }
 }
 return rigged(mesh.finish({key:'whiskers',bounds:[1010,47,1360,12.8],range:133,transparent:true}),
    {tag:Infinity,strap:Infinity});
}

// The coarser tresses are modelled relief. Follow the tangents of the
// sculpt rather than drawing billboards across its silhouette.
function ruff(hound,lite){
 const v=hound.vertices,m=W.craft(),R=W.random(38019);
 const add=(p,q,w)=>[p[0]+q[0]*w,p[1]+q[1]*w,p[2]+q[2]*w];
 for(let i=0;v[i+9]===0;i+=10){
    const x=v[i+6],y=v[i+7],z=v[i+8],s=x<0?-1:1,u=abs(x);
    if(y<2.91)continue;
    let d,L,w,raise,chance,tipFeather=0;
    const arc=(a,b,c)=>[a,b,c];
    const gust=sin(.971*z+1.255*y+.886*x);
    if(z< -5.367&&y>7.394){
       // Sickle tail. The longer feathering lies on the outer arc.
       const k=clamp(Math.hypot(z+6.14,y-10.6)/3.,.45,1.13);
       const last=smooth(-8.016,-5.971,z)*smooth(11.543,12.732,y);
       tipFeather=last;
       d=arc(.343*s+.263*gust-.413*last,-z-6.27-.716*last,y-10.566);
       const lay=.5+.5*sin(4.631*x-1.488*y+.861*z+.781*gust);
       d[0]+=(.157+.194*lay)*s;
       d[1]-=.176*(1.-last)+.224*last;
       L=(.887+.298*lay-.417*last)*k;w=.0217-.0097*last;
       raise=(.263+.073*lay-.211*last)*k;chance=.973;
    }else if(z>1.23&&y>=7.412){
       const cheek=smooth(10.1,11.4,y);
       if(y>13.71&&u>.888&&z<4.98&&z>3.265){
          const top=smooth(15.173,16.052,y),ridge=z>4.213-.133*(y-14.132);
          d=ridge?arc(-.274*s+.081*gust,.562-.182*top,-.104):arc(.197*s,-.829,-.343);
          L=(ridge?.184:.273)-.096*top;w=.0087-.0028*top;raise=.026-.019*top;chance=.783;
        }else if(y>13.094&&z<6.04){
          d=arc(.332*x+.174*gust,.867,-1.16);
          L=.149;w=.006;raise=.018;chance=.497;
       }else if(u>1.386&&y>11.461&&z<6.381){
          const k=.5+.5*sin(5.814*y+3.641*x+2.917*z+2.411*gust);
          d=arc(s*(.586+.31*gust),-.853-.239*k,-.486+.417*gust);
          L=.262+.216*k;w=.011+.003*k;raise=.078+.042*k;chance=.949;
       }else if(z<3.701&&y>10.31){
          const a=.49+.51*sin(3.173*x+.476*z-.74*y+.826*gust);
          d=arc(s*(.35+.217*a+.193*gust),-.987,-.618-.31*a);
          // The collar flattens the undercoat. Shorten the tufts just
          // above it so that the longer tips lie over its top piping.
          const h=y+.391*(z-4.03)-.053*x-10.16;
          const loose=smooth(.303,.937,h);
          L=.119+(.162+.172*a)*loose;w=.0127+.003*a;
          raise=.018+(.023+.029*a)*loose;chance=.65;
       }else if(y>13.094||z>6.227&&y>10.473||y>11.383&&u<1.227)continue;
       else{
          d=arc(s*(.521+.311*cheek+.216*gust),-.913+.348*cheek,-.706-.306*cheek);
          // Longer, layered guard hairs beneath the collar, shorter
          // tufts over the strap and finer feathering along the jaw.
          const h=y+.391*(z-4.03)-.053*x;
          const wisp=.5+.5*cos(6.37*x+2.2*y+3.91*z+1.47*gust);
          const full=(1-smooth(9.078,9.82,h))+.72*smooth(10.54,11.52,h);
          L=.383-.121*cheek+full*(.133+.231*wisp);
          w=.012+full*(.005+.007*wisp);
          raise=.027+full*(.032+.046*wisp);chance=.718;
       }
    }else{
       if(y<4.418||y<6.08&&u<.973)continue;
       const waist=smooth(5.31,7.666,y);
       d=arc(s*.263,-1.17+.82*waist,-.513-.786*waist+.213*gust);
       L=.291+.111*waist;w=.031;raise=.043;chance=.264;
    }
    if(R()>chance*(lite?.527:1.))continue;
    let origin=[v[i],v[i+1],v[i+2]];
    const n=[v[i+3],v[i+4],v[i+5]];
    const ref=repose(x+d[0]*.1,y+d[1]*.1,z+d[2]*.1);
    const b=unit(cross(n,unit(sub(ref,origin))));
    if(W.dot(b,b)<.8)continue;
    let t=unit(cross(b,n));
    // Beyond the last joint the soft brush extends past the skin.
    // If hairs followed that rounded cap they would splay radially.
    if(tipFeather>0.)t=unit(lerp(t,unit(sub(ref,origin)),.916*tipFeather));
    t=unit(add(t,b,.129*(R()-.5)));
    origin=add(add(origin,b,.094*(R()-.5)),t,.073*(R()-.5));
    const length=L*(.698+.678*R()),width=w*(.619+.713*R());
    const h=raise*(.573+R()*.854),sway=(R()-.5)*.124;
    const fall=clamp(length*.109,0,.12)*smooth(.28,.79,length)*smooth(-6.2,2.687,z);
    const root=add(origin,n,-.042),side=add(add(origin,t,length*.377),n,h*.332);
    const tip=add(add(add(origin,t,length),n,h*.464),b,sway*.378);
    tip[1]-=fall;
    const light=R()*.446+.21;
    // Work from the true contact point before jitter, preserving the
    // small cheek, muzzle and brow corrections in the resting skin.
    const turn=smooth(7.06,11.891,y)*smooth(-1.61,1.1,z);
    const a=yaw*turn,rot=tilt*turn;
    const A=(cos(a)-sin(a))*Math.SQRT1_2,B=(cos(a)+sin(a))*Math.SQRT1_2;
    const C=cos(rot),D=sin(rot);
    const point=(p,c,g)=>{
       const U=p[0]-v[i],V=p[1]-v[i+1],F=p[2]-v[i+2];
       const side=-A*U+B*F,front=-B*U-A*F;
       return m.vertex(p,unit(add(n,b,c)),[x+side,y+V*C-front*D,z+V*D+front*C,g]);
    };
    const j=point(add(root,b,-width*.644),-.161,-.266);
    point(add(root,b,width*.644),.164,-.266);
    point(add(side,b,-width),-.141,-.291);
    point(add(side,n,h*.422),-.079,-light);
    point(add(side,b,width),.176,-.239);
    point(tip,.154,-light-.124);
    m.face(j,j+1,j+3);m.face(j,j+3,j+2);m.face(j+3,j+1,j+4);
    m.face(j+2,j+3,j+5);m.face(j+3,j+4,j+5);
 }
 return m.finish({key:'husky',detail:'guard-coat.jpg',range:238,bounds:hound.bounds});
}


// Distance to the actual paved walks on Kaya. Leave the entire path
// clear as it passes through the gardens on the way to each sanctuary.
function walkway(x,z){
 let near=Infinity;
 for(const [a,b,c,d] of W.islandLines){
    const u=c-a,v=d-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v),0,1);
    near=min(near,Math.hypot(x-a-t*u,z-b-t*v));
 }
 return near;
}
W.kayaWalk=walkway;
// Move overhanging crowns to the edge of the Island Garden. Keep the
// same random draws for every plant, even when one changes position.
W.kayaPlanting=()=>{
 const garden=EV.gardens?.find(g=>g.id==='garden-island');
 if(!garden)return (x,z)=>[x,z];
 const [cx,,cz]=garden.position,s=sin(garden.yaw),c=cos(garden.yaw);
 return (x,z,reach)=>{
    const dx=x-cx,dz=z-cz;
    if(abs(dx)>44+reach||abs(dz)>44+reach)return [x,z];
    const radius=14.72+reach,d=Math.hypot(dx,dz);
    const k=d>0?max(1,radius/d):1;
    const across=d?(dx*c-dz*s)*k:radius,forward=(dx*s+dz*c)*k;
    // The camera approach narrows towards the eye, past the circular pad.
    const margin=reach+max(1.67,9.51-.208*forward);
    const move=forward>0&&forward<39+reach&&abs(across)<margin;
    if(!move&&d>=radius)return [x,z];
    const side=move?(across<0?-margin:margin):across;
    return [cx+c*side+s*forward,cz-s*side+c*forward];
 };
};

function candle(){
 const m=W.craft(),{lathe,box,ball}=m;
 const shade=[1.11,.753,.316,9];
 lathe(0,0,0,[[0,.607],[.143,.607],[.303,.432],[.409,.491],[.487,.468],[.535,.41],
    [1.517,.423,shade],[1.57,.503],[1.643,.681],[1.719,.677],[2.081,.179],[2.333,.067],[2.376,.0]],C.bronze,8);
 for(let i=0;i<8;i++){
    const a=TAU*i/8;
    box(.411*sin(a),.412,.411*cos(a),.069,1.111,.067,C.bronze,a);
 }
 ball(0,2.215,0,.132,.129,.132,C.gold,10);
 return m;
}
W.kayaLamp=candle;
// Connect both ends of the public shrine walks with the existing
// front stair. These points are used by the stonework and the walker.
W.kayaCourt=()=>W.path([[1016.38,32.03,1351.714],at(-12.21,32.087,4.31),
    at(-12.882,32.138,7.668),at(-12.181,32.153,12.508),at(-10.671,32.166,16.158),
    at(-8.194,32.177,19.634),at(-7.317,32.182,20.978)],8);
W.kayaReturn=field=>{
 const {pt,levels}=W.islandStairs(field,2);
 return W.path([W.kayaCourt()[0],at(-10.366,32.082,-3.31),at(-10.55,32.118,-7.326),
   at(-9.816,32.171,-10.736),at(-8.229,32.243,-12.512),at(-6.51,32.22,-13.908),
   pt(0,levels[8],8)],8);
};
function overlook(field,m){
 const bounds=[1010,22,1360,121];
 const lamps=W.repeats(candle(),bounds);
 const bed=W.garden(field,84251),{green,olive,pine,petals}=bed;
 const random=W.random(178921),range=(a,b)=>a+(b-a)*random();
 const lite=field.n===513;
 const {box}=m;
 const court=W.pavement(W.kayaCourt(),1),rear=W.pavement(W.kayaReturn(field),1);
 W.lay(m,rear.road,1.742,C.path,C.lime);
 W.lay(m,court.road,1.68,C.path,C.lime);
 // A low limestone belvedere shares a landing with the front steps.
 const terrace=W.architecture(m).plane(...at(-7.343,32.172,19.126),turn);
 // A stepped retaining wall under the lookout, faced right down
 // to the hillside. The side towards the path stays open.
 terrace.box(0,-8.532,0,9.173,8.544,8.228,C.path);
 for(let j=0;j<13;j++){
    const y=-.922-.598*j;
    for(let k=0;k<5;k++){
       const left=max(-4.48,-5.64+k*2.26+.979*(j%2));
       const right=min(4.48,-3.395+k*2.26+.979*(j%2));
       if(right<=left)continue;
       terrace.box((left+right)*.5,y,4.124,right-left,.578,.126,shade(C.stone,.849+.055*sin(2.1*j+2.634*k)));
    }
 }
 for(const [h,w,r,col] of [[-.517,9.38,.219,C.lime],[-.313,9.494,.116,C.bronze],[-.211,9.593,.213,C.stone]]){
    terrace.box(0,h,0,w,r,w-.902,col);
 }
 for(const x of [-4.226,-1.526,1.526,4.226]){
    terrace.box(x,-8.51,4.25,.672,7.76,.536,C.stone);
    terrace.box(x,-1.004,4.25,.872,.281,.784,C.lime);
    terrace.box(x,-.749,4.25,.993,.264,.854,C.stone);
 }
 for(let j=0;j<15;j++){
    const pt=terrace.p(-3.681+j*.526,.288,3.95);
    m.lathe(...pt,[[0,.127],[.097,.126],[.124,.069],[.234,.119],[.441,.056],[.516,.127],[.576,.128]],C.lime,lite?5:8);
 }
 terrace.box(0,.829,3.947,8.482,.133,.428,C.lime);
 terrace.box(0,.966,3.947,8.481,.062,.403,C.bronze);
 terrace.box(4.264,-2.263,-3.006,2.221,2.284,2.037,C.path);
 for(const side of [-1,1]){
    const px=side*4.283;
    terrace.box(px,-.395,3.9,.677,1.244,.674,C.stone);
    lamps.add(...terrace.p(px,.842,3.9),turn,.831);
 }
 terrace.box(0,.014,3.952,8.558,.331,.418,C.stone);
 terrace.box(0,.32,3.952,8.813,.128,.576,C.lime);
 const both=[...court.road,...rear.road];
 const onPath=(x,z,r)=>both.some(q=>abs(q.x-x)<r&&abs(q.z-z)<r)||
    Math.hypot(x-1001.61,z-1341.28)<5.42+r;
 for(const s of [-1,1]){
    for(const t of [-1,1]){
       const pt=at(6.138*s,32.156,t*9.01);
       box(...pt,1.808,.28,1.807,C.lime,turn);
       lamps.add(...ray(pt,[0,1,0],.273),turn,1.11);
    }
    // Paving beyond the base, with descending stairs flanked by boxwood.
    for(let j=0;j<15;j++){
      const h=32.542-.048*j-.241*max(0,j-9);
      box(...at(0,h-1.782,(10.826+.76*j)*s),4.58,1.806,.824,shade(C.stone,.931+.064*random()),turn);
    }
 }
 for(let i=0;i<232;i++){
    const u=range(-7.27,7.27),v=range(-9.841,9.841);
    if(abs(u)<5.791&&abs(v)<8.998||abs(u)>5.25&&abs(v)>8.172)continue;
    if(abs(u)>6.751&&v>-2.24&&v<3.911)continue;
    const p=at(u,32.124,v),col=shade(i%4?green:olive,range(.841,1.134));
    const bloom=i%2?petals[4]:i%3?petals[6]:petals[3];
    bed.shrub(...p,range(.716,1.838),range(.424,1.137),col,i%4?null:bloom,5);
    bed.tuft(...p,range(.764,1.638),10+i%4,col,bloom);
 }
 for(let i=0;i<(lite?621:1386);i++){
   const a=TAU*random(),d=12.09+64.*pow(random(),2.12);
   const u=d*sin(a),v=d*cos(a);
   if(abs(u)<2.941&&abs(v)<22.62)continue;
   const [x,,z]=at(u,0,v),y=field.height(x,z);
   if(walkway(x,z)<3.586&&d>14.||onPath(x,z,3.721))continue;
   const tint=shade(i%5===1?olive:i%5===3?pine:green,range(.687,1.23));
   const blossom=i%3===0?null:petals[[3,4,6][Math.floor(8+sin(x*.42+z*.1)*3.+i*.033)%3]];
   const r=range(1.,2.994)*min(2.286,d*.072);
   if(i%3!==1)bed.shrub(x,y-.321,z,r,r*range(.423,.871),tint,i%5===1?blossom:null,5);
   if(d<32.||i%3===1)for(let j=0;j<(lite?1:3);j++){
     const px=x+range(-.82,.82),pz=z+range(-.823,.871);
     bed.tuft(px,field.height(px,pz)-.096,pz,range(.473,1.524),blossom?10+(i%4):8,tint,blossom||petals[6]);
   }
 }
 for(let i=0;i<41;i++){
    const a=i*2.399+range(-.143,.216),d=range(19.93,69.4);
    const [x,,z]=at(d*sin(a),0,d*cos(a));
    if(x<1005.&&abs(z-1360+(x-1010)*.276)<16.23||walkway(x,z)<6.41||onPath(x,z,6.73))continue;
    if(i%2===1&&d>43)continue;
    const h=range(4.634,9.14);
    bed.tree(x,z,h,'pine',field.height(x,z),i%3?olive:pine);
 }
 // Banks of dark foliage break up the distant paths on both slopes.
 const plant=W.kayaPlanting();
 for(let i=0;i<(lite?1197:2296);i++){
    const x=range(866,1293),z=range(1092,1537),h=field.height(x,z);
    const d=Math.hypot(x-1010,z-1360);
    if(h<.372||d<32.1||walkway(x,z)<6.27||abs(x-1190)<8.3&&z>1435.)continue;
    if(x>1086&&x<1134&&z>1205&&z<1254||x>1151&&x<1229&&z>1379&&z<1443)continue;
    const col=shade(i%4===0?olive:i%3?green:pine,range(.529,1.127));
    const r=range(3.3,11.47);
    const bushHeight=r*range(.418,.876);
    if(W.onKayaLanding(x,z,r*.79)||onPath(x,z,1.943+r*.58)||walkway(x,z)<r*.69+2.674)continue;
    const [px,pz]=plant(x,z,.87*r);
    bed.shrub(px,field.height(px,pz)-.49,pz,r,bushHeight,col,i%19===0?petals[i%3]:null,4);
 }
 // Dense violet and ivory drifts along the coping leave the paved edge open.
 for(let j=0;j<104;j++){
   const side=j%2?1:-1;
   const edge=j>=66;
   const x=edge?range(-4.795,4.795):side*range(5.483,6.477);
   const z=edge?side*range(8.887,9.678):range(-7.616,7.616);
   const q=at(x,32.136,z),height=range(.548,1.093),bloom=petals[j%6===0?3:j%2?4:6];
   bed.shrub(...q,height*1.19,height*.875,j%2?green:pine,null,4);
   bed.tuft(...q,height*1.547,j%2?12:10,green,bloom);
 }
 // Flowering beds mark the ends of the two approach stairs. Follow
 // the actual grade on both grids so the lower shrubs touch the slope.
 for(let i=0;i<(lite?64:126);i++){
    const u=range(-9.068,-3.181),v=range(10.482,14.713);
    const [x,,z]=at(u,0,v),y=field.height(x,z);
    const edge=min(abs(u+9.13),abs(u+3.021),v-10.23,14.983-v);
    bed.shrub(x,y-.139,z,range(.713,1.396),.619+.455*min(1,edge),i%5?green:pine,i%3?null:petals[i%4?4:6],4);
    if(i%5===0)bed.tuft(x,y-.036,z,.91,12,olive,petals[3]);
 }
 for(let j=0;j<65;j++){
    const x=range(-5.65,5.26),z=range(5.358,9.677),p=terrace.p(x,0,z);
    const h=field.height(p[0],p[2]);
    bed.shrub(p[0],h-.266,p[2],range(1.3,2.659),range(1.172,2.566),j%3?pine:olive,j%4===0?petals[6]:null,5);
 }
 const decor=bed.finish([1064,19,1318,334]);
 for(const p of decor)p.range=682;
 return [lamps.finish(),...decor];
}

// Double-sided dedication. The same small bronze lettering is readable
// from the garden path and from a close approach by the sea.
function dedication(m,lite){
 const arch=W.architecture(m);
 const strokes={
    K:[[[0,0],[0,1]],[[.68,1],[0,.42]],[[.229,.626],[.729,0]]],
    A:[[[0,0],[.352,1],[.714,0]],[[.155,.378],[.566,.378]]],
    Y:[[[0,1],[.353,.512],[.694,1]],[[.353,.512],[.353,0]]]
 };
 const dark=[.131,.169,.182,6];
 for(const side of [-1,1]){
    const {p,box}=arch.plane(...at(5.046*side,33.936,0),turn+side*PI*.5);
    box(0,-.79,0,4.91,1.58,.234,C.bronze);
    box(0,-.708,.133,4.73,1.416,.097,dark);
    for(const s of [-1,1]){
       box(0,s*.672-.023,.19,4.643,.044,.051,C.gilt);
       box(s*2.293,-.663,.19,.044,1.326,.052,C.gold);
       for(const t of [-1,1])m.ball(...p(2.164*s,.531*t,.192),.066,.066,.066,C.gold,6);
    }
    for(const [i,letter] of Array.from('KAYA').entries()){
       const point=([u,h])=>p((i-1.5)*.94+u*.911-.322,h*.911-.448,.217);
       for(const line of strokes[letter]){
          for(let j=1;j<line.length;j++){
             const a=point(line[j-1]),b=point(line[j]);
             m.rod(a,b,.051,C.gilt,6,.044);
          }
          for(const [u,y] of line)if(!y||y===1)box((i-1.5)*.94+u*.911-.322,y*.91-.468,.217,.224,.057,.073,C.gold);
       }
    }
    // Hand-set bronze fronds. Each leaf has a folded ridge.
    for(const s of [-1,1]){
       const leaf=(t,h=0,z=.0)=>p((2.72+t*4.799)*s,-.43+.925*t*t+h,z);
       const n=lite?7:12;
       for(let i=0;i<n;i++){
          const t=i/n;
          m.rod(leaf(t),leaf(t+1/n),.032,C.bronze,5);
          for(const k of [-1,1]){
             const a=leaf(t),b=leaf(t+.112,k*.286),c=leaf(t+.072,k*.101),d=leaf(t+.031,k*.191);
             const mid=leaf(t+.047,k*.146,.086);
             for(const [e,f] of [[a,c],[c,b],[b,d],[d,a]])m.tri(e,mid,f,k>0?C.gold:C.bronze);
          }
       }
    }
 }
 for(const s of [-1,1]){
    const {box,p}=arch.plane(...at(0,33.91,s*8.368),turn+(s<0?PI:0));
    box(0,-.819,0,2.161,1.638,.223,C.bronze);
    box(0,-.752,.115,2.,1.504,.068,dark);
    // A small paw set into each end of the stone.
    m.ball(...p(0,-.169,.172),.363,.258,.141,C.gold,9);
    for(const side of [-1,1]){
       m.ball(...p(.267*side,-.304,.17),.183,.164,.113,C.gold,8);
       m.ball(...p(.471*side,.122,.17),.116,.181,.088,C.gilt,8);
       m.ball(...p(.18*side,.326,.17),.142,.191,.099,C.gilt,8);
    }
    for(const side of [-1,1])box(side*2.789,-.03,-.014,2.84,.069,.086,C.gold);
 }
}
W.guardianSculpture=husky;
W.guardian=field=>{
 const m=W.craft(),{box}=m;
 const base=(y,w,h,d,c)=>box(1010,y,1360,w,h,d,c,turn);
 const ivory=[.703,.701,.707,63],shadow=[.328,.32,.297,3];
 base(30.,16.299,2.168,20.885,C.path);
 base(32.156,10.969,.508,17.462,ivory);
 base(32.639,10.319,.306,16.921,shade(ivory,.911));
 base(32.88,9.992,2.096,16.579,shadow);
 for(let i=0;i<2;i++)for(let j=0;j<4;j++){
    const p=at(2.53*(2*i-1),32.933,-6.269+4.183*j);
    box(...p,5.022,2.008,4.139,shade(ivory,.884+.089*sin(i*1.586+j*2.331)),turn);
 }
 base(34.942,10.28,.213,16.968,shade(ivory,.868));
 base(35.14,10.44,.48,17.236,ivory);
 base(35.11,10.411,.094,17.106,C.bronze);
 base(32.758,10.378,.094,16.999,C.gold);
 dedication(m,field.n===513);
 const gear={},hound=husky(field.n===513,gear),coat=ruff(hound,field.n===513);
 return [rigged(hound,gear),rigged(coat),whiskers(field.n===513),...overlook(field,m),m.finish({key:'mosaic',bounds:[1010,32,1360,31]})];
};
})();
