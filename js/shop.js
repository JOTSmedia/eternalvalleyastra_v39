'use strict';
// A guest's designs are ephemeral. No shop data goes into a URL, an
// account, the memorial book, Web Storage, or a fulfillment request.
(() => {
 const {main,$,$$,catalog:c,moneyUS,productArt,escape:esc,footer,link,icon,split}=EV;
 const inventory=c.PHYSICAL_KEEPSAKES;
 const line=[
  ['print','pk_print_framed','dog',true],['mug','pk_ceramic_mug','cat',true],
  ['plush','pk_custom_plush','dog',false],['book','pk_hardcover_book','bird',true],
  ['suncatcher','pk_suncatcher','rabbit',false],['crystal','pk_crystal_block','cat',true],
  ['stickers','pk_sticker_pack','dog',true]
 ].map(([key,id,animal,portrait])=>({key,product:inventory.find(p=>p.id===id),animal,portrait}));
 const pair={key:'pair',animal:'dog',portrait:false,concept:true,product:{
   name:'Matching bandana & tee',options:['Evergreen','Natural linen','Midnight blue'],
   blurb:'Try a bandana for a pet and a matching T-shirt for a person. Both use the same color, name and illustration.'
 }};
 const styles={dog:'Dog',cat:'Cat',rabbit:'Rabbit',bird:'Bird',paw:'Paw print'};
 const keepAmount=s=>Math.round(s.product.price*100);
 const examples=Object.freeze({print:{option:1},book:{option:2},mug:{option:1},plush:{option:1},suncatcher:{option:1}});
 const example=s=>({option:0,animal:s.animal,...examples[s.key]});
 const fresh=s=>({...example(s),name:'',quantity:'1',photo:null});
 const share=Math.round(c.SPLITS.merch.charity*100)+'%';
 const keyFor=id=>line.find(s=>s.product.id===id)?.key;
 const quote=n=>split('merch',n);
 const amount=n=>moneyUS(n);
 const size=q=>/^[1-9]\d{0,3}$/.test(q)?Number(q):0;
 const drafts=new Map();
 let bag=[],next=1;
 // Give the calculator only the committed total, never a design or a URL amount.
 EV.bagSubtotal=()=>bag.reduce((n,b)=>n+keepAmount(b.subject)*Number(b.design.quantity),0);
 const units=()=>bag.reduce((n,b)=>n+Number(b.design.quantity),0);
 const topNav=where=>`<nav class="shop-nav" aria-label="Keepsake shop">
    <a href="#shop" ${where==='shop'?'aria-current="page"':''}>Keepsakes</a>
    <a href="#shop/pair" ${where==='pair'?'aria-current="page"':''}>For pets &amp; people</a>
    <a href="#shop/bag" ${where==='bag'?'aria-current="page"':''}>${icon('bag',18)} <span>Bag (<b id="bag-count">${units()}</b>)</span></a>
  </nav>`;
 function show(view,title,body){
    document.title=title+' · Eternal Valley';
    main.innerHTML=`<article class="width shop">${topNav(view)}${body}</article>${footer()}`;
 }
 const itemLink=s=>'#shop/'+s.key;
 const range=s=>s.product.options.length;
 const price=s=>amount(keepAmount(s));
 const art=(s,data)=>s.concept?`<div class="pair-art">${productArt('concept-tee',data)}${productArt('concept-bandana',data)}</div>`:productArt(s.product.id,data);
 function collection(){
    const featured=line[1],design=example(featured);
    const cost=quote(keepAmount(featured));
    show('shop','Keepsake shop',`<header class="shop-opening">
      <div><span class="eyebrow">Keepsake shop · Guests welcome</span>
        <h1>The little things we keep.</h1>
        <p>Put their name on a mug, frame a favorite picture or try a plush inspired by your companion.</p>
        <p class="note">No sign-in needed. You can personalize a preview and download a design. Orders and shipping are unavailable.</p>
        <a class="btn" href="${itemLink(featured)}">Design a mug ${icon('arrow',18)}</a>
      </div>
      <a class="shop-feature" href="${itemLink(featured)}">
        ${art(featured,design)}
        <span>${esc(featured.product.name)}<b>${price(featured)}</b></span>
      </a>
    </header>
    <div class="shop-impact">
      <strong>${share} of net for charity</strong>
      <p>On the ${price(featured)} mug, that’s an estimated ${amount(cost.charity)} after ${amount(cost.processor)} in processing. This preview collects no money.</p>
      ${link('giving/merch/'+cost.gross,'See the split')}
    </div>
    <section class="shop-shelf"><header class="section-heading"><h2>Personal keepsakes</h2>${link('catalog/keepsakes','Catalog details')}</header>
     <div class="shop-grid">
      ${line.map(s=>`<a href="${itemLink(s)}" data-studio="${s.key}">
        <div class="shop-picture">${art(s,example(s))}</div>
        <div class="shop-item-line"><h3>${esc(s.product.name)}</h3><b>${price(s)}</b></div>
        <div class="shop-spec"><span>${s.portrait?'Photo or illustration':'Illustration'} · ${range(s)} ${range(s)===1?'option':'options'}</span>${icon('arrow',20)}</div></a>`).join('')}
       <a class="shop-pair" data-studio="pair" href="#shop/pair">
        <div class="shop-picture">${art(pair,{animal:'paw',option:0})}</div>
        <div><span class="eyebrow">Design concept · Unpriced</span><h3>For pets &amp; people</h3>
        <p>Try matching colors on a pet bandana and a T-shirt. Download both designs together.</p><span class="text-link">Design a pair ${icon('arrow',19)}</span></div></a>
     </div>
    </section>`);
 }
 const fromBlob=(blob,file)=>{
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download=file;
    a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
 };
 // Flatten the original local vector illustration for the customer's
 // optional PNG. Drawings can only contain re-encoded JPEG photo data.
 async function renderPreview(target,subject,choice){
    const width=subject.concept?2:1;
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
    canvas.width=1250*width;canvas.height=1110;
    g.fillStyle='#f8f8f3';g.fillRect(0,0,canvas.width,canvas.height);
    const svgs=[...target.querySelectorAll('svg')];
    if(svgs.length!==width)throw Error('Missing art');
    await Promise.all(svgs.map(async(svg,i)=>{
       const copy=svg.cloneNode(true);
       copy.setAttribute('width','1250');copy.setAttribute('height','1000');
       copy.removeAttribute('style');
       const xml=new XMLSerializer().serializeToString(copy);
       const url=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'}));
       try{
          const img=new Image();
          img.src=url;await img.decode();
          g.drawImage(img,i*1250,0,1250,1000);
       }finally{URL.revokeObjectURL(url)}
    }));
    g.textAlign='center';g.fillStyle='#1d392f';
    g.font='29px Georgia,serif';
    g.fillText(subject.product.name.toUpperCase(),canvas.width/2,1044,canvas.width-70);
    g.font='19px sans-serif';
    g.fillText('ETERNAL VALLEY · '+(subject.concept?'CONCEPT':'ILLUSTRATION')+' · '+subject.product.options[choice].toUpperCase(),canvas.width/2,1081,canvas.width-70);
    return new Promise((resolve,reject)=>canvas.toBlob(v=>v?resolve(v):reject(Error('Encoding')),'image/png'));
 }
 const option=(index,i)=>index===i?'checked':'';
 function designer(subject,signal,row){
   const {product:p,concept,portrait,key}=subject;
   const draftKey=row?'edit-'+row.id:key;
   let design=drafts.get(draftKey)??(row?{...row.design}:fresh(subject));
   drafts.set(draftKey,design);
   const startCost=concept?null:quote(keepAmount(subject));
   const options=p.options;
   const caption=concept?'Concept only · No price or order':'Illustration · Final production details unverified';
   show(key,p.name,`<section class="customize">
    <div class="custom-picture">
     <div class="proof-frame"><div role="img" id="proof"></div>
        <button type="button" id="enlarge" class="circle" aria-label="Enlarge design" aria-haspopup="dialog">${icon('full',20)}</button>
     </div>
     <p class="note">${caption}</p>
    </div>
    <form class="studio-copy" id="personalize" autocomplete="off" novalidate>
      <header><span class="eyebrow">${concept?'Unpriced concept':row?'Edit bag item':'Guest design'}</span>
       <h1>${esc(p.name)}</h1>
       ${concept?'':`<div class="unit-price"><strong>${price(subject)}</strong><span>${amount(startCost.charity)} for charity in a single-item estimate</span></div>`}
       <p>${esc(p.blurb)}</p>
       ${key==='crystal'?'<p class="note">The listing calls this glass and describes acrylic. The material needs confirmation.</p>':''}
      </header>
      <fieldset class="design-choice">
       <legend>${concept?'Color':'Catalog option'}</legend>
       ${options.map((o,i)=>`<label><input type="radio" name="choice" value="${i}" ${option(design.option,i)}><span>${esc(o)}</span></label>`).join('')}
      </fieldset>
      <label class="field"><span>Pet’s name · Optional</span><input id="design-name" autocomplete="off" placeholder="Add a name" value="${esc(design.name)}" maxlength="24"></label>
      <fieldset class="design-choice marks">
       <legend>Choose an illustration</legend>
       ${Object.entries(styles).map(([id,title])=>`<label><input type="radio" name="animal" value="${id}" ${option(design.animal,id)}><span>${title}</span></label>`).join('')}
      </fieldset>
      ${portrait?`<div class="photo-action">
        <label class="btn soft">${icon('camera',18)}<span id="design-upload">Add a photo</span>
         <input id="design-file" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="file-help">
        </label>
        <button type="button" id="unphoto" class="under" hidden>Remove photo</button>
        <span class="note" id="file-help">JPEG, PNG or WebP up to 12 MB. Cropped to a square on this device.</span>
      </div>`:''}
      <button type="button" class="preview-again" aria-haspopup="dialog"><span id="miniature" aria-hidden="true"></span>View design ${icon('full',18)}</button>
      <p id="proof-status" class="note" role="status"></p><p id="proof-error" role="alert" class="error"></p>
      ${!concept?`<div class="bag-actions">
       <label class="field"><span>Quantity</span><input id="studio-qty" inputmode="numeric" type="text" value="${esc(design.quantity)}" aria-describedby="quantity-warning"></label>
       <button class="btn" id="estimate-add">${icon('bag',18)}${row?'Update bag':'Add to bag'}</button>
       <div id="quantity-warning" class="error" role="alert"></div>
      </div>`:''}
      <div class="line copy-actions">
       <button class="text-link" type="button" id="design-download">${icon('download',17)}Download ${concept?'the pair':'design'} (PNG)</button>
       <button type="button" class="under" id="reset-design">Reset design</button>
      </div>
      <p class="note" id="save-message" role="status"></p>
      <p class="privacy-copy">${concept?'These two ideas are outside the catalog. They cannot be added to a bag.':'The bag is for estimates only. No checkout, payment or fulfillment.'} Your designs stay in this tab until cleared or reloaded. Downloaded images include any name or photo you add.</p>
      <div class="line">${link('shop','All keepsakes')}${row?'<a href="#shop/bag" id="cancel-edit" class="text-link">Cancel edit</a>':''}</div>
    </form></section>`);
   const proof=$('#proof'),status=$('#proof-status'),error=$('#proof-error');
   const form=$('#personalize'),name=$('#design-name'),file=$('#design-file');
   const save=$('#design-download'),enlarge=$('#enlarge'),message=$('#save-message');
   const quantity=$('#studio-qty'),add=$('#estimate-add');
   let tick=0,inFlight=false;
   const mq=matchMedia('(max-width:720px)');
   const draw=()=>{
      proof.innerHTML=art(subject,design);
      if(mq.matches)$('#miniature').innerHTML=art(subject,design);
      proof.setAttribute('aria-label',[p.name,options[design.option],design.photo?'Custom photo':styles[design.animal],design.name].filter(Boolean).join(', '));
      if(file){
         $('#unphoto').hidden=!design.photo;
         $('#design-upload').textContent=design.photo?'Change photo':'Add a photo';
         $('.marks').hidden=!!design.photo;
      }
      message.textContent='';
   };
   mq.addEventListener('change',draw,{signal});
   function busy(on){
      inFlight=on;save.disabled=on;enlarge.disabled=on;$('.preview-again').disabled=on;
      if(add)add.disabled=on;
   }
   for(const el of $$('input[type=radio]',form))el.onchange=()=>{
      if(!el.checked)return;
      if(el.name==='choice')design.option=Number(el.value);else design.animal=el.value;
      draw();
   };
   name.oninput=()=>{design.name=name.value;draw()};
   $('.preview-again').onclick=enlarge.onclick=()=>{
      EV.sheet('Design preview',`<figure class="enlarged-print"><div role="img" aria-label="${esc(proof.getAttribute('aria-label'))}">${art(subject,design)}</div>
        <figcaption>${esc(p.name)} · ${esc(options[design.option])} · ${caption}</figcaption></figure>`,'large-proof');
   };
   if(file){
     file.onchange=async()=>{
       const selected=file.files[0];if(!selected)return;
       const id=++tick;
       file.value='';busy(true);error.textContent='';status.textContent='Preparing your photo…';
       try{
         const image=await EV.memory.photo(selected,640);
         if(id!==tick||signal.aborted)return;
         design.photo=image;draw();
         status.textContent='Your photo is on this design. Remove it to show an illustration.';
       }catch{
         if(id===tick&&!signal.aborted){status.textContent='';error.textContent='Choose a readable JPEG, PNG or WebP up to 12 MB.'}
       }finally{if(!signal.aborted&&id===tick)busy(false)}
     };
     $('#unphoto').onclick=()=>{
        tick++;busy(false);design.photo=null;error.textContent='';draw();
        status.textContent='Photo removed.';file.focus();
     };
   }
   save.onclick=async()=>{
      if(inFlight)return;
      const id=++tick;
      error.textContent='';message.textContent='Preparing download…';busy(true);
      try{
         const png=await renderPreview(proof,subject,design.option);
         if(signal.aborted||id!==tick)return;
         fromBlob(png,'eternal-valley-'+key+'-design.png');
         message.textContent='Design prepared for download.';
      }catch{
         if(!signal.aborted&&id===tick)message.textContent='This browser couldn’t create a PNG. Your design is still here.';
      }finally{if(!signal.aborted&&id===tick)busy(false)}
   };
   $('#reset-design').onclick=()=>{
      tick++;busy(false);design=fresh(subject);drafts.set(draftKey,design);
      name.value='';form.elements.choice.value=String(design.option);
      form.elements.animal.value=design.animal;
      if(quantity){quantity.value='1';quantity.oninput()}
      error.textContent='';status.textContent='Design reset.';draw();
   };
   if(row)$('#cancel-edit').onclick=()=>drafts.delete(draftKey);
   if(quantity)quantity.oninput=()=>{
      design.quantity=quantity.value;
      quantity.removeAttribute('aria-invalid');$('#quantity-warning').textContent='';
   };
   form.onsubmit=e=>{
      e.preventDefault();
      if(concept||inFlight)return;
      if(!size(design.quantity)){
        $('#quantity-warning').textContent='For this estimate, use a whole number from 1 to 9,999.';
        quantity.setAttribute('aria-invalid','true');quantity.focus();return;
      }
      const saved={...design,name:design.name.trim()};
      if(row)row.design=saved;else bag.push({id:next++,subject,design:saved});
      drafts.delete(draftKey);location.hash='shop/bag';
      EV.notify(row?'Bag updated.':'Added to your estimate.');
   };
   draw();
 }

 function basket(signal){
   const pending=new Set(bag.filter(({id,design})=>{
     const draft=drafts.get('edit-'+id);
     return draft&&Object.keys(design).some(k=>draft[k]!==design[k]);
   }).map(b=>b.id));
   const rows=bag.map(b=>{
      const {id,subject:s,design:d}=b;
      const p=s.product,info=[p.options[d.option],d.photo?'Custom photo':styles[d.animal],d.name].filter(Boolean);
      return `<li data-bag-item="${id}">
        <div class="bag-thumb">${art(s,d)}</div>
        <div class="bag-copy">
         <h2>${esc(p.name)}</h2>
         <p>${info.map(esc).join(' · ')}</p>
         <p>${d.quantity} × ${price(s)}</p>
         ${pending.has(id)?'<p class="pending-edit"><b>Changes pending.</b> Edit this item and choose Update bag to include them.</p>':''}
         <div class="line">
           <a href="${itemLink(s)}/edit-${id}" class="under" aria-label="Edit ${esc(p.name)}">Edit</a>
           <button type="button" class="under" data-bag-remove="${id}" aria-label="Remove ${esc(p.name)}">Remove</button>
         </div>
        </div>
        <strong>${amount(keepAmount(s)*Number(d.quantity))}</strong>
      </li>`;
   });
   const cost=quote(EV.bagSubtotal());
   const entries=[['Items',cost.gross],['Estimated fee',cost.processor],['Net',cost.net],['Operations',cost.ops]];
   const review=`<section class="bag-review" aria-label="Estimate for all items">
     <span class="eyebrow">Estimated subtotal</span>
     <strong>${amount(cost.gross)}</strong>
     <dl class="amounts">${entries.slice(1).map(([text,amt])=>`<div><dt>${text}</dt><dd>${amount(amt)}</dd></div>`).join('')}
       <div class="bag-charity"><dt>For charity · ${share} of net</dt><dd>${amount(cost.charity)}</dd></div>
     </dl>
     <p class="note">One payment modeled at 2.9% plus 30¢. Operations round down to cents and charity gets the remainder. Taxes and shipping are excluded.</p>
     ${link('giving/merch/bag','Review the giving calculation')}
     ${pending.size?'<p class="note pending-edit" id="bag-pending">Pending edits are excluded from this estimate and download.</p>':''}
     <button class="btn light" type="button" id="bag-download"${pending.size?' aria-describedby="bag-pending"':''}>${icon('download',18)}Download estimate</button>
     <p class="note">Includes names you added, without photos. No order is placed.</p><p class="note" id="bag-response" role="status"></p>
    </section>`;
   show('bag','Guest bag',`<header class="bag-head">
     <span class="eyebrow">Guest · This tab only</span>
     <h1>${rows.length?'Your bag':'Your bag is empty'}</h1>
     <p>${rows.length?'Review your designs or download an estimate. This preview cannot charge you, send money or place an order.':'Choose a keepsake to try a design and estimate the cost.'}</p>
    </header>
    ${rows.length?`<div class="bag-layout"><ul class="bag-list">${rows.join('')}</ul>${review}</div>`:''}
    <div class="line bag-finish"><a class="btn" href="#shop">${rows.length?'Continue browsing':'Browse keepsakes'}</a>
       ${link('giving/guest','Plan a guest donation')}
       ${rows.length||drafts.size?'<button class="under" id="clear-shop">Clear bag &amp; designs</button>':''}
    </div>
    <p class="note">The bag and any designs in progress disappear when you reload or close this tab. Files you downloaded stay on your device.</p>`);
   if(rows.length){
      $('#bag-download').onclick=()=>{
        const text=['ETERNAL VALLEY · KEEPSAKE ESTIMATE IN USD',
          'For planning only. No order, charge or charity transfer.', '',
          ...(pending.size?['Pending edits are excluded.','']:[]),
          ...bag.flatMap(({subject:s,design:d})=>[
            s.product.name+' · '+s.product.options[d.option],
            [d.photo?'Private photo omitted':styles[d.animal],d.name].filter(Boolean).join(' · '),
            d.quantity+' × '+price(s)+' = '+amount(keepAmount(s)*Number(d.quantity)),''
          ]),
          ...entries.map(([label,value])=>label+'  '+amount(value)),
          'Charity ('+share+' of net)  '+amount(cost.charity),'',
          'Single illustrative processing fee of 2.9% plus 30 cents.',
          'Operations round down to cents. Charity gets the remainder.',
          'Shipping and taxes are excluded. No recipient has been verified.'].join('\n');
        try{EV.saveText(text,'eternal-valley-keepsake-estimate.txt');$('#bag-response').textContent='Estimate prepared for download.'}
        catch{$('#bag-response').textContent='Couldn’t create a download. Your estimate is still here.'}
      };
      for(const [i,button] of $$('[data-bag-remove]').entries())button.onclick=()=>{
         const [deleted]=bag.splice(i,1);
         drafts.delete('edit-'+deleted.id);
         basket(signal);
         const available=$$('[data-bag-remove]');
         (available[Math.min(i,available.length-1)]||$('.bag-finish .btn')).focus();
         EV.notify('Removed from your estimate.');
      };
   }
   const clear=$('#clear-shop');
   if(clear)clear.onclick=()=>{
      const dialog=EV.sheet('Clear the shop?',`<p>This removes every item, name, photo and design in this tab’s shop. Your memorial book and downloaded files stay as they are.</p>
         <div class="line"><button class="btn" type="button" data-close autofocus>Keep designs</button>
         <button id="confirm-clear-shop" class="under danger" type="button">Clear everything in the shop</button></div>`);
      $('#confirm-clear-shop',dialog).onclick=()=>{
         dialog.close();bag=[];drafts.clear();basket(signal);
         $('.bag-finish .btn').focus();
         EV.notify('Bag and designs cleared.');
      };
   };
 }
 function shop(id,signal,edit){
   if(!id)return collection();
   if(id==='bag')return basket(signal);
   const subject=id==='pair'?pair:line.find(s=>s.key===id);
   if(!subject){location.replace('#shop');return}
   const row=edit&&bag.find(b=>b.subject===subject&&edit==='edit-'+b.id);
   if(edit&&!row){location.replace('#shop/bag');return}
   designer(subject,signal,row);
 }
 EV.pages.shop=shop;
 EV.productSlug=keyFor;
})();
