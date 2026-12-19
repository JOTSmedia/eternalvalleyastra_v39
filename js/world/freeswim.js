'use strict';
(() => {
const W=EV.world;
const {sin,cos,asin,atan2,hypot,abs,min,max,ceil,PI,exp}=Math;
const {clamp,mix,cross,ray,sub,dot}=W;
const wrap=a=>atan2(sin(a),cos(a));
const ease=f=>{const t=clamp(f,0,1);return t*t*(3-2*t)};
const calm=()=>EV.still?.()||EV.saver?.();
const zones=Object.entries(W.rooms).filter(([,r])=>r.water!=null);
const shores=new WeakMap();
// Only sample the family the camera is following. This also supplies
// an identical time basis for approach, tracking and the guide frames.
W.encounter=(field,key,time,aspect)=>{
 if(key==='rays')return W.rayEncounter(field,time,aspect);
 const aim=key==='squid'||key==='jellies'||key==='lanternfish'?W.midwaterEncounters:
           key==='sperm'||key==='orcas'?W.deepEncounters:W.oceanEncounters;
 return aim?.(field,time,aspect)?.[key]??null;
};

// Only the shore is tessellated more finely than the decoded heightfield.
// Keep its height pairs, not the meshes. Everywhere else the two triangles
// in each cell can be evaluated directly from the original 16-bit grid.
function swimMesh(field,vertices,split){
 const offset=new Map(),side=field.n===513?4:5;
 const start=field.n*field.n;
 const heights=new Float32Array(vertices.length/2-start*2);
 for(let p=0;p<split.length;p++)if(split[p])offset.set(p,offset.size*side*side*2);
 for(let i=start*4,j=0;i<vertices.length;i+=4){
   heights[j++]=vertices[i+1];heights[j++]=vertices[i+3];
 }
 shores.set(field,{offset,side,heights});
}
function triangle(a,b,c,d,u,v){
 return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}
// Intersect the decoded column (used by the other cameras) with the
// rendered triangles. The distinction matters near steep cascades.
function column(field,x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z)||x< -2039||x>2039||z< -1767||z>2311)return null;
 const water=field.height(x,z,true),bed=field.height(x,z),depth=water-bed;
 if(!(depth>=2.10))return null;
 const {data,n,step}=field;
 let base=bed,level=water;
 if(data&&step){
   let u=(x+2048)/step,v=(z+1776)/step;
   if(n===513)for(const row of [110,115]){
      if(v>row-1&&v<row+1)v=row+(v-row+.5)/(v<row-.5?.5:1.5);
   }
   const i=Math.floor(u),j=Math.floor(v),p=j*n+i;
   u-=i;v-=j;
   const fine=shores.get(field),offset=fine?.offset.get(p);
   let values=data,index=2*p,stride=2*n;
   if(offset!=null){
      const parts=fine.side-1;
      u*=parts;v*=parts;
      const a=min(Math.floor(u),parts-1),b=min(Math.floor(v),parts-1);
      u-=a;v-=b;values=fine.heights;stride=2*fine.side;index=offset+2*a+stride*b;
   }
   const at=k=>{
      const y=triangle(values[k],values[k+2],values[k+stride],values[k+stride+2],u,v);
      return offset==null?y/16-256:y;
   };
   base=max(base,at(index));level=min(level,at(index+1));
 }
 const space=level-base;
 if(!(space>=2.10))return null;
 // Use normal room clearances in deep water. The narrower allowance in
 // the rapids keeps a continuous route on both grids. Ocean swell needs
 // more headroom than the river, even in the shallows.
 const swell=.15*clamp(1-level,0,1);
 const above=min(1.126,.96+swell+.32*(space-2.10));
 const below=min(1.526,1.14-swell+.43*(space-2.10));
 const high=level-above,low=min(high,base+below);
 return {x,z,water,bed,depth,low,high};
}
// A direct selection never snaps across a bank. A caller may explicitly
// request a nearby launch when the original location is too shallow.
function swimPoint(field,x,z,radius=0){
 if(!Number.isFinite(x)||!Number.isFinite(z))return null;
 const guard=W.swimGuard?.(field);
 const launch=(a,b)=>{
    const q=column(field,a,b);
    return q&&guard&&guard.landing(q,q.high)==null?null:q;
 };
 const exact=launch(x,z);
 if(exact||!(radius>0)||!Number.isFinite(radius))return exact;
 if(x< -2039||x>2039||z< -1767||z>2311)return null;
 const limit=min(radius,6000);
 for(let r=0; r<limit;){
   const step=r<45?1:r<144?2:4;
   r=min(r+step,limit);
   const n=ceil(2*PI*r/step);
   let best=null;
   for(let i=0;i<n;i++){
     const a=i*2*PI/n,q=launch(x+r*cos(a),z+r*sin(a));
     if(q&&(!best||q.depth>best.depth))best=q;
   }
   if(best)return best;
 }
 return null;
}
const yawOf=c=>atan2(-c.front[0],-c.front[2]);
const pitchOf=c=>-asin(clamp(c.front[1],-1,1));
function basis(yaw,pitch,roll){
 const front=[-sin(yaw)*cos(pitch),-sin(pitch),-cos(yaw)*cos(pitch)];
 const r=[cos(yaw),0,-sin(yaw)],u=cross(r,front);
 const right=roll?r.map((v,i)=>v*cos(roll)+u[i]*sin(roll)):r;
 return {front,right,up:cross(right,front),roll};
}
function wet(eye,waterline){
 const depth=waterline-eye[1];
 return {waterline,depth,underwater:depth>0,submerged:clamp((depth+.292)/1.084,0,1)};
}
const lensFor=(depth,aspect)=>Math.tan(PI/180*(27+7.5*clamp((1.25-aspect)/.8,0,1)+7.713*clamp((depth+2.3)/6.6,0,1)));
// Start with the visitor's bearing if it leads into open water. At the
// bank choose a clear sightline down the channel instead of facing soil.
function heading(field,q,yaw){
 let best=-Infinity,angle=yaw,pitch=.028;
 for(let i=0;i<20;i++){
   const a=yaw+i*PI/10;
   let reach=0,slope=0;
   for(const d of [2,5,10,18,32]){
     const p=column(field,q.x-sin(a)*d,q.z-cos(a)*d);
     if(!p)break;
     reach=d;
     if(d<11)slope=atan2(q.water-p.water,d);
   }
   const score=reach+4*cos(a-yaw);
   if(score>best){best=score;angle=a;pitch=slope+.028}
   if(!i&&reach===32)break;
 }
 return [wrap(angle),clamp(pitch,-1.38,1.38)];
}
function destination(field,target,from,aspect){
 let x,y,z,yaw,pitch,distance=18,zoom=1,roll=0;
 if(typeof target==='string'){
    if(W.rooms[target]?.water==null)return null;
    const cam=W.camera(W.preset(target),field,aspect);
    [x,y,z]=cam.eye;yaw=yawOf(cam);pitch=pitchOf(cam);distance=cam.distance;
 }else if(Array.isArray(target)){
    if(target.length===2)[x,z]=target;
    else [x,y,z]=target;
 }else if(target)({x,y,z,yaw,pitch}=target);
 const q=column(field,x,z);
 if(!q)return null;
 const same=from?.underwater&&hypot(x-from.eye[0],z-from.eye[2])<.02;
 if(!Number.isFinite(y)||y>=q.water||y<=q.bed)y=same?from.eye[1]:q.water-clamp(q.depth*.36,1.29,7.5);
 y=clamp(y,q.low,q.high);
 const guard=W.swimGuard?.(field);
 if(guard){
    if(same||typeof target==='string'){
       if(guard.near(x,y,z))return null;
    }else{
       y=guard.landing(q,y);
       if(y==null)return null;
    }
 }
 if(!Number.isFinite(yaw)){
    const a=from?yawOf(from):0;
    const pair=same?[a,pitchOf(from)]:heading(field,q,a);
    yaw=pair[0];if(!Number.isFinite(pitch))pitch=pair[1];
    if(same){
       distance=from.distance;
       // A narrow tour viewport may be wider than the usual swim lens.
       // Preserve that exact first frame before the visitor takes over.
       zoom=from.lens[1]/lensFor(q.water-y,aspect);
       const level=basis(yaw,pitch,0);
       roll=atan2(dot(from.right,level.up),dot(from.right,level.right));
    }
 }
 if(!Number.isFinite(pitch))pitch=.028;
 return {q,y,yaw:wrap(yaw),pitch:clamp(pitch,-1.45,1.45),distance,zoom,roll};
}
function view(s,aspect){
 const {q,y,yaw,pitch,distance,roll,zoom}=s;
 const eye=[q.x,y,q.z],axes=basis(yaw,pitch,roll);
 const lens=zoom*lensFor(q.water-y,aspect);
 return {...axes,eye,target:ray(eye,axes.front,distance),distance,...wet(eye,q.water),
    lens:[aspect*lens,lens],inside:null,gate:1};
}
// Pick an orbit that looks back at the same spot. Avoid placing the eye
// behind a cliff when surfacing immediately below one of the falls.
function exterior(field,q,bearing,aspect){
 let best=Infinity,pose;
 const guard=W.swimGuard?.(field);
 for(let i=0;i<12;i++){
   const yaw=wrap(bearing+i*PI/6),v=[q.x,q.water+.35,q.z,yaw,.84,36];
   const [x,y,z]=W.camera(v,field,aspect).eye;
   let score=abs(wrap(yaw-bearing))*6+max(0,y-q.water-28);
   if(abs(x)>2045||z< -1773||z>2317)score+=400;
   for(const k of [.25,.5,.75]){
     const h=field.top(mix(q.x,x,k),mix(q.z,z,k));
     score+=max(0,h-q.water-14*k)*3;
   }
   if(guard&&score<best){
      // Orbit altitude follows terrain, but a separate crag or bridge
      // can still protrude into the approach. Prefer a clear bearing.
      if(guard.near(x,y,z,1,true))score+=1200;
      for(let j=1;j<=32&&score<best;j++){
         const t=j/32,h=ease(t);
         if(guard.near(mix(q.x,x,h),mix(q.water+1,y,t),mix(q.z,z,h),.99))score+=80;
      }
   }
   if(score<best){pose=v;best=score}
   if(!score)break;
 }
 return pose;
}

