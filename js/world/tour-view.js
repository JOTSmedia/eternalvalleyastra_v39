'use strict';
(() => {
const {world:W,$,place,circle,icon,escape,sheet,dialog}=EV;
const stamp=time=>Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0');
const count=n=>String(n+1).padStart(2,'0');
const label=c=>place(c.id).title;
const heading=c=>count(c.index)+'  ·  '+label(c);
const idle=()=>[0,0,1];
const rates=[.125,.25,.5,.75,1,1.25,1.5,2];
const paceValue=n=>String(n).replace(/^0\./,'.');
function showPace(pace,speed){
 pace.value=paceValue(speed);
 pace.parentNode.querySelector('span').textContent=speed+'×';
 pace.title='Tour speed · '+stamp(W.circuit.duration/speed)+' per loop';
}
W.tourSpeed=prefix=>`<label class="tour-speed">
  <span id="${prefix}-rate" aria-hidden="true">${W.circuit.pace}×</span>${icon('down',13)}
  <select id="${prefix}-pace" aria-label="Tour speed">${rates.map(n=>`<option value="${paceValue(n)}"${n===W.circuit.pace?' selected':''}>${n}× · ${stamp(W.circuit.duration/n)}</option>`).join('')}</select>
 </label>`;
W.watchTour=({surface,control,field,id,signal,leave,openPlots,openDive,waters,waves,resume})=>{
 const {chapters,duration,sample}=W.circuit;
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
 let time=resume?.time??initial.start,last=null,lastMark=-1,target=null,sub='',playing=false,dead=false;
 let speed=resume?.speed||W.circuit.pace,look=idle(),returning=null;
 let flight=null,displayed=null,departing=1;
 const response=W.followInput();
 let desired=look,pressing=false;
 let welcome=EV.intro,held=!!welcome||document.hidden||dialog.open;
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
    const wet=!flight&&waters.has(active.id)&&(!travel||waters.has(next.id)||result.camera.underwater);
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
       const hash='#world/'+active.id+'/tour';
       if(location.hash!==hash)history.replaceState(null,'',hash);

       lastMark=-1;
    }
    if(lastMark<0)visit.setAttribute('aria-label',flight?'Arrive now at '+label(active):'Explore '+label(active)+' in 3D');
    const where=flight?'Flying to · '+count(active.index)+' / '+chapters.length:travel&&time<duration?
        'To '+label(next):'Stop '+count(active.index)+' / '+chapters.length;
    if(where!==sub){sub=where;index.textContent=where}
    if(lastMark!==marker){
       lastMark=marker;
       range.value=String(time);
       range.setAttribute('aria-valuetext',stamp(time/speed)+' of '+stamp(duration/speed)+' · '+label(active));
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
    playing=false;last=null;returning=null;response.clear();desired=look;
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
    flight=null;departing=1;
    last=null;reset();time=W.clamp(value,0,duration);
    update(sample(field,time));control.wake();
 }
 function jump(n){
    const i=(n+chapters.length)%chapters.length;
    const arrival=chapters[i].start;
    // Keep a paused selection, explicit scrub or reduced-motion visit
    // exact. During playback the chapter clock waits for the landing.
    if(!playing||!displayed||EV.still()||EV.saver()||(!flight&&i===target.index))return seek(arrival);
    const ratio=surface.clientWidth/Math.max(surface.clientHeight,1);
    flight={...W.circuit.connect(field,displayed,arrival,ratio),fraction:0};
    time=arrival;last=null;reset();
    update(sample(field,time));control.wake();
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
      if(flight){
         flight.fraction+=dt*1000*speed/flight.duration;
         if(flight.fraction>=1){flight=null;departing=0}
         return true;
      }
      departing=Math.min(1,departing+dt/.36);
      time=(time+dt*speed*departing*departing*(3-2*departing))%duration;
      return true;
   },
   camera(aspect){
      if(flight)displayed=flight.camera(flight.fraction,aspect,look);
      else{
         const frame=sample(field,time,aspect,look);
         update(frame);
         displayed=frame.camera;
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
 help.textContent=`At 1×, the 3D tour repeats every ${duration/60} minutes. Change Tour speed for a slower or faster loop. Press Space to play or pause. Drag, use arrows or zoom to look around. Double-tap the scenery or press Enter to explore the center. On water press U to dive. R restores the view. Escape exits.`;
 surface.setAttribute('aria-label','Guided 3D valley tour');
 host.append(ui);
 actions();
 update(sample(field,time));
 function showSpeed(){
    showPace(pace,speed);
    read('#tour-length').textContent=stamp(duration/speed);
    lastMark=-1;
    update(sample(field,time));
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
 const explore=p=>leave(p,driver.camera(surface.clientWidth/surface.clientHeight));
 visit.onclick=()=>flight?seek(time):explore(place(target.id));
 on(EV.main,'evplaces',event=>{
    event.preventDefault();
    EV.guide(explore,{current:target.id});
 });
 read('#tour-plots').onclick=()=>openPlots(place(target.id));
 dive.onclick=()=>{
    if(!dive.hidden)openDive(place(target.id),driver.camera(surface.clientWidth/surface.clientHeight));
 };
 read('#tour-guide').onclick=()=>{
    sheet('Tour the valley',`<p>Follow a continuous route through ${chapters.length} places. At 1×, a full loop takes ${duration/60} minutes. Open the speed menu beside Play to slow down or speed up. Each option shows the time for one lap. Your view stays in place when the speed changes.</p>
    <p>Choosing a stop while playing flies directly to it. Choose Arrive now to finish the flight. Pause first or move the time slider to jump instantly. The tour continues in order unless paused. Drag or use the arrows to look around. Pinch or scroll to zoom. The moving camera faces forward again after a short delay. Pause to keep a view. Use the four corners or H to hide the controls, and Escape to bring them back. The compass or R restores the camera.</p>
    <p>On the scene, Space plays or pauses. Escape exits. Explore here leaves the tour at the named stop. Double-click or double-tap the landscape to fly closer, or press Enter for the center. Underwater this starts a free swim. At water stops, choose Dive or press U to swim. Close the menu to continue the tour.</p>
    <p>This interactive prototype follows the film’s landmarks. Plots opens the catalog guide for the named stop. Individual parcels have no verified positions in the 3D model.</p>
    <button class="btn" data-close>Back to tour</button>`);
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
 signal.addEventListener('abort',dispose,{once:true});
 if(!welcome&&!dialog.open)play.focus({preventScroll:true});
 if(resume?resume.running:!EV.still()&&!EV.saver())toggle(true);
 return dispose;
};
})();
