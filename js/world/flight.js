'use strict';
(() => {
// Ordinary picks are point to point. The only lateral waypoints are the
// few metres needed to fit through an actual doorway. Named scenic routes
// and the continuous tour follow their own camera paths.
const W=EV.world;
const {min,max,abs,sin,cos,hypot,atan2,asin,ceil}=Math;
const {clamp,mix,sub,cross,ray}=W;
const soft=x=>{const t=clamp(x,0,1);return t*t*(3-2*t)};
const azimuth=front=>atan2(front[0],-front[2]);
const delta=(from,to)=>atan2(sin(to-from),cos(to-from));
// Integrate a smooth acceleration and deceleration, with a constant
// speed in between. A shorter ramp leaves more time for a wide turn.
function advance(t,edge){
 const ramp=v=>v*v*v/(edge*edge)*(1-.5*v/edge);
 return (t<edge?ramp(t):t>1-edge?1-edge-ramp(1-t):t-edge*.5)/(1-edge);
}
const pitchOf=front=>asin(clamp(front[1],-1,1));
function look(yaw,tilt){
 const front=[cos(tilt)*sin(yaw),sin(tilt),-cos(tilt)*cos(yaw)];
 const right=[cos(yaw),0,sin(yaw)];
 return {front,right,up:cross(right,front)};
}
const facades=[
 // x, z, radius, clear altitude for the crossing, in scene metres.
 [-120,845,66,74],[0,540,105,118],[0,-70,112,163],
 [-790,-51,140,203],[-900,-430,78,271],[-956,-751,83,323],
 [620,-982,142,467],[1235,166,61,168],[1035,1360,90,107],
 [1112,1226,74,107],[1190,1414,96,110],
 [250,-863,131,363],[304,-1420,128,664]
];
const doorways={'moorish-interior':3,'cathedral-interior':5,'kiva-interior':3,'pagoda-interior':4,'baal-interior':3};
// A flight can be redirected at any point under a roof. Extend the
// room test to the sheltered porches beyond the optical room boundary.
function passage([x,y,z]){
 if(y>112&&y<131&&abs(x+790)<4.5&&z< -36&&z> -144)return 'moorish-interior';
 if(y>331&&y<357&&(abs(x-620)<3.85&&z< -937&&z> -1013||
    abs(z-W.transept)<4&&x>588&&x<620))return 'cathedral-interior';
 if(y>181&&y<196&&hypot(x+900,z+430)<36)return 'kiva-interior';
 if(y>71&&y<89&&x>1217&&x<1268&&z>150&&z<197)return 'pagoda-interior';
 if(abs(x-1190)<2.25&&y>32.25&&y<46&&z>=1383&&z<=1436.25)return 'baal-interior';
}
function door(cam,field,aspect,leaving=false){
 const [x,y,z]=cam.eye;
 // An interrupted passage under the raised gate must first clear
 // the lintel. A straight vertical launch here cuts through the crown.
 if(leaving&&abs(x+120)<8.4&&z>832&&z<858&&y>20&&y<45.2){
    const sign=cam.front[2]>.38?1:-1;
    const entry=W.camera(W.vista([-120,26.35,845+sign*25,-120,30.97,845+sign*76]),field,aspect,true);
    return {key:'gate',room:null,entry,path:[cam.eye,entry.eye],exit:0};
 }
 const room=cam.inside||W.rooms[passage(cam.eye)];
 if(!room||room.water!=null)return null;
 const key=Object.keys(doorways).find(k=>W.rooms[k]===room);
 if(!key)return null;
 if(leaving)return departure(cam,key,room,field,aspect);
 let path=room.shots.slice(doorways[key]);
 // The tour enters from the other portico, on the north side.
 if(key==='baal-interior'){
    if(z<1406)path=[[1190,36.2,1380.1,1190,35.9,1406],[1190,34.91,1388.5,1190,35.7,1407]];
    else if(z>=1421.1)path=path.slice(0,2);
    else if(x<1185.5&&z>1411)path=[...path.slice(0,3),
       [1188.62,34.71,1418.4],[1186.984,34.69,1416.06],[1184.682,34.66,1414.889],[1184.48,34.64,1414.48]];
 }
 // End at the eye we need. Do not complete the portrait circuit
 // around an altar before doubling back to the inside of the door.
 if(key==='pagoda-interior'&&x<1251)path=path.slice(0,x<1236?1:2);
 if(key==='cathedral-interior'&&z> -952)path=path.slice(0,2);
 if(key==='moorish-interior'&&z> -84)path=path.slice(0,4);
 if(key==='kiva-interior'&&z> -424)path=path.slice(0,2);
 const entry=W.camera(W.vista(path[0]),field,aspect,true);
 return {room,key,path,entry};
}
// Continue through a second opening before taking the straight course.
// Each last point clears the roof and can go straight up. Trim the
// track if the user selects a new place partway through the exit.
function departure(cam,key,room,field,aspect){
 const [x,y,z]=cam.eye;
 let points,lookAt,exit=0;
 switch(key){
   case 'moorish-interior':{
      // Cross the fountain on the same line as the scenic flight.
      const side=x< -790?-1:1;
      points=[[-790,115.95,-80],[-790+side*1.64,116.62,-90],[-790+side*1.584,116.76,-97.4],
        [-790,116.52,-106.7],[-790,117.46,-114.65],[-790,116.83,-126.5],
        [-790,116.74,-134.6],[-790,119.91,-148]].filter(p=>p[2]<z-.85);
      lookAt=[-790,127,-182];
      break;
   }
   case 'cathedral-interior':{
      // Follow the central aisle and turn into the west transept.
      const west=W.transept;
      points=[[620,334.49,-951],[620,334.67,-979],[619.78,335.21,-987.41],
        [618.29,335.44,-995.04],[615.64,335.47,-998.81],
        [610.68,335.49,west+.328],[604,335.38,west],[597,335.25,west],[586.23,337,west]]
        .filter(p=>p[0]>616?p[2]<z-1.05&&x>616:p[0]<x-.56);
      lookAt=[549.3,343,west+2];exit=.245;
      break;
   }
   case 'kiva-interior':{
      // Take daylight through the open smoke vent. Approach the
      // centerline below the ring beam before rising above the roof.
      points=[[-900,186.491,-430],[-900,189.87,-430],[-900,194.41,-430],[-900,202.3,-430]]
         .filter(p=>p[1]>y+.17);
      const heading=azimuth(cam.front);
      lookAt=[-900+18*sin(heading),211,-430-18*cos(heading)];
      break;
   }
   case 'pagoda-interior':{
      // Pass to the lake side of the altar, then out to the terrace.
      points=[[1258.7,74.41,160.1],[1251,74.17,163.1],[1241.17,74.35,170.86],
        [1236.36,74.26,179.97],[1235.096,74.095,186.28],[1235.081,74.19,193.571],[1235.85,76.4,203.55]]
         .filter(p=>p[2]>z+.76&&(p[0]<=1237||x>p[0]+.88));
      lookAt=[1235,79,229];
      break;
   }
   case 'baal-interior':{
      // A northbound shrine visit leaves through the inland porch.
      // From the hill, carry the southbound flight out towards the sea.
      const south=cam.front[2]>.18;
      points=(south?[[1190,35.12,1410],[1190,35.13,1421.12],[1190,35.38,1432.2],[1190,36.7,1444]]:
         [[1190,34.76,1405.4],[1190,34.89,1395.3],[1190,35.18,1386.2],[1190,36.25,1378]])
         .filter(p=>south?p[2]>z+.68:p[2]<z-.68);
      lookAt=south?[1190,38,1476]:[1190,40,1342];
      break;
   }
 }
 if(!points?.length)return null;
 const entry=W.camera(W.vista([...points.at(-1),...lookAt]),field,aspect,true);
 return {room,key,entry,path:[cam.eye,...points.slice(0,-1),entry.eye],exit};
}
function through(cam,port,aspect){
 const {room,entry,path,exit}=port;
 const line=W.cameraTrack(path);
 const start=azimuth(cam.front),end=azimuth(entry.front);
 const rise=pitchOf(cam.front),fall=pitchOf(entry.front);
 const turn=delta(start,end);
 const edge=.236;
 const viewTime=1000*hypot(turn,fall-rise)/((1-edge)*1.099);
 // Allow room to look up before the ascent, or to turn off the nave.
 const time=max(1240+line.meters*12.4,viewTime/(1-exit));
 const yawLead=abs(turn)>1.8?.18:0;
 return {time,at(t,ratio=aspect){
    const u=advance(clamp((t-exit)/(1-exit),0,1),edge);
    const f=advance(clamp((t-yawLead)/(1-yawLead),0,1),.201);
    const eye=line(f);
    const basis=look(start+turn*u,mix(rise,fall,u));
    const distance=mix(cam.distance,entry.distance,soft(t));
    const lens=mix(cam.lens[1],entry.lens[1],soft(t));
    return {...entry,...basis,eye,target:ray(eye,basis.front,distance),distance,
      inside:passage(eye)===port.key?room:null,lens:[lens*ratio,lens]};
 }};
}
// Keep moving into the room until the viewing position is reached.
// At an altar or hearth the portrait looks back towards the centre.
// Finish the dolly ahead of that last pan, keeping the eye on the
// forward side of the turn as we enter.
function corridor(cam,port){
 const {entry,room,key}=port;
 const line=W.cameraTrack([...port.path.map(p=>p.slice(0,3)),cam.eye]);
 const start=azimuth(entry.front),turn=delta(start,azimuth(cam.front));
 const rise=pitchOf(entry.front),fall=pitchOf(cam.front);
 const portrait=key==='pagoda-interior'&&cam.eye[0]>1251||key==='kiva-interior'&&cam.eye[2]<-424;
 const shrine=key==='baal-interior'&&cam.eye[2]>1406;
 const delay=portrait?(key==='kiva-interior'?.182:.215):shrine?.355:0;
 const land=key==='kiva-interior'&&portrait?.754:portrait?.52:shrine?.574:1;
 const edge=.176;
 const pan=1000*hypot(turn,fall-rise)/((1-delay)*(1-edge)*1.135);
 const ordinary=1160+line.meters*14.56;
 const time=max(ordinary,pan,1000*line.meters/(39*land));
 return {time,extra:time-ordinary,at(t,ratio){
    const f=advance(clamp(t/land,0,1),.198);
    const eye=line(f);
    const u=advance(clamp((t-delay)/(1-delay),0,1),edge);
    const basis=look(start+turn*u,mix(rise,fall,u));
    const lens=mix(entry.lens[1],cam.lens[1],soft(t));
    const distance=mix(entry.distance,cam.distance,soft(t));
    return {...entry,...basis,eye,distance,target:ray(eye,basis.front,distance),
       inside:f>.52?room:null,lens:[lens*ratio,lens]};
 }};
}

// Cost along the same straight path, including altitude. Giving a steep
// ascent part of the travel time avoids a short vertical dash at the end.
// Smooth neighbouring costs, then invert with a monotone cubic so neither
// position nor speed jumps when crossing a sample boundary.
function travelClock(point,d,length){
 const n=64,cost=new Float64Array(n+1);
 // Vertical travel carries about twice the weight of a level metre.
 const lift=1.94+.26*soft((d-550)/1880);
 const floor=(.18*length+.1)/n;
 let [q0,y0]=point(0);
 for(let i=1;i<=n;i++){
    const [q,y]=point(i/n);
    cost[i]=hypot((q-q0)*d,(y-y0)*lift,floor);
    q0=q;y0=y;
 }
 for(let j=0;j<5;j++){
    let last=cost[1];
    for(let i=1;i<=n;i++){
       const a=cost[i];
       cost[i]=.25*(last+2*a+cost[min(i+1,n)]);
       last=a;
    }
 }
 for(let i=1;i<=n;i++)cost[i]+=cost[i-1];
 // Retain some of the original timing to slow down at the bends
 // between a vertical rise and the straight traverse.
 const total=cost[n];
 for(let i=1;i<=n;i++)cost[i]=mix(i/n,cost[i]/total,.66);
 return t=>invert(cost,mix(t,advance(t,.13),.48));
}
// Invert positive, cumulative time samples with a monotone cubic. Both
// clocks use this so a change of sample never means a change of velocity.
function invert(cost,goal){
 let lo=0,hi=cost.length-1,n=hi;
 while(lo+1<hi){
    const mid=(lo+hi)>>1;
    if(cost[mid]<goal)lo=mid;else hi=mid;
 }
 const w=cost[hi]-cost[lo],f=(goal-cost[lo])/w;
 const a=lo===0?1:2*w/(cost[hi]-cost[lo-1]);
 const b=hi===n?1:2*w/(cost[hi+1]-cost[lo]);
 return (lo+f+f*(1-f)*((a-1)*(1-f)-(b-1)*f))/n;
}
// Submersion is a little over a metre thick. A flight from the mountains
// can descend several metres in a single display frame. Integrate extra
// time around each end's own surface, preserving the exact spatial path.
// The broader shoulder brakes before the reflection reaches the camera.
function waterClock(clock,point,a,b,time){
 const n=2048,offset=new Float64Array(n+1);
 const delay=h=>Math.atan(h/1.107)*368+Math.atan(h/11.7)*139;
 let total=0;
 function edge(c,back){
    if(!c.underwater&&!c.submerged)return;
    const level=c.waterline-.224,initial=delay(c.eye[1]-level);
    let extra=0;
    for(let i=0;i<=n/2;i++){
       const j=back?n-i:i;
       const y=point(clock(j/n))[1];
       extra=max(extra,delay(y-level)-initial);
       if(back&&i===n/2)break;
       offset[j]=back?-extra:extra;
    }
    if(back)for(let i=n/2+1;i<=n;i++)offset[i]+=extra+total;
    else offset.fill(extra,n/2+1);
    total+=extra;
 }
 edge(a,false);
 edge(b,true);
 for(let i=0;i<=n;i++)offset[i]+=time*i/n;
 return {time:time+total,water:true,at:t=>clock(invert(offset,t*(time+total)))};
}
// Only the surveyed view of each building has a clear straight approach
// to its own entrance. Keep the usual roof clearance after a pan or zoom.
function entrance(from,to,out,into,field,aspect){
 if(out||!into)return null;
 const port=into,exterior=from,interior=to;
 const matches=(frame,key)=>{
    const preset=W.camera(W.preset(key),field,aspect);
    return hypot(...sub(frame.eye,preset.eye))<.01&&hypot(...sub(frame.front,preset.front))<.0001&&
       hypot(...sub(frame.target,preset.target))<.01&&abs(frame.lens[1]-preset.lens[1])<.0001;
 };
 if(!matches(exterior,port.room.outside)||!matches(interior,port.key))return null;
 const entry=port.entry;
 // Aim just beyond the next step through the door. Looking all the way
 // into the room too early can put the stone jamb in the centre of view.
 const reach=hypot(...sub(port.path[1]?.slice(0,3)||to.eye,entry.eye))+4;
 const range=hypot(...sub(exterior.target,exterior.eye));
 // From a long way back the jamb can occupy a tiny fraction of the
 // visible range. Start aligning with the nave before it fills the lens.
 const guide=ray(entry.eye,entry.front,max(range*.22,min(entry.distance,reach)));
 return (t,ratio)=>{
    // Slow the near end of the glide as the entrance fills the lens.
    const q=advance(t,.315),u=q+.215*q*(1-q);
    const eye=W.lerp(exterior.eye,entry.eye,u);
    const front=W.unit(sub(W.lerp(exterior.target,guide,u),eye));
    const right=W.unit(cross(front,[0,1,0]));
    const distance=mix(range,entry.distance,u);
    const lens=mix(exterior.lens[1],entry.lens[1],u);
    return {eye,target:ray(eye,front,distance),front,right,up:cross(right,front),distance,
       brushRadius:mix(exterior.brushRadius||0,entry.brushRadius||0,u),
       waterline:field.height(eye[0],eye[2],true),depth:-2,underwater:false,
       submerged:0,inside:null,lens:[lens*ratio,lens]};
 };
}
// Only a depth-buffer pick can vouch for a clear sightline. A push
// toward that surface ends on this side of it. Reject stale picks,
// camera clearance corrections and changes of room or water level.
function visibleApproach(a,b,field,sight){
 if(!sight||a.inside||b.inside||a.underwater||b.underwater)return false;
 const toward=sub(sight,a.eye),range=hypot(...toward);
 const step=sub(b.eye,a.eye),u=W.dot(step,toward)/(range*range);
 if(!(range<=224&&u>0&&u<.8&&hypot(...sub(ray(a.eye,toward,u),b.eye))<.27))return false;
 const [x,y,z]=W.project(sight,a);
 if(z<=0||x<0||x>1||y<0||y>1)return false;
 const samples=max(8,ceil(hypot(...step)));
 for(let i=0;i<=samples;i++){
    const [x,y,z]=ray(a.eye,step,i/samples);
    if(y<W.groundAt(field,x,z)+1.27)return false;
 }
 return true;
}
// Face the line of travel while the ground is moving fastest. Starting
// or finishing with a subject behind us needs time to turn at the edge,
// not a faster pan over the middle of the valley. Timing can change here,
// never the horizontal path or the clearance envelope.
function bearings(dx,dz,start,end,rise,fall,timing,point,before,after,tiltBias,bank,submerged){
 const axis=atan2(dx,-dz);
 let a=delta(axis,start),b=delta(axis,end);
 // Two nearly identical backward-facing views would otherwise spin a
 // complete circle. Keep both on one side of the bearing in that case.
 if(abs(a-b)>5.248){
    if(abs(a)>abs(b))a+=Math.sign(b)*Math.PI*2;
    else b+=Math.sign(a)*Math.PI*2;
 }
 const bias=clamp((a+b)*.14,-.448,.448);
 const base=timing.time*.001;
 // Tilt back down to a high lookout after the climb. On a very long
 // crossing with both views turned away from the route, use slightly
 // more of the available pan rate at the edges of the flight.
 const slope=atan2(point(1)[1]-point(0)[1],hypot(dx,dz));
 const brisk=soft((slope-.122)/.557);
 const descend=soft((-.103-fall)/.784)*brisk;
 const urgency=soft((base-5.83)/2)*soft((max(abs(a),abs(b))-1.672)/1.043);
 const steep=soft((-rise-.716)/.315)*soft((-fall-.21)/.315);
 const edge=.19-.043*urgency,limit=1.012+(.111+.091*steep)*urgency;
 const incoming=abs(a-bias),outgoing=abs(b-bias);
 const panTime=r=>max(r/(limit*(1-edge)),Math.sqrt(r)*1.128);
 const t0=panTime(incoming),t1=panTime(outgoing);
 // Reserve the slow ends of the flight for the part of each turn
 // exceeding the safe offset. Time already spent gaining height counts.
 function phase(q){
    let lo=0,hi=1;
    for(let i=0;i<13;i++){
       const mid=(lo+hi)*.5;
       if(timing.at(mid)<q)lo=mid;else hi=mid;
    }
    return (lo+hi)*.5;
 }
 const leave=phase(.71*before),arrive=1-phase(1-.71*after);
 const room=(offset,w)=>max(0,(abs(offset)-1.162)/limit+.5*w*edge);
 // Leave room to lift the gaze before rising past a near foreground.
 const lift=soft((point(before)[1]-point(0)[1]-10)/39);
 // Separate the vertical reveal from the horizontal turn. Set the
 // gaze moving up before the first rapid climb, even when a long
 // ascent gives us ample time to turn toward our bearing.
 // Even a small lift at a low bridge approach can read as backing out
 // of the shot. Lead the rise while the horizontal speed is still low.
 const ascent=soft((point(before)[1]-point(0)[1]-.003)/.182)*soft(-rise/.052);
 const aimTime=max(.46,(-rise+.107)*(1.825+.586*urgency));
 const orient=ascent*aimTime*.912;
 const descent=soft((point(1-after)[1]-point(1)[1]-1)/9);
 const settle=descent*soft(fall/.027);
 const finalLook=max(.518,(fall+.133)*(2+.42*urgency));
 const head=max(room(a,t0),lift*soft((-rise-.241)/.366)*1.157);
 // A high lookout can finish on a nearly vertical climb. Allow a
 // longer downward tilt after the last few metres of ascent.
 const tail=max(room(b,t1),descend*(1.11+.447*soft((slope-.61)/.585)));
 const budget=max(base,8.54);
 const totalTurn=t0+t1+.153;
 // Use time at low speed on both sides. A high departure view with
 // little ascent needs a longer lead than one in a courtyard.
 function waits(run){
    return [max(0,head-run*leave,orient-.072*run*leave),max(0,tail-run*arrive,finalLook*.867*settle-.086*run*arrive)];
 }
 let run=base,[pre,post]=waits(run);
 if(run+pre+post>budget){
    // Measure the required cruise time. Leave enough time to cross
    // a water line gently even at the end of a long flight.
    let floor=base*(timing.water?.762:.52),last=point(0);
    const n=192;
    for(let i=1;i<=n;i++){
       const next=point(timing.at(i/n));
       const metres=hypot((next[0]-last[0])*hypot(dx,dz),next[1]-last[1]);
       floor=max(floor,metres*n/809);
       last=next;
    }
    for(let i=0;i<7;i++){
       run=max(floor,budget-pre-post);
       [pre,post]=waits(run);
    }
    const scale=clamp((budget-run)/max(.0001,pre+post),0,1);
    // Only release the view once the turn has reached the forward
    // hemisphere. Include the low-speed shoulder of the position curve.
    const shoulder=.022*(1-.71*(before+after));
    const reserve=(s,w,credit)=>max(0,(abs(s)-1.529)/limit+.5*w*edge-credit*run);
    pre=max(scale*pre,reserve(a,t0,phase(.71*before+shoulder)));
    post=max(scale*post,reserve(b,t1,1-phase(1-.71*after-shoulder)));
 }
 if(run+pre+post<totalTurn)run=totalTurn-pre-post;
 const duration=run+pre+post;
 const slack=max(0,duration-t0-t1);
 const widen=(start,full,spare)=>min(slack*.462,max(0,.423*duration-full),
    max(0,spare+.062)*full/max(.06,start),max(0,.93+full*.53));
 const entry=t0+widen(head,t0,pre+leave*run-head);
 const exit=t1+widen(tail,t1,post+arrive*run-tail);
 // A climb to a high lookout is mostly vertical. Preserve the
 // horizon during the ascent and tilt down on the final settle.
 const turnRoom=clamp(.41*(duration-1.13),.127,1);
 const climb=mix(rise,submerged?.025:.114,max(ascent,turnRoom*bank)*min(1,5.2*leave+brisk+lift+.985*ascent));
 const drop=mix(fall,mix(submerged?-.098:-.297,mix(.129,-.117,descent),brisk),
    turnRoom*bank*min(1,4.75*arrive+brisk+descent*.419));
 // Use the angular speed left over from the pan to set the shortest
 // comfortable rise. A vertical lift can begin before the turn ends.
 // The 0.186 easing shoulders leave 0.814 of the ramp at full rate.
 const panRate=incoming/max(.001,entry*(1-edge));
 const tiltRate=Math.sqrt(max(.186,1.45-panRate*panRate));
 const early=max(.42,abs(rise-climb)/(.814*tiltRate));
 const riseTime=min(aimTime,max(early,1.186*(pre+run*leave*.077)));
 const liftTime=mix(max(duration*(.272-.116*lift),abs(rise-climb)*(2.79-.61*lift)),riseTime,ascent);
 // A high lookout often needs a late tilt down. Where that tilt
 // coincides with a broad turn, spread it over more of the approach.
 const overlap=soft((outgoing-.203)/.68);
 const rate=2.79-descend*(1.144-.656*overlap)+.41*soft(outgoing-1.4);
 const landTime=mix(max(duration*.272,abs(fall-drop)*rate),
    max(finalLook,abs(fall-drop)*(2.18+.4*overlap)),settle);
 const landBias=mix(tiltBias,.132,brisk);
 // Let the view clear the rim before easing the nose back down. An
 // underwater departure can spend much longer on the vertical leg.
 const launch=min(.39,(pre+run*leave)/duration)*soft(before/.087);
 const land=min(.33,(post+run*arrive)/duration)*descent;
 return {time:duration*1000,at(t){
    const elapsed=t*duration;
    const q=clamp((elapsed-pre)/run,0,1);
    const up=advance(clamp(elapsed/max(.0001,entry),0,1),edge);
    const down=advance(clamp((duration-elapsed)/max(.0001,exit),0,1),edge);
    const u=advance(clamp((t-launch)/(1-launch-land),0,1),.26);
    const yaw=axis+bias+(a-bias)*(1-up)+(b-bias)*(1-down);
    const pitchTime=clamp(elapsed/liftTime,0,1);
    const easing=mix(soft(pitchTime),advance(pitchTime,.186),ascent);
    const pitch=mix(mix(rise,climb,easing),mix(fall,drop,soft((duration-elapsed)/landTime)),u)+4*u*(1-u)*landBias;
    return {q,yaw,pitch};
 }};
}
function crossing(a,b,field,approach,sight){
 const [x,y,z]=a.eye,[ex,ey,ez]=b.eye;
 const dx=ex-x,dz=ez-z,d=hypot(dx,dz),length=hypot(d,ey-y);
 const start=azimuth(a.front),end=azimuth(b.front);
 const rise=pitchOf(a.front),fall=pitchOf(b.front);
 const turn=delta(start,end);
 const spin=abs(turn);
 const isMacro=c=>c.inside?.macro||c.aperture<0&&c.lens[1]<.501;
 const startMacro=isMacro(a),endMacro=isMacro(b);
 const macro=startMacro||endMacro;
 const schedule=1237+461*spin+277*Math.log2(1+length/26)+.813*length;
 // Retain the click timing for nearby destinations. Give very long
 // flights with little turning room to use the full existing schedule.
 const pan=1000*hypot(turn,fall-rise)/(.762*1.111);
 const time=(macro?1080:0)+min(7430,max(schedule,length*2.435,pan));
 if(approach)return {time:max(time,2250+2.67*length),at:approach};
 const home=a.underwater&&b.underwater&&abs(a.waterline-b.waterline)<.125;
 // Sample the straight course and find a smooth clearance profile. Each
 // bin uses the highest terrain, trees or architecture beneath that span.
 const steps=max(30,ceil(d/2)),bins=24,ceiling=new Float64Array(bins+1).fill(-1e3);
 let submerged=home,shoal=-Infinity;
 for(let i=0;i<=steps;i++){
    const f=i/steps,px=x+dx*f,pz=z+dz*f;
    const land=field.height(px,pz),water=field.height(px,pz,true);
    shoal=max(shoal,land);
    if(water-land<5.15||abs(water-a.waterline)>1)submerged=false;
    let safe=max(land+38,water+14,field.flightTop?.(px,pz)??0);
    for(const [u,v,r,h] of facades)if((px-u)**2+(pz-v)**2<r*r)safe=max(safe,h);
    const k=Math.round(f*bins);
    ceiling[k]=max(ceiling[k],safe);
 }
 // In the ocean stay submerged across the shelf, reef and abyss.
 // For other crossings, early lift and late descent leave space for
 // hills and treetops. Horizontal progress never changes direction.
 const close=a.inside?.focus||b.inside?.focus;
 const portrait=close&&!macro;
 // On a short move out of a portrait, both frames can be about
 // the same subject. Move the framing point in world space rather
 // than interpolating two headings past the subject on tall screens.
 const portraitSubject=portrait&&(a.inside?.focus?a:b).inside.center;
 const visible=c=>{
    const [u,v,z]=W.project(portraitSubject,c);
    return z>8&&u>.146&&u<.854&&v>.14&&v<.86;
 };
 const hold=portrait&&length<34&&spin<1.37&&visible(a)&&visible(b);
 const anchor=c=>ray(c.eye,c.front,W.dot(sub(portraitSubject,c.eye),c.front));
 const first=hold&&anchor(a),last=hold&&anchor(b);
 const bank=visibleApproach(a,b,field,sight)?0:close?soft((length-28)/73):soft((length-6)/47);
 const height=min(157,d*.072)*bank;
 const head=ceiling.slice();
 for(let i=0;i<=bins;i++){
    // Fit a single smooth majorant to the arc and all the obstacles.
    // B-splines reproduce a quadratic with a constant offset. Add the
    // correction so taking the higher control can only raise the path.
    const q=i/bins;
    head[i]=max(head[i],mix(y,ey,q)+4*height*(q*(1-q)+1/(3*bins*bins)));
    for(let j=0;j<=bins;j++){
       const away=max(0,abs(i-j)-2);
       head[i]=max(head[i],ceiling[j]-away*away*d*.00263);
    }
 }
 head[0]=max(head[0],y+(y-head[1])/5);
 head[bins]=max(head[bins],ey+(ey-head[bins-1])/5);
 function envelope(q){
    const k=clamp(q*bins,0,bins),i=min(bins-1,Math.floor(k)),f=k-i;
    // Positive cubic B-spline. Four contributing bins are pre-expanded
    // around the obstacles so interpolation cannot cut a peak.
    const a=head[max(0,i-1)],b=head[i],c=head[i+1],d=head[min(bins,i+2)];
    return (a*(1-f)**3+b*(4-6*f*f+3*f**3)+c*(1+3*f+3*f*f-3*f**3)+d*f**3)/6;
 }
 // Stay at depth over the abyss. Rise enough to pass the rocks and
 // fans on the highest part of the seabed before entering shallows.
 const lake=submerged?a.waterline:0;
 const deep=max(shoal+24,y,ey);
 function cruise(q){
    if(!submerged)return envelope(q);
    const px=x+dx*q,pz=z+dz*q;
    let depth=1.167+2.766*soft((px-1114)/129);
    if(lake===0){
       // A redirect can start on either side of the reef. Ease over the
       // high plate corals and the crown of the memorial arch without
       // surfacing or pulling sideways off the visitor's chosen bearing.
       const distance=hypot(px-1320,pz-1712);
       const cap=.902+.69*soft((distance-10)/49);
       depth=mix(depth,cap,soft((132-distance)/58));
    }
    return min(deep,lake-depth);
 }
 const ramp=h=>clamp(.118+max(0,h)*.00066,.12,.228)*bank*soft(h/7);
 const before=ramp(cruise(0)-y),after=ramp(cruise(1)-ey);
 const farA=hypot(...sub(a.target,a.eye)),farB=hypot(...sub(b.target,b.eye));
 const pitch=clamp(-.257-atan2(max(0,y-ey),max(30,d))*.57,-.896,-.237);
 const tiltBias=clamp((submerged?-.042:pitch)-(rise+fall)*.5,-.128,.088)*bank*soft(d/180);
 const ease=f=>{
    const u=clamp(f,0,1);
    return u*u*u*(10+u*(-15+6*u));
 };
 function point(t){
    // Start moving forward in the last part of the lift. The same
    // overlap at the far end keeps the descent on the selected point.
    const q=advance(clamp((t-before*.71)/(1-.71*(before+after)),0,1),.17);
    const yBase=mix(y,ey,q);
    let upper=cruise(q);
    if(submerged)upper=max(upper,field.height(x+dx*q,z+dz*q)+2.236);
    const launch=ease(t/max(before,.11))*ease((1-t)/max(after,.11));
    return [q,mix(yBase,upper,launch*bank)];
 }
 const clock=travelClock(point,d,length);
 // The endpoints can be close together while a roof or the rim of
 // a basin stands high above them. Allow time for the vertical detour.
 const crest=max(...head)-max(y,ey);
 const climb=submerged?0:bank*clamp(crest*5.6-.48*d,0,830);
 const duration=hold?max(time+climb,2630):time+climb;
 const timing=!submerged&&(a.underwater||b.underwater||a.submerged||b.submerged)?
    waterClock(clock,point,a,b,duration):{time:duration,at:clock};
 const guide=bank>.15&&d>29?
    bearings(dx,dz,start,end,rise,fall,timing,point,before,after,tiltBias,bank,submerged):null;
 // A tight macro lens during the descent makes the ground streak
 // past. Descend with a wide view and spend the extra time on the final
 // short push. The straight course and turn rates stay unchanged.
 const base=guide?.time??timing.time;
 const cost=macro?new Float64Array(385):null;
 if(cost){
    // The final descent can be a metre above a branch or a long way
    // above the river. Spend the extra time where the ground actually
    // approaches the lens, rather than at a fixed point in the flight.
    const extend=arrival=>{
       let amount=1;
       for(let i=0;i<=192;i++){
          const index=arrival?384-i:i,t=index/384;
          const aim=guide?.at(t);
          const [q,h]=point(timing.at(aim?.q??t));
          const metres=hypot(d*(arrival?1-q:q),h-(arrival?ey:y));
          const angle=aim?hypot(delta(arrival?end:start,aim.yaw),aim.pitch-(arrival?fall:rise)):0;
          const off=metres*4.32+4.241*angle;
          amount=min(amount,1-soft(Math.log1p(off/.052)/3.378),1-soft(i/76));
          cost[index]+=972*(arrival?amount:1-amount);
       }
       if(!arrival)for(let i=193;i<=384;i++)cost[i]+=972;
    };
    if(startMacro)extend(false);
    if(endMacro)extend(true);
    for(let i=0;i<=384;i++)cost[i]+=i/384*base;
    // The guide has already reserved time for both turns. A long
    // flight to a close-up can spend the same time twice. Recover it
    // in open travel, keeping the rack, surface crossing and tight turns.
    if(cost[384]>8540&&guide&&!timing.water&&!submerged){
       const room=new Float64Array(385);
       let a=guide.at(0),[q,h]=point(timing.at(a.q));
       for(let i=1;i<=384;i++){
          const b=guide.at(i/384),[v,k]=point(timing.at(b.q));
          const theta=hypot(delta(a.yaw,b.yaw)*cos((a.pitch+b.pitch)*.5),a.pitch-b.pitch);
          const dt=cost[i]-cost[i-1];
          const shoulder=soft((min(i,385-i)-18)/52);
          const reserve=max(1000*theta/1.195,1000*hypot(d*(v-q),k-h)/785,.596*dt);
          room[i]=max(0,dt-reserve)*shoulder;
          a=b;q=v;h=k;
       }
       // Use the tightest nearby limit and feather both ends. Cubic
       // inversion below keeps velocity continuous between samples.
       const save=new Float64Array(385);
       for(let i=6;i<380;i++){
          let least=room[i];
          for(let j=i-5;j<=i+5;j++)least=min(least,room[j]);
          for(let j=-4;j<=4;j++)save[i+j]+=least*(5-abs(j))*.04;
       }
       const fraction=min(1,(cost[384]-8540)/max(.001,save.reduce((s,v)=>s+v)));
       let gained=0;
       for(let i=1;i<=384;i++)cost[i]-=gained+=save[i]*fraction;
    }
 }
 const runtime=cost?cost.at(-1):base;
 return {time:runtime,at(position,aspect){
    const t=cost?invert(cost,position*runtime):position;
    const aim=guide?.at(t);
    const [q,altitude]=point(timing.at(aim?.q??t));
    const px=x+dx*q,pz=z+dz*q;
    const ground=field.height(px,pz),waterline=field.height(px,pz,true);
    const eye=[px,altitude,pz];
    const u=advance(t,.238),mid=4*u*(1-u);
    // Short pushes keep the selected object in view.
    const subject=hold&&!aim&&W.unit(sub(W.lerp(first,last,q),eye));
    const basis=aim?look(aim.yaw,aim.pitch):subject?look(azimuth(subject),pitchOf(subject)):
       look(start+turn*u,mix(rise,fall,u)+tiltBias*mid);
    // Rack focus only in the last metres. A wide lens while aloft
    // keeps the horizon stable during the approach to the riverbank.
    let lens=mix(a.lens[1],b.lens[1],u)+.079*mid*bank;
    if(cost){
       const wide=.535;
       const angle=mix(startMacro?wide:a.lens[1],endMacro?wide:b.lens[1],u)+.064*mid*bank;
       const shoot=position<.5?startMacro:endMacro;
       const near=position<.5?a.lens[1]:b.lens[1];
       const rack=advance(min(1,min(position,1-position)*runtime/1483),.296);
       lens=shoot?Math.exp(mix(Math.log(near),Math.log(angle),rack)):angle;
    }
    const distance=mix(farA,farB,u)+.19*mid*d;
    const depth=waterline-ground>.32?waterline-altitude:-2;
    const underwater=depth>0;
    // The first metres still share the crown that was thinned for
    // orbiting. Carry its clearance through this leg and any retarget.
    const brushRadius=mix(a.brushRadius||0,b.brushRadius||0,u);
    return {eye,...basis,target:ray(eye,basis.front,distance),
       distance,brushRadius,waterline,depth,underwater,submerged:clamp((depth+.292)/1.084,0,1),
       shadowRadius:macro&&distance<5?18:0,inside:null,lens:[lens*aspect,lens]};
 }};
}
// A walk can end inside the very room we are about to frame. Reuse
// the room's clearance around its altar or fountain and pivot from the
// last painted eye, without a round trip through the entrance.
function withinRoom(from,to,room,aspect){
 const pose=c=>[...W.vista([...c.eye,...c.target]),room.code,1];
 const a=pose(from),b=pose(to);
 const path=u=>W.eyePoint(W.roomTransition(a,b,u));
 const start=azimuth(from.front),turn=delta(start,azimuth(to.front));
 const rise=pitchOf(from.front),fall=pitchOf(to.front);
 const edge=.21;
 let metres=0,last=path(0);
 for(let i=1;i<=16;i++){
    const p=path(i/16);
    metres+=hypot(...sub(p,last));last=p;
 }
 const duration=max(870,metres*112,1000*hypot(turn,fall-rise)/((1-edge)*1.31));
 return {duration,camera(t,ratio=aspect){
   if(t<=0||t>=1){
     const c=t<=0?from:to;
     return {...c,lens:[c.lens[1]*ratio,c.lens[1]]};
   }
   const u=advance(t,edge),eye=path(u);
   const basis=look(start+turn*u,mix(rise,fall,u));
   const lens=mix(from.lens[1],to.lens[1],u);
   return {...to,eye,...basis,target:ray(eye,basis.front,mix(a[5],b[5],u)),
     distance:mix(from.distance,to.distance,u),lens:[lens*ratio,lens]};
 }};
}
W.directFlight=(from,to,field,aspect,sight)=>{
 const out=door(from,field,aspect,true),into=door(to,field,aspect);
 if(out&&out.room===into?.room)return withinRoom(from,to,out.room,aspect);
 const legs=[];
 const start=out?.entry||from,finish=into?.entry||to;
 if(out)legs.push(through(from,out,aspect));
 const approach=entrance(from,to,out,into,field,aspect);
 const flight=crossing(start,finish,field,approach,!out&&!into?sight:null);
 legs.push(flight);
 if(into)legs.push(corridor(to,into));
 // Longer exterior legs can lend the entrance time for a tight turn.
 // Keep the full duration of short and medium approaches.
 const extra=legs.reduce((sum,leg)=>sum+(leg.extra||0),0);
 if(out&&into)flight.time-=min(extra,max(0,(flight.time-4200)*.14));
 const duration=legs.reduce((sum,part)=>sum+part.time,0);
 // Rack focus over a span of time, independent of flight length or which
 // end is the macro shot. The sign describes the lens used on that end.
 // Using the actual target's axial depth avoids a pop when farA/farB are
 // the orbit distance rather than the eye-to-subject projection. Keep a
 // copy of that target if a visitor retargets in mid-flight.
 const rack=min(.46,1260/duration);
 function optics(c,t){
    const edge=t<.5?from:to;
    if(!edge.aperture||!edge.focusPoint)return c;
    const q=1-soft(min(t,1-t)/rack);
    if(q<=0)return c;
    const point=sub(edge.focusPoint,c.eye);
    const axial=W.dot(point,c.front),radius=max(.08,hypot(...point));
    // As the subject rolls out of frame, continue to pull focus by
    // range. Clamping projected depth as the camera passed the subject
    // moved focus from metres away onto the near plane in one frame.
    const depth=mix(radius,axial,soft((axial/radius-.742)/.239));
    return {...c,aperture:edge.aperture*q,focusDistance:depth,focusPoint:edge.focusPoint};
 }
 return {duration,departure:out?legs[0].time/duration:0,arrival:into?1-legs.at(-1).time/duration:1,camera(t,ratio=aspect){
    if(t<=0||t>=1){
       const c=t<=0?from:to;
       return {...c,lens:[c.lens[1]*ratio,c.lens[1]]};
    }
    let time=duration*t;
    for(const step of legs){
       if(time<=step.time)return optics(step.at(time/step.time,ratio),t);
       time-=step.time;
    }
    return {...to};
 }};
};
})();

