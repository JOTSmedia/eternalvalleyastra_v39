'use strict';
(() => {
const {$,$$,main,memory:db,scene,icon,link,sheet,dialog,notify,escape:esc,footer,photo,place}=EV;
const where=p=>esc(p.label)||Math.abs(p.lat).toFixed(2)+'° '+(p.lat<0?'S':'N')+' · '+Math.abs(p.lon).toFixed(2)+'° '+(p.lon<0?'W':'E');
const here=`<span class="local-label">${icon('lock',16)}This browser only</span>`;
const report=(id,err)=>{$(id).textContent=err};
const back=`<a class="backlink" href="#memorials">${icon('back',19)} My memorials</a>`;
const pause=()=>main.innerHTML='<p class="width reading" role="status">Opening your memorial book…</p>';
const error=(msg='This browser can’t open the memorial book.')=>{
 main.innerHTML=`<section class="width reading"><h1>Memorial book</h1><p role="alert">${msg}</p><p>Entries are kept in the browser and profile where you saved them. Check your site storage or open a downloaded copy in My memorials.</p><div class="line">${back}${link('remember','New remembrance')}</div></section>${footer()}`;
};
let draft=null;
// A save may still be waiting on storage when Back reopens the form.
// Queue writes on this tab's editor object. Only our own successful
// writes can advance its revision. Other tabs must still pass db.change.
const savingEdits=new WeakMap();
async function saveEdit(item,record,copy){
 const write=async()=>{
    if(!copy){
       record.rev=item.rev;
       record.notes=item.notes;
       if(item.ball)record.ball=item.ball;else delete record.ball;
    }
    const saved=await db.change(record);
    if(!copy){
       item.rev=saved.rev;
       item.updated=saved.updated;
    }
    return saved;
 };
 const prior=savingEdits.get(item);
 const pending=prior?prior.then(write,write):write();
 savingEdits.set(item,pending);
 try{return await pending}
 finally{if(savingEdits.get(item)===pending)savingEdits.delete(item)}
}
// Unsubmitted notes stay in this tab, separate from the saved record.
const noteDrafts=new Map();
EV.hasDraft=()=>!!draft;
// A detour through Earth, a garden or the catalog keeps the in-memory
// draft. Replacing the document would discard it, regardless of route.
window.addEventListener('beforeunload',e=>{
   if(EV.hasDraft()||noteDrafts.size){e.preventDefault();e.returnValue=true}
});
// A saved visit can lend a target to plot planning. Browsing alone is
// never an edit, so closing, reloading or leaving needs no discard prompt.
let visitTarget=null;
const planningRoutes=new Set(['catalog','design','map','world']);
EV.planningVisit=()=>!!visitTarget;
EV.enterPlanRoute=page=>{if(!planningRoutes.has(page))visitTarget=null};
EV.draftPlan=()=>(draft||visitTarget)?.item.plan;
// A studio may outlive an edit (Back, save, discard). Tie its unsaved
// selections to this specific entry and original idea. No book data or
// private identifier needs to travel with the public catalog records.
const planKeys=new WeakMap();
EV.planScope=()=>{
 const item=(draft||visitTarget)?.item;
 if(!item)return null;
 let value=planKeys.get(item);
 if(!value||value.idea!==item.plan){
    value={idea:item.plan,scope:Symbol()};
    planKeys.set(item,value);
 }
 return value.scope;
};
EV.planScene=()=>(draft||visitTarget)?.item.scene||'';
EV.canApplyPlan=scope=>{
 if(scope===EV.planScope()&&!savingEdits.has(draft?.item))return true;
 notify('Your draft changed or is still saving. Return to My memorials and reopen the plot planner.');
 return false;
};
EV.attachPlan=(choice,setting)=>{
 if(!EV.lookupPlan(choice))return;
 if(!draft)draft=visitTarget||{key:'remember/'+(setting||''),item:db.create(setting)};
 visitTarget=null;
 draft={...draft};
 draft.item.plan=EV.copyPlan(choice);
 if($('#entry')&&['remember','edit'].includes(document.body.dataset.page)){
   document.dispatchEvent(new Event('evplan'));
 }else location.hash=draft.key;
};
// A location opened from a saved entry belongs to that entry. Its
// coordinates and revision travel only in this tab, never in the URL.
EV.pinAction=source=>{
 if(source?.id)return draft&&draft.item.id!==source.id?'Review draft options':'Review pin in this memorial';
 if(source?.draftId&&draft?.item.point)return 'Update my draft pin';
 return draft?'Use in my draft':'Use in a remembrance';
};
EV.attachPoint=async(point,source,signal)=>{
 if(!db.validPoint(point))return 'Check the coordinates and place name.';
 if(source?.id&&draft&&draft.item.id!==source.id){
    sheet('Another draft is open',`<p>This place came from a different remembrance. Finish the open draft before editing this memorial’s pin. Both entries are unchanged.</p>
      <div class="line"><button class="btn" type="button" id="stay-with-pin" data-close autofocus>Stay on Earth</button>
      <a class="text-link" id="resume-other-draft" href="#${esc(draft.key)}">Return to the open draft</a></div>`);
    return;
 }
 if(source?.id&&!draft){
    let saved;
    try{saved=await db.read(source.id)}
    catch{return 'This browser couldn’t open the remembrance. Your pin hasn’t been saved.'}
    if(signal.aborted)return;
    if(!saved||saved.rev!==source.rev)return 'This remembrance changed or was deleted. Reopen My memorials before editing the pin.';
    if(dialog.open||draft)return 'Your pin is still here. Check the open draft or close the dialog and try again.';
    draft={key:'edit/'+source.id,item:saved};
    source={draftId:source.id};
 }
 if(source?.draftId&&source.draftId!==draft?.item.id)return 'The draft you were editing is no longer open. Return to My memorials to continue.';
 const prior=draft?.item.point;
 const use=()=>{
   if(!draft)draft={key:'remember/earth',item:db.create(null)};
   draft={...draft};
   const {lat,lon,label}=point;
   draft.item.point={lat,lon,label};
   location.hash=draft.key;
 };
 // A deliberate visit from the editor can update that same pin. A new
 // pin from the menu or the saved version must not replace a draft pin.
 if(!prior||draft.item.id===source?.draftId||['lat','lon','label'].every(k=>prior[k]===point[k]))return use();
 const d=sheet('Change the pin in your draft?',`<p>This draft already has a place. Saved remembrances stay unchanged.</p>
   <p>Current pin · <strong>${where(prior)}</strong><br>New pin · <strong>${where(point)}</strong></p>
   ${where(prior)===where(point)&&!(prior.lat===point.lat&&prior.lon===point.lon)?'<p class="note">The labels match, but the new pin is at a different position.</p>':''}
   <div class="line"><button type="button" class="btn" id="keep-pin" autofocus>Keep current pin</button>
   <button type="button" class="btn soft" id="replace-pin">Use new pin</button>
   <button type="button" class="under" data-close>Return to Earth</button></div>`);
 $('#keep-pin',d).onclick=()=>{d.close();location.hash=draft.key};
 $('#replace-pin',d).onclick=()=>{d.close();use()};
};
const portrait=item=>item.portrait?`<img src="${esc(item.portrait)}" alt="Portrait of ${esc(item.name)}">`:icon('paw',41);
const dates=item=>[item.kind,item.years].filter(Boolean).map(esc).join(' · ');
function downloadButton(item){return `<button class="text-link" type="button" data-backup>${icon('download',19)}Download a copy</button>`}
function wireDownload(item,canDownload=null){
 $('[data-backup]').onclick=()=>{
   if(canDownload&&!canDownload())return;
   const editing=!canDownload&&draft?.item.id===item.id;
   const d=sheet('Download a private copy',`<p>This file includes your remembrance, any photo, saved notes, tennis ball, plot idea and saved coordinates. Anyone with the file can read it. Keep it somewhere you trust.</p>
    ${canDownload?'<p>This copy includes your changes in the editor.</p>':''}
    ${editing?`<p>Unsaved edits in your draft will be left out. Save them first to include them.</p><a href="#${esc(draft.key)}" class="under">Return to draft</a>`:''}
    ${noteDrafts.has(item.id)?'<p>Your unsaved note will be left out. To include it, cancel and save your note first.</p>':''}
    <p class="note">Open it again with “Restore a copy” in My memorials.</p>
    <p id="copy-status" role="alert" class="note"></p>
    <div class="line"><button class="btn" id="download" type="button">${icon('download',18)}Download JSON</button>
    <button type="button" id="copy-shown" hidden class="under">Download the version on this page</button>
    <button type="button" data-close class="text-link">Cancel</button></div>`);
   const start=$('#download',d),status=$('#copy-status',d),shown=$('#copy-shown',d);
   const write=entry=>{
     try{db.download(entry);d.close()}
     catch{status.textContent='Your download could not start. The original is unchanged.'}
   };
   shown.onclick=()=>write(item);
   let expected=item.rev;
   start.onclick=async()=>{
      // A rescue copy must be available even with storage disabled.
      if(canDownload)return write(item);
      let latest,unreadable=false;
      start.disabled=true;
      try{latest=await db.read(item.id)}catch{unreadable=true}
      if(!start.isConnected||!d.open)return;
      start.disabled=false;
      if(latest&&latest.rev===expected)return write(latest);
      shown.hidden=false;
      if(latest){
         expected=latest.rev;
         status.textContent='This remembrance changed since you opened it. Choose the latest saved version or keep a copy of the version on this page.';
         start.textContent='Download latest saved version';
         start.focus();
      }else{
         status.textContent=unreadable?'Your browser could not check for newer changes. Only the version on this page is available.':'This entry is no longer in the book. You can still keep the version on this page.';
         start.hidden=true;
         shown.focus();
      }
   };
 };
}
function discardDraft(destination='memorials'){
 const d=sheet('Discard this draft?',`<p>Unsaved changes on this page will be lost. Any previously saved entry stays in your book.</p><div class="line"><button class="btn" data-close autofocus>Keep writing</button><button class="text-link danger" id="discard">Discard draft</button></div>`);
 $('#discard').onclick=()=>{draft=null;dialog.close();location.hash=destination};
}
async function editor(id,signal,editing=false,fromBall=false){
 const key=editing?'edit/'+id:'remember/'+(id||'')+(fromBall?'/ball':'');
 const resuming=draft?.key===key;
 let item=resuming?draft.item:null;
 if(!item&&draft){
   main.innerHTML=`<section class="width reading"><h1>You have a draft</h1><p>You left a remembrance in progress. It will stay in this tab until you save it, discard it or close the page.</p><div class="line"><a class="btn" href="#${esc(draft.key)}">Return to draft</a><button class="under" id="discard-other">Discard and continue</button></div></section>${footer()}`;
   $('#discard-other').onclick=()=>{
     const d=sheet('Discard unsaved changes?',`<p>Only the current draft will be lost.</p><div class="line"><button class="btn" autofocus data-close>Cancel</button><button class="under danger" id="agree-discard">Discard draft</button></div>`);
     $('#agree-discard').onclick=()=>{d.close();draft=null;EV.render()};
   };
   return;
 }
 if(!item&&editing){
   pause();
   try{item=await db.read(id||'')}catch{if(!signal.aborted)error();return}
   if(signal.aborted)return;
   if(!item){error('This remembrance isn’t in this browser.');return}
 }
 if(!item)item=db.create(id);
 const title=editing?'Edit remembrance':'Remember a pet';
 const field=(label,k,max,placeholder)=>`<label class="field"><span>${label}</span><input name="${k}" maxlength="${max}" ${k==='name'?'required':''} value="${esc(item[k])}" placeholder="${esc(placeholder)}"></label>`;
 main.innerHTML=`<section class="width compose">
  <div class="book-top">${back}${here}</div>
  <header class="book-head"><h1>${title}</h1><p>${fromBall?'Save their name first. Then you can leave a free tennis ball in this remembrance. The ball by the river stays separate.':'Only their name is needed. You can add more whenever you’re ready.'}</p></header>
  <div class="editor-grid">
  <form id="entry" class="fields" autocomplete="off">
   ${field('Their name','name',80,'Name or nickname')}
   <div class="field-pair">${field('Companion','kind',64,'Dog, cat, bird…')}${field('Dates or years','years',64,'In your own words')}</div>
   <label class="field"><span>A memory</span><textarea name="story" maxlength="5000" rows="5" placeholder="What do you remember most about them?">${esc(item.story)}</textarea></label>
   <div class="pick-photo"><div class="pet-thumb" id="thumb"></div><div><div class="line">
    <input id="file" type="file" accept="image/jpeg,image/png,image/webp" hidden>
    <button type="button" class="text-link" id="choose-photo"></button><button type="button" class="under" id="remove-photo">Remove</button><button type="button" class="under" id="stop-photo" hidden>Cancel photo</button>
    </div><p class="note" id="photo-state" role="status">JPEG, PNG or WebP up to 12 MB and 50 megapixels. Processed here.</p></div></div>
   <div class="point-choice" id="point-choice"></div>
   <div id="idea"></div>
   <div class="commit"><p class="note">No account, membership or plot needed. Anyone using this browser profile can open your book. Clearing site data removes saved entries.</p>
   <p class="error" id="save-warning" role="alert"></p>
   <div class="line"><button class="btn" type="submit">${icon('book',19)}${editing?'Save changes':'Save in this browser'}</button><button class="under" id="cancel-entry" type="button">Cancel</button></div>
   <div id="rescue" hidden>
     <div id="conflict" hidden><p class="note">Keep both versions by saving this draft as a separate remembrance. The copy includes only the notes and tennis ball from when this version was last updated.</p>
       <button type="button" class="btn soft" id="save-copy">Save draft as a copy</button></div>
     ${downloadButton(item)}
   </div></div>
  </form>
  <aside class="preview-side" aria-label="Remembrance preview">
   <div class="proof on-dark"><img id="backdrop" alt=""><div class="proof-copy"><div id="portrait" class="pet-thumb"></div>
    <span>In loving memory</span><h2 id="pet-name"></h2><p id="pet-years"></p></div>
   </div>
   <div class="scenery-choice"><div><span class="note">Valley setting</span><strong id="setting"></strong></div>
    <button id="choose-setting" class="btn soft" type="button" aria-haspopup="dialog">${icon('landscape',18)}Change</button></div>
  </aside></div></section>${footer()}`;
 const form=$('#entry'),file=$('#file'),confirm=$('[type=submit]',form);
 let saving=false,busy=false;
 function mark(){draft={key,item}}
 function refresh(){
   $('#pet-name').textContent=item.name.trim()||'Their name';
   $('#pet-years').innerHTML=dates(item);
 }
 function drawPlace(){
   $('#backdrop').src=photo(item.scene,EV.saver()?320:960);
   $('#setting').textContent=place(item.scene).title;
 }
 function drawPortrait(){
   $('#portrait').innerHTML=$('#thumb').innerHTML=portrait(item);
   $('#choose-photo').innerHTML=icon('camera',18)+(item.portrait?'Replace photo':'Add a photo');
   $('#remove-photo').hidden=!item.portrait;
 }
 function drawPoint(){
   const el=$('#point-choice');
   el.innerHTML=(item.point?`<div><span class="note">A place on Earth</span><strong>${where(item.point)}</strong></div><button class="under" type="button" id="forget-point">Remove place</button>`:'')+`<button class="text-link" type="button" id="add-point">${icon('globe',18)}${item.point?'Change place':'Add a place on Earth'}</button>`;
   $('#add-point').onclick=()=>{mark();EV.visitPoint={...item.point,draftId:item.id};location.hash='earth'};
   if(item.point)$('#forget-point').onclick=()=>{item.point=null;mark();drawPoint();$('#add-point').focus()};
 }
 function drawPlan(){
   const container=$('#idea'),plan=EV.savedIdea(item.plan);
   container.innerHTML=EV.planSummary(item.plan)+`<div class="line"><button type="button" class="text-link" id="browse-plan">${icon('list',18)}${plan?'Change plot idea':'Explore optional plots'}</button>${plan?'<button type="button" class="under" id="remove-plan">Remove idea</button>':''}</div>`;
   $('#browse-plan').onclick=()=>{mark();EV.districtGuide(place(item.scene))};
   if(EV.lookupPlan(item.plan)){
      const design=document.createElement('button');
      design.type='button';design.className='text-link';design.id='garden-plan';
      design.innerHTML=icon('cube',18)+'Design in 3D';
      design.onclick=()=>{mark();EV.openGarden(item.plan,item.scene)};
      $('#browse-plan').after(design);
   }
   if(plan)$('#remove-plan').onclick=()=>{delete item.plan;mark();drawPlan();$('#browse-plan').focus()};
 }
 document.addEventListener('evplan',()=>{
   drawPlan();mark();$('#browse-plan').focus();notify('Plot idea added to your draft.');
 },{signal});
 drawPlace();drawPortrait();drawPoint();drawPlan();refresh();
 form.oninput=e=>{
   const k=e.target.name;
   if(!['name','years','kind','story'].includes(k))return;
   item[k]=e.target.value;
   e.target.setCustomValidity('');mark();refresh();
 };
 $('#choose-setting').onclick=()=>EV.guide(p=>{item.scene=p.id;drawPlace();mark()},{title:'Choose a setting',current:item.scene});
 $('#choose-photo').onclick=()=>file.click();
 $('#remove-photo').onclick=()=>{item.portrait='';mark();drawPortrait();$('#choose-photo').focus();report('#photo-state','Photo removed from the draft.')};
 function photoBusy(waiting){
    busy=waiting;
    confirm.disabled=saving||busy;
    $('#choose-photo').disabled=$('#remove-photo').disabled=busy;
    $('#stop-photo').hidden=!busy;
 }
 function followPhoto(){
    EV.draftPhoto.observe(item,signal,()=>{
       photoBusy(true);
       report('#photo-state','Preparing your photo…');
    },ok=>{
       const focus=document.activeElement===$('#stop-photo');
       photoBusy(false);
       drawPortrait();
       if(focus)$('#choose-photo').focus();
       report('#photo-state',ok?'Photo ready. You can change it before saving.':'Choose a readable JPEG, PNG or WebP up to 12 MB and 50 megapixels.'+(item.portrait?' Your previous photo is unchanged.':''));
    });
 }
 $('#stop-photo').onclick=()=>{
    EV.draftPhoto.cancel(item);photoBusy(false);
    report('#photo-state','Photo selection cancelled.');
    $('#choose-photo').focus();
 };
 file.onchange=()=>{
    const selected=file.files[0];if(!selected||saving)return;
    mark();
    file.value='';
    EV.draftPhoto.begin(item,async()=>({portrait:await db.photo(selected)}));
    followPhoto();
 };
 followPhoto();
 // Recovery downloads obey the same name requirement as restore.
 function ready(){
   if(busy||saving)return false;
   const name=form.elements.namedItem('name');
   name.setCustomValidity(item.name.trim()?'':'Enter their name.');
   return form.reportValidity();
 }
 wireDownload(item,ready);
 $('#cancel-entry').onclick=()=>{
   if(draft)return discardDraft(fromBall?'memorials/ball':'memorials');
   location.hash=editing?'tribute/'+item.id:fromBall?'memorials/ball':'memorials';
 };

 async function commit(copy=false){
   if(!ready())return;
   const record={...item},submitted=draft;
   if(copy){record.id=db.create(item.scene).id;record.rev=0}
   for(const k of ['name','kind','story','years'])record[k]=item[k].trim();
   saving=confirm.disabled=true;
   form.inert=true;$('#choose-setting').disabled=true;
   try{
     const saved=await saveEdit(item,record,copy);
     // Mark creates a fresh draft token on each edit. Do not clear a
     // newer version, even if the underlying item is the same.
     if(draft===submitted&&draft?.item===item)draft=null;
     if(!signal.aborted){location.replace('#tribute/'+saved.id+(fromBall?'/ball':''));notify(copy?'Saved a separate copy.':'Saved in this browser.')}
   }catch(err){
     if(!signal.aborted){
       mark();
       const changed=err?.message==='Changed';
       report('#save-warning',changed?'The saved entry changed or was deleted. Your draft is still here.':db.explain(err));
       $('#rescue').hidden=false;$('#conflict').hidden=!changed;
       saving=confirm.disabled=form.inert=$('#choose-setting').disabled=false;
       (changed?$('#save-copy'):confirm).focus();
     }
   }
 }
 form.onsubmit=e=>{e.preventDefault();commit()};
 $('#save-copy').onclick=()=>commit(true);
}
EV.pages.remember=(id,s,detail)=>editor(id,s,false,id==='rainbow-river'&&detail==='ball');
EV.pages.edit=(id,s)=>editor(id,s,true);
// The sheet is shared across the site. Escape can dismiss a confirmation
// after storage has started, and its node may host a different dialog
// when the transaction finishes. Never focus, erase or close that new one.
function afterSheets(done){
 function check(){
    if(dialog.open)dialog.addEventListener('close',check,{once:true});
    else done();
 }
 check();
}
function bookOpen(){
 return document.body.dataset.page==='memorials'&&location.hash.split('/')[0]==='#memorials';
}
let bookReturn=null;
function refreshBook(){
 if(!bookOpen())return;
 const filter=$('.book-filter input');
 bookReturn={search:filter?.value,filter:document.activeElement===filter,restore:document.activeElement?.id==='restore'};
 EV.render();
}
let restoring=false;
function restoreState(){
 const button=$('#restore');
 if(!button||!bookOpen())return;
 button.disabled=restoring;
 report('#restore-status',restoring?'Restoring your selection…':'');
}
async function restoreWrite(write){
 if(restoring)throw Error('Busy');
 restoring=true;restoreState();
 try{return await write()}
 finally{restoring=false;restoreState()}
}
function restoreResult(message,failed=false){
 afterSheets(()=>{
   if(!failed)refreshBook();
   else if(bookOpen()&&$('#restore-error'))report('#restore-error',message);
   notify(message);
 });
}
// The same explicit selection works in both directions. Saved names are
// shown only here, and are never part of a URL or a downloaded filename.
function chooseCopies(entries,signal,importing=false,matching=null){
 const count=entries.length;
 const subtitle=importing
    ?'Choose the remembrances to add as new copies. Any originals in this browser will stay unchanged. Restoring the same entry twice makes two copies.'
    :'Choose from all saved entries. The file includes photos, notes, plot ideas, tennis balls and Earth pins. Anyone who has the file can read it.';
 const detail=item=>{
    const history=item.plan&&!EV.lookupPlan(item.plan);
    const parts=[item.kind,item.years,place(item.scene).title];
    if(item.point)parts.push('Earth pin');
    if(history)parts.push('Historical plot idea only');
    return parts.filter(Boolean).map(esc).join(' · ');
 };
 const d=sheet(importing?'Restore a book':'Back up your book',`
    <p>${subtitle}</p>
    ${matching&&matching.size<=db.bookLimit?'<p class="note">Only search matches are checked to start with.</p>':''}
    ${!importing&&(draft||noteDrafts.size)?'<p class="note">Unsaved edits and notes in this tab are separate. Save them first to include them.</p>':''}
    <div class="copy-tools"><span class="note" role="status" id="copy-count"></span>
      <button type="button" id="copy-select" class="under">Select all</button></div>
    <div class="copy-choices" role="group" aria-label="Saved remembrances">
      ${entries.map(entry=>`<label><input type="checkbox" ${(matching?matching.size<=db.bookLimit&&matching.has(entry.id):count<=db.bookLimit)?'checked':''}>
        <span><strong>${esc(entry.name)}</strong><small>${detail(entry)}</small></span></label>`).join('')}
    </div>
    ${importing?'<p class="note">Only memories and saved ideas can be restored. This file cannot assign a plot or record a payment.</p>':
    '<p class="note">On another browser, open My memorials and choose Restore a copy.</p>'}
    <p class="error" id="copies-error" role="alert"></p>
    <div class="line"><button class="btn" type="button" id="confirm-copies">${importing?'Save new copies':'Download JSON'}</button>
    <button type="button" class="under" data-close>Cancel</button></div>`,'book-copies');
 const checks=$$('.copy-choices input',d),toggle=$('#copy-select',d);
 const status=$('#copy-count',d),confirm=$('#confirm-copies',d),error=$('#copies-error',d);
 const chosen=()=>entries.filter((_,i)=>checks[i].checked);
 function update(){
    const n=chosen().length;
    status.textContent=`${n} of ${count} selected`;
    confirm.disabled=n===0||n>db.bookLimit;
    toggle.textContent=n===count?'Clear all':'Select all';
    error.textContent=count>db.bookLimit&&(n===0||n>db.bookLimit)?`Choose up to ${db.bookLimit} entries per file.`:'';
 }
 toggle.onclick=()=>{
    const on=chosen().length!==count;
    for(const box of checks)box.checked=on;
    update();
 };
 $('.copy-choices',d).onchange=update;
 update();
 const active=()=>!signal.aborted&&confirm.isConnected&&d.open;
 confirm.onclick=async()=>{
    const list=chosen();
    if(confirm.disabled||!list.length)return;
    for(const el of [...checks,toggle,confirm])el.disabled=true;
    error.textContent='';
    status.textContent=importing?'Saving the copies…':'Checking for changes…';
    try{
       if(importing){
          $('.line [data-close]',d).textContent='Close';
          const n=await restoreWrite(()=>db.addCopies(list));
          if(active())d.close();
          restoreResult(n===1?'One new remembrance saved.':`${n} new remembrances saved.`);
       }else{
          const latest=new Map((await db.list()).map(item=>[item.id,item]));
          if(!active())return;
          if(list.some(item=>latest.get(item.id)?.rev!==item.rev))throw Error('Changed');
          db.download(list);
          d.close();
          notify('Your private file is ready for download.');
       }
    }catch(err){
       if(!active()){
          if(importing)restoreResult('No copies were added. Check available space and browser storage, then try again.',true);
          return;
       }
       if(importing)$('.line [data-close]',d).textContent='Cancel';
       for(const el of [...checks,toggle,confirm])el.disabled=false;
       update();
       if(importing)error.textContent='No copies were added. Check the available space and browser storage, then try again.';
       else if(err?.message==='Changed')error.textContent='A selected remembrance changed in another tab. Reopen My memorials before making your backup.';
       else if(err?.message==='Book size')error.textContent='This selection is over 32 MB. Choose fewer entries and save them in batches.';
       else error.textContent='The download could not start. Your book is unchanged.';
       confirm.focus();
    }
 };
}

async function book(id,signal){
 const returning=bookReturn;bookReturn=null;
 pause();
 const forBall=id==='ball';
 let entries=[],failed=false;
 try{entries=await db.list()}catch{failed=true}
 if(signal.aborted)return;
 const missing=[...noteDrafts.keys()].filter(key=>failed||!entries.some(q=>q.id===key));
 const restore=`<input id="backup-file" type="file" accept=".json,application/json" hidden><button class="text-link" id="restore" type="button">${icon('reset',17)}Restore a copy</button>`;
 const create=`<a href="#remember${forBall?'/rainbow-river/ball':''}" class="btn">${icon('heart',19)}Remember a pet</a>`;
 const title=forBall?(entries.length?'Choose a remembrance':'A ball in your book'):'My memorials';
 const direction=forBall?`<div class="ball-guide">
   <p>${failed?'A ball in the book needs working browser storage.':entries.length?'Open a remembrance to leave or pick up a free tennis ball.':'Save a remembrance or restore a copy to leave a free tennis ball.'} Each remembrance has its own ball, separate from the one at Rainbow River.</p>
   ${link('giving/ball','Back to the river')}</div>`:'';
 main.innerHTML=`<section class="width bookshelf">
  <div class="book-top">${here}${link('about','Storage & privacy')}</div>
  ${draft?`<div class="draft"><span>You have an unsaved draft in this tab.</span>${link(draft.key,'Continue writing')}</div>`:''}
  ${missing.map((_,i)=>`<div class="draft"><span>${failed?'Your note is still in this tab. The saved entry could not be opened.':'An unsaved note belongs to an entry no longer in this book.'}</span>
    <button type="button" class="text-link" data-note-recovery="${i}">Review note${missing.length>1?' '+(i+1):''}</button></div>`).join('')}
  ${entries.length?`<div class="section-heading"><h1>${title}</h1>${create}</div>
   ${direction}
   <div class="book-filter"><label class="search">${icon('search')}<input type="search" aria-label="Search your memorials" placeholder="Search by name or place"></label>
    <div class="line"><button class="text-link" id="back-up-book" type="button">${icon('download',17)}Back up book</button>${restore}</div></div>
   <p class="note" id="total" role="status"></p><div class="entries"></div>`:
  `<div class="story-split">
    <div class="prose"><h1>${title}</h1>
    ${failed?'<p role="alert">Your browser couldn’t open local storage. You can still write a remembrance and download a copy if saving fails.</p>':forBall?'':'<p>There are no saved remembrances in this browser yet. Begin with a name, or open a copy you’ve kept.</p>'}
    ${direction}
    <div class="line">${create}${restore}</div>
    <a class="text-link visit-intro" href="#visit/central-plaza">${icon('cube',18)}Preview a memorial in 3D</a></div>
    <figure>${scene('grand-gate-open','An open gateway looking over the sunlit valley.')}</figure></div>`}
  <p id="restore-status" class="note" role="status"></p><p id="restore-error" class="error" role="alert"></p>
  <aside class="book-notice">${icon('book',24)}<p class="note">This is a personal book in this browser profile. It has no connection to earlier accounts or public memorials. Download a separate copy before clearing site data or moving devices.</p></aside>
 </section>${footer()}`;
 if(entries.length){
   const input=$('.book-filter input');
   let matching;
   $('#back-up-book').onclick=()=>chooseCopies(entries,signal,false,matching);
   function filter(){
     const term=input.value.trim().toLocaleLowerCase();
     const rows=entries.filter(e=>[e.name,e.kind,e.years,place(e.scene).title,e.point?.label||''].join(' ').toLocaleLowerCase().includes(term));
     matching=rows.length<entries.length?new Set(rows.map(row=>row.id)):null;
     $('#total').textContent=rows.length?rows.length+(rows.length===1?' remembrance':' remembrances'):'No matches. Try a different name or place.';
     $('.entries').innerHTML=rows.map(e=>`<a href="#tribute/${esc(e.id)}${forBall?'/ball':''}">${scene(e.scene)}<div>
       <div class="pet-thumb">${portrait(e)}</div><h2>${esc(e.name)}</h2><p>${dates(e)}</p>
       <span>${icon('pin',17)}${place(e.scene).title}</span>
       ${forBall?`<span>${icon('paw',17)}${e.ball==='g_ball'?'Tennis ball saved':'No tennis ball yet'}</span>`:''}
       ${noteDrafts.has(e.id)?'<span>Unsaved note in this tab</span>':''}</div></a>`).join('');
   }
   if(returning?.search)input.value=returning.search;
   input.oninput=filter;filter();
 }
 // A different tab can remove the entry while a note is being written.
 // Keep its text available for recovery without recreating a deleted entry.
 $$('[data-note-recovery]').forEach(button=>button.onclick=()=>{
   const key=missing[+button.dataset.noteRecovery],body=noteDrafts.get(key);
   if(!body)return;
   const d=sheet('Unsaved note',`<p>This note is still in this tab. Copy or download it before leaving. Anyone with the downloaded text file can read it.</p>
     <label class="field"><span>Your note</span><textarea id="old-note" rows="6" readonly></textarea></label>
     <p role="status" class="note" id="note-file-status"></p>
     <div class="line"><button class="btn" id="save-note-text">Download text</button>
       <button class="under danger" id="discard-note">Discard note</button></div>`);
   $('#old-note',d).value=body;
   $('#save-note-text',d).onclick=()=>{
     try{EV.saveText(body,'eternal-valley-note.txt');report('#note-file-status','Text prepared for download.')}
     catch{report('#note-file-status','Download unavailable. Select the note and copy it instead.')}
   };
   $('#discard-note',d).onclick=()=>{
     sheet('Discard unsaved note?',`<p>This removes the note from the current tab. You can’t undo this.</p>
       <div class="line"><button class="btn" data-close>Keep note</button><button class="under danger" id="confirm-note">Discard</button></div>`);
     $('#confirm-note').onclick=()=>{
       noteDrafts.delete(key);d.close();EV.render();
     };
   };
 });
 const file=$('#backup-file'),restoreButton=$('#restore');
 let reading=0;
 restoreState();
 if(returning&&!dialog.open&&document.activeElement===main){
   if(returning.filter)$('.book-filter input')?.focus();
   if(returning.restore&&!restoreButton.disabled)restoreButton.focus();
 }
 restoreButton.onclick=()=>file.click();
 file.onchange=async()=>{
   const selected=file.files[0];if(!selected||restoring)return;
   file.value='';report('#restore-error','');
   const request=++reading;
   restoreButton.disabled=true;report('#restore-status','Checking the private copy…');
   const current=()=>request===reading&&!signal.aborted;
   try{
     const copy=await db.restore(selected,signal);
     if(!current())return;
     if(dialog.open){report('#restore-error','Choose the file again after closing the dialog. Your book hasn’t changed.');return}
     if(Array.isArray(copy))return chooseCopies(copy,signal,true);
     const d=sheet('Restore a copy?',`<p>Save “${esc(copy.name)}” as a new remembrance in this browser? Your current entries will stay unchanged.</p>${copy.plan&&!EV.lookupPlan(copy.plan)?EV.planSummary(copy.plan):''}<p class="error" role="alert"></p><div class="line"><button class="btn" id="accept-backup">Save new copy</button><button class="under" data-close>Cancel</button></div>`);
     $('#accept-backup').onclick=async e=>{
       const button=e.currentTarget;
       const active=()=>current()&&button.isConnected&&d.open;
       if(button.disabled||restoring)return;
       button.disabled=true;button.textContent='Saving…';
       $('.line [data-close]',d).textContent='Close';
       $('.error',d).textContent='';
       try{
          const saved=await restoreWrite(()=>db.change(copy));
          if(active()){d.close();location.hash='tribute/'+saved.id+(forBall?'/ball':'')}
          else restoreResult('One new remembrance saved.');
       }catch(err){
          if(!active()){restoreResult('The copy could not be saved. Check available space and browser storage.',true);return}
          $('.error',d).textContent=db.explain(err);
          button.disabled=false;button.textContent='Save new copy';
          $('.line [data-close]',d).textContent='Cancel';
          button.focus();
       }
     };
   }catch(err){
     if(!current())return;
     const limit=err?.message==='Book size'?'Choose a file up to 32 MB.':
       err?.message==='Book count'?`Choose a book with up to ${db.bookLimit} entries.`:'Choose a valid Eternal Valley v39 remembrance or book file.';
     report('#restore-error',limit+' Your book hasn’t changed.');
   }
   finally{if(current())restoreState()}
 };
}
// A cost download is always rebuilt from eligible public catalog records.
// Even when a draft is open, only the saved selection feeds this estimate.
EV.wireSavedEstimate=(choice,root)=>{
 const {planCosts,downloadEstimate}=EV.gardenCatalog;
 const button=$('#save-estimate',root),status=$('.take-estimate [role="status"]',root);
 button.onclick=()=>{
   const saved=EV.lookupPlan(choice);
   if(!saved){status.textContent='This saved idea is for reference only. No estimate is available.';return}
   downloadEstimate(planCosts(saved.plot,saved.member,saved.items),status);
 };
};
async function visit(id,signal,detail){
 pause();
 let item;
 try{item=await db.read(id||'')}catch{if(!signal.aborted)error();return}
 if(signal.aborted)return;
 if(!item){error('This remembrance isn’t in this browser.');return}
 let queue=Promise.resolve();
 if(detail==='visit')return EV.privateVisit(item,signal,changeTribute,planForVisit);
 const idea=EV.lookupPlan(item.plan),garden=idea?.items.length;
 const forBall=detail==='ball';
 if(detail==='garden'){
    if(garden)return EV.savedGarden(item.id,item.plan,signal);
    location.replace('#tribute/'+encodeURIComponent(item.id));return;
 }
 main.innerHTML=`<article class="tribute">
  <div class="width book-top">${back}${here}</div>
  <header class="dedication">${scene(item.scene,'',1920)}
  <div class="dedication-copy"><div class="pet-thumb">${portrait(item)}</div>
  <p>In loving memory</p><h1>${esc(item.name)}</h1><p>${dates(item)}</p></div></header>
  <div class="width letter">
   <div class="tribute-nav"><a class="text-link" href="#edit/${item.id}">${icon('pen',17)}Edit</a>${downloadButton(item)}<button class="text-link" type="button" id="make-card" aria-haspopup="dialog">${icon('landscape',18)}Make a card</button><button id="print" class="under">Print</button></div>
   ${item.story?`<p class="pet-story">${esc(item.story)}</p>`:''}
   <div class="visit-links"><a id="private-visit" class="btn" href="#tribute/${item.id}/visit">${icon('cube',18)}Visit memorial in 3D</a>${link((place(item.scene).photo?'place/':'map/')+item.scene,(place(item.scene).photo?'Visit ':'Map · ')+place(item.scene).title)}${link('world/'+item.scene,'Explore in 3D')}
    ${item.point?`<button class="text-link" id="earth-visit">${icon('globe',18)}${where(item.point)}</button>`:''}</div>
   ${EV.planSummary(item.plan)}
   ${idea?EV.gardenCatalog.estimateAction():''}
   ${garden?`<a href="#tribute/${item.id}/garden" class="text-link" id="open-garden">${icon('cube',18)}See the saved garden in 3D</a>`:''}
   ${EV.memoryToken(forBall?item.name:'')}
   <div class="notes"><h2>Notes to remember</h2>
   <p class="note">Save a note to keep it in this book. Unsaved notes stay in this tab until you reload or close it.</p>
   <form id="note-form" class="fields" autocomplete="off"><label class="field"><span class="sr">Your note</span><textarea rows="3" name="note" maxlength="1250" required placeholder="Today I remembered…"></textarea></label>
   <p class="error" id="note-warning" role="alert"></p><button class="btn soft">${icon('feather',17)}Save note</button></form>
   <div id="thoughts"></div></div>
   <div class="tribute-keepsake"><h2>A keepsake for home</h2>
    <p class="note">Preview their name and ${item.portrait?'photo':'a paw print'} on a framed print, a mug or a matching set. This private preview stays separate from the guest shop.</p>
    <div class="line"><button class="btn soft" type="button" id="preview-keepsake" aria-haspopup="dialog">${icon('bag',18)}Preview a keepsake</button>
    ${link('shop','Open the keepsake shop')}</div>
   </div>
   <div class="delete-row"><button id="delete" class="under danger">Delete this remembrance</button></div>
  </div>
  </article>${footer()}`;
 if(idea)EV.wireSavedEstimate(item.plan,main);
 if(item.point)$('#earth-visit').onclick=()=>{EV.visitPoint={...item.point,id:item.id,rev:item.rev};location.hash='earth'};
 $('#print').onclick=()=>window.print();
 $('#preview-keepsake').onclick=()=>EV.keepsakeProof({name:item.name,portrait:item.portrait},signal);
 $('#make-card').onclick=async e=>{
   const control=e.currentTarget;
   if(control.hasAttribute('aria-busy'))return;
   control.setAttribute('aria-busy','true');
   try{
     if(!EV.memoryCard)await EV.load('js/card.js?v='+EV.world.rev);
     if(signal.aborted||dialog.open||!control.isConnected)return;
     // Use only the saved fields visible on this tribute. The maker
     // receives no record identifier, notes, dates of visits or map pin.
     EV.memoryCard({name:item.name,years:item.years,scene:item.scene,
       portrait:item.portrait,ball:item.ball==='g_ball'},signal);
   }catch{
     if(!signal.aborted)notify('The card maker could not open. Please retry.');
   }finally{control.removeAttribute('aria-busy')}
 };
 wireDownload(item);
 // A visit may start with no editor, its own draft, or a different pet's
 // draft. Only the first case needs a temporary target for the planner.
 function planForVisit(venue){
   if(draft&&draft.item.id!==item.id){
      sheet('Another draft is open',`<p>A different remembrance has unsaved changes. Finish that draft before planning a plot for this one.</p>
        <div class="line"><button type="button" class="btn" autofocus data-close>Stay in this visit</button>
        <a class="text-link" id="resume-other-draft" href="#${esc(draft.key)}">Return to the open draft</a></div>`);
      return;
   }
   if(draft&&savingEdits.has(draft.item)){notify('This remembrance is still saving. Try again in a moment.');return}
   if(!draft){
      // Clone the saved entry so previewing a change never mutates the
      // displayed record. The editor retains its ordinary revision check.
      const target={key:'edit/'+item.id,item:{...item}};
      visitTarget=target;
      function leave(){
        if(!signal.aborted&&dialog.open)return;
        dialog.removeEventListener('close',leave);
        signal.removeEventListener('abort',leave);
        const traveling=!dialog.open&&planningRoutes.has(location.hash.slice(1).split('/')[0]);
        if(visitTarget===target&&!traveling)visitTarget=null;
      }
      dialog.addEventListener('close',leave);
      signal.addEventListener('abort',leave,{once:true});
   }
   EV.districtGuide(venue);
 }
 // Serialize gestures within this visit. Advance an open draft only
 // across our own successful write on its exact prior revision. Edits
 // in other tabs must still be checked by the book's transaction.
 function changeTribute(update,remove=false){
   const result=queue.then(async()=>{
     const prior=item.rev;
     const saved=await db.change(remove?item:{...item,...update(item)},remove);
     if(remove)return;
     const edit=(draft||visitTarget)?.item;
     if(edit?.id===item.id&&edit.rev===prior){
       const {rev,updated,notes,ball}=saved;
       Object.assign(edit,{rev,updated,notes,ball});
     }
     Object.assign(item,saved);
   });
   queue=result.catch(()=>{});
   return result;
 }
 EV.memoryBall(item,signal,changeTribute);
 if(forBall&&!dialog.open){
    const button=$('#tribute-ball');
    button.focus({preventScroll:true});
    button.scrollIntoView({block:'center',behavior:'instant'});
 }
 let removing=false;
 function confirmRemove(n=null){
    if(removing){notify('Removal is still in progress.');return}
    const entire=n===null,note=entire?null:item.notes[n],route=location.hash;
    const original=draft,originalNote=noteDrafts.get(item.id);
    const pending=draft?.item.id===item.id||noteDrafts.has(item.id);
    const d=sheet(entire?'Delete this remembrance?':'Remove this note?',`<p>${entire?`This removes “${esc(item.name)}” and any saved notes or tennis ball from this browser.${pending?' It also discards unsaved changes to this remembrance in this tab.':''}`:'This note will be removed from the remembrance.'} You can’t undo this action.</p><p class="error" role="alert"></p><div class="line"><button class="btn" data-close autofocus>Keep it</button><button class="under danger" id="remove-record">${entire?'Delete permanently':'Remove note'}</button></div>`);
    $('#remove-record').onclick=async e=>{
      const button=e.currentTarget,label=button.textContent;
      const active=()=>!signal.aborted&&button.isConnected&&d.open;
      if(removing||button.disabled)return;
      removing=button.disabled=true;
      button.textContent='Removing…';$('.line [data-close]',d).textContent='Close';
      $('.error',d).textContent='';
      try{
       await changeTribute(current=>({notes:current.notes.filter(q=>q!==note)}),entire);
       if(entire){
         if(noteDrafts.get(item.id)===originalNote)noteDrafts.delete(item.id);
         if(draft===original&&draft?.item.id===item.id)draft=null;
       }
       const initiated=active();
       if(initiated)d.close();
       afterSheets(()=>{
         if(signal.aborted||route!==location.hash){
            if(entire)refreshBook();
         }else if(entire)location.replace('#memorials');
         else{
            const focus=initiated||document.activeElement?.matches('[data-remove]');
            renderNotes();
            if(focus)area.focus();
         }
         if(entire||!initiated)notify(entire?'Remembrance removed from this browser.':'Note removed.');
       });
      }catch(err){
        if(!active()){afterSheets(()=>notify(db.explain(err)));return}
        $('.error',d).textContent=db.explain(err);
        button.disabled=false;button.textContent=label;
        $('.line [data-close]',d).textContent='Keep it';
        button.focus();
      }finally{removing=false}
    };
 }
 function renderNotes(){
   $('#thoughts').innerHTML=item.notes.map(({date,text},i)=>`<article class="thought"><div><time>${new Date(date).toLocaleDateString(undefined,{dateStyle:'long'})}</time><button type="button" class="under" aria-label="Remove note ${i+1}" data-remove="${i}">Remove</button></div><p>${esc(text)}</p></article>`).join('');
   $$('[data-remove]').forEach(b=>b.onclick=()=>confirmRemove(+b.dataset.remove));
 }
 renderNotes();
 const form=$('#note-form'),area=$('textarea',form);
 area.value=noteDrafts.get(item.id)||'';
 area.oninput=()=>{
   if(area.value.trim())noteDrafts.set(item.id,area.value);
   else noteDrafts.delete(item.id);
   report('#note-warning','');
 };
 form.onsubmit=async e=>{
   e.preventDefault();
   if(area.readOnly)return;
   const original=area.value,text=original.trim();
   if(!text||item.notes.length>=500){report('#note-warning',!text?'Write a note first.':'This book entry has reached 500 notes.');return}
   const b=$('button',form);b.disabled=area.readOnly=true;
   try{
     await changeTribute(current=>({notes:[{text,date:Date.now()},...current.notes]}));
     if(noteDrafts.get(item.id)===original)noteDrafts.delete(item.id);
     if(!signal.aborted){renderNotes();form.reset();report('#note-warning','');notify('Note saved.')}
   }catch(err){if(!signal.aborted)report('#note-warning',db.explain(err))}
   finally{
      b.disabled=area.readOnly=false;
      if(!signal.aborted&&document.activeElement===document.body&&!EV.dialog.open)area.focus({preventScroll:true});
   }
 };
 $('#delete').onclick=()=>confirmRemove();
}
Object.assign(EV.pages,{memorials:book,tribute:visit});
})();
