'use strict';
(() => {
const {$,$$,main,catalog:c,scene,icon,link,sheet,money,footer,escape:esc,subnav,dialog}=EV;
const districts=Object.values(c.DISTRICTS);
const area=id=>c.DISTRICTS[id].name;
const count=new Map();
for(const p of EV.plots)count.set(p.legacyId,(count.get(p.legacyId)||0)+1);
const duplicate=p=>count.get(p.legacyId)>1;
const comparable=p=>!duplicate(p)&&Number.isFinite(p.price);
const bookmarks=new Set();
let setting=null;
const eligible=p=>p&&comparable(p)&&p.status==='available';
// Each location is a design choice in the sample garden. It imposes no
// new entitlement or purchase limit on the original catalog.
const groups=[
 ['Marker',['it_headstone_classic','it_headstone_heart','it_obelisk','it_statue_dog','it_statue_cat','it_plaque_bronze']],
 ['Tree or cactus',['it_oak','it_willow','it_cherry','it_cactus']],
 ['Flowers',['it_rosebed','it_wildflow']],
 ['Furnishing',['it_bench','it_fountain']],
 ['Light or chimes',['it_lantern','it_windchime']],
 ['Surround',['it_fence','it_gazebo']]
];
const parts=new Map(c.PLOT_ITEMS.map(i=>[i.id,i]));
const tiers=c.MEMBERSHIPS.map(m=>m.id);
function allowed(item,tier){
 return !!item&&tiers.includes(tier)&&(!item.minTier||tiers.includes(item.minTier)&&tiers.indexOf(tier)>=tiers.indexOf(item.minTier));
}
function selection(ids=[],tier){
 if(!Array.isArray(ids)||ids.length>groups.length)return null;
 const used=new Set();
 const items=[];
 for(const id of ids){
   const item=parts.get(id);
   const key=groups.find(([_,list])=>list.includes(id));
   if(!key||used.has(key)||!allowed(item,tier))return null;
   used.add(key);items.push(item);
 }
 return items;
}
function copyPlan(choice){
 return planIds(lookupPlan(choice));
}
function planIds(found){
 if(!found)return null;
 const result={plot:found.plot.legacyId,member:found.member.id};
 if(found.items.length)result.items=found.items.map(item=>item.id);
 return result;
}
function extras(items){
 return items.reduce((sum,item)=>sum+Math.round(item.price*100),0);
}
EV.gardenCatalog={groups,parts,allowed,selection,extras,yearEstimate};
EV.copyPlan=copyPlan;
// Validate the stored identifiers independently of current stock and price.
// A saved idea is a reference. It never proves eligibility or ownership.
EV.savedIdea=choice=>planIds(readIdea(choice));
function lookupPlan(choice){
 const found=readIdea(choice);
 return eligible(found?.plot)?found:null;
}
function readIdea(choice){
 if(typeof choice?.plot!=='string'||typeof choice?.member!=='string')return null;
 const plot=EV.plots.find(p=>p.legacyId===choice.plot);
 const member=c.MEMBERSHIPS.find(m=>m.id===choice.member);
 if(!plot||!member||plot.size==='estate'&&member.id!=='mem_eternal')return null;
 const items=selection(choice.items,member.id);
 return items?{plot,member,items}:null;
}
function yearEstimate(plot,member){
 const cycles=member.interval==='month'?12:1;
 return Math.round(plot.price*100)+cycles*Math.round(member.price*100);
}
// One charge per catalog line, including each month of a monthly tier.
// Round at the charge boundary, just as in Giving. Never apply a blended
// rate to the total or compute a charity credit against a visitor's book.
function planCosts(plot,member,items=[]){
 const rows=[];
 function line(kind,label,price,count=1){
    const cents=Math.round(price*100);
    rows.push({kind,label,count,...split(kind,cents)});
 }
 if(plot){
    line('plot',area(plot.district)+' · '+plot.legacyId,plot.price);
    line('membership',member.name+' · '+(member.interval==='month'?'Monthly':'Annual'),member.price,member.interval==='month'?12:1);
 }
 for(const item of items)line('item',item.name,item.price);
 const total={gross:0,processor:0,net:0,ops:0,charity:0};
 for(const row of rows)for(const key of Object.keys(total))total[key]+=row.count*row[key];
 return {rows,...total};
}
const feeBasis='Assumes a separate charge for each plot, membership payment and item. Processing is modeled at 2.9% plus 30¢ per charge. Operations rounds down to whole cents, with any remaining cent going to charity.';
function planGiving(costs){
 if(!costs.rows.length)return '';
 return `<div class="plan-giving"><span>Estimated for charity</span><b>${moneyUS(costs.charity)}</b>
    <small>Included in the total. Separate charges assumed.</small></div>`;
}
function combined(costs){
 return `<section class="year-split"><h3>Where the total goes</h3>
   <dl class="amounts">${[['Processing',costs.processor],['Operations',costs.ops],['For charity',costs.charity]].map(([k,v])=>`<div><dt>${k}</dt><dd>${moneyUS(v)}</dd></div>`).join('')}</dl>
   <p class="note">${feeBasis}</p></section>`;
}
function estimateFile(costs){
 // Limit the download to catalog line items. No names from a memorial,
 // notes, photos, location choices, personal data or internal item keys.
 const text=['Eternal Valley · '+(costs.rows[0].kind==='plot'?'First-year plot estimate':'Garden item estimate'),
     'Planning only · USD · Reference prices','',
     ...costs.rows.flatMap(row=>[
        row.label+' · '+row.count+' × '+moneyUS(row.gross)+' = '+moneyUS(row.count*row.gross),
        '  Charity · '+Math.round(c.SPLITS[row.kind].charity*100)+'% of net · '+moneyUS(row.charity*row.count)
     ]),'','Total  '+moneyUS(costs.gross),'Modeled processing  '+moneyUS(costs.processor),
     'Net  '+moneyUS(costs.net),'Operations  '+moneyUS(costs.ops),'Estimated for charity  '+moneyUS(costs.charity),
     '',feeBasis,'',
     costs.rows[0].kind==='plot'?'Plot purchase requires a verified account and membership. Current availability and ownership are unknown.':'Items only. Plot and membership costs are separate. Some items require a particular tier.',
     'No reservation, membership, payment or donation has been made.'].join('\n');
 return text.toUpperCase();
}
function downloadEstimate(costs,status){
 if(!costs.rows.length)return;
 try{EV.saveText(estimateFile(costs),'eternal-valley-estimate.txt');status.textContent='Estimate prepared for download.'}
 catch{status.textContent='Download unavailable. Your estimate is still here.'}
}
function estimateAction(){
 return `<div class="take-estimate"><button type="button" class="text-link" id="save-estimate">${icon('download',17)}Download estimate</button><span class="note" role="status"></span></div>`;
}
Object.assign(EV.gardenCatalog,{planCosts,planGiving,combined,estimateAction,downloadEstimate});

function planSummary(choice){
 const result=readIdea(choice);
 if(!result)return '';
 const {plot:p,member:m,items}=result;
 if(!eligible(p))return `<div class="saved-plan" data-reference><span class="eyebrow">Saved plot idea · Reference only</span>
   <strong>${esc(p.legacyId)}</strong><p>${[m,...items].map(x=>esc(x.name)).join(' · ')}</p>
   <p class="note">${duplicate(p)?'Several records share this ID.':'This record can no longer be used in an estimate.'} The idea stays with this remembrance. It gives no rights to a plot.</p></div>`;
 return `<div class="saved-plan"><span class="eyebrow">Plot idea · Planning only</span>
 <strong>${area(p.district)} · ${p.legacyId} · ${money(p.price)}</strong>
 <p>${m.name} · ${money(m.price)} per ${m.interval}</p>
 <p>Plot plus one year of membership · <b>${moneyUS(yearEstimate(p,m))}</b></p>
 ${items.length?`<p>${items.map(i=>esc(i.name)+' · '+money(i.price)).join('<br>')}</p>
 <p>Including garden items · <b>${moneyUS(yearEstimate(p,m)+extras(items))}</b></p>`:''}
 ${planGiving(planCosts(p,m,items))}
 <p class="note">Reference prices only. No reservation, membership or ownership was created.</p></div>`;
}
function plan(p,refresh,quick=null){
 if(!eligible(p))return;
 const members=c.MEMBERSHIPS.filter(m=>p.size!=='estate'||m.id==='mem_eternal');
 const draft=readIdea(EV.draftPlan()),visiting=EV.planningVisit();
 const owner=EV.planScope();
 const studio=EV.gardenCatalog.fromStudio?.owner===owner?EV.gardenCatalog.fromStudio:null;
 const previous=studio||draft;
 const marker=parts.get(quick?.example);
 const carried=previous?.items||[];
 const oldMarker=carried.find(v=>groups[0][1].includes(v.id));
 const familiar=carried.filter(v=>v!==marker);
 const carry=familiar.length?`<label class="sample-choice"><input type="checkbox" id="carry-garden" checked>
   <span>Keep compatible items from my ${studio?'3D design':visiting?'remembrance':'draft'}
   <small>${familiar.map(v=>esc(v.name)).join(' · ')}</small></span></label>`:'';
 const markerOption=marker?`<label class="sample-choice"><input type="checkbox" id="include-example" ${marker===oldMarker?'checked':''}>
   <span>Include ${esc(marker.name)} · ${money(marker.price)}
   <small id="marker-rule"></small></span></label>`:'';
 const d=sheet('Plan a plot',`<div class="product-detail">
 <div class="product-title"><h3>${area(p.district)} · ${p.legacyId}</h3><strong>${money(p.price)}</strong></div>
 <p>${size(p.size)} plot. ${p.size==='estate'?'Estate plots require Eternal membership.':'Ownership requires a membership.'}</p>
 <label class="field"><span>Membership to compare</span>
 <select id="plan-tier">${members.map(m=>`<option value="${m.id}" ${previous?.member.id===m.id?'selected':''}>${m.name} · ${money(m.price)}/${m.interval}</option>`).join('')}</select></label>
 ${carry}${markerOption}
 <div class="first-year"><div id="estimate" aria-live="polite"></div>${estimateAction()}</div>
 ${EV.accountStep(p)}
 <p class="note">Planning only. We can’t check availability or accept payments. Adding a plot idea to a remembrance doesn’t reserve it or enroll you in a membership.</p>
 <details class="plot-disclosure"><summary>How giving is calculated</summary><div id="year-breakdown"></div><p class="note">The model allocates ${Math.round(c.SPLITS.plot.charity*100)}% of net plot proceeds and ${Math.round(c.SPLITS.membership.charity*100)}% of net membership proceeds to charity. Each split is calculated after processing.</p>
 ${breakdown('plot',p.price)}<div id="membership-split"></div><div id="marker-split"></div></details>
 ${visiting?`<p class="note">You’ll review this idea in the remembrance you just visited.${draft?' It will replace '+esc(draft.plot.legacyId)+' only if you save changes.':' Nothing changes until you save.'}</p>`:draft?`<p class="warning">Adding to your open draft will replace its plot idea, ${draft.plot.legacyId}${studio?' and its items':''}. Saved entries stay unchanged until you save your draft.</p>`:''}
 <div class="line"><button class="btn" id="use-plan">${icon('book',18)}${visiting?'Review in remembrance':EV.hasDraft()?'Add to open draft':'Start a remembrance'}</button>
 <button type="button" class="btn soft" id="design-plan">${icon("cube",18)}Try items in 3D</button>
 <button class="under" id="plan-back">${marker?"Back to sample":quick?"Change plot":"Back to details"}</button></div></div>`,'detail-sheet');
 $('button[data-account]',d).onclick=()=>EV.previewAccount(p,'estimate');
 const tier=$('#plan-tier',d);
 const selected=()=>members.find(m=>m.id===tier.value);
 const include=$('#include-example',d);
 let wantsMarker=!!include?.checked;
 const withMarker=()=>include?.checked&&allowed(marker,tier.value);
 // Switching records must not silently reset a garden. Preview the
 // exact retained items and total before the visitor changes the draft.
 const keep=$('#carry-garden',d);
 function chosenItems(){
    const take=withMarker();
    const garden=keep?.checked?familiar.filter(v=>allowed(v,tier.value)&&(!take||v!==oldMarker)):[];
    return take?[marker,...garden]:garden;
 }
 function ideaForChoice(){
    const items=chosenItems().map(v=>v.id);
    return {plot:p.legacyId,member:tier.value,...(items.length?{items}:{})};
 }
 const status=$('.take-estimate [role="status"]',d);
 $('#save-estimate',d).onclick=()=>downloadEstimate(planCosts(p,selected(),chosenItems()),status);
 function estimate(){
   status.textContent='';
   const m=selected(),units=m.interval==='month'?12:1;
   if(marker){
     const locked=!allowed(marker,m.id);
     if(locked&&document.activeElement===include)tier.focus();
     include.disabled=locked;
     include.checked=wantsMarker&&!locked;
     $('#marker-rule',d).textContent=include.disabled?
        (wantsMarker?'Excluded at this tier. Switch back to include it. ':'')+terms(marker,'item')+'.':'Optional marker from your 3D sample.';
   }
   const kept=chosenItems(),extra=extras(kept);
   const removed=carried.filter(v=>!kept.includes(v));
   const omitted=removed.length?`<p class="warning">Applying this estimate will remove ${removed.map(v=>esc(v.name)).join(', ')} from your ${studio?'3D design':visiting?'remembrance':'draft'}.</p>`:'';
   const summary=kept.length?`<p class="note">Included in this estimate</p><ul class="estimate-items">${kept.map(v=>`<li><span>${esc(v.name)}</span><b>${money(v.price)}</b></li>`).join('')}</ul>`:'';
   const costs=planCosts(p,m,kept),cents=costs.gross;
   $('#year-breakdown',d).innerHTML=combined(costs);
   $('#marker-split',d).innerHTML=kept.map(v=>`<p>${esc(v.name)} · ${Math.round(100*c.SPLITS.item.charity)}% of net to charity</p>${breakdown('item',v.price)}`).join('');
   $('#membership-split',d).innerHTML=`<p>${m.name} · One ${m.interval}</p>${breakdown('membership',m.price)}`;
   $('#estimate',d).innerHTML=`${summary}${omitted}<div class="budget"><span>Plot + one year of membership${kept.length===1&&kept[0]===marker?' + marker':kept.length?' + items':''}</span><strong>${moneyUS(cents)}</strong><small>${money(p.price)} + ${units} × ${money(m.price)}${extra?' + '+moneyUS(extra):''} · USD</small>${planGiving(costs)}</div>`;
 }
 estimate();tier.onchange=estimate;
 if(include)include.onchange=()=>{wantsMarker=include.checked;estimate()};
 if(keep)keep.onchange=estimate;
 $('#plan-back',d).onclick=quick?.back||(()=>plotDetails(p,refresh));
 $('#design-plan',d).onclick=()=>{
   if(!EV.canApplyPlan(owner)){d.close();return}
   const idea=ideaForChoice();
   const origin=quick?.scene||(studio?.setting?EV.place(studio.setting):setting);
   const scene=backgroundFor(p,origin);
   d.close();EV.openGarden(idea,scene?.id);
 };
 $('#use-plan',d).onclick=()=>{
   if(!EV.canApplyPlan(owner)){d.close();return}
   const idea=ideaForChoice();
   if(!lookupPlan(idea))return;
   const origin=quick?.scene||(studio?.setting?EV.place(studio.setting):setting);
   const scene=backgroundFor(p,origin);
   d.close();EV.attachPlan(idea,scene?.id);
 };
}
const tabs=[['catalog','Plots'],['catalog/memberships','Memberships'],['catalog/items','Memorial items'],['catalog/gifts','Gifts'],['catalog/keepsakes','Keepsakes']];
// A visitor can use a display garden as the picture behind a tribute.
 // It conveys no mapping between the scene and a catalog record.
function backgroundFor(p,origin){
 if(origin?.garden&&EV.place(origin.id)===origin)return origin;
 return origin?.districts?.includes(p.district)&&origin.photo?origin:areasFor(p.district).find(s=>s.photo);
}
const areasFor=id=>EV.places.filter(p=>p.districts.includes(id));
const moneyUS=n=>'$'+(n/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const size=s=>s[0].toUpperCase()+s.slice(1);
const options=items=>items.map(([id,label])=>`<option value="${esc(id)}">${esc(label)}</option>`).join('');
function split(kind,gross){
 const rule=c.SPLITS[kind],processor=gross?Math.min(gross,Math.round(gross*c.PROCESSOR.pct)+c.PROCESSOR.flat):0;
 const net=gross-processor,ops=Math.floor(net*rule.ops);
 return {gross,processor,net,ops,charity:net-ops};
}
function breakdown(kind,amount){
 const {processor,net,ops,charity}=split(kind,Math.round(amount*100));
 return `<div class="division"><b>Illustrative split</b><dl class="amounts">${[['Listed amount',Math.round(amount*100)],['Modeled processing',processor],['Net after processing',net],['Charity · '+Math.round(c.SPLITS[kind].charity*100)+'% of net',charity],['Operations',ops]].map(([k,v])=>`<div><dt>${k}</dt><dd>${moneyUS(v)}</dd></div>`).join('')}</dl><p class="note">The catalog assumes 2.9% plus 30¢ for processing. Operations rounds down to whole cents. Charity receives the remainder. No money changes hands.</p></div>`;
}
function heading(title,copy,image){
 return `<header class="market-head"><div><span class="eyebrow">Catalog · Reference only</span><h1>${title}</h1><p>${copy}</p></div>${scene(image)}</header>`;
}
const reference=`<p class="catalog-limit">${icon('info',20)}<span>Prices are in US dollars. This preview can’t confirm inventory, take payments, reserve a plot or change ownership.</span></p>`;
const membershipLink=()=>link('catalog/memberships','Compare memberships');
function inspectLayout(rows,{prior,source,refresh=()=>{},back,pick,fly=false}={}){
 EV.originalLayout({rows,prior,back,pick,area,size,eligible,duplicate,fly,
   inspect:(row,again)=>plotDetails(row,refresh,false,{again,source}),
   plan:(row,again)=>plan(row,refresh,{scene:source,back:again})
 });
}
function plotDetails(p,refresh,backToComparison=false,diagram=null){
 const legacy=duplicate(p);
 const dest=representative(p.district,diagram?.source||setting);
 const landing=dest?districtUrl(p.district,dest,'world'):null;
 const d=sheet(p.legacyId,`<div class="product-detail">
 <span class="eyebrow">${esc(area(p.district))}</span>
 <div class="product-title"><h3>${size(p.size)} plot</h3><strong>${money(p.price)}</strong></div>
 <p>${p.size==='estate'?'Estate plots require the Eternal membership.':'Plot ownership requires a membership.'} Membership is priced separately.</p>
 <p class="note">${p.status==='occupied'?'Marked occupied in the original inventory.':'The original inventory did not mark this entry as occupied.'} Current ownership and availability are unknown.</p>
 ${legacy?'<p class="warning">This ID occurs more than once. The records remain separate and can’t be added to a comparison.</p>':''}
 ${p.price==null?'<p class="warning">This entry has no listed price. No estimate is available.</p>':''}
 <p class="note">Original layout coordinates · X ${p.x} · Y ${p.y} · Z ${p.z}. They do not identify a point in the new 3D valley.</p>
 <div class="plot-travel">
 <button type="button" id="locate-record">${icon('focus',17)} Fly to plot in original layout</button>
 ${dest?`<a href="${landing}" id="visit-district">${icon('cube',17)} Fly to district · ${esc(dest.title)}</a>`:'<span>No 3D scene is linked to this district.</span>'}
 </div>
 ${comparable(p)?`<button class="btn" id="compare-one">${icon('list',18)}${bookmarks.has(p)?'Remove from comparison':'Add to comparison'}</button><p class="error" role="alert"></p>`:''}
 ${eligible(p)?'<button class="btn soft" id="plan-plot">Plan with this plot</button>':''}
 ${eligible(p)?EV.accountStep(p):''}
 ${diagram?'<button type="button" class="under" id="return-layout">Back to original layout</button>':''}
 ${backToComparison?'<button type="button" class="text-link" id="view-group">Return to comparison</button>':''}
 ${Number.isFinite(p.price)?breakdown('plot',p.price):''}
 ${membershipLink()}
 </div>`,'detail-sheet');
 $('#locate-record',d).onclick=()=>inspectLayout(recordsFor(p.district),{prior:p,source:diagram?.source||setting,refresh,fly:true,
   back:row=>plotDetails(row,refresh,backToComparison,diagram)});
 if(dest)$('#visit-district',d).onclick=e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
   e.preventDefault();EV.focusRecord(p);d.close();
   if(location.hash===landing)document.dispatchEvent(new CustomEvent('evrecord',{detail:p}));
   else{EV.plotArrival={hash:landing,row:p};location.hash=landing}
 };
 if(diagram)$('#return-layout',d).onclick=diagram.again;
 if(eligible(p))$('button[data-account]',d).onclick=()=>EV.previewAccount(p,'plot details');
 if(eligible(p))$('#plan-plot',d).onclick=()=>plan(p,refresh,diagram?{scene:diagram.source,back:diagram.again}:null);
 const button=$('#compare-one',d);
 if(button)button.onclick=()=>{
  if(bookmarks.has(p))bookmarks.delete(p);
  else if(bookmarks.size===4){$('.error',d).textContent='Compare up to four listings. Remove one to add this entry.';return}
  else bookmarks.add(p);
  refresh();
  if(diagram)diagram.again();
  else if(backToComparison&&bookmarks.size)compare(refresh);
  else{d.close();($('#compare:enabled')||$('#plot-q'))?.focus()}
 };
 if(backToComparison)$('#view-group').onclick=()=>compare(refresh);
}
function compare(refresh){
 const group=[...bookmarks];
 const d=sheet('Compare plot prices',`<p class="note">Reference prices only. A membership is separate, and current availability is unknown. This list lasts until you reload the page.</p>
  ${group.map((p,i)=>`<button class="compare-entry" data-entry="${i}"><span>${area(p.district)}<small>${p.legacyId} · ${size(p.size)} · ${p.size==='estate'?'Eternal only':'Membership required'}</small>${p.status==='occupied'?'<small>Marked occupied · Excluded from estimates</small>':''}</span><b>${money(p.price)}</b>${icon('right',17)}</button>`).join('')}
  <div class="line">${membershipLink()}<button class="under" id="clear-compare">Clear comparison</button></div>`,'detail-sheet');
 for(const b of $$('[data-entry]',d))EV.inspect.associate(b,group[b.dataset.entry]);
 $$('[data-entry]',d).forEach(b=>b.onclick=()=>plotDetails(group[b.dataset.entry],refresh,true));
 $('#clear-compare').onclick=()=>{bookmarks.clear();d.close();refresh();$('#plot-q').focus()};
}
const chartColor=p=>bookmarks.has(p)?'#ffcf74':'#b2ddd5';
function chart(matches){
 if(!matches.length)return '';
 const low=k=>Math.min(...matches.map(p=>p[k])),high=k=>Math.max(...matches.map(p=>p[k]));
 const x=low('x'),z=low('z'),dx=high('x')-x,dz=high('z')-z;
 const s=Math.min(885/Math.max(30,dx),392/Math.max(30,dz));
 return `<figure class="historic"><figcaption><strong>Original plot layout</strong><span>Hover for details or tap a dot to select it. Double-click or double-tap to fly to it in the original layout. These X and Z positions do not show availability.</span><button type="button" id="open-layout" class="btn light">Rotate the layout</button><span id="chart-choice" role="status"></span></figcaption>
 <svg viewBox="0 0 960 450" role="img" aria-label="Positions for the matching rows. See the list below for keyboard access to every plot.">
 <defs><pattern id="squares" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0 H0 V48" fill="none" stroke="#41605b" stroke-width="0.8"/></pattern></defs>
 <rect width="960" height="450" fill="url(#squares)"/>
 ${matches.map((p,i)=>`<circle data-plot="${i}" cx="${480+s*(p.x-x-dx/2)}" cy="${225+s*(p.z-z-dz/2)}" r="${matches.length>160?4:7}" fill="${chartColor(p)}" stroke="#123331"></circle>`).join('')}</svg>
 <p>These legacy coordinates are separate from the valley map. Some points overlap. Use the list below to inspect any record.</p></figure>`;
}
function plotScene(focus){
 const entry=focus&&representative(focus,setting);
 const view=focus&&(entry?.photo?entry:areasFor(focus).find(s=>s.photo));
 return view?.id||'valley-overview';
}
function plots(district){
 const focus=Object.hasOwn(c.DISTRICTS,district)?district:'';
 const photo=plotScene(focus);
 return `<header class="plot-heading">
    <div class="plot-panorama" data-area="${photo}">${scene(photo)}</div>
    <div><span class="eyebrow">Catalog · Reference only · USD</span><h1>Memorial plots</h1>
    <p>Free memorials need no plot.</p></div>
 </header>
 <nav class="plot-ways" aria-label="Explore plots and gardens">
    <a id="catalog-map" href="#map/valley-overview">${icon('map',19)}<span>District map</span></a>
    <button type="button" aria-haspopup="dialog" id="browse-gardens">${icon('leaf',19)}Sample gardens</button>
    <a href="#design">${icon('cube',19)}Design in 3D</a>
 </nav>
 <p class="catalog-limit plot-limit">${icon('info',19)}<span>Availability unverified. No payments, reservations or ownership changes.</span></p>
 <div class="plot-filters">
 <form class="field" id="plot-search" role="search" aria-label="Memorial plots">
   <label for="plot-q">Plot ID or district</label>
   <div class="search"><input id="plot-q" type="search" enterkeyhint="search" placeholder="ME-001 or Meadows" autocomplete="off">
   <button type="submit" aria-label="Go to search results" aria-controls="rows" aria-describedby="row-count">${icon('search',20)}</button></div>
 </form>
 <label class="field"><span>District</span><select id="district"><option value="">All districts</option>${options(districts.map(d=>[d.key,d.name]))}</select></label>
 <label class="field"><span>Size</span><select id="size"><option value="">All sizes</option>${options(['standard','premium','estate'].map(k=>[k,size(k)]))}</select></label>
 <label class="field"><span>Sort by</span><select id="sort"><option value="original">Original</option><option value="low">Price low</option><option value="high">Price high</option><option value="id">Plot ID</option></select></label>
 </div>
 <div class="estimate-options">
 <label class="estimate-filter"><input type="checkbox" id="for-budget" aria-describedby="estimate-criteria"><span>Show only records I can use for estimates</span></label>
 <details class="estimate-rules"><summary>Which records qualify?</summary>
 <p class="note" id="estimate-criteria">Estimates exclude occupied plots, 32 repeated IDs and three records without prices. The filter can’t check availability.</p></details>
 </div>
 <div class="results-nav"><p id="row-count" role="status"></p><button class="under" id="reset-filter">Clear filters</button>
 <button class="view-toggle" id="layout" aria-expanded="false" aria-controls="original-layout">${icon('map',17)}<span>Original layout</span></button>
 <button class="view-toggle" id="compare" disabled></button></div>
 <div id="district-info"></div><div id="original-layout" hidden></div>
 <div id="rows"></div>
 <div class="results-nav bottom-nav"></div>
 <button type="button" id="edit-search" class="text-link">${icon('search',17)}Back to filters</button>
 <div class="sidenote"><h2>Beyond the valley</h2><p>The ${c.EARTH_PLOT.name} is listed separately at ${money(c.EARTH_PLOT.price)}. Plot ownership requires membership.</p><div class="line">${membershipLink()} ${EV.pages.earth?link('earth','Explore Earth'):''}</div></div>`;
}
function connectPlots(district,signal,entry){
 $('#browse-gardens').onclick=()=>EV.guide(p=>{location.hash='world/'+p.id},{gardens:true});
 const areaField=$('#district'),query=$('#plot-q'),sizeField=$('#size'),sort=$('#sort'),rows=$('#rows');
 if(Object.hasOwn(c.DISTRICTS,district))areaField.value=district;
 let all=[],page=0;
 const estimates=$('#for-budget');
 const per=16;
 function render(){
   const start=page*per,end=Math.min(all.length,start+per),slice=all.slice(start,end);
   $('#row-count').textContent=all.length?`${start+1}–${end} of ${all.length} ${all.length===1?'entry':'entries'}`:'No matching entries';
   const button=$('#compare');
   button.innerHTML=icon('list',17)+'Compare ('+bookmarks.size+')';
   button.disabled=!bookmarks.size;
   const focus=areaField.value;
   const pano=$('.plot-panorama'),photo=plotScene(focus);
   const map=$('#catalog-map'),mapped=!focus||linked.includes(focus);
   map.href=mapped?districtUrl(focus||'meadows',setting):'#map/valley-overview';
   $('span',map).textContent=mapped?'District map':'Valley map';
   if(pano.dataset.area!==photo){
     pano.dataset.area=photo;
     pano.innerHTML=scene(photo);
   }
   $('#district-info').innerHTML=focus?`<div class="connections"><strong>${area(focus)}</strong>${areasFor(focus).map(p=>link('world/'+p.id,p.title+' in 3D')).join('')}</div>`:'';
   const layout=$('#original-layout');
   if(!layout.hidden)showLayout();
   rows.innerHTML=slice.length?`<div class="plot-row titles"><span>Original ID</span><span>District</span><span>Size</span><span>Listed price</span></div>
   ${slice.map((p,i)=>`<button type="button" class="plot-row" data-plot="${start+i}"><strong>${p.legacyId}${p.status==='occupied'?'<small>Marked occupied</small>':''}${duplicate(p)?'<small>Repeated ID</small>':''}${bookmarks.has(p)?'<small>Comparing</small>':''}</strong><span>${area(p.district)}</span><span>${size(p.size)}</span><b>${money(p.price)}</b>${icon('right',17)}</button>`).join('')}`:`<div class="no-match"><h2>No matching records</h2><p>${focus&&!EV.plots.some(p=>p.district===focus)?'This district has no entries in the original plot inventory.':'Check the ID or choose a different filter.'} No availability can be inferred here.</p></div>`;
   for(const b of $$('[data-plot]',rows))EV.inspect.associate(b,all[b.dataset.plot]);
   const bottom=$('.bottom-nav');
   bottom.innerHTML=all.length>per?`<button id="prev" class="btn soft" ${page?'':'disabled'}>${icon('left',17)}Previous</button><span>${page+1} / ${Math.ceil(all.length/per)}</span><button id="next" class="btn soft" ${end===all.length?'disabled':''}>Next ${icon('right',17)}</button>`:'';
   for(const b of $$('button',bottom))b.onclick=()=>{page+=b.id==='prev'?-1:1;render();$('.plot-row[data-plot]').focus({preventScroll:true});rows.scrollIntoView({block:'start'})};
 }
 // Keep ID matching separate from the original values. For example, a
 // search for LA001 must still show both ambiguous LA-001 records.
 const idKey=text=>text.toLowerCase().replace(/[\s_‐‑–—-]/g,'');
 const index=EV.plots.map(p=>({id:idKey(p.legacyId),text:(p.legacyId+' '+p.district+' '+area(p.district)).toLowerCase()}));
 const knownIDs=new Set(index.map(entry=>entry.id));
 function filter(){
   const text=query.value.toLowerCase().trim(),words=text.split(/\s+/);
   const id=idKey(text),exact=knownIDs.has(id);
   all=EV.plots.filter((p,i)=>(!estimates.checked||eligible(p))&&(!areaField.value||p.district===areaField.value)&&(!sizeField.value||sizeField.value===p.size)&&
      (exact?index[i].id===id:words.every(term=>index[i].text.includes(term))));
   if(sort.value==='id')all.sort((a,b)=>a.legacyId.localeCompare(b.legacyId));
   else if(sort.value!=='original')all.sort((a,b)=>a.price==null?Number(b.price!=null):b.price==null?-1:(a.price-b.price)*(sort.value==='high'?-1:1));
   page=0;render();
 }
 query.oninput=filter;
 $('#plot-search').onsubmit=e=>{
    e.preventDefault();
    const first=$('button[data-plot]',rows)||$('.no-match h2',rows);
    if(!first)return;
    if(first.tagName==='H2')first.tabIndex=-1;
    first.focus({preventScroll:true});first.scrollIntoView({block:'center'});
 };
 $('#edit-search').onclick=()=>{query.focus({preventScroll:true});query.scrollIntoView({block:'center'})};
 estimates.onchange=sort.onchange=sizeField.onchange=filter;
 areaField.onchange=()=>{history.replaceState(history.state,'','#catalog'+(areaField.value?'/plots/'+areaField.value:''));filter()};
 $('#reset-filter').onclick=()=>{estimates.checked=false;areaField.value=query.value=sizeField.value='';sort.value='original';history.replaceState(history.state,'','#catalog');filter();query.focus()};
 $('#layout').onclick=e=>{
   const button=e.currentTarget,layout=$('#original-layout');
   layout.hidden=!layout.hidden;button.setAttribute('aria-expanded',String(!layout.hidden));$('span',button).textContent=layout.hidden?'Original layout':'Hide layout';
   if(!layout.hidden){showLayout();if(all.length)layout.scrollIntoView({block:'nearest'})}
 };
 let chartSelection=null,chartEvents=null,chartRows=null;
 signal.addEventListener('abort',()=>chartEvents?.abort(),{once:true});
 function showLayout(){
    const box=$('#original-layout');
    // A comparison changes the fill of a dot, never the layout. Keeping
    // the opener mounted also keeps the native dialog's focus target.
    if(chartRows===all){
       for(const dot of $$('[data-plot]',box))dot.setAttribute('fill',chartColor(all[dot.dataset.plot]));
       return;
    }
    chartRows=all;
    chartEvents?.abort();chartEvents=new AbortController();
    box.innerHTML=chart(all);
    chartSelection=null;
    const svg=$('.historic svg',box);
    if(!svg)return;
    const nodes=$$('[data-plot]',svg);
    function nearest(e){
       const c=svg.getScreenCTM();
       const q=new DOMPoint(e.clientX,e.clientY).matrixTransform(c.inverse());
       let distance=(e.pointerType==='touch'?19:11)/c.a,index=-1;
       nodes.forEach((circle,i)=>{
          const delta=Math.hypot(circle.cx.baseVal.value-q.x,circle.cy.baseVal.value-q.y);
          if(delta<distance){index=i;distance=delta}
       });
       return index;
    }
    EV.inspect.points(svg,e=>{
       const i=nearest(e);
       if(i<0)return;
       const r=nodes[i].getBoundingClientRect();
       return {row:all[i],point:[r.x+r.width*.5,r.y+r.height*.5]};
    },chartEvents.signal);
    EV.world.taps(svg,chartEvents.signal,(u,v,prior,e)=>{
       const index=nearest(e);
       if(index<0)return;
       const hit=all[index];
       chartSelection=hit;
       for(const c of nodes)c.classList.toggle('selected',c===nodes[index]);
       $('#chart-choice',box).textContent=hit.legacyId+' · '+area(hit.district)+' · '+money(hit.price)+' · X '+hit.x+' · Z '+hit.z;
       $('#open-layout',box).textContent='Fly to '+hit.legacyId;
       if(prior===hit)$('#open-layout',box).click();
       return hit;
    });
 }
 $('#compare').onclick=()=>compare(render);
 $('#original-layout').onclick=e=>{
   if(e.target.closest('#open-layout')&&all.length)inspectLayout(all,{source:setting,refresh:render,prior:chartSelection,fly:!!chartSelection});
 };
 main.addEventListener('click',e=>{
   const b=e.target.closest('button[data-plot]');if(!b)return;
   plotDetails(all[+b.dataset.plot],render);
 },{signal});
 const list=entry?.plots;
 if(list){
   query.value=list.query;sizeField.value=list.size;sort.value=list.sort;
   estimates.checked=list.estimates;
   if(list.layout){
      $('#original-layout').hidden=false;
      $('#layout').setAttribute('aria-expanded','true');
      $('#layout span').textContent='Hide layout';
   }
 }
 filter();
 if(list?.page){
   page=Math.min(list.page,Math.max(0,Math.ceil(all.length/per)-1));render();
 }
 if(entry)signal.addEventListener('abort',()=>{
   entry.plots={page,query:query.value,size:sizeField.value,sort:sort.value,
      estimates:estimates.checked,layout:!$('#original-layout').hidden};
 },{once:true});
}
const products={
 items:{records:c.PLOT_ITEMS,title:'Memorial items',copy:'Explore markers, plants and furnishings. Some items require a higher membership tier. Try a design in the sample garden. Purchases are unavailable.',image:'central-plaza',kind:'item'},
 gifts:{records:c.GIFTS,title:'Memorial gifts',copy:'This catalog describes gifts for occupied plots. No gift can be sent here. The charity share is calculated after processing.',image:'waterfall-lake',kind:'gift'},
 keepsakes:{records:c.PHYSICAL_KEEPSAKES,title:'Keepsakes',copy:'Compare keepsakes and try a design in the shop. Ordering and delivery are unavailable.',image:'grand-gate-open',kind:'merch'},
 memberships:{records:c.MEMBERSHIPS,title:'Memberships',copy:'Membership is required to own a plot. You can write a local remembrance for free. These catalog plans are shown for comparison only.',image:'rainbow-bridge',kind:'membership'}
};
const tierName=id=>c.MEMBERSHIPS.find(m=>m.id===id)?.name;
const terms=(p,kind)=>kind==='item'?(p.minTier?('Requires '+tierName(p.minTier)+(p.minTier==='mem_legacy'?' or Eternal':'')):'No additional tier requirement'):kind==='gift'?(p.id==='g_donation'?'100% of net after processing is allocated to charity.':p.note):p.blurb;
const price=p=>money(p.price)+(p.interval?' / '+p.interval:'');
function itemLimits(member){
 const restricted=c.PLOT_ITEMS.filter(item=>!allowed(item,member.id));
 const count=c.PLOT_ITEMS.length-restricted.length;
 const exception=restricted.length===1?` ${esc(restricted[0].name)} requires ${esc(tierName(restricted[0].minTier))}.`:'';
 return `<p class="note">${count} of ${c.PLOT_ITEMS.length} memorial items meet this tier’s requirements.${exception} Items are priced separately.</p>`;
}
function merchandise(key){
 const {title,copy,records,image,kind}=products[key];
 const memberships=key==='memberships';
 return `${heading(title,copy,image)}${reference}
 ${kind==='merch'?`<div class="line shop-entry"><a href="#shop" class="btn">${icon('bag',17)}Keepsake shop</a>${link('shop/pair','Pet & owner designs')}</div>`:''}
 ${memberships?`<div class="plan-grid">${records.map((p,i)=>`<article><h2>${p.name}</h2><strong>${price(p)}</strong><ul>${p.perks.map(perk=>`<li>${esc(perk)}</li>`).join('')}</ul>
 ${itemLimits(p)}
 <button class="text-link" data-product="${i}" aria-label="See cost breakdown for ${esc(p.name)}">See cost breakdown ${icon('arrow',17)}</button></article>`).join('')}</div>
 <div class="sidenote"><h2>What’s separate?</h2><p>Plot prices are listed separately. Estate plots require Eternal. The plan features above describe the catalog, including services unavailable in this local version.</p><div class="line">${link('catalog','Compare plot prices')}${link('remember','Start a free remembrance')}</div></div>`:
 `<label class="search item-search">${icon('search',19)}<input id="product-q" type="search" aria-label="Search ${title.toLowerCase()}" placeholder="Search ${title.toLowerCase()}"></label>
 <p class="note" id="product-total" role="status"></p><div class="product-grid"></div>
 <div class="sidenote"><h2>How much goes to charity?</h2><p>${kind==='gift'?'Ordinary gifts allocate 10% of net to charity. The Shelter Donation gift allocates 100% of net.':Math.round(100*c.SPLITS[kind].charity)+'% of net is allocated to charity.'} Net means the amount left after the modeled processing fee. Choose an item above to see the calculation.</p>${EV.pages.giving?link('giving','How giving works'):''}</div>`}`;
}
function connectProducts(key,signal,entry){
 const {records,kind}=products[key];
 const query=$('#product-q');
 if(query){
   function filter(){
     const term=query.value.trim().toLowerCase();let total=0;
     $('.product-grid').innerHTML=records.map((p,i)=>{
       if(![p.name,p.id,p.cat||p.category||'',terms(p,kind)].join(' ').toLowerCase().includes(term))return '';
       total++;
       return `<button class="product-pick" data-product="${i}">
        <span class="product-name"><span class="eyebrow">${p.cat||p.category||'Gift'}</span><strong>${esc(p.name)}</strong><span class="note">${esc(terms(p,kind))}</span></span>
        <span class="product-cost">${price(p)}${icon('arrow',19)}</span></button>`;
     }).join('');
     $('#product-total').textContent=total?total+(total===1?' listing':' listings'):'No matching items. Try a different name.';
   }
   if(entry){
     query.value=entry.search||'';
     signal.addEventListener('abort',()=>{entry.search=query.value},{once:true});
   }
   query.oninput=filter;filter();
 }
 main.addEventListener('click',e=>{
    const b=e.target.closest('[data-product]');if(!b)return;
    const p=records[+b.dataset.product];
    const rule=p.id==='g_donation'?'giftDonate':kind;
    sheet(p.name,`<div class="product-detail">
     <div class="product-title"><span class="note">${esc(p.cat||p.category||(kind==='membership'?'Membership':'Memorial gift'))}</span><strong>${price(p)}</strong></div>
     <p>${kind==='membership'?'The listed price covers one '+p.interval+' of membership. Plot prices are separate.':esc(terms(p,kind))}</p>
     ${kind==='membership'?itemLimits(p):''}
     ${p.options?`<p><b>Catalog options</b></p><ul>${p.options.map(o=>`<li>${esc(o)}</li>`).join('')}</ul>`:''}
     ${kind==='merch'?`<div class="line">${link('shop/'+EV.productSlug(p.id),'Personalize in the shop')}</div>`:''}
     ${p.id==='g_ball'?`<div class="line">${link('giving/ball','Leave a free, private tennis ball')}</div>`:''}
     ${p.id==='g_donation'?`<div class="line">${link('giving/guest/shelter','Plan a guest donation')}</div>`:''}
     ${breakdown(rule,p.price)}
     <p class="note">Reference only. No subscriptions, purchases or gifts are processed here.</p>
     ${kind==='item'?`<div class="line"><button id="preview-feature" class="btn" type="button">${icon('cube',18)}Try in 3D</button>${membershipLink()}</div>`:''}
     ${EV.pages.giving?link('giving/'+rule+'/'+Math.round(p.price*100),'See the giving calculation'):''}</div>`,'detail-sheet');
    if(kind==='item')$('#preview-feature').onclick=()=>{dialog.close();EV.previewGardenItem(p.id)};
 },{signal});
}
function catalog(key,signal,detail,entry){
 signal.addEventListener('abort',()=>{
    if(location.hash.split('/')[0]!=='#catalog')delete EV.gardenCatalog.fromStudio;
 },{once:true});
 const product=Object.hasOwn(products,key);
 const tab=product?'catalog/'+key:'catalog';
 document.title=(product?products[key].title:'Memorial plots')+' · Eternal Valley';
 main.innerHTML=`<section class="width market">
 ${subnav('Browse catalog',tabs,tab)}
 ${product?merchandise(key):plots(detail)}
 </section>${footer()}`;
 if(product)connectProducts(key,signal,entry);else connectPlots(detail,signal,entry);
}
EV.pages.catalog=catalog;
// The public inventory and the landscape use separate coordinate systems.
// An estimate starts with a source-linked district, then a unique record.
// All published records remain available in the original catalog.
const recordsFor=id=>EV.plots.filter(row=>row.district===id);
function priceRange(rows){
 const prices=rows.map(row=>row.price).filter(Number.isFinite);
 if(!prices.length)return rows.length?'Price not listed':'';
 const low=Math.min(...prices),high=Math.max(...prices);
 return low===high?money(low):money(low)+'–'+money(high);
}
function districtGuide(p,explore=null,showGardens=null){
 const connected=!!p?.districts?.length;
 // The world layout may name a wider area than the original scene
 // catalog. Keep these records browsable, without silently binding them
 // to a landmark, changing estimate eligibility or placing a plot here.
 const plan=p?.plannedDistricts?.filter(key=>inventory.includes(key))||[];
 const context=!connected&&plan.length;
 const names=connected?p.districts:context?plan:inventory;
 const choices=names.filter(id=>recordsFor(id).some(eligible));
 const row=id=>{
   const records=recordsFor(id),count=records.length;
   const label=count?count+' original '+(count===1?'entry':'entries'):'No entries in the inventory';
   return `<a class="menu-item district-row" data-district="${id}" href="#catalog/plots/${id}">
     <span>${esc(area(id))}<small>${label}</small></span>
     <b>${priceRange(records)}</b>${icon('right',17)}</a>`;
 };
 const rows=names.map(row).join('');
 const nearby=connected&&plan.length?`<section class="wider-area"><h3>Also in the valley plan</h3>
   <p class="note">The valley plan also names this district. The plot catalog doesn’t link it to this view.</p>
   <div class="district-options">${plan.map(row).join('')}</div></section>`:'';
 const intro=context?'Valley plan · '+esc(p.title):connected?'Districts linked to '+esc(p.title):p?.site?'No district is linked to '+esc(p.title)+'. Explore other districts below.':'Browse the original inventory by district';
 const local=connected&&choices.length;
 const positions=names.flatMap(recordsFor);
 function reason(){
   const source=names.flatMap(recordsFor);
   if(!source.length)return 'The original inventory lists no plots here.';
   if(source.every(duplicate))return 'Every plot ID here appears more than once in the catalog. You can inspect the records, but a repeated ID can’t identify a plot for an estimate.';
   if(source.every(row=>!Number.isFinite(row.price)))return 'These records have no listed price, so there’s no estimate here.';
   if(source.every(row=>row.status==='occupied'))return 'All entries here were marked occupied. They’re excluded from estimates.';
   return 'None of these records has a unique ID, a price and an unoccupied status together.';
 }
 const hint=context?'The valley plan places this landmark in '+esc(area(names[0]))+'. These records cover the whole district.':
   local?'Choose a district to browse the catalog, or estimate a plot and membership here.':
   connected?reason()+' You can still remember a pet here for free.':'Choose a district to view its original records.';
 const d=sheet('Memorial plots',`<div class="plot-context">
 <p class="eyebrow">${intro}</p>
 <p>${hint}</p>
 ${showGardens?`<button type="button" class="text-link plot-map-link" id="sample-locations">${icon('leaf',18)}Visit sample gardens</button>`:''}
 <div class="district-options">${rows}</div>
 ${context&&representative(names[0])?`<a id="area-plots" class="btn" href="${districtUrl(names[0],null,document.body.dataset.page==='map'?'map':'world')}">Explore ${esc(area(names[0]))} plots ${icon('arrow',17)}</a>`:''}
 ${positions.length?'<button type="button" class="text-link plot-map-link" id="open-layout">Choose by original position</button>':''}
 ${explore?'<button type="button" class="text-link plot-map-link" id="by-setting">Explore plot districts</button>':mapDistricts()}
 <p class="note">Listed prices in USD exclude membership. Counts include occupied plots. Individual locations in 3D and current availability are unverified. There’s no checkout here.</p>
 <div class="line">${local?`<button type="button" class="btn" id="quick-plan">Estimate a plot ${icon('arrow',18)}</button>`:''}
 ${link('catalog','All listings')}${p&&!EV.planningVisit()&&!['edit','remember'].includes(document.body.dataset.page)?link('remember/'+p.id,'Remember a pet here'):''}</div>
 ${nearby}</div>`,'detail-sheet');
 for(const a of $$('a[href^="#catalog"]',d))a.onclick=()=>{setting=p};
 if(showGardens)$('#sample-locations',d).onclick=()=>{d.close();showGardens()};
 if(explore)$('#by-setting',d).onclick=()=>{d.close();explore(p)};
 if(positions.length)$('#open-layout',d).onclick=()=>inspectLayout(positions,{source:p,back:()=>districtGuide(p,explore,showGardens)});
 if(local)$('#quick-plan',d).onclick=()=>picker(p,choices);
}
function picker(p,names,prior=null,pick=null){
 const d=sheet('Choose a plot idea',`<div class="plot-context">
 <p class="eyebrow">${esc(p.title)} · Estimate only</p>
 ${p.garden?'<p>The garden is a display setting. It does not identify the location of any plot.</p>':''}
 <p>Only priced records with a unique ID and no occupied mark are listed here. Availability is unknown.</p>
 <div class="idea-pair">
 <label class="field"><span>District</span><select id="quick-district">${options(names.map(k=>[k,area(k)]))}</select></label>
 <label class="field"><span>Plot size</span><select id="quick-size"></select></label>
 </div>
 <label class="field"><span>Original plot ID and listed price</span><select id="quick-id"></select></label>
 <button type="button" class="text-link plot-map-link" id="choose-position">View original layout</button>
 <p class="note" id="idea-note"  aria-live="polite"></p>
 <div class="line"><button class="btn" id="quick-go" type="button" disabled>${pick?'Use in garden':'Include membership'} ${icon('arrow',18)}</button>
 <button class="under" type="button" id="back-district">Back to districts</button></div>
 </div>`,'detail-sheet');
 const district=$('#quick-district',d),kind=$('#quick-size',d),entries=$('#quick-id',d),go=$('#quick-go',d);
 const rows=()=>recordsFor(district.value).filter(eligible);
 const relevant=()=>rows().filter(q=>q.size===kind.value);
 function sizes(){
   kind.innerHTML=options(['standard','premium','estate'].filter(k=>rows().some(q=>q.size===k)).map(k=>[k,size(k)]));
 }
 function ids(){
    const all=relevant();
    entries.innerHTML=options([['','Choose an ID'],...all.map(q=>[q.legacyId,q.legacyId+' · '+money(q.price)])]);
    $('#idea-note',d).textContent=all.length+' '+(all.length===1?'record':'records')+' · '+priceRange(all)+' · '+(kind.value==='estate'?'Estate plots require Eternal.':'Membership costs extra.');
    go.disabled=true;
 }
 if(prior)district.value=prior.district;
 sizes();
 if(prior)kind.value=prior.size;
 ids();
 if(prior){entries.value=prior.legacyId;go.disabled=!entries.value}
 district.onchange=()=>{sizes();ids()};
 kind.onchange=ids;
 entries.onchange=()=>{go.disabled=!entries.value};
 $('#choose-position',d).onclick=()=>{
    const list=relevant();
    inspectLayout(list,{prior:list.find(q=>q.legacyId===entries.value),source:p,back:row=>picker(p,names,row,pick),pick,fly:!!entries.value});
 };
 if(pick)$('#back-district',d).textContent='Cancel';
 $('#back-district',d).onclick=()=>pick?d.close():districtGuide(p);
 go.onclick=()=>{
   const selected=relevant().find(q=>q.legacyId===entries.value);
   if(selected&&pick){d.close();pick(selected);return}
   if(selected)plan(selected,null,{scene:p,back:()=>picker(p,names,selected)});
 };
}
// District browsing uses the source association between a named place and
// a district. Legacy plot coordinates never enter the 3D projection.
const inventory=districts.map(d=>d.key).filter(k=>recordsFor(k).length);
const linked=inventory.filter(k=>areasFor(k).length);
function representative(key,current){
 const scenes=areasFor(key);
 if(scenes.includes(current))return current;
 return scenes.find(p=>p.id==='central-plaza'||p.id==='rainbow-bridge')||scenes[0];
}
function districtUrl(key,p,mode='map'){
 const s=representative(key,p);
 return s?'#'+mode+'/'+s.id+'/plots-'+key:'#catalog/plots/'+key;
}
function mapDistricts(){
 return `<a class="text-link plot-map-link" href="${districtUrl('meadows')}">${icon('map',18)}Plot district map</a>`;
}
EV.gardenCatalog.pickPlot=pick=>picker({title:'Sample garden'},inventory.filter(k=>recordsFor(k).some(eligible)),null,pick);
EV.gardenCatalog.showPlot=(p,inspect,back)=>{
 if(!p?.garden)return;
 picker(p,inventory.filter(k=>recordsFor(k).some(eligible)),null,record=>{
    inspect({record,venue:p.id,back,estimate:example=>plan(record,null,{scene:p,example,back:()=>dialog.close()})});
 });
};
function directory(active,current,visit){
 const d=sheet('Plot districts',`<p>Choose a setting to explore, then look up plots from its original catalog. Markers identify landmarks only.</p>
 <p class="note">USD prices include occupied records and exclude membership. Availability is unknown.</p>
 <label class="search">${icon('search')}<input type="search" aria-label="Find a district or place" placeholder="Find a district or place" autofocus></label>
 <div id="district-list" class="place-list"></div>`,'places-sheet district-sheet');
 const input=$('input',d);
 const paint=()=>{
   const words=input.value.trim().toLowerCase().split(/\s+/);
   const matches=inventory.filter(key=>words.every(w=>(area(key)+' '+areasFor(key).map(p=>p.title).join(' ')).toLowerCase().includes(w)));
   $('#district-list',d).innerHTML=matches.map(k=>{
     const s=areasFor(k).find(p=>words.some(w=>w&&p.title.toLowerCase().includes(w)))||representative(k,current);
     const thumbnail=s?.photo&&!EV.saver()?`<img loading="lazy" alt="" src="${EV.photo(s.id,320)}">`:icon(s?'map':'list',26);
     const text=`<span>${esc(area(k))}<small>${s?esc(s.title):'Catalog only · no linked place'}</small><small>${priceRange(recordsFor(k))}</small></span>${icon(k===active?'check':'right',18)}`;
     if(!s)return `<a href="#catalog/plots/${k}" data-region="${k}" class="place-choice">${thumbnail}${text}</a>`;
     return `<button type="button" class="place-choice" data-scene="${s.id}" data-region="${k}" ${active===k?'aria-current="true"':''}>${thumbnail}${text}</button>`;
   }).join('')||'<p role="status" class="note">No matching districts. Try a place like Mirror Lake.</p>';
 };
 $('#district-list',d).onclick=e=>{
   const b=e.target.closest('button[data-region]');
   if(!b)return;
   d.close();visit(EV.place(b.dataset.scene),b.dataset.region);
 };
 input.oninput=paint;paint();
}
function districtControls(key,p,is3D,visit,sample){
 const records=recordsFor(key);
 const index=linked.indexOf(key);
 const routes=areasFor(key);
 const canPlan=records.some(eligible);
 const names=priceRange(records);
 const change=n=>{
   const k=linked[(index+n+linked.length)%linked.length];
   visit(representative(k,p),k);
 };
 $('#location-title').textContent=area(key);
 $('#view-type').textContent=(is3D?'3D prototype':'Valley map')+' · '+p.title;
 $('.location-copy').insertAdjacentHTML('beforeend',`<div class="district-cost"><b>${names}</b>${records.some(q=>Number.isFinite(q.price))?' + membership':''} · Availability unknown</div>`);
 $('#location-actions').innerHTML=`<div class="district-step">
  ${EV.circle('left','Previous plot district','id="prev-district"')}
  ${EV.circle('right','Next plot district','id="next-district"')}
  </div>${canPlan?'<button type="button" id="plot-estimate" class="btn light">Estimate</button>':'<button type="button" id="plot-notes" class="btn light">Details</button>'}
  <a href="#catalog/plots/${key}" class="btn ghost" id="list-district">Catalog</a>`;
 $('#prev-district').onclick=()=>change(-1);
 $('#next-district').onclick=()=>change(1);
 $('#list-district').onclick=()=>{setting=p};
 const last=EV.districtInset({
    key,name:area(key),rows:records,is3D,duplicate,eligible,size,
    sample:is3D&&canPlan&&EV.sampleVenue(p,key)?(record,back)=>{
       if(!eligible(record)||record.district!==key)return;
       const venue=EV.sampleVenue(p,key);
       sample({record,venue,back,estimate:example=>plan(record,null,{scene:EV.place(venue),example,back:()=>dialog.close()})});
    }:null,
    plan:(record,back)=>plan(record,null,{scene:p,back}),
    view:(prior,back)=>inspectLayout(records,{prior,back,source:p,fly:true}),
    details:(record,back)=>plotDetails(record,()=>{},false,{again:back,source:p})
 });
 if(canPlan)$('#plot-estimate').onclick=()=>picker(p,[key],eligible(last?.())?last():null);
 else $('#plot-notes').onclick=()=>districtGuide(p);
 if(routes.length>1){
    const switcher=document.createElement('button');
    switcher.className='district-view';
    switcher.type='button';
    switcher.textContent=routes.length+' views';
    switcher.setAttribute('aria-label','Choose a different setting in '+area(key));
    switcher.setAttribute('aria-haspopup','dialog');
    switcher.onclick=()=>{
       const d=sheet(area(key),`<p>These settings share a district. Individual plots have no verified positions here.</p><div class="place-list">${routes.map(s=>`<button type="button" class="place-choice" data-scene="${s.id}">${s.photo&&!EV.saver()?`<img alt="" src="${EV.photo(s.id,320)}">`:icon('map',26)}<span>${esc(s.title)}</span>${icon(s===p?'check':'right',18)}</button>`).join('')}</div>`,'places-sheet');
       $$('[data-scene]',d).forEach(b=>b.onclick=()=>{d.close();visit(EV.place(b.dataset.scene),key)});
    };
    $('#view-type').after(switcher);
 }
}
EV.plotLocations={
 linked,representative,directory,districtControls,
 key(p,hint){return p?.districts.find(k=>linked.includes(k)&&k===hint)||p?.districts.find(k=>linked.includes(k))||''},
 forSite(site){return linked.filter(k=>areasFor(k).some(p=>p.site===site))},
 title:area
};

Object.assign(EV,{split,breakdown,moneyUS,districtGuide,lookupPlan,planSummary});
})();
