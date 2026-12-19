'use strict';
(() => {
const W=EV.world;
const {clamp,mix,unit,ray,cross,dot,lerp,sub}=W;
const {sin,cos,abs,min,max,PI,hypot,sqrt,atan2,asin}=Math;
// Public edit-plan and flight-track timing, 24 frames per second.
// Eye positions, lenses and all clearances are authored for this build.
const schedule=[
 ['valley-overview',0,60],
 ['grand-gate-closed',148,172],
 ['grand-gate-open',172,280],
 ['rainbow-river',324,384],
 ['rainbow-bridge',420,480],
 ['central-plaza',530,590],
 ['moorish-oasis',636,696],
 ['moorish-interior',736,796],
 ['sun-kiva-exterior',851,911],
 ['kiva-interior',950,1010],
 ['desert-canyon',1053,1113],
 ['cathedral',1193,1277],
 ['cathedral-interior',1320,1380],
 ['waterfall',1433,1517],
 ['underwater-plunge-pool',1560,1620],
 ['waterfall-lake',1681,1741],
 ['underwater-koi',1783,1867],
 ['zen-pagoda',1913,1973],
 ['pagoda-interior',2013,2073],
 ['kaya-island',2140,2212],
 ['starlight-pavilion',2259,2319],
 ['baal-temple',2363,2423],
 ['underwater-bathymetric',2466,2526],
 ['underwater-coral-reef',2566,2650],
 ['underwater-abyss',2694,2778]
];
// Keep the public edit references intact. The interactive route uses
// longer, individually timed transitions for doors, pools and long climbs.
// Each pair is seconds at the landmark and seconds to the following one.
const paceSheet=[
 [3,6.5],[1.5,0],[5,10.5],[3,2.5],[3.5,7],
 [3.5,6.5],[3,7.5],[3,9.5],[3,5],[3.5,11],
 [3,9],[4,7],[3.5,8],[4,10.5],[3,13.5],
 [3,9.5],[4,8.5],[3,7.75],[3.5,13.5],[4,4.75],
 [3.5,4],[3,10.5],[3,16],[3.5,12],[3.5,16]
];
const fps=24;
let length=0;
const chapters=schedule.map(([id,first,last],index)=>{
 const [dwell,flight]=paceSheet[index],start=length/fps;
 length+=(dwell+flight)*fps;
 return {id,index,start,end:start+dwell,source:[first,last]};
});
const angle=(a,b)=>atan2(sin(b-a),cos(b-a));
// Integral of smoothstep over the acceleration interval. This supplies
// matched speed and acceleration at both ends and no jerk in position at
// a scheduled chapter boundary. The plateau avoids a high peak speed.
function ease(t,k=.28){
 t=clamp(t,0,1);
 const m=1/(1-k);
 if(t>1-k)return 1-ease(1-t,k);
 if(t>k)return (t-.5*k)*m;
 const s=t/k;
 return k*m*s*s*s*(1-.5*s);
}
// Hermite curve with shared tangents. Keep tight turns in doorways
// local, even when their incoming approach is hundreds of metres long.
function curve(line){
 const points=line.filter((p,i)=>!i||hypot(...sub(p,line[i-1]))>.001);
 if(points.length<2)return ()=>points[0].slice();
 const n=points.length;
 const steps=points.slice(1).map((p,i)=>sub(p,points[i]));
 const tangent=points.map((p,i)=>{
    if(!i||i===n-1)return steps[i?i-1:0];
    const a=steps[i-1],b=steps[i],r=hypot(...a),s=hypot(...b);
    return a.map((v,j)=>(v/r+b[j]/s)*min(r,s)*.486);
 });
 function read(i,t){
    const a=points[i],b=points[i+1],u=t*t*(3-2*t);
    return a.map((v,j)=>mix(v,b[j],u)+t*(1-t)*((1-t)*tangent[i][j]-t*tangent[i+1][j]));
 }
 // A distance table makes long ribbons and tight corners pass at a
 // continuous rate, even where the control points are unevenly spaced.
 const d=[0],stride=72;
 let last=points[0],sum=0;
 for(let i=0;i<n-1;i++)for(let j=1;j<=stride;j++){
    const p=read(i,j/stride);
    sum+=hypot(...sub(p,last));last=p;d.push(sum);
 }
 const pointAt=f=>{
    const s=sum*clamp(f,0,1);
    let a=0,b=d.length-1;
    while(b-a>1){
       const m=(a+b)>>1;
       if(d[m]>s)b=m;else a=m;
    }
    const i=Math.floor(a/stride);
    return read(i,(a+(s-d[a])/max(.0000001,d[b]-d[a]))/stride-i);
 };
 pointAt.meters=sum;
 return pointAt;
}
function shot(p,look,lens=.537){
 const dir=unit(sub(look,p));
 return {p,yaw:atan2(dir[0],-dir[2]),pitch:asin(dir[1]),lens,depth:hypot(...sub(look,p))};
}
function chapter(eye,end,look,to=look,lens=.537,finish=lens){
 return [shot(eye,look,lens),shot(end,to,finish)];
}
const visits=[
 chapter([-173,428,1539],[-168,400,1501],[-92,90,541],[-92,84,533],.454,.449),
 chapter([-117,31.7,942.5],[-117.516,31.4,938.6],[-120,36.1,845],[-120,36.1,845],.504,.508),
 chapter([-117.516,31.4,938.6],[-120,25.371,858.43],[-120,36.1,845],[-120,25.447,811],.508,.551),
 chapter([198.5,65.8,529.38],[172.84,63.176,502.4],[86,52.61,537],[83.61,53.461,526.911],.546),
 // Skim the arch at a shallow angle. Keep the moving reflection
 // below the pavilion as the camera turns north towards Tree Fountain.
 chapter([95.64,73.229,522.61],[86.407,69.36,508.827],[.275,65.734,544.4],[.628,65.089,540.117],.478,.471),
 chapter([11.52,112.276,-13.314],[2.421,111.59,-14.643],[0,98.19,-70],[0,98.33,-70],.599,.594),
 chapter([-766,143.29,91.231],[-789.97,137.677,76.84],[-790,123.,-43],[-790,121.3,-50],.557),
 chapter([-790,115.733,-84.662],[-789.252,115.72,-89.831],[-790,117.183,-101],[-792.377,118,-104.4],.639),
 chapter([-943.327,207.28,-324.726],[-934.871,205.2,-335.73],[-885.516,187,-431],[-886.6,187,-429],.584),
 chapter([-900.064,184.4,-412.811],[-901.931,184.67,-424.618],[-900,184.366,-431],[-902.606,184.263,-433.41],.675),
 chapter([-890,261,-839.21],[-906,257.973,-845.136],[-960,240.123,-749.8],[-959.54,239.5,-749.8],.527),
 chapter([839,424,-752],[803,414,-746],[586,347,-982],[580,345,-983],.512,.508),
 chapter([620,334.318,-953.293],[620.524,334.349,-964.559],[620,346,-992],[621.7,347.248,-999.8],.654),
 chapter([466.271,324.73,-483.419],[414,296,-467],[112,216,-814],[126,215,-822],.525),
 chapter([256.539,114.161,-810.591],[255.742,113.96,-823.249],[249.89,113.96,-852],[248.98,113.67,-853.3],.693),
 chapter([1039.38,71.287,350.37],[1064.278,66.782,336.21],[1103.12,82.61,111],[1180,80.,111],.486,.449),
 chapter([632.6,62.181,153.627],[635.174,62.237,152.43],[656.18,61.7,141.121],[659.9,61.292,148.6],.632),
 chapter([1091.2,72.9,271.968],[1118,71.837,263.1],[1234.33,86.318,149.67],[1235.6,86.19,152.6],.518),
 chapter([1263.56,74.34,157.15],[1265.2,74.74,160.4],[1252.1,74.8,175.17],[1248.55,74.35,171.416],.744),
 chapter([962.462,52.4,1365.87],[974.361,50.357,1379.543],[1008.6,40.932,1357],[1009,40.691,1354.49],.544),
 chapter([1117.253,43.83,1293.47],[1104.5,43.216,1291.17],[1110,48.8,1230],[1110,48.446,1230],.532),
 chapter([1159.11,44.118,1506.327],[1178.316,42.71,1508.35],[1190,44.7,1410],[1190,44.51,1410],.527),
 chapter([1058.89,-12.423,1572.91],[1062.139,-12.018,1577.793],[1052.243,-10.525,1599.823],[1053.017,-10.696,1599.3],.685),
 chapter([1314.12,-16.444,1674.63],[1323.18,-17.34,1673.69],[1320,-16.473,1709],[1320,-16.5,1709],.704),
 chapter([1512.5,-170.392,1852.785],[1517.154,-171.681,1856.314],[1510.517,-170.314,1880.3],[1510.491,-171.463,1880.3],.71)
];
// Guides are geographic points, never screen positions or cuts. Local
// door and water approaches come from the same paths as manual travel.
function positions(id,begin=0,end){
 return W.rooms[id].shots.slice(begin,end).map(p=>p.slice(0,3));
}
const connections=[
 [[-160,341,1411],[-149,262,1293],[-136,191,1174],[-126,125,1074],[-121,78,997],[-118.8,50.8,958.94]],
 [],
 [[-120,24.274,845],[-120,25.43,818],[-120,30.3,789],[-118,45.89,762],[-99,68,733],
   [-51,73,703],[12,89,661],[100,93,623],[170,78,583]],
 [[143,65.354,504],[113.1,74.412,516.391]],
 [[75,84.64,498],[67.5,96.75,439],[77,125.2,335],[103,148.817,201],[81,151,98],[45,136,36],[30,119,5]],
 [[-4,119,13],[-46,143,41],[-132,181,65],[-345,217,72],[-552,210,78],[-690,174,84]],
 positions('moorish-interior',0,-1),
 [[-790,115.733,-84.662],...positions('moorish-interior',3,-1).reverse(),[-790,123.91,-6.3],
  [-807,136.672,14.133],[-859,173.84,-24],[-911,207,-112],[-955,234,-211],[-954,221,-289]],
 positions('kiva-interior',0,5),
 [[-900.22,186.41,-428.114],[-900,189.873,-430],[-900,194.41,-430],[-900,198.2,-430.29],
  [-891.3,224.,-439.5],[-831,282,-518],[-802,294,-663],[-822,277,-778],[-866,265,-824]],
 [[-880,276,-878],[-763,354,-897],[-452,523,-911],[-67,598,-919],[236,561,-841],[594,485,-692],[766,446,-697]],
 positions('cathedral-interior',1,-1),
 [[620,334.464,-955.176],[620,334.297,-946.132],[620,334.873,-937.28],[620,343.74,-919.651],
  [597,386,-874],[528,421,-771],[464,401,-606],[451,358,-519]],
 positions('underwater-plunge-pool',2,-1),
 [[256.69,114.439,-807.52],[260.224,114.975,-787.342],[263,116.62,-776.66],
   [264.9,120.49,-772.34],[271,127,-759.88],[282,140.382,-727.49],
   [361.633,203.197,-638.42],[540,249,-393],[673,212,-111],[837.1,153.,222.37],[941.6,112,341.62],[1007,83.39,354]],
 // Steepen the last few metres through the surface. Gliding along
 // it makes nearby ripples move sideways past the eye in one frame.
 [...positions('underwater-koi',0,12).map(([x,y,z],i)=>
    [x,y+[1.431,17.824,24.661,30.74,32.85,32.74,25.61,15.772,9.717,4.181,1.761,0][i],z]),[620.705,65.718,159.102],
   [623.94,62.973,157.961],...positions('underwater-koi',13)],
 [[636.011,64.147,151.826],[641,69.26,152.8],[657.89,75.47,156.237],[690,78,161],[747.2,79.6,169.52],[837,89,210],[944,95,262],[1030,84,276.12]],
 positions('pagoda-interior',1),
 [[1262,74.66,159.53],[1255,74,162.17],[1241,73.9,168.2],[1229,73.9,170],[1214,73.3,170.1],[1194,75,174.63],
  [1131,105,223],[1038.37,156.273,338],[913,174,619],[814,153,955],[848,119,1193],[919.1,74.6,1322]],
 [[993.56,53.239,1382.37],[1012.871,66.143,1376.95],[1033,70.53,1351],[1068,60,1334],[1102,49.663,1319]],
 [[1113.43,56.18,1302.92],[1132.38,75.1,1339.612],[1143,78.19,1403],[1151,60,1471]],
 positions('underwater-bathymetric',1),
 // Stay in midwater across the shelf. A high line just 2 m beneath
 // the surface makes the wave crests race past in portrait view.
 [[1061.47,-9.272,1576.17],[1065.12,-6.116,1579.321],[1070,-3.893,1595.5],[1084,-3.861,1617.2],
  [1113,-6.416,1633.34],[1161,-6.484,1640.633],[1221,-7.121,1638.019],[1269,-7.711,1644.74],[1298,-7.339,1648.3],
  [1312,-10.38,1654.12],[1316.2,-12.775,1659.4],[1318.1,-14.7,1666.8]],
 // The tour clears the reef crest before pitching down the outer wall.
 // The slower swim rail can stay closer to the rocks.
 [...positions('underwater-abyss',1,3),[1357.12,-4.87,1699.91],[1375.24,-6.736,1716.224],
  [1401.321,-19.41,1744.38],[1420.614,-44.77,1768.71],[1441.388,-69.128,1792.7],
  [1459.913,-95.203,1810.823],[1477.183,-124.55,1826.723],...positions('underwater-abyss',10)],
 [[1527,-151.634,1861.83],[1551,-108.2,1873.52],[1566,-63.1,1903.6],[1561,-10.1,1931.7],
  [1510,43,1969],[1347,169,1983],[1093,314,1992],[739,429,1996],[368,510,1954],[64,527,1854],[-94,485,1707],[-152,448,1605]]
];
// Compute a speed envelope once, in metres along each curve. Narrow
// thresholds, changes of direction and water entries take more time than
// open air. The geometric route is identical at every speed and frame rate.
const doorSpeeds={
  // [distance from start, speed there, distance to finish, speed there]
  0:[0,0,44,39],2:[94,19,49,25],4:[37,43,51,31],5:[47,46,63,56],
  6:[0,0,46,14],7:[49,14,0,0],8:[0,0,22,9],9:[15,3.6,0,0],
  11:[0,0,24,10],12:[30,12,0,0],13:[0,0,115,16.5],14:[65,9,59,47],
  15:[71,38,27,14],16:[22,17,51,42],17:[0,0,49,10],18:[53,13,52,40],
  19:[31,22,0,0],21:[0,0,18,9],22:[53,18,44,16],23:[64,11,36,20],
  24:[39,34,0,0]
};
// Some transitions pass a second near object well away from a door.
// Each cue limits speed in metres/s at a distance down the rail. The
// shared acceleration envelope rounds the run in and out of each cue.
const narrows={
  13:[[372,18]],             // lip of the falls basin
  16:[[147,51]],             // low pass over the lake
  23:[[197,27],[249,25]]    // ride down the edge of the reef
};
const crossings={13:118,14:118,15:64,16:64,21:0,24:0};
function dolly(path,index,seconds){
 const meters=path.meters,n=Math.ceil(meters*2.5),step=meters/n;
 const speed=new Float64Array(n+1),stamp=new Float64Array(n+1);
 const cap=meters/seconds*1.54;
 const [entry,enterSpeed,exit,exitSpeed]=doorSpeeds[index]||[0,0,0,0];
 const surface=crossings[index];
 const accel=max(6,cap*.78);
 const reach=step*2*accel;
 let p=path(0),ahead=path(1/n);
 for(let i=0;i<=n;i++){
    const prev=p;p=i?ahead:p;ahead=path((i+1)/n);
    const dist=step*i;
    // Use the change of direction, independent of the lookup table's
    // small longitudinal rounding error on very long segments.
    const u=unit(sub(p,prev)),vout=unit(sub(ahead,p));
    const curvature=hypot(u[0]-vout[0],u[1]-vout[1],u[2]-vout[2])/step;
    let v=cap;
    if(i&&i<n)v=min(v,sqrt(accel*.81/max(.00001,curvature)));
    if(entry)v=min(v,enterSpeed+max(0,dist-entry)*1.26);
    if(exit)v=min(v,exitSpeed+max(0,meters-dist-exit)*1.26);
    if(narrows[index])for(const [at,pace] of narrows[index])v=min(v,pace+.638*abs(dist-at));
    if(surface!=null){
       // Linger at this particular waterline. Other stretches at the
       // same elevation can still be high and dry on the next ridge.
       const near=(index===14||index===16||index===24)?dist<meters*.5:dist>meters*.5;
       if(near){
          const slope=abs(ahead[1]-prev[1])/(step*2);
          const gap=abs(p[1]-surface);
          const lake=index===14||index===15;
          const rate=lake?.729+gap*1.85:.84+gap*2.12;
          // Soften the last metre of the crossing without flattening
          // the whole descent or changing the length of a chapter.
          const rim=.54+.46*clamp(gap/1.27,0,1);
          v=min(v,rate*rim/max(lake?.727:.44,slope));
       }
    }
    speed[i]=i?min(v,sqrt(speed[i-1]**2+reach)):v;
 }
 for(let i=n-1;i>=0;i--)speed[i]=min(speed[i],sqrt(speed[i+1]**2+reach));
 // Integrate the reciprocal speed and invert with a cubic interpolant.
 // One segment per frame would alias the short bends on a slow device.
 for(let i=1;i<=n;i++)stamp[i]=stamp[i-1]+step*2/(speed[i-1]+speed[i]);
 function progress(t){
    const time=stamp[n]*t;
    let a=0,b=n;
    while(b-a>1){
       const i=(a+b)>>1;
       if(stamp[i]>time)b=i;else a=i;
    }
    const width=stamp[b]-stamp[a],u=(time-stamp[a])/width;
    const k=(speed[a]-speed[b])/(speed[a]+speed[b]);
    return (a+u+u*(1-u)*k)/n;
 }
 // Round the braking ramps in time, including the shoulders of bends.
 // Filter only the distance down the rail. Smoothing position in world
 // space instead would cut corners through the doors and balustrades.
 const size=Math.ceil(seconds*96);
 let stops=Float64Array.from({length:size+1},(_,i)=>progress(i/size));
 const at=i=>i<0?-stops[-i]:i>size?2-stops[size+size-i]:stops[i];
 const spread=surface==null?26:12;
 for(let pass=0;pass<3;pass++){
    const smooth=new Float64Array(size+1);
    let sum=0;
    for(let i=-spread;i<=spread;i++)sum+=at(i);
    for(let i=0;i<=size;i++){
       smooth[i]=sum/(spread*2+1);
       sum+=at(i+spread+1)-at(i-spread);
    }
    stops=smooth;
 }
 return t=>{
    const f=clamp(t,0,1)*size,i=min(size-1,Math.floor(f)),u=f-i;
    const a=at(i),b=at(i+1),m=(b-at(i-1))*.5,n=(at(i+2)-a)*.5;
    return path(mix(a,b,u*u*(3-2*u))+u*(1-u)*((1-u)*m-u*n));
 };
}
function segment(a,b,via,from,to,index,travel){
 const spline=curve([a.p,...via,b.p]);
 const path=travel?dolly(spline,index,(to-from)/fps):spline;
 const delta=angle(a.yaw,b.yaw);
 return {from,to,index,travel,delta,at(frame){
    const t=clamp((frame-from)/(to-from),0,1);
    const move=ease(t,travel?.172:.236),turn=ease(t,travel?.243:.236);
    const eye=path(move);
    let yaw=a.yaw+delta*turn,pitch=mix(a.pitch,b.pitch,turn);
    // Turn to face down the channel before gaining speed. Pitch with
    // the descent over the reef edge and level out before the animals.
    if(travel&&(index===22||index===23)){
       const reef=index===23;
       const scan=ease(t/(reef?.381:.364),.43)*ease((1-t)/(reef?.373:.394),.43);
       yaw-=(reef?.928:1.107)*scan;
       const dive=ease((t-(reef?.192:.141))/(reef?.295:.291),.413)*ease((1-t)/.319,.414);
       pitch-=(reef?.731:.092)*dive;
    }
    const lens=mix(a.lens,b.lens,turn);
    const depth=mix(a.depth,b.depth,turn);
    return {eye,yaw,pitch,lens,depth};
 }};
}
const segments=[];
for(let i=0;i<visits.length;i++){
 const from=chapters[i].start*fps,to=chapters[i].end*fps,next=(i+1)%visits.length;
 const [a,b]=visits[i],c=visits[next][0];
 const end=next?chapters[next].start*fps:length;
 segments.push(segment(a,b,[],from,to,i,false));
 if(end>to)segments.push(segment(b,c,connections[i],to,end,i,true));
}
// Lead the fastest turns gently out of one shot and settle them in
// the next, without stretching either chapter or crossing the loop.
const pans=segments.filter(s=>s.travel&&abs(s.delta)>1.84&&s.index!==24);
function lead(frame){
 let yaw=0;
 for(const {from,to,delta,index} of pans){
    const pad=index===9?27:34.8;
    if(frame<=from-pad||frame>=to+pad)continue;
    yaw+=delta*(ease((frame-from+pad)/(to-from+2*pad),.314)-ease((frame-from)/(to-from),.243));
 }
 return yaw;
}
// Use room treatments only in the enclosed space. The geometry, sky,
// shadow map, material time and camera remain shared across thresholds.
function room(x,y,z){
 const near=(a,b,r,h)=>Math.abs(x-a)<r&&Math.abs(z-b)<r&&y<h;
 if(near(-790,-97.375,16.35,131))return W.rooms['moorish-interior'];
 if(near(-900,-430,29.56,192.75))return W.rooms['kiva-interior'];
 if(near(1250,170,20.73,90))return W.rooms['pagoda-interior'];
 if(Math.abs(x-620)<16&&z< -944.27&&z> -1041.36&&y<362)return W.rooms['cathedral-interior'];
 return null;
}
function locate(time){
 const frame=time*fps;
 let k=0;
 while(k<segments.length-1&&frame>=segments[k].to)k++;
 return segments[k];
}
function sample(field,time,aspect=16/9,look=[0,0,1]){
 const now=clamp(time,0,length/fps),frame=now*fps;
 const s=locate(now);
 const state=s.at(frame);
 const {eye,depth:distance}=state,[x,y,z]=eye;
 // Begin the portrait reframe outside the cathedral and unwind it
 // on the way down. The eye still follows the same continuous curve.
 const falls=chapters[13].start;
 const apron=ease((now-falls+4.7)/4.7,.31)*(1.-ease((now-falls-4.)/5.,.31));
 const narrow=apron*(1.-W.cataractFrame(aspect));
 // During the descent, bring the gate up into view before reaching
 // the coast. Release the tilt slowly as the camera levels at the door.
 const approach=ease((now-2.71)/3.55,.453)*(1.-ease((now-6.26)/3.24,.456));
 const yaw=state.yaw+look[0]+lead(frame)+.271*narrow;
 const pitch=clamp(state.pitch+look[1]-.171*approach,-1.464,1.464);
 const front=[cos(pitch)*sin(yaw),sin(pitch),-cos(pitch)*cos(yaw)];
 const right=unit(cross(front,[0,1,0])),up=cross(right,front);
 const target=ray(eye,front,distance);
 const bed=field.height(x,z),level=field.height(x,z,true);
 const wet=level>bed+.478,waterline=wet?level:0,depth=wet?level-y:-5;
 const submerged=clamp((depth+.292)/1.084,0,1);
 const fit=1+min(1.122,max(0,1.175/aspect-1)*.616);
 const tree=ease((now-chapters[5].start+3.35)/3.35)*(1.-ease((now-chapters[5].end)/3.6));
 const lens=state.lens*fit*look[2]*(1.+tree*clamp(.381/aspect-1.,0,.372));
 const gate=ease((now-chapters[2].start)/3.41,.454)*(1-ease((now-chapters[24].start)/6,.481));
 const camera={eye,target,front,right,up,lens:[lens*aspect,lens],gate,distance,waterline,depth,submerged,underwater:depth>0,inside:room(x,y,z)};
 return {camera,chapter:chapters[s.index],next:chapters[(s.index+1)%chapters.length],travel:s.travel,
   fraction:(frame-s.from)/(s.to-s.from)};
}
// A visitor choosing a different stop gets one direct approach from
// the last displayed eye. Only the ordinary uninterrupted lap follows
// the edit path. Keep the spatial curve independent of aspect changes.
function connect(field,from,time,ratio){
 const to=sample(field,time,ratio).camera;
 const leg=W.directFlight(from,to,field,ratio);
 const gateFrom=from.gate??1,gateTo=to.gate??1;
 return {duration:leg.duration,camera(t,aspect=ratio,look=[0,0,1]){
    const cam=leg.camera(t,aspect);
    if(gateFrom!==gateTo){
       const u=clamp((t-.28)/.44,0,1);
       cam.gate=mix(gateFrom,gateTo,u*u*(3.-2.*u));
    }else cam.gate=gateFrom;
    if(look[0]||look[1]){
       const yaw=atan2(cam.front[0],-cam.front[2])+look[0];
       const pitch=clamp(asin(clamp(cam.front[1],-1,1))+look[1],-1.464,1.464);
       cam.front=[cos(pitch)*sin(yaw),sin(pitch),-cos(pitch)*cos(yaw)];
       cam.right=unit(cross(cam.front,[0,1,0]));cam.up=cross(cam.right,cam.front);
       cam.target=ray(cam.eye,cam.front,cam.distance);
    }
    // Portrait framing varies a little by chapter, including Tree
    // Fountain's broad branches. Fit to the live destination on resize.
    const fit=aspect===ratio?1:sample(field,time,aspect).camera.lens[1]/to.lens[1];
    const lens=cam.lens[1]*look[2]*fit;
    cam.lens=[lens*aspect,lens];
    return cam;
 }};
}
// Camera rate is independent of waterfalls, wildlife and wind.
W.circuit={sample,connect,chapters,segments,transport:W.transport,duration:length/fps,pace:1};
})();

