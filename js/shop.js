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
 const pair={key:'pair',animal:'dog',portrait:true,concept:true,product:{
   name:'Matching bandana & tee',options:['Evergreen','Natural linen','Midnight blue'],
   blurb:'Try a bandana for a pet and a matching T-shirt for a person. Choose a color and add their name and a favorite photo or illustration to both.'
 }};
 const styles={dog:'Dog',cat:'Cat',rabbit:'Rabbit',bird:'Bird',paw:'Paw print'};
 const keepAmount=s=>Math.round(s.product.price*100);
 const examples=Object.freeze({print:{option:1},book:{option:2},mug:{option:1},plush:{option:1},suncatcher:{option:1}});
 const example=s=>({option:0,animal:s.animal,...examples[s.key]});
 const fresh=s=>({...example(s),name:'',quantity:'1',photo:null,source:null,crop:null});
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
        <p>Put a favorite photo or illustration on a pet bandana and a T-shirt. Download both designs together.</p><span class="text-link">Design a pair ${icon('arrow',19)}</span></div></a>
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
 // A re-encoded source stays in the tab so a visitor can change the
 // crop without reselecting the file. Only the square appears in the SVG.
 const centered=()=>({x:.5,y:.5,z:1});
 const sameCrop=(a,b)=>a===b||!!(a&&b&&['x','y','z'].every(k=>Math.abs(a[k]-b[k])<1e-8));
 async function decoded(data){
    const photo=new Image();
    photo.src=data;
    await photo.decode();
    return photo;
 }
 function windowFor(photo,point){
    const {naturalWidth:w,naturalHeight:h}=photo;
    const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
    point.z=clamp(point.z,1,4);
    const side=Math.min(w,h)/point.z;
    const x=clamp(w*point.x-side/2,0,w-side);
    const y=clamp(h*point.y-side/2,0,h-side);
    point.x=(x+side/2)/w;point.y=(y+side/2)/h;
    return {x,y,w,h,side};
 }
 function project(canvas,photo,box){
    const ctx=canvas.getContext('2d',{alpha:false});
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(photo,box.x,box.y,box.side,box.side,0,0,canvas.width,canvas.height);
 }
 function square(photo,point){
    const box=windowFor(photo,point);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=Math.min(768,Math.max(1,Math.round(box.side)));
    project(canvas,photo,box);
    const data=canvas.toDataURL('image/jpeg',.935);
    if(!data.startsWith('data:image/jpeg;base64,'))throw Error('Encoding');
    return data;
 }
 // This proof belongs to one open dialog. It shares the shop's illustration,
 // prices and PNG renderer, but never touches the shop drafts or bag.
 EV.keepsakeProof=async({name,portrait},signal)=>{
    const list=[...line.filter(s=>s.portrait),pair];
    const labels={print:'Framed print',mug:'Ceramic mug',book:'Book cover',crystal:'Crystal block',stickers:'Stickers',pair:'Bandana & tee'};
    const d=EV.sheet('Keepsake preview',`<div class="memory-proof">
      <figure>
       <div id="keepsake-art" role="img" tabindex="-1"></div>
       <label id="keepsake-frame" hidden><span></span>
        <input type="range" min="0" max="100" step="1" value="50" id="keepsake-pan"></label>
       <figcaption><strong id="keepsake-caption"></strong>
       <span id="keepsake-price" role="status"></span></figcaption>
      </figure>
      <div class="keepsake-controls">
       <label class="field"><span>Keepsake</span>
        <select id="keepsake-item">${list.map(s=>`<option value="${s.key}">${esc(labels[s.key])}</option>`).join('')}</select></label>
       <label class="field"><span id="keepsake-style">Finish</span><select id="keepsake-choice"></select></label>
       <label class="field"><span>Name on design</span>
        <input autocomplete="off" id="keepsake-name" maxlength="80" spellcheck="false" placeholder="Leave blank to omit"></label>
       <div id="keepsake-portrait" hidden>
        <label class="card-toggle"><input type="checkbox" id="keepsake-photo" checked>Use saved photo</label>
       </div>
       <p class="error" id="keepsake-warning" role="alert"></p>
       <p class="note">The PNG includes the name and image shown. Closing discards changes. Your book and bag stay as they are.</p>
       <button class="btn" id="keepsake-save" type="button">${icon('download',17)}Download design (PNG)</button>
       <p class="note" id="keepsake-state" role="status"></p>
       <div class="keepsake-return"><button type="button" class="under" id="keepsake-show">View design</button><button type="button" class="under" data-close>Close</button></div>
      </div>
    </div>`,'private-keepsake');
    const proof=$('#keepsake-art',d),selector=$('#keepsake-item',d),choice=$('#keepsake-choice',d);
    const field=$('#keepsake-name',d),toggle=$('#keepsake-photo',d),pan=$('#keepsake-pan',d);
    const framing=$('#keepsake-frame',d),save=$('#keepsake-save',d),status=$('#keepsake-state',d);
    const warning=$('#keepsake-warning',d);
    // Closing, changing routes, or replacing the sheet invalidates work in flight.
    const open=()=>!signal.aborted&&d.open&&proof.isConnected;
    let photo=null,serial=0,preview=null,subject,loading=!!portrait;
    field.value=name;
    const paint=()=>{
       const data={animal:'paw',photo:toggle.checked?preview:null,name:field.value.trim(),option:choice.selectedIndex};
       proof.innerHTML=art(subject,data);
       proof.setAttribute('aria-label',[subject.product.name,choice.value,data.photo?'Saved photo':'Paw print',data.name].filter(Boolean).join(', '));
       framing.hidden=!photo||!toggle.checked||photo.naturalWidth===photo.naturalHeight;
       status.textContent=loading?'Preparing photo…':'';serial++;
       save.disabled=loading;
       save.removeAttribute('aria-disabled');
    };
    const select=()=>{
       subject=list[selector.selectedIndex];
       const {product,concept,key}=subject;
       choice.replaceChildren(...product.options.map(label=>new Option(label,label)));
       choice.selectedIndex=example(subject).option;
       choice.disabled=product.options.length===1;
       $('#keepsake-style',d).textContent=concept?'Color':'Catalog option';
       $('#keepsake-caption',d).textContent=product.name;
       $('#keepsake-price',d).textContent=concept?'Unpriced concept · No orders':
         `${price(subject)} · ${amount(quote(keepAmount(subject)).charity)} for charity in a single-item estimate. No orders.`+
         (key==='crystal'?' Glass or acrylic needs confirmation.':'');
       paint();
    };
    const crop=()=>{
       try{
          const w=photo.naturalWidth,h=photo.naturalHeight,f=pan.valueAsNumber/100;
          const offset=(f-.5)*(1-Math.min(w,h)/Math.max(w,h));
          preview=square(photo,{x:w>h ? .5+offset : .5,y:h>w ? .5+offset : .5,z:1});
          paint();
       }catch{fallback()}
    };
    const fallback=()=>{
       photo=null;preview=null;loading=false;
       $('#keepsake-portrait',d).hidden=true;
       warning.textContent='The photo couldn’t open. The design uses a paw print.';
       paint();
    };
    selector.onchange=select;
    choice.onchange=field.oninput=toggle.onchange=paint;
    pan.oninput=crop;
    $('#keepsake-show',d).onclick=()=>{proof.focus({preventScroll:true});d.scrollTop=0};
    save.onclick=async()=>{
       if(!open()||save.hasAttribute('aria-disabled'))return;
       const step=++serial;
       save.setAttribute('aria-disabled','true');
       status.textContent='Preparing image…';
       try{
          const png=await renderPreview(proof,subject,choice.selectedIndex);
          if(!open()||step!==serial)return;
          fromBlob(png,'eternal-valley-'+subject.key+'-design.png');
          status.textContent='Design prepared for download.';
       }catch{
          if(open()&&step===serial)status.textContent='The PNG couldn’t be created. Try again.';
       }finally{if(open()&&step===serial)save.removeAttribute('aria-disabled')}
    };
    select();
    if(!portrait)return;
    if(!EV.artPhoto(portrait)){fallback();return}
    try{
       const image=await decoded(portrait);
       if(!open())return;
       photo=image;loading=false;
       $('#keepsake-portrait',d).hidden=false;
       $('span',framing).textContent=photo.naturalWidth>photo.naturalHeight?'Crop · Left to right':'Crop · Top to bottom';
       crop();
    }catch{if(open())fallback()}
 };
 function adjust(photo,previous,key,commit){
    const round=['mug','book','pair'].includes(key);
    const note=key==='pair'?'One crop for both pieces.':key==='stickers'?'Check each sticker in the design.':'Changes affect this design only.';
    const slider=(axis,title,min=0,max=100)=>`<label><span>${title} <b id="read-${axis}"></b></span>
      <input type="range" min="${min}" max="${max}" step="1" id="crop-${axis}" aria-label="${title}"></label>`;
    const d=EV.sheet('Frame photo',`<div class="photo-crop">
       <div class="crop-mask${round?' round':''}">
        <canvas id="crop-picture" width="640" height="640" role="group" autofocus tabindex="0"
          aria-label="Photo position" aria-describedby="crop-help crop-coordinates"></canvas>
       </div>
       <div class="crop-options">
        <p class="note" id="crop-help"><span>${note} </span>Drag or use the arrows to move. Pinch or use + and − to zoom.</p>
        ${slider('z','Zoom',100,400)}
        ${slider('x','Horizontal')}
        ${slider('y','Vertical')}
        <span class="sr" id="crop-coordinates" role="status"></span>
        <button class="under" id="crop-reset" type="button">Reset framing</button>
       </div>
       <p role="alert" id="crop-error" class="error"></p>
       <div class="line"><button class="btn" id="crop-apply" type="button">Use this crop</button>
        <button class="under" type="button" data-close>Cancel</button></div>
    </div>`,'frame-photo');
    const canvas=$('#crop-picture',d),coords=$('#crop-coordinates',d);
    const pos={...previous},touches=new Map();
    let box,anchor=null;
    const names=['z','x','y'];
    const controls=names.map(k=>[$('#crop-'+k,d),$('#read-'+k,d),k]);
    function paint(announce=true){
       box=windowFor(photo,pos);
       project(canvas,photo,box);
       for(const [field,label,k] of controls){
          const size=k==='x'?box.w:box.h,shift=size-box.side;
          const zoom=k==='z',fixed=!zoom&&shift<.0001;
          const value=zoom?pos.z:fixed?.5:box[k]/shift;
          const text=fixed?'Centered':Math.round(100*value)+'%';
          field.value=Math.round(value*100);
          field.disabled=fixed;
          field.setAttribute('aria-valuetext',text);
          label.textContent=text;
       }
       if(announce)coords.textContent=`Zoom ${Math.round(100*pos.z)}%, center ${Math.round(100*pos.x)}% from left and ${Math.round(100*pos.y)}% from top.`;
    }
    for(const [input,,k] of controls)input.oninput=()=>{
       const val=input.valueAsNumber*.01;
       const size=k==='x'?box.w:box.h;
       pos[k]=k==='z'?val:((size-box.side)*val+box.side*.5)/size;
       paint(false);
    };
    const reset=()=>{Object.assign(pos,centered());paint()};
    $('#crop-reset',d).onclick=reset;
    canvas.onkeydown=e=>{
       if(e.ctrlKey||e.metaKey||e.altKey)return;
       const delta=box.side*(e.shiftKey?.128:.038);
       const direction={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
       if(direction){
          pos.x+=direction[0]*delta/box.w;
          pos.y+=direction[1]*delta/box.h;
       }else if(e.key==='+'||e.key==='=')pos.z+=.1;
       else if(e.key==='-')pos.z-=.1;
       else if(e.key==='0'||e.key.toLowerCase()==='r')Object.assign(pos,centered());
       else return;
       e.preventDefault();paint();
    };
    const contact=e=>({x:e.clientX,y:e.clientY});
    function pair(){
       const [a,b=a]=touches.values(),r=canvas.getBoundingClientRect();
       return {x:((a.x+b.x)*.5-r.x)/r.width-.5,y:((a.y+b.y)*.5-r.y)/r.height-.5,
          size:Math.max(8,Math.hypot(a.x-b.x,a.y-b.y))};
    }
    function start(){
       if(!touches.size){anchor=null;return}
       const p=pair();
       anchor={zoom:pos.z,span:p.size,x:box.w*pos.x+box.side*p.x,y:box.h*pos.y+box.side*p.y};
    }
    canvas.onpointerdown=e=>{
       if(e.button!==0||touches.size>=2)return;
       touches.set(e.pointerId,contact(e));canvas.setPointerCapture(e.pointerId);start();
    };
    canvas.onpointermove=e=>{
       if(!touches.has(e.pointerId))return;
       touches.set(e.pointerId,contact(e));
       const p=pair();
       pos.z=anchor.zoom*p.size/anchor.span;
       const {w,h,side}=windowFor(photo,pos);
       pos.x=(anchor.x-side*p.x)/w;
       pos.y=(anchor.y-side*p.y)/h;
       paint(false);
    };
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
       if(touches.delete(e.pointerId)){start();paint()}
    };
    $('#crop-apply',d).onclick=()=>{
       try{
          if(!sameCrop(pos,previous))commit(square(photo,pos),{...pos});
          d.close();
       }catch{$('#crop-error',d).textContent='Couldn’t apply the crop. Your previous photo is still here.'}
    };
    paint();
 }
 const option=(index,i)=>index===i?'checked':'';
 function unfinishedDesign(s){
    const d=drafts.get(s.key),original=fresh(s);
    return d&&(EV.draftPhoto.waiting(d)||Object.keys(original).some(k=>original[k]!==d[k]));
 }
 // A match starts a separate single-item draft. Only the portrait and
 // name travel with it. Edits in the bag have their own keys and prices.
 function matching(subject,design){
    const choices=[...line,pair].filter(s=>s!==subject&&(!design.photo||s.portrait));
    const copy=s=>({...fresh(s),name:design.name,animal:design.animal,photo:design.photo,
      source:design.source,crop:design.crop&&{...design.crop}});
    const dialog=EV.sheet('Make a matching item',`<div id="match-options">
      <p class="note">Start a separate design with ${design.name.trim()?'the same name and ':''}your ${design.photo?'photo and crop':'illustration'}. You can change each one in this tab.</p>
      <div class="matching-list">
        ${choices.map(s=>`<button type="button" data-match="${s.key}">
          <span class="match-thumb" aria-hidden="true">${art(s,copy(s))}</span>
          <span>${esc(s.product.name)}<small>${s.concept?'Unpriced concept':price(s)}${unfinishedDesign(s)?' · Draft in progress':''}</small></span>
          ${icon('arrow',17)}</button>`).join('')}
      </div>
      ${design.photo?'<p class="note">Only items that fit a photo are shown. The plush and suncatcher use illustrations.</p>':''}
    </div><div id="match-confirm" hidden></div>`,'match-sheet');
    const options=$('#match-options',dialog),confirm=$('#match-confirm',dialog);
    for(const [i,button] of $$('[data-match]',dialog).entries()){
      const s=choices[i];
      const open=()=>{dialog.close();location.hash=itemLink(s)};
      const start=()=>{
        if(EV.draftPhoto.waiting(drafts.get(s.key)))return;
        drafts.set(s.key,copy(s));open();
        EV.notify('Matching design started. Your first design is unchanged.');
      };
      button.onclick=()=>{
        if(!unfinishedDesign(s))return start();
        const waiting=EV.draftPhoto.waiting(drafts.get(s.key));
        options.hidden=true;
        confirm.hidden=false;
        confirm.innerHTML=`<p id="match-warning">${esc(s.product.name)} has a draft in this tab. ${waiting?'Open your existing draft to finish adding a photo.':'Replacing it removes the unfinished design. Items in your bag stay as they are.'}</p>
          <button type="button" class="btn" id="match-back" aria-describedby="match-warning">Keep draft and go back</button>
          <button type="button" class="under" id="match-open">Open existing draft</button>
          ${waiting?'':'<button type="button" class="under danger" id="match-replace">Replace draft with matching design</button>'}`;
        $('#match-open',dialog).onclick=open;
        if(!waiting)$('#match-replace',dialog).onclick=start;
        const back=$('#match-back',dialog);
        back.onclick=()=>{
           confirm.hidden=true;options.hidden=false;
           button.focus();
        };
        back.focus();dialog.scrollTop=0;
      };
    }
 }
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
        <button type="button" id="reframe" class="under" aria-haspopup="dialog" hidden>Frame photo</button>
        <button type="button" id="unphoto" class="under" hidden>Remove photo</button>
        <span class="note" id="file-help">JPEG, PNG or WebP up to 12 MB and 50 megapixels. Frame a square on this device. A resized copy stays in this tab for adjustments.</span>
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
       <button type="button" class="under" id="match-design" aria-haspopup="dialog">Make a matching item</button>
       <button type="button" class="under" id="reset-design">Reset design</button>
      </div>
      <p class="note" id="save-message" role="status"></p>
      <p class="privacy-copy">${concept?'These two ideas are outside the catalog. They cannot be added to a bag.':'The bag is for estimates only. No checkout, payment or fulfillment.'} Your designs stay in this tab until cleared or reloaded. Downloaded images include any name or photo you add.</p>
      <div class="line">${link('shop','All keepsakes')}${row?'<a href="#shop/bag" id="cancel-edit" class="text-link">Cancel edit</a>':''}</div>
    </form></section>`);
   const proof=$('#proof'),status=$('#proof-status'),error=$('#proof-error');
   const form=$('#personalize'),name=$('#design-name'),file=$('#design-file');
   const save=$('#design-download'),enlarge=$('#enlarge'),message=$('#save-message');
   const quantity=$('#studio-qty'),add=$('#estimate-add'),match=$('#match-design');
   match.onclick=()=>matching(subject,design);
   let tick=0,inFlight=false;
   const mq=matchMedia('(max-width:720px)');
   const draw=()=>{
      proof.innerHTML=art(subject,design);
      $('#miniature').innerHTML=mq.matches?art(subject,design):'';
      proof.setAttribute('aria-label',[p.name,options[design.option],design.photo?'Custom photo':styles[design.animal],design.name].filter(Boolean).join(', '));
      if(file){
         $('#unphoto').hidden=$('#reframe').hidden=!design.photo;
         $('#design-upload').textContent=design.photo?'Change photo':'Add a photo';
         $('.marks').hidden=!!design.photo;
      }
      message.textContent='';
   };
   mq.addEventListener('change',draw,{signal});
   function busy(on){
      inFlight=on;match.disabled=on;save.disabled=on;enlarge.disabled=on;$('.preview-again').disabled=on;
      if(add)add.disabled=on;
      if(file)$('#reframe').disabled=on;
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
     function followPhoto(){
       EV.draftPhoto.observe(design,signal,()=>{
          busy(true);error.textContent='';status.textContent='Preparing your photo…';
       },ok=>{
          busy(false);draw();
          status.textContent=ok?(concept?'Your photo is on both pieces. Remove it to show an illustration.':'Your photo is on this design. Remove it to show an illustration.'):'';
          if(!ok)error.textContent='Choose a readable JPEG, PNG or WebP up to 12 MB and 50 megapixels.'+(design.photo?' Your previous photo is unchanged.':'');
       });
     }
     file.onchange=()=>{
       const selected=file.files[0];if(!selected)return;
       tick++;
       file.value='';
       EV.draftPhoto.begin(design,async()=>{
         const source=await EV.memory.photo(selected,1280);
         const image=await decoded(source);
         const crop=centered(),photo=square(image,crop);
         return {photo,crop,source};
       });
       followPhoto();
     };
     followPhoto();
     $('#reframe').onclick=async()=>{
        if(inFlight||!design.source)return;
        const id=++tick;
        try{
           const image=await decoded(design.source);
           if(id!==tick||signal.aborted||EV.dialog.open)return;
           error.textContent='';
           adjust(image,design.crop,key,(photo,crop)=>{
              if(signal.aborted||id!==tick)return;
              Object.assign(design,{photo,crop});draw();
              status.textContent=concept?'Crop applied to both pieces.':'Photo framing updated.';
           });
        }catch{
           if(!signal.aborted&&id===tick)error.textContent='Couldn’t reopen this image. Try choosing the photo again.';
        }
     };
     $('#unphoto').onclick=()=>{
        tick++;EV.draftPhoto.cancel(design);busy(false);Object.assign(design,{photo:null,crop:null,source:null});error.textContent='';draw();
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
      tick++;EV.draftPhoto.cancel(design);busy(false);design=fresh(subject);drafts.set(draftKey,design);
      name.value='';form.elements.choice.value=String(design.option);
      form.elements.animal.value=design.animal;
      if(quantity){quantity.value='1';quantity.oninput()}
      error.textContent='';status.textContent='Design reset.';draw();
   };
   if(row)$('#cancel-edit').onclick=()=>{EV.draftPhoto.cancel(design);drafts.delete(draftKey)};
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

 // The undo stack belongs to this visit to the bag only. Removing a
 // design also suspends its pending edits. Neither goes in the quote.
 function basket(signal,removed=[]){
   const pending=new Set(bag.filter(({id,design})=>{
     const draft=drafts.get('edit-'+id);
     return draft&&(EV.draftPhoto.waiting(draft)||Object.keys(design).some(k=>k==='crop'?!sameCrop(draft.crop,design.crop):draft[k]!==design[k]));
   }).map(b=>b.id));
   const unfinished=[...line,pair].filter(unfinishedDesign);
   const last=removed.at(-1);
   const rows=bag.map((b,number)=>{
      const {id,subject:s,design:d}=b;
      const p=s.product,info=[p.options[d.option],d.photo?'Custom photo':styles[d.animal],d.name].filter(Boolean);
      const description=esc(p.name+', item '+(number+1)+' of '+bag.length+', '+info[0]);
      return `<li data-bag-item="${id}">
        <div class="bag-thumb">${art(s,d)}</div>
        <div class="bag-copy">
         <h2>${esc(p.name)}</h2>
         <p id="bag-info-${id}">${info.map(esc).join(' · ')}</p>
         <p>${d.quantity} × ${price(s)}</p>
         ${pending.has(id)?'<p class="pending-edit"><b>Changes pending.</b> Edit this item and choose Update bag to include them.</p>':''}
         <div class="line">
           <a href="${itemLink(s)}/edit-${id}" class="under" aria-label="Edit ${description}" aria-describedby="bag-info-${id}">Edit</a>
           <button type="button" class="under" data-bag-remove="${id}" aria-label="Remove ${description}" aria-describedby="bag-info-${id}">Remove</button>
           ${pending.has(id)?'':`<button type="button" class="under" data-match-item="${id}" aria-haspopup="dialog" aria-label="Make a matching item for ${description}" aria-describedby="bag-info-${id}">Make a matching item</button>`}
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
    ${last?`<div class="bag-undo">
       <p id="removed-design">${esc(last.item.subject.product.name)} removed.${last.changed?' This includes your pending edits.':''} You can undo this while the bag is open.</p>
       <button type="button" class="under" id="undo-design" aria-describedby="removed-design">Undo removal</button>
    </div>`:''}
    ${rows.length?`<div class="bag-layout"><ul class="bag-list">${rows.join('')}</ul>${review}</div>`:''}
    ${unfinished.length?`<section class="bag-drafts" aria-labelledby="drafts-title">
      <h2 id="drafts-title">Continue designing</h2>
      <p class="note">These drafts stay in this tab and are excluded from the estimate.</p>
      <div class="line">${unfinished.map(s=>link('shop/'+s.key,s.product.name)).join('')}</div>
    </section>`:''}
    <div class="line bag-finish"><a class="btn" href="#shop">${rows.length?'Continue browsing':'Browse keepsakes'}</a>
       ${link('giving/guest','Plan a guest donation')}
       ${rows.length||drafts.size||last?'<button class="under" id="clear-shop">Clear bag &amp; designs</button>':''}
    </div>
    <p class="note">The bag and any designs in progress disappear when you reload or close this tab. Files you downloaded stay on your device.</p>`);
   if(last)$('#undo-design').onclick=()=>{
      removed.pop();
      bag.splice(last.index,0,last.item);
      if(last.draft)drafts.set('edit-'+last.item.id,last.draft);
      basket(signal,removed);
      $('#undo-design')?.focus();
      if(!removed.length)$$('.bag-copy a')[last.index].focus();
      EV.notify('Design restored.');
   };
   if(rows.length){
      for(const button of $$('[data-match-item]'))button.onclick=()=>{
         const b=bag.find(item=>item.id===Number(button.dataset.matchItem));
         if(b)matching(b.subject,b.design);
      };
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
         const [item]=bag.splice(i,1),key='edit-'+item.id;
         removed.push({index:i,item,draft:drafts.get(key),changed:pending.has(item.id)});
         drafts.delete(key);
         EV.notify('');
         basket(signal,removed);
         $('#undo-design').focus();
      };
   }
   const clear=$('#clear-shop');
   if(clear)clear.onclick=()=>{
      const dialog=EV.sheet('Clear the shop?',`<p>This removes every item, name, photo and design in this tab’s shop. Your memorial book and downloaded files stay as they are.</p>
         <div class="line"><button class="btn" type="button" data-close autofocus>Keep designs</button>
         <button id="confirm-clear-shop" class="under danger" type="button">Clear everything in the shop</button></div>`);
      $('#confirm-clear-shop',dialog).onclick=()=>{
         for(const draft of drafts.values())EV.draftPhoto.cancel(draft);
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
