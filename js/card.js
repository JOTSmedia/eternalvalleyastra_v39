'use strict';
(() => {
const {sheet,icon,escape:esc,$}=EV;
const cream='#fffaf0',forest='#173c34',gold='#ae803d',half=750;
const image=src=>new Promise((ok,fail)=>{
   const im=new Image();
   im.onload=()=>ok(im);
   im.onerror=()=>fail(Error('Image unavailable'));
   im.src=src;
});
const label=s=>s.trim().replace(/\s+/gu,' ').toUpperCase();
// Keep complete words together when possible. Split a long, unbroken
// name only at grapheme boundaries, including emoji with joined parts.
function typeset(c,words,family,weight,size,spacing,width,height){
 const tokens=label(words).split(' ');
 const parts=new Map();
 let graphemes;
 function split(word){
    if(!parts.has(word)){
       if(globalThis.Intl?.Segmenter)graphemes??=new Intl.Segmenter(undefined,{granularity:'grapheme'});
       parts.set(word,graphemes?Array.from(graphemes.segment(word),s=>s.segment):Array.from(word));
    }
    return parts.get(word);
 }
 function setFont(px){
    c.font=weight+' '+px+'px '+family;
    c.letterSpacing=(px*spacing)+'px';
 }
 function wrap(px){
    setFont(px);
    const fits=s=>c.measureText(s).width<=width;
    const rows=[''];
    for(const word of tokens){
       const at=rows.length-1,prior=rows[at],row=prior?prior+' '+word:word;
       if(fits(row)){rows[at]=row;continue}
       if(prior)rows.push('');
       if(prior&&fits(word)){rows[rows.length-1]=word;continue}
       const chars=split(word);
       for(let start=0;start<chars.length;){
          // Find the last whole grapheme that fits on the row.
          let lo=start+1,hi=chars.length;
          while(lo<hi){
             const k=(lo+hi+1)>>>1;
             if(fits(chars.slice(start,k).join('')))lo=k;else hi=k-1;
          }
          rows[rows.length-1]=chars.slice(start,lo).join('');
          start=lo;
          if(start<chars.length)rows.push('');
       }
    }
    return rows;
 }
 // Most names fit the first time. For a long label search the permitted
 // sizes instead of shaping every prefix at every intermediate size.
 let lines=wrap(size);
 if(lines.length*size*1.16>height){
    const initial=size;
    let lo=1,hi=Math.floor((initial-24)/2);
    while(lo<hi){
       const k=(lo+hi)>>>1,px=initial-k*2;
       if(wrap(px).length*px*1.16<=height)hi=k;
       else lo=k+1;
    }
    size=initial-lo*2;
    lines=wrap(size);
 }
 return y=>{
    const offset=(lines.length-1)*size*.58;
    lines.forEach((line,i)=>{
       const box=c.measureText(line);
       const baseline=(box.actualBoundingBoxAscent-box.actualBoundingBoxDescent)*.5;
       c.fillText(line,half,y-offset+i*size*1.16+baseline,width);
    });
 };
}
function stroke(c,pts,color,width=3){
 c.beginPath();
 for(const [i,q] of pts.entries())i?c.lineTo(...q):c.moveTo(...q);
 c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function ellipse(c,x,y,w,h,a,fill){
 c.beginPath();c.ellipse(x,y,w,h,a,0,2*Math.PI);c.fillStyle=fill;c.fill();
}
function seal(c,x,y,r,ball){
 c.save();c.translate(x,y);c.scale(r/100,r/100);
 if(ball){
   ellipse(c,0,0,91,91,0,'#98a73f');
   for(const side of [-1,1]){
     c.beginPath();c.moveTo(side*43,-80);
     c.bezierCurveTo(-side*8,-50,-side*8,50,side*43,80);
     c.lineWidth=9;c.strokeStyle=cream;c.stroke();
   }
 }else{
    const ink='#b38949';
    for(const s of [-1,1]){
       ellipse(c,31*s,-51,18,27,.19*s,ink);
       ellipse(c,70*s,-13,15,24,.39*s,ink);
    }
    c.beginPath();c.moveTo(0,58);
    for(const s of [-1,1]){
       c.bezierCurveTo(s*53,79,s*77,57,s*47,21);
       c.bezierCurveTo(s*24,-14,s*13,-15,0,-15);
       if(s===-1)c.lineTo(0,58);
    }
    c.closePath();c.fillStyle=ink;c.fill();
 }
 c.restore();
}
function branch(c,x,y,scale,angle){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,Math.abs(scale));
 const pt=t=>[t*232,-54*t*t];
 c.lineWidth=2.6;c.strokeStyle=gold;
 c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(116,0,232,-54);c.stroke();
 for(let j=1;j<=5;j++){
    const t=j*.175,[u,v]=pt(t),len=58-3*j;
    for(const k of [-1,1]){
       c.save();c.translate(u,v);c.rotate(-t*.41+k*.758);
       c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(len*.413,-17,len,0);
       c.quadraticCurveTo(len*.461,14,0,0);
       c.fillStyle=k>0?'#c5a267':gold;c.fill();c.restore();
    }
 }
 c.restore();
}
function drawImage(c,img,x,y,w,h){
 const scale=Math.max(w/img.width,h/img.height);
 const a=w/scale,b=h/scale;
 c.drawImage(img,(img.width-a)/2,(img.height-b)/2,a,b,x,y,w,h);
}
function art(canvas,fields,land,portrait){
 const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
 if(!c)throw Error('Canvas unavailable');
 const ink=c.createLinearGradient(40,10,1450,2090);
 ink.addColorStop(0,cream);ink.addColorStop(.56,'#fbf7ed');ink.addColorStop(1,'#f8f0e1');
 c.fillStyle=ink;c.fillRect(0,0,1500,2100);
 c.imageSmoothingQuality='high';
 c.strokeStyle='#af894d';c.lineWidth=3;c.strokeRect(44,44,1412,2012);
 c.lineWidth=1.5;c.strokeRect(55,55,1390,1990);
 // A shallow arch, as on the gallery at Rainbow Bridge.
 c.beginPath();c.moveTo(99,1060);c.lineTo(99,372);
 c.bezierCurveTo(99,212,383,101,750,101);
 c.bezierCurveTo(1117,101,1401,212,1401,372);
 c.lineTo(1401,1060);c.closePath();
 c.save();c.clip();
 if(land)drawImage(c,land,99,101,1302,959);
 else if(portrait)drawImage(c,portrait,99,101,1302,959);
 else{
    const dusk=c.createLinearGradient(0,129,0,1059);
    dusk.addColorStop(0,forest);dusk.addColorStop(1,'#366357');
    c.fillStyle=dusk;c.fillRect(0,100,1500,1000);
    for(const s of [-1,1]){
       for(let j=0;j<5;j++)branch(c,half+288*s,829-j*90,1.19*s,(-.83-j*.23)*s);
    }
    for(let i=0;i<54;i++){
       const x=180+(i*449%1140),y=255+(i*227%717);
       const r=i%6===0?5:2;
       ellipse(c,x,y,r,r,0,'#f0d9a7');
    }
    ellipse(c,half,612,211,211,0,'#be9956');
    ellipse(c,half,612,204,204,0,cream);
    seal(c,half,612,139,fields.ball);
 }
 c.restore();
 // A fine gold rule at the lower edge of the picture.
 stroke(c,[[99,1062],[1401,1062]],gold,4);
 if(land&&portrait){
    const radius=251,y=931;
    ellipse(c,half,y,radius+21,radius+21,0,cream);
    ellipse(c,half,y,radius+8,radius+8,0,'#be9956');
    c.save();c.beginPath();c.arc(half,y,radius,0,2*Math.PI);c.clip();
    drawImage(c,portrait,half-radius,y-radius,radius*2,radius*2);
    c.restore();
 }
 c.textAlign='center';c.textBaseline='alphabetic';
 c.fillStyle='#956c30';
 const photo=!!(land&&portrait);
 const titleY=photo?1312:1234;
 typeset(c,'In loving memory','Jakarta, sans-serif',600,44,.186,1180,64)(titleY);
 c.fillStyle=forest;
 const middle=photo?1565:1512;
 typeset(c,fields.name,'Valley, Georgia, serif',500,192,.019,1228,photo?353:408)(middle+(fields.years?0:47));
 if(fields.years)typeset(c,fields.years,'Jakarta, sans-serif',500,47,.081,1194,124)(photo?1810:1783);
 branch(c,half-96,1951,-.88,.149);
 branch(c,half+96,1951,.88,-.149);
 if(land||portrait)seal(c,half,1941,60,fields.ball);
 else ellipse(c,half,1941,16,16,0,gold);
}

EV.memoryCard=({name,scene,portrait,years,ball},signal)=>{
 const scenes=location.protocol==='file:'?[]:EV.places;
 const selected=EV.saver()?'':scene;
 const opts=scenes.map(s=>`<option value="${s.id}"${selected===s.id?' selected':''}>${esc(s.title)}</option>`).join('');
 const toggle=(key,text)=>`<label class="card-toggle"><input type="checkbox" id="card-${key}"><span>${text}</span></label>`;
 const sheetEl=sheet('Memory card',`<div class="card-body">
   <div class="card-proof"><canvas id="card-proof" width="1500" height="2100" role="img" aria-label="Preparing your card"></canvas>
     <button class="circle" type="button" id="card-larger" aria-expanded="false" aria-controls="card-proof" aria-label="Enlarge preview">${icon('full',19)}</button>
   </div>
   <div class="card-controls">
    ${scenes.length?`<label class="field"><span>Landscape</span><select id="card-land"><option value="">No landscape</option>${opts}</select></label>`:''}
    ${portrait||years||ball?`<div class="card-options">
       ${portrait?toggle('portrait','Include portrait'):''}
       ${years?toggle('years','Include years'):''}
       ${ball?toggle('ball','Include tennis ball'):''}
    </div>`:''}
    <p class="note">Anyone with this image can see the name and what you choose to include. Stories, notes, map pins and plot details stay out.</p>
    <p class="error" role="alert" id="card-error"></p>
    <button type="button" hidden class="under" id="card-retry">Try again</button>
    <a class="btn" id="card-download" aria-disabled="true" download="eternal-valley-card.png">${icon('download',18)}Download PNG</a>
    <p class="note card-feedback" role="status">Preparing your card…</p>
   </div></div>`,'card-maker');
 const canvas=$('#card-proof',sheetEl),controls=$('.card-controls',sheetEl);
 const land=$('#card-land',sheetEl),save=$('#card-download',sheetEl);
 const status=$('.card-feedback',sheetEl),error=$('#card-error',sheetEl),retry=$('#card-retry',sheetEl);
 const zoom=$('#card-larger',sheetEl);
 const body=$('.card-body',sheetEl);
 zoom.onclick=()=>{
    const large=body.classList.toggle('expanded');
    zoom.setAttribute('aria-expanded',String(large));
    zoom.setAttribute('aria-label',large?'Back to card options':'Enlarge preview');
    zoom.innerHTML=icon(large?'minus':'full',19);
    sheetEl.scrollTop=0;
 };
 let serial=0,url=null,used=false,closed=false;
 const release=()=>{
    const old=url;
    if(old){
       if(used)setTimeout(()=>URL.revokeObjectURL(old),30000);
       else URL.revokeObjectURL(old);
    }
    url=null;used=false;save.removeAttribute('href');save.setAttribute('aria-disabled','true');
 };
 const dispose=()=>{
    if(closed)return;
    closed=true;serial++;release();
    // Clear the private image as soon as the sheet closes.
    canvas.width=1;canvas.height=1;canvas.removeAttribute('aria-label');
    controls.onchange=save.onclick=retry.onclick=zoom.onclick=null;
    signal.removeEventListener('abort',dispose);
    sheetEl.removeEventListener('close',dispose);
    if(sheetEl.contains(canvas))sheetEl.replaceChildren();
 };
 sheetEl.addEventListener('close',dispose);
 signal.addEventListener('abort',dispose,{once:true});
 const active=n=>serial===n&&!closed&&sheetEl.open&&sheetEl.contains(canvas);
 const fonts=document.fonts?Promise.allSettled([document.fonts.load('500 74px Valley'),document.fonts.load('600 42px Jakarta')]):Promise.resolve();
 let lastScene,lastArt;
 async function build(){
    const job=++serial,choice=scenes.find(s=>s.id===land?.value);
    const withPhoto=!!$('#card-portrait',sheetEl)?.checked;
    const fields={name,years:$('#card-years',sheetEl)?.checked?years:'',ball:!!$('#card-ball',sheetEl)?.checked};
    release();
    if(document.activeElement===retry)(land||$('[data-close]',sheetEl)).focus();
    retry.hidden=true;error.textContent='';status.textContent='Preparing your card…';
    canvas.width=1500;
    canvas.setAttribute('aria-label','Preparing your card');
    try{
       let bg=null;
       if(choice){
          bg=lastScene===choice.id?lastArt:await image('assets/world/card-'+choice.id+'.webp?v='+EV.world.rev);
          if(!active(job))return;
          lastScene=choice.id;lastArt=bg;
       }
       const subject=withPhoto?await image(portrait):null;
       await fonts;
       if(!active(job))return;
       art(canvas,fields,bg,subject);
       const text=['In loving memory',name,fields.years,choice?.title,subject?'Portrait':'',fields.ball?'Tennis ball':''].filter(Boolean).join(' · ');
       canvas.setAttribute('aria-label',text);
       const blob=await new Promise(ok=>canvas.toBlob(ok,'image/png'));
       if(!active(job))return;
       if(!blob)throw Error('No image');
       url=URL.createObjectURL(blob);save.href=url;save.removeAttribute('aria-disabled');
       status.textContent='Ready · 1,500 × 2,100 pixels';
    }catch{
       if(!active(job))return;
       canvas.width=1500;canvas.setAttribute('aria-label','Card unavailable');
       status.textContent='';retry.hidden=false;
       error.textContent=choice?'The card could not be prepared. Try again or choose No landscape.':'The card could not be prepared. Your remembrance is unchanged.';
    }
 }
 controls.onchange=retry.onclick=build;
 save.onclick=e=>{
   if(!url){e.preventDefault();return}
   used=true;status.textContent='Download requested. Your book is unchanged.';
 };
 build();
};
})();
