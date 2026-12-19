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
const doorways={'moorish-interior':3,'cathedral-interior':5,'kiva-interior':3,'pagoda-interior':4};
const door=(room,field,aspect)=>{
 if(!room||room.water!=null)return null;
 const key=Object.keys(doorways).find(k=>W.rooms[k]===room);
 if(!key)return null;
 const path=room.shots.slice(doorways[key]);
 const frame=W.vista(path[0]);
 const entry=W.camera(frame,field,aspect,true);
 return {room,key,path,entry};
};
// Use only the local sill. An exterior is never substituted for an
// intermediate destination. Traversal is reversible at the same eye.
function corridor(cam,port,field,aspect,leaving){
 // Both ends are eye-relative. Otherwise journey applies the exterior
 // portrait offset and terrain lift to the sill a second time.
 const pose=c=>[...W.vista([...c.eye,...c.target]),port.room.code,1];
 const route={shots:port.path.slice(1)};
 const track=W.journey(route,pose(port.entry),pose(cam),field,aspect);
 const start=azimuth(port.entry.front),turn=delta(start,azimuth(cam.front));
 const rise=pitchOf(port.entry.front),fall=pitchOf(cam.front);
 const ordinary=1080+8.72*getLength(port.path);
 // Allow for the two acceleration ramps when limiting the pan rate.
 const edge=.247,radiansPerSecond=1.119;
 const time=max(ordinary,1000*hypot(turn,fall-rise)/((1-edge)*radiansPerSecond));
 function at(t,ratio){
    const f=leaving?1-t:t;
    const frame=W.camera(track(f),field,ratio,true);
    // Keep the authored eye path through the entrance. Spread the gaze
    // across the whole bend instead of pivoting at a close target.
    const u=advance(f,edge);
    const lens=mix(port.entry.lens[1],cam.lens[1],soft(f));
    Object.assign(frame,look(start+turn*u,mix(rise,fall,u)));
    frame.target=ray(frame.eye,frame.front,frame.distance);
    frame.lens=[lens*ratio,lens];
    if(f>.52)frame.inside=port.room;
    return frame;
 }
 return {time,at,extra:time-ordinary};
}
function getLength(points){
 let d=0;
 for(let i=1;i<points.length;i++)d+=hypot(...sub(points[i].slice(0,3),points[i-1]));
 return d;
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
 return {time:time+total,at:t=>clock(invert(offset,t*(time+total)))};
}
// Only the surveyed view of each building has a clear straight approach
// to its own entrance. Keep the usual roof clearance after a pan or zoom.
function entrance(from,to,out,into,field,aspect){
 if(!!out===!!into)return null;
 const port=out||into,exterior=out?to:from,interior=out?from:to;
 const matches=(frame,key)=>{
    const preset=W.camera(W.preset(key),field,aspect);
    return hypot(...sub(frame.eye,preset.eye))<.01&&hypot(...sub(frame.front,preset.front))<.0001&&
       hypot(...sub(frame.target,preset.target))<.01&&abs(frame.lens[1]-preset.lens[1])<.0001;
 };
 if(!matches(exterior,port.room.outside)||!matches(interior,port.key))return null;
 const entry=port.entry;
 // Aim just beyond the next step through the door. Looking all the way
 // into the room too early can put the stone jamb in the centre of view.
 const reach=hypot(...sub(port.path[1].slice(0,3),entry.eye))+4;
 const range=hypot(...sub(exterior.target,exterior.eye));
 // From a long way back the jamb can occupy a tiny fraction of the
 // visible range. Start aligning with the nave before it fills the lens.
 const guide=ray(entry.eye,entry.front,max(range*.22,min(entry.distance,reach)));
 return (t,ratio)=>{
    // Slow the near end of the glide as the entrance fills the lens.
    const q=advance(out?1-t:t,.315),u=q+.215*q*(1-q);
    const eye=W.lerp(exterior.eye,entry.eye,u);
    const front=W.unit(sub(W.lerp(exterior.target,guide,u),eye));
    const right=W.unit(cross(front,[0,1,0]));
    const distance=mix(range,entry.distance,u);
    const lens=mix(exterior.lens[1],entry.lens[1],u);
    return {eye,target:ray(eye,front,distance),front,right,up:cross(right,front),distance,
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
function crossing(a,b,field,approach,sight){
 const [x,y,z]=a.eye,[ex,ey,ez]=b.eye;
 const dx=ex-x,dz=ez-z,d=hypot(dx,dz),length=hypot(d,ey-y);
 const start=azimuth(a.front),end=azimuth(b.front);
 const rise=pitchOf(a.front),fall=pitchOf(b.front);
 const turn=delta(start,end);
 const spin=abs(turn);
 const macro=a.inside?.macro||b.inside?.macro;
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
    let safe=max(land+38,water+14);
    for(const [u,v,r,h] of facades)if((px-u)**2+(pz-v)**2<r*r)safe=max(safe,h);
    const k=Math.round(f*bins);
    ceiling[k]=max(ceiling[k],safe);
 }
 // In the ocean stay submerged across the shelf, reef and abyss.
 // For other crossings, early lift and late descent leave space for
 // hills and treetops. Horizontal progress never changes direction.
 const close=a.inside?.focus||b.inside?.focus;
 const portrait=close&&!macro;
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
 const cruise=q=>submerged?min(deep,lake-1.167-2.766*soft((x+dx*q-1114)/129)):envelope(q);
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
 const duration=time+climb;
 const timing=!submerged&&(a.underwater||b.underwater||a.submerged||b.submerged)?
    waterClock(clock,point,a,b,duration):{time:duration,at:clock};
 return {time:timing.time,at(t,aspect){
    const [q,altitude]=point(timing.at(t));
    const px=x+dx*q,pz=z+dz*q;
    const ground=field.height(px,pz),waterline=field.height(px,pz,true);
    const eye=[px,altitude,pz];
    const u=advance(t,.238),mid=4*u*(1-u);
    // Sweep the shortest yaw once. The ground bearing can point behind
    // both views and would otherwise introduce a mid-flight reversal.
    const basis=look(start+turn*u,mix(rise,fall,u)+tiltBias*mid);
    // Rack focus only in the last metres. A wide lens while aloft
    // keeps the horizon stable during the approach to the riverbank.
    const rack=clamp(1730/time,.317,.69);
    const blend=a.inside?.macro&&b.inside?.macro?u:
       a.inside?.macro?advance(min(1,t/rack),.284):
       b.inside?.macro?1-advance(min(1,(1-t)/rack),.284):u;
    const lens=macro?Math.exp(mix(Math.log(a.lens[1]),Math.log(b.lens[1]),blend))*(1+.12*mid*bank):
      mix(a.lens[1],b.lens[1],blend)+.079*mid*bank;
    const distance=mix(farA,farB,u)+.19*mid*d;
    const depth=waterline-ground>.32?waterline-altitude:-2;
    const underwater=depth>0;
    return {eye,...basis,target:ray(eye,basis.front,distance),
       distance,waterline,depth,underwater,submerged:clamp((depth+.292)/1.084,0,1),
       focusDistance:(macro&&distance<5||portrait&&distance<22)?distance:0,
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
 const metres=getLength(Array.from({length:17},(_,i)=>path(i/16)));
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
 const out=door(from.inside,field,aspect),into=door(to.inside,field,aspect);
 if(out&&out.room===into?.room)return withinRoom(from,to,out.room,aspect);
 const legs=[];
 const start=out?.entry||from,finish=into?.entry||to;
 if(out)legs.push(corridor(from,out,field,aspect,true));
 const approach=entrance(from,to,out,into,field,aspect);
 const flight=crossing(start,finish,field,approach,!out&&!into?sight:null);
 legs.push(flight);
 if(into)legs.push(corridor(to,into,field,aspect,false));
 // Longer exterior legs can lend the entrance time for a tight turn.
 // Keep the full duration of short and medium approaches.
 const extra=legs.reduce((sum,leg)=>sum+(leg.extra||0),0);
 if(out&&into)flight.time-=min(extra,max(0,(flight.time-4200)*.14));
 const duration=legs.reduce((sum,part)=>sum+part.time,0);
 return {duration,camera(t,ratio=aspect){
    if(t<=0||t>=1){
       const c=t<=0?from:to;
       return {...c,lens:[c.lens[1]*ratio,c.lens[1]]};
    }
    let time=duration*t;
    for(const step of legs){
       if(time<=step.time)return step.at(time/step.time,ratio);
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
W.taps=(node,signal,accept,clear=()=>{})=>{
 let down=null,prior=null;
 const active=new Set(),opt={signal};
 const cancel=()=>{down=null;prior=null;clear()};
 node.addEventListener('pointerdown',e=>{
    if(e.target.closest('button,a,input,select')){down=null;prior=null;return}
    if(e.button!==0||e.shiftKey||e.metaKey||e.ctrlKey||e.altKey){cancel();return}
    active.add(e.pointerId);
    if(!e.isPrimary||active.size>1){cancel();return}
    down={x:e.clientX,y:e.clientY,id:e.pointerId,t:performance.now()};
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
    down=null;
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
