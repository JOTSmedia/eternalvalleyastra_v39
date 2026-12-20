'use strict';
(() => {
const W=EV.world;
const {cos,sin,abs,PI,max,min,atan2,hypot}=Math;
const {shade,palette:P,TAU}=W;
const {iron,bronze,white,stone,grey,slate,cedar,gilt,lime,jade,gold}=P;
const walnut=[.394,.208,.124,25],oak=[.657,.435,.277,5],cedarTrim=[.697,.209,.117,25];
const rail=[.51,.223,.129,25],copper=[.62,.42,.234,1],mortar=[.52,.519,.472,3];
const curves={};
function trail(key){
 if(curves[key])return curves[key];
 const road=W.pavement(EV.walks[key]);
 if(key==='ascent'||key==='wash'){
    // At this fork both trails used to overlap at different heights.
    // Roll the two surfaces into one level landing with a gradual grade.
    const fork=key==='ascent'?road.road[22*16].s:0;
    const y=EV.walks.ascent[22][1];
    const points=road.road.map(p=>{
       const k=W.clamp((abs(p.s-fork)-8.35)/21,0,1);
       return [p.x,W.mix(y,p.y,k*k*(3-2*k)),p.z];
    });
    return curves[key]=W.pavement(points,1);
 }
 return curves[key]=road;
}
function angle({sample},s){
 const a=sample(s-.71),b=sample(s+.71);
 return atan2(b[0]-a[0],b[2]-a[2]);
}
// Use the public lakeside path to cross the outflow once. The short
// lookout is part of this boardwalk, distinct from the river's stone arch.
function pile(){
 const m=W.craft();
 m.lathe(0,-13.311,0,[[0,.674],[10.231,.637],[10.779,.59],[12.791,.423],[12.844,.583],[12.945,.563],[13.015,.548]],mortar,10);
 m.box(0,-.392,0,1.128,.187,1.183,walnut);
 for(const s of [-1,1])m.rod([0,-2.167,0],[s*1.974,-.339,0],.187,walnut,6);
 return m;
}
function post(){
 const m=W.craft();
 m.box(0,-.18,0,.212,1.738,.212,rail);
 m.box(0,.051,0,.331,.318,.331,copper);
 m.box(0,1.349,0,.263,.176,.263,bronze);
 m.lathe(0,1.51,0,[[0,.194],[.17,.08],[.23,.119],[.282,0]],gilt,8);
 return m;
}
function bench(){
 const m=W.craft(),dark=[.259,.194,.139,5];
 for(const q of [-1,1]){
   const x=q*.936;
   for(const z of [-.252,.252])m.box(x,-.16,z,.154,.644,.162,iron);
   m.box(x,.322,0,.163,.129,.694,bronze);
   m.rod([x,.211,-.282],[x,.971,-.411],.076,iron,7);
   m.tube([[x,.36,-.29],[x,.674,-.169],[x,.676,.23],[x,.419,.279]],.042,bronze,6);
 }
 for(let i=0;i<4;i++)m.box(0,.427,.248-.165*i,2.312,.087,.143,shade(oak,i*.053+.732));
 for(let i=0;i<3;i++)m.box(0,.563+i*.142,-.274-.028*i,2.312,.112,.068,i===1?oak:dark);
 return m;
}
// Small tiled belvedere. The roof layers curve up at the four corners.
// Space below the trusses is kept open to both banks.
function belvedere(m,frame,lite){
 const {p,box}=frame;
 const columns=[-4.712,4.712];
 const tile=[.122,.195,.186,6];
 const goldRim=[.768,.563,.327,1];
 for(const q of columns){
    for(const u of columns){
       const [x,y,z]=p(q,-.312,u);
       m.lathe(x,y,z,[[0,.561],[.738,.581],[.817,.448,bronze],[.96,.342],[5.031,.277],[5.21,.457,copper],[5.827,.671]],rail,12);
       for(let j=0;j<3;j++){
          const w=.741+j*.493,h=5.11+.322*j;
          box(q,h,u,w,.295,.643,j===2?walnut:cedarTrim);
          box(q,h+.047,u,.611,.282,w,walnut);
          box(q,h+.261,u,w,.066,.683,goldRim);
       }
       m.rod(p(q,6.046,u*.446),p(q,4.352,u),.155,rail,8);
       m.rod(p(q*.446,6.046,u),p(q,4.352,u),.155,rail,8);
       const lamp=(y)=>p(q*.877,y,u*1.098);
       m.rod(lamp(6.16),lamp(5.061),.025,iron,5);
       m.ball(...lamp(4.671),.366,.586,.366,[1.,.486,.174,9],12,7);
       for(const v of [4.147,5.157])m.disc(...lamp(v),.251,.097,bronze,9);
       m.rod(lamp(4.177),lamp(3.734),.069,cedarTrim,7);
    }
    for(const [y,b,h,c] of [[6.021,.624,.293,rail],[6.302,.711,.077,copper],[6.376,.731,.311,walnut]]){
       box(0,y,q,11.672,h,b,c);box(q,y,0,b,h,11.672,c);
    }
 }
 for(let side=0;side<4;side++){
    const a=PI*.5*side,si=sin(a),co=cos(a);
    const at=(f,u,h=0)=>{
       const r=6.991-6.563*f;
       const y=6.041+f*.627+f*f*3.187+.824*Math.pow(abs(u),4)*(1.-f)+h;
       return p((co*u+si)*r,y,(co-si*u)*r);
    };
    for(let j=0;j<16;j++){
       const u=j*.125-1,t=u+.125;
       for(let k=0;k<9;k++){
         const f=k/9,g=(k+1)/9;
         m.quad(at(f,u),at(f,t),at(g,t),at(g,u),k%3?tile:shade(tile,.841));
         if(!lite)m.quad(at(f,u,-.211),at(g,u,-.211),at(g,t,-.211),at(f,t,-.211),walnut);
       }
       if(!lite||j%2===0)m.tube(W.span(9,v=>at(v,u,.035)),.066,slate,5);
    }
    m.tube(W.span(28,v=>at(0,v*2-1)),.137,tile,8);
    m.tube(W.span(28,v=>at(0,v*2-1,-.159)),.067,gilt,6);
    m.tube(W.span(12,v=>at(v,-1,.094)),.149,jade,9);
    m.ball(...at(0,-1,.158),.174,.249,.174,copper,8,6);
 }
 m.lathe(...p(0,9.662),[[0,.743],[.213,.618],[.376,.462],[.423,.737,gilt],[.517,.394],[.714,.164,gold],[1.276,.277],[1.729,.037]],bronze,12);
}
function boardwalk(field,route,first,last){
 const lite=field.n===513,{sample}=route,m=W.craft(),random=W.random(39942);
 const start=route.road[first].s,end=route.road[last].s,center=route.road[244].s;
 const {box,quad,rod}=m;
 const anchor=sample(center),bounds=[...anchor,65];
 const {plane}=W.architecture(m),frame=plane(...anchor,angle(route,center));
 const piers=W.repeats(pile(),bounds),posts=W.repeats(post(),bounds),seats=W.repeats(bench(),bounds);
 const lamps=W.repeats(W.stoneLight(),bounds);
 const radius=s=>3.657+3.771*(.5+.5*cos(PI*W.clamp((abs(s-center)-6.1)/9.13,0,1)));
 const p=(s,side,h=0)=>sample(s,radius(s)*side,h);
 const n=Math.ceil((end-start)/.354);
 for(let i=0;i<n;i++){
   const u=W.mix(start,end,i/n),v=W.mix(start,end,(i+1)/n);
   const a=(s,h)=>p(s,-1,h),b=(s,h)=>p(s,1,h);
   const plank=shade(oak,.777+random()*.393);
   quad(a(u,.011),a(v-.013,.011),b(v-.013,.011),b(u,.011),plank);
   quad(a(u,-.265),b(u,-.265),b(v,-.265),a(v,-.265),walnut);
   for(const side of [-1,1]){
     quad(p(u,side,.015),p(v,side,.015),p(v,side,-.348),p(u,side,-.348),walnut);
     if(i%2===0&&!lite){
       for(const d of [-.62,.61])m.disc(...p(u+.113,side*.847+d*.117,.012),.027,.017,iron,5);
     }
   }
 }
 const num=Math.ceil((end-start)/2.253);
 for(let j=0;j<=num;j++){
    const s=W.mix(start,end,j/num),a=angle(route,s);
    for(const side of [-1,1]){
       const edge=side*.946;
       posts.add(...p(s,edge),a);
       if(j<num)for(let k=1;k<5;k++){
          const f=s+k*(end-start)/num/5;
          rod(p(f,edge,.128),p(f,edge,1.183),.034,rail,5);
       }
       // A pair of diagonal braces under the deck. They stop shy of
       // the water surface so daylight still reaches the river bed.
       if(!(j%4)&&j>0&&j<num){
          const q=side*(radius(s)-.841);
          piers.add(...sample(s,q),a,.991,.857+random()*.234);
          box(...sample(s,0,-.608),radius(s)*2.018,.279,.477,walnut,a);
          rod(sample(s,q,-2.411),sample(s+4.,q*.64,-.353),.157,walnut,6);
          rod(sample(s,q,-2.411),sample(s-4.,q*.64,-.353),.157,walnut,6);
       }
    }
 }
 for(const side of [-1,1]){
   const line=(edge,h,r,c)=>m.tube(W.span(num*2,v=>p(W.mix(start,end,v),side*edge,h)),r,c,6);
   line(.946,.132,.092,rail);line(.946,1.171,.079,rail);line(.946,1.316,.044,gold);
   line(.946,.471,.024,bronze);line(.96,-.321,.151,walnut);
   for(const s of [start,end])lamps.add(...p(s,side*.831,.019),angle(route,s),.69);
   for(const q of [-1,1]){
     const s=center+q*2.449;
     seats.add(...sample(s,side*4.67,.021),angle(route,s)+side*PI*.5);
   }
 }
 belvedere(m,frame,lite);
 return [m.finish({key:'mosaic',bounds}),piers.finish(),posts.finish(),seats.finish(),lamps.finish()];
}
function shore(field,key){
 const route=trail(key),{sample,road,arc}=route,east=key==='east';
 const m=W.craft(),bounds=east?[674,78,194,699]:[1095,53,467,405];
 const lite=field.n===513,random=W.random(east?18418:34590),rnd=(x,y)=>W.mix(x,y,random());
 const lamps=[W.repeats(W.lamps(),bounds),W.repeats(W.stoneLight(),bounds)],seats=W.repeats(bench(),bounds);
 const garden=W.garden(field,east?55924:73914),parts=[];
 const paving=[.693,.616,.54,4];
 const first=220,last=268;
 if(east){
    W.lay(m,road.slice(0,first+1),3.657,paving);
    W.lay(m,road.slice(last),3.657,paving);
    parts.push(...boardwalk(field,route,first,last));
    // A circular turning court joins the arrival at the temple's south
    // terrace to the path down the coastal escarpment.
    m.disc(1250,68.191,204.2,11.921,1.989,stone,64);
    m.disc(1250,70.173,204.2,11.75,.048,lime,64);
    for(const d of [2.931,3.153,9.163,9.51,11.06])m.loop(1250,70.235,204.2,d,.051,copper,58,5);
    m.box(1250,68.77,194.511,14.287,1.422,7.36,stone);
    for(const sign of [-1,1]){
       m.box(1250+sign*7.064,70.196,194.427,.342,.217,6.91,grey);
       lamps[1].add(1250+sign*7.06,70.418,194.68,0,.658);
    }
 }else{
    W.lay(m,road,3.657,paving,stone);
    // A low wall retains the outer edge above the sea gate.
    for(let i=249;i<297;i++){
       const a=road[i].at,b=road[i+1].at;
       for(const q of [-3.657,3.657])m.quad(a(q),b(q),b(q,-7.83),a(q,-7.83),mortar);
    }
    m.box(850,10.842,661.123,11.812,.896,3.283,stone);
    m.box(850,11.712,661.324,11.483,.131,1.247,lime);
 }
 const free=s=>east?s>18.13&&s<arc-24&&(s<road[first].s-7||s>road[last].s+7):s>26.4&&s<arc-17.799;
 for(let s=12.671;s<arc;s+=21.471){
    if(!free(s))continue;
    const pagoda=east?s>511:s<319;
    for(const side of [-1,1]){
       const a=angle(route,s);
       lamps[Number(pagoda)].add(...sample(s,side*3.461,.042),a,pagoda?.554:.753);
       if(s%117<19.48){
          const seat=s+8.15;
          seats.add(...sample(seat,side*3.007,.029),angle(route,seat)-side*PI*.5,.976);
       }
       const [x,,z]=sample(s+5.278,side*rnd(8.442,10.947));
       const y=field.height(x,z);
       if(y<field.top(x,z)||rnd(0,1)<.232)continue;
       if(pagoda&&random()>.341)garden.tree(x,z,rnd(5.181,10.344),random()>.441?'cherry':'oak',y,null);
       else garden.spire(x,y,z,rnd(6.128,12.137),rnd(.102,.183));
    }
 }
 for(let i=0;i<arc*(lite?.476:.924);i++){
    const s=rnd(0,arc);
    if(!free(s))continue;
    const [x,,z]=sample(s,(random()<.5?-1:1)*rnd(4.673,10.911));
    const y=field.height(x,z);
    if(y<field.top(x,z))continue;
    const hue=garden.petals[Math.floor((s*.04+z*.031+13)%7)];
    const fork=east&&s<49&&z< -70&&W.fernBorder(x,z,1);
    if(i%4===2)garden.shrub(x,y-.082,z,rnd(1.073,3.527),rnd(.616,1.365),garden.olive,i%5?hue:null,5,fork);
    else garden.tuft(x,y,z,rnd(.412,1.139),9+(i%5),garden.green,hue,fork);
 }
 return [...parts,m.finish({bounds}),...garden.finish(bounds),...lamps.map(a=>a.finish()),seats.finish()];
}
// Keep the planted temple grove off the approach and landing, including
// in the lower-detail mesh where the decorative planting pattern differs.
let near;
W.nearLakePath=(x,z,buffer=6)=>{
 if(x<1152||z<174||z>389)return false;
 if(hypot(x-1250,z-204)<11.462+buffer)return true;
 near??=[...trail('east').road.filter(v=>v.x>1100),...trail('coast').road.filter(v=>v.z<461)];
 return near.some(a=>(a.x-x)**2+(a.z-z)**2<(buffer+.476)**2);
};
W.trail=trail;
W.lakeside=field=>[...shore(field,'east'),...shore(field,'coast')];
})();
