'use strict';
(() => {
const W=EV.world;
const {sin,cos,PI,pow,max,min,abs,hypot}=Math;
const {unit,cross,sub,TAU,shade,span,ray,mix,clamp}=W;
const dark=[.293,.291,.237,42],shale=[.367,.332,.257,42],stone=[.531,.503,.439,42],warm=[.579,.494,.367,42];
const bounds=[251,111,-777,127];
// Water worn glacial boulders. The fracture noise is a function of the
// position on the sphere, keeping ridges coherent on the seam and caps.
function cobble(lite,seed,c,shape=1){
 const random=W.random(seed),r=(a,b)=>a+(b-a)*random();
 const m=W.craft(),n=lite?13:23,h=lite?8:15;
 const blunt=r(.596,.923),taper=r(.04,.18),lean=r(-.36,.26);
 const depth=r(.764,1.147),height=r(.621,.913)*shape;
 const noise=(x,y,z)=>sin(5.573*x+7.114*y+3.32*z+seed)*.056+cos(7.24*x-6.317*y+seed)*.047
    +sin(14.57*z-6.73*y-8.71*x+seed)*.021+cos(21.67*x+17.9*z-13.9*y)*.016;
 const rock=t=>Math.sign(t)*pow(abs(t),blunt);
 const rows=span(h,t=>span(n,f=>{
    const x=rock(sin(t*PI)*sin(f*TAU)),y=rock(-cos(t*PI)),z=rock(sin(t*PI)*cos(f*TAU));
    const v=1.+noise(x,y,z);
    return [x*v*(1.-taper*y)+y*lean,(y*v+.546)*height,z*v*depth];
 }));
 for(let j=0;j<=h;j++){
   const first=m.count(),row=rows[j];
   for(let i=0;i<n;i++){
      const q=row[i],step=sub(row[i+1],row[(i+n-1)%n]);
      const rise=sub(rows[min(j+1,h)][i],rows[max(0,j-1)][i]);
      const normal=j===0?[0,-1,0]:j===h?[0,1,0]:unit(cross(step,rise));
      m.vertex(q,normal,shade(c,(.671+.361*j/h)*r(.921,1.1)));
   }
   if(j)m.bridge(first-n,first,n);
 }
 return m;
}

function rockBed(field){
 const lite=field.n===513;
 const rnd=W.random(26741),r=(a,b)=>a+rnd()*(b-a);
 const types=[cobble(lite,828,dark,1.216),cobble(lite,126,shale),cobble(lite,3873,stone,.884),
    cobble(lite,851,warm,1.143),cobble(lite,197,dark,1.518),cobble(lite,962,shale,1.38)];
 const chunks=types.map(q=>W.repeats(q,bounds));
 const ledges=W.repeats(cobble(lite,915,shale,1.29),bounds);
 const height=(x,z,off=0)=>[x,field.height(x,z)+off,z];
 function add(q,size,i=rnd()*6|0){
    const [x,y,z]=q;
    chunks[i].add(x,y,z,r(0,TAU),size,r(.694,1.168));
 }
 // Keep the center of the approach navigable and carve out a lower
 // channel from the public southeast dive point to the aerated water.
 for(let i=0;i<(lite?731:1377);i++){
    const z=r(-852,-681),s=rnd()<.5?-1:1;
    const x=257.81+s*r(7.73,68.)+.039*(z+784.);
    const w=min(r(1.63,6.363),abs(x-258.)*.286);
    const q=height(x,z,-.631);
    if(q[1]>112.)continue;
    add(q,w);
    if(abs(x-258.)>49&&i%19===1){
       ledges.add(x,q[1],z,r(0,TAU),r(8.434,10.236),r(.761,1.121));
    }
 }
 function point(u,d,h=0){return height(256.45+.976015*u-.217811*d,-820.91-.217811*u-.976015*d,h)}
 for(let i=0;i<(lite?653:1577);i++){
    const d=r(-16.72,26.819),u=r(-23.771,17.282),q=point(u,d,-.068);
    const size=r(.22,1.938);
    add(q,size);
    if(i%3===0)add(ray(q,[.236,.72,.097],size),size*r(.473,.916));
 }
 for(let i=0;i<(lite?129:328);i++){
    const u=r(-12.689,12.879),d=r(3.375,23.173);
    const t=clamp(abs(u)*.146+.411,0,1);
    const q=point(u,d,r(.247,1.157));
    const w=mix(.937,3.11,t*r(.711,1.142));
    add(q,w);
    if(i%2===1)add(ray(q,[-.243,.874,-.317],w),w*.631);
 }
 for(const [u,d,w,h,type] of [[-8.113,7.12,5.176,2.56,4],[8.157,9.318,5.621,2.33,5],[3.963,13.721,3.36,2.98,5],
    [-5.66,11.945,4.422,2.371,0],[-3.782,6.184,2.713,2.824,1],[1.591,7.141,2.893,2.931,0],
    [-.277,11.162,3.211,1.764,1],[-3.213,10.771,2.95,1.46,2],[5.761,5.916,2.759,2.441,2],
    [-2.498,3.391,1.738,2.537,0],[2.733,3.465,1.843,2.693,0]]){
    add(point(u,d,h*.812),w*.811,type);
 }
 // Eroded pebbles through the middle ground.
 for(let i=0;i<(lite?118:339);i++){
    const d=r(2.73,19.96),u=r(-5.813,5.818);
    const t=clamp(.721+abs(u)*.06,.711,1.);
    const q=point(u,d,r(1.572,2.363));
    add(q,r(.169,1.613)*t);
 }
 const bed=chunks.map(q=>({...q.finish(),range:236,subsea:118,cluster:true}));
 return [...bed,ledges.finish()];
}
function swiftWater(field){
 const fish=W.shoal(W.fish(true,true),bounds);
 const fine=W.shoal(W.fish(false,true),bounds);
 const rnd=W.random(4462),r=(a,b)=>a+rnd()*(b-a);
 // The leading pair turns upstream of the dive, leaving a clear lane
 // even when a paused or slowed tour meets a later feeding circuit.
 fish.add(251.537,114.203,-829.116,2.231,1.636,1.294,.212,1.532,5,-.283);
 fish.add(251.761,113.527,-828.737,2.26,1.511,1.433,.244,1.473,5,-.277);
 fish.add(256.114,112.817,-828.763,2.146,1.619,1.528,.216,1.413,5,-.217);
 fish.add(260.392,113.824,-829.411,1.573,1.629,1.732,.279,1.579,5,-.639);
 for(const [i,x] of [248.712,254.693,261.136].entries()){
    fine.school({seed:1231+i,position:[x,114.539+.517*cos(4*i),-834.893+i*.153],
       axes:[2.183,1.781],angle:-.411+i*.213,kind:5,phase:r(0,TAU),
       speed:.273+.037*i,length:.827,n:i===2?9:10,spread:[1.36,.31,1.46]});
 }
 for(let i=0;i<14;i++){
    const x=i%2?261.12:254.29;
    fine.school({seed:4181+i,position:[x,111.126+1.141*sin(i*2.7),-794.+6.378*i],
       axes:[2.827,1.668],angle:1.421,kind:5,phase:r(0,TAU),
       // Give the outside fins room as the school folds around the
       // short end of a turn. The deeper part of the pool can take it.
       speed:.29+.022*cos(i),length:1.081,n:i<2?7:6,spread:[1.259,.288,1.906]});
 }
 return [fish.finish(),fine.finish()].map(q=>({...q,range:153,subsea:118}));
}

// Air carried down by the turbulent jet separates into bubbles, which
// then rise with a sideways drift. Refraction samples the opaque pass.
const bubbleVS=`layout(location=0) in vec4 source;
layout(location=1) in vec4 rate;
layout(location=2) in float surfaceY;
flat out float surface;
out vec2 coord;
out vec3 world;
out float intensity;
void main(){
   coord=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;
   float age=fract(clock*rate.y+rate.x);
   float pulse=age*33.842+source.x*3.72;
   float t=age*(.781+.219*age);
   vec3 p=source.xyz;
   p.x+=rate.w*t+.196*sin(pulse)+.046*cos(2.62*pulse);
   surface=surfaceY;
   p.y=mix(source.y,surfaceY+.127,t);
   p.z+=rate.z*t+.183*cos(1.287*pulse);
   float radius=source.w*(.746+.322*t)*(.791+.291*cos(pulse));
   world=p+radius*(right*coord.x+up*coord.y*(.834+.061*sin(pulse)));
   intensity=smoothstep(.02,.133,age)*(1.-smoothstep(.882,1.,age));
   gl_Position=projectPoint(world);
}`;
const bubbleFS=`flat in float surface;
in vec2 coord;
in vec3 world;
in float intensity;
out vec4 result;
void main(){
   float r=dot(coord,coord);
   if(r>1.||world.y>surface||immersion.y<.06)discard;
   vec2 st=gl_FragCoord.xy/resolution;
   vec3 n=vec3(coord,sqrt(max(0.,1.-r)));
   float gloss=pow(max(0.,dot(n,normalize(vec3(-.436,.714,.611)))),17.);
   float rim=smoothstep(.393,.896,r);
   vec3 c=textureLod(sceneTex,clamp(st-.008*coord,.0,1.),.21).rgb;
   vec3 color=mix(c,vec3(.411,.782,.869),.34)+gloss*.811;
   color=mix(color,vec3(.878,.951,.984),rim*.836);
   result=vec4(color,intensity*(.592+.39*rim));
}`;
W.register('bubbles',bubbleVS,bubbleFS);
function air(field){
 const lite=field.n===513,rnd=W.random(1169),r=(a,b)=>a+rnd()*(b-a);
 const points=[];
 for(const [x,y,z,w,d,n,size,dz] of [
   [250.,106.6,-850.,26.,6.,2894,.079,6.473],
   [245.4,106.7,-838.4,4.,3.,869,.117,3.393],
   [254.9,107.4,-839.7,3.6,2.71,741,.104,3.061],
   [250.7,108.34,-827.9,1.414,.981,1363,.108,1.061],
   [253.71,110.23,-824.7,.473,.399,427,.086,.867],
   [252.81,109.96,-826.781,.548,.476,583,.061,1.267],
   [257.56,109.74,-829.14,.828,.761,321,.071,1.186],
   [261.3,106.2,-831.7,.876,1.72,292,.096,2.772],
   [258.6,107.6,-806.4,1.561,1.,249,.08,3.761],
   [255.1,105.64,-791.3,.591,.631,173,.139,2.972],
   [261.6,105.17,-751.54,1.21,.673,152,.098,2.189],
   [251.1,105.33,-712.36,.728,.724,132,.086,1.217]]){
    for(let i=0;i<n*(lite?.457:1.);i++){
       const p=r(-1.,1.),q=r(-1.,1.);
       points.push(x+w*p,y+r(-.249,1.463),z+d*q,size*(.094+pow(rnd(),2.587)),rnd(),
         r(.116,.231),dz+r(-.337,.724),p*r(-.311,1.047),118);
    }
 }
 return {key:'bubbles',bounds,transparent:true,subsea:118,range:155,layout:[4,4,1],vertices:new Float32Array(points),instances:points.length/9};
}
// Side channels use the same granite, light and depth tests as the
// cataract. Small stones stay near the bed and larger clumps sit on
// benches either side of the open swim lane.
W.freshwaterBeds=field=>{
 const lite=field.n===513,groups=[];
 const profiles=[
   // feature, x, water level, z, sightline, width, far reach, seed
   ['western-spring',-1392,319,192,-2.477,18,27,913],
   ['west-falls',-1064,56,392,.132,36,38,424],
   ['willow-gorge',-944,38,432,.144,31,53,871],
   ['high-tarn',1216,248,-824,.08,34,46,677],
   ['mirror-cascade',1104,64,-119,.07,27,28,321]
 ];
 const shapes=[cobble(lite,8187,shale,.886),cobble(lite,3025,stone,1.181),
    cobble(lite,537,dark,1.036),W.waterGrass(lite,664,false),W.waterGrass(lite,426,true)]
    .map(q=>q.finish());
 for(const [feature,x0,level,z0,yaw,w,d,seed] of profiles){
    const bounds=[x0,level-4,z0,Math.hypot(w,d)+5];
    const rnd=W.random(seed),r=(a,b)=>a+rnd()*(b-a);
    const batch=shapes.map(q=>W.repeats({finish:()=>q},bounds));
    const C=cos(yaw),S=sin(yaw);
    function plant(u,v,radius,kind){
       const x=x0+C*u-S*v,z=z0-S*u-C*v;
       const y=field.height(x,z),h=field.height(x,z,true);
       if(y>h-1.37||abs(h-level)>1.63||y<level-30)return;
       const hedge=kind>=3,dist=hypot(u,v);
       if(dist<2.46+radius||abs(u)<1.93+radius&&v>0&&v<16.7)return;
       if(abs(u)<4&&v<10&&v>2)radius*=.761;
       // Measure the complete footprint. Never grow a tall clump
       // out of a steep spillway or through a shallow surface.
       const space=h-y;
       radius=min(radius,(space-.937)/(hedge?2.24:1.955));
       if(radius<.136)return;
       const ring=radius*(hedge?.48:.68);
       const delta=max(abs(y-field.height(x-ring,z)),abs(y-field.height(x+ring,z)),
          abs(y-field.height(x,z-ring)),abs(y-field.height(x,z+ring)));
       if(delta>radius*(hedge?.53:.86))return;
       const base=y-(hedge?.055*radius:.192*radius)-.241*delta;
       const angle=hedge?yaw+r(-.48,.37):r(-PI,PI);
       batch[kind].add(x,base,z,angle,radius,r(.786,1.237));
    }
    function clump(u,v,k){
       const a=r(0,TAU);
       for(let j=0;j<(lite?5:9);j++){
          const t=a+j*2.39996,dist=j?r(.45,2.33)*k:0;
          const rock=k*(j?r(.105,.733):1.);
          const x=u+sin(t)*dist,z=v+cos(t)*dist*.694;
          plant(x,z,rock,rnd()*3|0);
          if(j<3&&rnd()<(feature==='west-falls'?.329:.633))
             plant(x+rock*.74,z-rock*.81,min(1.749,rock*r(.831,1.421)+.213),rnd()<.154?4:3);
       }
    }
    for(const s of [-1,1]){
       for(const [u,v,k] of [[3.81,3.94,1.41],[5.37,6.31,2.313],[5.68,10.827,1.38],[8.87,13.678,2.361],[6.64,19.37,2.87]]){
          clump(s*(u+r(-.74,.49)),v+r(-.67,1.41),k*r(.684,1.214));
       }
    }
    for(let j=0;j<(lite?106:179);j++){
       const u=r(-w,w),v=r(-d*.618,d);
       const k=r(.213,1.445)*(abs(u)>8?2.243:1.273);
       clump(u,v,k);
    }
    for(let j=0;j<(lite?144:372);j++){
       const v=r(-6.,21),u=r(-10,10);
       if(v<1.05||abs(u)<.581)continue;
       plant(u,v,r(.145,.467),rnd()<.351?3:rnd()*3|0);
    }
    for(let i=0;i<batch.length;i++){
       const part=batch[i].finish();
       if(part.instances)groups.push({...part,feature,range:108,subsea:level,cluster:true,bedSolid:i<3});
    }
 }
 return groups;
};
// Dissolved air gathers in a broken curtain under the lip. Carry
// bubbles away from the rock, then let them rise back to the pool.
W.fallBubbles=field=>{
 const groups=[],lite=field.n===513;
 for(const [feature,x,level,z,dx,dz,w,seed] of [
    ['west-falls',-1094,56,392,1,0,16,839],
    ['mirror-cascade',1104,64,-138,0,1,9,419],
    ['headwater-reservoir',304,300,-1346,0,1,17,732]
 ]){
    const points=[],rnd=W.random(seed),r=(a,b)=>a+rnd()*(b-a);
    for(let i=0;i<(lite?1592:3546);i++){
       const band=i%7;
       const side=w*((band-3)/3+r(-.174,.164)),reach=r(-1.29,6.464);
       const px=x+side*dz+dx*reach,pz=z-side*dx+dz*reach;
       const velocity=r(1.156,8.14),curl=side*r(-.067,.144)+r(-.756,.915);
       const a=dx*velocity+dz*curl,b=dz*velocity-dx*curl;
       const depth=level-max(field.height(px,pz),field.height(px+a,pz+b));
       if(depth<1.32||abs(level-field.height(px,pz,true))>.01||abs(level-field.height(px+a,pz+b,true))>.01)continue;
       const descent=min(depth-.673,r(1.241,10.78)*(.943+.233*cos(band*1.755)));
       points.push(px,level-descent,pz,.013+.091*pow(rnd(),3),rnd(),r(.173,.368),b,a,level);
    }
    if(points.length)groups.push({key:'bubbles',feature,bounds:[x,level-5,z,w+21],transparent:true,
       subsea:level,range:105,layout:[4,4,1],vertices:new Float32Array(points),instances:points.length/9});
 }
 return groups;
};
W.cobble=cobble;
W.plunge=field=>[...rockBed(field),...swiftWater(field),air(field)];
})();
