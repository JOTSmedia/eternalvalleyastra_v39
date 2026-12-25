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
 ['baal-interior',null,null],
 ['underwater-bathymetric',2466,2526],
 ['underwater-coral-reef',2566,2650],
 ['underwater-abyss',2694,2778]
];
// Keep the public edit references intact. The interactive route uses
// longer, individually timed transitions for doors, pools and long climbs.
// Each pair is seconds at the landmark and seconds to the following one.
const paceSheet=[
 [3,6.5],[1.5,0],[5,10.5],[3,2.5],[3.5,7],
 [3.5,6.5],[3,6.5],[3,8.5],[3,5],[3.5,9],
 [3,9.5],[4,7],[3.5,12],[4,10.5],[3.5,13],
 [3,9.5],[4,8.5],[3,7.75],[3.5,12.5],[4,4.75],
 [3.5,4],[3,4.5],[2.5,7.5],[3,13.5],[3.5,11],[3.5,16]
];
const fps=24;
let length=0;
const chapters=schedule.map(([id,first,last],index)=>{
 const [dwell,flight]=paceSheet[index],start=length/fps;
 length+=(dwell+flight)*fps;
 return {id,index,start,end:start+dwell,source:first==null?null:[first,last]};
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
const curve=W.cameraTrack;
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
 chapter([-1059,278,-680.21],[-1043,271.973,-689.136],[-960,240.123,-749.8],[-959.54,239.5,-749.8],.527),
 chapter([839,424,-752],[803,414,-746],[586,347,-982],[580,345,-983],.512,.508),
 chapter([620,334.318,-953.293],[620.524,334.349,-964.559],[620,346,-992],[621.7,347.248,-999.8],.654),
 chapter([466.271,324.73,-483.419],[414,296,-467],[112,216,-814],[126,215,-822],.525),
 chapter([256.539,114.161,-810.591],[264.174,113.96,-819.249],[261.89,113.96,-845],[288.98,113.67,-820.3],.693),
 chapter([1039.38,71.287,350.37],[1064.278,66.782,336.21],[1103.12,82.61,111],[1180,80.,111],.486,.449),
 chapter([632.6,62.181,153.627],[635.174,62.237,152.43],[656.18,61.7,141.121],[659.9,61.292,148.6],.632),
 chapter([1091.2,72.9,271.968],[1118,71.837,263.1],[1234.33,86.318,149.67],[1235.6,86.19,152.6],.518),
 chapter([1238.762,74.38,164.79],[1241.25,74.411,170.668],[1251.7,74.8,185.17],[1254.55,74.35,183.416],.744),
 chapter([962.462,52.4,1365.87],[974.361,50.357,1379.543],[1008.6,40.932,1357],[1009,40.691,1354.49],.544),
 chapter([1036.421,56.787,1242.11],[1051.1,50.183,1233.584],[1110,48.8,1230],[1110,48.446,1230],.532),
 chapter([1164.11,48.118,1322.627],[1176.316,42.71,1334.35],[1190,44.7,1410],[1190,44.51,1410],.527),
 chapter([1190,35.13,1397.3],[1189.62,35.04,1407.38],[1197.9,36.811,1414.718],[1194.6,36.489,1421.59],.702),
 chapter([1058.89,-12.423,1572.91],[1062.139,-12.018,1577.793],[1052.243,-10.525,1599.823],[1053.017,-10.696,1599.3],.685),
 chapter([1314.12,-16.444,1674.63],[1323.18,-17.34,1677.56],[1320,-16.473,1709],[1320,-16.5,1709],.704),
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
   [-6,87,708],[131,104,678],[217,107,625],[242,101,570],[229,91,542]],
 [[143,65.354,504],[113.1,74.412,516.391]],
 [[57,84.64,493],[29.5,96.75,442],[39,125.2,335],[72,148.817,201],[71,151,98],[45,136,36],[30,119,5]],
 [[-31,121,-16],[-113,175,-1],[-289,217,61],[-503,219,127],[-648,195,154],[-721,165,131]],
 positions('moorish-interior',0,-1),
 // The hall opens to a second court beyond the fountain.
 [[-789.162,116.392,-97.488],[-789.86,116.351,-105.5],[-790,117.456,-114.662],
  [-790,116.183,-126.5],[-790,116.16,-134.6],[-790.117,119.91,-148],[-798,143,-165],[-842,178,-184],[-923,221,-226],[-948,219,-289]],
 positions('kiva-interior',0,5),
 [[-900.22,186.41,-428.114],[-900,189.873,-430],[-900,194.41,-430],[-900,198.2,-430.29],
  [-905.3,224.,-441.5],[-955,304,-511],[-1034,315,-596],[-1063,292,-650]],
 [[-1004,316,-711],[-937,385,-726],[-789,463,-745],[-403,572,-749],[-58,591,-702],[345,525,-639],[648,466,-617],[794,438,-662]],
 positions('cathedral-interior',1,-1),
 // Continue down the nave. Round the pews and look through the
 // west portal before turning south over the gorge towards the falls.
 [[620.21,334.661,-978.25],[619.78,335.214,-987.413],[618.285,335.44,-995.041],
  [615.64,335.468,-998.814],[610.681,335.493,W.transept+.328],[604,335.377,W.transept],
  [597,335.253,W.transept],[586.23,336.998,W.transept],[571.927,345.222,-998],
  [549.68,367.374,-971],[538,418,-895],[545.76,438.7,-706],[561,392,-568],
  [535,357.4,-501],[498,335,-483]],
 positions('underwater-plunge-pool',2,-1),
 [[269.14,114.349,-814.106],[270.111,114.633,-802.069],[267.89,114.975,-787.342],[265.11,116.62,-776.66],
   [264.9,120.49,-772.34],[271,127,-759.88],[282,140.382,-727.49],
   [361.633,203.197,-638.42],[540,249,-393],[673,212,-111],[837.1,153.,222.37],[941.6,112,341.62],[1007,83.39,354]],
 // Steepen the last few metres through the surface. Gliding along
 // it makes nearby ripples move sideways past the eye in one frame.
 [[1068.99,76.73,298.6],[1042,89.3,251],[929,114,215],[780,153,227],[646,126,255],
   [594,100,241],[577,85,201],[591,76,174],[608,69.22,164.7],[617.267,65.977,160.491],[621.15,66.574,158.923],
   [623.347,62.759,158.19],...positions('underwater-koi',13)],
 [[636.011,64.147,151.826],[641,69.26,152.8],[657.89,75.47,156.237],[690,78,161],[747.2,79.6,169.52],[837,89,210],[944,95,262],[1030,84,276.12]],
 [...positions('pagoda-interior',1,5),[1227.462,74.12,168.48],[1234.121,74.21,166.12]],
 // Cross the tatami towards the altar, bank onto the lake gallery
 // and ride out above the shore. The eastern slope stays on our left.
 [[1240.1,74.481,174.742],[1236.364,74.26,179.972],[1235.096,74.095,186.28],[1235.081,74.19,193.571],
  [1235.85,76.4,203.55],[1233.748,101.62,227.18],[1188,134,296],[1073,179,464],[923,199,730],
  [835,154,987],[854,114,1201],[919.1,74.6,1322]],
 [[994.56,60.239,1360.37],[1012.871,75.143,1322.95],[1009,71.53,1283],[1019,62,1255]],
 [[1071.43,61.18,1238.92],[1092.38,78.1,1252.612],[1132,78.19,1261],[1156,61,1292]],
 [[1187.21,38,1357.2],[1190,36.4,1371.2],[1190,35.51,1384],[1190,35,1395.3]],
 [[1189.121,35.02,1413.8],[1190,35.13,1421.12],[1190,35.38,1432.2],[1190,37.2,1446.977],
 [1183.845,41.11,1466.117],[1168.2,42.43,1488.23],[1135.26,38.7,1508.926],
  [1108.184,29.487,1529.067],...positions('underwater-bathymetric',5)],
 // Stay in midwater across the shelf. A high line just 2 m beneath
 // the surface makes the wave crests race past in portrait view.
 [[1062.73,-9.272,1579.81],[1065.12,-6.116,1583.321],[1070,-3.893,1595.5],[1084,-3.861,1617.2],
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
  6:[0,0,46,14],7:[49,14,0,0],8:[0,0,22,9],9:[15,3.6,0,0],10:[38,68,0,0],
  11:[0,0,24,10],12:[32,19.4,0,0],13:[0,0,115,16.5],14:[88,13,59,47],
  15:[71,38,39,13],16:[22,17,51,42],17:[0,0,49,10],18:[53,13,52,40],
  19:[31,22,0,0],21:[0,0,19,9],22:[32,11,18,9],23:[53,18,44,16],24:[64,11,36,20],
  25:[39,34,0,0]
};
// Some transitions pass a second near object well away from a door.
// Each cue limits speed in metres/s at a distance down the rail. The
// shared acceleration envelope rounds the run in and out of each cue.
const narrows={
  12:[[56,8.45]],            // turn and west portal
  13:[[372,18]],             // lip of the falls basin
  16:[[147,51]],             // low pass over the lake
  24:[[197,27],[249,25]]    // ride down the edge of the reef
};
const crossings={13:118,14:118,15:64,16:64,22:0,25:0};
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
       const near=(index===14||index===16||index===25)?dist<meters*.5:dist>meters*.5;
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
    if(travel&&(index===23||index===24)){
       const reef=index===24;
       const scan=ease(t/(reef?.381:.364),.43)*ease((1-t)/(reef?.373:.394),.43);
       yaw-=(reef?.858:1.107)*scan;
       const dive=ease((t-(reef?.192:.141))/(reef?.295:.291),.413)*ease((1-t)/.319,.414);
       pitch-=(reef?.692:.092)*dive;
    }
    if(travel&&index===25){
       // Catch the brighter water ahead on the way up, then level
       // before breaking the surface and banking toward the gate.
       const rise=ease(t/.221,.44)*ease((.416-t)/.211,.44);
       pitch+=.49*rise;
       yaw-=.171*rise;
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
// The operator looks ahead of a bend, not at the next postcard. These
// are signed bearings in degrees along the continuous five-minute rail.
// They also describe where to *keep* a subject while tracking past it.
// Round changes of angular speed (integral of a smoothstep). This gives
// continuous angular acceleration even if a cue falls between two frames,
// with no angle flips or frame-dependent steering at a standstill.
function headingTrack(keys,radius=.97){
 const slopes=keys.map(([t,a],i)=>i?(a-keys[i-1][1])/(t-keys[i-1][0]):0);
 slopes.push(0);
 return seconds=>{
    let value=keys[0][1];
    for(let i=0;i<keys.length;i++){
       const [t,a]=keys[i],x=seconds-t;
       if(x>=radius){value=a+slopes[i+1]*x;continue}
       if(x<=-radius)break;
       const u=.5+.5*x/radius;
       value+=(slopes[i+1]-slopes[i])*radius*2*u*u*u*(1-.5*u);
    }
    return value*PI/180;
 };
}
const pan=headingTrack([
 // Beyond the gate, take the wide east bend so the bridge appears ahead.
 [16,0],[18.65,0],[21.52,32],[22.34,10.9],[24.8,-52],[26.61,-94],[29.5,-105.37],
 [32,-103.24],[34.53,-109.91],[35.68,-98],[39.94,1],[42.48,-10.96],[46.18,-2.39],
 [49.28,-87.25],[49.87,-83.7],[52.58,-11.86],[55.5,.11],[62,0],
 // North court, hearth opening and canyon rim.
 [64.23,-7],[65.87,1],[67.95,0],[69.78,-38.12],[70.67,-33.1],[73.66,28.7],
 [76.8,26.71],[78.66,28.2],[81.48,.13],[84.54,-4.34],[85.98,7.4],[87.5,0],
 [89.88,-34.04],[90.69,-31],[94.13,55.99],[97,55.07],[99.11,86],[101.24,85],
 // Set up for the nave from the far side of the valley. Exit west,
 // turn south over the cliffs and pick up the falls across the shoulder.
 [106.32,-47.05],[110.5,-43.25],[112.25,-41],[116.74,0],[119.46,1.05],
 [121.37,-12.4],[124.68,-96.04],[126.56,-132.76],[128.41,-141.56],
 [132.98,-46.96],[137,-38.82],[138.98,-32.06],[141.06,-29.5],[143.17,-5.55],
 // Pan right underwater before following the current out of the gorge.
 [146.56,2.48],[150.89,106.31],[153.48,165.74],[155.46,169.34],[158.37,144.25],
 [161.46,76.24],[164.15,14.54],[166.45,19.36],[169.86,-53.4],[170.38,-52.71],
 [175.29,64.8],[177.34,65.47],[180.5,81.9],[184.97,98.2],[186.88,80.8],[189.5,48.34],
 // East into the lake room, turning to the altar and then the shore.
 [192,46.77],[193.49,41.2],[196.9,81.57],[200.14,147.18],[202.91,147.61],
 [204.98,192.65],[206.71,181.45],[209.18,209.17],[211.14,199.33],[212.59,161.15],
 [215.84,81.68],[219.75,54.98],[222.19,23.63],[224.82,77.81],[228,87.1],
 // The northern portico and cedar doors line up with the sea beyond.
 [232,163.84],[235.7,170.85],[238.61,177.14],[241,133.72],[243.21,182.46],
 [245.51,230.41],[246.73,225],[249.5,196.29],[252.5,202.7]
]);
const tilt=headingTrack([
 [16,.1],[20.15,7.1],[23.12,-10.5],[26.5,-6.67],[29.5,-5.98],[32,-4.36],[35.5,-2.6],
 [39.62,-15],[42.55,-13.9],[46,-13.5],[48.71,-4.82],[52.5,-8.54],[55.5,-7.57],
 [58.47,-1.04],[62,5.16],[64.04,7.6],[67.29,1.37],[70.13,12.5],[73.61,-9.45],
 [76.44,-10],[81.5,0],[84.07,-2.45],[87.91,40.6],[89.32,25.26],[93.94,-17.6],
 [96.48,-16],[98.46,8],[99.7,6],[102.64,-7],[106.36,-12.8],[110.5,-12.1],[114.11,-17.72],
 [115.96,4.43],[117.62,16.76],[119.5,19],[123.94,0],[125.83,8.71],[129.04,-19.4],
 [133,-12.7],[137,-9.99],[139.6,-24],[141.38,-11.9],[143.86,-11.68],[147.5,-.26],
 [151,.41],[154,7.2],[157.93,3.8],[160,-7.11],[164,2.6],[167,2.6],[169.7,-10.21],
 [171.38,-11.06],[172.95,2.3],[174.62,1.01],[176.5,-1.07],[180.5,-2.23],[182.54,2.73],[186.48,-5.04],
 [189,4.16],[192,5.06],[196.69,.24],[199.78,2.38],[202,1.6],[205.24,1.88],
 [207.12,9.73],[210.11,-7.97],[213.03,-14],[216,-13.31],[219.75,-13.16],
 [221.55,-6.83],[224.83,-5.67],[228,-1.19],[230,-8.91],[232,-2.54],[235,1.43],
 [238.31,4.05],[241.44,7.17],[243.41,2.35],[245.77,-14.25],[247.57,-13.05],[249.51,4.1],[252.5,3.22]
]);
// Feather the ends into the opening and the three open-ocean dives.
function steer(state,t){
 const w=ease((t-15.2)/1.74,.37)*ease((252.31-t)/2.69,.41);
 if(!w)return;
 state.yaw+=angle(state.yaw,pan(t))*w;
 state.pitch=mix(state.pitch,tilt(t),w);
}

// Use room treatments only in the enclosed space. The geometry, sky,
// shadow map, material time and camera remain shared across thresholds.
function room(x,y,z){
 const near=(a,b,r,h)=>Math.abs(x-a)<r&&Math.abs(z-b)<r&&y<h;
 if(near(-790,-97.375,16.35,131))return W.rooms['moorish-interior'];
 if(near(-900,-430,29.56,192.75))return W.rooms['kiva-interior'];
 if(near(1250,170,20.73,90))return W.rooms['pagoda-interior'];
 if(Math.abs(x-1190)<20.08&&Math.abs(z-1408.198)<12.906&&y<48.25)return W.rooms['baal-interior'];
 if(Math.abs(x-620)<19.9&&z< -944.27&&z> -1041.36&&y<362)return W.rooms['cathedral-interior'];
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
 steer(state,now);
 // Begin the portrait reframe outside the cathedral and unwind it
 // on the way down. The eye still follows the same continuous curve.
 const falls=chapters[13].start;
 const apron=ease((now-falls+4.7)/4.7,.31)*(1.-ease((now-falls-4.)/5.,.31));
 const narrow=apron*(1.-W.cataractFrame(aspect));
 // During the descent, bring the gate up into view before reaching
 // the coast. Release the tilt slowly as the camera levels at the door.
 const approach=ease((now-2.71)/3.55,.453)*(1.-ease((now-6.26)/3.24,.456));
 const tree=ease((now-chapters[5].start+3.35)/3.35)*(1.-ease((now-chapters[5].end)/3.6));
 const gate=ease((now-chapters[2].start)/3.41,.454)*(1-ease((now-chapters[25].start)/6,.481));
 state.yaw+=.271*narrow;
 state.pitch-=.171*approach;
 const spires=chapters[11];
 const facade=ease((now-spires.start+3.4)/3.4)*(1-ease((now-spires.end)/2.82));
 state.lens*=1+facade*clamp(.422/aspect-1,0,.361);
 const camera=compose(field,state,aspect,look,gate,tree);
 camera.routeTime=now;
 return {camera,chapter:chapters[s.index],next:chapters[(s.index+1)%chapters.length],travel:s.travel,
   fraction:(frame-s.from)/(s.to-s.from)};
}
const portraitFit=aspect=>1+min(1.122,max(0,1.175/aspect-1)*.616);
function compose(field,state,aspect,look,gate,tree){
 const {eye,depth:distance}=state,[x,y,z]=eye;
 const yaw=state.yaw+look[0],pitch=clamp(state.pitch+look[1],-1.464,1.464);
 const front=[cos(pitch)*sin(yaw),sin(pitch),-cos(pitch)*cos(yaw)];
 const right=unit(cross(front,[0,1,0])),up=cross(right,front);
 const target=ray(eye,front,distance);
 const bed=field.height(x,z),level=field.height(x,z,true);
 const wet=level>bed+.478,waterline=wet?level:0,depth=wet?level-y:-5;
 const submerged=clamp((depth+.292)/1.084,0,1);
 const fit=portraitFit(aspect);
 const lens=state.lens*fit*look[2]*(1.+tree*clamp(.414/aspect-1.,0,.412));
 return {eye,target,front,right,up,lens:[lens*aspect,lens],gate,distance,waterline,depth,submerged,underwater:depth>0,inside:room(x,y,z)};
}

// The opening programme covers the same stops in one minute. Keep the
// calm speed of people, leaves and water. Nearby subjects share a camera
// move. For distant views, the incoming camera has a short preroll and
// both views draw from the same live world during the dissolve.
// Leave a quarter-second allowance for frame scheduling at the seam.
const spans=[2.5,1.5,2.75,1.5,2.625,2.75,2,2.75,2,2,2,2,3,2.5,1.875,2.25,2,1.875,2.5,3.5,1.75,2.5,2.75,2.125,2.25,2.5];
let runtime=0;
// Explicit underwater selections land in the water. Continuous playback
// keeps the approach above it, including the full waterline crossing.
const arrivals=new Map([[14,.875],[16,1.125],[23,1.]]);
const stops=chapters.map((c,i)=>{
 const start=runtime;
 runtime+=spans[i];
 return {...c,start,end:runtime,arrival:start+(arrivals.get(i)||0)};
});
const overlap=.45;
const takes=[];
function take(first,last,[a,b],via=[],options={}){
 const start=stops[first].start,end=stops[last].end;
 const path=curve([a.p,...via,b.p]),arc=angle(a.yaw,b.yaw);
 // A little forward drift through the join keeps motion alive while
 // easing to a lower screen speed when two shapes share the frame.
 function frame(field,time,aspect,look,bottom=1){
    const t=clamp((time-start+overlap)/(end-start+overlap),0,1);
    const f=options.progress?options.progress(t):ease(t,.217)*.639+.361*t;
    const eye=path(f),head=ease(t,.301)*.73+.27*t;
    const yaw=a.yaw+arc*head;
    const pitch=mix(a.pitch,b.pitch,head);
    const lens=mix(a.lens,b.lens,head);
    const depth=mix(a.depth,b.depth,f);
    const gate=first===1?ease((time-stops[2].start+.56)/1.40,.442):first===0?0:1;
    const narrow=first===13?1-W.cataractFrame(aspect):0;
    const view={eye,yaw:yaw+.271*narrow,pitch,lens,depth};
    if(first===11)view.lens*=1+clamp(.372/aspect-1,0,.265);
    if(options.frame)options.frame(view,t,aspect,bottom);
    const cam=compose(field,view,aspect,look,gate,first===5?1:0);
    cam.take=first;cam.routeTime=time;
    return cam;
 }
 takes.push({first,last,start,end,frame});
}
// Integral of a smooth slowdown. Give the architecture time to pass
// by the edges of the lens while keeping momentum through the door.
function approach(cruise,by){
 return {progress(t){
    const q=min(1,t/by);
    return t*cruise+(1-cruise)*q*(2+q*q*(q-2));
 }};
}
// A high approach, then through the open doors. Stay centred between
// the moving leaves until the whole lens has cleared the threshold.
// Approach along the estuary from the west. Keep the gate above the
// tour controls as the bridge leads the eye to the northern headwaters.
take(0,0,chapter([-186,347,1494],[-165,269,1345],[-79,78,497],[-101.5,90,650],.462,.478),[],{
 frame(view,t,aspect,bottom){
    const narrow=clamp((.936-aspect)*2.081,0,1);
    view.lens*=1.-.203*narrow;
    view.yaw-=.029*narrow;
    // Leave the gate steps above the actual controls, including a
    // landscape phone with a short display. A soft limit prevents
    // an abrupt change of pitch at the crossover.
    if(bottom<.886){
       const [x,y,z]=view.eye;
       const along=(-120-x)*sin(view.yaw)+(z-883)*cos(view.yaw);
       const limit=atan2(17.-y,along)+Math.atan((2*bottom-1)*view.lens*portraitFit(aspect));
       const gap=abs(view.pitch-limit),s=max(0,.042-gap);
       view.pitch=min(view.pitch,limit)-s*s/.168;
    }
 }
});
take(1,2,chapter([-118.54,32.611,958.84],[-120,25.001,826.802],[-120,42.91,845],[-120,28.95,750],.597,.612),
 [[-118.678,29.924,923],[-119.93,25.427,870],[-120,24.721,848]],
 approach(.657,.745));
// Follow the current over the broken riffle, then rise in front of
// the glass lantern. Stay low and let the wet slabs lead into frame.
take(3,4,chapter([191.711,60.166,497.044],[83.623,80.914,513.241],[22,44.376,536],[5,66.828,540.27],.338,.43),
 [[168.338,63.161,504.611],[148.13,67.071,509.06],[120.871,74.278,512.24],[99.75,79.1,513.29]],{
    progress:t=>t*(.741+t*(1.268-1.009*t)),
    frame(view,t,aspect){
       // Pull back symmetrically around the viewing ray on phones.
       const width=aspect*(1+min(1.122,max(0,1.175/aspect-1)*.616));
       const fit=max(1,1.771/width);
       const offset=min(1.67,1.+.489*(fit-1.));
       const x=view.eye[0],z=view.eye[2],extra=90.*(offset-1.);
       view.eye=[x+extra,view.eye[1]+(offset-1.)*(7.+7.*t),z];
       view.depth+=extra;
       const arc=t*t*(3.-2.*t);
       // Looking downstream places the sun to the left of the pier.
       // Ease the pan on tall screens as the farther bank narrows.
       const swing=.094-.036*clamp((1.62-aspect)/1.1,0,1);
       view.yaw=atan2(8.2-view.eye[0],z-540.)-.027+swing*arc;
       view.pitch-=.041*arc;
       view.lens*=fit/offset;
    }
 });
// Follow the spillways toward the lower forks. Keep the afternoon
// sun in the right canopy and leave the basin legible underneath.
take(5,5,chapter([41.19,116.39,-131.92],[24.17,108.02,-120.51],[0,105.63,-70],[0,103.12,-70],.604,.619),[],{
 frame(v,t,aspect,bottom){
   const portrait=clamp((1.051-aspect)*1.624,0,1);
   v.pitch+=portrait*(.073+.032*t);
   v.lens*=1.+portrait*.019;
   // The visitor should see where the cascades meet the pool,
   // including when the controls occupy more of a shallow screen.
   const [x,y,z]=v.eye;
   const along=(z+70)*cos(v.yaw)-x*sin(v.yaw);
   const edge=clamp(bottom-.016,.673,.864);
   const limit=atan2(88.6-y,along-19.4)+Math.atan((2*edge-1)*v.lens*portraitFit(aspect));
   const shoulder=max(0,.066-abs(v.pitch-limit));
   v.pitch=min(v.pitch,limit)-shoulder*shoulder/.264;
 }
});
take(6,6,chapter([-775.94,141.5,89.26],[-789.8,132.75,48.43],[-790,123,-48],[-790,121.3,-60],.546,.593));
// Hold the fountain in the lower field before passing the jet.
// The north arcade is the exit, so the camera never has to reverse.
take(7,7,chapter([-790,115.81,-81.87],[-790,117.272,-113.937],[-790,118.83,-104],[-790,117.3,-131],.735,.769),
 [[-789.338,116.082,-90],[-788.98,116.624,-97.74],[-789.97,116.87,-107]],
 {progress:t=>t*(.556+.444*t)});
take(8,8,chapter([-958.317,215.125,-327.46],[-930.81,201.3,-346.49],[-888,186.98,-429],[-888.1,186.67,-431],.548,.552));
// Enter on the open side of the table. Keep the fire in the left
// half of the frame as the offering cloth passes on the right.
take(9,9,chapter([-911.226,184.378,-414.344],[-907.193,184.941,-422.785],[-899.651,184.71,-429.044],[-899.363,184.864,-429.172],.561,.674));
take(10,10,chapter([-878.96,268.891,-825.442],[-901.73,257.927,-809.5],[-957,247.16,-745],[-958.36,248.8,-745],.552,.587));
take(11,11,chapter([753.8,415.3,-656.48],[713.53,389.12,-720.9],[529.4,361.7,-957],[546,362.68,-964],.408,.411),[],{
 frame(v,t,aspect){
   // The ridge and the nave share a frame. Re-centre the rose
   // window in tall windows without cropping the upper towers.
   v.yaw+=.19*clamp((1.42-aspect)*1.12,0,1);
   // On wider screens leave room for the lower steps as the camera
   // draws level with the towers. Tall screens already have headroom.
   const terrace=ease(clamp((aspect-.56)/.606,0,1),.196);
   v.pitch-=.046*terrace;
   v.lens*=1+.207*terrace;
 }
});
// See the length of the nave in the direction of the altar. The west
// turn and the climb above the terrace are on the spatial flight.
take(12,12,chapter([620,334.441,-946.52],[620,335.975,-989.317],[620,345,-987.11],[620,341.17,-1019.4],.657,.723),
 [[620.1,334.811,-965.342]]);
take(13,13,visits[13]);
// Cross each waterline on a single shot after the incoming dissolve.
// A downward arc flattens gradually to reveal the wildlife at eye level.
function immersion(rate,lead){
 return {progress(t){
    // Give the lens time to meet the first crest and pass beneath the
    // spray. Pick up speed below, gliding into the school or the arch.
    const u=clamp((t-lead)/(1-lead),0,1);
    return rate*t+(1-rate)*u*u*(3-2*u);
 }};
}
// Descend upstream into the clear lane between the boulders.
// Leave the turning trout in silhouette against the cataract.
take(14,14,chapter([249.722,119.653,-817.282],[254.398,113.467,-824.966],[255.217,110.63,-842.511],[256.313,112.478,-839.391],.598,.596),
 [[252.297,115.431,-821.149],[253.493,114.015,-823.173]],immersion(.662,.263));
// Skim beneath the cherry. The shallow bed, koi and cascade
// give three scales of parallax as the last fork clears the frame.
take(15,15,chapter([1076.828,66.271,368.217],[1078.419,65.854,364.407],
 [1158.3,66.79,122],[1169,68.83,111],.479,.454),[],{
    frame(v,t,aspect){
       const width=portraitFit(aspect)*v.lens*aspect;
       const need=clamp((.753-width)/.225,0,1);
       v.yaw+=need*.086;
       v.lens*=max(1.,.551/width);
       v.pitch+=need*.029;
    }
 });
take(16,16,chapter([629.501,65.215,155.277],[635.56,62.199,152.43],[654.6,60.34,143.12],[659.9,61.74,147.6],.651,.652),
 [[631.81,63.177,154.083],[633.924,62.249,153.12]],immersion(.745,.301));
// Come across the lower lake on a shallow descent. The opening
// between the gateposts stays to the left of the pagoda and the
// reflection grows into view as the camera approaches the surface.
take(17,17,chapter([1097.3,68.148,304.86],[1110.5,66.64,288.42],
 [1215.32,78.23,134.922],[1217.04,78.1,128.21],.438,.473),[],{
    frame(v,t,aspect){
       const width=portraitFit(aspect)*v.lens*aspect;
       v.pitch+=.028;
       v.yaw-=.012*clamp((.798-width)/.225,0,1);
       v.lens*=max(1.026,.602/width);
    }
 });
take(18,18,chapter([1231.46,74.225,164.65],[1241.15,74.341,171.552],[1252.13,75.21,184.37],[1250.18,74.21,185.16],.685,.731));
// Enter with the causeway in the far left of the frame. Descend
// towards Kaya, turning as we cross the steps to clear the portico.
take(19,19,chapter([962.81,59.61,1390.52],[978.61,48.194,1365.62],
 [986.68,48.76,1340.44],[1006.35,42.76,1354.93],.584,.516),
 [[966.41,55.79,1381.19],[971.89,51.426,1372.53],[975.42,49.26,1368.211]],{
    frame(v,t,aspect,bottom){
       const portrait=clamp((1.72-aspect)*.899,0,1);
       v.yaw+=portrait*(.418-.267*ease(t,.441))+.038*clamp((.49-aspect)*6.,0,1);
       v.lens*=1.+.131*clamp((.425-aspect)*9.,0,1);
       v.pitch+=.031*portrait-.014*(1.-portrait)*t;
       const [x,y,z]=v.eye;
       const packed=clamp((.776-bottom)/.17,0,1)*clamp((aspect-.47)/.201,0,1);
       // Leave the face in the gap between the top two controls on
       // short views, even before the camera crosses the causeway.
       const gaze=atan2(1006.-x,z-1358.);
       v.yaw=mix(v.yaw,gaze,packed*packed*(3.-2.*packed));
       const along=(1010.-x)*sin(v.yaw)+(z-1360.)*cos(v.yaw);
       // Solve the angle between the paw line and the far ear for the
       // space left above the player. Shallow phones need a wider lens
       // during the approach. Ease the fit to avoid a change of speed.
       const top=.132+.113*clamp((.808-bottom)*8.2,0,1);
       const edge=clamp(bottom-.023,.481,.827);
       const low=atan2(33.22-y,along-5.71);
       const high=atan2(52.51-y,along-(4.43-2.53*Math.tanh((y-52.51)*.56)));
       const a=1.-2.*top,b=2.*edge-1.,span=Math.tan(high-low);
       // The extreme silhouettes on a short display tighten together
       // near the island. Lead the measured angular span with a smooth
       // outer arc so the lens can open before that final turn.
       const arc=.383+.486*t*t*(1.528-.528*t);
       const c=mix(span,max(span,arc),clamp((.666-bottom)*6.31,0,1));
       const need=2.*c/(a+b+Math.sqrt((a+b)*(a+b)+4.*a*b*c*c));
       const fit=portraitFit(aspect);
       const shoulder=.104+.247*clamp((.676-bottom)*6.64,0,1);
       const spare=max(0,shoulder-abs(v.lens*fit-need));
       const width=max(v.lens*fit,need)+spare*spare/(4.*shoulder);
       v.lens=width/fit;
       const limit=low+Math.atan(b*width);
       const crest=high-Math.atan(a*width);
       const mid=(limit+crest)*.5,slack=(limit-crest)*.5;
       v.pitch=mid+slack*(v.pitch-mid)/Math.hypot(slack,v.pitch-mid,.023);
    }
 });
take(20,20,visits[20]);
// Start outside on the north side. Leave the room on its seaward side.
take(21,22,chapter([1183.32,45.57,1330.42],[1190,36.149,1423.44],[1190,48.53,1405],[1190,36.51,1452],.647,.728),
 [[1188.42,38.872,1358.7],[1189.84,36.293,1380.1],[1189.519,36.541,1395],[1189.685,35.911,1404.6],[1190,36.189,1420.7]],
 {...approach(.624,.394),frame(v,t,aspect){
    // Ease the turn past the north columns. Follow the winged sun
    // on the east wall before turning towards the open sea.
    const portrait=clamp((1.32-aspect)/.84,0,1);
    v.yaw+=.053*sin(t*PI)*(1.-.825*ease((t-.232)/.317));
    v.yaw-=(.613+.142*portrait)*ease((t-.222)/.368,.174)*ease((1.065-t)/.498,.197);
    v.lens*=1+(.078-.129*portrait)*ease((t-.355)/.247)*ease((1.-t)/.343);
    v.pitch+=(.045-.013*ease((t-.362)/.272))*sin(PI*t);
 }});
// Cross nearly vertically above the first submerged steps.
take(23,23,chapter([1062.277,1.626,1568.81],[1060.932,-10.525,1579.81],[1051.27,-6.01,1598.78],[1052.84,-11.419,1599.3],.694,.7),
 [[1061.764,-3.49,1571.962],[1060.927,-8.249,1575.766]],immersion(.361,.348));
take(24,24,visits[24]);
take(25,25,visits[25]);
function minute(field,time,aspect=16/9,look=[0,0,1],bottom=1){
 const now=time>=runtime?0:max(0,time);
 const index=takes.findIndex(q=>now<q.end);
 const a=takes[index],b=takes[(index+1)%takes.length];
 const camera=a.frame(field,now,aspect,look,bottom);
 const leadIn=a.end-now;
 if(leadIn<overlap){
    const amount=(overlap-leadIn)/overlap;
    camera.dissolve={camera:b.frame(field,b.start-leadIn,aspect,look,bottom),progress:amount,alpha:amount*amount*(3-2*amount)};
 }
 const chapter=stops.find(c=>now<c.end);
 return {camera,chapter,next:stops[(chapter.index+1)%stops.length],travel:false,fraction:(now-chapter.start)/(chapter.end-chapter.start)};
}

// The visitor controls follow the same view as the depth picker. A
// paused frame, scrub or handoff always has one readable image. At
// slow speed reduce the span in tour time so the fade still lasts less
// than half a second on the visitor's clock.
function present(field,time,aspect=16/9,look=[0,0,1],speed=1,running=true,bottom=1){
 const frame=minute(field,time,aspect,look,bottom);
 const {camera,next}=frame,join=camera.dissolve;
 // Prepare the next fixed shadow projection before two views have
 // to be drawn together. Keep this out of paused frames, free flight
 // and secondary poses. It does not advance the animation clock.
 if(!join&&running&&camera.take!=null){
    const i=takes.findIndex(q=>q.first===camera.take);
    const left=takes[i].end-overlap-camera.routeTime;
    if(left>=0&&left<.115*speed){
       const b=takes[(i+1)%takes.length];
       camera.lightAhead=b.frame(field,b.start-overlap,aspect,look,bottom);
    }
 }
 if(!join)return frame;
 const width=clamp(speed,.125,1);
 const f=clamp(.5+(join.progress-.5)/width,0,1);
 if(f>=.5){
    frame.chapter=next;
    frame.next=stops[(next.index+1)%stops.length];
    frame.fraction=0;
 }
 if(!running||f===0||f===1){
    delete camera.dissolve;
    if(f>=.5)frame.camera=join.camera;
 }else join.alpha=f*f*(3-2*f);
 return frame;
}


// A change to the next stop during its final approach should carry
// on through the same opening. Returning to the outer entry camera
// would first lift over the building or move away from its doorway.
function finishApproach(field,from,to,time,ratio,destination,bottom){
 const start=from.routeTime;
 const span=time-start;
 if(!(span>0&&span<=5.5))return;
 // A pre-roll can show the next camera before its exact cut time.
 // In that case the visible take owns the path, not the chapter clock.
 const shot=destination===minute&&from.take!=null&&from.take===to.take&&
    takes.find(q=>q.first===from.take);
 if(!shot&&(destination!==sample||from.take!=null||chapters[locate(start).index+1]?.start!==time))return;
 const cameraAt=(t,aspect,look=[0,0,1])=>shot?shot.frame(field,t,aspect,look,bottom):sample(field,t,aspect,look).camera;
 const original=cameraAt(start,ratio);
 if(hypot(...sub(original.eye,from.eye))>.0001)return;
 const heading=c=>atan2(c.front[0],-c.front[2]);
 const pitch=c=>asin(clamp(c.front[1],-1,1));
 const yaw=angle(heading(original),heading(from));
 const tilt=pitch(from)-pitch(original);
 const zoom=Math.log(from.lens[1]/original.lens[1]);
 // Preserve a hand turn or zoom at handover. Allow time to recenter
 // even when the last few metres would otherwise take a single frame.
 const seconds=max(span,1.92*hypot(yaw,tilt),2.08*abs(zoom));
 return {duration:seconds*1000,continuous:seconds===span,landing:to.eye,departure:0,arrival:1,
    camera(t,aspect=ratio,look=[0,0,1]){
       const weight=1-ease(t);
       const offset=[yaw*weight+look[0],tilt*weight+look[1],Math.exp(zoom*weight)*look[2]];
       return cameraAt(mix(start,time,t),aspect,offset);
    }};
}

// A visitor choosing a different stop gets one direct approach from
// the last displayed eye. Keep the authored curve when the visitor is
// already making that approach. Elsewhere, fly directly to the new view.
function connect(field,from,time,ratio,bottom=1){
 const destination=this?.sample||minute;
 const to=destination(field,time,ratio,undefined,bottom).camera;
 const approach=finishApproach(field,from,to,time,ratio,destination,bottom);
 if(approach)return approach;
 const leg=W.directFlight(from,to,field,ratio);
 const gateFrom=from.gate??1,gateTo=to.gate??1;
 return {duration:leg.duration,landing:to.eye,departure:leg.departure,arrival:leg.arrival,camera(t,aspect=ratio,look=[0,0,1],limit=bottom){
    const cam=leg.camera(t,aspect);
    if(gateFrom!==gateTo){
       const u=clamp((t-.28)/.44,0,1);
       cam.gate=mix(gateFrom,gateTo,u*u*(3.-2.*u));
    }else cam.gate=gateFrom;
    // A phone may rotate midway through a jump. Match the framing
    // at the new aspect without changing the departure bearing.
    const adjusted=aspect===ratio&&bottom===limit?to:destination(field,time,aspect,undefined,limit).camera;
    const blend=t*t*(3.-2.*t);
    const heading=d=>atan2(d.front[0],-d.front[2]);
    const elevation=d=>asin(clamp(d.front[1],-1,1));
    if(look[0]||look[1]||adjusted!==to){
       const yaw=heading(cam)+look[0]+blend*angle(heading(to),heading(adjusted));
       const pitch=clamp(elevation(cam)+look[1]+blend*(elevation(adjusted)-elevation(to)),-1.464,1.464);
       cam.front=[cos(pitch)*sin(yaw),sin(pitch),-cos(pitch)*cos(yaw)];
       cam.right=unit(cross(cam.front,[0,1,0]));cam.up=cross(cam.right,cam.front);
       cam.target=ray(cam.eye,cam.front,cam.distance);
    }
    // Portrait framing varies a little by chapter, including Tree
    // Fountain's broad branches. Fit to the live destination on resize.
    const fit=mix(1,adjusted.lens[1]/to.lens[1],blend);
    const lens=cam.lens[1]*look[2]*fit;
    cam.lens=[lens*aspect,lens];
    return cam;
 }};
}
// Camera rate is independent of waterfalls, wildlife and wind.
W.scenic={sample,connect,chapters,segments,transport:W.transport,duration:length/fps};
W.circuit={sample:minute,present,connect,chapters:stops,takes,overlap,transport:W.transport,duration:runtime,pace:1};
})();

