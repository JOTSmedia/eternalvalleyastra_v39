'use strict';
(() => {
const rad=Math.PI/180;
function globe(canvas,source,signal,arrival=false){
 const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:false});
 if(!gl)return null;
 const program=gl.createProgram();
 for(const [type,code] of [[gl.VERTEX_SHADER,`out vec2 v;
 void main(){v=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.;gl_Position=vec4(v,0.,1.);}`],
 [gl.FRAGMENT_SHADER,`in vec2 v;
 uniform vec2 scale,origin;
 uniform sampler2D blue,noiseTex;
 uniform bool flatMap,arrival;
 uniform float weatherPhase;
 out vec4 outColor;
 // Fold neighbouring noise slices into two channels. The weather follows
 // the sphere and remains seamless when the date line passes the viewer.
 float field(vec3 x){
    vec3 i=floor(x),d=fract(x);d=d*d*(3.-2.*d);
    vec2 point=i.xy+vec2(37.,79.)*i.z+d.xy;
    vec2 value=textureLod(noiseTex,(point+.5)/256.,0.).rg;
    return mix(value.r,value.g,d.z);
 }
 // Change from camera normal to Earth-fixed coordinates. The weather
 // shell, its shadow and the land all rotate about the same pole.
 vec3 terrestrial(vec3 n,vec2 co,vec2 si){
    vec3 p=vec3(n.x,n.y*co.y+n.z*si.y,n.z*co.y-n.y*si.y);
    return vec3(p.x*co.x+p.z*si.x,p.y,p.z*co.x-p.x*si.x);
 }
 float weather(vec3 q){
    // A slow zonal drift and a folded band of cloud over each ocean.
    vec3 polar=vec3(q.z,0.,-q.x);
    q+=polar*weatherPhase*(.47+.53*cos(10.5*q.y));
    vec3 belt=q*vec3(5.4,10.,5.4);
    vec3 wind=vec3(field(belt+11.),field(belt+23.),field(belt+3.))-.5;
    vec3 base=q*vec3(8.,15.,8.)+1.21*wind;
    base+=.42*(vec3(field(base+21.),field(base-17.),field(base))-.5);
    float n=field(base)*.409+field(base*2.17)*.207+field(base*4.64)*.143
            +field(base*9.2)*.109+field(base*19.41)*.081+field(base*41.)*.051;
    return smoothstep(.512,.796,n);
 }
 void main(){
  vec2 xy=v*scale;
  if(flatMap){
    vec2 uv=vec2(.5+origin.x/6.2831853+xy.x*.25,.5-origin.y/3.1415926-xy.y*.5);
    if(uv.y<0.||uv.y>1.)discard;
    outColor=vec4(texture(blue,uv).rgb*1.28,1.);
    return;
  }
  float r=length(xy);
  vec3 light=normalize(arrival?vec3(-.897,.49,.28):vec3(-.74,.54,.71));
  if(r>=1.){
    float sun=max(.0,dot(xy/r,light.xy));
    float glow=(.19+.73*sun)*(.64*exp(-134.*(r-1.))+.36*exp(-29.*(r-1.)));
    outColor=vec4(mix(vec3(.134,.546,1.),vec3(.809,.923,1.),exp(-129.*(r-1.))*sun),glow);
    return;
  }
  vec3 n=vec3(xy,sqrt(max(0.,1.-r*r)));
  float s=sin(origin.y),c=cos(origin.y);
  vec3 p=vec3(n.x,n.y*c+n.z*s,n.z*c-n.y*s);
  vec2 uv=vec2(.5+(origin.x+atan(p.x,p.z))/6.2831853,.5-asin(clamp(p.y,-1.,1.))/3.1415926);
  vec3 texel=texture(blue,uv).rgb;
  float diffuse=dot(n,light);
  float edge=pow(1.-n.z,2.31);
  float noon=smoothstep(-.275,1.,diffuse);
  float direct=smoothstep(-.205,.29,diffuse);
  float sea=smoothstep(.038,.17,texel.b-texel.r);
  vec3 planet=texel*mix(vec3(1.05,1.045,.97),vec3(.49,.968,1.34),sea);
  vec2 co=cos(origin),si=sin(origin);
  // Intersect the eye and sunlight rays with a separate cloud shell.
  // Near the limb this opens a thin gap above the continents.
  float shell=arrival?.0038:0.;
  float lift=sqrt(n.z*n.z+shell)-n.z;
  vec3 q=terrestrial(normalize(n+vec3(0.,0.,lift)),co,si);
  float clouds=weather(q);
  float shadow=0.;
  if(arrival&&diffuse>0.){
    float span=sqrt(diffuse*diffuse+shell)-diffuse;
    shadow=weather(terrestrial(normalize(n+light*span),co,si));
  }
  float night=arrival?.11:.56;
  vec3 col=planet*(night+(.6-.45*night)*direct+.95*noon);
  float shine=pow(max(0.,dot(n,normalize(light+vec3(0.,0.,1.)))),82.);
  col+=sea*(vec3(.61,.563,.464)*shine+.061*noon);
  col*=1.-shadow*.31*direct;
  vec3 lit=mix(vec3(.194,.258,.388),vec3(1.,.982,.921),noon);
  col=mix(col,lit*(.33+.815*direct),clouds*(arrival?.9:.38));
  col+=vec3(.11,.353,.736)*(.113+edge*1.13)*(.288+.643*direct);
  col=mix(col,vec3(.614,.843,1.),smoothstep(.984,1.,r)*(.153+.69*direct));
  if(arrival){
    float twilight=1.-smoothstep(.02,.36,abs(diffuse));
    vec3 veil=vec3(.944,.394,.133)*(.091+.16*edge)*twilight;
    col+=veil*(.35+.65*clouds);
    float warm=pow(max(0.,dot(n.xy,normalize(light.xy))),9.);
    col+=vec3(.573,.362,.148)*edge*warm;
    // Roll bright ice and high clouds into the sunlit limb.
    vec3 excess=max(vec3(0.),col-.832);
    col=col-excess+excess/(1.+excess*5.46);
  }
  outColor=vec4(col,1.);
 }`]]){
  const sh=gl.createShader(type);
  gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+code);
  gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){gl.deleteShader(sh);gl.deleteProgram(program);return null}
  gl.attachShader(program,sh);gl.deleteShader(sh);
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return null}
 gl.useProgram(program);
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);gl.generateMipmap(gl.TEXTURE_2D);
 const uniform=k=>gl.getUniformLocation(program,k);
 const origin=uniform('origin'),scale=uniform('scale'),flatMap=uniform('flatMap');
 const weatherPhase=uniform('weatherPhase');
 const noise=gl.createTexture(),pixels=new Uint8Array(256*256*2);
 let seed=48013;
 for(let i=0;i<pixels.length;i+=2){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;pixels[i]=seed>>>24;
 }
 for(let y=0;y<256;y++)for(let x=0;x<256;x++)
    pixels[2*(x+y*256)+1]=pixels[2*(((x+37)&255)+((y+79)&255)*256)];
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,noise);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,256,256,0,gl.RG,gl.UNSIGNED_BYTE,pixels);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.uniform1i(uniform('noiseTex'),1);
 gl.uniform1i(uniform('arrival'),arrival?1:0);
 signal.addEventListener('abort',()=>{gl.deleteTexture(tex);gl.deleteTexture(noise);gl.deleteProgram(program)},{once:true});
 return (w,h,r,lat,lon,flat,seconds=0,density)=>{
  gl.uniform1f(weatherPhase,.0028*seconds);
  const ratio=Math.min(1.8,density??(globalThis.devicePixelRatio||1),1800/Math.max(w,h));
  const mw=Math.round(w*ratio),mh=Math.round(h*ratio);
  if(canvas.width!==mw||canvas.height!==mh){canvas.width=mw;canvas.height=mh}
  gl.viewport(0,0,mw,mh);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform2f(origin,lon*rad,lat*rad);gl.uniform2f(scale,w*.5/r,h*.5/r);gl.uniform1i(flatMap,flat?1:0);
  gl.drawArrays(gl.TRIANGLES,0,3);
 };
}

// This file has two entry points. The interactive Earth and the fallback
// welcome use the page. A dedicated worker can draw the introductory orbit
// while the page is building trees, stonework and animal geometry.
if(typeof document!=='undefined'){
  EV.globe=globe;
  globe.source=document.currentScript.src;
  return;
}
let paint,state,frame=0,last=0,clock=0,ready=false;
function draw(now){
  frame=0;
  if(!paint||state.hidden)return;
  if(last)clock+=Math.min(50,Math.max(0,now-last));
  last=now;
  const {w,h,density,still}=state;
  paint(w,h,Math.min(w,h)*.437,19,-62+clock*.0034,false,clock*.001,density);
  if(!ready){
    ready=true;
    postMessage('painted');
  }
  if(!still)frame=requestAnimationFrame(draw);
}
onmessage=({data})=>{
  if(data.canvas){
    const {canvas,image}=data;
    canvas.addEventListener('webglcontextlost',()=>postMessage('fallback'),{once:true});
    paint=globe(canvas,image,new AbortController().signal,true);
    image.close();
    if(!paint)return postMessage('fallback');
  }
  state=data.view;
  if(frame)cancelAnimationFrame(frame);
  last=0;
  draw(performance.now());
};
})();