// A transfer within a continuous stretch of water stays submerged. Other
// journeys first fly over land, then descend vertically at the chosen
// point. In particular, no straight line through an island is permitted.
function passage(field,start,end,aspect,leaving,part={}){
 const finish=end(aspect);
 const d=hypot(start.eye[0]-finish.eye[0],start.eye[2]-finish.eye[2]);
 const guard=W.swimGuard?.(field);
 let swim=start.underwater&&finish.underwater;
 const course=swim?part.path||guard?.course(start,finish,column):null;
 if(swim&&guard)swim=!!course;
 else if(swim){
   const n=ceil(d/.7);
   for(let i=1;i<n;i++){
      if(!column(field,mix(start.eye[0],finish.eye[0],i/n),mix(start.eye[2],finish.eye[2],i/n))){
         swim=false;break;
      }
   }
 }
 const cancel=leaving&&!start.underwater;
 const altitude=start.eye[1]-finish.waterline;
 const local=leaving||!start.inside&&!start.underwater&&d<52&&altitude>3&&altitude<65;
 if(guard&&!part.leg&&!swim&&!cancel){
    // Keep the ordinary flight system untouched. Only a dive or rise
    // directly below an obstruction needs the additional swim leg.
    const shift=(c,p)=>ratio=>{
       const eye=[p.q.x,p.y,p.q.z],lens=c.lens[1];
       return {...c,eye,target:ray(eye,c.front,c.distance),lens:[ratio*lens,lens],...wet(eye,p.q.water)};
    };
    const out=start.underwater&&guard.shaft(start,finish,leaving,column,part.trail);
    const into=finish.underwater&&guard.shaft(finish,start,local,column);
    if(out||into){
       const legs=[],a=out?shift(start,out):null,b=into?shift(finish,into):end;
       if(a)legs.push(passage(field,start,a,aspect,false,{leg:true,path:out.path}));
       legs.push(passage(field,a?a(aspect):start,b,aspect,leaving,{leg:true}));
       if(into)legs.push(passage(field,b(aspect),end,aspect,false,{leg:true}));
       return {ms:legs.reduce((sum,p)=>sum+p.ms,0),at(time,ratio){
          for(const p of legs){
             if(time<=p.ms)return p.at(time,ratio);
             time-=p.ms;
          }
          return end(ratio);
       }};
    }
 }
 let approach=null,from=start;
 if(cancel)approach=W.directFlight(start,finish,field,aspect);
 else if(!swim&&!local){
    const [x,,z]=finish.eye,eye=[x,finish.waterline+4.6,z];
    from={...finish,eye,target:ray(eye,finish.front,finish.distance),...wet(eye,finish.waterline)};
    approach=W.directFlight(start,from,field,aspect);
 }
 const lead=approach?.duration||0;
 const length=max(course?.meters||0,hypot(...sub(from.eye,finish.eye)));
 const ms=cancel?lead:lead+min(5510,843+Math.log2(1+length/7)*353+1.32*length);
 const heading=yawOf(from),pitch=pitchOf(from);
 let turn=wrap(yawOf(finish)-heading);
 function at(time,ratio){
   if(time<=0)return {...start,lens:[ratio*start.lens[1],start.lens[1]]};
   const to=end(ratio);
   if(time>=ms)return to;
   if(time<lead){
      const t=time/lead,c=approach.camera(t,ratio);
      const [x,y,z]=c.eye,p=column(field,x,z);
      const floor=p?.low??field.height(x,z)+1.18;
      if(y<floor){
         c.eye[1]=floor;c.target[1]+=floor-y;
         Object.assign(c,wet(c.eye,field.height(x,z,true)));
      }
      const bank=(start.roll||0)*(1-ease(t*3));
      if(bank)Object.assign(c,basis(yawOf(c),pitchOf(c),bank));
      return c;
   }
   const u=ease((time-lead)/(ms-lead));
   let y=mix(from.eye[1],to.eye[1],u),h=u;
   if(!swim){
      const surface=(leaving?from:to).waterline+1;
      const height=(leaving?to:from).eye[1]-surface;
      const away=height>0?ease((y-surface)/height):u;
      h=leaving?away:1-away;
   }
   const route=course&&course(u);
   const x=route?.q.x??mix(from.eye[0],to.eye[0],h),z=route?.q.z??mix(from.eye[2],to.eye[2],h);
   const q=route?.q||column(field,x,z),water=q?.water??field.height(x,z,true);
   if(route)y=route.y;
   else if(swim&&q)y=clamp(water-mix(from.depth,to.depth,u),q.low,q.high);
   else y=max(y,q?.low??field.height(x,z)+1.18);
   // Unwrap an actively dragged destination across the ±π seam.
   turn+=wrap(yawOf(to)-heading-turn);
   const yaw=heading+turn*u;
   const axes=basis(yaw,mix(pitch,pitchOf(to),u),mix(from.roll||0,to.roll||0,u));
   const lens=mix(from.lens[1],to.lens[1],u),distance=mix(from.distance,to.distance,u);
   const eye=[x,y,z];
   return {eye,...axes,target:ray(eye,axes.front,distance),distance,lens:[ratio*lens,lens],
      ...wet(eye,water),inside:null,gate:mix(from.gate??1,to.gate??1,u)};
 }
 return {at,ms};
}

