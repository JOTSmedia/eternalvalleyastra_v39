'use strict';
(() => {
const {$,$$,circle,sheet,icon,escape:esc,money}=EV;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const defaults={yaw:-.31,pitch:1.064,zoom:1};
const {sin,cos,PI}=Math;
// Original-coordinate cameras use source positions only. A redirected
// flight takes the in-between pose as its new starting point.
EV.plotCamera=(node,render)=>{
 let frame=0;
 const stop=()=>{
    cancelAnimationFrame(frame);frame=0;node.removeAttribute('data-flying');
 };
 const fly=(start,finish,ms=815)=>{
    stop();
    const then=performance.now();
    node.setAttribute('data-flying','');
    function step(now){
       if(!node.isConnected||!node.getClientRects().length){stop();return}
       const t=EV.still()||EV.saver()?1:clamp((now-then)/ms,0,1);
       const k=t*t*(3-2*t);
       const pose=start.map((x,i)=>x+(finish[i]-x)*k);
       // Pull out a little for longer moves, then settle over the point.
       const last=pose.length-1;
       pose[last]=Math.max(1,Math.exp((1-k)*Math.log(start[last])+k*Math.log(finish[last]))*(1-.26*4*k*(1-k)));
       render(t===1?finish:pose);
       if(t<1)frame=requestAnimationFrame(step);
       else stop();
    }
    step(then);
 };
 return {fly,stop};
};

// The selected index always refers to the original row object, even if a
// legacy ID occurs twice. Never convert these coordinates to a valley marker.
EV.originalLayout=({rows,prior,area,size,eligible,duplicate,plan,inspect,back,pick,scope,fly=false})=>{
 if(!rows.length)return;
 const view={...defaults,index:Math.max(0,rows.indexOf(prior)),district:'',...scope};
 function open(){
   const d=sheet('Original plot layout',`
    <p class="layout-intro">Explore positions from the original catalog. Prices are in USD. Locations in the new valley and current availability are unverified.</p>
    <div class="layout-view">
      <div class="layout-graphic">
        <div class="layout-plane">
          <canvas id="plot-space" tabindex="0" aria-label="Plot positions in the original layout" aria-describedby="layout-tips layout-selection"></canvas>
          <div class="layout-no-view" hidden>Use the lists to explore the recorded coordinates.</div>
          <div class="layout-tools">
           <button type="button" class="view-toggle" id="layout-top">Top view</button>
           <button type="button" class="view-toggle" id="layout-fly">Fly to plot</button>
           ${circle('minus','Zoom out','id="layout-minus"')}${circle('plus','Zoom in','id="layout-plus"')}${circle('reset','Reset layout view','id="layout-reset"')}
          </div>
        </div>
        <p class="note" id="layout-tips">Select a dot. Double-tap, double-click or press Enter to fly to it. Drag to rotate, use left and right to change records, or use + and − to zoom.</p>
      </div>
      <div class="layout-choices">
        <label class="field"><span>District</span><select id="layout-area"></select></label>
        <label class="field"><span>Original plot ID</span><select id="layout-id"></select></label>
        <div class="layout-step">
         ${circle('left','Previous plot','id="layout-prev"')}<span id="layout-count"></span>${circle('right','Next plot','id="layout-next"')}
        </div>
        <div id="layout-selection" aria-live="polite" aria-atomic="true"></div>
        <div class="layout-paths"><button type="button" class="btn" id="layout-plan">${pick?'Use in garden':'Estimate with membership'}</button>
         <button type="button" class="btn soft" id="layout-more">Record details</button></div>
        ${back?'<button class="under" type="button" id="layout-back">Back to plot choices</button>':''}
      </div>
    </div>`,'layout-sheet');
   const canvas=$('#plot-space',d),ctx=canvas.getContext('2d'),areas=$('#layout-area',d),ids=$('#layout-id',d);
   const districts=Array.from(new Set(rows.map(p=>p.district)));
   let list=[],selected,points=[],resize=null,gesture=null;
   const setDistrict=()=>{
     list=rows.filter(p=>!view.district||view.district===p.district);
     ids.innerHTML=list.map((p,i)=>`<option value="${i}">${esc(p.legacyId)}${duplicate(p)?' · X '+p.x+' · Z '+p.z:''} · ${money(p.price)}</option>`).join('');
   };
   const districtNames=districts.map(id=>`<option value="${esc(id)}">${esc(area(id))}</option>`).join('');
   areas.innerHTML=(districts.length>1?'<option value="">All matching districts</option>':'')+districtNames;
   areas.disabled=districts.length===1;
   if(districts.length===1)view.district=districts[0];
   areas.value=view.district;
   setDistrict();
   const lens=EV.plotCamera(canvas,pose=>{
      view.aim=pose.slice(0,3);view.zoom=pose[3];draw();
   });
   const locate=()=>{
      const row=list[selected];
      const zoom=Math.max(view.zoom,Math.min(10,1.95+Math.sqrt(list.length)*.262));
      const center=['x','y','z'].map(k=>{
         const numbers=list.map(p=>p[k]);return (Math.min(...numbers)+Math.max(...numbers))/2;
      });
      lens.fly([...(view.aim||center),view.zoom],[row.x,row.y,row.z,zoom]);
   };
   function choose(row,follow=false){
     view.index=rows.indexOf(row);
     selected=list.indexOf(row);
     ids.value=String(selected);
     $('#layout-count',d).textContent=`${selected+1} of ${list.length}`;
     for(const b of $$('.layout-step button',d))b.disabled=list.length===1;
     const issues=[row.status==='occupied'?'Marked occupied':'',duplicate(row)?'Repeated ID':'',!Number.isFinite(row.price)?'No listed price':''].filter(Boolean);
     const note=issues.length?issues.join(' · ')+'. Excluded from estimates.':row.size==='estate'?'Estate plots require Eternal membership.':'Membership is priced separately.';
     $('#layout-selection',d).innerHTML=`<div><strong>${esc(row.legacyId)}</strong><b>${money(row.price)}</b></div>
       <span>${esc(area(row.district))} · ${size(row.size)}</span>
       <small>X ${row.x} &nbsp; Y ${row.y} &nbsp; Z ${row.z}</small>
       <p class="note">${esc(note)}</p>`;
     $('#layout-plan',d).hidden=!eligible(row);
     $('#layout-more',d).hidden=!!pick;
     draw();
     if(ctx&&follow)locate();
   }
   function step(n){choose(list[(selected+n+list.length)%list.length],true)}
   function adjustZoom(k){
      lens.stop();view.zoom=clamp(view.zoom*k,1,24);
      const v=list[selected];view.aim=view.zoom===1?null:[v.x,v.y,v.z];
      draw();
   }
   function reset(){lens.stop();view.aim=null;Object.assign(view,defaults);draw()}
   function draw(){
     if(!ctx||!canvas.isConnected)return;
     const w=canvas.clientWidth,h=canvas.clientHeight;
     if(!w||!h)return;
     const dpi=Math.min(devicePixelRatio||1,2);
     const W=Math.round(w*dpi),H=Math.round(h*dpi);
     if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
     ctx.setTransform(dpi,0,0,dpi,0,0);
     ctx.clearRect(0,0,w,h);
     const {yaw,pitch,zoom}=view,s=sin(yaw),c=cos(yaw),t=sin(pitch),f=cos(pitch);
     const top=pitch===PI/2;
     $('#layout-top',d).textContent=top?'Tilt view':'Top view';
     $('#layout-minus',d).disabled=zoom<=1;
     $('#layout-plus',d).disabled=zoom>=24;
     const bounds=key=>{
        const a=list.map(p=>p[key]),lo=Math.min(...a),hi=Math.max(...a);
        return [(lo+hi)/2,hi-lo];
     };
     const [x0]=bounds('x'),[y0,height]=bounds('y'),[z0]=bounds('z');
     const h0=Math.min(0,y0-height*.5);
     const project=(x,y,z)=>{
        const u=x-x0,v=y-y0,d=z-z0,b=s*u+c*d;
        return [c*u-s*d,t*b-f*v,f*b+t*v];
     };
     const records=list.map(({x,y,z},i)=>({i,p:project(x,y,z),base:project(x,h0,z)}));
     const extent=(k)=>Math.max(14,...records.map(a=>Math.abs(a.p[k])));
     const scale=zoom*Math.min((w*.5-24)/extent(0),(h*.5-43)/extent(1));
     const follow=view.aim?1:0,origin=follow?project(...view.aim):[0,0,0];
     const cx=w*.5-follow*(scale*origin[0]),cy=h*.5+6-follow*(scale*origin[1]);
     const xy=p=>[cx+scale*p[0],cy+scale*p[1]];
     const line=(a,b)=>{ctx.moveTo(...xy(a));ctx.lineTo(...xy(b))};
     const dot=(p,r,color)=>{
        ctx.fillStyle=color;ctx.beginPath();ctx.arc(p[0],p[1],r,0,PI*2);ctx.fill();
     };
     const grid=Math.pow(2,Math.round(Math.log2(42/scale)));
     const count=Math.min(41,Math.ceil(Math.max(w,h)/Math.max(scale*grid*t,1)));
     // A reference grid passes through the middle elevation. The vertical
     // stems run to a common datum. No plot footprint or boundary is implied.
     const bound=grid*count,rx=(origin[0]*c+(origin[1]+f*((view.aim?.[1]??y0)-y0))*s/t)*follow;
     const rz=(-origin[0]*s+(origin[1]+f*((view.aim?.[1]??y0)-y0))*c/t)*follow;
     ctx.lineWidth=.7;
     ctx.strokeStyle='rgba(165,217,197,.177)';ctx.beginPath();
     const gridX=x0+Math.round(rx/grid)*grid,gridZ=z0+Math.round(rz/grid)*grid;
     for(let i=-count;i<=count;i++){
       line(project(gridX+grid*i,y0,gridZ-bound),project(gridX+grid*i,y0,gridZ+bound));
       line(project(gridX-bound,y0,gridZ+i*grid),project(gridX+bound,y0,gridZ+i*grid));
     }
     ctx.stroke();
     points=records.sort((a,b)=>a.p[2]-b.p[2]).map(a=>({...a,screen:xy(a.p)}));
     const radius=clamp(Math.sqrt(w*h/list.length)*.107*Math.sqrt(zoom),2.66,6.3);
     const item=points.find(a=>a.i===selected);
     if(!top){
       ctx.beginPath();
       ctx.strokeStyle='rgba(155,222,204,.307)';
       for(const a of points)if(a.i!==selected)line(a.p,a.base);
       ctx.stroke();
       ctx.strokeStyle='rgba(253,218,148,.85)';
       ctx.lineWidth=1.68;ctx.beginPath();line(item.p,item.base);ctx.stroke();
     }
     for(const a of points)if(a.i!==selected){
        dot(a.screen,radius+1.24,'rgba(8,42,41,.9)');
        dot(a.screen,radius,'#a1d6c9');
     }
     const [x,y]=item.screen;
     dot(item.screen,radius+6,'#f5d289');dot(item.screen,radius+4.3,'#122f31');dot(item.screen,radius+1.6,'#ffdc95');
     const current=list[selected];
     const name=current.legacyId+(w<446&&Number.isFinite(current.price)?' · '+money(current.price):'');
     ctx.font='bold 13px system-ui, sans-serif';
     const span=ctx.measureText(name).width+17;
     const left=clamp(x-span/2,6,w-6-span),ty=y>50?y-43:y+19;
     ctx.fillStyle='#f6d690';ctx.beginPath();
     if(ctx.roundRect)ctx.roundRect(left,ty,span,25,6);else ctx.rect(left,ty,span,25);
     ctx.fill();ctx.fillStyle='#102a28';ctx.textAlign='center';ctx.fillText(name,left+span/2,ty+17);
   }
   const clean=()=>{
      EV.inspect.hide(canvas);lens.stop();resize?.disconnect();
      d.removeEventListener('close',clean);
   };
   d.addEventListener('close',clean);
   $('#layout-more',d).onclick=()=>{clean();inspect(rows[view.index],open)};
   $('#layout-plan',d).onclick=()=>{
      const row=rows[view.index];if(!eligible(row))return;
      clean();
      if(pick){d.close();pick(row)}
      else plan(row,open);
   };
   if(back)$('#layout-back',d).onclick=()=>{clean();back(rows[view.index])};
   areas.onchange=()=>{
      view.district=areas.value;
      setDistrict();lens.stop();view.aim=null;Object.assign(view,defaults);choose(list[0]);
   };
   ids.onchange=()=>choose(list[Number(ids.value)],true);
   $('#layout-prev',d).onclick=()=>step(-1);
   $('#layout-next',d).onclick=()=>step(1);
   if(!ctx){
      canvas.hidden=true;$('.layout-no-view',d).hidden=false;
      $('.layout-tools',d).hidden=true;$('#layout-tips',d).hidden=true;
      choose(rows[view.index]);return;
   }
   $('#layout-fly',d).onclick=locate;
   $('#layout-plus',d).onclick=()=>adjustZoom(1.53);
   $('#layout-minus',d).onclick=()=>adjustZoom(1/1.53);
   $('#layout-reset',d).onclick=reset;
   $('#layout-top',d).onclick=()=>{
     if(view.pitch===PI/2)Object.assign(view,{yaw:defaults.yaw,pitch:defaults.pitch});
     else Object.assign(view,{pitch:PI/2,yaw:0});
     draw();
   };
   canvas.onkeydown=e=>{
      if(e.altKey||e.metaKey||e.ctrlKey)return;
      const key=e.key;
      if(key==='ArrowLeft'||key==='ArrowRight'){
         const delta=key==='ArrowLeft'?-1:1;
         if(e.shiftKey){view.yaw+=delta*.154;draw()}
         else step(delta);
      }else if(key==='ArrowDown'||key==='ArrowUp'){
         view.pitch=clamp(view.pitch+(key==='ArrowDown'?-.131:.131),.217,PI/2);
         draw();
      }else if(key==='+'||key==='=')adjustZoom(1.53);
      else if(key==='-'||key==='_')adjustZoom(1/1.53);
      else if(key==='Home'||key.toLowerCase()==='r')reset();
      else if(key==='Enter')locate();
      else return;
      e.preventDefault();
   };
   let priorTap=null;
   canvas.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0){gesture=null;priorTap=null;return}
      canvas.setPointerCapture(e.pointerId);
      gesture={x:e.clientX,y:e.clientY,id:e.pointerId,yaw:view.yaw,pitch:view.pitch};
   };
   canvas.onpointermove=e=>{
      if(e.pointerId!==gesture?.id)return;
      const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
      if(!gesture.moved&&Math.hypot(dx,dy)<5)return;
      gesture.moved=true;priorTap=null;lens.stop();
      view.yaw=gesture.yaw+dx*.0085;
      view.pitch=clamp(gesture.pitch+dy*.006,.217,PI/2);
      draw();
   };
   canvas.onlostpointercapture=canvas.onpointercancel=()=>{gesture=null};
   function closest(e){
      const box=canvas.getBoundingClientRect();
      const x=e.clientX-box.left,y=e.clientY-box.top;
      let hit=null,distance=e.pointerType==='mouse'?14:23;
      for(const {screen,i} of points){
         const d=Math.hypot(x-screen[0],y-screen[1]);
         if(d<=distance){distance=d;hit={i,point:[box.left+screen[0],box.top+screen[1]]}}
      }
      return hit;
   }
   EV.inspect.points(canvas,e=>{
      if(canvas.hasAttribute('data-flying'))return;
      const hit=closest(e);
      if(hit)return {row:list[hit.i],point:hit.point};
   });
   canvas.onpointerup=e=>{
      if(!gesture||e.pointerId!==gesture.id)return;
      const click=!gesture.moved;gesture=null;
      if(!click)return;
      const hit=closest(e)?.i;
      const now=performance.now();
      if(hit!=null){
         const repeat=priorTap?.row===list[hit]&&now-priorTap.t<458;
         choose(list[hit],repeat);
         priorTap=repeat?null:{row:list[hit],t:now};
      }else priorTap=null;
   };
   choose(rows[view.index],fly);fly=false;
   resize=new ResizeObserver(draw);resize.observe(canvas);
 }
 open();
};
})();

