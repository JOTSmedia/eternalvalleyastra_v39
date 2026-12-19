'use strict';
(() => {
const W=EV.world;
const vs=`#version 300 es
out vec2 st;
void main(){
   vec2 point=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
   st=vec2(point.x,1.-point.y);
   gl_Position=vec4(point*2.-1.,0.,1.);
}`;
// Interpolate the level of the new stream at the tilted atlas
// ordinate. This keeps the map's ripples in the 3D water coordinates.
const tributary=EV.headwaters.mirrorInlet;
const stations=[...tributary.river,tributary.falls[1]];
const meter=n=>n.toFixed(3);
const riverLevels=stations.slice(1).map((p,i)=>{
   const [,level,z]=stations[i],a=z-.52*level,b=p[2]-.52*p[1];
   return `surface+=${meter(p[1]-level)}*clamp((mapPoint.y-(${meter(a)}))/${meter(b-a)},0.,1.);`;
}).join('\n');
const fs=`#version 300 es
precision highp float;
in vec2 st;
uniform float clock,meters;
uniform sampler2D waterTex,basins;
uniform vec4 frame;
out vec4 outLight;
${W.wind}
void main(){
   vec2 mapPoint=frame.xy+(st-.5)*frame.zw;
   // Inverse of the crop in capture_atlas.py. Coordinates are in
   // survey metres, after the atlas's tilt and before the CSS scale.
   vec2 uv=(mapPoint+vec2(384.,2104.))/vec2(2048.,3200.);
   if(any(greaterThan(abs(uv-.5),vec2(.5))))discard;
   vec3 wet=texture(basins,uv).rgb;
   if(wet.b<.214)discard;
   float lake=smoothstep(.53,.923,wet.b);
   float wetness=smoothstep(.224,.451,wet.b);
   float surface=mapPoint.y< -1760.?606.:(mapPoint.y< -1055.?300.:(mapPoint.y< -504.?118.:64.));
   if(mapPoint.x>929.&&mapPoint.y< -166.){
      surface=${meter(stations[0][1])};
      ${riverLevels}
   }
   vec2 world=mapPoint+vec2(0.,.52*surface);
   vec4 wave=breeze(world,meters);
   float t=dot(wave.xy,vec2(.619,.982));
   float glint=wave.b*wave.b*(.25+1.167*smoothstep(.394,.751,wave.a));
   float catchLight=clamp(.4+.63*wet.g,0.,1.);
   float shimmer=(1.937*t+.961*glint)*catchLight;
   // Keep the water transparent enough to preserve the bed baked into
   // the relief, including when blurring tiny islands at overview scale.
   vec3 light=shimmer>0.?mix(vec3(.681,.878,.974),vec3(1.,.956,.746),glint):vec3(.013,.079,.109);
   float a=clamp(abs(shimmer),0.,.786)*mix(.25,.987,lake)*wetness;
   a*=.387+.613*smoothstep(.01,.247,wet.r);
   outLight=vec4(light*a,a);
}`;
function loadTexture(file){
 return new Promise((resolve,reject)=>{
    const image=new Image();
    image.onload=()=>resolve(image);image.onerror=reject;
    image.src='assets/world/'+file+'?v='+W.rev;
 });
}
async function water(canvas,signal){
 const images=await Promise.all(['atlas-water.png','atlas-ripples.webp'].map(loadTexture));
 if(signal.aborted)return;
 const g=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,depth:false,antialias:false,powerPreference:'low-power'});
 if(!g)throw Error('Use still relief');
 const program=g.createProgram(),textures=[];
 let time=0,last=0,raf=0,view=null,dirty=false,paused=false;
 function release(){
    cancelAnimationFrame(raf);
    g.deleteProgram(program);
    for(const tex of textures)g.deleteTexture(tex);
 }
 signal.addEventListener('abort',release,{once:true});
 for(const [type,source] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){
    const shader=g.createShader(type);
    g.shaderSource(shader,source);g.compileShader(shader);
    g.attachShader(program,shader);g.deleteShader(shader);
 }
 g.linkProgram(program);
 if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error('Atlas lighting unavailable');
 g.useProgram(program);
 const loc=n=>g.getUniformLocation(program,n);
 const frame=loc('frame'),clock=loc('clock'),meters=loc('meters');
 g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);
 images.forEach((image,i)=>{
    const tex=g.createTexture();textures.push(tex);
    g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,tex);
    g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,image);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
    if(i===0)for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);
    g.generateMipmap(g.TEXTURE_2D);
    g.uniform1i(loc(i?'waterTex':'basins'),i);
 });
 function request(){
    if(!raf&&view&&!signal.aborted&&!document.hidden)raf=requestAnimationFrame(update);
 }
 function update(now){
    raf=0;
    if(!paused&&(dirty||!last||now-last>=40.8)){
       if(last)time+=Math.min(.11,Math.max(0,now-last)*.001);
       last=now;
       dirty=true;
    }
    if(dirty)paint();
    if(!paused)request();
 }
 function paint(){
    dirty=false;
    const [x,z,k,w,h]=view;
    const scale=Math.min(devicePixelRatio||1,1500/Math.max(w,h));
    const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale));
    if(canvas.width!==width||canvas.height!==height){
       canvas.width=width;canvas.height=height;
       g.viewport(0,0,width,height);
    }
    g.uniform4f(frame,x,z,w/k,h/k/.9);
    g.uniform1f(clock,time);g.uniform1f(meters,1/(k*scale));
    g.clear(g.COLOR_BUFFER_BIT);g.drawArrays(g.TRIANGLES,0,3);
 }
 document.addEventListener('visibilitychange',()=>{
    last=0;
    if(document.hidden){cancelAnimationFrame(raf);raf=0}
    else{dirty=true;request()}
 },{signal});
 return {
    position(rect){view=rect;paint();if(!paused)request()},
    freeze(value){paused=value;last=0;if(!paused)request()}
 };
}
W.atlasWater=water;
})();
