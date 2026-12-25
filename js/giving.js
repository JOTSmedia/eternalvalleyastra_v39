'use strict';
(() => {
 const {$,$$,main,catalog:c,scene,icon,link,sheet,escape:esc,footer,subnav,split,moneyUS}=EV;
 const tabs=[['giving','How giving works'],['giving/guest','Guest donation'],['giving/ball','Tennis ball'],['giving/directory','Charity directory'],['giving/campaign','Campaign planner'],['giving/ledger','Ledger']];
 // A calculator amount can travel to the guest form in this tab.
 // Never add a visitor-entered amount to the URL or browser storage.
 let offer=null;
 const choices=Object.entries(c.SPLITS);
 const percentage=kind=>Math.round(c.SPLITS[kind].charity*100)+'%';
 const shelter=c.GIFTS.find(g=>g.id==='g_donation');
 const cents=value=>{
   const parsed=/^(\d{0,10})(?:\.(\d{0,2}))?$/.exec(value.trim().replace(/,(?=\d{1,2}$)/,'.'));
   if(!parsed||!(parsed[1]||parsed[2]))return null;
   return Number(parsed[1])*100+Number((parsed[2]||'').padEnd(2,'0'));
 };
 const disclaimer=`<p class="catalog-limit">${icon('info',20)}<span>This is a local preview. No donations are collected, no funds are transferred and no receipts are issued.</span></p>`;
 const showOrg=(org,planning=false)=>`<div class="org">
   <span class="eyebrow">${esc(org.cat)}</span><h2>${esc(org.name)}</h2><p>${esc(org.city)}, ${org.state} · EIN ${org.ein}</p>
   ${planning?'':`<div class="line org-actions">
    <button class="text-link" type="button" data-guest-org="${esc(org.id)}" aria-label="Plan a guest donation for ${esc(org.name)}">${icon('leaf',17)} Plan a guest donation</button>
    <a class="text-link" href="#giving/campaign/${esc(org.id)}" aria-label="Plan a campaign for ${esc(org.name)}">Plan a campaign ${icon('arrow',17)}</a>
   </div>`}
 </div>`;
 function guide(key,detail){
   const kind=Object.hasOwn(c.SPLITS,key)?key:'donation';
   const fromBag=kind==='merch'&&detail==='bag';
   const initial=fromBag?(EV.bagSubtotal?.()||0)/100:detail&&/^[0-9]{1,11}$/.test(detail)?Number(detail)/100:kind==='giftDonate'?shelter.price:25;
   return `<div class="giving-split">
     <header class="giving-copy"><span class="eyebrow">Giving</span><h1>Where the money goes</h1>
      <p class="intro">The charity share comes from the amount left after processing. For a campaign donation or the Shelter Donation gift, the full net amount is allocated to charity.</p>
      <p class="note">The catalog models processing at 2.9% plus 30¢ per transaction. The actual fee for a future payment could differ.</p>
      <div class="line"><a class="btn" href="#giving/guest" id="plan-guest">${icon('leaf',18)}Plan a guest donation</a>${link('giving/ball','Leave a tennis ball')}</div>
      <p class="note">Guest estimates and private tributes are free. No account is needed.</p>
     </header>
     <section class="calculator" aria-labelledby="calc-head">
      <h2 id="calc-head">Estimate the split</h2><p class="note">Illustration in US dollars</p>
      ${fromBag?`<p class="note" id="bag-source">${initial?'Starting amount from your bag in this tab. Changing the estimate here leaves your bag untouched.':'Your bag is empty in this tab. Enter an amount for an example.'} ${link('shop/bag','Return to bag')}</p>`:''}
      <div class="field-pair">
       <label class="field"><span>Type</span><select id="give-type">${choices.map(([k,rule])=>`<option value="${k}" ${k===kind?'selected':''}>${esc(rule.label)}</option>`).join('')}</select></label>
       <label class="field"><span>Amount ($)</span><input id="give-amount" inputmode="decimal" value="${initial?initial.toFixed(2):''}" aria-describedby="${fromBag?'bag-source ':''}estimate-error"></label>
      </div>
      <div id="estimate-error" role="alert" class="error"></div>
      <div id="estimate" aria-live="polite" aria-atomic="true"></div>
     </section>
    </div>${disclaimer}
    <section class="distribution"><div><h2>Charity share by type</h2>
     <p>Operations receive the remainder of the net amount. Rounding is done in cents, with any leftover cent allocated to charity.</p>
     <p class="note">This table describes the catalog rules. To check an amount, select its row.</p>
     ${link('giving/ledger','About the ledger')}</div>
    <div>${choices.map(([k,v])=>`<button class="share-line" data-kind="${k}"><span>${esc(v.label)}</span><b>${percentage(k)} of net</b>${icon('up',17)}</button>`).join('')}</div></section>`;
 }
 function calculator(){
   const amount=$('#give-amount'),kind=$('#give-type'),output=$('#estimate'),warn=$('#estimate-error');
   let untouched=!!$('#bag-source')&&!amount.value;
   function render(event){
     if(event)untouched=false;
     const gross=cents(amount.value);
     const specific=kind.value==='giftDonate'&&gross===Math.round(shelter.price*100);
     $('#plan-guest').setAttribute('href',specific?'#giving/guest/shelter':'#giving/guest');
     amount.setAttribute('aria-invalid',String(!untouched&&!gross));
     warn.textContent=gross||untouched?'':'Enter a positive dollar amount with up to two decimal places.';
     if(!gross){output.replaceChildren();return}
     const k=kind.value;
     const result=split(k,gross);
     const {processor,net,charity,ops}=result;
     const percent=n=>100*n/gross+'%';
     output.innerHTML=`<div class="giving-sum"><span>Charity share · ${percentage(k)} of net</span><strong>${moneyUS(charity)}</strong></div>
       <div class="split-bar" aria-hidden="true">${[charity,ops,processor].map(v=>`<span style="width:${percent(v)}"></span>`).join('')}</div>
       <dl class="amounts">${[['Processing fee',processor],['Net amount',net],['Operations',ops]].map(([a,b])=>`<div><dt>${a}</dt><dd>${moneyUS(b)}</dd></div>`).join('')}</dl>
       ${!net?'<p class="note">The modeled fee consumes this entire amount.</p>':
        charity*100!==net*Math.round(c.SPLITS[k].charity*100)?'<p class="note">Operations round down to whole cents. The leftover fraction goes to charity, so the share can exceed the listed percentage on small amounts.</p>':''}`;
   }
   $('#plan-guest').onclick=e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;
      offer=null;
      EV.dismissGuestOffer();
      if(!['donation','giftDonate'].includes(kind.value))return;
      const transfer=cents(amount.value);
      if(!transfer){
         // Leaving for a blank guest form would silently substitute a
         // default or an old draft for the typed amount.
         e.preventDefault();
         render(e);
         amount.focus();
         return;
      }
      offer=transfer;
   };
   amount.oninput=render;kind.onchange=render;
   $$('[data-kind]').forEach(b=>b.onclick=()=>{
     kind.value=b.dataset.kind;render();kind.focus({preventScroll:true});
     $('.calculator').scrollIntoView({block:'center',behavior:EV.still()?'instant':'smooth'});
   });
   render();
 }
 function directory(){
   return `<header class="market-head"><div><h1>Charity directory</h1><p>These seven organizations appear in the project catalog. The listings describe their focus areas. Current partnerships and recipient status have not been verified.</p></div>${scene('central-plaza')}</header>${disclaimer}
   <div class="directory-search"><label class="search">${icon('search',18)}<input type="search" id="org-q" aria-label="Search charity directory" placeholder="Name, cause or location"></label><p id="matches" class="note" role="status"></p></div><div id="orgs"></div>`;
 }
 function search(){
   const input=$('#org-q');
   function filter(){
     const words=input.value.trim().toLowerCase().split(/\s+/);
     const matches=c.CHARITIES.filter(o=>words.every(s=>[o.name,o.cat,o.city,o.state,o.ein].join(' ').toLowerCase().includes(s)));
     $('#matches').textContent=matches.length?matches.length+(matches.length===1?' listing':' listings'):'No matches. Try a name or city.';
     $('#orgs').innerHTML=matches.map(o=>showOrg(o)).join('');
   }
   $('#orgs').onclick=e=>{
     const action=e.target.closest('[data-guest-org]');
     if(action)EV.planForCharity(action.dataset.guestOrg);
   };
   input.oninput=filter;filter();
 }
 let plan={org:'',goal:'',story:'',title:''};
 let proposed=null;
 function planner(detail){
   proposed=null;
   const selected=c.CHARITIES.find(o=>o.id===detail);
   if(selected){
     // A directory link initializes this draft once. Back must retain later edits.
     if(plan.org&&plan.org!==selected.id)proposed=selected;
     else plan.org=selected.id;
     history.replaceState(null,'','#giving/campaign');
   }
   return `<section class="giving-split">
    <div><span class="eyebrow">Private draft</span><h1>Plan a campaign</h1>
    <p class="intro">Write a short dedication, choose a charity and set a goal. The catalog describes starting a campaign as free, with no membership required.</p>
    <p class="note">Your draft lasts in this tab until you reload or clear it. Download a copy to keep it. You can’t publish a fundraiser or accept donations here.</p>
    <p class="note" id="org-limit">Organizations come from the original directory. Current partnerships and recipients are unverified.</p>
    <div id="planned-org"></div>${link('giving/directory','Charity directory')}</div>
    <form id="plan" class="fields" autocomplete="off">
      <label class="field"><span>Campaign title</span><input name="title" required maxlength="120" value="${esc(plan.title)}"></label>
      <label class="field"><span>Organization</span><select required name="org" aria-describedby="org-limit"><option value="">Choose a charity</option>${c.CHARITIES.map(o=>`<option value="${o.id}" ${plan.org===o.id?'selected':''}>${esc(o.name)}</option>`).join('')}</select></label>
      <label class="field"><span>Goal in US dollars · $5 minimum</span><input required name="goal" inputmode="decimal" value="${esc(plan.goal)}"></label>
      <label class="field"><span>Dedication (optional)</span><textarea rows="4" name="story" maxlength="2500">${esc(plan.story)}</textarea></label>
      <p class="error" id="plan-error" role="alert"></p>
      <div class="line"><button type="submit" class="btn">${icon('download',18)}Download draft</button><button type="button" class="under" id="clear-plan">Clear draft</button></div>
      <p class="note" id="plan-feedback" role="status"></p>
    </form>
   </section>${disclaimer}`;
 }
 function connectPlan(){
   const form=$('#plan');
   function render(){
     const org=c.CHARITIES.find(o=>o.id===plan.org);
     $('#planned-org').innerHTML=org?showOrg(org,true):'';
   }
   form.oninput=e=>{
     const el=e.target;
     if(Object.hasOwn(plan,el.name))plan[el.name]=el.value;
     $('#plan-error').textContent='';$('#plan-feedback').textContent='';
     if(el.name==='org')render();
   };
   form.onsubmit=e=>{
    e.preventDefault();const org=c.CHARITIES.find(o=>o.id===plan.org);
    const goal=cents(plan.goal);
    if(!plan.title.trim()||!org||!goal||goal<500){
      $('#plan-error').textContent='Enter a title, a charity and a goal of at least $5. Use no more than two decimal places.';return;
    }
    const file=`Eternal Valley · Private campaign draft\nNo campaign has been published or money collected.\nCurrent partnerships and recipients are unverified.\n\n${plan.title.trim()}\n${org.name} (EIN ${org.ein})\nGoal ${moneyUS(goal)}\n\n${plan.story.trim()}\n\nThe catalog allocates 100% of net campaign donations to charity after modeled processing of 2.9% plus 30¢ per transaction.`;
    try{
      EV.saveText(file,'eternal-valley-campaign-draft.txt');
      $('#plan-error').textContent='';
      $('#plan-feedback').textContent='Download requested. Your campaign remains a private draft.';
    }catch{
      $('#plan-feedback').textContent='';
      $('#plan-error').textContent='Download unavailable. Your draft is still here. You can retry or copy the text.';
    }
   };
   $('#clear-plan').onclick=()=>{
     const d=sheet('Clear this draft?',`<p>All fields in this campaign plan will be cleared.</p><div class="line"><button class="btn" data-close autofocus>Keep writing</button><button id="confirm-clear" class="under danger">Clear draft</button></div>`);
     $('#confirm-clear').onclick=()=>{plan={title:'',story:'',org:'',goal:''};d.close();history.replaceState(null,'','#giving/campaign');EV.render()};
   };
   render();
   if(proposed){
     const next=proposed,current=c.CHARITIES.find(o=>o.id===plan.org);
     proposed=null;
     const d=sheet('Change the charity in your draft?',`<p>Your campaign is for <strong>${esc(current.name)}</strong>. You selected <strong>${esc(next.name)}</strong> in the directory.</p>
       <p>Switching keeps your title, goal and dedication. Nothing is sent to either organization.</p>
       <div class="line"><button class="btn" id="keep-org" data-close autofocus>Keep current charity</button>
       <button class="btn soft" id="switch-org">Switch charity</button></div>`);
     $('#switch-org',d).onclick=()=>{
        const input=form.elements.org;
        input.value=next.id;input.dispatchEvent(new Event('input',{bubbles:true}));
        d.close();input.focus();
     };
   }
 }
 function ledger(){
   return `<div class="story-split"><div class="prose"><h1>Giving ledger</h1>
    <p>The live ledger is unavailable here. There are no verified donation totals, payment records or transfers to display in this preview.</p>
    <p class="note">An estimate shows how the catalog would divide a payment. It cannot confirm that a donation was received or delivered.</p>
    <div class="line">${link('giving','Estimate a split')}${link('giving/directory','Charity directory')}</div></div>
    <figure>${scene('rainbow-river','The river flowing over smooth stones.')}</figure></div>${disclaimer}`;
 }
 EV.pages.giving=(key,signal,detail)=>{
   const transfer=offer;offer=null;
   const section=({campaign:planner,directory,ledger,guest:source=>EV.guestText(source,transfer),ball:EV.ballCopy});
   const chosen=Object.hasOwn(section,key);
   const tab=chosen?'giving/'+key:'giving';
   document.title=tabs.find(t=>t[0]===tab)[1]+' · Eternal Valley';
   main.innerHTML=`<section class="width market giving">${subnav('Giving',tabs,tab)}${chosen?section[key](detail):guide(key,detail)}</section>${footer()}`;
   if(!chosen)calculator();
   else if(key==='guest')EV.connectGuest(cents);
   else if(key==='ball')EV.connectBall(signal);
   else if(key==='directory')search();
   else if(key==='campaign')connectPlan();
 };
})();
