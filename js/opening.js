'use strict';
(() => {
const {$,place,icon,dialog,world:W,load}=EV;
// A neutral orbit. This decorative view never reads a saved pin or
// requests a position, and it releases its drawing resources on arrival.
function blueHour(cover,signal){
   let canvas=$('#welcome-earth',cover);
   const sky=$('#night-sky',cover);
   const context=sky.getContext('2d');
   let clock=0,last=0,frame=0,paint;
   function stars(){
      if(!context)return;
      const w=sky.width=Math.round(sky.clientWidth*1.5);
      const h=sky.height=Math.round(sky.clientHeight*1.5);
      let seed=7007;
      function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
      const count=Math.min(3200,Math.round(w*h/1470));
      for(let i=0;i<count;i++){
          const x=random()*w,y=random()*h;
          const r=.37+Math.pow(random(),9)*1.17;
          const tint=random()>.72?'255,225,182':'208,233,255';
          const alpha=.14+.53*random();
          if(r>1.43){
            const light=context.createRadialGradient(x,y,0,x,y,9);
            light.addColorStop(0,'rgba('+tint+',.53)');
            light.addColorStop(.19,'rgba('+tint+',.16)');
            light.addColorStop(1,'rgba('+tint+',0)');
            context.fillStyle=light;context.fillRect(x-9,y-9,18,18);
          }
          context.fillStyle='rgba('+tint+','+alpha+')';
          context.beginPath();context.arc(x,y,r,0,Math.PI*2);context.fill();
      }
   }
   function draw(now){
      frame=0;
      if(signal.aborted||!paint||document.hidden)return;
      if(last)clock+=Math.max(0,Math.min(50,now-last));
      last=now;
      const w=canvas.clientWidth,h=canvas.clientHeight;
      paint(w,h,Math.min(w,h)*.437,19,-62+clock*.0034,false,clock*.001);
      if(!EV.still())frame=requestAnimationFrame(draw);
   }
   let worker,timeout;
   function view(){
      return {w:canvas.clientWidth,h:canvas.clientHeight,density:devicePixelRatio||1,
              still:EV.still(),hidden:document.hidden};
   }
   function show(){
      if(worker){worker.postMessage({view:view()});return}
      cancelAnimationFrame(frame);last=0;
      if(!document.hidden&&paint&&!signal.aborted)draw(performance.now());
   }
   stars();
   const observer=new ResizeObserver(()=>{stars();show()});
   observer.observe(cover);
   document.addEventListener('visibilitychange',show,{signal});
   document.addEventListener('evprefs',show,{signal});
   function disposeWorker(){
      clearTimeout(timeout);
      worker?.terminate();
      worker=null;
   }
   signal.addEventListener('abort',()=>{
      disposeWorker();
      cancelAnimationFrame(frame);observer.disconnect();
   },{once:true});
   if(EV.saver())return;
   const image=new Image();
   function local(){
      if(signal.aborted||paint)return;
      disposeWorker();
      try{
        // A canvas handed to a worker cannot create a page context again.
        // Leave the poster in place until a replacement actually draws.
        const next=canvas.cloneNode(false);
        next.classList.remove('visible');
        paint=EV.globe(next,image,signal,true);
        if(!paint)return;
        canvas.replaceWith(next);canvas=next;
        show();canvas.classList.add('visible');
      }catch{paint=null}
   }
   image.onload=async()=>{
      if(signal.aborted)return;
      if(EV.still()||location.protocol==='file:'||!canvas.transferControlToOffscreen||
         !globalThis.Worker||!globalThis.createImageBitmap)return local();
      let bitmap;
      try{
        bitmap=await createImageBitmap(image);
        if(signal.aborted){bitmap.close();return}
        worker=new Worker(EV.globe.source,{name:'earth-orbit'});
        worker.onerror=e=>{e.preventDefault();local()};
        worker.onmessage=e=>{
           if(signal.aborted||!worker)return;
           if(e.data==='fallback')return local();
           if(e.data!=='painted')return;
           clearTimeout(timeout);canvas.classList.add('visible');
        };
        const layer=canvas.transferControlToOffscreen();
        worker.postMessage({canvas:layer,image:bitmap,view:view()},[layer,bitmap]);
        timeout=setTimeout(local,1500);
      }catch{
        bitmap?.close();local();
      }
   };
   image.src='assets/world/earth.jpg';
}
// The welcome belongs to the initial page load only. Its life is bound to
// this route so going straight to Home or Map cancels every pending timer.
EV.welcomeTour=(signal,touring)=>{
   const cover=$('#river-welcome');
   if(!cover)return;
   const html=document.documentElement;
   if(!touring||!html.classList.contains('arriving')){
      html.classList.remove('arriving');cover.remove();return;
   }
   const underneath=[$('#mast'),EV.main,$('.skip')];
   for(const node of underneath)node.inert=true;
   const start=performance.now();
   const lifetime=new AbortController();
   blueHour(cover,lifetime.signal);
   let frame,minimum,fade,closed=false,opening=false,gl,fence;
   function clearFence(){
      if(fence&&!gl.isContextLost())gl.deleteSync(fence);
      fence=null;
   }
   const slow=setTimeout(()=>{
      $('[role=status]',cover).textContent='Still preparing the valley. You can open Earth, Home or the map now.';
   },6500);
   function remove(){
      if(closed)return;
      closed=true;lifetime.abort();
      clearTimeout(slow);clearTimeout(minimum);clearTimeout(fade);
      cancelAnimationFrame(frame);clearFence();
      for(const node of underneath)node.inert=false;
      cover.remove();html.classList.remove('arriving');
      EV.intro=null;
      signal.removeEventListener('abort',remove);
   }
   function reveal(enter,canvas){
      if(opening||closed)return;
      opening=true;
      // A submitted frame can still be in the graphics queue. Check
      // once per refresh, without blocking Home or the map shortcuts.
      gl=canvas.getContext('webgl2');
      const until=performance.now()+2800;
      if(gl&&!gl.isContextLost()){
         fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
         gl.flush();
      }
      frame=requestAnimationFrame(function ready(){
         if(closed)return;
         if(fence&&!gl.isContextLost()&&performance.now()<until&&
            gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){
            frame=requestAnimationFrame(ready);
            return;
         }
         clearFence();clearTimeout(slow);
         minimum=setTimeout(()=>{
            cover.classList.add('ready');
            fade=setTimeout(()=>{
               if(closed)return;
               const focus=cover.contains(document.activeElement);
               remove();
               if(!signal.aborted)enter(focus);
            },EV.still()?0:640);
         },EV.still()?0:Math.max(0,2050-(performance.now()-start)));
      });
   }
   signal.addEventListener('abort',remove,{once:true});
   EV.intro={remove,reveal};
};
// Hold a WebGL context only during the single synchronous route change
// from the hero to the 3D explorer. The same canvas keeps its GPU data.
let transfer=null,manuallyPaused=false,pausedAt=null;
W.takeOpening=()=>{
   const current=transfer;
   transfer=null;
   return current;
};
EV.opening=signal=>{
   const panel=$('.arrival'),stage=$('.opening-stage'),play=$('#opening-play'),
      enter=$('#opening-enter'),explore=$('#opening-roam'),where=$('#opening-name'),
      status=$('#opening-status'),places=$('#opening-places');
   const canvas=document.createElement('canvas');
   canvas.setAttribute('aria-hidden','true');
   canvas.id='opening-world';
   let waiting=false,gl=null,engine=null,assets=null,failed=false,interval;
   let running=!EV.still()&&!EV.saver()&&!manuallyPaused;
   let visible=true,frame=0,then=null,shot=null;
   let {time=null,clock=0,scene='valley-overview'}=manuallyPaused&&pausedAt||{};
   const on=(node,event,fn)=>node.addEventListener(event,fn,{signal});
   const live=()=>visible&&!dialog.open&&!document.hidden&&!signal.aborted&&!failed;
   let previous='';
   function captions(){
      const current=place(scene);
      where.textContent=current.title;
      status.textContent=failed?'Map · 3D unavailable':waiting&&running?'Preparing 3D tour':(running?'3D tour':manuallyPaused?'Tour paused':'Play 3D tour')+' · Prototype';
      const label=(running?'Pause':'Play')+' 3D tour';
      play.setAttribute('aria-label',label);play.title=label;
      if(previous!==label){play.innerHTML=icon(running?'pause':'play',18);previous=label}
      enter.setAttribute('aria-label',failed?'Open the valley map':'Open tour controls at '+current.title);
      enter.href=(failed?'#map/':'#world/')+scene+(failed?'':'/tour');
      explore.href=(failed?'#map/':'#world/')+scene;
      if(failed){explore.innerHTML=icon('map')+'Explore the map';explore.removeAttribute('aria-label')}
      if(!failed)explore.setAttribute('aria-label','Explore the valley in 3D from '+current.title);
      play.hidden=failed;
      if(failed)$('.tour-speed',panel)?.remove();
   }
   const stop=()=>{cancelAnimationFrame(frame);frame=0;then=null};
   const request=()=>{
      if(!frame&&engine&&live())frame=requestAnimationFrame(draw);
   };
   function fallback(){
      if(signal.aborted||failed)return;
      stop();failed=true;running=waiting=false;
      engine?.dispose();engine=null;canvas.remove();
      panel.classList.remove('opening-ready');
      captions();
   }
   function draw(now){
      frame=0;
      if(!live()||!engine){then=null;return}
      try{
         if(running){
            // Keep the same pace as the full controls, including on return.
            const dt=interval(now,then);
            time=(time+dt*W.circuit.pace)%W.circuit.duration;
            clock+=dt;
         }
         const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
         shot=W.circuit.present(assets.field,time,aspect,undefined,W.circuit.pace,running);
         engine.draw(shot.camera,clock,running);
         if(gl.isContextLost())return fallback();
         then=running?now:null;
         const next=shot.chapter.id;
         if(scene!==next||waiting){
            scene=next;waiting=false;
            panel.classList.add('opening-ready');
            captions();
         }
         if(running)request();
      }catch{fallback()}
   }
   async function prepare(){
      if(engine)return request();
      if(waiting||failed||!running||!live())return;
      waiting=true;captions();
      try{
         gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'default'});
         if(!gl)throw Error('WebGL 2 unavailable');
         await Promise.all(['shaders','structures','render','tour','tour-view'].map(f=>load('js/world/'+f+'.js?v='+W.rev)));
         if(signal.aborted||failed)return;
         if(!running){waiting=false;captions();return}
         assets=await W.data(signal);
         if(signal.aborted||failed)return;
         if(!running){waiting=false;captions();return}
         engine=await W.renderer(canvas,assets,gl,false,signal);
         if(signal.aborted||failed){engine?.dispose();engine=null;return}
         places.insertAdjacentHTML('beforebegin',W.tourSpeed('opening'));
         const pace=$('#opening-pace',panel);
         pace.onchange=()=>{
            W.circuit.pace=+pace.value;
            $('#opening-rate',panel).textContent=W.circuit.pace+'×';
            then=null;
         };
         interval=W.circuit.transport();
         time??=W.circuit.chapters.find(c=>c.id===scene).start;
         stage.append(canvas);request();
      }catch{fallback()}
   }
   function refresh(){
      if(!live())return stop();
      if(!engine){if(running)prepare()}
      else request();
   }
   play.onclick=()=>{
      manuallyPaused=running;running=!running;
      if(running)pausedAt=null;
      then=null;captions();refresh();
   };
   places.onclick=()=>EV.guide(p=>{location.hash='world/'+p.id},{current:scene});
   on(canvas,'webglcontextlost',e=>{e.preventDefault();fallback()});
   on(document,'visibilitychange',refresh);
   on(document,'evprefs',()=>{
      if(EV.still()||EV.saver())running=false;
      then=null;captions();refresh();
   });
   const modal=new MutationObserver(refresh);
   modal.observe(dialog,{attributes:true,attributeFilter:['open']});
   const size=new ResizeObserver(refresh);size.observe(stage);
   const observer=new IntersectionObserver(entries=>{
      visible=entries.at(-1).intersectionRatio>=.06;
      refresh();
   },{threshold:[0,.06]});
   observer.observe(panel);
   on(window,'pagehide',stop);
   on(window,'pageshow',refresh);
   signal.addEventListener('abort',()=>{
      stop();observer.disconnect();modal.disconnect();size.disconnect();
      if(manuallyPaused&&!failed)pausedAt={time,clock,scene};
      const [mode,id,detail]=location.hash.slice(1).split('/');
      const same=scene===id;
      const tour=detail==='tour'&&same?{time,running,speed:W.circuit?.pace}:null;
      if(mode!=='world'||failed){engine?.dispose();return}
      if(engine&&shot&&!gl.isContextLost()){
         transfer={canvas,engine,tour,
            camera:!detail&&same?W.circuit.present(assets.field,time,canvas.clientWidth/Math.max(1,canvas.clientHeight),
               undefined,W.circuit.pace,false).camera:null,clock};
      }else{
         // The user can pause before the first draw or return to Home
         // with playback disabled. Hand off the controls without a GPU.
         engine?.dispose();
         if(!tour)return;
         transfer={tour,clock};
      }
      const outgoing=transfer;
      queueMicrotask(()=>{if(transfer===outgoing){transfer=null;outgoing.engine?.dispose()}});
   },{once:true});
   captions();refresh();
};
})();