(() => {
const W=EV.world;
const {abs,hypot,min,max}=Math;
// Mouse, pen and touch follow one rule. Neither the release of a drag,
// the second finger of a pinch, nor a cancelled touch counts as a tap.
W.touchMarker=e=>e.pointerType==='touch'&&e.target.closest('.geo-pin');
W.taps=(node,signal,accept,clear=()=>{},markerTap)=>{
 let down=null,prior=null;
 const active=new Set(),opt={signal};
 const cancel=()=>{down=null;prior=null;clear()};
 node.addEventListener('pointerdown',e=>{
    // A finger may start a pinch directly over a place name. Keep
    // that pointer on the map until the gesture is known.
    const pin=markerTap&&W.touchMarker(e);
    if(!pin&&e.target.closest('button,a,input,select')){down=null;prior=null;return}
    if(pin)e.preventDefault();
    if(e.button!==0||e.shiftKey||e.metaKey||e.ctrlKey||e.altKey){cancel();return}
    active.add(e.pointerId);
    if(!e.isPrimary||active.size>1){cancel();return}
    down={x:e.clientX,y:e.clientY,id:e.pointerId,t:performance.now(),pin};
    if(!node.hasPointerCapture(e.pointerId))node.setPointerCapture(e.pointerId);
 },opt);
 const moved=e=>!down||hypot(e.clientX-down.x,e.clientY-down.y)>=W.dragThreshold(e.pointerType);
 node.addEventListener('pointermove',e=>{if(down&&moved(e))cancel()},opt);
 node.addEventListener('pointerup',e=>{
    active.delete(e.pointerId);
    if(!down||e.pointerId!==down.id)return;
    const now=performance.now();
    if(moved(e)||now-down.t>548){cancel();return}
    const {clientX:x,clientY:y,pointerType:type}=e;
    const {pin}=down;
    down=null;
    if(pin){
       prior=null;
       if(pin.isConnected&&!pin.hidden)markerTap(pin);
       return;
    }
    const double=prior&&prior.type===type&&now-prior.t<454&&
        hypot(x-prior.x,y-prior.y)<(type==='touch'?28:10);
    const box=node.getBoundingClientRect();
    const start=prior;prior=null;
    const result=accept((x-box.left)/box.width,(y-box.top)/box.height,double?start.result:null,e);
    if(result&&!double)prior={x,y,type,result,t:now};
 },opt);
 const lost=e=>{if(active.delete(e.pointerId))cancel()};
 for(const k of ['pointercancel','lostpointercapture'])node.addEventListener(k,lost,opt);
 node.addEventListener('wheel',cancel,{signal,passive:true});
 return cancel;
};
// Project selection onto the visible surface. Near a landmark the
// selected point takes precedence over the landmark’s arrival view.
W.flightTarget=(pick,view,field,place)=>{
 if(!pick)return null;
 const {point,camera:cam,depth}=pick;
 const [x,y,z]=point;
 if(pick.feature?.place?.garden&&pick.feature.place.id!==place.id)
    return {destination:pick.feature.place,label:pick.feature.place.title};
 if(cam.inside?.focus&&cam.inside.code===view[6]){
    const at=pick.feature?.place;
    if(at&&at.site!==place.site&&pick.feature.building&&depth>view[5]+6)
       return {destination:at,label:at.title};
    const v=view.slice();v[7]=max(.516,v[7]*.79);
    return {pose:v,label:'Look closer'};
 }
 if(cam.inside&&cam.inside.code===view[6]){
    // Respect the same swimming/room bounds as arrow keys. Keep away
    // from walls. A tap on a window or a fish is not a portal.
    const start=W.eyePoint(view),direction=W.unit(W.sub(point,start));
    const distance=W.clamp(hypot(...W.sub(point,start))*.41-.69,0,4.7);
    const c=Math.cos(view[3]),s=Math.sin(view[3]);
    const dx=direction[0]*distance,dz=direction[2]*distance;
    const moved=W.interiorMotion(view,c*dx-s*dz,s*dx+c*dz,0,0,direction[1]*distance,field);
    const eye=W.eyePoint(moved);
    const pose=[...W.vista([...eye,...point]),view[6],W.clamp(view[7]*.79,.56,1.09)];
    if(pose[5]<.25)return null;
    return {pose:W.interiorMotion(pose,0,0,0,0,0,field),label:cam.inside.water!=null?'Swim closer':'Look closer'};
 }
 if(x< -2048||x>2048||z< -1776||z>2320||depth>5600)return null;
 const destination=pick.feature?.place;
 if(destination&&destination.site!==place.site&&(pick.feature.plot||pick.feature.building&&depth>143))
    return {destination,label:destination.title};
 // Keep this approach on the viewer’s side of a wall. A high aerial
 // pick descends to the landscape, whereas a close-up only moves in.
 const h=field.top(x,z),high=max(h,y);
 const distance=hypot(...W.sub(point,cam.eye));
 const steer=Math.atan2(cam.eye[0]-x,cam.eye[2]-z);
 const angle=Math.atan2(cam.eye[1]-high,hypot(cam.eye[0]-x,cam.eye[2]-z));
 const scale=W.clamp(distance*.411,6.1,154);
 // For nearby surfaces retain the picked ray, including the elevation
 // of the selected detail. Distant terrain still uses a raised approach.
 if(distance>6.1&&distance<=224&&!cam.underwater&&!cam.inside&&y>=h-.65&&angle>=-.32&&angle<=1.45){
    const pose=W.bounded([x,y,z,steer,Math.atan2(cam.eye[1]-y,hypot(cam.eye[0]-x,cam.eye[2]-z)),scale]);
    return {pose,sight:point,label:'Fly closer'};
 }
 const tilt=W.clamp(angle+W.clamp((depth-30)*.00106,0,.232),-.21,1.223);
 const pose=W.bounded([x,high+min(1.84,distance*.013),z,steer,tilt,scale]);
 return {pose,label:'Fly closer'};
};
})();
