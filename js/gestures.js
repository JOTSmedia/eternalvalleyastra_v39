'use strict';
// Two visitor gestures. The donation is a calculation in this tab. The only
// persisted guest token is the presence or absence of one ball on the river.
(() => {
const {catalog:c,$,$$,escape:esc,link,icon,money,moneyUS,split}=EV;
const toy=c.GIFTS.find(g=>g.id==='g_ball');
const toyPrice=Math.round(toy.price*100);
const donation=c.GIFTS.find(g=>g.id==='g_donation');
const key='eternal-valley-39.river-ball';
let riverBall=false,temporary=false,suffix=0;
function ballPresent(){
 // Preserve an unsaved change in this tab when reads work but writes fail.
 if(!temporary)try{riverBall=localStorage.getItem(key)==='1'}catch{}
 return riverBall;
}
function setBall(placed){
 riverBall=!!placed;
 try{
    if(placed)localStorage.setItem(key,'1');
    else localStorage.removeItem(key);
    temporary=false;
 }catch{temporary=true}
 return !temporary;
}
function watchBall(signal,update){
 addEventListener('storage',e=>{
    if((e.key===key||e.key===null)&&!temporary)update(ballPresent());
 },{signal});
}
function tennis(){
 const id='felt'+(++suffix),surface=id+'s',cut=id+'c';
 return `<svg class="tennis" aria-hidden="true" focusable="false" viewBox="0 0 180 172" xmlns="http://www.w3.org/2000/svg">
  <defs>
   <radialGradient id="${surface}" cx=".68" cy=".21" r=".82">
    <stop stop-color="#fffeb7"/><stop offset=".19" stop-color="#eff771"/><stop offset=".61" stop-color="#bfce28"/><stop offset=".84" stop-color="#84900d"/><stop offset=".971" stop-color="#505c0d"/><stop offset="1" stop-color="#48571d"/>
   </radialGradient>
   <clipPath id="${cut}"><circle cx="90" cy="84" r="73.5"/></clipPath>
   <radialGradient id="${id}"><stop stop-color="#152707" stop-opacity=".82"/><stop offset=".55" stop-color="#273513" stop-opacity=".44"/><stop offset="1" stop-color="#2c3a19" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse cx="84" cy="155" rx="82" ry="15" fill="url(#${id})"/>
  <ellipse cx="87" cy="156" rx="47" ry="6" fill="url(#${id})"/>
  <g clip-path="url(#${cut})"><g>
    <circle cx="90" cy="84" r="74" fill="url(#${surface})"/>
    <g transform="rotate(-29 90 84)" fill="none">
     ${['M40 -5 C26 29 75 52 66 94 S8 133 52 183','M139 -15 C167 31 106 49 115 95 S181 137 126 184'].map(d=>`<path d="${d}" stroke="#636635" opacity=".56" stroke-width="9"/><path d="${d}" stroke="#fffee6" stroke-width="7" opacity=".94"/><path d="${d}" stroke="#fff" stroke-width="2" transform="translate(2,0)"/>`).join('')}
    </g>
   </g>
   <ellipse cx="80" cy="156" rx="74" ry="39" fill="url(#${id})" opacity=".47"/>
  </g></svg>`;
}
function meadow(placed){
 const sizes=EV.saver()?'100vw':'(max-width: 780px) 94vw, 47vw';
 const still=state=>{
   const file='assets/world/bank-'+state;
   const srcset=EV.saver()?'':`srcset="${file}-small.webp 508w, ${file}.webp 1116w" sizes="${sizes}"`;
   return `<img alt="" class="bank-${state}" src="${file}-small.webp" ${srcset}>`;
 };
 return `<figure class="river-meadow${placed?' has-ball':''}" role="img">
    ${still('empty')}${still('ball')}</figure>`;
}
function ballCopy(){
 const charity=split('gift',toyPrice).charity;
 return `<section class="river-gift">
  ${meadow(ballPresent())}
  <div class="gift-story"><span class="eyebrow">A free tribute · This browser only</span>
    <h1>One more game of fetch.</h1>
    <p>Leave a tennis ball by the river for a pet you miss. You can pick it up again whenever you visit.</p>
    <div class="line"><button class="btn" type="button" id="river-toggle"></button>
    <a class="btn soft" href="#world/river-bank">${icon('cube',18)}Visit in 3D</a></div>
    <p id="river-status" class="note" role="status"></p>
    ${link('memorials/ball','Choose a remembrance for a ball')}
  </div></section>
  <section class="other-gifts"><div><h2>Memorial gifts</h2>
    <p>The catalog lists ${esc(toy.name)} at ${money(toy.price)} for an occupied plot. The estimate includes ${moneyUS(charity)} for charity after processing. The free ball here stays private and has no charge.</p>
    ${link('giving/gift/'+toyPrice,'See the gift calculation')}</div>
   <div><h2>Giving in their name</h2><p>The ${money(donation.price)} ${esc(donation.name)} gift allocates its full net amount to charity. Gift delivery and donations are unavailable here.</p>
    ${link('giving/guest/shelter','Plan a donation as a guest')}</div></section>`;
}
function connectBall(signal){
 const b=$('#river-toggle'),status=$('#river-status'),figure=$('.river-meadow');
 function update(changed=false,temporary=false){
    b.textContent=riverBall?'Pick up the ball':'Leave a tennis ball';
    figure.classList.toggle('has-ball',riverBall);
    figure.setAttribute('aria-label',riverBall?'A tennis ball rests in the grass beside the Rainbow River.':'A spot beside the Rainbow River for a tennis ball.');
    status.textContent=temporary?'Storage is unavailable. This change lasts for this visit only.':
      riverBall?'Your ball is by the river in this browser. No payment or public post.':
      changed?'You picked up the ball.':'No name or account is needed. Nothing is posted or sent.';
 }
 b.onclick=()=>update(true,!setBall(!riverBall));
 watchBall(signal,()=>update(true));
 update(false,temporary);
}
// Tokens on individual entries travel in the same versioned local backup
// as their notes. Use the book's optimistic revision check for every edit.
function memoryBall(item,signal,changeTribute,preview){
 const b=$('#tribute-ball'),status=$('#token-state'),wrap=$('.tribute-token, .visit-token');
 function paint(){
   const placed=item.ball===toy.id;
   b.textContent=placed?'Pick up tennis ball':'Leave a tennis ball';
   wrap.classList.toggle('has-ball',placed);
   preview?.(placed);
   status.textContent=placed?'A tennis ball is saved with this remembrance.':'A free, private gesture in this book.';
 }
 b.onclick=async()=>{
    if(b.disabled)return;
    const focused=document.activeElement===b;
    b.disabled=true;
    try{
       await changeTribute(current=>({ball:current.ball===toy.id?null:toy.id}));
       if(signal.aborted)return;
       paint();
    }catch(err){
       if(!signal.aborted)status.textContent=EV.memory.explain(err);
    }finally{
       b.disabled=false;
       if(focused&&!signal.aborted&&!EV.dialog.open&&document.activeElement===document.body)b.focus({preventScroll:true});
    }
 };
 paint();
}
const memoryToken=(name='')=>`<section class="tribute-token" aria-label="A small remembrance">
 <div class="token-illustration">${tennis()}</div><div>
 <h2 id="ball-heading">${name?'A ball for '+esc(name):'For a favorite game'}</h2>
 ${name?'<p id="ball-context" class="note">This ball stays with the remembrance. The ball by the river stays separate.</p>':''}
 <p id="token-state" role="status" class="note"></p>
 <div class="line"><button class="btn soft" type="button" id="tribute-ball"${name?' aria-describedby="ball-heading ball-context token-state"':''}></button>${link('giving/guest','Plan a donation')}</div>
 ${name?`<div class="line ball-return">${link('memorials/ball','Choose another remembrance')}${link('giving/ball','Back to the river')}</div>`:''}
 </div></section>`;
Object.assign(EV,{ballCopy,connectBall,memoryToken,memoryBall,tennis,ballPresent,setBall,watchBall});
})();
