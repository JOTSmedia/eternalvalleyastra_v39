'use strict';
(() => {
const W=EV.world;
const {sin,cos,PI,max,min,pow,abs}=Math;
const {TAU,mix,clamp,span,shade,unit,ray}=W;
const limestone=[.819,.798,.633,32],ledge=[.667,.609,.457,32],ivory=[.953,.911,.793,32],ochre=[.649,.531,.223,32];
const reed=[.417,.528,.132,41],olive=[.448,.474,.157,41],stalk=[.314,.347,.122,41];
const pad=[.479,.557,.164,39],green=[.302,.428,.088,39],vein=[.772,.794,.266,39];
const pink=[1.,.496,.612,40],blush=[1.062,.844,.889,40],cream=[1.04,1.01,.986,40],saffron=[1.,.631,.173,40];
const moss=[.424,.409,.218,38],rock=[.411,.387,.272,38],granite=[.467,.437,.362,38];
function leaf(lite,seed){
 const rnd=W.random(seed),m=W.craft();
 const n=lite?21:39;
 const tilt=rnd()*.034-.019,shear=.782+.207*rnd();
 const p=(a,r)=>[r*sin(a),.018*r*r+tilt*r*sin(a)+r*r*.019*cos(7.*a),shear*r*cos(a)];
 const phase=TAU*rnd();
 const q=(t,r)=>p(mix(.194,TAU-.194,t)+phase,r*(1+.03*sin(t*27.)+.016*cos(t*103.7)));
 for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n;
    const col=i%4===0?shade(pad,.89):pad;
    m.tri([0,0,0],q(a,.67),q(b,.67),col);
    const under=t=>ray(q(t,1),[0,-1,0],.066);
    m.tri([0,-.097,0],under(a),under(b),green);
    m.quad(under(a),q(a,1),q(b,1),under(b),shade(green,.871));
    m.quad(q(a,.67),q(a,1),q(b,1),q(b,.67),shade(col,.836));
    const A=q(a,1),B=q(b,1);
    m.quad(A,ray(A,[0,1,0],.021),ray(B,[0,1,0],.021),B,green);
    if(i%3===1){
       m.rod([0,-.011,0],q(a,.853),.016,vein,4,.0029);
       const veinPoint=(at,radius)=>ray(q(at,radius),[0,-1,0],.099-.034*radius);
       m.rod([0,-.099,0],veinPoint(a,.94),.017,shade(vein,.859),4,.004);
       if(!lite)for(const dir of [-1,1]){
          m.rod(veinPoint(a,.411),veinPoint(a+dir*.031,.766),.009,shade(vein,.773),4,.002);
       }
    }
 }
 return m;
}
function flower(lite){
 const rnd=W.random(9102);
 const m=W.craft();
 for(let layer=0;layer<4;layer++){
    const n=(lite?10:14)-layer;
    const launch=.243+.221*layer;
    const length=.475-.063*layer;
    for(let i=0;i<n;i++){
       const a=i*TAU/n+.476*layer;
       const rise=launch+rnd()*.133;
       function point(f,edge){
          const along=f*length;
          const w=pow(max(0,sin(f*PI)),.786)*.089*edge;
          const r=.023+along*cos(rise);
          const h=.015*layer+along*(sin(rise)+.438*f*f)+.276*abs(w);
          return [r*sin(a)+w*cos(a),h,r*cos(a)-w*sin(a)];
       }
       for(let j=0;j<5;j++){
          const b=j/5,f=(j+1)/5;
          const tint=j<2?(layer>1?blush:pink):j<3?blush:cream;
          for(const s of [-1,1])m.quad(point(b,0),point(f,0),point(f,s),point(b,s),shade(tint,.836+.202*rnd()));
       }
    }
 }
 m.ball(0,.149,0,.093,.101,.093,saffron,9);
 for(let i=0;i<(lite?9:19);i++){
    const a=i*2.39996;
    m.rod([.047*sin(a),.14,.047*cos(a)],[.124*sin(a),.237+.041*sin(17.*a),.124*cos(a)],.008,saffron,5,.016);
 }
 return m;
}
function ribbon(lite,seed){
 const m=W.craft(),rnd=W.random(seed);
 for(let j=0;j<(lite?9:17);j++){
    const h=.537+.631*rnd(),a=j*2.398,reach=.109+.743*rnd(),wave=.037+.086*rnd();
    const point=(t,u)=>{
       const offset=.086+h*t*t*reach;
       const w=.108*pow(max(.001,sin(t*PI)),.658)*u;
       const d=offset+.147*abs(w);
       return [sin(a)*d+cos(a)*w+wave*sin(5.76*t),h*t*(1.-.409*reach*t)+.094*abs(w)-.071,cos(a)*d-sin(a)*w];
    };
    for(let k=0;k<7;k++){
       const s=k/7,f=(k+1)/7;
       const c=shade(j%3?reed:olive,.371+.724*s+.164*rnd());
       for(const edge of [-1,1])m.quad(point(s,0),point(f,0),point(f,edge),point(s,edge),c);
       if(!lite&&j%3===1)m.rod(point(s,0),point(f,0),.008,vein,4);
    }
 }
 return m;
}
// Long, folded leaves rise from the gravel rather than radiating from
// a spherical crown. The twist makes their edges flash in the current.
function eelgrass(lite,seed,red){
 const m=W.craft(),rnd=W.random(seed);
 const olive=[.496,.646,.108,41],fern=[.189,.523,.164,41];
 const garnet=[.659,.204,.088,41],copper=[.845,.431,.116,41];
 const blades=lite?10:18,n=lite?9:16;
 for(let j=0;j<blades;j++){
    const a=j*2.399963,reach=.121+.571*rnd(),h=.619+.643*rnd();
    const side=.037+.068*rnd(),twist=2.9*rnd()-.47,bend=rnd()*.227;
    const base=red?(rnd()<.6?garnet:copper):(rnd()<.5?olive:fern);
    const at=(t,s)=>{
       const angle=a+twist*t+.32*sin(6.73*t+a);
       const w=side*s*pow(max(.00001,sin(.512+2.628*t)),.5);
       const r=reach*(.148+.883*t*t)+.14*abs(w);
       return [sin(a)*r+w*cos(angle)+.089*sin(6.57*t+a)*t+.216*t*t,
         h*1.287*t-reach*.314*t*t*t-.071+.254*abs(w),cos(a)*r-w*sin(angle)+bend*t*sin(6.12*t)];
    };
    for(let i=0;i<n;i++){
       const t=i/n,u=(i+1)/n;
       for(const s of [-1,1]){
          const sun=.319+.78*pow(t,.633)+.084*rnd()+s*.079;
          m.quad(at(t,0),at(u,0),at(u,s),at(t,s),shade(base,sun));
       }
    }
 }
 return m;
}
// Low uninscribed plinths frame the swim. These are aquascaping,
// separate from the price and occupancy records in the plot catalog.
function pedestal(){
 const m=W.craft(),{box,rod}=m;
 box(0,-.771,0,2.331,1.191,2.331,ledge);
 for(const [h,w,t,c] of [[.417,2.331,.129,ivory],[.534,2.127,.211,limestone],[.717,1.981,.14,ledge],
    [.841,1.821,.121,ivory],[.958,1.694,1.377,limestone],[2.322,1.829,.093,ivory],
    [2.404,1.993,.091,ledge],[2.483,2.166,.141,limestone],[2.612,2.129,.054,ivory]]){
    box(0,h,0,w,t,w,c);
 }
 for(let i=0;i<4;i++){
    const a=i*PI*.5;
    const {p,box}=W.architecture(m).plane(0,0,0,a);
    for(const s of [-1,1]){
       box(.721*s,1.049,.863,.112,1.196,.108,ivory);
       rod(p(.594*s,1.101,.865),p(.594*s,2.16,.865),.043,ledge,6);
       box(0,s>0?1.056:2.087,.858,1.117,.104,.063,ledge);
    }
    m.tube(span(27,f=>p(.319*sin(TAU*f),1.61+.362*cos(TAU*f),.861)),.056,ivory,6);
    for(let j=0;j<6;j++){
       const q=j*TAU/6;
       m.ball(...p(.134*sin(q),1.612+.146*cos(q),.871),.067,.063,.066,ochre,6);
    }
 }
 return m;
}

const bounds=[653,61,144,77];
function location(u,y,d){
 return [634.196+.447214*u+.894427*d,y,152.917+.894427*u-.447214*d];
}
function shallows(field){
 const lite=field.n===513,random=W.random(88162),r=(a,b)=>a+(b-a)*random();
 const m=W.craft(),plain=W.repeats(pedestal(),bounds);
 const clumps=[W.marineRock(lite,819,moss),W.marineRock(lite,8324,rock),W.marineRock(lite,379,granite),
      W.grasses(lite,814,reed),ribbon(lite,54),ribbon(lite,1976)].map(q=>W.repeats(q,bounds));
 const bloom=W.repeats(flower(lite),bounds);
 const pads=[6224,2634].map(seed=>W.repeats(leaf(lite,seed),bounds));
 const root=(u,d,offset=0)=>{
    const q=location(u,0,d);
    q[1]=field.height(q[0],q[2])+offset;
    return q;
 };
 const scatter=(i,q,w,l=r(.773,1.261))=>clumps[i].add(...q,TAU*random(),w,l);
 const fromSwim=q=>q[2]-152.917+.08672*(q[0]-634.196);
 const fern=(q,k)=>{
   // Keep tall fronds outside the aisle used by the larger fish.
   const cross=.447214*(q[0]-634.196)+.894427*(q[2]-152.917);
   const lane=(abs(cross)<3.3||q[0]>655&&abs(fromSwim(q))<3)&&q[1]>58.51&&q[1]<60.9;
   scatter(3+(3*random()|0),q,lane?Math.min(k,.954):k);
 };
 function colony(q,count,w,flowers){
    // Make room for the straight swim from the koi eye to the Water
    // Lily Garden. Move each drift together, keeping pads over roots and
    // leaving the seeded variation and distant planting undisturbed.
    const side=fromSwim(q);
    const lane=2.38+1.94*w;
    if(q[0]>638&&abs(side)<lane){
       q[2]+=(q[0]>656&&side<0?-lane:lane)-side;
    }
    for(let i=0;i<count;i++){
       const a=i*2.3999,dx=r(.27,1.94)*w;
       const top=ray(q,[sin(a),0,cos(a)],dx);
       const open=flowers&&i%5===0;
       top[1]=64+(open?r(.023,.092):r(-.013,-.002));
       // Keep the sequence of placements stable when thinning the canopy.
       if(!open&&i%3===2){r(.312,.691);continue}
       const base=ray(q,[cos(a),0,-sin(a)],dx*.206);
       // Keep stems out of the carved stone. Exterior shoots grow from
       // beyond the plinth while their leaves reach back over the ledge.
       const flank=Math.sign(q[2]-152.917+(q[0]-634.196)*.5);
       const along=.894427*(q[0]-634.196)-.447214*(q[2]-152.917);
       const across=.447214*(q[0]-634.196)+.894427*(q[2]-152.917);
       const shift=(delta,p)=>{
          p[0]+=.447214*flank*delta;
          p[2]+=.894427*flank*delta;
       };
       if(Math.abs(along-7.6)<2.15&&Math.abs(Math.abs(across)-5.42)<2.4){
          shift(2.25,base);shift(1.86,top);
       }
       base[1]=field.height(base[0],base[2])-.074;
       const path=span(15,t=>{
          const b=sin(PI*t),q=.414*a+1.733*t;
          const drift=W.lerp(base,top,t*t*(1.262-.262*t));
          return ray(drift,[.606*cos(q)+.371,.017,.711*sin(q)-.169],b*.85);
       });
       m.tube(path,t=>(open?.02:.014)*(.68+.584*(1.-t)+.741*pow(t,11)),shade(stalk,1.06+.284*cos(14.71*a)),6);
       if(open){
          bloom.add(...top,a,r(.654,1.074),r(.924,1.129));
          pads[i%2].add(top[0],63.991,top[2],a,.481*w,.941);
       }else pads[i%3].add(...top,a,r(.371,.787)*w,r(.728,1.196));
    }
 }
 for(const side of [-1,1]){
    for(const [u,d,size] of [[5.424,7.597,1.027],[9.336,14.443,.946],[11.91,23.527,.877],[23.15,36.6,.744]]){
       const point=root(u*side,d+.294*side,.273);
       plain.add(...point,-1.106-.117*side,size,.923);
       for(let j=0;j<22;j++){
          const a=j*2.399,offset=size*r(1.321,2.474);
          const pt=ray(point,[sin(a),-.064,cos(a)],offset);
          const k=r(.123,.92);
          scatter(j%3,pt,k);
          fern(ray(pt,[0,1,0],k*.58),r(.298,.972));
       }
       for(let j=0;j<6;j++){
          const a=j*2.399;
          const pt=ray(point,[sin(a),2.641,cos(a)],size);
          fern(pt,r(.321,.671));
          const reach=r(.477,1.712);
          for(let k=0;k<10;k++){
             const base=ray(pt,[.033*sin(a),-.094,.034*cos(a)],reach*k);
             base[0]+=.114*sin(k*1.731);
             scatter(4+(k%2),base,r(.123,.323));
          }
       }
    }
    for(let j=0;j<(lite?12:22);j++){
       const d=j<4?[4.931,6.976,9.427,13.71][j]:r(-14.5,46.);
       const u=side*(j<4?[4.574,5.012,5.876,7.843][j]:r(7.891,25.4));
       colony(root(u,d,.066),j<4?13:7,r(.762,1.233),j%4!==3);
    }
    // Stepping drifts of moraine and fresh green rosettes.
    for(let i=0;i<(lite?101:182);i++){
       const d=r(-7.238,39.721);
       const u=side*(r(5.747,18.361)+2.721*sin(.148*d+.294));
       const pt=root(u,d,-.164),w=min(r(1.174,3.317),abs(u)*.284);
       scatter(i%3,pt,w);
       for(let j=0;j<3;j++){
          const a=j*2.4+i,leaf=ray(pt,[.561*cos(a),.729,.427*sin(a)],w);
          fern(leaf,r(.439,1.263)*min(1.5,w));
       }
    }
 }
 for(let i=0;i<(lite?757:1942);i++){
    const u=r(-11.776,11.446),d=r(-7.616,33.432);
    const pt=root(u,d,-.059);
    const w=r(.127,.842)*clamp(abs(u)*.306+.547,.479,1.713);
    if(abs(u)<3&&d<8.57){scatter(i%3,pt,w*(d>4.61?.966:.583));continue}
    scatter(i%3,pt,w);
    if(i%3===1)fern(ray(pt,[0,1,0],w*.681),r(.63,1.473));
 }
 for(let j=0;j<12;j++){
    const d=r(9.88,23.97),u=r(-4.116,4.721);
    // Keep the taller tufts along the banks of the deep return lane.
    const edge=clamp((d-15.7)/2,0,1);
    const pt=root(u+(u>=0?1:-1)*4.516*edge,d,.318);
    scatter(j%3,pt,1.423);
    for(let k=0;k<7;k++){
       const a=k*2.4;
       fern(ray(pt,[sin(a)*.743,.884,cos(a)*.761],1.054),r(.76,1.942));
    }
 }
 // Small fans either side of the channel leave an open path for the
 // nearest carp. Keep the seed independent of the stone placements.
 const fans=[false,true].map((red,i)=>W.repeats(eelgrass(lite,181+i,red),bounds));
 const jitter=W.random(14791);
 for(const side of [-1,1]){
    for(const [u,d,h] of [[2.71,4.06,1.831],[3.276,5.45,1.862],[3.49,6.95,1.388],
       [2.67,7.84,1.018],[2.411,10.811,1.391],[4.154,11.736,1.794],[5.849,12.779,2.18],
       [4.716,16.873,1.716],[6.138,20.581,1.967],[7.189,24.801,1.637]]){
       const pos=d+side*.266;
       for(let j=0;j<(lite?4:8);j++){
          const a=j*2.3999,offset=.31+jitter()*.77;
          const k=h*(j===0?1:.28+.517*jitter());
          const p=root(side*(u+sin(a)*offset),pos+cos(a)*offset,j===0?0:.31);
          fans[j===2||j===5?1:0].add(...p,TAU*jitter(),k,.768+.682*jitter());
       }
    }
 }
 const stone=[plain.finish(),...[...clumps,...fans].map(q=>({...q.finish(),cluster:true}))];
 const pond=[m.finish({key:'mosaic',bounds}),...pads.map(q=>q.finish()),bloom.finish()];
 return [...stone.map(q=>({...q,subsea:64,range:141})),...pond.map(q=>({...q,range:326}))];
}
function koi(field){
 const near=W.shoal(W.carp(true),bounds),far=W.shoal(W.carp(false),bounds);
 const rnd=W.random(9654),r=(a,b)=>a+rnd()*(b-a);
 const add=(u,y,d,rx,rz,phase,speed,k,kind=3)=>{
    near.add(...location(u,y,d),rx,rz,phase,speed,k,kind,-1.108);
 };
 add(-2.366,60.817,4.618,1.112,1.086,1.347,.378,1.114);
 add(-1.691,61.446,7.771,1.314,1.931,1.395,-.284,1.244);
 add(-.054,60.577,7.941,1.976,1.736,1.414,.272,1.317,4);
 add(2.331,61.436,6.976,1.146,1.986,4.743,.272,1.037);
 add(1.698,62.133,9.771,1.794,2.873,1.036,-.223,1.143);
 add(-1.413,62.728,11.266,1.618,2.381,1.726,.226,1.279);
 add(-.829,61.057,13.313,2.086,2.433,.382,-.24,1.148,4);
 add(2.144,62.982,12.164,1.127,2.421,4.14,.187,.937);
 // Two low passes in front of the plinths and two higher return
 // lanes. Stagger both the depth and the stroke phase at crossings.
 add(.814,60.933,3.817,1.418,1.061,3.267,.331,1.064);
 add(-.141,60.129,5.538,1.971,1.164,5.176,-.283,1.031,4);
 add(.867,62.461,6.382,1.886,1.402,1.061,.264,.916);
 add(-2.347,62.537,7.273,1.122,.993,1.209,-.28,.841,4);
 // Small families take the long water behind the individual koi.
 // Offset their return lanes in depth to leave the pool open through
 // the middle. Water lilies and the stone plinths flank this corridor.
 for(const [j,[u,y,d,phase]] of [
    [.264,60.896,20.493,1.321],[.137,62.726,18.887,4.062],
    [-.323,62.553,26.241,1.478],[.874,60.978,28.547,4.691],
    [.426,62.591,35.465,2.035]
 ].entries()){
    far.school({seed:16713+j,position:location(u,y,d),axes:[3.046,2.043],phase,
       speed:j%2?.221:-.167,kind:[3,3,4],length:.916,n:field.n===513?5:8,
       angle:-1.108,spread:[1.281,.235,.683]});
 }
 return [near.finish(),far.finish()].map(q=>({...q,range:152,subsea:64}));
}
Object.assign(W,{ribbon});
W.waterGrass=eelgrass;
W.shallows=field=>[...shallows(field),...koi(field),...W.strand(field)];
})();
