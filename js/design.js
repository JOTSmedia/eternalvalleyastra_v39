'use strict';
(() => {
const {main,$,$$,icon,escape:esc,circle,money,moneyUS,load,notify,sheet,dialog,catalog,world:W}=EV;
const {groups,parts,allowed,planCosts,planGiving,combined,estimateAction,downloadEstimate}=EV.gardenCatalog;
const tierName=id=>catalog.MEMBERSHIPS.find(m=>m.id===id)?.name;
let plan=null,setting='',items=[],membership=catalog.MEMBERSHIPS[0].id;
let tab=0,example=parts.get(groups[0][1][0]);
function select(choice,scene){
 const resolved=EV.lookupPlan(choice);
 if(!resolved)return;
 setting=scene||'';
 plan=resolved.plot;membership=resolved.member.id;
 items=resolved.items.slice();
 tab=0;example=selected(tab)||parts.get(groups[0][1][0]);
 location.hash='design';
}
function selected(position){
 return items.find(item=>groups[position][1].includes(item.id));
}
function setChoice(index){
 tab=index;
 example=selected(index)||parts.get(groups[index][1][0]);
}
EV.openGarden=select;
EV.previewGardenItem=key=>{
 const i=groups.findIndex(([_,ids])=>ids.includes(key));
 if(i<0)return;
 tab=i;example=parts.get(key);
 location.hash='design';
};
// Preview scenery is deliberately independent of the draft's scene,
// selected record and estimate. Only source-linked districts get defaults.
const settings=['central-plaza','rainbow-bridge','waterfall-lake','sun-kiva-exterior','desert-canyon','cathedral','kaya-island','grand-gate-closed'];
// Map only a source-linked district to its demonstration venue. Keep
// the preview independent from any assertion about a plot's position.
EV.sampleVenue=(scene,district)=>{
 if(!scene?.districts.includes(district))return '';
 const name=({'grand-gate-open':'grand-gate-closed','rainbow-river':'rainbow-bridge'})[scene.id]||scene.id;
 const all=settings.filter(k=>EV.place(k).districts.includes(district));
 return all.includes(name)?name:all[0]||'';
};
function scenicPicker(){
 return `<div class="display-picker">
   <label class="field"><span>Preview setting</span>
     <select id="scenery" aria-describedby="setting-note">${settings.map(key=>`<option value="${key}">${esc(EV.place(key).title)}</option>`).join('')}</select>
   </label>
   <p class="note" id="setting-note" role="status"></p>
 </div>`;
}
function chooseSetting(record,scene){
 const field=$('#scenery');
 const linked=settings.filter(key=>EV.place(key).districts.includes(record?.district));
 const prefer={'grand-gate-open':'grand-gate-closed','rainbow-river':'rainbow-bridge'}[scene]||scene;
 field.value=(linked.includes(prefer)?prefer:linked[0])||settings[0];
 function describe(){
    const visit=$('#visit-setting'),place=EV.place(field.value);
    if(visit){
       visit.href='#world/'+place.id;
       visit.innerHTML='Visit '+esc(place.title)+' '+icon('arrow',17);
    }
    $('.model-caption span').textContent='3D sample · '+place.title;
    $('#setting-note').textContent=!record?'Change the scenery without changing the estimate.':
      !linked.length?'There’s no land preview for this district. This sample is for viewing the items only.':
      linked.includes(field.value)?'This scene is linked to '+EV.plotLocations.title(record.district)+'. Individual plot locations are unverified.':
      'This scene is outside the selected district. Your plot idea and estimate stay the same.';
 }
 field.onchange=describe;
 describe();
}
function mount(id,signal){
 const member=()=>catalog.MEMBERSHIPS.find(m=>m.id===membership);
 // Keep the unsaved design available for this trip into the catalog.
 // Never move a name, story, photo or private draft into this state.
 signal.addEventListener('abort',()=>{
    if(location.hash.split('/')[0]==='#catalog'){
       EV.gardenCatalog.fromStudio={plot:plan,member:member(),items:items.slice(),setting};
    }
 },{once:true});
 const costs=()=>planCosts(plan,member(),items);
 const title=()=>plan?EV.plotLocations.title(plan.district)+' · '+plan.legacyId:'Sample display';
 main.innerHTML=`<section class="studio">
   ${modelStage(title())}
   <div class="studio-options">
     <span class="eyebrow">Memorial planning</span>
     <h1>Design a garden</h1>
     <p class="note">Arrange one item from each group. This 3D prototype shows a sample garden. Plot availability is unknown and checkout is unavailable.</p>
     ${scenicPicker()}
     <div id="model-groups" role="group" aria-label="Garden features"></div>
     <label class="field"><span class="preview-part"><span id="part-title">Marker</span><strong id="preview-price"></strong></span><select id="part"></select></label>
     <div id="part-info"></div>
     <div class="line design-add"><button type="button" class="btn soft" id="include"></button>
       <button id="show-only" class="under" type="button">See my selection</button></div>
     <div class="review">
       <div class="line"><h2>Your estimate</h2><button id="reset-design" type="button" class="under">Clear items</button></div>
       <p class="note" id="chosen-plot"></p>
       <label class="field"><span>Membership</span><select id="garden-tier"></select></label>
       <div id="chosen-items"></div>
       <div role="status" id="garden-impact"><div class="design-total"></div><div id="design-giving"></div></div>
       <div id="design-account"></div>
       <div class="line"><button type="button" class="btn" id="apply-design"></button><button id="display-cost" class="text-link">Price details</button></div>
     </div>
     <a href="#catalog" class="text-link">${icon('back',17)}Plot catalog</a>
   </div>
 </section>`;
 let viewer=null,only=false;
 const part=$('#part'),tier=$('#garden-tier');
 function paint(){
  
   $('#model-groups').innerHTML=groups.map(([name],i)=>`<button type="button" data-tab="${i}" aria-pressed="${i===tab}">${selected(i)?icon('check',16):''}${name}</button>`).join('');
   $('#part-title').textContent='Preview · '+groups[tab][0];
   part.innerHTML=groups[tab][1].map(id=>{
     const p=parts.get(id);
     return `<option value="${id}">${esc(p.name)}</option>`;
   }).join('');
   part.value=example.id;
   tier.innerHTML=catalog.MEMBERSHIPS.filter(m=>plan?.size!=='estate'||m.id==='mem_eternal').map(m=>`<option value="${m.id}">${m.name} · ${money(m.price)}/${m.interval}</option>`).join('');
   tier.value=membership;
   refresh();
 }
 function refresh(){
   const old=selected(tab),included=old===example,canAdd=allowed(example,membership);
   $$('#model-groups [data-tab]').forEach((b,i)=>{
     b.innerHTML=(selected(i)?icon('check',16):'')+groups[i][0];
     b.setAttribute('aria-label',groups[i][0]+(selected(i)?', selected item '+selected(i).name:''));
   });
   const button=$('#include');
   $('#preview-price').textContent=money(example.price);
   $('#part-info').innerHTML=`<p class="note">${!canAdd?'Requires '+tierName(example.minTier)+(example.minTier==='mem_legacy'?' or Eternal':'')+'. You can preview it with any membership.':
      included?'Included in your estimate.':old?'This would replace '+esc(old.name)+' in your sample.':'Preview only. Add it to include the listed price.'}</p>`;
   button.disabled=!canAdd;
   button.textContent=included?'Remove item':(old?'Replace':'Add')+' · '+money(example.price);
   $('#show-only').hidden=included;
   $('#show-only').textContent=only?'Show example':items.length?'See my selection':'Hide example';
   $('#design-account').innerHTML=plan?EV.accountStep(plan):'';
   if(plan)$('#design-account button').onclick=()=>EV.previewAccount(plan,'garden');
   $('#chosen-plot').innerHTML=plan?`${esc(title())} · ${money(plan.price)}${plan.size==='estate'?' · Estate requires Eternal':''} <button id="swap-plot" class="under">Change</button>`:
     'To plan with a plot, choose a unique, priced record. A membership is required to own a plot.';
   const selectedItems=items.map(i=>`<div><span>${esc(i.name)}</span><b>${money(i.price)}</b><button type="button" aria-label="Remove ${esc(i.name)}" data-drop="${i.id}">${icon('close',18)}</button></div>`);
   $('#chosen-items').innerHTML=selectedItems.join('');
   $('#reset-design').hidden=!items.length;
   $('.design-total').innerHTML=`<span>${plan?'Plot + one year of membership'+(items.length?' + items':''):'Items only · USD'}</span><strong>${moneyUS(costs().gross)}</strong>`;
   $('#design-giving').innerHTML=planGiving(costs());
   $('#apply-design').textContent=plan?EV.hasDraft()?'Update open draft':'Start a remembrance':'Choose a plot';
   const ids=new Set(items.map(i=>i.id));
   if(!only&&!included){
      if(old)ids.delete(old.id);
      ids.add(example.id);
   }
   viewer?.show(ids);
   $('.model-caption small').textContent=only?(items.length?'Your selection':'Empty garden'):example.name+(included?' · Included':' · Preview');
 }
 $('#model-groups').onclick=e=>{
   const b=e.target.closest('[data-tab]');if(!b)return;
   setChoice(+b.dataset.tab);only=false;paint();$('[data-tab="'+tab+'"]').focus({preventScroll:true});
 };
 part.onchange=()=>{example=parts.get(part.value);only=false;refresh()};
 $('#show-only').onclick=()=>{only=!only;refresh()};
 $('#include').onclick=()=>{
   if(!allowed(example,membership))return;
   const old=selected(tab);
   items=items.filter(p=>p!==old);
   if(old!==example)items.push(example);
   only=old===example;
   refresh();
 };
 $('#chosen-items').onclick=e=>{
   const remove=e.target.closest('[data-drop]');if(!remove)return;
   items=items.filter(i=>i.id!==remove.dataset.drop);
   only=true;refresh();($('#chosen-items button')||tier).focus();
 };
 $('#reset-design').onclick=()=>{items=[];only=true;refresh();tier.focus()};
 tier.onchange=()=>{
   const lost=items.filter(i=>!allowed(i,tier.value));
   if(!lost.length){membership=tier.value;refresh();return}
   const next=tier.value;
   tier.value=membership;
   const d=sheet('Change membership?',`<p>${tierName(next)} doesn’t include these items. Changing the estimate would remove them.</p>
    <ul>${lost.map(i=>`<li>${esc(i.name)}</li>`).join('')}</ul>
    <div class="line"><button class="btn" data-close autofocus>Keep ${tierName(membership)}</button>
    <button class="under" id="change-member">Remove and change</button></div>`);
   $('#change-member',d).onclick=()=>{d.close();membership=next;items=items.filter(i=>allowed(i,next));only=true;paint()};
 };
 function choosePlot(){
    EV.gardenCatalog.pickPlot(p=>{
       plan=p;
       setting=settings.find(key=>EV.place(key).districts.includes(plan.district))||EV.plotLocations.representative(plan.district)?.id||'';
       if(plan.size==='estate')membership='mem_eternal';
       chooseSetting(plan,setting);paint();tier.focus();
    });
 }
 $('#chosen-plot').onclick=e=>{if(e.target.closest('#swap-plot'))choosePlot()};
 $('#apply-design').onclick=()=>{
    if(!plan)return choosePlot();
    const next=EV.copyPlan({plot:plan.legacyId,member:membership,items:items.map(i=>i.id)});
    if(!next)return;
    const apply=()=>EV.attachPlan(next,setting);
    const prev=EV.draftPlan();
    if(prev&&JSON.stringify(EV.copyPlan(prev))!==JSON.stringify(next)){
      const d=sheet('Update the plot idea?',`<p>This will replace the plot and items in your open draft. Your saved remembrance stays unchanged until you save.</p>
       <div class="line"><button class="btn" id="confirm-plan">Update draft</button><button class="under" data-close>Cancel</button></div>`);
      $('#confirm-plan',d).onclick=()=>{d.close();apply()};
    }else apply();
 };
 $('#display-cost').onclick=()=>{
    const m=member();
    const lines=plan?[['plot',plan.legacyId,plan.price],['membership',m.name+' · One '+m.interval,m.price]]:[];
    lines.push(...items.map(i=>['item',i.name,i.price]));
    const quote=costs();
    const d=sheet('Price details',`<p>${plan?'The estimate includes one plot and '+(m.interval==='month'?'12 monthly membership amounts.':'one annual membership amount.'):'Only selected item prices are counted. A plot and membership cost extra.'} All amounts are illustrative, in US dollars.</p>
      <p class="note">No payment, reservation or donation occurs.</p>
      ${quote.rows.length?combined(quote)+estimateAction():''}
      ${lines.map(([k,name,price])=>`<details class="plot-disclosure"><summary>${esc(name)} · ${money(price)}</summary>${EV.breakdown(k,price)}</details>`).join('')}
      <button class="btn" data-close>Return to design</button>`);
    if(quote.rows.length)$('#save-estimate',d).onclick=()=>downloadEstimate(quote,$('.take-estimate [role="status"]',d));
 };
 chooseSetting(plan,setting);
 paint();
 connectDisplay(signal,engine=>{viewer=engine;refresh()});
}
function modelStage(title){
 return `   <div class="model-stage on-dark">
     <canvas id="display" tabindex="0" aria-label="3D garden design" aria-describedby="display-controls"></canvas>
     <div class="model-caption"><span>3D prototype · Sample garden</span><small>${esc(title)}</small></div>
     <div id="display-controls">Drag or use arrows to rotate · + / − zoom · R resets</div>
     <div class="display-tools" role="group" aria-label="Adjust the preview">
       ${circle('left','Rotate left','data-studio="ArrowLeft"')}
       ${circle('right','Rotate right','data-studio="ArrowRight"')}
       ${circle('plus','Zoom in','data-studio="+"')}
       ${circle('minus','Zoom out','data-studio="-"')}
       ${circle('reset','Reset preview','data-studio="r"')}
       ${circle('pause','Pause garden animation','id="pause-display"')}
     </div>
     <div id="model-progress" role="status">Preparing the sample garden…</div>
   </div>
`;
}
function connectDisplay(signal,start,shown=null){
 const canvas=$('#display'),progress=$('#model-progress');
 let lost=false;
 function unavailable(){
    lost=true;progress.hidden=false;
    progress.textContent='The 3D display is unavailable. '+(shown?'Your saved selection is listed here.':'You can still select items and compare costs.');
    $$('button',$('.display-tools')).forEach(b=>b.disabled=true);
    $('#scenery').disabled=true;
    canvas.tabIndex=-1;
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable()},{signal});
 prepare(canvas,signal,shown).then(engine=>{
    if(signal.aborted||lost)return;
    progress.hidden=true;start(engine);
 }).catch(e=>{if(signal.aborted)return;console.warn('Display:',e.message);unavailable()});
}
// The saved garden reads only the catalog selection. It has no editing
// state and cannot alter a draft or write to the book on its own.
EV.savedGarden=(id,choice,signal)=>{
 const saved=EV.lookupPlan(choice);
 if(!saved)return;
 const shown=new Set(saved.items.map(i=>i.id));
 const back='#tribute/'+encodeURIComponent(id);
 const title=shown.size+' '+(shown.size===1?'item':'items')+' in this garden';
 main.innerHTML=`<article class="studio saved-design">
    ${modelStage('Saved selection')}
    <div class="studio-options">
      <a class="text-link" href="${back}">${icon('back',18)}Back to remembrance</a>
      <h1>Saved garden</h1>
      <p class="note">${title}. This 3D prototype has no assigned plot or confirmed availability. Changes to the preview setting are temporary.</p>
      ${scenicPicker()}
      ${EV.planSummary(choice)}
      <p class="note">To change these items, edit the remembrance and choose “Design in 3D.”</p>
      <div class="line"><a class="btn" href="#edit/${encodeURIComponent(id)}">${icon('pen',18)}Edit remembrance</a>
       <a id="visit-setting" class="text-link" href="#world/central-plaza">Visit Tree Fountain ${icon('arrow',17)}</a></div>
    </div>
 </article>`;
 chooseSetting(saved.plot);
 connectDisplay(signal,engine=>engine.show(shown),shown);
};
async function prepare(canvas,signal,shown){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true});
 if(!gl)throw Error('No WebGL');
 const module=name=>load('js/world/'+name+'.js?v='+W.rev);
 await Promise.all(['shaders','structures','render'].map(module));
 const assets=await W.data(signal);
 if(signal.aborted)return;
 await module('exhibit');
 await Promise.all(['markers','plants','furnishings'].map(module));
 if(signal.aborted)return;
 const {field}=assets,G=W.exhibit;
 const batches=G.sample(field);
 let active=new Set(),revision=0,roof=0;
 groups.forEach(([_,codes],index)=>{
   for(const key of codes){
     if(shown&&!shown.has(key))continue;
     const pieces=index===0?G.monument(key,field.n===513):index<3?G.plants(key,field):G.furniture(key,field.n===513);
     for(const m of pieces)batches.push({...m,visible:()=>active.has(key)});
   }
 });
 // The studio moves these same vertex buffers between display gardens.
 // Keep them out of the renderer's static grouping and level selection.
 W.labelled('sample',...batches);
 const renderer=await W.renderer(canvas,{...assets,meshes:[...assets.meshes,...batches]},gl,false,signal);
 if(signal.aborted){renderer?.dispose();return}
 const fieldSelect=$('#scenery'),locations=new WeakMap();
 let yaw=-.071,tilt=.147,range=6.89,frame=0,start=0,t=0;
 function place(){
   for(const m of batches){
     if(m.instances===0||m.visible&&!m.visible()||locations.get(m)===fieldSelect.value)continue;
     renderer.relocate(m,G.move(m,fieldSelect.value));
     locations.set(m,fieldSelect.value);
   }
   revision++;interactive();
 }
 fieldSelect.addEventListener('change',place,{signal});
 const request=()=>{if(!frame&&!signal.aborted&&!document.hidden)frame=requestAnimationFrame(draw)};
 let paused=false,pressed=0;
 const pause=$('#pause-display');
 function motion(){
   pause.hidden=EV.still()||EV.saver();
   pause.innerHTML=icon(paused?'play':'pause',18);
   pause.title=(paused?'Resume':'Pause')+' garden animation';
   pause.setAttribute('aria-label',pause.title);request();
 }
 pause.onclick=()=>{paused=!paused;motion()};
 function interactive(){pressed=performance.now()+155;request()}
 function draw(now){
   frame=0;
   if(signal.aborted||document.hidden)return;
   const still=paused||EV.still()||EV.saver()||dialog.open;
   const roofTarget=active.has('it_gazebo')?1:0;
   if(!still&&start&&now>pressed&&roof===roofTarget&&now-start<49){request();return}
   if(!still&&start)t+=Math.min(.072,(now-start)*.001);
   const fade=(still||!start)?1:1.-Math.exp(-.009*(now-start));
   roof+=fade*(roofTarget-roof);
   if(Math.abs(roofTarget-roof)<.001)roof=roofTarget;
   start=now;
   const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
   renderer.draw(G.lineOfSight(fieldSelect.value,yaw,tilt,range,aspect,revision,roof),t);
   if(!still)request();
 }
 const zoom=f=>{range=W.clamp(f*range,3.922,10.73);interactive()};
 function change(dx,dy){yaw-=dx;tilt=W.clamp(tilt+dy,.029,1.276);interactive()}
 function key(k){
   if(k==='Home'||k==='r'){yaw=-.071;tilt=.147;range=6.89;interactive()}
   if(k==='+'||k==='=')zoom(.854);
   if(k==='-'||k==='_')zoom(1.177);
   if(k==='ArrowLeft'||k==='a')change(.155,0);
   if(k==='ArrowRight'||k==='d')change(-.155,0);
   if(k==='ArrowUp'||k==='w')change(0,.112);
   if(k==='ArrowDown'||k==='s')change(0,-.112);
 }
 W.gestures(canvas,{key,zoom,drag:(dx,dy)=>change(.008*dx,.0045*dy)},signal);
 $$('[data-studio]').forEach(b=>b.onclick=()=>key(b.dataset.studio));
 const resize=new ResizeObserver(request);
 resize.observe(canvas);
 document.addEventListener('visibilitychange',request,{signal});
 document.addEventListener('evprefs',motion,{signal});motion();
 dialog.addEventListener('close',request,{signal});
 signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);resize.disconnect();renderer.dispose()},{once:true});
 request();
 return {show(ids){active=ids;place()}};
}
EV.pages.design=mount;
})();
