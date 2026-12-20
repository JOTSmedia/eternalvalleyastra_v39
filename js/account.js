'use strict';
(() => {
const {$,$$,main,icon,sheet,dialog,escape:esc}=EV;
// This local prototype has no authentication state or identity provider.
// In particular, local format checks cannot authorize a reservation.
const methods=[
 ['google','Google','Use your Google account, including Gmail'],
 ['apple','Apple','Use your Apple Account'],
 ['microsoft','Microsoft','Use your Microsoft account'],
 ['email','Email','Verify an email address'],
 ['phone','Phone','Verify a mobile number']
];
const symbols={
 email:'<path d="M3 5h18v14H3zM3 6l9 7 9-7"/>',
 phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 5h4M11 19h2"/>'
};
const glyph=id=>symbols[id]?
 `<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[id]}</svg>`:
 icon('lock',18);
function access({record,back}={}){
 const name=record?esc(record.legacyId)+' · '+esc(EV.catalog.DISTRICTS[record.district].name):'Eternal Valley';
 return `<section class="entry" aria-label="Account preview">
    <p class="entry-kicker">${icon('lock',15)} ${name}</p>
    <p class="entry-lead">A verified account and a membership are required to purchase a plot. You can browse, estimate costs and keep a local remembrance without an account.</p>
    <div class="entry-note" id="entry-limit">Local preview · Accounts, verification and checkout are unavailable.</div>
    <div class="entry-switch" role="group" aria-label="Account action">
      <button type="button" data-mode="new" aria-pressed="true">Create account</button>
      <button type="button" data-mode="return" aria-pressed="false">Sign in</button>
    </div>
    <div class="entry-methods"></div>
    ${back?`<button class="entry-back" type="button" id="account-back">${icon('left',16)} Back to ${esc(back)}</button>`:
     `<a class="entry-back" href="#catalog">${icon('left',16)} Browse the catalog</a>`}
 </section>`;
}
function activate(root,signal){
 let existing=false,channel=null;
 const pane=$('.entry-methods',root);
 const got=id=>methods.find(m=>m[0]===id);
 const forget=()=>{const input=$('input',pane);if(input)input.value=''};
 signal.addEventListener('abort',forget,{once:true});
 window.addEventListener('pagehide',forget,{signal});
 function choices(focus){
    forget();
    const verb=existing?'Sign in':'Create an account';
    pane.innerHTML=`<p class="entry-method-label">${verb} with</p><div class="entry-list">
      ${methods.map(([id,title,desc])=>`<button type="button" data-channel="${id}" aria-label="${verb} with ${title}. ${desc}">
       ${glyph(id)}<span>${id==='google'?'Google / Gmail':title}</span>${icon('right',16)}</button>`).join('')}
    </div>`;
    for(const b of $$('[data-channel]',pane))b.onclick=()=>{
       channel=b.dataset.channel;
       show(true);
    };
    if(focus)$('[data-channel="'+focus+'"]',pane)?.focus();
    channel=null;
 }
 function show(focus){
    const [id,title]=got(channel),email=id==='email',contact=email||id==='phone';
    const verb=existing?'Sign in':'Create account';
    const noun=email?'email address':'phone number';
    const example=email?'example@valley.test':'+1 202 555 0143';
    forget();
    pane.innerHTML=`<div class="entry-detail">
       <button type="button" class="entry-back" id="other-method">${icon('left',16)} Other methods</button>
       <h3 tabindex="-1">${verb} with ${esc(title)}</h3>
       ${contact?`<p id="entry-tip">Use a sample ${noun} only. This checks the format on this device. No code will be sent.</p>
         <label class="field"><span>${noun}</span>
           <input type="${email?'email':'tel'}" id="entry-input" inputmode="${email?'email':'tel'}" placeholder="${example}" aria-describedby="entry-tip entry-limit"
           autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="${email?240:24}" required>
         </label>
         <div class="entry-actions">
           <button type="button" class="btn" id="entry-check">Check format</button>
           <button type="button" class="under" id="entry-example">Use example</button>
         </div>
         <p id="entry-message" role="status"></p>`:
       `<p>In a connected service, ${esc(title)} would confirm your identity. This preview cannot open ${esc(title)} or verify an account.</p>
       <p class="entry-offline">${icon('lock',16)} ${esc(title)} sign-in unavailable</p>`}
    </div>`;
    $('#other-method',pane).onclick=()=>choices(channel);
    const input=$('input',pane);
    if(input){
       input.pattern=email?String.raw`[^\s@]+@[^\s@]+\.[^\s@]+`:String.raw`\+?(?:[ \(\)\.\-]*[0-9]){7,15}`;
       const message=$('#entry-message',pane);
       const check=()=>{
          const ok=input.validity.valid;
          input.setAttribute('aria-invalid',String(!ok));
          message.textContent=ok?'Format accepted. No identity was verified. Nothing was sent or saved.':
              email?'Enter an email address with a domain, such as '+example+'.':'Use 7 to 15 digits. Include the country code for international numbers.';
          if(!ok)input.focus();
          else input.value='';
       };
       const reset=()=>{message.textContent='';input.removeAttribute('aria-invalid')};
       $('#entry-example',pane).onclick=()=>{reset();input.value=example;input.focus()};
       input.oninput=reset;
       input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();check()}};
       $('#entry-check',pane).onclick=check;
    }
    if(focus)$('h3',pane).focus();
 }
 for(const b of $$('[data-mode]',root))b.onclick=()=>{
    existing=b.dataset.mode==='return';
    for(const c of $$('[data-mode]',root))c.setAttribute('aria-pressed',String(c===b));
    if(channel)show(false);else choices();
 };
 choices();
}


EV.pages.account=(id,signal)=>{
   main.innerHTML=`<article class="access-page">
      <aside class="access-photo" aria-hidden="true">
        <img src="${EV.photo('waterfall-lake',EV.saver()?320:innerWidth<=700?960:1920)}" alt="">
      </aside>
      <div class="access-copy"><h1>Your account</h1>${access()}</div>
   </article>${EV.footer()}`;
   activate(main,signal);
};
// Keep the visitor's estimate and membership choices in the existing
// DOM. No copying of contact details, no query strings or persistence.
EV.accountStep=record=>`<div class="account-step">
  ${icon('lock',18)}
  <div><b>Account required before purchase</b>
    <p>${record?'Review sign-in options for '+esc(record.legacyId)+'. ':''}Checkout is unavailable.</p></div>
  <button type="button" data-account>Account options ${icon('right',15)}</button>
</div>`;
EV.previewAccount=(record,back)=>{
   const parent=dialog.open?{nodes:Array.from(dialog.childNodes),name:dialog.className,
      top:dialog.scrollTop,focus:document.activeElement}:null;
   const session=new AbortController(),{signal}=session;
   const host=sheet('Your account',access({record,back}),'account-sheet');
   activate(host,signal);
   function restore(){
      if(!parent){dialog.close();return}
      session.abort();
      dialog.replaceChildren(...parent.nodes);
      dialog.className=parent.name;
      if(parent.focus?.isConnected)parent.focus.focus({preventScroll:true});
      dialog.scrollTop=parent.top;
   }
   $('#account-back',host).onclick=restore;
   dialog.addEventListener('close',()=>session.abort(),{once:true,signal});
   if(parent)dialog.addEventListener('cancel',e=>{e.preventDefault();restore()},{signal});
};
})();
