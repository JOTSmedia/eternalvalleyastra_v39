'use strict';
(() => {
const W=EV.world;
const {sin,cos,PI}=Math;
// Reflecting pools are small constructed basins. They are separate from
// the river's continuous elevation field and never reroute its catchment.
function pools(){
 const flat=[],streams=[],drops=[];
 let columns;
 function rectangle(x,y,z,w,d,depth=1.4){
   const a=[x-w/2,y-depth,z-d/2,y],b=[x+w/2,y-depth,z-d/2,y];
   const c=[x+w/2,y-depth,z+d/2,y],d0=[x-w/2,y-depth,z+d/2,y];
   flat.push(...a,...b,...c,...a,...c,...d0);
 }
 function basin(x,y,z,inner,outer,depth=.9,n=112){
   const p=(i,r)=>[x+sin(i*W.TAU/n)*r,y-depth,z+cos(i*W.TAU/n)*r,y];
   for(let j=0;j<n;j++){
     const a=p(j,inner),b=p(j,outer),c=p(j+1,outer),d=p(j+1,inner);
     flat.push(...a,...b,...c,...a,...c,...d);
   }
 }
 function arcFlow(path,width,axis=[1,0,0],phase=0){
   const edge=(p,i)=>[...W.ray(path(p),axis,width*(i-.5)),i,p,phase];
   const steps=12;
   for(let i=0;i<steps;i++){
     const a=i/steps,b=(i+1)/steps;
     streams.push(...edge(a,0),...edge(a,1),...edge(b,0),...edge(b,0),...edge(a,1),...edge(b,1));
   }
 }
 function overflow(x,y,z,rise,r,flow=.57,n=196){
   const at=(i,t)=>{
     const a=i*W.TAU/n,w=sin(a*17)+.47*cos(a*28)+.32*sin(a*55);
     const radius=r+t*flow*(1.+.099*w);
     return [x+sin(a)*radius,y-rise*t*t,z+cos(a)*radius,i*.549,t,7.1];
   };
   for(let j=0;j<n;j++)for(let k=0;k<6;k++){
     const a=k/6,b=(k+1)/6;
     streams.push(...at(j,a),...at(j+1,a),...at(j,b),...at(j,b),...at(j+1,a),...at(j+1,b));
   }
 }
 // Model a stream as circular sections perpendicular to the
 // ballistic centreline. Keep flux nearly constant as it accelerates.
 function jet(path,radius,phase,level,lite){
   const m=columns??=W.craft(),parts=lite?14:28,n=lite?6:10;
   const speed=t=>Math.hypot(...W.sub(path(t+.001),path(t-.001)));
   const start=speed(0);
   for(let j=0;j<=parts;j++){
     const t=j/parts,centre=path(t);
     const axis=W.unit(W.sub(path(t+.001),path(t-.001)));
     const side=W.unit(W.cross(axis,[0,1,0]));
     const up=W.cross(side,axis);
     const first=m.count();
     const w=radius*Math.sqrt(start/speed(t));
     for(let i=0;i<n;i++){
        const a=W.TAU*i/n;
        const outward=W.ray(side.map(c=>sin(a)*c),up,cos(a));
        m.vertex(W.ray(centre,outward,w),outward,[phase,t,w,a]);
     }
     if(j)m.bridge(first-n,first,n);
   }
   const random=W.random(1273+Math.round(phase*831211));
   const rand=(a,b)=>W.mix(a,b,random());
   const main=radius>.103;
   const count=main?(lite?33:76):(lite?13:24);
   let startHit=0,endHit=1;
   for(let j=0;j<11;j++){
      const mid=(startHit+endHit)*.5;
      if(path(mid)[1]>level)startHit=mid;
      else endHit=mid;
   }
   const impact=path(endHit);
   for(let i=0;i<count;i++){
      const a=rand(0,W.TAU);
      const reach=rand(.059,main?.706:.315);
      const rise=rand(.016,main?.393:.138);
      const d=rand(.07,main?.196:.104);
      drops.push(impact[0]+d*sin(a),level,impact[2]+d*cos(a),reach*sin(a),rise,reach*cos(a),random(),rand(.0068,.028));
   }
 }
 function finish(bounds){
  const meshes=[];
  if(flat.length)meshes.push({key:'water',vertices:new Float32Array(flat),layout:[3,1],bounds});
  if(streams.length)meshes.push({key:'spill',vertices:new Float32Array(streams),layout:[3,3],bounds,transparent:true});
  if(columns){
     meshes.push(columns.finish({key:'jet',bounds,transparent:true,range:318}));
     meshes.push({key:'droplets',bounds,transparent:true,vertices:new Float32Array(drops),layout:[3,3,2],instances:drops.length/8,range:167});
  }
  return meshes;
 }
 return {basin,rectangle,arcFlow,overflow,jet,finish};
}
const vs=`layout(location=0) in vec3 pos;
layout(location=1) in vec3 param;
out vec3 world,uvw;
void main(){
 uvw=param;
 world=pos;
 float t=clock*2.;
 world.xz+=(textureLod(waterTex,vec2(uvw.x*.17,uvw.y-t*.23),.2).rg-.5)*.145*uvw.y;
 gl_Position=projectPoint(world);
}`;
const fs=`in vec3 world,uvw;
out vec4 result;
void main(){
 float t=clock*1.47;
 vec2 p=vec2(uvw.x,.76*(uvw.y-t)+uvw.z);
 float a=texture(waterTex,p*vec2(.38,.57)).b;
 float b=texture(waterTex,p*vec2(.66,.83)).b;
 float d=.41*a+.59*b;
 float sh=occlusion(world,.131);
 float base=smoothstep(.68,.926,uvw.y);
 float jet=uvw.z>5.?1.:1.-smoothstep(.31,.49,abs(uvw.x-.5)+.086*(a-.5));
 float strings=texture(waterTex,vec2(uvw.x*.733,uvw.y*.128-t*.341)).b;
 float veil=mix(.293,.811,smoothstep(.31,.681,strings));
 float alpha=jet*(.109+veil*smoothstep(.224,.771,d)+.34*base);
 vec3 color=mix(vec3(.15,.369,.43),vec3(.921,1.,1.),clamp(.23+d+.19*base,0.,1.));
 color*=vec3(.627,.69,.771)+warmSun*sh*.41;
 result=vec4(haze(color,world),alpha);
}`;
W.register('spill',vs,fs);
const jetVertex=`layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 material;
out vec3 world,N;
out vec2 timeAt;
void main(){
  float u=material.y;
  float t=u-clock*.894;
  vec2 path=vec2(material.x*1.784+u*.117,t*3.374);
  float ripple=textureLod(waterTex,path,.0).b-.492;
  float wind=sin(34.6*t+material.x*16.3)*u;
  world=pos+normal*material.z*(.41*ripple+u*(.31*wind+.57*ripple));
  world.xz+=vec2(.019,.026)*u*wind;
  N=normal;timeAt=vec2(material.x,u);
  gl_Position=projectPoint(world);
}`;
const jetFragment=`in vec3 world,N;
in vec2 timeAt;
out vec4 result;
void main(){
  vec3 v=normalize(eye-world),n=normalize(N);
  float back=step(.0,-dot(n,v));
  float t=timeAt.y;
  vec2 uv=vec2(timeAt.x+dot(world.xz,vec2(.37,.26)),.893*t-clock*.841);
  vec3 band=texture(waterTex,uv*vec2(2.59,3.41)).rgb;
  float foam=smoothstep(.409,.741,band.b+.246*t);
  n=normalize(n*(1.-2.*back)+.663*(band-.5));
  float rim=pow(1.-clamp(dot(n,v),0.,1.),2.417);
  float key=occlusion(world,.091);
  vec3 glint=warmSun*pow(max(.0,dot(reflect(-v,n),sun)),37.)*2.9;
  vec3 crystal=mix(vec3(.253,.432,.513),vec3(.966,.993,1.),.197+.407*rim+.372*foam);
  vec3 col=crystal*(.731+.241*key)+glint*key;
  result=vec4(haze(col,world),(.451+.216*foam+.318*rim)*(1.-.59*back));
}`;
const sprayVertex=`layout(location=0) in vec3 base;
layout(location=1) in vec3 impulse;
layout(location=2) in vec2 random;
out vec2 offset;
out float fade;
void main(){
   float t=fract(clock*1.101/sqrt(impulse.y)+random.x);
   vec3 pos=base+impulse*vec3(t,4.*t*(1.-t),t);
   vec2 corner=vec2(gl_VertexID&1,gl_VertexID/2)*2.-1.;
   offset=corner;
   fade=(.21+.511*random.x)*(1.-smoothstep(91.,158.,distance(eye,pos)));
   vec3 g=right*corner.x+up*corner.y*(1.+abs(t-.5)*1.986);
   gl_Position=projectPoint(pos+g*random.y);
}`;
const sprayFragment=`in vec2 offset;
in float fade;
out vec4 result;
void main(){
  float weight=1.-smoothstep(.083,.992,dot(offset,offset));
  result=vec4(1.028,1.09,1.124,weight*fade);
}`;
W.register('jet',jetVertex,jetFragment);
W.register('droplets',sprayVertex,sprayFragment);
W.pools=pools;
})();

