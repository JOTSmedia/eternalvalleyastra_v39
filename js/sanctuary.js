'use strict';
(() => {
const {main,icon,photo,escape:esc}=EV;
const scene=(id,alt='',size=960)=>`<img loading="lazy" decoding="async" src="${photo(id,EV.saver()?320:size)}" alt="${esc(alt)}">`;
const link=(hash,text)=>`<a class="text-link" href="#${hash}">${esc(text)} ${icon('arrow',18)}</a>`;
const money=value=>Number.isFinite(value)?new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:value%1===0?0:2}).format(value):'Price not listed';
const footer=()=>`<footer class="endline">
  <div><a class="brand" href="#home"><img src="assets/mark.svg" width="46" height="44" alt="">Eternal Valley</a>
  <p>A place to remember a beloved pet.</p></div>
  <nav aria-label="Explore"><a href="#map">Valley map</a><a href="#world/rainbow-bridge">3D valley</a><a href="#earth">A place on Earth</a><a href="#film">Watch the film</a></nav>
  <nav aria-label="Remember"><a href="#remember">Remember a pet</a><a href="#memorials">My memorials</a><a href="#catalog">Plots &amp; catalog</a><a href="#catalog/memberships">Memberships</a><a href="#shop">Keepsake shop</a></nav>
  <nav aria-label="Information"><a href="#giving">Giving</a><a href="#giving/guest">Guest donation</a><a href="#giving/ball">Leave a tennis ball</a><a href="#about">About &amp; privacy</a><a href="#about/credits">Credits</a><button type="button" data-settings>Visit preferences</button></nav>
  <small>Local preview · Records stay in this browser. Purchases, public listings and donations are unavailable.</small>
 </footer>`;
