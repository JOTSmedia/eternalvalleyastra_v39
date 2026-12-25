'use strict';
(() => {
const W=EV.world;
const {clamp,mix,lerp,TAU,preset}=W;
const inputs=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','w','a','s','d','e','q','+','=','-','_','Home','r'];
function bounded(v){
 if(W.roomFor(v)){
   v[7]=clamp(v[7],.516,1.274);return v;
 }
 v[0]=clamp(v[0],-2039,2039);v[2]=clamp(v[2],-1767,2311);
 v[4]=clamp(v[4],-.32,1.45);v[5]=clamp(v[5],6.1,2920);
 return v;
}
function pan(view,dx,dz,field){
 if(W.roomFor(view))return W.interiorMotion(view,dx,dz,0,0,0,field);
 const a=view[3];
 const next=bounded([view[0]+dx*Math.cos(a)+dz*Math.sin(a),view[1],
   view[2]-dx*Math.sin(a)+dz*Math.cos(a),...view.slice(3)]);
 // Follow the change in local elevation. Replacing the height
 // outright discards the authored aim on the first pixel of travel.
 next[1]+=field.top(next[0],next[2])-field.top(view[0],view[2]);
 return next;
}
function move(view,key,field,delta=1){
 const v=view.slice();
 if(W.roomFor(v)){
   const side=(key==='d')-(key==='a'),along=(key==='s')-(key==='w');
   const turn=(key==='ArrowLeft')-(key==='ArrowRight'),look=(key==='ArrowDown')-(key==='ArrowUp');
   if(key==='+'||key==='=')v[7]*=Math.pow(.85,delta);
   if(key==='-'||key==='_')v[7]/=Math.pow(.85,delta);
   const r=W.roomFor(v),d=(r.stride||.814)*delta;
   const rise=((key==='e')-(key==='q'))*d;
   return W.interiorMotion(v,side*d,along*d,turn*.113*delta,look*.079*delta,rise,field);
 }
 const step=delta*clamp(v[5]*.061,5,120);
 if(key==='w'||key==='s')return pan(view,0,key==='w'?-step:step,field);
 if(key==='a'||key==='d')return pan(view,key==='a'?-step:step,0,field);
 if(key==='ArrowLeft')v[3]-=.085*delta;
 if(key==='ArrowRight')v[3]+=.085*delta;
 if(key==='ArrowUp')v[4]+=.055*delta;
 if(key==='ArrowDown')v[4]-=.055*delta;
 if(key==='+'||key==='=')v[5]*=Math.pow(.85,delta);
 if(key==='-'||key==='_')v[5]/=Math.pow(.85,delta);
 return bounded(v);
}
function transition(a,b,u){
 const t=u*u*(3-2*u);
 if(W.roomFor(a)&&a[6]===b[6])return W.roomTransition(a,b,t);
 const v=lerp(a.slice(0,6),b,t);
 const arc=Math.min(840,Math.hypot(a[0]-b[0],a[2]-b[2])*.4);
 v[1]+=arc*4*t*(1-t);v[5]+=arc*3*t*(1-t);
 const d=b[3]-a[3];v[3]=a[3]+(d-Math.round(d/TAU)*TAU)*t;
 return v;
}
// A critically damped step response, integrated exactly for the elapsed
// milliseconds. The two interpolations keep the same response at 30, 60
// or 120 Hz. A tap settles exactly and never carries the camera past it.
function followInput(blend=lerp,maxStep=46){
 let target=null,middle=null,shown=null,last=null,age=0,tau=20;
 function clear(){target=null;middle=null;shown=null;last=null}
 return {
    clear,active:()=>!!target,
    aim(current,next,response){
      if(EV.still()||EV.saver()){clear();return next}
      if(!target){
         middle=shown=current;
         last=null;
      }
      target=next;age=0;tau=response;
      return shown;
    },
    step(now){
      const dt=last==null?10:clamp(now-last,0,maxStep);
      last=now;
      age+=dt;
      if(age>=tau*10||EV.still()||EV.saver()){
         const end=target;clear();return end;
      }
      const r=dt/tau,keep=Math.exp(-r);
      shown=blend(blend(shown,middle,r/(1+r)),target,1-(1+r)*keep);
      middle=blend(middle,target,1-keep);
      return shown;
    }
 };
}
// In rooms interpolate the eye around any protected basin. Outside,
// interpolate the orbit radius logarithmically so a wheel notch has a
// consistent scale close to a memorial and high above the valley.
function followPose(a,b,t){
 const room=W.roomFor(a);
 const v=room?W.roomTransition(a,b,t):lerp(a,b,t);
 const k=room?7:5;
 v[k]=a[k]*Math.pow(b[k]/a[k],t);
 return v;
}
// Shared gestures for the atlas and orbit view. No global wheel or keyboard traps.
function gestures(el,actions,signal){
 const touches=new Map();
 let slop=0,pinch=null;
 const pos=e=>({x:e.clientX,y:e.clientY});
 const span=()=>{const [a,b]=touches.values();return Math.max(5,Math.hypot(a.x-b.x,a.y-b.y))};
 const middle=()=>{
   const [a,b]=touches.values();
   return {x:(a.x+b.x)/2,y:(a.y+b.y)/2};
 };
 function beginPinch(){
   const adjust=touches.size===2&&actions.pinch?.();
   pinch=adjust?{...middle(),span:span(),adjust,dx:0,dy:0,pending:null}:null;
 }
 function flushPinch(){
   if(!pinch?.pending)return;
   const {dx,dy,factor,frame}=pinch.pending;
   cancelAnimationFrame(frame);
   pinch.pending=null;pinch.dx=dx;pinch.dy=dy;
   pinch.adjust(dx,dy,factor);
 }
 signal.addEventListener('abort',()=>{if(pinch?.pending)cancelAnimationFrame(pinch.pending.frame)},{once:true});
 const ev=(name,fn,opts={})=>el.addEventListener(name,fn,{...opts,signal});
 ev('contextmenu',e=>e.preventDefault());
 ev('pointerdown',e=>{
   if(e.target.closest('button,a')&&!W.touchMarker?.(e))return;
   el.focus({preventScroll:true});
   slop=touches.size?0:W.dragThreshold(e.pointerType);
   touches.set(e.pointerId,pos(e));el.setPointerCapture(e.pointerId);
   el.classList.add('dragging');
   actions.press?.(true);
   if(touches.size===2)beginPinch();
 });
 ev('pointermove',e=>{
   const old=touches.get(e.pointerId);if(!old)return;
   const multi=touches.size>1,previous=multi?span():0;
   const anchor=multi&&actions.anchor?middle():undefined;
   if(!multi&&Math.hypot(e.clientX-old.x,e.clientY-old.y)<slop)return;
   slop=0;touches.set(e.pointerId,pos(e));
   if(multi&&pinch){
      const {x,y}=middle(),dx=x-pinch.x,dy=y-pinch.y,factor=pinch.span/span();
      // A touch controller reports the fingers separately. Honour the
      // distance immediately, but use a paired centre for translation.
      // If one finger stays still, commit its partner within two paints.
      const update=pinch.pending;
      if(update){
         Object.assign(update,{dx,dy,factor});
         if(update.id!==e.pointerId)return flushPinch();
      }else{
         const pending=pinch.pending={id:e.pointerId,dx,dy,factor};
         pending.frame=requestAnimationFrame(()=>{
            pending.frame=requestAnimationFrame(flushPinch);
         });
      }
      pinch.adjust(pinch.dx,pinch.dy,factor);
      return;
   }
   const dx=e.clientX-old.x,dy=e.clientY-old.y;
   if(multi)actions.zoom(previous/span(),17,anchor);
   if(dx||dy)actions.drag(dx/(multi?2:1),dy/(multi?2:1),multi||e.shiftKey||e.buttons===2);
 });
 const release=e=>{
   if(!touches.has(e.pointerId))return;
   flushPinch();
   touches.delete(e.pointerId);
   beginPinch();
   if(touches.size)return;
   el.classList.remove('dragging');
   actions.press?.(false);
 };
 for(const name of ['pointerup','pointercancel','lostpointercapture'])ev(name,release);
 ev('wheel',e=>{
   if(e.ctrlKey||e.metaKey)return;
   e.preventDefault();actions.zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?17:1),-180,180)*.0019),32,actions.anchor?pos(e):undefined);
 },{passive:false});
 // Pair active navigation keys by physical code. Releasing Shift
 // before the zoom key changes the character on some keyboards.
 const pressed=new Map();
 const keyName=e=>e.key==='='?'+':e.key==='_'?'-':e.key.length===1?e.key.toLowerCase():e.key;
 ev('blur',()=>pressed.clear());
 ev('keyup',e=>{
   const id=e.code||keyName(e),key=pressed.get(id);
   if(!key)return;
   pressed.delete(id);actions.releaseKey?.(key);
 });
 ev('keydown',e=>{
   const id=e.code||keyName(e),key=pressed.get(id)||keyName(e);
   if(e.altKey||e.metaKey||e.ctrlKey||!inputs.includes(key)||e.target!==el)return;
   if((key==='q'||key==='e')&&!actions.submerged?.())return;
   pressed.set(id,key);e.preventDefault();actions.key(key,e);
 });
}
// A direct approach starts at a prepared exterior view. Travel from a
// different place first reaches that same view, then crosses the sill.
function doorway(view,base,key,next,field,aspect){
 const {rooms,journey}=W;
 const dest=rooms[key];
 // The authored dive starts at its own shore or reef. In the other
 // direction the live camera can surface facing its next destination.
 if(dest?.water==null||dest.outside!==base)return null;
 const legs=[];
 function leg(ms,anchored,sample){legs.push({ms,anchored,sample})}
 let pose=view;
 const reach=(to,ms)=>{
   const a=pose;
   if(a.some((q,i)=>Math.abs(q-to[i])>.003))leg(ms,false,t=>transition(a,to,t));
   pose=to;
 };
 reach(preset(base),1150);
 leg(dest.duration,true,journey(dest,pose,next,field,aspect));
 const duration=legs.reduce((sum,p)=>sum+p.ms,0);
 return {duration,sample(t){
    let ms=duration*t;
    for(const leg of legs){
       if(ms<=leg.ms)return [leg.sample(ms/leg.ms),leg.anchored];
       ms-=leg.ms;
    }
    return [next,false];
 }};
}
function orbit(canvas,renderer,field,id,signal,orientation,initial=null,timing=null,returnToPlace=null){
 const gateState=key=>key==='grand-gate-closed'||key==='sea-landing'?0:1;
 let gate=gateState(id),foot=null;
 const held=new Map(),easing=followInput(followPose),glance=followInput();
 let framed=null;
 function settle(){
    if(framed)view=framed;
    framed=null;easing.clear();glance.clear();held.clear();
 }
 // A key tap always covers one increment. Continue holding for an
 // uninterrupted move that follows animation time, including in rooms.
 function moveKeys(now){
    if(foot||!held.size)return;
    if(document.hidden||EV.dialog?.open){held.clear();return}
    for(const [k,start] of held){
      if(now<=start)continue;
      const dt=Math.min(50,now-start);
      const orbitZoom=(k==='+'||k==='-')&&!sample&&!W.roomFor(view)&&!animation;
      // A held zoom used to cover several kilometres per second as
      // the radius grew. Ease towards a constant speed at long range.
      const rate=orbitZoom ? .0072/Math.hypot(1,view[5]/786) : .0105;
      key(k,null,dt*rate);
      held.set(k,now);
    }
 }
 let pivot=null;
 function changeBearing(before){
    if(!before||EV.still()||EV.saver()){pivot=null;return}
    const after=foot.camera(aspect());
    if(Math.hypot(...W.sub(after.eye,before.eye))>2.5)return;
    const bearing=cam=>Math.atan2(-cam.front[0],-cam.front[2]);
    const a=bearing(before)-bearing(after);
    const delta=a-Math.round(a/TAU)*TAU;
    pivot={start:performance.now(),yaw:delta,rise:Math.asin(before.front[1])-Math.asin(after.front[1]),before,ms:390+Math.abs(delta)*207};
 }
 function turn(cam,now){
    if(!pivot)return;
    const u=clamp((now-pivot.start)/pivot.ms,0,1);
    if(u>=1){pivot=null;return}
    const blend=1-u*u*(3-2*u);
    const yaw=Math.atan2(-cam.front[0],-cam.front[2])+blend*pivot.yaw;
    const rise=clamp(Math.asin(cam.front[1])+blend*pivot.rise,-1.45,1.45);
    cam.front=[-Math.sin(yaw)*Math.cos(rise),Math.sin(rise),-Math.cos(yaw)*Math.cos(rise)];
    cam.right=W.unit(W.cross(cam.front,[0,1,0]));
    cam.up=W.cross(cam.right,cam.front);
    cam.eye=lerp(cam.eye,pivot.before.eye,blend);
    cam.lens=lerp(cam.lens,pivot.before.lens,blend);
    cam.target=W.ray(cam.eye,cam.front,11);
 }
 function step(k,amount){
    if(!foot)return;
    const before=['reverse','ahead','toggle'].includes(k)?foot.camera(aspect()):null;
    if(['r','Home','prev','next','seek','stop'].includes(k))pivot=null;
    foot.action(k,amount);
    if(before&&W.dot(before.front,foot.camera(aspect()).front)<.992)changeBearing(before);
    activeUntil=performance.now()+132;
    request();
 }
 function startWalk(id,state){
    if(!W.walks?.[id])return false;
    settle();animation=null;base=id;view=preset(id);
    const before=foot?.camera(aspect());
    pivot=null;foot=W.walker(id,field,state);
    changeBearing(before);
    request();
    return foot.report();
 }
 function release(){
    held.clear();
    if(foot)step('stop');
 }
 // A tap moves one step. For held keys integrate metres or angle per
 // second, independent of the system's initial delay and repeat rate.
 function walkKeys(now){
    if(!held.size)return false;
    for(const [key,from] of held){
      if(now<from)continue;
      const delta=Math.min(66,now-from);
      const scale=key==='w'||key==='s'?.0032:key==='a'||key==='d'?.005:.0137;
      if(delta>0)foot.action(key,delta*scale);
      held.set(key,now);
    }
    return true;
 }
 // A temporary display pauses the ordinary camera without overwriting
 // its landmark, orbit, travel controls or map handoff.
 let sample=null,lastCamera=null,runningSample=null,pausedWalk=null;
 function inspect(display){
    if(display&&(guided()||pausedWalk||foot&&!display.gardenPreview))return false;
    // A plot inspection is a temporary orbit. Preserve the exact lane,
    // gaze, progress and direction, but never resume walking on dismissal.
    if(display&&foot){
       release();
       pausedWalk=foot;foot=null;pivot=null;
    }else if(!display&&pausedWalk){
       foot=pausedWalk;pausedWalk=null;
    }
    if(display&&animation){view=animation.b;gate=gateState(base);animation=null}
    settle();sample=display;runningSample=null;wake();
    return true;
 }
 function wake(){activeUntil=performance.now()+145;request()}
 let view=initial||preset(id),base=id,frame=0,last=0,t=timing?.time||0,animation=null,activeUntil=0,paused=EV.still()||EV.saver()||!!timing?.paused;
 const request=()=>{if(!frame&&!document.hidden&&!signal.aborted)frame=requestAnimationFrame(draw)};
 const aspect=()=>canvas.clientWidth/Math.max(1,canvas.clientHeight);
 const guided=()=>!!(animation?.travel||animation?.threshold||animation?.direct);
 function syncFlight(){
    if(document.hidden||EV.dialog?.open)release();
    if(!animation)return;
    const now=performance.now(),freeze=animation.hold||document.hidden||EV.dialog?.open;
    if(freeze&&animation.frozen==null){
       animation.frozen=now;
       animation.last=null;
    }
    if(!freeze&&animation.frozen!=null){
       const delta=now-animation.frozen;
       if(animation.recenter!=null)animation.recenter+=delta;
       if(animation.fitting)animation.fitting.start+=delta;
       animation.frozen=null;
       request();
    }
 }
 function hold(flag){
    if(!guided())return false;
    if(animation.hold===flag)return flag;
    animation.hold=flag;
    syncFlight();
    if(animation.look){
       const v=animation.shown||animation.look;
       glance.clear();
       animation.shown=null;
       animation.look=[Math.atan2(Math.sin(v[0]),Math.cos(v[0])),v[1],v[2]];
       animation.recenter=flag?null:performance.now();
    }
    if(canvas.dispatchEvent)canvas.dispatchEvent(new Event('flightchange'));
    request();
    return flag;
 }
 // Free look is relative to the actual eye on the path. In particular,
 // an interrupted dive never resets above the water or drops into rock.
 function look(turn,tilt,zoom=1,response=18){
    hold(true);
    const v=animation.look||[0,0,1];
    animation.look=[v[0]+turn,clamp(v[1]+tilt,-1.32,1.32),clamp(v[2]*zoom,.321,1.33)];
    animation.shown=glance.aim(v,animation.look,response);
    activeUntil=performance.now()+116;
    request();
 }
 function gaze(cam,now){
    if(!animation?.look)return;
    if(glance.active())animation.shown=glance.step(now);
    const [turn,tilt,zoom]=animation.recenter!=null?animation.look:animation.shown||animation.look;
    const ms=575+Math.abs(turn)*364;
    const dt=animation.recenter==null?0:clamp(((animation.frozen??now)-animation.recenter)/ms,0,1);
    const u=1.-dt*dt*(3.-2.*dt);
    // Interrupting a return starts at the actual bearing on screen.
    if(animation.recenter!=null)animation.shown=[turn*u,tilt*u,mix(1,zoom,u)];
    const a=Math.atan2(-cam.front[0],-cam.front[2])+turn*u;
    const b=clamp(-Math.asin(clamp(cam.front[1],-1,1))+tilt*u,-1.49,1.49);
    cam.front=[-Math.sin(a)*Math.cos(b),-Math.sin(b),-Math.cos(a)*Math.cos(b)];
    cam.right=W.unit(W.cross(cam.front,[0,1,0]));
    cam.up=W.cross(cam.right,cam.front);
    cam.lens=cam.lens.map(x=>x*mix(1,zoom,u));
    if(dt===1)animation.look=animation.shown=null;
 }
 // Every guided path has a fixed landing camera. Retain the authored
 // eye and aim when the screen turns. The horizontal field of view
 // responds immediately, then we ease to the new framing on arrival.
 function landing(now){
    const ratio=aspect(),flight=animation;
    if(!flight.fitting&&flight.ratio===ratio)return null;
    if(!flight.fitting||ratio!==flight.fitting.to){
       const from=flight.fitting?.current||flight.ratio;
       const a=W.camera(flight.b,field,from),b=W.camera(flight.b,field,ratio);
       const delta=Math.hypot(...W.sub(a.eye,b.eye))+.18*Math.hypot(...W.sub(a.target,b.target));
       const factor=Math.abs(Math.log(b.lens[1]/a.lens[1]));
       if(delta<.015&&factor<.002)return null;
       const duration=clamp(242+delta*4.1+factor*870,288,1660);
       flight.fitting={from,to:ratio,current:from,start:now,duration};
    }
    const fit=flight.fitting,t=clamp((now-fit.start)/fit.duration,0,1);
    if(t===1)return null;
    fit.current=fit.from*Math.pow(fit.to/fit.from,t*t*(3.-2.*t));
    const cam=W.camera(flight.b,field,fit.current);
    cam.lens[0]=cam.lens[1]*ratio;
    return cam;
 }
 function draw(now){
   frame=0;if(document.hidden||signal.aborted)return;
   moveKeys(now);
   let moving=now<activeUntil||held.size>0,directView=null;
   if(easing.active()){
     framed=easing.step(now);
     if(!easing.active())framed=null;
     moving=true;
   }
   if(foot){
     const holding=walkKeys(now);
     moving=foot.tick(now,document.hidden||!!EV.dialog?.open)||holding||moving||!!pivot;
   }
   if(animation){
     // Start at the last painted eye, including when a dialog took a
     // frame to close. A hidden tab or a paused flight has no elapsed
     // motion to catch up with when it returns.
     if(animation.frozen==null){
        animation.elapsed+=1000*animation.interval(now,animation.last);
        animation.last=now;
     }
     const part=clamp(animation.elapsed/animation.duration,0,1);
     if(guided()&&part>=1){
       directView=landing(animation.frozen??now);
     }else if(animation.direct){
       directView=animation.direct.camera(part,aspect());
     }else if(animation.threshold){
       [view,animation.onPath]=animation.threshold.sample(part);
     }else if(animation.travel){
       animation.onPath=true;
       view=animation.travel(part);
     }else view=transition(animation.a,animation.b,part);
     if(part<1&&(animation.travel||animation.threshold)&&animation.ratio!==aspect()){
       directView=W.camera(view,field,animation.ratio,animation.onPath);
       directView.lens[0]=directView.lens[1]*aspect();
     }
     const swing=animation.travel?Math.min(1,part*8):part;
     gate=mix(animation.startGate,gateState(base),swing*swing*(3-2*swing));
     if(part>=1){
       view=animation.b;animation.onPath=false;
       // A late resume can reach the destination before the visitor
       // has finished looking back. Finish the turn at the landing.
       if(!animation.look&&!directView)animation=null;
     }
     moving=!!animation&&animation.frozen==null||now<activeUntil||glance.active();
   }
   // The tour owns its play state. It can be completely still while
   // paused, and never seeks or restarts wildlife at the loop seam.
   const touring=!!sample?.tick;
   if(touring){
      const driver=sample;
      const run=driver.tick(now);
      // Reaching the surface may have handed the camera back during
      // tick. That handoff queues its own frame with the new pose.
      if(sample!==driver||signal.aborted)return;
      moving=run||(sample.playback?held.size>0:moving)||!!sample.easing?.();
      if(run&&last&&runningSample===sample&&(!sample.swimming||!paused))t+=Math.min((now-last)*.001,.1);
      runningSample=run?sample:null;
   }else{
      // Keep close subjects (leaf tips, wing beats and Kaya's ears)
      // on every second 60 Hz frame even with the camera at rest.
      // Wider valley views keep the lower idle power budget.
      const interval=W.closeups[base]?31:39;
      if(!moving&&!paused&&last&&now-last<interval){request();return}
      if(!paused&&last)t+=Math.min((now-last)*.001,.07);
   }
   const cam=directView||(sample?sample.camera(aspect()):foot?foot.camera(aspect()):W.camera(framed||view,field,aspect(),!!animation?.onPath));
   if(foot)turn(cam,now);
   else if(!sample){gaze(cam,now);cam.gate=gate}
   if(!sample)lastCamera=cam;
   const heldView=sample?.held?.();
   const animated=sample?.playback?.()||moving&&!heldView;
   renderer.draw(cam,t,animated);
   sample?.painted?.();
   if(!sample)orientation(framed||view,cam,!!animation,foot?.report());
   last=now;
   if(moving&&!heldView||!touring&&!paused)request();
 }
 function direct(next,response=17){
   animation=null;gate=gateState(base);
   const target=bounded(next);
   framed=easing.aim(view,target,response);
   if(!easing.active())framed=null;
   view=target;wake();
 }
 function visit(key,instant=false,via=null){
   settle();
   // Leave by the opening ahead of us. The old return route
   // followed the entrance shots in reverse, facing into the room.
   const sourceRoom=W.rooms[base],destination=W.rooms[key];
   const leaving=via?.connection&&sourceRoom?.outside===key;
   const entering=via?.connection&&destination?.outside===base&&destination.water==null;
   const source=base,startView=preset(base);
   // A scenic rail starts at the framed landmark. After a manual
   // move take off from the actual eye, including an interrupted leg.
   const displaced=via?.shots&&lastCamera&&(foot||animation||startView.some((v,i)=>Math.abs(v-view[i])>.002));
   const picked=!!via?.direct||leaving||entering||displaced,orbiting=!foot&&!animation;
   if(foot){foot=null;pivot=null;held.clear();if(!picked)instant=true}
   base=key;const next=via?.pose?.slice()||preset(base);
   if(instant||EV.still()||EV.saver()){animation=null;gate=gateState(base);view=next;activeUntil=0}
   else if(picked&&orbiting&&!via.from&&!via.camera&&view[6]&&view[6]===next[6]){
     animation={a:view.slice(),b:next,startGate:gate,duration:912};
   }else if(picked&&(lastCamera||via.from||via.camera)&&(source!==key||via.reframe)){
     const direct=W.directFlight(via.camera||(via.from?W.camera(via.from,field,aspect()):lastCamera),W.camera(next,field,aspect()),field,aspect(),via.sight);
     // The explicit Enter and Outside controls are scenic passages.
     // Keep their slower pace. Ordinary picks retain direct timing.
     const linger=entering?destination.duration:leaving&&sourceRoom.water==null?sourceRoom.duration:0;
     const duration=Math.max(direct.duration,linger);
     animation={a:view.slice(),b:next,startGate:via.camera?.gate??gate,duration,direct,ratio:aspect()};
   }else{
     const threshold=doorway(view,source,key,next,field,aspect());
     const travel=!threshold&&via?.shots?W.journey(via,startView,next,field,aspect()):null;
     animation={a:view.slice(),b:next,threshold,travel,ratio:aspect(),startGate:gate,duration:threshold?.duration||travel?.duration||via?.duration||(gate!==gateState(base)?1780:1100)};
   }
   if(animation)Object.assign(animation,{elapsed:0,interval:W.transport(),last:null});
   syncFlight();request();
   return guided();
 }
 function zoom(f,response=32){
   if(sample){sample.zoom(f,response);return wake()}
   if(foot)return step('zoom',f);
   if(guided())return look(0,0,f,response);
   const v=view.slice();v[W.roomFor(v)?7:5]*=f;
   direct(v,response);
 }
 function key(k,e,amount=1){
   if(e&&!foot&&(!sample||sample.continuousKeys)&&k!=='r'&&k!=='Home'&&!EV.still()&&!EV.saver()){
      if(e.repeat)return;
      held.set(k,performance.now()+91);
   }
   if(sample){sample.key(k,amount);return wake()}
   if(foot){
      if(e?.repeat)return;
      if(e&&['w','s','a','d','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k))held.set(k,performance.now()+171);
      return step(k);
   }
   if(k==='Home'||k==='r'){
      const home=preset(base);
      // The map can leave an outside camera attached to an interior
      // destination. A plain orbit reset cannot cross the threshold.
      if(!guided()&&W.roomFor(view)!==W.roomFor(home)){
         if(returnToPlace)return returnToPlace();
         return visit(base,false,{direct:true,reframe:true,camera:lastCamera||W.camera(view,field,aspect())});
      }
      visit(base,guided());
   }
   else if(guided()){
     if(['+','=','-','_'].includes(k))return zoom(Math.pow(k==='+'||k==='='?.831:1/.831,amount));
     const yaw=({a:.114,d:-.114,ArrowLeft:.114,ArrowRight:-.114})[k]||0;
     const pitch=({w:-.084,s:.084,ArrowUp:-.084,ArrowDown:.084})[k]||0;
     look(yaw*amount,pitch*amount,1,30);
   }else direct(move(view,k,field,amount),30);
 }
 function drag(dx,dy,translate){
   if(sample){sample.drag(dx,dy);return wake()}
   if(foot){foot.drag(dx,dy,translate);activeUntil=performance.now()+154;request();return}
   if(guided())return look(dx*.0047,-dy*.0045);
   if(W.roomFor(view)){
     const scale=.015*view[7];
     direct(translate?W.interiorMotion(view,-dx*scale,-dy*scale,0,0,0,field):W.interiorMotion(view,0,0,dx*.005*view[7],-dy*.004*view[7]));
   }else if(translate){
    const scale=view[5]/Math.max(240,canvas.clientHeight);
    direct(pan(view,-dx*scale,-dy*scale,field));
   }else{
    const v=view.slice();v[3]-=dx*.006;v[4]+=dy*.004;direct(v);
   }
 }
 canvas.addEventListener('blur',()=>held.clear(),{signal});
 const releaseKey=k=>{if(held.delete(k))request()};
 canvas.addEventListener('keydown',e=>{
   if(foot&&e.key===' '&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
      e.preventDefault();if(!e.repeat)step('toggle');return;
   }
   if(e.key==='Escape'&&guided()){e.preventDefault();visit(base,true,{pose:animation.b})}
   if(e.key===' '&&guided()&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();if(!e.repeat)hold(!animation.hold)}
 },{signal});
 // Resolve both fingers from one fixed pose. Applying two partial
 // pans at different zoom levels otherwise moves the orbit centre
 // even when the midpoint hasn't changed.
 function pinch(){
   if(sample||foot||guided())return;
   const start=view.slice(),place=base,room=W.roomFor(start);
   return (dx,dy,factor)=>{
      if(sample||foot||guided()||base!==place)return;
      const v=start.slice();
      v[room?7:5]*=factor;
      bounded(v);
      if(!(dx||dy))return direct(v);
      const k=room ? .015*v[7] : v[5]/Math.max(240,canvas.clientHeight);
      direct(pan(v,-dx*k,-dy*k,field));
   };
 }
 gestures(canvas,{key,releaseKey,zoom,drag,pinch,press:flag=>sample?.press?.(flag),submerged:()=>W.roomFor(view)?.water!=null},signal);
 if(EV.dialog){
   const dialogObserver=new MutationObserver(syncFlight);
   dialogObserver.observe(EV.dialog,{attributes:true,attributeFilter:['open']});
   signal.addEventListener('abort',()=>dialogObserver.disconnect(),{once:true});
 }
 const visibility=()=>{syncFlight();if(document.hidden){cancelAnimationFrame(frame);frame=0;last=0}else request()};
 document.addEventListener('visibilitychange',visibility,{signal});
 const resize=new ResizeObserver(request);resize.observe(canvas);
 document.addEventListener('evprefs',()=>{
   if(EV.still()||EV.saver()){release();framed=null;easing.clear();glance.clear();paused=true;gate=gateState(base);if(animation){view=animation.b;animation=null}}
   request();
 },{signal});
 signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);resize.disconnect();renderer.dispose()},{once:true});
 request();
 return {visit,zoom,key,inspect,wake,startWalk,step,paths:()=>W.pathOptions(field,foot),onFoot:()=>foot?.snapshot(),walking:()=>foot?.report(),timing:()=>({time:t,paused}),flightHeld:()=>!!animation?.hold,toggleFlight:()=>hold(!animation?.hold),snapshot:()=>[...(animation?.b||framed||view)],pan:(dx,dy)=>drag(dx,dy,true),
   pause(){paused=!paused;request();return paused},paused:()=>paused};
}
Object.assign(W,{followInput,bounded,pan,move,transition,gestures,orbit});
})();
