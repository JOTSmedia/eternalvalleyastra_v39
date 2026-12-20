'use strict';
(() => {
const W=EV.world;
const {PI,sin,cos,pow,abs,min,max}=Math;
const {TAU,mix,clamp,span,shade,ray}=W;
const chalk=[.858,.821,.689,32],stone=[.756,.701,.575,32],deep=[.384,.358,.29,35],ochre=[.556,.407,.226,34],coral=[.619,.421,.314,34];
const limestone=[.617,.56,.453,35],silt=[.518,.472,.326,35];
const shelf={x:1050,y:-14.976,z:1600,angle:PI-.123,bounds:[1050,-9,1593,83]};
function slab(lite,seed){
 const m=W.craft(),noise=W.random(seed);
 const n=lite?12:21;
 const irregular=span(n,()=>noise()*.214+.844);
 let old;
 for(const [v,r,c] of [[-.864,.94,deep],[-.003,1.,silt],[.09,.991,limestone],[.454,.957,silt],[.51,1.041,limestone],[.581,.976,silt],[.612,0.,limestone]]){
    const first=m.count();
    for(let i=0;i<n;i++){
       const a=i*TAU/n;
       const shape=x=>Math.sign(x)*pow(abs(x),.587);
       const u=shape(sin(a)),w=shape(cos(a));
       const f=irregular[i]*r*(.976+.081*noise());
       const N=W.unit([u,v<.473?.069:v<.57?.718:14.,w]);
       m.vertex([f*u,v+(.136*noise()-.068)*r,.831*f*w],N,shade(c,.771+.361*noise()));
    }
    if(old!=null)m.bridge(old,first,n);
    old=first;
 }
 return m;
}
function shelfBed(field){
 const m=W.craft(),lite=field.n===513,random=W.random(9321),rnd=(a,b)=>a+(b-a)*random();
 const {bounds,x,y,z,angle}=shelf;
 const {p,box}=W.architecture(m).plane(x,y,z,angle);
 const clusters=[];
 W.memorialArch(m,shelf,.562,false,clusters);
 const steps=W.repeats(slab(lite,15438),bounds);
 const stones=W.repeats(W.marineRock(lite,7562),bounds);
 const tufts=W.repeats(W.grasses(lite),bounds);
 const beds=W.repeats(W.grasses(lite,932,[.617,.706,.227,34]),bounds);
 const fern=W.repeats(W.branch(lite,836,false,[.933,.689,.471,34]),bounds);
 const fine=W.random(539),pick=(a,b)=>a+fine()*(b-a);
 function fringe(pt,w,n){
    for(let j=0;j<n;j++){
       const phi=j*2.39+pick(-.29,.32);
       const reach=w*pick(.153,.926);
       const f=ray(pt,[sin(phi),-.09,cos(phi)],reach);
       const size=pick(.413,1.274)*min(w*1.29,1.21,-pt[1]*.496);
       const green=j%7!==0;
       (green?beds:fern).add(...f,phi,size,pick(.986,1.371));
       if(j%4===1)stones.add(...f,phi,size*.546,pick(.86,1.21));
    }
 }
 const algae=W.repeats(W.branch(lite,2621,true,ochre),bounds);
 const heads=W.repeats(W.branch(lite,3245,false,coral),bounds);
 const stela=W.repeats(W.tablet(),bounds);
 const add=(group,pt,w,k=rnd(.56,1.083))=>group.add(...pt,random()*TAU,w,k);
 const bed=(u,v,off=0)=>{
    const q=p(u,0,v);
    q[1]=field.height(q[0],q[2])+off;
    return q;
 };
 function patch(point,r,amount){
    for(let i=0;i<amount;i++){
       const a=i*2.414,d=r*rnd(.071,.923);
       const w=point[0]+cos(a)*d,t=point[2]+sin(a)*d;
       const q=[w,point[1]-.16*d,t];
       const size=rnd(.321,1.22)*min(1.25,r*.823);
       add(stones,q,size*.717);
       q[1]+=size*.367;
       add(i%4===1?algae:i%6===2?heads:tufts,q,size);
    }
 }
 for(const [q,r] of clusters){patch(q,r,6);fringe(q,r,5)}
 // Worn stone steps, partly buried where sand has built up on one side.
 for(let i=0;i<14;i++){
    const h=1.031-.175*i,v=2.121+1.093*i,u=-.149*i;
    const w=6.889+.142*i;
    box(u,h-1.631,v,w,1.63,1.138,shade(stone,.952+.071*random()));
    for(let j=0;j<3;j++){
       const width=w/3-.081;
       box(u+(j-1)*w/3,h-.124,v,width,.143+.072*random(),1.164,shade(chalk,.873+.132*random()));
    }
    for(const s of [-1,1]){
       const q=p(u+w*.513*s,h-.267,v);
       add(stones,q,rnd(.491,.821));
       fringe(q,1.23,lite?4:9);
       add(i%3===1?algae:tufts,ray(q,[0,1,0],.19),rnd(.496,1.142));
    }
 }
 for(const [u,d,w] of [[-6.41,10.943,.874],[4.324,11.44,1.196],[7.336,2.37,.886],[-5.653,4.479,.69],[12.139,1.846,.964],[-11.12,9.19,.798]]){
    const q=bed(u,d,.139);
    q[1]=max(y-.537,q[1]);
    add(steps,ray(q,[0,-1,0],.817*w),1.673*w,.972);
    stela.add(...q,angle+rnd(-.264,.129),w);
    for(const s of [-1,1])patch(ray(q,[s,.007,0],w*1.326),w,10);
 }
 // A band of overlapping sedimentary ledges, crumbled seaward edges
 // and finer deposits along the margin of the old path.
 for(let i=0;i<(lite?89:154);i++){
    const s=i%2?1:-1,v=rnd(-27.,39.);
    const u=s*rnd(11.37,42.)-min(5.317,.231*v);
    const reach=clamp((abs(u)-8.)/18.,.18,1.);
    const q=bed(u,v);
    if(q[1]>-3.)continue;
    const r=rnd(2.14,5.66),h=rnd(6.,13.1)*reach;
    for(let j=0;j<3;j++){
       const w=r*(1.-j*.134),pt=ray(q,[s*.123,.327,.047],h*j);
       pt[1]=min(-w*.993,pt[1]);
       steps.add(...pt,angle+rnd(-.382,.251),w,rnd(.51,.918));
       for(let k=0;k<4;k++){
          const a=k*TAU/4+.354*i;
          const focus=ray(pt,[.812*sin(a),.561,.706*cos(a)],w);
          add(stones,focus,rnd(.321,1.248));
          if(k<2&&pt[1]<-3.4)fringe(focus,min(w*.579,2.76),lite?5:9);
          add(random()<.717?tufts:heads,focus,rnd(.51,1.717));
       }
    }
 }
 for(let i=0;i<(lite?466:926);i++){
    const d=rnd(-6.,32.331),u=rnd(-24.,20.421)-d*.163;
    const q=bed(u,d,-.112);
    const side=Math.abs(u+d*.171);
    const r=rnd(.097,.641);
    if(q[1]>-2.9)continue;
    if(i%2===0)add(stones,q,side>4?r*1.561:r*.347);
    if(side<4.42)continue;
    if(i%5===2)add(i%4===0?heads:algae,q,r*1.633);
    else add(tufts,q,rnd(.71,2.121));
 }
 for(const s of [-1,1])for(let j=0;j<9;j++){
    const q=bed(s*rnd(8.8,11.961)-4.13,rnd(13.26,24.1));
    const w=rnd(1.3,3.21);
    add(steps,q,w,.853);
    fringe(ray(q,[0,1,0],.527*w),w*.843,lite?8:19);
    patch(ray(q,[0,1,0],.573*w),w*.941,8);
 }
 const result=[m.finish({key:'mosaic',bounds}),...[steps,stones,tufts,algae,heads,stela,beds,fern].map(group=>({...group.finish(),cluster:true}))];
 return result.map(p=>({...p,range:131,subsea:0}));
}
function life(field){
 const {bounds}=shelf;
 const turtle=W.shoal(W.turtle(),bounds,true),fish=W.shoal(W.fish(false,true),bounds);
 const rnd=W.random(3829),range=(a,b)=>a+rnd()*(b-a);
 turtle.add(1061.143,-5.873,1601.417,5.462,3.221,1.881,.153,1.446,0);
 // Stagger the feeding shoals on opposite sides of the staircase.
 for(const [i,position] of [[1046.2,-10.943,1585.6],[1061.701,-8.535,1593.371],
     [1040.436,-7.83,1602.772],[1066.233,-5.846,1611.17]].entries()){
    const side=i%2?1:-1;
    fish.school({seed:28863+i,position,axes:[4.836,3.081],angle:.432*i,
       speed:side*(.212+i*.013),phase:rnd()*TAU,kind:5,n:field.n===513?29:46,
       length:.655,spread:[1.027,.254,2.122]});
 }
 return [turtle.finish(),fish.finish()].map(p=>({...p,subsea:0}));
}

// The ray's disc is one closed skin from wing tip to wing tip. The
// leading edge rolls under the projecting snout. Local +Z is forward.
function eagleRay(lite){
 const m=W.craft(),n=lite?20:34,slices=lite?46:74;
 const ink=[.045,.071,.107,17],black=[.016,.023,.026,8],cream=[.896,.844,.717,17];
 const back=[.109,.162,.214,16],gold=[.726,.59,.218,9];
 const bell=(x,w)=>Math.exp(-x*x/(w*w));
 function skin(x,a){
    const r=Math.abs(x),core=bell(r,.197),beak=bell(r,.104);
    if(r===1)return [x,-.024,-.077];
    const edge=Math.sqrt(max(0,1-r*r));
    const front=.348-.421*r+.183*beak+.084*r*edge;
    const rear=-.319+.238*r+.093*r*(1-r)-.121*bell(r,.161);
    const k=cos(a)*.5+.5;
    const thick=(.041+.103*core)*(.777+.361*k)*(.031+.969*edge);
    const y=thick*sin(a)+.021*core+.027*edge*edge-.024-.036*beak*k**7;
    return [x,y,mix(rear,front,k)];
 }
 let prev;
 for(let i=0;i<=slices;i++){
    const u=i/slices*2-1;
    const x=u*(.43+.57*u*u),first=m.count();
    for(let j=0;j<n;j++){
       const a=TAU*j/n;
       const width=W.sub(skin(min(1,x+.0008),a),skin(max(-1,x-.0008),a));
       const arc=W.sub(skin(x,a+.004),skin(x,a-.004));
       const norm=i===0?[-1,0,0]:i===slices?[1,0,0]:W.unit(W.cross(width,arc));
       m.vertex(skin(x,a),norm,back);
    }
    if(i)m.bridge(prev,first,n);
    prev=first;
 }
 const count=lite?10:17;
 // Soft overhanging lip, chin and underside of the shovel nose.
 m.ball(0,-.027,.45,.092,.038,.105,cream,count,8);
 m.ball(0,.008,.492,.087,.028,.073,ink,count,8);
 m.tube(span(11,t=>[(t-.5)*.146,-.064+.014*(t-.5)**2,.422+.041*(t-.5)**2]),.0042,black,5);
 for(const s of [-1,1]){
    m.ball(.091*s,.092,.288,.047,.031,.059,ink,count,8);
    m.ball(.107*s,.106,.304,.023,.021,.024,gold,count,7);
    m.ball(.118*s,.113,.313,.016,.013,.019,black,10,6);
    m.ball(.12*s,.121,.322,.005,.004,.006,cream,6,4);
    m.ball(.089*s,.123,.222,.021,.007,.042,black,11,6);
    for(let k=0;k<5;k++){
       const z=.278-.032*k;
       m.tube(span(7,t=>[s*(.057+.088*t),-.099+.048*t+.008*(t-.47)**2,z-.018*sin(t*PI)]),
         .0028,[.214,.239,.247,17],4);
    }
    m.ball(.081*s,-.019,-.34,.058,.025,.109,ink,count,6);
 }
 // Small median dorsal fin followed by the flexible whip.
 for(const s of [-1,1]){
    m.tri([0,.071,-.301],[s*.013,.139,-.432],[0,.048,-.467],ink);
 }
 m.tube(span(41,t=>[.022*t*sin(5.1*t),.013-.08*t+.024*t*sin(5.7*t),-.374-1.612*t]),
        t=>.0048+.022*(1-t)**5+.006*(1-t),ink,8,true);
 return m;
}
const sandLane=[1184,-9,1646,131];
const raysByField=new WeakMap();
function rays(field){
 let group=raysByField.get(field);
 if(group)return group;
 const pod=W.shoal(eagleRay(field.n===513),sandLane,2);
 // Staggered depth and separate feeding arcs. Every stroke is evaluated
 // from world time so a paused visit keeps the same wing position.
 pod.add(1184,-7.88,1656.57,14.27,7.81,.831,.128,1.418,7,-.028);
 pod.add(1184,-5.036,1656.21,10.734,5.652,1.611,.118,1.161,7,.067);
 pod.add(1184,-10.67,1658.786,16.71,8.117,.096,.121,1.066,7,-.109);
 group={...pod.finish(),species:'rays',subsea:0};
 raysByField.set(field,group);
 return group;
}
// Orient each soft seabed shadow with the same track used for the
// animated body. The renderer owns the buffer. No readback is needed.
W.rayShadows=(field,time,out)=>{
 const pod=raysByField.get(field);
 if(!pod){out[3]=0;return}
 for(let i=0;i<pod.tracks.length;i++){
    const v=W.swimPose(pod.tracks[i],time),j=i*8;
    out[j]=v.x;out[j+1]=v.y;out[j+2]=v.z;out[j+3]=v.size;
    out[j+4]=v.dx;out[j+5]=v.dz;out[j+6]=1.-.146*Math.abs(sin(v.beat)*v.drive);
 }
};
W.rayEncounter=(field,time,aspect)=>{
 const track=rays(field).tracks[0],v=W.swimPose(track,time);
 const [x,,z,rx,,,,,rz]=track.d;
 const narrow=clamp((1.19-aspect)*1.43,0,1);
 // A slightly elevated view keeps the dark back, spots and wing strokes
 // visible. Follow the broad orbit instead of every kick and head turn.
 const yaw=Math.atan2((v.x-x)/rx,(v.z-z)/rz)-.715;
 const reach=(3.122+1.891*narrow)*clamp(.46/aspect,1.,1.282);
 const high=1.681+.473*narrow;
 return {x:v.x+sin(yaw)*reach,z:v.z+cos(yaw)*reach,y:v.y+high,yaw,pitch:Math.atan2(high,reach)};
};

// Scattered outcrops flank the sand crossing. Keep a clear, shallow
// feeding ground around the ray patrol and leave two sand lanes open.
W.sandChannel=field=>{
 const lite=field.n===513,rnd=W.random(798635),range=(a,b)=>mix(a,b,rnd());
 const mixin=mesh=>W.repeats(mesh,sandLane);
 const stone=mixin(W.marineRock(lite,8493,[.357,.306,.257,35]));
 const pale=mixin(W.marineRock(lite,3283,[.648,.573,.461,35]));
 const meadow=mixin(W.grasses(lite,892,[.381,.598,.284,34]));
 const coral=mixin(W.mushroom(lite,427)),fans=mixin(W.seaFan(lite));
 const place=(k,x,y,z,size)=>k.add(x,y,z,TAU*rnd(),size,range(.71,1.18));
 // Large rock centers and crown widths. Re-sample the real bottom for
 // every piece rather than hanging a group at the mean terrain height.
 for(const [x,z,w] of [[1116,1619,2.83],[1126,1651,3.78],[1148,1629,4.31],
    [1151,1661,2.61],[1165,1621,4.686],[1196,1620,3.62],[1213,1664,3.23],
    [1228,1653,5.29],[1241,1628,4.131],[1254,1663,6.021],[1267,1616,5.817]]){
    const a=TAU*rnd(),sa=sin(a),ca=cos(a);
    for(let j=0;j<(lite?22:34);j++){
       const h=2.39996*j,u=j?cos(h)*w*Math.sqrt(j)*.598:0,v=j?sin(h)*w*Math.sqrt(j)*.298:0;
       const X=x+ca*u-sa*v,Z=z+sa*u+ca*v;
       const bed=field.height(X,Z);
       const r=j?w*range(.092,.631)/(1+.061*j):w;
       const Y=bed-r*.141;
       place(j%7===2?pale:stone,X,Y,Z,r);
       if(j<5){
          const angle=TAU*rnd();
          const size=min(1.479,r*.528);
          const k=j%2?fans:coral;
          place(k,X,Y+r*.88,Z,size);
          if(r>1.16)place(meadow,X+r*.46*sin(angle),Y+r*.668,Z+r*.39*cos(angle),1.381);
       }
    }
 }
 // Curving strands of grass with broken margins and limestone gravel.
 // Vary the random sequence independently of the number of rock details.
 const seed=W.random(172425),pick=(a,b)=>mix(a,b,seed());
 for(let j=0;j<29;j++){
    const x=1110+pick(0,153),z=pick(1617,1672);
    const radius=pick(2.4,8.311),size=pick(.568,1.252);
    for(let i=0;i<(lite?19:39);i++){
       const u=seed()*2-1,v=seed()*2-1;
       const X=x+radius*u,Z=z+.316*radius*(v+sin(u*3.825));
       const Y=field.height(X,Z);
       const fade=1-.363*u*u-.17*v*v;
       place(i%8?meadow:pale,X,Y-.08,Z,size*fade*pick(.46,1.24)*(i%8?1:.467));
    }
 }
 const fish=W.shoal(W.fish(false,true),sandLane);
 for(const [i,[x,y,z]] of [[1129,-6.86,1647.965],[1153,-6.21,1629.3],[1217,-6.57,1648.57],
   [1238,-5.451,1659.13],[1254.2,-8.35,1632.31]].entries()){
    fish.school({seed:4126+i,position:[x,y,z],axes:[5.65,2.606],angle:.312*i,phase:i*2.433,
        speed:i%2?.231:-.196,n:lite?24:42,kind:i===2?6:[0,1,5],length:.643,spread:[.827,.17,1.917]});
 }
 return [rays(field),{...fish.finish(),subsea:0},...[stone,pale,meadow,coral,fans].map(k=>({...k.finish(),subsea:0,cluster:true,range:187}))];
};
W.shelf=field=>[...shelfBed(field),...life(field)];
})();