function directory(){
 return `<div class="welcome-more">
 <section class="width story-split" id="visit-guide">
   <figure>${scene('rainbow-bridge','An arched bridge over a river in the valley.')}</figure>
   <div class="prose">
    <span class="eyebrow">The memorial book</span>
    <h2>Start with their name.</h2>
    <p>A favorite photograph. The way they greeted you at the door. Keep the little things you remember together in one place.</p>
    <p class="note">Keep a free, private remembrance in this browser and download a copy. You can try a marker and leave a tennis ball in 3D before adding any details.</p>
    <div class="line"><a class="btn" href="#remember">${icon('heart',19)}Remember a pet</a>${link('memorials','My memorials')}</div>
    ${link('visit/central-plaza','Preview a memorial in 3D')}
   </div>
 </section>
 <section class="impact"><div class="width">
    <header><span class="eyebrow">In their memory</span><h2>Give in the name of a pet.</h2>
    <p>See how a donation could help, or leave a tennis ball by the river. Both are open to guests.</p>
    <div class="line"><a class="btn light" href="#giving/guest">${icon('leaf',18)}Plan a donation</a><a class="text-link" href="#giving/ball">Leave a tennis ball ${icon('arrow',17)}</a></div></header>
    <div class="impact-example"><span class="eyebrow">Example · $25 campaign donation</span>
     <p><em>${EV.moneyUS(EV.split('donation',2500).charity)}</em> for charity</p>
     <p>After a modeled ${EV.moneyUS(EV.split('donation',2500).processor)} fee. No money is collected here.</p>
     ${link('giving','See how giving works')}</div>
 </div></section>
 <section class="places-overview"><div class="width">
   <div class="section-heading"><h2>Places to return to</h2>
    <nav aria-label="Routes through the valley">${link('world/valley-overview/tour','3D tour')}${link('world/alpine-spring','River route')}${link('map','Valley map')}</nav>
   </div>
   <div class="scenic-trio">${[['waterfall-lake','Mirror Lake'],['central-plaza','Tree Fountain'],['desert-canyon','Desert Canyon']].map(([id,title])=>`<a href="#world/${id}">${scene(id)}<span>${title}${icon('arrow',24)}</span></a>`).join('')}</div>
   <a class="earth-invitation" href="#earth" aria-labelledby="earth-open earth-invite" aria-describedby="earth-why">
     ${EV.saver()?'':'<img src="assets/world/earth-orbit.webp" loading="lazy" decoding="async" alt="">'}
     <h3 id="earth-invite">A place on Earth</h3>
     <p id="earth-why">Mark their favorite trail, beach or park on the globe. Keep that pin with their story in this browser.</p>
     <span id="earth-open">Explore Earth ${icon('arrow',20)}</span>
   </a>
 </div></section>
 <section class="width home-guide">
   <div><span class="eyebrow">Planning a memorial</span><h2>Find a place in the valley.</h2><p class="note">Compare plot prices and try a design in 3D. A purchase would require a verified account and membership. You can’t check availability, reserve or buy a plot here.</p>
    ${link('visit/garden-deep','Try an underwater garden')}</div>
   <nav aria-label="Catalog and giving">${[
    ['map/central-plaza/plots-meadows','Explore plot districts','Visit the settings linked to the original plot catalog.'],
    ['catalog','Memorial plots','Explore districts, plot sizes and listed prices.'],
    ['catalog/memberships','Memberships','Compare Guardian, Legacy and Eternal.'],
    ['catalog/items','Memorial items','Choose markers, plants and garden furnishings.'],
    ['catalog/gifts','Memorial gifts','Compare gift prices and the share for charity.'],
    ['giving','Giving','See how fees and charity allocations are calculated.']
   ].map(([route,label,copy])=>`<a href="#${route}"><span>${label}<small>${EV.pages[route.split('/')[0]]?copy:'In development'}</small></span>${icon('arrow',23)}</a>`).join('')}</nav>
 </section>
 <section class="home-shop"><div class="width">
    <div>
      <span class="eyebrow">Keepsake shop · Guest preview</span>
      <h2>Made with their name.</h2>
      <p>Choose a frame, a favorite mug or a plush. The catalog allocates ${Math.round(EV.catalog.SPLITS.merch.charity*100)}% of net merchandise proceeds to charity.</p>
      <p class="note">Designs and estimates are free to download. Orders and shipping are unavailable.</p>
      <div class="line"><a href="#shop" class="btn">${icon('bag',18)}Browse keepsakes</a>${link('shop/pair','Pet & owner designs')}</div>
    </div>
    <a href="#shop/print" class="feature-goods" aria-label="Design a framed print">${EV.productArt('pk_print_framed',{option:1,animal:'dog'})}</a>
 </div></section>
 </div>${footer()}`;
}
const subnav=(label,links,active)=>`<nav class="subnav" aria-label="${esc(label)}">${links.map(([key,title])=>`<a href="#${key}" ${key===active?'aria-current="page"':''}>${esc(title)}</a>`).join('')}</nav>`;
function about(id){
 const credits=id==='credits';
 main.innerHTML=`<article class="width reading">
  ${subnav('About',[['about','About & privacy'],['about/credits','Credits']],credits?'about/credits':'about')}
  ${credits?`<h1>Credits</h1>
   <h2>Scenery &amp; sound</h2><p>Valley views and the original 26-scene silent film come from the project’s cinematic reference collection. They are separate from the interactive model. Ocean sound is synthesized in your browser.</p>
   <h2>Maps &amp; terrain</h2><p>The Earth texture is derived from NASA Blue Marble via the three.js examples. <a href="assets/world/earth-license.txt">Read the license</a>. The valley is fictional.</p>
   <p>The valley uses transformed Chamonix elevation samples from Tilezen / Mapzen. Europe terrain was produced using Copernicus data and information funded by the European Union, EU-DEM layers. SRTM and GMTED2010 data courtesy of the U.S. Geological Survey.</p>
   <p>Surface and sky references include scans from ambientCG and Poly Haven, including Ground037, Rock Boulder Dry and Table Mountain 2 (CC0).</p>
   <h2>Typography</h2><p>Cormorant Garamond and Plus Jakarta Sans are bundled under the SIL Open Font License.</p>`:
   `<h1>About Eternal Valley</h1><p class="intro">Eternal Valley is a pet memorial sanctuary inspired by the Rainbow Bridge. You can visit without setting up an account or buying anything.</p>
   <h2>What can I do here?</h2><p>Follow the river in the <a href="#world/alpine-spring">3D prototype</a>, explore the <a href="#map">map</a> or watch the <a href="#film">original silent film</a>. The scenic photographs show the vision for the valley. The interactive landscape is a work in progress.</p>
   <h2>Where are memories kept?</h2><p>Personal remembrances are for this browser profile on this device. Someone using the same profile can see them. Clearing site data, changing browsers or leaving private browsing can make them unavailable. In <a href="#memorials">My memorials</a>, choose Back up book to download your saved entries. Use Restore a copy to bring selected entries into another browser. A downloaded file can include photos, notes and exact Earth coordinates. Keep it private. Unsaved drafts stay in the current tab.</p><p>This local preview does not connect to existing memorials, accounts or ownership records. It does not publish, sync, take payments or send messages. Never enter payment details or account credentials here.</p>
   <h2>Do I need an account?</h2><p>Browse the valley and make a local remembrance without signing in. Plot purchases require a verified account and a membership. The <a href="#account">account preview</a> explains the options. It cannot verify an identity, connect to earlier accounts, send a code or take a payment.</p>
   <h2>What costs money?</h2><p>${EV.pages.catalog?'The <a href="#catalog">catalog</a> lists paid plot and membership options separately from free personal remembrance.':'The catalog of paid plots and memberships is in development.'} A listing is no guarantee of availability. No plots can be reserved here.</p>
   <h2>Can guests leave a gift?</h2><p>You can <a href="#giving/ball">leave a free tennis ball by the river</a> without signing in. This browser remembers one on or off setting. Anyone using this profile can see it and pick it up. A ball saved on an entry in your book is separate and goes into that entry’s backup. Neither version sends a gift to someone else.</p><p>A <a href="#giving/guest">guest donation estimate</a> stays in memory until you clear it, reload or close this tab. Any files you download stay on your device until you remove them.</p>
   <h2>What about the shop?</h2><p>Guests can make a design in the <a href="#shop">keepsake shop</a> and estimate a bag of items. The shop does not read your memorial book. It uses only the text and photos you supply there. Designs and the bag stay in memory in this tab until cleared or reloaded. A design download includes the name and any photo on it. The estimate file includes names and options without photos.</p>
   <p>On a saved remembrance, Preview a keepsake uses the name and any photo shown on that page. Closing the preview discards your changes. Nothing is copied into the shop. Any image you download remains on your device.</p>
   <p>There’s no checkout or order tracking. The matching bandana and T-shirt are design concepts outside the priced catalog.</p>
   <h2>How does giving work?</h2><p>The charity share is calculated after the modeled processing fee. ${EV.pages.giving?'The <a href="#giving">giving guide</a> explains the split.':'The giving guide is in development.'} This preview has no live donation ledger.</p>
   <h2>A quieter visit</h2><p>Sound starts off. You can reduce motion and request smaller images in <button type="button" data-settings>Visit preferences</button>. A device preference for reduced motion is respected automatically.</p>`}
  </article>${footer()}`;
}
main.addEventListener('click',e=>{
 if(e.target.closest('[data-settings]'))EV.settings();
 if(e.target.closest('#more')){
    const area=document.getElementById('visit-guide');
    area.setAttribute('tabindex','-1');area.focus({preventScroll:true});
    area.scrollIntoView({behavior:EV.still()?'instant':'smooth'});
 }
});
EV.pages=EV.pages||{};
EV.pages.about=about;
Object.assign(EV,{scene,link,money,footer,subnav,directory});
})();
