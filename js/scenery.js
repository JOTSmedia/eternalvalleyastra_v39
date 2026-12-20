'use strict';
(() => {
const {$,icon,dialog}=EV;
// Hide the interface without entering system fullscreen, replacing the
// viewer or starting another camera. The running transport stays in charge.
EV.scenery=(canvas,signal,clear)=>{
 const host=canvas.closest('.explorer');
 const tools=$('#mast .tools');
 const peek=document.createElement('button');
 const motion=document.createElement('button');
 const button=(node,action,svg)=>{
    node.title=action;
    node.setAttribute('aria-label',action);
    node.innerHTML=svg;
 };
 peek.className=motion.className='circle';
 peek.type=motion.type='button';
 peek.id='scenery-toggle';motion.id='scenery-motion';
 peek.setAttribute('aria-keyshortcuts','H');
 let visible=true,enabled=false;
 tools.prepend(peek,motion);
 const player=()=>$('#tour-play')||$('#motion');
 function sync(){
    const src=player();
    if(src)button(motion,src.getAttribute('aria-label'),src.querySelector('svg')?.outerHTML||icon('play',18));
 }
 const indicator=new MutationObserver(sync);
 function hideUI(hide){
    if(hide===!visible||hide&&!enabled)return;
    const source=player();
    if(hide){
       clear();
       if(!source)return;
       indicator.observe(source,{attributeFilter:['aria-label']});
       sync();
    }else indicator.disconnect();
    visible=!hide;
    document.body.classList.toggle('view-only',hide);
    const corners='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65" fill="none" stroke-linecap="round"><path d="M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3"/></svg>';
    button(peek,hide?'Show controls (H or Escape)':'Hide controls (H)',hide?corners:icon('full',19));
    if(document.activeElement!==peek&&!signal.aborted&&!dialog.open)canvas.focus({preventScroll:true});
 }
 function check(){
    enabled=!host.matches('.plot-mode,.on-foot,.comparing,.sampling')&&
       !!$('#preparing[hidden]',host)&&!$('#hold-flight');
    if(!enabled&&!visible)hideUI(false);
    peek.hidden=!enabled;
 }
 button(peek,'Hide controls (H)',icon('full',19));
 peek.onclick=()=>hideUI(visible);
 motion.onclick=()=>{player()?.click();sync()};
 const changed=new MutationObserver(check);
 changed.observe(host,{attributes:true,attributeFilter:['class']});
 changed.observe($('#location-actions'),{childList:true});
 changed.observe($('#preparing'),{attributes:true,attributeFilter:['hidden']});
 check();
 window.addEventListener('keydown',e=>{
    if(dialog.open||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,select,textarea,[contenteditable]'))return;
    const k=e.key.toLowerCase();
    if(k==='h'&&enabled||k==='escape'&&!visible){
       e.preventDefault();e.stopImmediatePropagation();
       if(!e.repeat)hideUI(visible);
    }else if(!visible&&e.target===canvas){
       if(k===' '){
          e.preventDefault();e.stopImmediatePropagation();
          if(!e.repeat)motion.click();
       }else if(['u','t','c','f','g','enter'].includes(k))hideUI(false);
    }
 },{signal,capture:true});
 signal.addEventListener('abort',()=>{
    document.body.classList.remove('view-only');
    indicator.disconnect();changed.disconnect();
    motion.remove();peek.remove();
 },{once:true});
 return ()=>hideUI(false);
};
})();