(() => {
const {$,icon,money,escape:esc,sheet}=EV;
// Keep the pointer on the source row, never on an ID alone. No choice
// persists outside this visit unless a visitor saves a remembrance.
const selected=new Map();
EV.focusRecord=row=>{if(EV.plots.includes(row))selected.set(row.district,row)};
EV.focusedRecord=key=>selected.get(key);
let docked,release;
EV.removeInset=()=>{release?.();release=null};
EV.districtInset=({key,name,rows,is3D,duplicate,eligible,plan,view,details,size,sample})=>{
   if(!rows.length)return;
   const host=document.createElement('div');
   host.className='record-inset';
   $('.atlas-top').append(host);
   const wide=matchMedia('(min-width: 1060px) and (min-height: 760px)');
   const flag=p=>[p.status==='occupied'&&'Marked occupied',duplicate(p)&&'Repeated ID',!Number.isFinite(p.price)&&'No listed price'].filter(Boolean).join(' · ');
   const heading='Original plot layout';
   const last=()=>selected.get(key);
   let row=last()||rows[0],releaseDots=null;
   function content(){
     return `<div class="plot-peek">
       <div class="peek-map">
         <svg viewBox="0 0 270 122" role="img" aria-label="Original X and Z positions in ${esc(name)}. Choose an ID below."></svg>
         <button type="button" class="reset-peek" aria-label="Show all district points">${icon('reset',15)}</button>
         <button type="button" class="fly-peek" aria-label="Fly to selected plot in original layout">${icon('focus',16)}</button>
         <button type="button" class="expand-peek" aria-label="Open the full original layout">${icon('full',16)}</button>
       </div>
       <div class="peek-record">
         <button type="button" class="step-plot" aria-label="Previous record">${icon('left',18)}</button>
         <select aria-label="Original plot ID" id="peek-choice">${rows.map((p,i)=>`<option value="${i}">${esc(p.legacyId)}</option>`).join('')}</select>
         <button type="button" class="step-plot" aria-label="Next record">${icon('right',18)}</button>
       </div>
       <div class="peek-note" aria-live="polite" aria-atomic="true"></div>
       <p class="peek-limit">Availability and exact locations in this valley are unverified. Membership costs extra.</p>
       ${sample?`<button type="button" id="peek-sample">${icon('cube',17)}View a sample garden</button>`:''}
       <div class="peek-buttons"><button type="button" id="peek-details">Details</button>
       <button type="button" class="btn" id="peek-plan">Plan this plot ${icon('arrow',16)}</button></div>
     </div>`;
   }
   function refit(){if(!is3D)requestAnimationFrame(()=>{if(host.isConnected)$('#surface')?.dispatchEvent(new Event('layoutchange'))})}
   function collapsed(focus=false){
     releaseDots?.();
     host.innerHTML=`<button type="button" id="open-plots" aria-label="Browse ${rows.length} original plot ${rows.length===1?'record':'records'} in ${esc(name)}">${icon('map',17)}${last()?last().legacyId+' · Plots':rows.length===1?'1 plot':rows.length+' plots'}</button>`;
     const show=$('#open-plots',host);
     show.onclick=()=>{docked=true;open(true)};
     refit();
     if(focus)show.focus({preventScroll:true});
   }
   // Fixed-size, north-up diagram fits the source coordinates with a
   // uniform scale. The scene behind it uses a different coordinate system.
   function open(focus=false){
     releaseDots?.();
     const overlay=!wide.matches;
     if(overlay&&!focus)return collapsed();
     const panel=overlay?sheet(name+' plots',`<p class="peek-title">${heading}</p>${content()}`,'inset-sheet'):host;
     if(!overlay){
       host.innerHTML=`<aside class="plot-dock" aria-labelledby="peek-heading">
         <div class="peek-top"><h3 id="peek-heading">${heading}</h3><button type="button" id="close-peek" aria-label="Hide original plots">${icon('close',17)}</button></div>
         ${content()}</aside>`;
       const close=()=>{docked=false;collapsed(true)};
       $('#close-peek',host).onclick=close;
       $('.plot-dock',host).onkeydown=e=>{
          if(e.key==='Escape'&&e.target.tagName!=='SELECT'){e.preventDefault();e.stopPropagation();close()}
       };
     }
     const ui=$('.plot-peek',panel);
     const svg=$('svg',ui),list=$('#peek-choice',ui),use=$('#peek-plan',ui);
     const extent=k=>[Math.min(...rows.map(p=>p[k])),Math.max(...rows.map(p=>p[k]))];
     const [x,X]=extent('x'),[z,Z]=extent('z');
     const scale=Math.min(198/Math.max(1,X-x),94/Math.max(1,Z-z));
     const xy=rows.map(p=>[111+(p.x-(X+x)*.5)*scale,61+(p.z-(Z+z)*.5)*scale]);
     const dots=xy.map(([u,v],i)=>`<circle cx="${u}" cy="${v}" r="${rows.length>80?2.39:3.69}"></circle>`);
     svg.innerHTML=`<g fill="#bcded1" stroke="#173d32" stroke-width=".53">${dots.join('')}</g>
        <g id="peek-locator" fill="none" stroke="#ffe0a1"><circle r="9" stroke-width="1.38"/><circle r="4.36" fill="#ffe0a1" stroke="#112f26" stroke-width="1.55"/></g>`;
     function change(i,remember=true){
        i=(i+rows.length)%rows.length;
        row=rows[i];
        if(remember){
           selected.set(key,row);
           const name=$('#current-record');
           if(name)name.textContent=row.legacyId;
        }
        const [u,v]=xy[i];
        $('#peek-locator',ui).setAttribute('transform',`translate(${u} ${v})`);
        list.selectedIndex=i;
        $('.peek-note',ui).innerHTML=`<b>${size(row.size)} · ${money(row.price)}</b><span>${i+1} of ${rows.length}</span>${flag(row)?`<strong>${flag(row)}</strong>`:''}`;
        use.hidden=!eligible(row);
        if(sample)$('#peek-sample',ui).hidden=use.hidden;
        $('#peek-details',ui).textContent=eligible(row)?'Details':'View record';
     }
     change(rows.indexOf(row),false);
     list.onchange=()=>{change(list.selectedIndex);frame(list.selectedIndex)};
     const steps=EV.$$('.step-plot',ui);
     for(const [i,b] of steps.entries()){
        b.disabled=rows.length<2;
        b.onclick=()=>{change(list.selectedIndex+(i?1:-1));frame(list.selectedIndex)};
     }

     let pose=[135,61,1];
     const move=EV.plotCamera(svg,coords=>{
        pose=coords;
        const [u,v,scale]=pose;
        svg.setAttribute('viewBox',[u-135/scale,v-61/scale,270/scale,122/scale].join(' '));
     });
     const frame=i=>move.fly(pose,[...xy[i],rows.length>60?2.78:2.11],648);
     const reset=()=>move.fly(pose,[135,61,1],517);
     $('.fly-peek',ui).onclick=()=>frame(list.selectedIndex);
     $('.reset-peek',ui).onclick=reset;
     const controller=new AbortController();
     releaseDots=()=>{controller.abort();move.stop()};
     function nearest(e){
        const q=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
        let dist=(e.pointerType==='touch'?19:13.6)/pose[2],index=-1;
        for(const [i,[x,z]] of xy.entries()){
           const delta=Math.hypot(x-q.x,z-q.y);
           if(delta<dist){dist=delta;index=i}
        }
        return index;
     }
     EV.inspect.points(svg,e=>{
        if(svg.hasAttribute('data-flying'))return;
        const i=nearest(e);
        if(i<0)return;
        const pos=new DOMPoint(...xy[i]).matrixTransform(svg.getScreenCTM());
        return {row:rows[i],point:[pos.x,pos.y]};
     },controller.signal);
     EV.world.taps(svg,controller.signal,(_,__,prior,e)=>{
        const index=nearest(e);
        if(index===-1)return;
        const hit=rows[index];
        change(index);
        if(prior===hit)frame(index);
        return hit;
     });
     if(last())frame(list.selectedIndex);
     const back=choice=>{
       if(!host.isConnected)return EV.dialog.close();
       // Only the expanded layout returns a row. Other return controls
       // pass a click event. Preserve identity across repeated source IDs.
       const chosen=rows.indexOf(choice);
       if(chosen>=0)change(chosen);
       if(!overlay&&wide.matches)EV.dialog.close();
       open(true);
     };
     $('.expand-peek',ui).onclick=()=>view(row,back);
     $('#peek-details',ui).onclick=()=>details(row,back);
     use.onclick=()=>plan(row,back);
     if(sample)$('#peek-sample',ui).onclick=()=>{
       selected.set(key,row);
       if(overlay)EV.dialog.close();
       sample(row,()=>{
          if(host.isConnected){
            if(overlay||!wide.matches)open(true);
            const target=$('#peek-sample',wide.matches?host:EV.dialog);
            target?.focus({preventScroll:true});
            target?.scrollIntoView({block:'nearest'});
          }
       });
     };
     if(!overlay)refit();
     if(focus&&!overlay)list.focus({preventScroll:true});
   }
   function fit(){
      const focus=host.contains(document.activeElement);
      if(wide.matches&&(docked??is3D))open(focus);
      else collapsed(focus);
   }
   const releaseView=()=>{
     releaseDots?.();
     wide.removeEventListener('change',fit);
     host.remove();
   };
   release=releaseView;
   wide.addEventListener('change',fit);
   fit();
   return last;
};
})();

