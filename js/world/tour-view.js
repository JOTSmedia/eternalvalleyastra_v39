'use strict';
(() => {
const {world:W,$,place,circle,icon,escape,sheet,dialog}=EV;
const stamp=time=>Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0');
const lengthStamp=time=>stamp(Math.round(time));
const count=n=>String(n+1).padStart(2,'0');
const label=c=>place(c.id).title;
const heading=c=>count(c.index)+'  ·  '+label(c);
const idle=()=>[0,0,1];
const rates=[.125,.25,.5,.75,1,1.25,1.5,2];
const paceValue=n=>String(n).replace(/^0\./,'.');
function showPace(pace,speed,duration){
 pace.value=paceValue(speed);
 pace.parentNode.querySelector('span').textContent=speed+'×';
 pace.title='Tour speed · '+lengthStamp(duration/speed)+' per loop';
 if(pace.dataset.duration!==String(duration)){
    for(const opt of pace.options)opt.textContent=Number(opt.value)+'× · '+lengthStamp(duration/Number(opt.value));
    pace.dataset.duration=String(duration);
 }
}
W.tourSpeed=prefix=>`<label class="tour-speed">
  <span id="${prefix}-rate" aria-hidden="true">${W.circuit.pace}×</span>${icon('down',13)}
  <select id="${prefix}-pace" aria-label="Tour speed">${rates.map(n=>`<option value="${paceValue(n)}"${n===W.circuit.pace?' selected':''}>${n}× · ${lengthStamp(W.circuit.duration/n)}</option>`).join('')}</select>
 </label>`;
W.watchTour=({surface,control,field,id,signal,leave,openPlots,openDive,waters,waves,resume,visitKey})=>{
 let route=resume?.scenic?W.scenic:W.circuit;
 let {chapters,duration}=route;
 const interval=W.circuit.transport();
 const host=surface.parentNode;
 const focus=$('.view-focus span',host),prior=focus.textContent;
 const help=$('#nav-help',host),instructions=help.textContent;
 const initial=chapters.find(c=>c.id===id)||chapters[0];
 const ui=document.createElement('section');
 ui.className='circuit';
 ui.setAttribute('aria-label','Guided tour controls');
 const options=chapters.map(c=>`<option value="${c.index}">${escape(heading(c))}</option>`);
 ui.innerHTML=`<div class="circuit-bar">
     <button id="tour-exit">${icon('back',17)} Exit tour</button>
     <button id="tour-plots" aria-haspopup="dialog">${icon('list',16)} Plots</button>
     <button id="tour-dive" aria-haspopup="dialog" aria-keyshortcuts="U" hidden>${waves}Dive</button>
     ${circle('info','Tour guide','id="tour-guide" aria-haspopup="dialog"')}
   </div>
   <div class="circuit-deck">
     <div class="circuit-foot">
       <div class="tour-stop">
         <span class="tour-index">3D prototype · <span id="tour-number"></span></span>
         <label class="tour-name">
           <span id="tour-label" aria-hidden="true"></span>${icon('down',18)}
           <select aria-label="Choose tour stop" id="tour-stops">${options.join('')}</select>
         </label>
       </div>
       <div class="tour-transport" role="group" aria-label="Playback">
         ${circle('left','Previous tour stop','id="tour-prev"')}
         <button class="btn light" id="tour-play"></button>
         ${circle('right','Next tour stop','id="tour-next"')}
         ${W.tourSpeed('tour')}
         ${circle('compass','Face forward','id="tour-center"')}
       </div>
       <button class="btn ghost" id="tour-visit">Explore here ${icon('arrow',18)}</button>
     </div>
     <div class="tour-timeline">
       <span id="tour-time"></span>
       <input type="range" aria-label="Tour time" id="tour-scrub" min="0" max="${duration}" step=".125">
       <span id="tour-length"></span>
     </div>
   </div>`;
 const read=selector=>$(selector,ui);
 const play=read('#tour-play'),range=read('#tour-scrub'),index=read('#tour-number'),
       title=read('#tour-label'),clock=read('#tour-time'),stops=read('#tour-stops'),
       pace=read('#tour-pace'),visit=read('#tour-visit'),dive=read('#tour-dive');
 let time=resume?.time??((EV.still()||EV.saver()?initial.arrival:null)??initial.start),last=null,lastMark=-1,target=null,sub='',playing=false,dead=false;
 let speed=resume?.speed||W.circuit.pace,look=resume?.look?.slice()||idle(),returning=null;
 let flight=null,displayed=null,departing=1,switching=null;
 const response=W.followInput();
 let desired=look,pressing=false;
 let welcome=EV.intro,held=!!welcome||document.hidden||dialog.open;
 // Measure on first layout and rotation. Keep this constant during a
 // shot so that a long chapter name cannot make the camera move.
 let lastWidth=0,lastHeight=0,clearBottom=1;
 const deck=read('.circuit-foot');
 function lowerLimit(){
    const width=surface.clientWidth,height=surface.clientHeight;
    if(!height||!width||!ui.isConnected)return 1;
    if(width!==lastWidth||height!==lastHeight){
       const y=deck.getBoundingClientRect().top-surface.getBoundingClientRect().top;
       if(y>0){
          lastWidth=width;lastHeight=height;
          clearBottom=W.clamp((y-7)/height,.505,1);
       }
    }
    return clearBottom;
 }
 function presentation(aspect){
    return (route.present||route.sample)(field,time,aspect,look,speed,playing&&!held,lowerLimit());
 }
 function suspend(flag){
    held=!!welcome||document.hidden||dialog.open||flag;last=null;
    if(held){
       pressing=false;
       response.clear();desired=look;
       returning=null;
    }else if(playing&&!returning&&offAxis())center(1150);
    ui.classList.toggle('running',playing&&!held);
    control.wake();
 }
 const group=new AbortController();
 const on=(node,name,fn)=>node.addEventListener(name,fn,{signal:group.signal});

 function update(result){
    const {chapter,travel,next}=result;
    // Preserve the stop that owns the chapter time in the address.
    // At the exact loop endpoint, the camera is back above the valley.
    const active=time>=duration?chapters[0]:chapter;
    const marker=Math.floor(time*8);
    // The scenic flight can cross into the ocean before its surface
    // chapter ends. Offer free swimming once the camera reaches water.
    const approach=travel&&waters.has(next.id)&&result.camera.depth>=-1.83;
    const wet=!flight&&(approach||waters.has(active.id)&&(!travel||waters.has(next.id)||result.camera.underwater));
    if(dive.hidden===wet){
       if(!wet&&document.activeElement===dive)play.focus({preventScroll:true});
       dive.hidden=!wet;
    }
    if(ui.classList.contains('in-flight')!==!!flight){
       ui.classList.toggle('in-flight',!!flight);
       visit.innerHTML=(flight?'Arrive now':'Explore here')+' '+icon('arrow',18);
       lastMark=-1;
    }
    if(target!==active){
       target=active;
       stops.value=String(active.index);
       title.textContent=label(active);
       document.title=label(active)+' · 3D tour · Eternal Valley';
       const hash='#world/'+active.id+(route===W.scenic?'/scenic':'/tour');
       if(location.hash!==hash||history.state?.evTour!==visitKey)
          history.replaceState({evTour:visitKey},'',hash);

       lastMark=-1;
    }
    if(lastMark<0)visit.setAttribute('aria-label',flight?'Arrive now at '+label(active):'Explore '+label(active)+' in 3D');
    const where=flight?'Flying to · '+count(active.index)+' / '+chapters.length:travel&&time<duration?
        'To '+label(next):(route===W.scenic?'Flight ':'Stop ')+count(active.index)+' / '+chapters.length;
    if(where!==sub){sub=where;index.textContent=where}
    if(lastMark!==marker){
       lastMark=marker;
       range.value=String(time);
       range.setAttribute('aria-valuetext',stamp(time/speed)+' of '+lengthStamp(duration/speed)+' · '+label(active));
       range.style.setProperty('--elapsed',(time/duration*100).toFixed(3)+'%');
       clock.textContent=stamp(time/speed);
    }
 }
 function actions(){
    const verb=playing?'Pause':'Play';
    play.innerHTML=icon(playing?'pause':'play',16)+verb;
    play.setAttribute('aria-label',verb+' tour');
    ui.classList.toggle('running',playing&&!held);
 }
 function reset(){look=desired=idle();response.clear();returning=null}
 function offAxis(){return Math.abs(look[0])+Math.abs(look[1])+Math.abs(look[2]-1)>.00001}
 function center(delay=0){
    if(EV.still()||EV.saver())return reset();
    if(!delay){
       desired=look;response.clear();
       if(!offAxis())return reset();
    }
    // Normalize only the angle back to the travel direction. Keeping
    // the drag unwrapped allows a complete turn without a jerk at 180°.
    returning={start:performance.now()+delay,base:null};
 }
 function pause(){
    if(!playing)return;
    playing=false;last=null;switching=null;returning=null;response.clear();desired=look;
    actions();control.wake();
 }
 function toggle(initial=false){
    if(playing)return pause();
    if(initial!==true&&(document.hidden||dialog.open))return;
    if(time>=duration)time=0;
    if(EV.still()||EV.saver())reset();
    else if(offAxis())center();
    last=null;playing=true;actions();control.wake();
 }
 function seek(value){
    flight=null;switching=null;departing=1;
    last=null;reset();time=W.clamp(value,0,duration);
    update(presentation());control.wake();
 }
 function visible(cam){
    if(!cam.dissolve)return cam;
    const {dissolve,...outgoing}=cam;
    return dissolve.alpha>=.5?dissolve.camera:outgoing;
 }
 function flyTo(from,arrival,ratio){
    const bottom=lowerLimit();
    flight={...route.connect(field,from,arrival,ratio,bottom),from,ratio,fraction:0};
    time=arrival;last=null;reset();
 }
 function jump(n){
    const i=(n+chapters.length)%chapters.length;
    const arrival=chapters[i].arrival??chapters[i].start;
    switching=null;
    // Keep a paused selection, explicit scrub or reduced-motion visit
    // exact. During playback the chapter clock waits for the landing.
    if(!playing||!displayed||EV.still()||EV.saver()||(!flight&&chapters[i]===target))return seek(arrival);
    const ratio=surface.clientWidth/Math.max(surface.clientHeight,1);
    flyTo(visible(displayed),arrival,ratio);
    update(presentation());control.wake();
 }
 function lookAt(x,y,k=1,tau=17){
    if(playing&&(EV.still()||EV.saver()))pause();
    returning=null;
    desired=[desired[0]+x,W.clamp(desired[1]+y,-1.91,1.91),W.clamp(desired[2]*k,.49,1.32)];
    look=response.aim(look,desired,tau);
    if(playing&&!pressing)center(1220);
 }
 const driver={
   continuousKeys:true,
   easing:()=>!held&&(response.active()||!!returning),
   press(down){
      pressing=down;
      if(down)returning=null;
      else if(playing&&(offAxis()||response.active()))center(1220);
   },
   tick(now){
      if(document.hidden||dialog.open||held){last=null;return false}
      if(response.active())look=response.step(now);
      if(returning&&now>=returning.start){
         if(!returning.base){
            const angle=Math.atan2(Math.sin(look[0]),Math.cos(look[0]));
            returning.base=[angle,look[1],look[2]];
            returning.ms=544+Math.hypot(angle,look[1],look[2]-1)*571;
            response.clear();
         }
         const t=W.clamp((now-returning.start)/returning.ms,0,1);
         const ease=t*t*t*(10+t*(6*t-15));
         look=desired=W.lerp(returning.base,idle(),ease);
         if(t>=1)reset();
      }
      if(!playing)return false;
      const dt=interval(now,last);
      last=now;
      if(switching){
         switching.u+=dt/.442;
         if(switching.u>=1)switching=null;
      }
      if(flight){
         flight.fraction+=dt*1000*speed/flight.duration;
         if(flight.fraction>=1){
            // A selected continuation is already moving at playback
            // speed. Carry the fraction of this frame past the landing.
            departing=flight.continuous?1:0;
            if(departing)time=(time+(flight.fraction-1)*flight.duration/1000)%duration;
            flight=null;
         }
         return true;
      }
      departing=Math.min(1,departing+dt/.36);
      time=(time+dt*speed*departing*departing*(3-2*departing))%duration;
      return true;
   },
   camera(aspect){
      if(flight&&displayed&&flight.ratio!==aspect){
         const incoming=visible(presentation(aspect).camera);
         // The bridge and river have an additional setback in portrait.
         // When this changes, use the displayed eye as the new point
         // of departure. A lens adjustment alone would jump on landing.
         if(Math.hypot(...W.sub(incoming.eye,flight.landing))>.026)
            flyTo(visible(displayed),time,aspect);
         flight.ratio=aspect;
      }
      if(flight)displayed=flight.camera(flight.fraction,aspect,look,lowerLimit());
      else{
         const frame=presentation(aspect);
         update(frame);
         displayed=frame.camera;
         if(switching&&playing&&!held&&!displayed.dissolve){
            const {from,u}=switching;
            const lens=[from.lens[1]*aspect,from.lens[1]];
            displayed={...from,lens,dissolve:{camera:displayed,alpha:u*u*(3-2*u)}};
         }
      }
      return displayed;
   },
   // Use the playing resolution throughout the fade and during dialogs.
   // A held camera needs just one frame, with no simulation time advance.
   playback:()=>playing,
   held:()=>held,
   painted(){
      if(welcome)welcome.reveal(focus=>{
         welcome=null;
         if(dead)return;
         sync();
         if((focus||EV.still())&&!dialog.open)play.focus({preventScroll:true});
      },surface);
   },
   drag(dx,dy){lookAt(-dx*.00494,dy*.00435)},
   zoom(f,tau=32){lookAt(0,0,f,tau)},
   key(k,amount=1){
      if(k==='r'||k==='Home'){center();return}
      if(k==='+'||k==='=')return this.zoom(Math.pow(.85,amount));
      if(k==='-'||k==='_')return this.zoom(Math.pow(.85,-amount));
      const turn=({ArrowLeft:-1,a:-1,ArrowRight:1,d:1})[k]||0;
      const rise=({ArrowUp:1,w:1,ArrowDown:-1,s:-1})[k]||0;
      if(turn||rise)lookAt(.113*turn*amount,.084*rise*amount,1,30);
   }
 };
 if(!control.inspect(driver))return null;
 host.classList.add('touring');
 focus.textContent='Space plays or pauses · Arrows look · R resets · Esc exits';
 help.textContent=`The tour loops automatically. Open Tour guide to switch between one minute and the scenic flight. Change Tour speed for a slower or faster loop. Press Space to play or pause. Drag, use arrows or zoom to look around. Double-tap the scenery or press Enter to explore the center. On water press U to dive. R restores the view. Escape exits.`;
 surface.setAttribute('aria-label','Guided 3D valley tour');
 host.append(ui);
 // Rebuild a pending connection from its initial camera, never a
 // renderer, DOM node or old terrain field. Recompute the landing for a
 // different aspect ratio if the device turned during the detour.
 if(resume?.leg&&!EV.still()&&!EV.saver()){
    const ratio=surface.clientWidth/Math.max(surface.clientHeight,1);
    const {from,fraction}=resume.leg;
    flight={...route.connect(field,from,time,ratio,lowerLimit()),from,ratio,fraction};
 }
 actions();
 update(presentation());
 function showSpeed(){
    showPace(pace,speed,duration);
    range.max=String(duration);
    read('#tour-length').textContent=lengthStamp(duration/speed);
    lastMark=-1;
    update(presentation());
 }
 showSpeed();
 play.onclick=toggle;
 // Choosing another stop or scrubbing preserves the Play/Pause state.
 // Freeze transport while a native picker is open and while dragging.
 function finish(){if(held)suspend(false)}
 stops.onpointerdown=()=>suspend(true);
 stops.onchange=()=>{jump(+stops.value);finish()};
 stops.oninput=finish;
 stops.onblur=stops.onclick=finish;
 stops.onkeydown=e=>{if([' ','Enter','ArrowDown','ArrowUp'].includes(e.key))suspend(true)};
 stops.onkeyup=e=>{if(['Escape','Enter','ArrowDown','ArrowUp'].includes(e.key))finish()};
 on(window,'focus',finish);
 on(document,'pointerdown',e=>{if(e.target!==stops&&e.target!==range)finish()});
 pace.onchange=()=>{speed=W.circuit.pace=+pace.value;last=null;showSpeed()};
 read('#tour-next').onclick=()=>jump(target.index+1);
 read('#tour-prev').onclick=()=>jump(target.index-1);
 read('#tour-center').onclick=()=>{center();control.wake()};
 range.oninput=()=>seek(+range.value);
 range.onpointerdown=()=>suspend(true);
 range.onpointercancel=range.onlostpointercapture=range.onblur=finish;
 on(window,'pointerup',e=>{if(e.target!==stops)finish()});
 read('#tour-exit').onclick=()=>leave();
 const explore=p=>leave(p,visible(driver.camera(surface.clientWidth/surface.clientHeight)));
 visit.onclick=()=>flight?seek(time):explore(place(target.id));
 on(EV.main,'evexplore',event=>{
    if(!target)return;
    event.preventDefault();
    explore(place(target.id));
 });
 on(EV.main,'evplaces',event=>{
    event.preventDefault();
    EV.guide(explore,{current:target.id});
 });
 read('#tour-plots').onclick=()=>openPlots(place(target.id),explore);
 dive.onclick=()=>{
    if(dive.hidden)return;
    const at=waters.has(target.id)?target:presentation().next;
    openDive(place(at.id),visible(driver.camera(surface.clientWidth/surface.clientHeight)));
 };
 read('#tour-guide').onclick=()=>{
    const scenic=route===W.scenic;
    const guide=sheet('Tour the valley',`<p>${scenic?'The scenic flight takes five minutes at 1×. Follow the camera through each doorway and across the landscape.':'The one-minute tour visits all '+chapters.length+' stops at 1×. Views blend together across long distances.'} Both routes loop in live 3D.</p>
    <button type="button" class="btn light" id="switch-tour">${scenic?'One-minute tour':'Scenic flight · 5 min'}</button>
    <p>Switch routes at this stop or use Tour speed beside Play. Each speed shows the time for one lap.</p>
    <p>Choosing a stop while playing flies directly to it. Choose Arrive now to finish the flight. Pause first or move the time slider to jump instantly. The tour continues in order unless paused. Drag or use the arrows to look around. Pinch or scroll to zoom. The moving camera faces forward again after a short delay. Pause to keep a view. Use the four corners or H to hide the controls, and Escape to bring them back. The compass or R restores the camera.</p>
    <p>On the scene, Space plays or pauses. Escape exits. Explore here leaves the tour at the named stop. Double-click or double-tap the landscape to fly closer, or press Enter for the center. Underwater this starts a free swim. At water stops, choose Dive or press U to swim. Close the menu to continue the tour.</p>
    <p>This interactive prototype follows the film’s landmarks. Plots opens the catalog guide for the named stop. Individual parcels have no verified positions in the 3D model.</p>
    <button class="btn" data-close>Back to tour</button>`);
    $('#switch-tour',guide).onclick=()=>{
       // Different routes may view the same building from opposite
       // sides. Change shots at the current stop without flying across
       // the roof or spending several seconds returning to this stop.
       const at=target.index;
       const from=playing&&!flight&&!EV.still()&&!EV.saver()&&displayed&&visible(displayed);
       route=scenic?W.circuit:W.scenic;
       ({chapters,duration}=route);
       guide.close();
       seek(chapters[at].arrival??chapters[at].start);
       if(from)switching={from,u:0};
       showSpeed();
       control.wake();
    };
 };
 on(document,'keydown',e=>{
    if(dialog.open||e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||e.repeat||e.target.tagName==='SELECT')return;
    if(e.key==='Escape'){e.preventDefault();leave()}
    else if(e.target===surface&&e.key.toLowerCase()==='u'&&!dive.hidden){e.preventDefault();dive.click()}
    else if(e.target===surface&&e.key===' '){e.preventDefault();toggle()}
 });
 on(document,'evprefs',()=>{if(EV.still()||EV.saver()){pause();if(flight)seek(time);response.clear();returning=null;desired=look}});
 function sync(){suspend(document.hidden||dialog.open)}
 on(document,'visibilitychange',sync);
 const observer=new MutationObserver(sync);
 observer.observe(dialog,{attributes:true,attributeFilter:['open']});
 function dispose(){
    if(dead)return;
    dead=true;welcome?.remove();group.abort();observer.disconnect();
    signal.removeEventListener('abort',dispose);
    ui.remove();host.classList.remove('touring');
    focus.textContent=prior;help.textContent=instructions;
    surface.setAttribute('aria-label','3D valley');
    if(!signal.aborted)control.inspect(null);
 }
 dispose.snapshot=()=>{
    if(!target||dead)return null;
    const scenic=route===W.scenic;
    const hash='#world/'+target.id+(scenic?'/scenic':'/tour');
    const leg=flight?{from:flight.from,fraction:flight.fraction}:null;
    return {hash,id:target.id,time,speed,scenic,look:look.slice(),leg,running:playing};
 };
 signal.addEventListener('abort',dispose,{once:true});
 if(!welcome&&!dialog.open)play.focus({preventScroll:true});
 if(resume?resume.running:!EV.still()&&!EV.saver())toggle(true);
 return dispose;
};
})();
