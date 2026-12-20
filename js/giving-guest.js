'use strict';
(() => {
const {catalog:c,split,moneyUS,$,$$,escape:esc,scene,link,icon}=EV;
let draft=null;
const shelter=c.GIFTS.find(g=>g.id==='g_donation');
function guestText(source,transfer){
 const fromGift=source==='shelter';
 const suggested=fromGift?Math.round(shelter.price*100):transfer;
 if(suggested){
   // A catalog choice can initialize a new estimate. Never replace a
   // visitor's existing amount, charity or note on history navigation.
   if(!draft?.edited||!draft.amount.trim())
      draft={...draft,amount:(suggested/100).toFixed(2),edited:true};
   if(fromGift)history.replaceState(null,'','#giving/guest');
 }
 return `<section class="giving-split guest-giving">
   <header class="giving-copy"><span class="eyebrow">No account or name needed</span>
    <h1>Plan a guest donation</h1>
    <p class="intro">Use the campaign example to see how much of a gift could reach charity.</p>
    <p class="note">Every cent left after the estimated processing fee is allocated to charity. This estimate stays in this tab. You can’t send money here.</p>
    ${link('giving/directory','Explore the charity directory')}
    <figure>${scene('kaya-island','Sunlight on the water around Kaya Island.')}</figure>
   </header>
   <form class="calculator" id="guest-form" autocomplete="off" novalidate>
    <h2>Your gift estimate</h2>
    ${fromGift?`<p class="note" id="shelter-source">${esc(shelter.name)} · ${moneyUS(Math.round(shelter.price*100))} in the catalog. This estimate uses the same share for charity.</p>`:''}
    ${suggested?`<div id="previous-gift" hidden><p class="note">We kept your earlier amount.</p>
      <button type="button" class="under" id="${fromGift?'use-shelter':'use-estimate'}" data-suggested="${suggested}">Use ${moneyUS(suggested)} instead</button></div>`:''}
    <fieldset class="guest-amounts"><legend>Choose an amount in US dollars</legend>
      ${[5,10,25,50].map(d=>`<button type="button" data-dollars="${d}" aria-pressed="false">$${d}</button>`).join('')}
    </fieldset>
    <div class="fields">
     <label class="field"><span>Amount ($)</span><input id="guest-amount" type="text" inputmode="decimal" value="${esc(draft?.amount??'25.00')}" required aria-describedby="guest-error"></label>
     <div id="guest-error" role="alert" class="error"></div>
     <label class="field"><span>Charity of interest · Optional</span>
       <select id="guest-org" aria-describedby="org-info">
         <option value="">No preference</option>
         ${c.CHARITIES.map(org=>`<option value="${esc(org.id)}" ${org.id===draft?.org?'selected':''}>${esc(org.name)}</option>`).join('')}
       </select></label>
    </div>
    <p class="note" id="org-info">This preference is for your own notes. We haven’t verified partnerships or who can receive funds.</p>
    <div id="guest-total" aria-live="polite" aria-atomic="true"></div>
    <div class="line"><button type="submit" id="guest-save" class="btn light">${icon('download',17)}Download estimate</button>
      <button class="under" type="button" id="guest-clear">Clear</button></div>
    <p id="guest-done" class="note" role="status"></p>
   </form></section>
   <section class="other-gifts"><div><h2>A ball by the river</h2>
    <p>Remember a favorite game by leaving a private tennis ball. It’s free, and you can bring it home again.</p>
    ${link('giving/ball','Leave a tennis ball')}</div>
    <div><h2>Plan a campaign</h2><p>Choose a goal and write a dedication to keep as a draft.</p>${link('giving/campaign','Open the planner')}</div></section>`;
}
function saveText(text,filename){
 const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
 const a=document.createElement('a');
 a.href=url;a.download=filename;a.click();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function connectGuest(cents){
 const form=$('#guest-form'),amount=$('#guest-amount'),org=$('#guest-org');
 const total=$('#guest-total'),error=$('#guest-error'),note=$('#guest-done');
 const previous=$('#previous-gift'),use=$('[data-suggested]',form);
 let edited=!!draft?.edited;
 if(previous){
    const suggested=Number(use.dataset.suggested);
    previous.hidden=cents(amount.value)===suggested;
    use.onclick=()=>{
       amount.value=(suggested/100).toFixed(2);edited=true;
       previous.hidden=true;update();amount.focus();
    };
 }
 const presets=$$('[data-dollars]',form);
 function update(silent=false){
    const gross=cents(amount.value);
    draft={amount:amount.value,org:org.value,edited};
    note.textContent='';
    presets.forEach(b=>b.setAttribute('aria-pressed',String(gross===100*Number(b.dataset.dollars))));
    amount.setAttribute('aria-invalid',String(!silent&&!gross));
    error.textContent=gross||silent?'':'Enter a positive dollar amount with up to two decimal places.';
    if(!gross){total.replaceChildren();return null}
    const result=split('donation',gross);
    const {charity,processor}=result;
    total.innerHTML=`<div class="giving-sum"><span>Charity · 100% of net</span><strong>${moneyUS(charity)}</strong></div>
      <dl class="amounts"><div><dt>Estimated fee</dt><dd>${moneyUS(processor)}</dd></div>
      <div><dt>Operations</dt><dd>${moneyUS(result.ops)}</dd></div></dl>
      <p class="note">${!charity?'The modeled fee consumes this amount. ':''}Processing assumes 2.9% plus 30¢, up to the full gift.</p>`;
    return result;
 }
 form.onsubmit=e=>{
    e.preventDefault();
    const calculation=update();
    if(!calculation){amount.focus();return}
    const choice=c.CHARITIES.find(o=>o.id===org.value);
    const {gross,processor,ops,charity}=calculation;
    const message=[
       'ETERNAL VALLEY · GUEST DONATION ESTIMATE',
       'Personal planning only. No payment, transfer or receipt.',
       '', 'Campaign donation example in USD',
       'Gift amount    '+moneyUS(gross),
       'Estimated fee  '+moneyUS(processor),
       'Charity        '+moneyUS(charity),
       'Operations     '+moneyUS(ops),'',
       'The model allocates 100% of net proceeds to charity after a modeled fee of 2.9% plus 30 cents, capped at the gift amount.',
       'Interest only  '+(choice?.name||'No preference'),
       'Current partnerships and recipients are unverified. No money was sent.'
    ].join('\n');
    try{
      saveText(message,'eternal-valley-gift-estimate.txt');
      note.textContent='Estimate prepared for download. No payment was made.';
    }catch{note.textContent='Couldn’t prepare the download. Your estimate is still here.'}
 };
 function choose(){
   edited=true;
   if(previous)previous.hidden=true;
   update();
 }
 presets.forEach(b=>b.onclick=()=>{amount.value=Number(b.dataset.dollars).toFixed(2);choose()});
 amount.oninput=choose;org.onchange=()=>{edited=true;update()};
 $('#guest-clear').onclick=()=>{
   if(previous)previous.hidden=true;
   edited=false;amount.value='';org.value='';update(true);
   note.textContent='Estimate cleared.';amount.focus();
 };
 update(!amount.value);
}
Object.assign(EV,{guestText,connectGuest,saveText});
})();