const aliases={ahead:'w',reverse:'s',left:'a',right:'d',up:'e',down:'q'};
const keyName=k=>aliases[k]||(k?.length===1?k.toLowerCase():k);
const moving=['w','s','a','d','q','e','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
function freeSwim(field,target,options={}){
 const aspect=options.aspect??(options.from?.lens[0]/options.from?.lens[1]);
 let ratio=aspect>0&&Number.isFinite(aspect)?aspect:16/9;
 let state=null,phase='entering',home=null,flight=null,pose=null;
 let elapsed=0,last=null,limit=null,suspended=false;
 let following=null,watching=false,previousTime=null;
 const clock=()=>options.clock?.()??0;
 const paused=()=>typeof options.paused==='function'?options.paused():options.paused??calm();
 function detach(){
    following=null;previousTime=null;watching=false;
 }
 function accompany(){
    if(!following||!state||phase!=='swimming'||suspended||paused())return;
    if(calm()||following==='sharks'&&W.hideSharks){detach();return}
    const time=clock();
    if(time===previousTime)return;
    const dt=previousTime==null?.017:clamp(time-previousTime,0,.112);
    previousTime=time;
    const next=W.encounter(field,following,time,ratio);
    if(!next){detach();return}
    // Steer to the moving side view gently. Changes of aspect, skipped
    // frames and the last metres of a dive can't snap the view sideways.
    const d=hypot(state.q.x-next.x,state.y-next.y,state.q.z-next.z);
    const k=min(1-exp(-dt*7.6),dt*9.4/max(d,.0001));
    const x=mix(state.q.x,next.x,k),z=mix(state.q.z,next.z,k);
    const q=column(field,x,z);
    if(!q){detach();return}
    const y=clamp(mix(state.y,next.y,k),q.low,q.high);
    if(W.swimGuard?.(field)?.near(x,y,z)){detach();return}
    state.q=q;state.y=y;
    const omega=1-exp(-dt*8.17);
    state.yaw=wrap(state.yaw+clamp(wrap(next.yaw-state.yaw)*omega,-dt*.69,dt*.69));
    state.pitch=mix(state.pitch,next.pitch,omega);
 }
 let forward=0,side=0,rise=0,turn=0,tilt=0;
 const held=new Set();
 const trail=[];
 function remember(q,y,force=false){
    const prev=trail.at(-1);
    if(prev&&hypot(q.x-prev.q.x,y-prev.y,q.z-prev.q.z)<(force?.001:.11))return;
    if(trail.length>=224)trail.splice(0,32);
    trail.push({q,y});
 }
 function camera(aspect=ratio){
    if(aspect>0&&Number.isFinite(aspect))ratio=aspect;
    accompany();
    return flight?flight.at(elapsed,ratio):phase==='done'?W.camera(pose,field,ratio):view(state,ratio);
 }
 function release(){
    held.clear();forward=side=rise=turn=tilt=0;
 }
 function suspend(flag=true){
    suspended=!!flag;last=null;
    if(suspended)release();
 }
 function arrive(){
    flight=null;last=null;
    if(phase==='surfacing'){
       phase='done';options.onSurface?.(pose.slice());
    }else phase='swimming';
 }
 function begin(from,to,instant){
    release();last=null;elapsed=0;limit=null;
    if(instant||calm())arrive();
    else flight=passage(field,from,to,ratio,phase==='surfacing',{trail});
    trail.length=0;
 }
 function go(point,instant=false){
    if(phase==='done')return false;
    let from=state?camera():options.from;
    const next=destination(field,point,from,ratio);
    if(!next)return false;
    detach();
    watching=!!point?.wildlife;
    following=point?.watch&&!calm()?point.watch:null;
    state=next;phase='entering';
    home={yaw:state.yaw,pitch:state.pitch};
    if(!from&&!instant&&!calm())from=W.camera(exterior(field,state.q,state.yaw,ratio),field,ratio);
    if(from?.underwater&&hypot(...sub(from.eye,[state.q.x,state.y,state.q.z]))<.015&&
       dot(from.front,view(state,ratio).front)>.999999)instant=true;
    // Predict the group's position when we arrive so that a long
    // transfer stays clear of the reef and ends facing the animals.
    if(following&&!instant&&!paused()){
       const a=passage(field,from,view.bind(null,state),ratio,false,{trail});
       const aim=W.encounter(field,following,clock()+a.ms*.001,ratio);
       const predicted=aim&&destination(field,aim,from,ratio);
       if(predicted){state=predicted;home={yaw:state.yaw,pitch:state.pitch}}
    }
    begin(from,view.bind(null,state),instant);
    return true;
 }
 function surface(instant=false){
    if(phase==='done'||phase==='surfacing')return false;
    const start=camera();
    const q=column(field,start.eye[0],start.eye[2])||state.q;
    detach();
    pose=exterior(field,q,yawOf(start),ratio);
    phase='surfacing';
    begin(start,a=>W.camera(pose,field,a),instant);
    return true;
 }
 function report(){
    const c=camera(),[x,y,z]=c.eye;
    const zone=zones.find(([,r])=>hypot(x-r.view[0],y-r.view[1],z-r.view[2])<42)?.[0]||null;
    return {x,y,z,water:c.waterline,bed:field.height(x,z),depth:c.depth,
       yaw:yawOf(c),pitch:pitchOf(c),phase,zone,limit,watching,following,blocked:limit==='shore'};
 }
 // Move in short sweeps, retaining depth below the local surface. Count
 // the vertical travel on a cascade against the same distance budget.
 function swim(along,across,up){
    const guard=W.swimGuard?.(field);
    const {yaw}=state,c=cos(yaw),s=sin(yaw);
    const n=clamp(ceil(hypot(along,across)/.32),1,8192);
    const dx=(across*c-along*s)/n,dz=(-across*s-along*c)/n;
    limit=null;
    for(let i=0;i<n&&(dx||dz);i++){
       const {q,y}=state,{x,z,water}=q;
       if(guard)remember(q,y);
       let a=clamp(x+dx,-2039,2039)-x,b=clamp(z+dz,-1767,2311)-z;
       if(abs(a-dx)+abs(b-dz)>1e-9)limit='shore';
       let next=column(field,x+a,z+b);
       if(!next){
          // Project an oblique stroke along the bank. A head-on stroke
          // stops where it is, without a sideways jump or a dry crossing.
          limit='shore';
          const wet=(u,v)=>field.height(u,v,true)-field.height(u,v);
          const gx=wet(x+.5,z)-wet(x-.5,z),gz=wet(x,z+.5)-wet(x,z-.5);
          const g=gx*gx+gz*gz;if(g<1e-8)break;
          const t=(a*gx+b*gz)/g;
          a-=gx*t;b-=gz*t;
          if(hypot(a,b)<.22*hypot(dx,dz))break;
          next=column(field,x+a,z+b);if(!next)break;
       }
       const stride=hypot(a,b);if(stride<1e-8)break;
       let altitude=clamp(y+next.water-water,next.low,next.high);
       // Near a lip, shortening the stroke can change which triangle
       // contains its endpoint. Recheck the resulting 3D distance.
       let length=hypot(stride,altitude-y);
       for(let j=0;j<4&&length>stride*1.001;j++){
          a*=stride/length;b*=stride/length;
          next=column(field,x+a,z+b);if(!next)break;
          altitude=clamp(y+next.water-water,next.low,next.high);
          length=hypot(a,b,altitude-y);
       }
       if(!next||length>stride*1.01){limit='shore';break}
       const slide=guard?.slide(q,y,next,altitude,column);
       if(slide){
          limit='obstacle';
          if(slide.q===q)break;
          state.q=slide.q;state.y=slide.y;
       }else{state.q=next;state.y=altitude}
    }
    if(up){
       const y=state.y+up,goal=clamp(y,state.q.low,state.q.high);
       if(guard&&state.y!==goal)remember(state.q,state.y,abs(goal-state.y)>.32);
       state.y=guard?guard.vertical(state.q.x,state.q.z,state.y,goal):goal;
       if(state.y!==goal)limit='obstacle';
       else if(state.y!==y&&!limit)limit=up>0?'surface':'bed';
    }
 }
 function look(dx,dy){
    if(dx||dy)detach();
    state.yaw=wrap(state.yaw+dx);state.pitch=clamp(state.pitch+dy,-1.45,1.45);
 }
 function drag(dx,dy){
    if((phase==='swimming'||phase==='entering')&&!suspended&&Number.isFinite(dx)&&Number.isFinite(dy))look(dx*.005*state.zoom,-dy*.004*state.zoom);
 }
 function zoom(factor){
    if((phase==='swimming'||phase==='entering')&&!suspended&&factor>0&&Number.isFinite(factor)){
       state.zoom=clamp(state.zoom*factor,min(.49,state.zoom),max(1.32,state.zoom));
    }
 }
 function action(k,amount=1){
    const key=keyName(k);
    if(key==='stop'){release();return true}
    if(phase!=='swimming'||suspended||!Number.isFinite(amount))return false;
    if(key==='r'||key==='Home'){
       release();detach();Object.assign(state,home,{roll:0,zoom:1});return true;
    }
    if(key==='+'||key==='='){zoom(.85);return true}
    if(key==='-'||key==='_'){zoom(1/.85);return true}
    if(key==='zoom'){zoom(amount);return true}
    if(!moving.includes(key))return false;
    detach();
    const step=clamp(amount,-2500,2500);
    if(key.startsWith('Arrow'))look(((key==='ArrowLeft')-(key==='ArrowRight'))*.113*step,
       ((key==='ArrowDown')-(key==='ArrowUp'))*.084*step);
    else swim(((key==='w')-(key==='s'))*step,((key==='d')-(key==='a'))*step,((key==='e')-(key==='q'))*step);
    return true;
 }
 function hold(k,down=true){
    const key=keyName(k);
    if(!moving.includes(key))return false;
    if(!down){held.delete(key);return true}
    if(suspended||phase==='done'||phase==='surfacing')return false;
    if(!held.size&&!flight)last=null;
    held.add(key);return true;
 }
 function tick(now){
    if(suspended||phase==='done'||!Number.isFinite(now))return false;
    const ms=last==null?0:max(0,now-last);last=now;
    if(flight){
       elapsed+=ms;
       if(elapsed>=flight.ms||calm())arrive();
       return phase!=='done';
    }
    const dt=min(.1,ms*.001),quiet=calm();
    const delta=(a,b)=>held.has(a)-held.has(b);
    const damp=(value,to,rate=12)=>{
       const v=quiet?to:mix(value,to,1-exp(-dt*rate));
       return abs(v-to)<.001?to:v;
    };
    const f=delta('w','s'),r=delta('d','a'),len=max(1,hypot(f,r));
    forward=damp(forward,f/len);side=damp(side,r/len);rise=damp(rise,delta('e','q'));
    turn=damp(turn,delta('ArrowLeft','ArrowRight'),18);tilt=damp(tilt,delta('ArrowDown','ArrowUp'),18);
    state.roll=damp(state.roll,quiet?0:.023*turn-.012*side,8);
    if(turn||tilt)look(1.46*turn*dt,1.08*tilt*dt);
    if(forward||side||rise){
       const speed=dt*clamp(3.85+state.q.depth*.39,4.8,18);
       swim(forward*speed,side*speed,rise*dt*clamp(2.25+state.q.depth*.22,2.7,13));
    }
    return !!(held.size||forward||side||rise||turn||tilt||state.roll||!paused());
 }
 // A direct URL resumes at its initial destination. Subsequent trips
 // use normal transitions unless motion is reduced or explicitly skipped.
 if(!go(target,options.instant))return null;
 return {tick,camera,report,go,detach,surface,drag,zoom,key:action,action,hold,release,suspend};
}
Object.assign(W,{swimMesh,swimPoint,freeSwim});
})();
