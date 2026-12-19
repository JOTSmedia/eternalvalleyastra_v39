'use strict';
(() => {
  const html=document.documentElement;
  html.classList.add('starting');
  // Only the tour gets the Earth curtain. Saved links open directly.
  if(!location.hash||/^#world(?:\/[^/]+\/tour)?$/.test(location.hash)){
    html.classList.add('arriving');
  }

  // This file runs before the page modules. The startup panel is
  // replaced synchronously on the first successful render. Keep the
  // recovery link independent of the router, WebGL and browser storage.
  function check(){
    const panel=document.querySelector('#main > .startup');
    if(!panel)return;
    html.classList.remove('starting','arriving');
    document.getElementById('main').inert=false;
    const status=document.getElementById('startup-status');
    status.textContent='The sanctuary couldn’t finish loading. Reload to try again or open the still map.';
    const retry=document.getElementById('startup-retry');
    retry.hidden=false;
    retry.onclick=()=>location.reload();
  }
  const timeout=setTimeout(check,18000);
  window.addEventListener('DOMContentLoaded',()=>{
    clearTimeout(timeout);
    check();
    html.classList.remove('starting');
  },{once:true});
})();
