'use strict';
(() => {
const W=EV.world;
// These pixels come from the same four orthographic tiles as relief.webp.
// They are surface features. There is no parcel layer in this projection.
W.atlasFeatures=(host,signal)=>{
 const source=new Image();
 const buffer=document.createElement('canvas');
 const reader=buffer.getContext('2d',{willReadFrequently:true});
 const canvas=document.createElement('canvas');
 canvas.id='atlas-outline';canvas.setAttribute('aria-hidden','true');
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
 host.querySelector('.pins').before(canvas);
 const ctx=canvas.getContext('2d');
 let image=null,stamp=null,last=0,rect=null,ready=false,failed=false,queued=0;
 function clear(){
    queued=0;
    if(!last)return;
    ctx?.clearRect(0,0,canvas.width,canvas.height);
    last=0;
 }
 function setRect(x,y,size,w,h){
    if(rect&&[x,y,size,w,h].every((n,i)=>rect[i]===n))return;
    EV.inspect.hide(host);clear();image=null;
    rect=[x,y,size,w,h];
 }
 // Project on demand, once per new viewpoint. Apply nearest-neighbour
 // sampling so two adjoining labels cannot generate a third one.
 function read(){
    if(!ctx||!reader||!rect||!ready||signal.aborted||failed)return false;
    if(image)return true;
    const [x,y,size,w,h]=rect;
    if(!w||!h)return false;
    const k=Math.min(1,1830/Math.max(w,h));
    const width=Math.round(w*k),height=Math.round(h*k);
    try{
       if(width!==canvas.width||height!==canvas.height){
          canvas.width=buffer.width=width;canvas.height=buffer.height=height;
          stamp=null;
       }
       reader.clearRect(0,0,width,height);
       reader.imageSmoothingEnabled=false;
       reader.drawImage(source,x*k,y*k,size*k,size*.5625*k);
       image=reader.getImageData(0,0,width,height).data;
       return true;
    }catch{failed=true;return false}
 }
 function outline(id){
    if(!id){clear();return}
    if(!ready){queued=id;return}
    if(id===last)return;
    clear();
    if(!id||!read())return;
    last=id;
    const w=canvas.width,h=canvas.height,n=w*h,len=w*4;
    if(!stamp)stamp=ctx.createImageData(w,h);
    const data=stamp.data;
    const feature=W.features.feature(id);
    const fluid=feature?.water&&!feature.plot,area=feature?.region;
    const color=fluid?[96,240,225,57]:[249,188,89,area?37:96];
    for(let i=0,j=0;i<n;i++,j+=4){
       const a=image[j]===id;
       const b=image[j-len]===id||image[j+len]===id||image[j-4]===id||image[j+4]===id;
       if(!a&&!b){data[j+3]=0;continue}
       const edge=!a||image[j-len]!==id||image[j+len]!==id||image[j-4]!==id||image[j+4]!==id;
       data[j]=edge?(fluid?166:255):color[0];
       data[j+1]=edge?(fluid?255:225):color[1];
       data[j+2]=edge?(fluid?245:146):color[2];
       data[j+3]=edge?(area?102:a?248:139):color[3];
    }
    ctx.putImageData(stamp,0,0);
 }
 function at(u,v){
    if(!read()||u<0||v<0||u>=1||v>=1)return null;
    const w=canvas.width,h=canvas.height;
    const code=image[4*(Math.floor(u*w)+w*Math.floor(v*h))];
    const feature=W.features.feature(code);
    return feature?{feature,outline}:null;
 }
 function associate(node,p){
    const code=W.features.ids[p.id];
    if(!code)return;
    EV.inspect.marker(node,()=>outline(code),clear);
 }
 if(ctx&&reader){
    source.onload=()=>{ready=true;if(queued)outline(queued);host.dispatchEvent(new Event('featuresready'))};
    source.onerror=()=>{failed=true};
    const load=()=>{if(!source.src)source.src='assets/world/atlas-features.png?v='+W.rev};
    for(const e of ['pointermove','pointerdown','focusin','keydown'])
       host.addEventListener(e,load,{once:true,capture:true,signal});
 }
 signal.addEventListener('abort',()=>{
    canvas.remove();image=stamp=null;
    canvas.width=buffer.width=1;source.onload=source.onerror=null;
 },{once:true});
 return {at,outline,setRect,associate};
};
})();
