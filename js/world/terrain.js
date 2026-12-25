'use strict';
EV.world={rev:'332',transept:-953.238-3.5*13.661};
(() => {
 const W=EV.world;
 // A full landscape needs depth precision at kilometre distances. At
 // the waterline, bring the near plane inside a small camera dome.
 // Picking and depth reconstruction share this scale with the GPU.
 W.clipScale=cam=>{
   const d=Math.abs(cam.depth??-2);
   // Keep the longer blend below water on the way down to the reef.
   const radius=cam.depth>0?4.3:2;
   if(d>=radius||cam.waterline==null)return 1;
   const t=clamp((d-.12)/1.45,0,1);
   const base=.604+.396*t*t*(3-2*t);
   // In a tall frame the upper corners of the near plane can breach the
   // wave trough while the eye stays underwater. Bound the vertical extent
   // of all four corners, including tilt, with the shader's maximum swell.
   const {front,right,up,lens}=cam;
   const reach=.75*(Math.abs(front[1])+Math.abs(right[1]*lens[0])+Math.abs(up[1]*lens[1]));
   const swell=cam.waterline<.031?.311:.103;
   const start=Math.min(1,(.741-swell)/Math.max(.1,reach));
   const u=clamp((d-.764)/(radius-.764),0,1);
   // Ease back to full depth precision when the corners have cleared.
   return Math.min(base,start+(1-start)*u*u*(3-2*u));
 };
 W.viewDepth=(cam,z)=>{
   const scale=W.clipScale(cam);
   return 1.5*scale/(2+.00012*scale-2*z);
 };
 // Even out short frame-time spikes without changing the length of a lap.
 // A stall mustn't move the camera a whole doorway forward in one draw.
 // Reset the filter after pauses, background tabs, seeks and speed changes.
 W.transport=function(){
  let step=0;
  return (now,last)=>{
     if(last===null){step=0;return 0}
     const elapsed=clamp((now-last)*.001,0,.066);
     if(!step)step=Math.min(elapsed,1/30);
     else step+=.36*(elapsed-step);
     return step;
  };
 };
 // Picking and camera gestures must agree on where dragging starts.
 W.dragThreshold=pointerType=>pointerType==='touch'?8:3;
 // Wind field shared with the lightweight, north-up atlas.
 W.wind=`vec4 breeze(vec2 p,float meters){
   // Coarse ripples survive simplification and minification. The fine
   // facets vanish over several levels without stopping the longer swell.
   mat2 frame=mat2(.93,.367,-.367,.93);
   vec2 w=frame*p;
   vec3 gust=texture(waterTex,w*vec2(.00142,.00237)-clock*vec2(.0024,.0017)).rgb;
   vec2 bend=(gust.rg-.5)*.137;
   w+=vec2(3.771*sin(.019*p.y+gust.g*1.81)+2.31*gust.b,
         1.786*sin(.061*p.x+.043*p.y+gust.r*5.4)+2.961*gust.r);
   vec3 ridges=texture(waterTex,w*vec2(.0089,.0134)+bend+clock*vec2(.003,.024)).rgb;
   vec3 chops=texture(waterTex,w*vec2(.0221,.0297)-bend-clock*vec2(.0042,.048)).rgb;
   vec3 pebbles=texture(waterTex,w*vec2(.0481,.052)+.048*ridges.rg+clock*vec2(.013,-.099)).rgb;
   float energy=smoothstep(.106,.812,gust.b+.193*gust.g-.094);
   float small=1.-smoothstep(.81,3.6,meters);
   vec2 across=vec2(.42,.84);
   vec2 wind=((ridges.rg-.5)*.124+(chops.rg-.5)*.116+(pebbles.rg-.5)*.121*small)*across;
   float A=w.y*.394+w.x*.058+1.32*clock+2.53*gust.r+3.066*ridges.r;
   float B=w.y*.823-w.x*.19+2.42*clock+3.14*ridges.r;
   float ripple=cos(A)+.47*sin(B)*(1.-smoothstep(.9,4.,meters));
   wind.y+=.0176*ripple;
   wind+=.021*(gust.gr-.5);
   vec2 slope=transpose(frame)*wind*(.747+.592*energy);
   // Lean, disconnected moving highlights on the faces of long waves.
   float edge=.49*ridges.g+.379*chops.g+.214*mix(.5,pebbles.b,small)+.057*ripple;
   float swell=texture(waterTex,p.yx*vec2(.018,.024)+clock*vec2(.013,-.041)).g;
   float facet=smoothstep(.632,.918,edge*.939+.107*swell);
   return vec4(slope,facet,.364+.559*energy+.188*gust.g);
}
`;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const mix=(a,b,f)=>a+(b-a)*f;
 const lerp=(a,b,f)=>a.map((e,i)=>mix(e,b[i],f));
 const len=a=>Math.hypot(...a);
 const unit=a=>{const d=len(a)||1;return a.map(v=>v/d)};
 const sub=(a,b)=>a.map((x,i)=>x-b[i]);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
 const ray=(p,v,k)=>p.map((x,i)=>x+v[i]*k);
 const TAU=Math.PI*2;
 // Each row is delta coded at a vertical resolution of 1/16 metre.
 function decode(buffer){
   const [n,num]=new Uint32Array(buffer,0,2);
   const m=n===513?256:512,rows=n===513?68:129;
   const offset=8+n*n*4+num*10;
   if(![513,1025].includes(n)||offset+8*(m+1)*(rows+1)!==buffer.byteLength)throw Error('Unexpected terrain format');
   // Signed samples retain the 1/16 m spacing below the old −256 m floor.
   const data=new Int16Array(buffer,8,n*n*2);
   const step=4096/(n-1);
   for(let j=0;j<n;j++){
    const start=j*n*2;
    for(let i=start+2;i<start+n*2;i++)data[i]+=data[i-2];
   }
   function height(x,z,water=false){
     const u=clamp((x+2048)/step,0,n-1.001);
     let v=clamp((z+1776)/step,0,n-1.001);
     // Two nonuniform rows in the low-bandwidth grid pin the waterfall at both ends.
     if(n===513)for(const row of [110,115]){
       if(v>row-1&&v<row+1)v=row+(v-row+.5)/(v<row-.5?.5:1.5);
     }
     const i=Math.floor(u),j=Math.floor(v),a=2*(j*n+i)+(water?1:0),b=a+2*n;
     return mix(mix(data[a],data[a+2],u-i),mix(data[b],data[b+2],u-i),v-j)/16-256;
   }
   const top=(x,z)=>Math.max(height(x,z),height(x,z,true));
   return {height,top,data,n,num,step,trees:new Uint16Array(buffer,8+4*n*n,num*5),m,rows,ranges:new Uint16Array(buffer,offset)};
 }
 // The riverbed, wet mask and navigation all use the original samples.
 // For surface motion only, estimate the fall of the water across each
 // cell. Soften the current across a few metres, including the far bank.
 // Computing a slope per visible triangle would draw the grid in foam.
 function currentMap({n,data,step}){
   const width=2816/step,height=2880/step,row=2*width;
   const flow=new Float32Array(row*height),pixels=new Uint8Array(flow.length);
   const stepZ=j=>n===513&&(j===110||j===115)?j*step-4:j*step;
   const west=(2048-1536)/step;
   for(let j=0;j<height;j++){
     const dz=stepZ(j+1)-stepZ(j);
     let a=(j*n+west)*2+1,p=j*row;
     for(let i=0;i<width;i++,a+=2,p+=2){
       const b=a+2*n;
       if(data[a]<=data[a-1]&&data[a+2]<=data[a+1]&&data[b]<=data[b-1]&&data[b+2]<=data[b+1])continue;
       const x=((data[a]-data[a+2])+(data[b]-data[b+2]))/(32*step);
       const z=((data[a]-data[b])+(data[a+2]-data[b+2]))/(32*dz);
       const scale=1/Math.sqrt(1+x*x+z*z);
       flow[p]=x*scale;flow[p+1]=z*scale;
     }
   }
   // Twice the spatial sampling in the full grid. Keep the width of
   // the smoothing kernel similar on a phone, and preserve level pools.
   const tmp=new Float32Array(flow.length),wide=step===4;
   function smooth(dst,src,stride){
     const k=wide?2*stride:stride;
     const line=stride===2?row:src.length;
     for(let j=0;j<src.length;j+=line){
       for(let i=j+k;i<j+line-k;i++){
         const near=src[i-stride]+src[i+stride];
         dst[i]=wide?(src[i]*6+near*4+src[i-k]+src[i+k])/16:
                    (src[i]*2+near)/4;
       }
     }
   }
   smooth(tmp,flow,2);smooth(flow,tmp,row);
   for(let i=0;i<pixels.length;i++)pixels[i]=128+Math.round(127*flow[i]);
   return {pixels,width,height};
 }
 W.currentMap=currentMap;
 // Shore cells get a denser, shared bed and water surface. The rest remains
 // a compact strip grid. Interpolate only inside the surveyed min/max and
 // return to linear edges wherever the adjacent patch is coarse.
 // Diagnostics and local asset bakes consume the same generator
 // synchronously. The interactive loader can pause at its checkpoints.
 function finishSteps(iterator){
    let step;
    do{step=iterator.next()}while(!step.done);
    return step.value;
 }
 W.finishSteps=finishSteps;
 // Far out at sea, the same vertex grid can use a much shorter index
 // list. Each boundary still uses every original sample, so switching
 // one tile at a time cannot leave cracks against a nearer neighbour.
 function offshoreGrid(n,size,bases){
   const stride=size===32?2:4,strip=[],stop=0xffffffff;
   for(let z=stride;z<size-stride;z+=stride){
      for(let x=stride;x<=size-stride;x+=stride)strip.push(x+z*n,x+(z+stride)*n);
      strip.push(stop);
   }
   // Stitch each side of the smaller regular grid to the fine rim.
   const inner=i=>clamp(Math.round(i/stride)*stride,stride,size-stride);
   for(const p of [(x,z)=>x+z*n,(x,z)=>size-z+x*n,(x,z)=>size-x+(size-z)*n,(x,z)=>z+(size-x)*n]){
      for(let i=0;i<size;i++){
         strip.push(p(i,0),p(inner(i),stride),p(i+1,0));
         if(inner(i+1)!==inner(i))strip.push(p(inner(i+1),stride));
         strip.push(stop);
      }
   }
   const indices=new Uint32Array(bases.length*strip.length);
   for(let k=0,i=0;k<bases.length;k++){
      for(const v of strip)indices[i++]=v===stop?stop:bases[k]+v;
   }
   return {indices,length:strip.length};
 }
 const shores=new WeakMap();
 // Only the shore is tessellated more finely than the decoded heightfield.
 // Keep its height pairs, not the meshes. Everywhere else the two triangles
 // in each cell can be evaluated directly from the original 16-bit grid.
 function swimMesh(field,vertices,split){
  const offset=new Map(),side=field.n===513?4:5;
  const start=field.n*field.n;
  const heights=new Float32Array(vertices.length/2-start*2);
  for(let p=0;p<split.length;p++)if(split[p])offset.set(p,offset.size*side*side*2);
  for(let i=start*4,j=0;i<vertices.length;i+=4){
    heights[j++]=vertices[i+1];heights[j++]=vertices[i+3];
  }
  shores.set(field,{offset,side,heights});
 }
 // The entry wave follows the same refined surface as a swimmer.
 W.waterPatch=(field,index)=>{
  const mesh=shores.get(field),offset=mesh?.offset.get(index);
  return offset==null?null:{values:mesh.heights,offset,side:mesh.side};
 };
 function triangle(a,b,c,d,u,v){
  return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
 }
 // Shore plants, stone toes and swimmers all need the triangle that
 // was drawn, including the finer patches at the waterline.
 function surveyPair(field,x,z){
  const {data,n,step}=field;
  if(data&&step){
    let u=(x+2048)/step,v=(z+1776)/step;
    if(n===513)for(const row of [110,115]){
       if(v>row-1&&v<row+1)v=row+(v-row+.5)/(v<row-.5?.5:1.5);
    }
    const i=Math.floor(u),j=Math.floor(v),p=j*n+i;
    u-=i;v-=j;
    const fine=shores.get(field),offset=fine?.offset.get(p);
    let values=data,index=2*p,stride=2*n;
    if(offset!=null){
       const parts=fine.side-1;
       u*=parts;v*=parts;
       const a=Math.min(Math.floor(u),parts-1),b=Math.min(Math.floor(v),parts-1);
       u-=a;v-=b;values=fine.heights;stride=2*fine.side;index=offset+2*a+stride*b;
    }
    const at=k=>{
       const y=triangle(values[k],values[k+2],values[k+stride],values[k+stride+2],u,v);
       return offset==null?y/16-256:y;
    };
    return [at(index),at(index+1)];
  }
  return [field.height(x,z),field.height(x,z,true)];
 }
 Object.assign(W,{surveyPair,swimMesh});
 function ground(field){return finishSteps(groundSteps(field))}
 function* groundSteps(field){
   const {data,n,step}=field,lite=n===513,parts=lite?3:4,side=parts+1;
   const split=new Uint8Array(n*n);
   const depth=p=>data[2*p+1]-data[2*p];
   const row=j=>j*step-1776-(lite&&(j===110||j===115)?4:0);
   let patches=0,wet=0;
   for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){
     const p=j*n+i;
     const a=depth(p),b=depth(p+1),c=depth(p+n),d=depth(p+n+1);
     const high=Math.max(a,b,c,d),low=Math.min(a,b,c,d);
     if(high>0)wet++;
     if(i<1||j<1||i>=n-2||j>=n-2||Math.abs(row(j)+880)<42&&Math.abs(i*step-2298)<75)continue;
     if(high>=-7&&low<=7){split[p]=1;patches++}
   }
   yield [];
   const vertices=new Float32Array((n*n+patches*side*side)*4);
   const patchRow=new Uint32Array(n);
   let k=0;
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const p=j*n+i;
     vertices[k++]=i*step-2048;vertices[k++]=data[2*p]/16-256;
     vertices[k++]=row(j);vertices[k++]=data[2*p+1]/16-256;
   }
   yield [];
   const cubic=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
   const span=(p,t)=>cubic(data[p-2],data[p],data[p+2],data[p+4],t);
   const val=(p,u,v,weight)=>{
     const a=p+(u===1?2:0)+(v===1?2*n:0);
     const dx=u===0||u===1?0:2,dz=v===0||v===1?0:2*n;
     const lo=Math.min(data[a],data[a+dx],data[a+dz],data[a+dx+dz]);
     const hi=Math.max(data[a],data[a+dx],data[a+dz],data[a+dx+dz]);
     const lin=mix(mix(data[p],data[p+2],u),mix(data[p+2*n],data[p+2*n+2],u),v);
     const interp=cubic(span(p-2*n,u),span(p,u),span(p+2*n,u),span(p+4*n,u),v);
     return mix(lin,clamp(interp,lo,hi),weight)/16-256;
   };
   for(let j=1;j<n-2;j++)for(let i=1;i<n-2;i++){
     if(i===1)patchRow[j]=k/4;
     const p=j*n+i;if(!split[p])continue;
     for(let b=0;b<side;b++){
       const v=b/parts,z=mix(row(j),row(j+1),v);
       for(let a=0;a<side;a++){
         const u=a/parts,x=(i+u)*step-2048;
         const blend=(!a&&!split[p-1])||(a===parts&&!split[p+1])||(!b&&!split[p-n])||(b===parts&&!split[p+n])?0:1;
         const h=val(2*p,u,v,blend),w=val(2*p+1,u,v,blend);
         const ripple=.049*Math.sin(.69*x+.44*z)*Math.sin(.32*x-.784*z)+.026*Math.sin(1.53*x-.863*z);
         vertices[k++]=x;
         vertices[k++]=h+ripple*blend*clamp(1.2-Math.abs(w-h)*1.44,0,1)*Math.min(1,(u-u*u+v-v*v)*4);
         vertices[k++]=z;vertices[k++]=w;
       }
     }
   }
   W.swimMesh?.(field,vertices,split);
   // Keep the shared vertices and the swim model in survey order. Only
   // the element lists are grouped into tiles. A strip always ends in a
   // primitive restart so adjacent visible tiles can be drawn together.
   yield [];
   const size=lite?32:64,columns=(n-1)/size;
   const land=new Uint32Array((2*size+3)*columns*(n-1)+patches*(1+parts*(side*2+1)));
   const water=new Uint32Array(6*(wet+patches*parts*parts));
   const restart=0xffffffff,soil=[],surface=[],waveLimit=.32;
   const ocean=[],bottomIds=[],oceanIds=[];
   let wi=0,ti=0;
   function square(p,stride){
     water[wi++]=p;water[wi++]=p+stride;water[wi++]=p+1;
     water[wi++]=p+1;water[wi++]=p+stride;water[wi++]=p+stride+1;
   }
   // A box stores two world-space corners followed by its exclusive
   // index end. Both grids have fewer than 2^24 indices per buffer.
   function bounds(out,list,start,end,channel,x,z){
     if(start===end)return;
     let lo=Infinity,hi=-Infinity;
     for(let i=start;i<end;i++){
       const p=list[i];if(p===restart)continue;
       const y=vertices[4*p+channel];
       if(y<lo)lo=y;
       if(y>hi)hi=y;
     }
     // Ocean and lake waves are mutually exclusive, bounded by .311 m
     // and .103 m respectively. The land patch ripples are already baked.
     const swell=channel===3?waveLimit:0;
     out.push(x*step-2048,lo-swell,row(z),(x+size)*step-2048,hi+swell,row(z+size),end);
   }
   // Walk adjacent columns in opposite directions. Visible runs can
   // continue round the edge and each survey row still visits x in order.
   for(let col=0;col<columns;col++)for(let r=0;r<columns;r++){
     const x=col*size,z=(col%2?columns-1-r:r)*size;
     const start=ti,wetStart=wi;
     for(let j=z;j<z+size;j++){
       let open=false;
       for(let i=x;i<x+size;i++){
         const p=j*n+i;
         if(!split[p]){
           if(!open){land[ti++]=p;land[ti++]=p+n;open=true}
           land[ti++]=p+1;land[ti++]=p+n+1;
           if(depth(p)>0||depth(p+1)>0||depth(p+n)>0||depth(p+n+1)>0)square(p,n);
           continue;
         }
         if(open){land[ti++]=restart;open=false}
         const first=patchRow[j];
         patchRow[j]+=side*side;
         for(let b=0;b<parts;b++){
           for(let a=0;a<side;a++){
             const p=first+b*side+a;
             land[ti++]=p;land[ti++]=p+side;
             if(a<parts)square(p,side);
           }
           land[ti++]=restart;
         }
       }
       if(open)land[ti++]=restart;
     }
     bounds(soil,land,start,ti,1,x,z);
     bounds(surface,water,wetStart,wi,3,x,z);
     // A fully submerged, flat ocean tile, with no shoreline patches
     // or river gradients. Require every bed sample to be in deep water.
     const far=wi-wetStart===6*size*size&&ti-start===(2*size+3)*size&&
       soil[soil.length-3]< -10&&surface[surface.length-3]===waveLimit&&surface[surface.length-6]===-waveLimit;
     if(far)ocean.push(z*n+x);
     bottomIds.push(far?ocean.length:0);
     if(wi!==wetStart)oceanIds.push(far?ocean.length:0);
   }
   const sea=offshoreGrid(n,size,ocean);
   return [{key:'land',vertices,indices:land.subarray(0,ti),layout:[3,1],strip:true,terrainTiles:new Float32Array(soil),
            offshore:{...sea,ids:new Uint16Array(bottomIds)}},
           {key:'water',detail:'channel',vertices,indices:water.subarray(0,wi),layout:[3,1],terrainTiles:new Float32Array(surface),
            offshore:{...sea,ids:new Uint16Array(oceanIds)}}];
 }
 // The stone retaining border and its shrubs sample one line so
 // they remain aligned on the 4 m and 8 m surveys.
 W.lakeBorder=function*(field){
   const rng=W.random(81771);
   for(let j=0;j<198;j++){
      const z=93.+rng()*191.;
      if(Math.abs(z-170)<8.72)continue;
      const x=1201.691-.00347*(z-170)**2+8.88*rng();
      const y=field.height(x,z);
      if(y<61.115||y>72.664)continue;
      const r=.672+rng()*2.354;
      const w=r*(.691+.684*rng()),h=r*(.414+.513*rng());
      yield [x,y,z,r,w,h,.617+rng()*.328,rng()*6.283];
   }
 };
 function trees(field,extra){
   const {num,trees,height}=field;
   const v=new Float32Array((num+extra.length)*6);
   let live=0;
   for(let i=0;i<num;i++){
    const x=trees[i*5]*2-2048,z=trees[i*5+1]*2-1776,h=trees[i*5+2]/10;
    if(Math.abs(x+120)<74&&z>841&&z<894)continue; // Gate terraces
    if(W.courtTrees(x,z,h))continue;
    // Trim the two hedgerows where the public garden walk curves
    // around the Laurel and Sundial steps. Preserve the back row.
    if(z===712&&(x===-232||x===-218)||x===-472&&(z===518||z===524))continue;
    if(x>808&&x<892&&z>642&&z<732||Math.abs(x-850)<14&&z>605&&z<658)continue;
    if(z<839&&z>591&&Math.abs(x-clamp((630-z)*.923,-120,0))<9.41)continue;
    if(x>1191&&x<1281&&z>138&&z<203)continue;
    if(x>1183&&x<1312&&z>107&&z<241&&trees[i*5+4]<133)continue;
    if(x>-32&&x<141&&z>391&&z<653&&Math.abs(z-539+.189*x)<83)continue;
    const y=height(x,z);
    // Keep a light gap on the north side of the lookout spruce. These
    // three smaller broadleaves still shade its roots, leaving room for
    // a direct descent to the low branch from any part of the valley.
    const understory=x===-686&&z===64;
    const size=understory?1.392:x===-682&&z===62?5.368:x===-680&&z===58?7.15:h;
    v.set([x,y-(understory?.19:.66),z,size,understory?4:trees[i*5+3],trees[i*5+4]/255],live++*6);
   }
   // Cliff and riverbank trees are generated separately from the main
   // forest. Check the same path margin after their seeds are consumed.
   for(const e of extra){
      if(W.ridgeRoute().close(e[0],e[2],e[3]))continue;
      v.set(e,6*live++);
   }
   return {key:'trees',vertices:v.subarray(0,live*6),layout:[3,3],instances:live};
 }
 // The apron extends beyond the navigable geography so the horizon cannot expose a cut edge.
 // Sample the same triangles that close the horizon when a long
 // orbit travels beyond the inner height grid. Keep a compact index
 // of their elevations instead of retaining the GL vertex buffer.
 const margins=new WeakMap();
 function groundAt(f,x,z){
   const dz=z-272,r=Math.max(Math.abs(x),Math.abs(dz));
   if(r<=2048||!f.ranges)return f.top(x,z);
   if(!margins.has(f))horizon(f);
   const cells=margins.get(f),{m,rows}=f;
   const vertical=Math.abs(dz)>=Math.abs(x);
   const side=vertical?(dz<0?0:2):(x>0?1:3);
   const along=(vertical?-Math.sign(dz)*x:Math.sign(x)*dz);
   const u=(1+along/r)*.5*m,i=clamp(Math.floor(u),0,m-1);
   const v=Math.pow((r/2048-1)/3.34,1/1.655)*rows;
   const j=clamp(Math.floor(v),0,rows-1);
   const start=(side*(rows+1)+j)*(m+1)+i,end=start+m+1;
   const a=1+3.34*Math.pow(j/rows,1.655);
   const b=1+3.34*Math.pow((j+1)/rows,1.655);
   const t=clamp((r/2048-a)/(b-a),0,1);
   const col=(u-i)*mix(a,b,t);
   // A strip alternates triangles. The outer edge is longer.
   const near=Math.min(1-t,col/a),far=Math.max(0,(col-(1-t)*a)/b);
   return cells[start]*(1-t-near)+cells[start+1]*near+cells[end]*(t-far)+cells[end+1]*far;
 }
 // Beyond the navigable eastern shore the mountain belt breaks into
 // headlands. Work in world space so both panels meeting at a corner
 // see the same height. Leave the entire inner survey untouched.
 function seaCliffs(x,z,y){
   if(x<=2048||y<=0)return y;
   const u=x-2048;
   const s=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
   const blend=s(u/201);
   const cove=124*Math.sin(.0064*u)+69*Math.sin(.0131*u+.735)+37*Math.cos(.0276*u+1.533);
   const edge=556-u*.201+cove+121*Math.sin(.00274*u+1.21);
   const cut=z-edge;
   // Ribs of bare rock along the coast catch the last light. Short
   // spurs detach from these folds to form stacks and offshore islets.
   const crest=Math.sin(.0213*x+.0171*z)+.564*Math.sin(.0287*z-.0491*x);
   const joint=Math.sin(.0176*z+.00383*x)-.431*Math.cos(.0375*z+.0637*x);
   const r=crest+.784*joint;
   const face=s((158.-cut+26*crest)/458);
   const hill=s((387.-cut)/983.);
   const step=s((y-74.)/151.);
   const rock=Math.max(0,r-.156)*.591*s((469.-cut)/324.)*s((cut+245)/342.);
   const seam=Math.sin(.00137*z+.0057*x);
   const stacks=rock*(31.+25.*seam+4.5*Math.sin(.0876*z+crest))*s((4204.-x)/1236.);
   const shore=(.24+.76*hill)*face*(.858+.193*crest+.086*joint)*(.76+.24*step);
   const age=s((1255.-z-.139*(x-985)+.436*cove)/(638.+.759*(x-1099)));
   const line=y*mix(shore,1.,s((-cut-286.)/988.))*age*Math.sqrt(age);
   return mix(y,Math.max(0.,line+stacks*s(y/67.)-5.38),blend);
 }
 function horizon(field){
   const {m,rows,ranges}=field,n=m+1;
   const columns=16,span=m/columns,bands=4;
   const vertices=new Float32Array(4*4*n*(rows+1));
   const indices=new Uint32Array(4*rows*columns*(2*(span+1)+1)),boxes=[];
   const levels=new Float32Array(vertices.length/4);
   margins.set(field,levels);
   let v=0,k=0,panel=0;
   function edge(a,b,c,d){
    const start=v/4;
    for(let j=0;j<=rows;j++){
     const f=j/rows,scale=1+3.34*Math.pow(f,1.655);
     const u=clamp((scale-1)*3.665,0,1),fade=u*u*(3-2*u);
     const row=(panel*(rows+1)+j)*n;
     let value=0;
     for(let i=0;i<=m;i++){
       const baseX=mix(a,c,i/m),baseZ=mix(b,d,i/m);
       const x=baseX*scale,z=(baseZ-272)*scale+272;
       value=(value+ranges[row+i])&65535;
       let apron=Math.max(0,field.top(baseX,baseZ));
       if(panel===0&&j>0&&fade<1){
         const depth=-1776-z;
         // Continue the local folds outwards before joining the distant
         // ridge. A stretched single boundary row creates vertical bands.
         const back=field.top(x*.816+baseX*.184,-1776+depth*.71);
         apron=mix(apron,back,clamp(depth*.018,0,1)*clamp((2027.-Math.abs(baseX))*.004,0,1));
       }
       const y=mix(apron,seaCliffs(x,z,value*2),fade);
       levels[row+i]=y;
       vertices[v++]=x;vertices[v++]=y;vertices[v++]=z;vertices[v++]=0;
     }
    }
    // Keep the identical ridgeline, including the diagonal between each
    // pair of samples. Breaking the long strips at shared boundary vertices
    // lets the renderer skip the far side of a mountain range in one test.
    for(let c=0;c<columns;c++)for(let q=0;q<bands;q++){
       const b=c%2?bands-1-q:q;
       const z0=Math.floor(b*rows/bands),z1=Math.floor((b+1)*rows/bands);
       let x0=Infinity,y0=Infinity,s0=Infinity,x1=-Infinity,y1=-Infinity,s1=-Infinity;
       for(let j=z0;j<=z1;j++){
          let p=start+j*n+c*span;
          for(let i=0;i<=span;i++,p++){
             const x=vertices[4*p],y=vertices[4*p+1],z=vertices[4*p+2];
             if(x<x0)x0=x;if(y<y0)y0=y;if(z<s0)s0=z;
             if(x>x1)x1=x;if(y>y1)y1=y;if(z>s1)s1=z;
             if(j<z1){indices[k++]=p;indices[k++]=p+n}
          }
          if(j<z1)indices[k++]=0xffffffff;
       }
       boxes.push(x0,y0,s0,x1,y1,s1,k);
    }
    panel++;
   }
   edge(-2048,-1776,2048,-1776);edge(2048,-1776,2048,2320);
   edge(2048,2320,-2048,2320);edge(-2048,2320,-2048,-1776);
   // Take central differences in world metres. The far grid fans out,
   // so rows and columns are neither perpendicular nor equally spaced.
   // Straddle both adjacent panels at the corners. Pack the two signed
   // components of an upward normal into the spare float, keeping the
   // exact vertices, survey elevations, buffer size and culling boxes.
   const panelSize=n*(rows+1);
   for(let side=0;side<4;side++)for(let j=0;j<=rows;j++){
     const row=side*panelSize+j*n;
     for(let i=0;i<=m;i++){
       const cursor=row+i;
       const west=4*(i?cursor-1:((side+3)%4)*panelSize+j*n+m-1);
       const east=4*(i<m?cursor+1:((side+1)%4)*panelSize+j*n+1);
       const south=4*(j<rows?cursor+n:cursor),north=4*(j?cursor-n:cursor);
       const ax=vertices[east]-vertices[west],ay=vertices[east+1]-vertices[west+1],az=vertices[east+2]-vertices[west+2];
       const bx=vertices[south]-vertices[north],by=vertices[south+1]-vertices[north+1],bz=vertices[south+2]-vertices[north+2];
       const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;
       const s=2047*(y<0?-1:1)/(Math.abs(x)+Math.abs(y)+Math.abs(z)||1);
       vertices[4*cursor+3]=Math.round(2048+x*s)+4096*Math.round(2048+z*s);
     }
   }
   return {key:'distant',vertices,indices,layout:[3,1],strip:true,terrainTiles:new Float32Array(boxes)};
 }
 // Continue the same ocean shader and swell to the far horizon.
 // The far terrain still supplies silhouettes of the distant headlands.
 function shelf(){
   const v=[],idx=[];
   function sea(x,z,X,Z,u,w){
     const start=v.length/4;
     for(let j=0;j<=w;j++)for(let i=0;i<=u;i++){
       v.push(mix(x,X,i/u),-244,mix(z,Z,j/w),0);
       if(i===u||j===w)continue;
       const k=start+j*(u+1)+i;
       idx.push(k,k+u+1,k+1,k+1,k+u+1,k+u+2);
     }
   }
   sea(-10600,2320,10600,11140,21,11);
   sea(-2048,310,-10600,2320,11,8);
   sea(2048,-1776,10600,2320,11,16);
   return {key:'water',vertices:new Float32Array(v),indices:new Uint32Array(idx),layout:[3,1]};
 }
 // Stable public feature names travel with the actual meshes through
 // visibility testing, including separate ceilings and interiors.
 function labelled(name,...meshes){
   for(const m of meshes)if(!m.feature)m.feature=name;
   return meshes;
 }
 W.labelled=labelled;
 // Stop between independent builders. The browser can keep the globe
 // spinning and answer input while these same meshes are assembled.
 function* sceneParts(field){
   const pieces=[];
   for(const group of sceneMeshes(field)){
     pieces.push(...group);
     yield group;
   }
   field.orbitTop=yield* orbitHeights(pieces);
 }
 function* sceneMeshes(field){
   const [land,water]=yield* groundSteps(field);
   yield [horizon(field),land];
   const {architecture,plantings}=W.structures(field);
   yield labelled('torii',architecture);
   const {rock,shore}=W.banks(field,plantings);yield [];
   const scenery=yield* W.geologySteps(field,plantings);yield [];
   scenery.push(...W.falls(field,plantings));yield [];
   const seabed=W.seabed(field);yield [];
   yield labelled('rainbow-bridge',W.rainbow(field));
   yield labelled('grand-gate-closed',...W.gate(field));
   yield labelled('gate-walk',...W.promenade(field));
   yield labelled('avenue',...W.avenue(field));
   yield labelled('west-garden-walk',...W.west(field));
   yield W.loggias(field);
   yield labelled('lake-walk',...W.lakeside(field));
   yield labelled('moorish-oasis',...W.oasis(field));
   yield W.ridgeStone(field);
   yield labelled('cathedral',...W.citadel(field));
   yield labelled('cathedral-interior',...W.nave(field));
   yield labelled('canyon-path',...W.mesa(field));
   yield labelled('sun-kiva-exterior',...W.kiva(field));
   yield labelled('kiva-interior',...W.hearth(field));
   yield labelled('desert-canyon',...W.phantasm(field));
   yield labelled('zen-pagoda',...W.pagoda(field,shore));
   yield labelled('pagoda-interior',...W.meditation(field));
   yield labelled('guardian',...W.guardian(field));
   yield labelled('kaya-island',...W.island(field));
   yield labelled('kaya-causeway',...W.causeway(field));
   yield labelled('central-plaza',...W.plaza(field,plantings));
   yield W.visitors(field);
   yield [...W.wildlife(field),rock,...scenery];
   yield W.tidelands(field);
   yield W.riverGarden(field,shore);
   const planted=W.youngTrees(field,trees(field,plantings));
   W.settleTrees(field,planted);yield [];
   yield W.grove(field,planted);
   yield seabed;
   yield W.pondlife(field,rock,seabed,scenery);
   yield W.cetaceans(field);
   yield W.twilight(field);
   yield W.midwater(field);
   yield W.deepOcean(field);
   yield W.seep(field);
   yield W.fetchBank(field);
   yield W.previewCourts(field);
   yield [water,shelf()];
 }
 // The height field ends at the soil. Some firs stand on overhanging
 // rock shelves and the belfries rise well above their adjoining roofs.
 // Index their actual placements once, in eight-metre cells. A flight
 // planning query then costs one read, independent of the forest size.
 function flightHeights(meshes){
   const tops=new Uint16Array(512*512);
   const ix=x=>Math.max(0,Math.min(511,Math.floor((x+2048)/8)));
   const iz=z=>Math.max(0,Math.min(511,Math.floor((z+1776)/8)));
   for(const m of meshes){
      const tree=m.key==='grove';
      // A ridge outcrop can be quite tall, but it tapers on all sides.
      // Rasterize its real profile instead of a full bounding column
      // that could force a false climb above an adjacent stream.
      if(m.key==='crag'){
         const s=m.shape,v=m.vertices,step=m.shapeLayout.reduce((a,b)=>a+b);
         const stride=m.layout.reduce((a,b)=>a+b);
         for(let i=0;i<v.length;i+=stride){
            const c=v[i+3]*v[i+5],t=v[i+4]*v[i+5];
            for(let j=0;j<s.length;j+=step){
               const x=ix(v[i]+s[j]*c+s[j+2]*t),z=iz(v[i+2]+s[j+2]*c-s[j]*t);
               const h=Math.ceil(v[i+1]+s[j+1]*v[i+5]+6);
               const slot=z*512+x;
               if(h>tops[slot])tops[slot]=h;
            }
         }
         continue;
      }
      if((!tree&&m.key!=='inlay')||!m.shape||!m.instances)continue;
      const step=m.shapeLayout.reduce((a,b)=>a+b,0);
      const stride=m.layout.reduce((a,b)=>a+b,0);
      const v=m.vertices,s=m.shape;
      let top=0,r2=0;
      for(let i=0;i<s.length;i+=step){
         top=Math.max(top,s[i+1]);
         r2=Math.max(r2,s[i]*s[i]+s[i+2]*s[i+2]);
      }
      // Lower features are already covered by the terrain margin.
      if(!tree&&top<22)continue;
      const radius=Math.sqrt(r2)*(tree?1.16:1)+(tree?.12*top:0);
      for(let i=0;i<v.length;i+=stride){
         const scale=v[i+(tree?3:5)],y=Math.ceil(v[i+1]+top*scale+5);
         if(y<=0||tree&&scale<6)continue;
         const x=v[i],z=v[i+2],r=2+radius*scale;
         const lo=ix(x-r),hi=ix(x+r),end=iz(z+r);
         for(let row=iz(z-r);row<=end;row++){
            const stop=row*512+hi;
            for(let k=row*512+lo;k<=stop;k++)if(tops[k]<y)tops[k]=y;
         }
      }
   }
   return (x,z)=>tops[iz(z)*512+ix(x)];
 }
 // Keep exterior orbits on this side of the selected subject. Inside
 // the physical limit a narrower lens takes over smoothly from the dolly.
 const orbitStops=[
   [-120,37,845,30],[0,61,540,26],[0,103,-70,45],
   [-790,122,-40,22],[-883,187,-430,58],[-959,239,-749,17],
   [586,346,-982,88],[1235,87,150,32],[1007,41,1358,18],
   [1110,49,1230,25],[1190,45,1410,39],
   [250,215,-880,62],[304,388,-1378,55],[1104,121,-164,39],[-1142,150,385,76]
 ];
 function exteriorRadius(x,y,z,r){
    if(r>=105)return r;
    let limit=0;
    for(const [u,v,w,span] of orbitStops){
       const q=((x-u)**2+(z-w)**2+(y-v)**2)/(span+8)**2;
       if(q<1)limit=Math.max(limit,span*(1-q*q*(3.-2.*q)));
    }
    const ease=limit*.22;
    return Math.abs(r-limit)<ease?Math.max(r,limit)+(ease-Math.abs(r-limit))**2/(4*ease):Math.max(r,limit);
 }
 // From upstream the wall hides the centre of a falling sheet. Carry
 // the orbit round the lip and let it look over the edge, keeping the
 // visitor's bearing and the original approach from the pool.
 let sills;
 function followCrest(view,eye,target,dist){
    const east=view[0]< -940&&view[2]>85;
    const axis=east?0:2,forward=east?Math.sin(view[3]):Math.cos(view[3]);
    if(!east&&view[2]>-85||forward>.834)return;
    sills??=[
      ['waterfall',EV.geography.waterEdges.find(e=>e.id==='great-cataract').points[0]],
      ['upper-falls',EV.headwaters.falls[0]],
      ['mirror-cascade',EV.headwaters.mirrorInlet.falls[0]],
      ['west-falls',EV.headwaters.westernBranch.falls[0]]
    ];
    for(const [name,lip] of sills){
       const p=presets[name],r=Math.hypot(view[0]-p[0],view[1]-p[1],view[2]-p[2]);
       if(r>64)continue;
       const t=clamp((.834-forward)/.815,0,1)*clamp((64-r)/46,0,1);
       const w=t*t*(3-2*t),height=lip[1]-p[1];
       const shift=w*(lip[axis]+6-p[axis]);
       target[1]+=w*(height-1.3);target[axis]+=shift;
       eye[axis]+=shift;
       eye[1]+=w*(height+dist*Math.max(0,.814-Math.sin(view[4])));
    }
 }
 // As the visitor zooms in, move the point of interest from the whole
 // silhouette to a detail. Panning away or circling behind an entrance
 // smoothly restores the visitor's own aim.
 function frameDetail(view,target,portrait){
    const [x,y,z,yaw,,range]=view;
    if(range>85)return 1;
    function follow(base,near,start,end,width,entrance=false){
       const advance=clamp((start-range)/(start-end),0,1);
       const offset=((x-base[0])**2+(y-base[1])**2+(z-base[2])**2)/(width*width);
       const turn=entrance?clamp((Math.cos(yaw)-.52)*3.1,0,1):1;
       const t=advance*Math.max(0,1-offset)*turn;
       const w=t*t*(3-2*t);
       for(let j=0;j<3;j++)target[j]+=w*(near[j]-base[j]);
       return w;
    }
    if(z>1340&&x<1036&&x>980){
       const w=follow(presets['kaya-island'],closeups['kaya-portrait'].center,31,12,13);
       target[0]-=.62*w*portrait;
       return 1+(.623+.442*portrait)*w;
    }
    if(x>1165&&x<1215&&z>1380){
       const w=follow(presets['baal-temple'],[1190,38.37,1426.61],58,20,18,true);
       return 1+.368*w;
    }
    if(x<-855&&x>-916&&z<-390&&z>-469){
       const w=follow(presets['sun-kiva'],[-900,184.51,-399.47],85,34,24,true);
       return 1+1.13*w;
    }
    return 1;
 }
 // A sparse grid of the stonework the renderer actually draws. A
 // footprint stores the highest solid face, not a full copy of the mesh.
 function* orbitHeights(meshes){
    const tiles=Array(128*128);
    function stamp(x,h,z,trunk=false){
       if(h<=0)return;
       const u=(x+2048)>>1,v=(z+1776)>>1;
       if(u<0||v<0||u>2047||v>2047)return;
       const t=(u>>4)+((v>>4)<<7),j=(u&15)+((v&15)<<4);
       const tile=tiles[t]||(tiles[t]=new Uint16Array(256));
       const sampled=tile[j];
       if(trunk&&sampled&&sampled<32768)return;
       if((!trunk&&sampled>=32768)||h*16>(sampled&32767))tile[j]=Math.ceil(h*16)|(trunk?32768:0);
    }
    for(const m of meshes){
       if(m.key==='trees'){
          const v=m.vertices;
          // Keep out of the bole but allow the lens under an overhanging crown.
          for(let i=0;i<v.length;i+=6){
             if(!(i%98304))yield [];
             stamp(v[i],v[i+1]+v[i+3]*.675,v[i+2],true);
          }
          continue;
       }
       if(!['craft','prism','mosaic','crystal','lifeBark','gateDoor','fresco','husky','inlay','outcrop','crag','arbor'].includes(m.key))continue;
       // Swimmers and the open viewing decks have their own limits.
       if(m.feature?.startsWith('underwater-'))continue;
       yield [];
       const n=m.layout.reduce((a,b)=>a+b),v=m.vertices;
       if(m.instances){
          const s=m.shape;
          if(!s)continue;
          const step=m.shapeLayout.reduce((a,b)=>a+b);
          let h=0,r=0;
          for(let i=0;i<s.length;i+=step){
             h=Math.max(h,s[i+1]);r=Math.max(r,s[i]*s[i]+s[i+2]*s[i+2]);
          }
          // A roof can be forty metres across yet have only four
          // vertices. Cover the interior of each broad face as well
          // so the orbit cannot fall through the middle of a roof.
          const roof=[];
          if(m.key==='inlay'&&r>2.25&&m.indices){
             let largest=0;
             for(let i=0;i<v.length;i+=n)largest=Math.max(largest,v[i+5]);
             const nd=m.indices;
             for(let i=0;i<nd.length;i+=3){
                const a=nd[i]*step,b=nd[i+1]*step,c=nd[i+2]*step;
                const span=(a,b)=>(s[a]-s[b])**2+(s[a+2]-s[b+2])**2;
                const extent=Math.max(span(a,b),span(a,c),span(b,c))*largest*largest;
                if(extent<16)continue;
                const count=Math.ceil(Math.sqrt(extent)/3.06);
                for(let j=0;j<=count;j++)for(let k=0;k<=count-j;k++){
                   for(let d=0;d<3;d++)roof.push((s[a+d]*(count-j-k)+s[b+d]*j+s[c+d]*k)/count);
                }
             }
          }
          for(let i=0;i<v.length;i+=n){
             if(!(i%(n*256)))yield [];
             for(let j=0;j<roof.length;j+=3){
                const p=roof[j],q=roof[j+2],scale=v[i+5];
                stamp(v[i]+(p*v[i+3]+q*v[i+4])*scale,v[i+1]+roof[j+1]*scale,
                      v[i+2]+(q*v[i+3]-p*v[i+4])*scale);
             }
             const y=v[i+1]+h*v[i+5];
             if(y<=0)continue;
             const size=Math.sqrt(r)*v[i+5];
             if(size<1.6)stamp(v[i],y,v[i+2]);
             else for(let j=0;j<s.length;j+=step){
                stamp(v[i]+(s[j]*v[i+3]+s[j+2]*v[i+4])*v[i+5],v[i+1]+s[j+1]*v[i+5],
                      v[i+2]+(s[j+2]*v[i+3]-s[j]*v[i+4])*v[i+5]);
             }
          }
       }else{
          for(let i=0;i<v.length;i+=n){
             if(!(i%(n*32768)))yield [];
             stamp(v[i],v[i+1],v[i+2]);
          }
          if(m.key==='craft'||m.key==='mosaic'||m.key==='gateDoor'||m.key==='outcrop'){
             // Columns and eaves can span many grid cells between corners.
             const nd=m.indices;
             for(let i=0;i<nd.length;i+=3){
                if(!(i%98304))yield [];
                for(let side=0;side<3;side++){
                   const a=nd[i+side]*n,b=nd[i+((side+1)%3)]*n;
                   const dx=v[b]-v[a],dz=v[b+2]-v[a+2];
                   if(dx*dx+dz*dz<36.)continue;
                   const steps=Math.ceil(Math.sqrt(dx*dx+dz*dz)/4);
                   for(let j=1;j<steps;j++){
                      const r=j/steps;
                      stamp(v[a]+r*dx,v[a+1]+r*(v[b+1]-v[a+1]),v[a+2]+r*dz);
                   }
                }
             }
          }
       }
    }
    return (x,h,z,range=200)=>{
       if(h>813)return h;
       const a=x+2048,b=z+1776;
       let top=h;
       for(let i=Math.max(0,(a-34)>>1);i<=Math.min(2047,(a+34)>>1);i++){
          for(let j=Math.max(0,(b-34)>>1);j<=Math.min(2047,(b+34)>>1);j++){
             const tile=tiles[(i>>4)+((j>>4)<<7)];
             if(!tile){j|=15;continue}
             const t=tile[(i&15)+((j&15)<<4)];
             const level=(t&32767)/16+1.98;
             if(!t||level<=top)continue;
             const d=Math.sqrt((i*2+1-a)**2+(j*2+1-b)**2);
             const gap=level-h;
             const q=t>=32768?clamp((d-2.8)/Math.min(13.,1.31+.041*gap*gap),0,1):
                clamp((d-3.02-Math.min(2.29,.34*gap))/Math.min(27.,Math.max(3.6,.51*range-11.63),3.9+.91*gap),0,1);
             top=Math.max(top,h+gap*(1-q*q*(3-2*q)));
          }
       }
       return top;
    };
 }

 function scene(field,parts=sceneParts(field)){
   const meshes=Array.from(parts).flat();
   field.flightTop=flightHeights(meshes);
   return meshes;
 }
 // Orbit centre [x,y,z], yaw measured east of south, tilt above horizontal.
 // Original tributary and waterfall north of Mirror Lake. Both camera
 // stops use the drainage model. Neither represents a catalog district.
 W.inletSites=[
    {id:'mirror-cascade',name:'Mirror Cascade',position:[1104,121,-164],
     text:'The river drops 114 meters into a spray-filled pool. Follow the current toward Mirror Lake or fly uphill to its source.'},
    {id:'western-spring',name:'Ridge Spring',position:[-1392,319,192],
     text:'This mountain pool feeds West Falls. Follow the river along the ridge or dive among the shallows.'},
   {id:'west-falls',name:'West Falls',position:[-1136,152,392],
     text:'Look east from the cliff toward Rainbow Bridge. The water drops into a deep pool before turning south through Willow Gorge.'},
   {id:'willow-gorge',name:'Willow Gorge',position:[-944,38,432],
     text:'Water from West Falls slows in a wooded basin, then winds through a narrow gorge to the sea.'},
   {id:'high-tarn',name:'High Tarn',position:[1216,248,-824],
     text:'This mountain pool feeds the winding river above Mirror Cascade. Swim in the cool shallows or follow the river back to the lake.'}
 ];
 W.westernSite=(x,z)=>x< -827&&x> -1533&&z>88&&z<964?
    (x< -1224?'western-spring':x< -1014&&z<508?'west-falls':'willow-gorge'):null;
 W.inletSite=(x,z)=>x>896&&z< -59&&z> -925?(z< -480?'high-tarn':'mirror-cascade'):W.westernSite(x,z);
 const presets={
   'lake-walk':[563.71,72.933,376.87,2.678,.0973,48.51],
   'west-garden-walk':[-337,101.41,-43,1.984,.25,141.926],
   estuary:[190,8,975,.698,.296,314],
   // Same eye and look direction, with the pivot on the visible
   // shoulder of the spring so panning never starts below ground.
   'alpine-spring':[466.934922,568.779628,-1498.558946,.09,1.095,378],
   'upper-falls':[304,388,-1378,-.137,.259,336],
   'headwater-reservoir':[320,367,-1197,-.077,.386,501],
   'valley-overview':vista([-32,656,1742,-16,104,226]),
   'rainbow-bridge':[.31,61.532,540.46,1.88,.232,92.51],
   'rainbow-river':[96,56,519,1.796,.084,97],
   'sea-landing':vista([-232,50,1017,-118,19,895]),
   'grand-gate-closed':[-120,35.261,845,.003,-.129,75],
   // Continue toward the doors as they open, ready to pass through.
   'grand-gate-open':[-120,34.67,845,.003,-.149,70],
   // The spreading lower crown extends south of the bowl. Keep the
   // natural arrival outside the branches at every screen shape.
   'central-plaza':[0,102.712,-70,.421,.125,72.848],
   'moorish-oasis':[-790,121.703,-40,0,.144,128.84],
   'sun-kiva':[-883,187,-430,-.517,.172,115.31],
   'phantasm-tree':[-958.7,239.46,-749,2.581,.168,111.3],
   'cathedral':[586,346,-982,.75565,.19315,338.816],
   'waterfall':vista([581,351,-327,250,215,-880]),
   'fern-crossing':vista([225,124,-358,197,131,-480]),
   'plunge-pool':[244,119,-729,-.48,.39,253],
   'mirror-lake-aerial':[907,64,131,.296,.766,792],
   'western-spring':vista([-1461,374,111,-1375,316,213]),
   'west-falls':vista([-788,158,471,-1142,150,385]),
   'willow-gorge':vista([-871,172,621,-961,71,433]),
   'mirror-cascade':vista([1045,114,50,1104,121,-164]),
   'high-tarn':vista([1248.36,266.24,-873,1200,253,-790]),
   'mirror-lake':vista([1076.25,66.42,367,1164.5,82.422,119]),
   'koi-shallows':[682,64,145,-1.32,.34,156],
   'zen-pagoda':vista([1104.6,71.48,265.513,1234.542,87.238,149.684]),
   'kaya-causeway':vista([902.6,36.027,825.6,841.9,14.485,754.86]),
   'kaya-island':vista([971.294,53.477,1364.182,1008.21,43.861,1359.18]),
   'starlight-pavilion':vista([1110.72,43.264,1294.732,1110,48.762,1230]),
   'baal-temple':vista([1167.132,42.321,1507.23,1190,44.731,1410]),
   'memorial-shelf':[1050,0,1600,.3,.6,475],
   'coral-reef':[1320,0,1710,.4,.6,595],
   abyss:[1510,0,1880,.25,.55,708]
 };
 function preset(id){
   const site=EV.geography.scenes.find(p=>p.id===id)?.site||id;
   return [...(presets[id]||presets[site]||presets['valley-overview'])];
 }
 // Guided passages are curves through the same 3D space as free flight.
 // Every shot has a camera position and a separate point to look towards.
 const routes={
   'central-plaza':{
     to:'west-garden-walk',label:'West walk',duration:16160,
     shots:[
       [8.416,112.829,-6.106,1.163,97.641,-69.021],
       [-9.549,119.691,-7.578,-4.719,98.346,-69.527],
       [-26.337,125.011,-13.739,-13.186,99.217,-69.712],
       [-43.881,129.164,-26.515,-39.888,97.584,-65.349],
       [-56.778,128.114,-45.368,-82.656,94.712,-61.423],
       [-66.873,121.293,-60.214,-118.163,92.946,-60.069],
       [-75.044,112.153,-72.729,-148.351,91.403,-60.003],
       [-94.698,100.823,-68.421,-168.153,90.791,-58.399],
       [-111.113,94.85,-66.262,-171.35,90.28,-57.625],
       [-129.51,92.752,-63.313,-179.476,90.443,-58.698],
       [-150.14,94.571,-60.77,-209.721,93.152,-53.691],
       [-171.461,102.612,-58.834,-242.331,95.813,-45.211],
       [-186.413,116.111,-62.789,-276.132,96.244,-36.727],
       [-197.18,128.721,-80.546,-311.317,99.023,-39.881]
     ]
   },
   'west-garden-walk':{
     to:'moorish-oasis',label:'To the oasis',duration:22800,
     shots:[
       [-239.161,139.541,-113.127,-352.38,102.117,-39.237],
       [-275.713,141.29,-106.504,-384.738,102.07,-36.114],
       [-310.126,137.335,-77.671,-410.624,101.739,-41.874],
       [-335.917,126.787,-49.265,-426.713,101.476,-40.773],
       [-360.732,117.629,-36.687,-442.544,101.912,-38.69],
       [-391.578,109.583,-37.041,-468.357,100.878,-36.001],
       [-428.293,102.402,-37.234,-490.672,99.106,-33.217],
       [-461.607,99.933,-36.222,-524.722,96.784,-28.997],
       [-492.231,99.285,-33.499,-551.729,98.731,-18.627],
       [-524.617,101.337,-27.241,-584.027,103.489,-4.676],
       [-559.203,105.912,-16.721,-609.834,105.554,4.139],
       [-589.285,109.848,-3.282,-643.443,109.724,18.548],
       [-619.127,116.957,8.268,-677.374,113.399,36.352],
       [-653.372,127.181,22.815,-716.693,116.191,56.092],
       [-685.143,138.381,42.593,-764.224,118.912,53.82],
       [-707.439,149.293,68.957,-783.381,122.789,18.756],
       [-728.13,153.823,88.68,-789.379,124.241,-27.151],
       [-752.814,150.141,99.012,-790.211,122.141,-39.217],
       [-774.769,143.627,93.124,-790,121.52,-47.126]
     ]
   },
   // Separate outbound and inbound banks keep the camera looking
   // into each bend on the optional river journey.
   'alpine-spring':{
     to:'upper-falls',label:'To Upper Falls',duration:24000,
     shots:[
       [504,827,-1388,491,557,-1564],
       [505,759,-1469,517,579,-1621],
       [476,693,-1517,452,565,-1600],
       [423,652,-1524,341,553,-1556],
       [368,615,-1508,293,532,-1489],
       [325,588,-1479,291,494,-1439],
       [297,555,-1436,293,449,-1379],
       [272,515,-1363,284,366,-1306],
       [239,470,-1293,297,323,-1250],
       [191,441,-1214,291,304,-1187],
       [146,438,-1134,271,310,-1121],
       [134,451,-1065,234,325,-1066],
       [150,468,-1010,246,332,-1097],
       [188,482,-988,273,360,-1185],
       [229,487,-996,293,376,-1296]
     ]
   },
   'upper-falls':{
     to:'headwater-reservoir',label:'To reservoir',duration:17900,
     shots:[
       [238,483,-1104,295,391,-1381],
       [190,489,-1156,250,374,-1378],
       [112,503,-1156,117,389,-1267],
       [58,535,-1095,89,407,-1091],
       [48,574,-991,144,427,-949],
       [70,598,-878,271,423,-902],
       [121,610,-780,356,420,-976],
       [181,609,-704,381,391,-1083],
       [240,598,-683,355,379,-1161]
     ]
   },
   'headwater-reservoir':{
     to:'waterfall',label:'To Great Cataract',duration:21300,
     shots:[
       [329,525,-788,378,327,-1056],
       [389,468,-820,511,318,-1008],
       [473,428,-838,599,355,-939],
       [581,409,-826,679,364,-854],
       [672,395,-765,741,310,-742],
       [720,384,-670,704,258,-542],
       [727,367,-554,606,217,-447],
       [700,351,-445,443,185,-444],
       [656,345,-377,289,178,-515],
       [614,345,-345,193,183,-617]
     ]
   },
   'waterfall':{
     to:'waterfall-lake',label:'To Mirror Lake',duration:32200,
     shots:[
       [384,286,-518,150,181,-738],
       [317,246,-562,146,156,-651],
       [249,196,-578,144,128,-543],
       [203,165,-553,178,116,-465],
       [196,146,-506,218,104,-405],
       [211,134,-438,245,105,-351],
       [239,119,-368,292,96,-284],
       [283,111,-299,364,91,-221],
       [338,105,-242,427,85,-163],
       [402,101,-184,487,79,-107],
       [469,93,-121,563,72,-37],
       [537,84,-56,625,69,22],
       [619,77,11,729,68,88],
       [716,82,93,835,74,169],
       [788,88,186,920,72,213],
       [844,94,260,982,75,214],
       [924,103,344,1064,78,223],
       [993,103,384,1112,78,174],
       [1043,104,391,1137,81,143],
       [1067,90,380,1153,82,126],
       [1075,76,372,1160,82,121]
     ]
   },
   'waterfall-lake':{
     to:'rainbow-river',label:'To Rainbow River',duration:21200,
     shots:[
       [1090,74,342,1161,81,115],
       [1081,82,308,1153,80,100],
       [1039,87,279,1134,79,81],
       [991,88,254,1096,78,73],
       [931,96,211,1009,76,57],
       [884,117,176,866,76,61],
       [837,132,182,752,75,136],
       [789,136,209,693,72,240],
       [728,124,257,650,72,330],
       [659,111,311,581,69,371],
       [600,96,356,510,66,405],
       [530,79,396,427,65,437],
       [461,76,427,339,62,474],
       [387,74,452,268,59,492],
       [302,69,476,206,57,499],
       [244,65,491,142,55,513]
     ]
   },
   'rainbow-river':{
     to:'rainbow-bridge',label:'To bridge',duration:5920,
     // The bridge sits farther back on narrow screens. Bend the
     // approach between the real eyes to avoid passing the landing.
     relative:true,shots:[[.23,-4.4,1],[.48,-8,1.3],[.74,-6,.8]]
   },
   estuary:{
     to:'kaya-causeway',label:'Along the coast',duration:21300,
     shots:[
       [390,121,1152,232,12,957],
       [421,129,1098,318,9,916],
       [463,121,1055,458,12,892],
       [516,107,1021,601,12,898],
       [588,71,982,734,9,884],
       [662,46,941,799,14,867],
       [724,25,885,849,15,899],
       [804,39,851,873,16,962],
       [881,58,867,883,17,986],
       [948,63,890,877,17,933],
       [984,64,879,866,17,854],
       [968,56,850,858,15,790],
       [938,47,834,854,15,757]
     ]
   },
   'rainbow-bridge':{
     to:'central-plaza',label:'Cross to plaza',duration:22100,
     shots:[
       [91.457,82.357,552.39,0,62.134,541.545],
       [83.333,82.836,580.131,0,60.836,540],
       [64.726,80.114,608.671,0,60.387,540],
       [42.875,78.196,629.112,0,60.084,540],
       [16.44,71.223,637.36,0,60.667,540],
       [3.179,63.361,626.915,0,61.387,552],
       [.283,57.866,606.197,0,62.616,554],
       [.12,57.196,590.06,-.079,64.583,545],
       [.018,59.441,576.782,.496,66.441,539],
       [-.612,62.267,564.235,1.819,67.484,538],
       [-1.18,64.622,554.281,3.618,67.31,538],
       [-1.341,65.163,546.434,6.822,66.445,533.712],
       [-.723,65.216,538.63,7.734,62.554,522.891],
       [.678,64.727,530.488,3.783,58.221,495.31],
       [1.541,62.967,516.779,1.18,54.782,475],
       [1.13,60.283,501.821,0,56.013,461],
       [.287,59.292,482.74,0,58.012,428.134],
       [0,60.332,458.392,0,63.116,381],
       [0,62.141,429.081,0,66.191,343],
       [1.422,65.319,396.351,0,70.16,295],
       [2.613,70.634,359.276,0,77.156,251],
       [1.418,74.837,320.21,0,81.29,209],
       [0,80.17,276.051,0,84.663,164],
       [-2.324,85.133,231.866,0,87.313,108],
       [-3.016,89.07,191.541,0,91.476,57.015],
       [-1.378,91.052,152.126,0,94.815,5.94],
       [.12,92.197,116.454,0,96.654,-36.51],
       [0,92.741,83.216,0,98.231,-64],
       [.434,95.366,54.116,0,99.356,-70],
       [3.012,100.647,27.855,0,99.991,-70],
       [10.239,105.883,5.969,0,98.249,-70],
       [16.301,108.349,-4.719,0,96.982,-70]
     ]
   },
   'underwater-coral-reef':{to:'underwater-abyss',label:'Go deeper'},
   'kaya-causeway':{
     to:'starlight-pavilion',label:'Cross to Kaya',duration:23000,frameEnd:true,
     shots:[
       [895,48,785,849,21,720],
       [896,61,739,846,26,693],
       [905,69,692,853,26,673],
       [901,62,652,851,24,680],
       [877,49,634,850,23,687],
       [857,33,641,849,19,697],
       [850,22,665,850,17,718],
       [850,18,695,850,15,744],
       [849.342,16.549,724.73,847.096,14.183,775.493],
       [847.946,15.437,763.428,850.49,14.614,829.471],
       [848.147,14.721,806.32,855.602,14.173,865.493],
       [853.949,14.078,856.719,865.78,13.617,927.417],
       [861.414,14.387,906.927,878.236,14.498,985.273],
       [873.142,16.58,961.342,891.278,13.762,1031.28],
       [888.107,19.159,1019.05,914.63,17.32,1096.284],
       [903.749,22.128,1067.533,943.245,16.309,1125.092],
       [922.32,25.492,1113.167,992.638,14.704,1154.982],
       [966.31,31.372,1144.228,1073.292,31.773,1209.534],
       [989,44,1190,1106,47,1231],
       [1004,55,1231,1109,46,1230],
       [1024,61,1268,1110,46,1230],
       [1052,59,1295,1110,46,1230],
       [1084,52,1309,1110,47,1230],
       [1101,46,1308,1110,48,1230]
     ]
   },
   'starlight-pavilion':{
     to:'kaya-island',label:'To guardian',duration:13200,
     shots:[
       [1125.293,48.421,1281.341,1110,47.846,1230],
       [1110.714,57.047,1262.796,1084.024,43.814,1238.863],
       [1084.607,61.745,1253.708,1037.336,38.189,1267.741],
       [1050.415,59.756,1261.944,994.123,37.714,1320.894],
       [1016.012,53.025,1284.785,986.561,39.244,1346.242],
       [982.748,48.491,1306.726,996.756,41.736,1355.835],
       [960.824,49.136,1331.224,1006.347,42.736,1359.809],
       [956.106,52.093,1351.38,1008.176,43.19,1359.315],
       [963.269,53.131,1361.23,1008.211,43.73,1359.168]
     ]
   },
   'grand-gate-open':{
     to:'rainbow-bridge',label:'To bridge',duration:11600,
     shots:[
       [-119.8,25.68,890,-120,30.05,842],
       [-120,24.56,865,-120,25.5,821],
       [-120,24.236,845,-120,23.516,800],
       [-120,25.455,818,-118,30.157,770],
       [-120,30.227,789,-105,37.245,743],
       [-118,43.942,762,-89,41.56,731],
       [-100.36,56.135,738,-68,42.73,700],
       [-80,56.741,715,-45,39.35,674],
       [-59.022,48.792,694.37,-24,39.236,658],
       [-38,46.98,669,-1.277,45.209,626],
       [-11.7,55.042,646,17.538,55.923,592.175],
       [19.861,73.452,628,9.757,59.449,552.496],
       [55.185,84.552,604,3.75,57.764,540],
       [90.229,86.467,573.355,0,60.214,540],
       [100.63,84.26,544.671,0,62.127,541.07]
     ]
   }
 };
 // The sea-level return and the initial descent share the same final
 // approach. The gate is already closed by the time the viewer reaches it.
 const gateApproach=[
   [-148,107,1161,-102,29.32,861],[-144,62,1087,-112,29.361,854],
   [-129,37,1021,-119.793,30.655,848],[-118.16,29.784,967.6,-122.15,32.972,845]
 ];
 routes['valley-overview']={
   to:'grand-gate-closed',label:'To the gate',duration:21000,
   // Descend directly from the current overlook. A former high panorama
   // started behind it and made the first move fly out over the ocean.
   shots:[
      [-54,593,1668,-35,95,329],[-79,511,1583,-58,84,421],
      [-105,411,1492,-79,73,487],[-127,322,1403,-95,58,570],
      [-144,241,1310,-105,42,671],
      [-150,169,1231,-107,33,772],
      ...gateApproach
   ]
 };
 // Approach from the west, keeping the staircase and the gate in view.
 routes['valley-overview'].branch={
   to:'sea-landing',label:'By sea',duration:21400,shots:[
      [-83,584,1658,-39,99,334],[-144,473,1559,-64,87,442],
      [-201,349,1448,-88,66,562],[-247,237,1334,-106,43,689],
      [-273,148,1222,-117,29,806],[-269,88,1127,-122,23,873],
      [-249,62,1062,-122,21,892]
   ]
 };
 routes['sea-landing']={
   to:'grand-gate-closed',label:'To the gate',duration:10400,shots:[
      [-218,43,1011,-122,21,890],[-191,33,1001,-122,22,883],
      [-155,26,987,-120,26,864],[-129,24.6,966,-120,29,850],
      [-121,24.1,946,-120,33.12,848]
   ]
 };
 routes['kaya-island']={
   to:'baal-temple',label:'To the temple',duration:16200,
   shots:[
      [982.623,51.23,1366.715,1008.377,44.263,1359.68],
      [992.05,49.149,1371.61,1009.286,44.839,1359.725],
      [1002.64,48.66,1379.651,1029.06,38.245,1363.602],
      [1025.041,48.212,1398.692,1085.755,29.034,1397.389],
      [1046.788,43.834,1424.325,1147.817,28.363,1418.231],
      [1065.351,36.812,1451.41,1185.419,41.039,1414.57],
      [1088.781,31.417,1480.057,1189.625,46.412,1411.357],
      [1112.295,34.816,1500.387,1190.737,45.934,1411.835],
      [1139.368,42.421,1512.79,1190.115,45.472,1411.173],
      [1158.472,43.763,1512.249,1190.43,45.178,1410.794]
   ]
 };
 routes['baal-temple']={
   to:'grand-gate-closed',label:'Return to gate',duration:31900,
   shots:[
     [1161,49,1486,1178,46,1403],
     [1144,60,1462,1127,41,1384],
     [1112,72,1447,1047,41,1365],
     [1076,78,1444,1007,38,1358],
     [1022,70,1441,969,35,1340],
     [967,55,1433,908,19,1310],
     [911,43,1412,821,10,1291],
     [849,53,1389,738,10,1250],
     [773,82,1354,608,24,1116],[697,109,1283,492,18,1009],
     [607,103,1202,380,12,999],[522,74,1163,321,10,1041],
     [437,38,1167,271,7,1079],[350,24,1194,207,6,1046],
     [261,33,1231,147,12,968],[161,57,1268,93,14,898],
     [65,99,1289,54,17,837],[-32,126,1278,-3,24,822],
     [-107,131,1237,-77,28,838],
     ...gateApproach
   ]
 };
 // Circle the canyon tree before crossing the wash. The flight climbs
 // beside the lower falls and meets the cathedral approach above the stairs.
 const rise=[
    [80,198,-634,250,205,-790],
    [163,204,-677,337,232,-772],
    [265,248,-683,422,255,-735],
    [368,298,-657,526,291,-672],
    [479,357,-609,655,349,-644],
    [596,399,-565,753,389,-671],
    [716,419,-559,823,388,-728],
    [803,422,-597,813,373,-824],
    [850,422,-653,699,352,-932],
    [852,420,-702,624,348,-969]
 ];
 routes['desert-canyon']={
   to:'cathedral',label:'Across the valley',duration:37900,
   shots:[
     [-910,264,-789,-946,242,-690],[-904,280,-733,-876,250,-635],
     [-870,307,-666,-792,257,-588],[-810,329,-616,-686,230,-577],
     [-732,330,-581,-541,207,-602],[-642,302,-570,-423,189,-610],
     [-559,260,-570,-345,173,-579],[-460,217,-567,-226,170,-569],
     [-364,198,-557,-138,163,-579],[-250,205,-551,-32,164,-603],
     [-133,208,-553,106,169,-692],[-24,194,-588,195,183,-775],
     ...rise
   ]
 };
 // Same lake and shoreline. A rising arc connects the lakeside to
 // an overlook that frames the inlet, outflow and eastern pavilion.
 const lakeRise=[
    [1077,77,373,1160,82,121],
    [1079,98,387,1150,82,122],
    [1068,123,440,1114,78,128],
    [1024,179,501,1060,73,132],
    [1024,282,566,996,69,135],
    [1046,416,630,934,66,134],
    [1068,542,665,913,64,132]
 ];
 routes['waterfall-lake'].branch={
    to:'mirror-lake-aerial',label:'From above',duration:20400,shots:[
      [1103,79,316,1209,81,148],
      [1141,102,279,1271,82,133],
      [1204,144,267,1354,119,215],
      [1291,206,289,1418,141,328],
      [1371,279,367,1417,133,453],
      [1418,365,472,1342,161,596],
      [1431,467,592,1237,158,654],
      [1397,569,700,1148,114,594],
      [1315,644,766,1020,94,466],
      [1219,682,775,940,68,323],
      [1147,684,757,906,64,212]
    ]
 };
 // Ascend from the lake past the foot of the smaller falls. Open
 // the sightline over the brink before following the river bends.
 const poolApproach=[
    [1062,571,623,937,68,93],
    [1041,503,531,994,77,24],
    [1013,410,427,1058,83,-39],
    [987,317,324,1090,89,-93],
    [983,227,228,1103,104,-139],
    [999,157,136,1108,115,-159],
    [1021,126,81,1106,119,-162]
 ];
 routes['mirror-lake-aerial']={
    to:'waterfall-lake',label:'Descend to lake',duration:11320,shots:[...lakeRise].reverse(),
    branch:{to:'mirror-cascade',label:'Up the falls',duration:15500,shots:poolApproach}
 };
 routes['mirror-cascade']={
   to:'high-tarn',label:'Follow the river',duration:29000,shots:[
    [1063,119,13,1103,124,-164],
    [1079,134,-27,1104,141,-172],
    [1091,163,-59,1104,159,-184],
    [1098,199,-89,1103,178,-214],
    [1103,226,-132,1118,182,-252],
    [1114,247,-185,1134,185,-294],
    [1128,258,-250,1111,186,-342],
    [1121,264,-313,1091,189,-406],
    [1104,271,-371,1108,194,-455],
    [1097,278,-425,1168,195,-507],
    [1111,285,-478,1199,205,-566],
    [1137,296,-535,1190,213,-635],
    [1147,312,-605,1173,221,-691],
    [1154,314,-667,1187,236,-762],
    [1177,312,-734,1215,246,-807],
    [1216,310,-781,1224,248,-826],
    [1252,305,-819,1223,247,-830],
    [1270,295,-855,1216,249,-823],
    [1261,279,-875,1206,250,-805]
   ],
   branch:{to:'mirror-lake-aerial',label:'Over the lake',duration:26000,shots:[
      [1013,129,1,1089,119,-164],
      [945,170,-28,995,129,-183],
      [848,201,-16,800,127,-136],
      [748,241,57,619,91,116],
      [672,302,161,642,76,280],
      [636,365,303,711,89,403],
      [628,431,440,779,88,458],
      [650,512,589,875,76,436],
      [724,608,705,958,66,353],
      [845,677,772,1023,65,227],
      [955,703,785,993,64,157],
      [1038,694,765,952,64,133]
    ]}
 };
 routes['high-tarn']={
   to:'waterfall-lake',label:'Down to the lake',duration:32600,shots:[
    [1237,265,-851,1199,247,-771],
    [1226,268,-818,1187,235,-733],
    [1203,280,-765,1173,217,-676],
    [1184,287,-711,1188,204,-616],
    [1183,287,-645,1204,202,-554],
    [1198,280,-575,1183,198,-487],
    [1194,271,-511,1131,194,-437],
    [1166,267,-453,1097,188,-379],
    [1132,266,-390,1122,184,-300],
    [1121,267,-330,1134,180,-218],
    [1124,269,-260,1104,167,-137],
    [1118,268,-194,1098,104,-74],
    [1106,258,-126,1082,68,28],
    [1093,239,-57,1031,64,111],
    [1063,217,15,970,64,199],
    [1023,191,91,940,64,284],
    [980,163,164,953,71,342],
    [939,140,234,995,75,389],
    [922,120,287,1055,80,368],
    [931,106,334,1091,82,300],
    [964,92,366,1111,81,222],
    [1013,94,387,1122,81,171],
    [1051,96,384,1141,82,140],
    [1070,86,379,1157,82,123],
    [1076,74,372,1160,82,121]
   ]
 };
 routes.waterfall.branch={
   to:'cathedral',label:'To cathedral',duration:25700,
   shots:[
     [381,302,-457,106,213,-808],
     [308,271,-473,101,207,-802],
     [232,232,-502,125,211,-804],
     [166,201,-551,178,211,-828],
     [141,194,-612,265,202,-800],
     ...rise.slice(1)
   ]
 };
 routes.cathedral={
   to:'alpine-spring',label:'To spring',duration:27800,
   shots:[
     [758,418,-806,602,364,-988],
     [754,405,-847,619,372,-991],
     [736,401,-888,620,371,-995],
     [722,418,-939,620,375,-998],
     [705,443,-992,612,373,-1009],
     [680,461,-1050,606,366,-1027],
     [625,455,-1089,520,340,-1097],
     [566,427,-1122,400,330,-1178],
     [505,390,-1154,314,342,-1271],
     [444,357,-1182,286,367,-1342],
     [392,343,-1203,283,388,-1389],
     [349,358,-1221,298,422,-1403],
     [315,404,-1244,303,463,-1432],
     [293,473,-1272,293,507,-1476],
     [291,543,-1309,278,536,-1522],
     [312,628,-1346,296,539,-1558],
     [341,705,-1368,345,550,-1540],
     [389,782,-1374,400,544,-1531],
     [433,850,-1360,446,533,-1527]
   ]
 };
 routes['moorish-oasis']={
   to:'sun-kiva-exterior',label:'Climb to Sun Kiva',path:'ascent',duration:26900,
   shots:[
      [-766.731,143.45,86.311,-790,121.41,-55.831],
      [-736.287,148.139,87.998,-763.27,123.21,-47.65],
      [-709.183,146.667,76.785,-723.063,122.342,-39.551],
      [-690.663,142.219,55.92,-696.43,117.451,-31.334],
      [19,18.423,92,4.916],[53,8.637,85,4.582],[88,5.732,72,5.163],
      [119,7.365,61,5.483],[151,13.76,56,7.451],
      [-690.783,134.417,-132.378,-729.372,119.143,-161.55],
      [-706.372,140.29,-154.341,-759.7,119.769,-163.911],
      [245,21.43,74,4.52],[292,11.291,71,6.98],[332,6.686,86,5.86],
      [378,4.473,86,4.148],[419,6.528,94,6.197],[468,13.44,103,6.384],
      [517,22.631,98,8.883],[563,28.473,92,7.52],[597,16.531,71,6.233],
      [624,8.731,50,6.146],[651,9.287,46,4.616],
      [-1091.314,186.32,-332.871,-1043.447,178.49,-355.926],
      [-1072.176,197.443,-349.375,-983.723,182.119,-370.111],
      [-1038.739,199.372,-355.581,-937.196,181.095,-387.737],
      [-997.727,205.287,-344.619,-898.443,184.894,-422.995],
      [-965.614,210.124,-326.473,-887.522,187.723,-430.112]
   ]
 };
 routes['sun-kiva-exterior']={
   to:'desert-canyon',label:'To canyon',path:'wash',duration:27220,
   shots:[
      [-915.769,204.149,-335.823,-894.361,186.019,-425.329],
      [-890.923,193.571,-352.533,-904.81,184.262,-420.846],
      [-886.461,188.351,-370.44,-920.345,184.961,-412.594],
      [-903.216,186.442,-381.517,-942.466,183.465,-400.771],
      [-923.371,185.111,-382.318,-953.112,182.686,-412.392],
      [7,5.433,36,3.51],[23,4.151,34,3.445],[44,4.523,42,5.297],
      [74,7.793,56,6.739],[106,13.852,81,8.381],
      [150,10.436,67,5.383],[186,6.859,43,4.57],[217,9.741,44,6.456],
      [245,8.538,73,6.456],[283,5.332,68,4.093],[323,6.217,62,5.54],
      [357,11.216,58,4.552],[389,20.782,54,8.471],
      [-1108.157,235.218,-697.296,-1039.361,219.932,-712.319],
      [-1089.767,247.118,-728.352,-982.368,228.939,-744.431],
      [-1074.292,260.153,-764.437,-964.878,234.272,-750.135],
      [-1047.519,274.298,-801.961,-957.124,237.392,-751.631],
      [-1008.849,280.568,-836.864,-958.171,239.437,-750.911],
      [-967.897,274.391,-856.268,-958.817,238.774,-750],
      [-931.188,266.282,-860.219,-959.559,239.861,-750]
   ]
 };
 // Four numbers on a path are distance travelled, eye height, look-ahead
 // and target height. Coordinates in six-number shots are absolute XYZ.
 routes['central-plaza'].branch={
   to:'lake-walk',label:'Lake walk',path:'east',duration:24700,
   shots:[
      [34.161,115.717,-16.286,3.758,98.621,-69.167],
      [51.094,124.894,-26.873,21.621,98.493,-67.386],
      [65.188,136.419,-43.368,64.411,95.523,-61.792],
      [77.461,136.241,-55.372,124.611,90.886,-59.884],
      [19,37.24,87,5.21],[56,21.41,73,4.32],[93,11.59,62,4.4],
      [130,6.114,58,5.519],[178,6.84,78,8.644],[221,11.761,85,10.39],
      [271,22.266,106,13.69],[329,28.67,96,11.697],[387,19.279,97,5.91],
      [443,10.46,90,5.28],[489,7.861,110,6.86],[537,10.631,124,9.441],
      [490.01,84.15,297.2,563,72.137,377],
      [512.111,92.66,314.856,563,72.347,377],
      [543.161,93.762,314.698,563,72.44,377],
      [569.72,86.29,322.568,564.38,72.711,376.494]
   ]
 };
 routes['lake-walk']={
   to:'zen-pagoda',label:'Along the lake',path:'east',duration:28950,
   shots:[
      [569.115,88.73,332.71,559.389,71.691,375.611],
      [550.52,89.89,338.54,554.842,70.311,368.431],
      [539.949,80.417,343.428,553.982,70.28,368.03],
      [648,5.17,29,2.816],[659,3.877,24,2.324],[670,2.824,22,2.619],
      [681,2.51,24,2.38],[692,2.797,23,2.727],[706,3.129,27,3.31],
      [722,5.785,41,3.981],[747,9.181,61,4.113],
      [779,13.19,73,4.402],[823,12.462,86,5.66],
      [875,6.628,91,4.683],[933,5.574,78,4.967],[988,10.222,99,10.761],
      [898.334,94.42,479.334,1002.147,84.857,426.325],
      [942.638,114.26,462.149,1049.483,80.613,365.553],
      [978.841,116.48,425.734,1100.217,79.438,304.741],
      [1001.795,104.827,379.336,1164.196,74.641,219.141],
      [1016.488,86.362,340.876,1193.874,80.168,184.924],
      [1042.482,73.269,306.549,1210.518,84.969,155.239],
      [1073.372,69.575,283.364,1228.561,86.07,151.881]
   ]
 };
 routes['zen-pagoda']={
   to:'kaya-causeway',label:'To causeway',path:'coast',duration:32100,
   shots:[
     [1134.141,76.814,249.847,1243.161,86.753,152.152],
     [1159.021,89.55,239.613,1247.532,89.193,156.418],
     [1185.464,103.832,217.462,1248.169,90.453,167.334],
     [1207.159,115.764,201.45,1251.27,85.63,194.765],
     [1228.31,119.247,194.626,1273.127,80.384,223.443],
     [1249.125,110.718,203.527,1292.161,81.419,239.134],
     [24,26.761,72,9.03],[51,16.39,73,7.434],[85,8.144,76,6.224],
     [131,6.434,81,5.943],[174,9.39,83,6.462],
     [215,17.382,96,5.837],[267,23.57,86,7.953],
     [314,17.911,78,6.134],[357,10.736,85,6.387],
     [408,8.234,86,7.239],[456,13.759,92,5.38],[501,22.056,111,11.126],
     [549,26.177,114,8.641],[604,20.661,126,7.742],
     [672,14.111,107,6.433],[727,15.67,107,8.91],
     [955.31,46.87,665.472,851.236,25.719,692.319],
     [910.361,53.145,644.857,851.098,25.021,690.18],
     [874.17,48.24,631.158,850.393,23.013,692.328],
     [855.274,36.29,633.712,849.872,18.73,690.076],
     [849.976,22.653,652.971,850.247,17.513,709.107],
     [850.341,17.811,682.426,851.638,15.621,732.933],
     [850.497,18.119,709.613,851.842,14.817,765.624],
     [854.137,23.571,740.838,845.687,14.923,797.322],
     [868.417,30.729,771.849,836.424,13.876,816.834],
     [888.841,36.608,793.443,834.47,14.456,803.542],
     [901.486,38.612,809.747,839.07,14.941,780.84]
   ]
 };
 routes['rainbow-bridge'].branch={
   to:'estuary',label:'To the sea',duration:20400,
   shots:[
     [59,68.37,532,1.9,56.62,542.07],
     [32,57,536,-19,51,547],
     [14,52.5,539,-34,47,552],
     [0,51.6,540,-42,47,558],
     [-22,52,553,-56,43,584],
     [-49,53,580,-77,39,620],
     [-65,56,611,-39,37,661],
     [-47,64,655,41,28,692],
     [-2,67,682,92,21,725],
     [67,58,722,134,16,790],
     [125,39,791,161,6,881],
     [144,31,862,160,7,952],
     [154,49,935,229,7,975],
     [200,75,1017,343,12,993],
     [268,101,1108,448,17,1101],
     [351,126,1181,541,11,1142],
     [438,141,1251,576,9,1205],
     [499,136,1279,513,10,1156],
     [510,127,1261,390,9,1067],
     [486,119,1238,310,6,1000],
     [445,110,1229,249,8,989]
   ]
 };
 // A visitor can branch from the lake walk without changing the
 // order or timings of the continuous 26-stop tour.
 // The western watershed is original scenery. Direct flights keep
 // manual visits separate from the 26 film chapters.
 routes['rainbow-river'].branch={to:'west-falls',label:'West Falls',direct:true};
 routes['west-falls']={to:'willow-gorge',label:'Downriver',direct:true,
    branch:{to:'western-spring',label:'To the spring',direct:true}};
 routes['western-spring']={to:'west-falls',label:'To the falls',direct:true};
 routes['willow-gorge']={to:'west-falls',label:'Upstream',direct:true,
    branch:{to:'sea-landing',label:'Sea Landing',direct:true}};
 routes['lake-walk'].branch={to:'fern-crossing',label:'Upstream',direct:true};
 routes['fern-crossing']={to:'waterfall',label:'To the falls',direct:true,
    branch:{to:'central-plaza',label:'To the plaza',direct:true}};
 function vista(shot){
   const [a,b,c,x,y,z]=shot;
   const dx=a-x,dy=b-y,dz=c-z;
   return [x,y,z,Math.atan2(dx,dz),Math.atan2(dy,Math.hypot(dx,dz)),Math.hypot(dx,dy,dz)];
 }
 // Hermite curve with shared tangents. Keep tight turns in doorways
 // local, even when their incoming approach is hundreds of metres long.
 W.cameraTrack=line=>{
  const {min,max,hypot}=Math;
  const points=line.filter((p,i)=>!i||hypot(...sub(p,line[i-1]))>.001);
  if(points.length<2)return Object.assign(()=>points[0].slice(),{meters:0});
  if(points.length===2){
     const [a,b]=points;
     const lineAt=f=>a.map((v,j)=>mix(v,b[j],clamp(f,0,1)));
     lineAt.meters=hypot(...sub(a,b));
     return lineAt;
  }
  const n=points.length;
  const steps=points.slice(1).map((p,i)=>sub(p,points[i]));
  const tangent=points.map((p,i)=>{
     if(!i||i===n-1)return steps[i?i-1:0];
     const a=steps[i-1],b=steps[i],r=hypot(...a),s=hypot(...b);
     return a.map((v,j)=>(v/r+b[j]/s)*min(r,s)*.486);
  });
  function read(i,t){
     const a=points[i],b=points[i+1],u=t*t*(3-2*t);
     return a.map((v,j)=>mix(v,b[j],u)+t*(1-t)*((1-t)*tangent[i][j]-t*tangent[i+1][j]));
  }
  // Integrate speed over each short arc. For a cubic, the midpoint
  // velocity can be recovered exactly from the endpoint velocities and
  // the displacement. Use it in Simpson's rule for the distance table.
  // A short doorway next to a long approach needs finer spacing.
  // Spend samples according to the ratio of chord to tangent length.
  let stride=60;
  for(let i=1;i<n-1;i++){
     const span=max(hypot(...steps[i-1]),hypot(...steps[i]));
     stride=max(stride,min(352,Math.ceil(42*span/hypot(...tangent[i]))));
  }
  const count=stride*(n-1)+1;
  const d=new Float64Array(count),inv=new Float64Array(count);
  let last=points[0],sum=0;
  const v=tangent[0].map(q=>q/stride);
  let speed=hypot(...v);
  inv[0]=1/speed;
  for(let i=0;i<n-1;i++)for(let j=1;j<=stride;j++){
     const t=j/stride,p=read(i,t);
     const row=1+t*(3*t-4),col=t*(3*t-2),toward=6*t*(1-t);
     let length=0,middle=0;
     for(let k=0;k<v.length;k++){
        const slope=(toward*steps[i][k]+row*tangent[i][k]+col*tangent[i+1][k])/stride;
        const four=6*(p[k]-last[k])-slope-v[k];
        length+=slope*slope;middle+=four*four;
        v[k]=slope;
     }
     const next=Math.sqrt(length);
     sum+=(speed+Math.sqrt(middle)+next)/6;
     last=p;speed=next;
     d[i*stride+j]=sum;
     inv[i*stride+j]=next>1e-12?1/next:Infinity;
  }
  // The distance-to-parameter curve shares a derivative at every
  // sample. Limit it on both sides of a tight turn or a dead stop
  // to keep interpolation monotone, even at an exact reversal.
  for(let j=1;j<d.length-1;j++){
     inv[j]=min(inv[j],3/max(d[j+1]-d[j],d[j]-d[j-1]));
  }
  const pointAt=f=>{
     const s=sum*clamp(f,0,1);
     let a=0,b=d.length-1;
     while(b-a>1){
        const m=(a+b)>>1;
        if(d[m]>s)b=m;else a=m;
     }
     const i=Math.floor(a/stride);
     const h=d[b]-d[a],u=(s-d[a])/h;
     const t=u*u*(3-2*u)+h*u*(1-u)*((1-u)*inv[a]-u*inv[b]);
     return read(i,(a+t)/stride-i);
  };
  pointAt.meters=sum;
  return pointAt;
 };
 // Optional sightseeing legs have a spatial rail and a separately
 // authored subject. Keep the subject when it is ahead or alongside.
 // On an ascent or a bend, turn into the motion before looking back
 // toward the final composition. Measure the actual portrait camera.
 function followRoute(rail,route,field,aspect){
   const {atan2,hypot,cos,sin,max,min,abs,PI,acos,ceil}=Math;
   const seconds=route.duration/1000,n=max(112,ceil(seconds*12));
   const raw=Array.from({length:n+1},(_,i)=>camera(rail(i/n),field,aspect,true));
   const wrap=a=>atan2(sin(a),cos(a));
   const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
   const angles=v=>[atan2(v[0],v[2]),atan2(v[1],hypot(v[0],v[2]))];
   const direction=(a,p)=>[sin(a)*cos(p),sin(p),cos(a)*cos(p)];
   const axis=(i,r=1)=>unit(sub(raw[min(n,i+r)].eye,raw[max(i-r,0)].eye));
   let worst=1;
   for(let i=0;i<=n;i++)worst=min(worst,dot(raw[i].front,axis(i)));
   if(worst>.126){
      let seconds=route.duration*.001;
      // No reorientation needed. Allow extra time for a screen
      // whose two portrait frames lie much farther apart.
      for(let i=1;i<=n;i++){
         const a=raw[i-1],b=raw[i];
         seconds=max(seconds,n*hypot(...sub(b.eye,a.eye))/72,n*hypot(...sub(b.front,a.front))/.678);
      }
      if(seconds*1000<route.duration*1.22){
         rail.duration=seconds*1000;
         return rail;
      }
   }
   // Find a smooth track of camera bearings, in unwrapped radians.
   // The cone includes the climb angle. Panning alone cannot stop a
   // camera looking down at the water from rising away backwards.
   const aim=raw.map(({front},i)=>{
      const [a,p]=angles(front),v=axis(i),[b,q]=angles(v);
      const angle=acos(clamp(dot(front,v),-1,1));
      // The pavilion is visible from the end of the causeway.
      // Preserve its framing during the final bend on small screens.
      const hold=route.frameEnd?smooth((i/n-.55)/.146):0;
      const t=smooth((angle-.84-hold*.481)/1.426);
      const tilt=mix(p,clamp(.271*q-.08,-.55,.23),t);
      const yaw=b+wrap(a-b)*(1-.97*t);
      return {a,p,b,q,tilt,yaw};
   });
   const first=aim[0],last=aim[n];
   const lead=dot(raw[0].front,axis(0))<.252;
   const tail=dot(raw[n].front,axis(n))<.252;
   let before=first.a;
   const heading=new Float64Array(n+1),rise=new Float64Array(n+1);
   for(let i=0;i<=n;i++){
      const q=aim[i];
      before=q.yaw=before+wrap(q.yaw-before);
      heading[i]=q.yaw;rise[i]=q.tilt;
   }
   // Smooth ahead of turns, then project into the forward cone. Use a
   // progressively narrower window so short turns retain their shape.
   const H=new Float64Array(n+1),P=new Float64Array(n+1);
   for(const span of [13,12,10,8,6,4,3]){
      for(let i=0;i<=n;i++){
         let weight=0,h=0,p=0;
         for(let k=-span;k<=span;k++){
            const j=clamp(i+k,0,n);
            const w=1-k*k/((span+1)*(span+1));
            weight+=w;h+=w*heading[j];p+=w*rise[j];
         }
         const v=aim[i];
         h=.987*h/weight+.013*v.yaw;
         p=clamp(.987*p/weight+.013*v.tilt,v.q-1.197,v.q+1.197);
         const reach=acos(clamp((.221-sin(p)*sin(v.q))/max(.00001,cos(p)*cos(v.q)),-1,1));
         const angle=wrap(h-v.b);
         h+=clamp(angle,-reach,reach)-angle;
         const left=lead?0:1-smooth(i/18),right=tail?0:1-smooth((n-i)/18);
         H[i]=h+wrap(first.a-h)*left+wrap(last.a-h)*right;
         P[i]=mix(mix(p,first.p,left),last.p,right);
      }
      heading.set(H);rise.set(P);
   }
   const track=Array.from(heading,(yaw,i)=>[i,yaw,rise[i]]);
   // When departure and destination point in opposite directions, take
   // the remaining turn on the spot instead of reversing through space.
   function turn(end){
      const [i,a,p]=end?track.at(-1):track[0],to=end?last:first;
      const da=wrap(to.a-a),dp=to.p-p;
      const parts=max(5,ceil(hypot(da,dp)*17));
      for(let j=1;j<=parts;j++){
         const t=smooth(j/parts),k=[i,a+da*t,p+dp*t];
         if(end)track.push(k);else track.unshift(k);
      }
   }
   if(lead)turn(false);
   if(tail)turn(true);
   // Retiming affects only optional journeys. The two continuous
   // tours run on their own clocks. Slow before a turn or a fast dive
   // and interpolate time monotonically between measured samples.
   const count=track.length-1,scale=[];
   for(let i=0;i<count;i++){
      const [u,x,y]=track[i],[v,a,p]=track[i+1];
      const dist=hypot(...sub(raw[v].eye,raw[u].eye));
      const angle=hypot(a-x,p-y);
      scale.push(max(u===v?.052:seconds/n,angle/.611,dist/66));
   }
   for(let i=1;i<count;i++)scale[i]=max(scale[i],scale[i-1]*.887);
   for(let i=count-2;i>=0;i--)scale[i]=max(scale[i],scale[i+1]*.887);
   // Ease the local clock into long pans instead of hitting the
   // angular limit in one frame, then accelerating immediately.
   for(let k=0;k<5;k++){
      const old=scale.slice();
      for(let i=1;i<count-1;i++)scale[i]=.5*old[i]+.25*(old[i-1]+old[i+1]);
   }
   const times=[0];
   for(let i=0;i<count;i++)times.push(times[i]+scale[i]);
   const duration=times[count];
   const tangent=(j,k)=>{
      if(!j||j===count)return 0;
      const a=(track[j][k]-track[j-1][k])/(times[j]-times[j-1]);
      const b=(track[j+1][k]-track[j][k])/(times[j+1]-times[j]);
      return a*b>0?2*a*b/(a+b):0;
   };
   const sample=part=>{
      if(part<=0||part>=1)return rail(clamp(part,0,1));
      const now=part*duration;
      let low=0,high=count;
      while(high-low>1){
         const j=(low+high)>>1;
         if(now>=times[j])low=j;else high=j;
      }
      const dt=times[high]-times[low],t=(now-times[low])/dt;
      const at=k=>mix(track[low][k],track[high][k],smooth(t))+
          dt*t*(1-t)*((1-t)*tangent(low,k)-t*tangent(high,k));
      const v=rail(at(0)/n);
      v.guide=direction(at(1),at(2));
      return v;
   };
   sample.duration=duration*1000;
   return sample;
 }
 function journey(route,start,end,field,aspect){
   const cameraPose=pose=>{
     const {eye,target}=W.camera(pose,field,aspect);
     // The orbit applies its own portrait offset on every frame.
     return [...eye,...(roomFor(pose)?target:pose.slice(0,3))];
   };
   const path=route.path?W.trail(route.path):null;
   const points=path?route.shots.map(point=>{
      if(point.length===6)return point;
      const [s,h,lead,lift]=point;
      return [...path.sample(s,0,h),...path.sample(s+lead,0,lift)];
   }):route.shots;
   const source=cameraPose(start),landing=cameraPose(end);
   const stops=route.relative?points.map(([t,y,z])=>{
      const pose=source.map((v,i)=>mix(v,landing[i],t));
      pose[1]+=y;pose[2]+=z;
      return pose;
   }):points;
   const shots=[source,...stops,landing];
   const sample=(i,k)=>shots[clamp(i,0,shots.length-1)][k];
   // Evaluate Hermite tangents with consistent signs at both ends, then
   // redistribute time by the path length and the angle turned. Otherwise
   // each keyframe can briefly reverse the eye or whip the look direction.
   const n=shots.length-1,stride=route.to?40:20,segments=n*stride;
   function point(progress){
     const i=Math.min(n-1,Math.floor(progress)),u=progress-i;
     return shots[i].map((b,k)=>{
        const a=sample(i-1,k),c=sample(i+1,k),d=sample(i+2,k);
        return mix(b,c,u*u*(3-2*u))+.5*u*(1-u)*((1-u)*(c-a)-u*(d-b));
     });
   }
   const costs=[0],heading=p=>unit([p[3]-p[0],p[4]-p[1],p[5]-p[2]]);
   const steps=[],pace=[];
   let last=shots[0],dir=heading(last);
   // Allocate more time to turning on the long, high-speed routes.
   // Keep the tighter door and dive curves at their own scale.
   const weight=route.to?82:route.shots.length<15?7.62:24.3;
   for(let i=1;i<=segments;i++){
     const q=point(i/stride),next=heading(q);
     const d=Math.hypot(q[0]-last[0],q[1]-last[1],q[2]-last[2]);
     const angle=Math.hypot(...sub(dir,next));
     const cost=Math.hypot(d,angle*weight,.007);
     costs.push(costs[i-1]+cost);
     if(route.to){
        steps.push({d:Math.max(.0001,d),axis:unit(sub(q,last).slice(0,3))});
        pace.push(d/cost);
     }
     last=q;
     dir=next;
   }
   const edge=.138;
   if(route.to){
     // Slow before tight bends. Bound changes of squared speed in
     // either direction by twice the available braking distance.
     // Timing is measured along the curve, independent of key spacing.
     const {min,max,sqrt,hypot}=Math;
     const rate=costs[segments]/(route.duration*.001*(1-edge));
     const n=steps.length,limit=30;
     for(let j=0;j<n;j++){
       const a=steps[max(j-1,0)],b=steps[min(j+1,n-1)];
       const arc=.5*(a.d+b.d)+steps[j].d;
       const bend=hypot(...sub(a.axis,b.axis));
       pace[j]=min(rate*pace[j],sqrt(limit*arc/max(.00001,bend)));
     }
     for(let j=1;j<n;j++)pace[j]=min(pace[j],sqrt(pace[j-1]**2+19*(steps[j].d+steps[j-1].d)));
     for(let j=n-2;j>=0;j--)pace[j]=min(pace[j],sqrt(pace[j+1]**2+19*(steps[j].d+steps[j+1].d)));
     // Remove isolated speed spikes without moving a single shot.
     for(let i=0;i<8;i++){
        const old=pace.slice();
        for(let j=1;j<n-1;j++)pace[j]=.5*old[j]+.25*(old[j-1]+old[j+1]);
     }
     for(let j=0;j<n;j++)costs[j+1]=costs[j]+steps[j].d/max(.0001,pace[j]);
   }
   const ramp=t=>(t-edge*Math.sin(Math.PI*t/edge)/Math.PI)*.5;
   const rail=part=>{
     const t=part<edge?ramp(part):part>1-edge?1-edge-ramp(1-part):part-edge*.5;
     const goal=clamp(t/(1-edge),0,1)*costs[segments];
     let lo=0,hi=segments;
     while(lo+1<hi){
        const mid=(lo+hi)>>1;
        if(costs[mid]<goal)lo=mid;
        else hi=mid;
     }
     const span=costs[hi]-costs[lo],f=(goal-costs[lo])/span;
     // A monotone cubic inverse keeps speed continuous at each
     // sample boundary, including the tight turns by the lookout.
     const left=lo===0?1:2*span/(costs[hi]-costs[lo-1]);
     const right=hi===segments?1:2*span/(costs[hi+1]-costs[lo]);
     const u=route.to?f*f*(3-2*f)+f*(1-f)*((1-f)*left-f*right):f;
     return vista(point((lo+u)/stride));
   };
   if(!route.to)return rail;
   const flight=followRoute(rail,route,field,aspect);
   // Fit the actual two compositions, keeping a steady lens in
   // transit. Moving the focus point past a nearby landmark should
   // never trigger that landmark's portrait zoom partway through.
   const first=camera(start,field,aspect).lens[1];
   const arrival=camera(end,field,aspect).lens[1];
   const middle=Math.tan(Math.PI/180*(27.+portraitFor(aspect)*7.5));
   const ms=flight.duration||route.duration;
   const ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
   const compose=t=>{
      const pose=flight(t);
      const ramp=Math.min(ms/2,Math.max(2950,ms*.23));
      const a=ease(1-t*ms/ramp),b=ease(1-(1-t)*ms/ramp);
      pose.guidedLens=middle*Math.pow(first/middle,a)*Math.pow(arrival/middle,b);
      return pose;
   };
   compose.duration=ms;
   return compose;
 }
 // A room stores a real doorway path and a walkable interior envelope.
 // In a room the camera turns about the visitor's eye. The same six pose
 // components still describe a look target, yaw, tilt and look distance.
 const rooms={
   'underwater-plunge-pool':{
      code:9,outside:'waterfall',center:[256.39,114.13,-818.77],width:4.316,depth:6.448,
      water:118,floor:111.977,stride:.687,view:[256.45,114.13,-820.91,249.13,113.711,-853.722],
      enter:'Into the pool',exit:'To the falls',duration:14650,shots:[
         [480.161,242.64,-482.267,170.437,192.68,-821.247],
         [438.56,226.151,-511.606,195.913,186.738,-839.518],
         [391.061,210.467,-550.96,222.825,182.461,-851.134],
         [346.131,191.534,-596.796,234.137,176.629,-854.371],
         [307.728,166.198,-638.588,241.019,163.212,-850.216],
         [282.63,141.073,-663.471,245.761,148.397,-845.637],
         [267.374,126.181,-678.376,247.331,137.252,-841.196],
         [261.452,120.568,-688.116,250.391,121.331,-833.231],
         [260.,113.,-695.,250.,113.,-810.],
         [259.372,110.719,-712.432,251.242,111.098,-809.977],
         [258.263,111.536,-741.629,248.581,111.664,-816.266],
         [257.353,113.422,-773.684,247.481,113.181,-826.151],
         [256.816,114.339,-797.476,248.237,113.291,-838.636],
         [256.551,114.281,-811.429,248.211,113.534,-848.652]
      ]
   },
   'underwater-koi':{
      code:8,outside:'waterfall-lake',center:[634.8,62.153,152.771],width:3.461,depth:1.643,
      water:64,floor:60.361,stride:.461,view:[634.196,62.153,152.917,656.56,61.028,141.734],
      enter:'See koi',exit:'Mirror Lake',duration:13820,shots:[
        [1047.381,74.842,329.234,1148.536,78.53,152.69],
        [984.226,81.317,273.617,1036.863,76.118,134.691],
        [965.521,91.531,229.296,916.975,76.231,123.674],
        [922.991,97.317,200.244,825.991,69.461,119.631],
        [862.761,101.851,165.734,751.344,64.219,121.831],
        [788.279,105.364,127.731,676.481,64.376,121.134],
        [707.278,103.121,106.826,620.673,64.167,127.357],
        [638.446,96.545,104.496,602.683,64.247,159.341],
        [599.433,87.141,122.644,624.257,64.979,164.638],
        [594.714,77.249,149.563,638.769,64.221,149.848],
        [606.894,69.225,160.714,651.183,64.029,141.561],
        [617.267,65.977,160.491,651.318,62.314,142.839],
        [624.263,63.372,157.864,651.519,61.582,143.746],
        [630.239,62.251,154.882,653.481,61.211,143.023]
      ]
   },
   'underwater-abyss':{
      code:7,outside:'underwater-coral-reef',center:[1513.675,-171.8,1857.43],width:6.83,depth:8.92,
      water:0,floor:-175.471,ceiling:-139.,view:[1513.644,-172.7,1854.381,1510.413,-170.737,1880.331],
      enter:'Go deeper',exit:'Back to reef',duration:13860,shots:[
        [1319.836,-15.452,1678.178,1317.713,-16.203,1708.343],
        [1323.163,-9.734,1683.379,1328.267,-16.611,1707.627],
        [1335.426,-5.671,1689.54,1351.573,-14.517,1710.145],
        [1356.114,-5.817,1700.33,1387.344,-21.371,1725.165],
        [1377.658,-13.164,1715.682,1416.693,-41.882,1749.619],
        [1401.161,-36.413,1735.714,1430.21,-69.397,1771.231],
        [1421.278,-59.368,1759.423,1452.76,-103.764,1806.478],
        [1440.506,-86.517,1785.706,1463.093,-131.447,1831.847],
        [1454.563,-115.712,1806.124,1495.387,-155.073,1860.638],
        [1475.614,-138.278,1822.682,1508.323,-166.361,1875.341],
        [1494.744,-151.912,1834.558,1510.416,-169.613,1879.062],
        [1506.761,-161.726,1841.147,1510.189,-170.781,1879.926],
        [1512.664,-169.714,1848.391,1510.626,-170.944,1880.165]
      ]
   },
   'underwater-bathymetric':{
      code:6,outside:'baal-temple',center:[1056.2,-12.371,1576.08],width:4.463,depth:8.596,
      water:0,floor:-13.683,view:[1059.61,-12.371,1573.922,1051.981,-10.461,1599.783],
      enter:'Dive to shelf',exit:'Temple',duration:10180,shots:[
        [1176.311,45.284,1511.89,1194.123,39.38,1430.983],
        [1180.739,43.341,1498.871,1180.88,32.537,1450.441],
        [1168.284,37.328,1484.342,1117.492,16.716,1496.784],
        [1138.061,30.163,1498.926,1078.916,6.378,1523.72],
        [1104.082,21.487,1521.067,1049.786,1.614,1550.992],
        [1080.573,13.362,1544.018,1049.97,.461,1578.619],
        [1067.184,6.543,1555.256,1056.437,-2.613,1584.224],
        [1061.27,1.612,1560.03,1054.284,-5.378,1586.923],
        [1058.471,-3.441,1563.266,1052.623,-9.546,1593.738],
        [1057.489,-8.316,1568.71,1055.371,-10.927,1598.265]
      ]
   },
   'underwater-coral-reef':{
      code:5,outside:'kaya-island',center:[1320,-17.642,1681.7],width:6.466,depth:12.96,
      water:0,floor:-19.706,view:[1319.862,-17.642,1673.638,1320,-16.547,1709],
      enter:'Dive to reef',exit:'Kaya Island',duration:12640,shots:[
        [959.51,59.34,1393.25,1019.76,33.371,1354.11],
        [969.16,71.716,1437.53,1053.6,37.631,1380.12],
        [1016.19,82.719,1479.75,1116.36,36.31,1414.63],
        [1082.64,73.716,1501.42,1186.83,31.761,1439.97],
        [1146.62,55.43,1514.93,1220.07,13.43,1494.6],
        [1198.71,36.43,1522.36,1269.91,3.41,1566.64],
        [1241.267,20.85,1542.827,1292.18,1.36,1621.23],
        [1274.469,11.,1576.91,1305.61,.916,1663.43],
        [1295.132,5.814,1604.758,1311.473,-3.714,1676.84],
        [1306.481,2.076,1629.449,1316.31,-7.611,1681.871],
        [1311.964,-3.45,1646.744,1320,-12.351,1698.416],
        [1316.19,-10.476,1659.441,1320,-15.397,1704.164],
        [1319.068,-15.431,1667.66,1320,-16.673,1709]
      ]
   },
 'baal-interior':{
   code:10,outside:'baal-temple',center:[1190,34.62,1408.198],width:11.1,depth:7.65,
   view:[1184.65,34.62,1414.1,1206.5,37.5,1408.198],
   enter:'Enter temple',exit:'Outside',duration:8720,shots:[
     [1176.1,41.1,1488.7,1190,42.4,1416.1],
     [1185.5,38.4,1467.2,1190,39.6,1418.5],
     [1189.2,36.3,1450.4,1190,37.9,1417.7],
     [1190,35.2,1439.4,1190,37.1,1415.9],
     [1190,34.8,1431.491,1190,36.5,1412.3],
     [1190,34.65,1421.12,1191.6,36.7,1407.2],
     [1188.5,34.62,1416.7,1196.1,37.1,1406.5],
     [1186.4,34.62,1414.9,1201.8,37.4,1407.1]
   ]
 },
   'pagoda-interior':{
      code:4,outside:'zen-pagoda',center:[1249.57,74.641,166.182],width:15.977,depth:9.926,
      view:[1264.311,73.642,156.579,1252.356,74.541,175.312],
      enter:'Enter lake room',exit:'Outside',duration:7920,shots:[
        [1121,72.427,245.94,1234,85.4,158.6],
        [1141,74.92,222.13,1233,81.397,162.7],
        [1166,74.98,192.37,1232,76.07,168.41],
        [1194,74.106,174.61,1234,74.587,169.37],
        [1214,73.29,170.1,1239,74.39,170.1],
        [1229,73.871,170,1251,74.37,170.19],
        [1241,73.92,168.2,1252,74.367,176.17],
        [1251,73.94,163.1,1251.13,74.391,181.98],
        [1260.198,74.426,159.58,1247.67,74.1,177.61]
      ]
   },
   'kiva-interior':{
      code:3,outside:'sun-kiva-exterior',center:[-900,184.122,-430],radius:22.552,keep:8.346,
      view:[-905.871,184.286,-441.576,-899.826,185.014,-429.742],
      enter:'Enter hearth',exit:'Outside',duration:8430,
      shots:[
        [-933.2,197.85,-347.94,-893.681,185.487,-421.532],
        [-916.449,193.195,-363.761,-898.131,183.361,-406.126],
        [-905.393,188.066,-376.189,-900,184.516,-402.583],
        [-900.957,184.851,-390.086,-900.27,183.712,-412.685],
        [-900.12,184.054,-401.379,-900.042,183.094,-427.338],
        [-902.52,184.099,-412.435,-900.068,182.916,-433.271],
        [-909.448,184.091,-420.781,-900.114,183.18,-431.709],
        [-913.721,184.121,-429.129,-899.961,184.161,-430.114],
        [-911.604,184.119,-436.743,-899.938,184.637,-430.193]
      ]
   },
   'cathedral-interior':{
      code:2,outside:'cathedral',center:[620,334.068,-983.519],width:2.086,depth:28.545,mirror:331.205,
      view:[620,334.068,-956.713,620,346.91,-994.003],
      enter:'Enter nave',exit:'Citadel',duration:6960,
      shots:[
        [716.624,412.113,-801.287,608,358.228,-974.238],
        [691.373,392.351,-833.932,614,353.314,-961.412],
        [660.029,373.436,-867.572,620,348.493,-949.019],
        [635.021,355.441,-898.917,620,343.167,-944.16],
        [623.271,342.266,-920.417,620,337.718,-944.745],
        [620.348,335.559,-934.923,620,335.431,-959.909],
        [620,334.238,-942.791,620,339.112,-978.479],
        [620,334.162,-950.816,620,342.319,-990.163]
      ]
   },
   'moorish-interior':{
      code:1,outside:'moorish-oasis',center:[-790,115.56,-97.375],radius:11.79,keep:2.928,mirror:112.454,
      view:[-790,115.56,-85.626,-790,117.362,-100.134],
      enter:'Enter hall',exit:'Courtyard',
      duration:6620,shots:[
        [-790,131.32,53,-790,119.061,-66],
        [-790,124.18,25,-790,118.316,-71],
        [-790,119.82,-4,-790,118.31,-73],
        [-790,117.84,-30,-790,118.67,-73.752],
        [-790,116.911,-52,-790,117.943,-80.409],
        [-790,116.248,-66,-790,117.061,-88],
        [-790,115.916,-75.591,-790,116.383,-94.7],
        [-790,115.64,-82.541,-790,116.892,-98.216]
      ]
   }
 };
 // Small subjects need a long lens and an orbit around the subject.
 // Keep their scale in metres. They share the valley and are not rooms.
 const closeups={
    'river-bank':{code:21,focus:true,outside:'rainbow-river',center:[138.2,52.3719,556.94],
       yaw:Math.PI/2-.318,tilt:.0725,range:1.113,lens:.095,fit:.073,
       arc:.421,elevation:[.044,.615],macro:true},
    'cherry-bough':{code:23,focus:true,outside:'waterfall-lake',center:[987.28,67.726,392.34],
       yaw:-.267,tilt:.608,range:1.248,lens:.057,fit:.082,arc:.756,elevation:[-.091,1.17],macro:true,
       graft:[-.134,-.065,-.055],sway:.059,compose:[.011,.0074]},
    'maple-grove':{code:24,focus:true,outside:'zen-pagoda',center:[1174.965,80.763,265.946],
       yaw:2.482,tilt:.192,range:5.648,lens:.374,fit:.313,arc:.298,elevation:[.024,.83],canopy:true},
    'spruce-lookout':{code:25,focus:true,outside:'moorish-oasis',center:[-691.247,115.068,61.936],
       yaw:2.054,tilt:-.391,range:5.859,lens:.228,fit:.193,arc:.232,elevation:[-.525,.262],canopy:true},
    // Keep the vertical flight column clear of the upper fork as well
    // as the lower branch in frame. A longer lens preserves its size.
    'avenue-canopy':{code:26,focus:true,outside:'rainbow-bridge',center:[-16,72.843,370],
       yaw:1.121,tilt:-.368,range:10.5,lens:.10066,fit:.07878,arc:.241,elevation:[-.461,.048],canopy:true,aperture:.247},
    'kaya-portrait':{code:22,focus:true,outside:'kaya-island',center:[1005.367,47.668,1356.323],
       yaw:-2.059,tilt:.151,range:18.76,lens:.309,fit:.232,arc:2.064,elevation:[-.512,.612]}
 };
 for(const [id,r] of Object.entries(closeups))presets[id]=[...r.center,r.yaw,r.tilt,r.range,r.code,1];
 // These stages exist only to preview memorial designs. They do not
 // convert the original catalog's coordinates or create plot records.
 const gardenRooms={};
 for(const [i,site] of (EV.gardens||[]).entries()){
    const {id,yaw,position:[x,y,z],water}=site;
    if(water==null){
       // Frame the island bed between the shore rocks and the canopy.
       // Stay clear of the collision envelope on both terrain grids.
       presets[id]=id==='garden-island'?[x,y+1.8,z,yaw-.008,.31,31.24]:[x,y+1.8,z,yaw,.31,31];
       continue;
    }
    const eye=[x+17*Math.sin(yaw),y+5.3,z+17*Math.cos(yaw)];
    const view=[...eye,x,y+.9,z];
    gardenRooms[id]={code:i+30,garden:true,water,floor:y+1.71,center:eye,view,width:2.6,depth:2.1};
    presets[id]=[...vista(view),i+30,1];
 }
 const interiors=[...Object.values(rooms),...Object.values(closeups),...Object.values(gardenRooms)];
 const roomFor=v=>v[6]?interiors.find(r=>r.code===v[6]):null;
 for(const [key,r] of Object.entries(rooms)){
    presets[key]=[...vista(r.view),r.code,1];
 }
 function eyePoint(pose){
   const [x,y,z,yaw,tilt,d]=pose,r=d*Math.cos(tilt);
   return [x+r*Math.sin(yaw),y+Math.sin(tilt)*d,z+r*Math.cos(yaw)];
 }
 function roomPose(eye,yaw,tilt,range,code,zoom){
    const v=clamp(tilt,-1.4,1.134),r=range*Math.cos(v);
    return [eye[0]-r*Math.sin(yaw),eye[1]-range*Math.sin(v),eye[2]-r*Math.cos(yaw),yaw,v,range,code,clamp(zoom,.516,1.274)];
 }
 function interiorMotion(view,x,z,turn=0,look=0,rise=0,field=null){
   const room=roomFor(view),[cx,cy,cz]=room.center;
   if(room.focus){
     const v=view.slice();
     v[3]=clamp(v[3]+turn-x*.12,room.yaw-room.arc,room.yaw+room.arc);
     v[4]=clamp(v[4]+look+.141*z+.1*rise,...room.elevation);
     v[7]=clamp(v[7],.516,1.274);
     return v;
   }
   const eye=eyePoint(view),a=view[3],s=Math.sin(a),c=Math.cos(a);
   const step=Math.hypot(x,z);
   // Small sweeps keep a large touch drag from jumping through the basin.
   const n=clamp(Math.ceil(step/.41),1,90);
   for(let i=0;i<n;i++){
     let dx=eye[0]-cx+(x*c+z*s)/n,dz=eye[2]-cz+(z*c-x*s)/n;
     if(room.width){
       dx=clamp(dx,-room.width,room.width);
       dz=clamp(dz,-room.depth,room.depth);
     }
     if(room.radius){
       const r=Math.hypot(dx,dz);
       const scale=clamp(r,room.keep||0,room.radius)/Math.max(.00001,r);
       dx*=scale;dz*=scale;
     }
     eye[0]=cx+dx;eye[2]=cz+dz;
   }
   if(room.water!=null){
     const bed=field?field.height(eye[0],eye[2])+1.526:room.floor;
     eye[1]=clamp(eye[1]+rise,Math.max(bed,room.floor),room.ceiling??room.water-1.126);
   }
   return roomPose(eye,a+turn,view[4]+look,view[5],view[6],view[7]);
 }
 function roomTransition(a,b,t){
   const from=eyePoint(a),to=eyePoint(b),room=roomFor(a);
   if(room.focus)return lerp(a,b,t);
   const eye=lerp(from,to,t);
   const rotate=(p,q)=>p+(q-p-Math.round((q-p)/TAU)*TAU)*t;
   if(room.keep){
     const [cx,,cz]=room.center;
     const theta=([x,,z])=>Math.atan2(x-cx,z-cz);
     const radius=([x,,z])=>Math.hypot(x-cx,z-cz);
     const r=mix(radius(from),radius(to),t),q=rotate(theta(from),theta(to));
     eye[0]=cx+Math.sin(q)*r;eye[2]=cz+Math.cos(q)*r;
   }
   return roomPose(eye,rotate(a[3],b[3]),mix(a[4],b[4],t),mix(a[5],b[5],t),a[6],mix(a[7],b[7],t));
 }
 function portraitFor(aspect){return clamp((1.25-aspect)/.8,0,1)}
 function southBank([x,y,z]){
   return clamp((73.-Math.hypot(x-1165,z-119))/42.,0,1)*clamp((128.-y)/37.,0,1);
 }
 // Preserve the gorge on wide displays and keep both edges of the
 // falling water in frame as the viewport narrows.
 function cataractFrame(aspect){
   const t=clamp((aspect-.36)/1.32,0,1);
   return .073+.927*t*t*(3-2*t);
 }
 function aim(view,aspect,dist=view[5]){
   const [x,y,z,yaw]=view;
   // Ease the pagoda toward the centre when the two landmarks would
   // otherwise straddle a narrow viewport. The orbit centre stays put.
   const r=Math.hypot(x-250,y-215,z+880);
   const pull=clamp((dist-167)/276,0,1);
   const falls=clamp((161-r)/118,0,1)*pull*pull*(3-2*pull);
   // From the island keep the two roofs apart, with the guardian on
   // the right and the crossing visible to the left. This offset only
   // moves the gaze. Zoom, orbit and a tall screen restore centre aim.
   const u=clamp((dist-21)/13,0,1);
   const v=clamp(1-Math.hypot(x-1008.21,y-43.861,z-1359.18)/16,0,1);
   const w=clamp((-Math.sin(yaw)-.65)/.32,0,1);
   const island=.261*u*u*(3-2*u)*v*v*(3-2*v)*w*w*(3-2*w)*clamp((aspect-.776)/.789,0,1);
   const side=(southBank(view)*portraitFor(aspect)*.052-.295*falls*cataractFrame(aspect)-island)*dist;
   return [x+side*Math.cos(yaw),y,z-side*Math.sin(yaw)];
 }
 function portraitCamera(v,room,f,aspect){
   const [x,y,z,yaw]=v,eye=eyePoint(v);
   // Leave room for the flowers on wide screens. Recenter on phones.
   const n=room.macro?1-clamp((1.13-aspect)*1.48,0,1):0;
   // Keep ear tips away from the Places strip at tablet widths.
   // Let a narrow phone use the headroom already added by room.fit.
   const headroom=room.macro||room.canopy?0:
       clamp((aspect-.53)*5.7,0,1)*(1.086-clamp((aspect-1.094)*1.45,0,1)*.516);
   const [across,lift]=room.compose||[.023,.0186];
   const target=[x+across*n*Math.cos(yaw),y+lift*n+.856*headroom*v[7],z-across*n*Math.sin(yaw)];
   const front=unit(sub(target,eye)),right=unit(cross(front,[0,1,0])),up=cross(right,front);
   const lens=Math.max(room.lens,room.fit/Math.max(.32,aspect))*v[7];
   return {eye,target,front,right,up,lens:[aspect*lens,lens],distance:Math.hypot(...sub(target,eye)),inside:room,
      focusDistance:dot(front,sub(room.center,eye)),focusPoint:room.center,
      aperture:room.macro?-1:(room.aperture??1),shadowRadius:room.macro||room.canopy?18:44,
      submerged:0,underwater:false,depth:-2,waterline:f.height(eye[0],eye[2],true)};
 }
 // Atlas north = z - .52 * elevation. Steep slopes can fold over
 // one another. Start at the near (southern) end of the map ray
 // and take its first crossing, including exposed water surfaces.
 function atlasPoint(field,east,north){
   const x=clamp(east,-2039,2039);
   const top=z=>Math.max(0,field.top(x,z));
   const offset=z=>z-.52*top(z)-north;
   const stop=clamp(north,-1767,2311);
   let near=clamp(north+512,-1767,2311);
   const point=z=>[x,top(z),z];
   if(offset(near)<=0)return point(near);
   // At a fixed x each surface is linear between consecutive
   // sample rows. The compact field moves two of its waterfall rows.
   for(let row=Math.ceil((near+1776)/field.step);near>stop;row--){
      const shift=field.n===513&&(row===110||row===115)?4:0;
      let far=Math.max(stop,row*field.step-1776-shift);
      if(far>=near)continue;
      if(offset(far)<=0){
         for(let i=0;i<18;i++){
            const mid=(far+near)*.5;
            if(offset(mid)>0)near=mid;else far=mid;
         }
         return point((far+near)*.5);
      }
      near=far;
   }
   return point(stop);
 }
 function camera(view,f,aspect,anchored=false){
   const [x,y,z,yaw,tilt,range]=view;
   // Frame wide subjects without cutting both abutments off in portrait.
   const room=roomFor(view);
   if(room?.focus)return portraitCamera(view,room,f,aspect);
   const portrait=portraitFor(aspect);
   const panorama=Math.max(.18-.18*clamp(Math.hypot(x+120,z-845)/123,0,1),.36-.36*clamp(Math.hypot(x,z+70)/98,0,1),1-clamp(Math.hypot(x,z-540)/127,0,1),1-clamp(Math.hypot(x-465,z+1520)/165,0,1),.86-.86*clamp(Math.hypot(x-197,z+480)/109,0,1));
   // Near the southern shore, widen the lens on phones instead of
   // backing the eye into the bank or foliage.
   const shore=southBank(view);
   const orbit=!room&&!anchored&&f.orbitTop;
   const physical=orbit?exteriorRadius(x,y,z,range):range;
   const dist=room||anchored?range:physical*(1+portrait*(.115+.485*panorama)*(1.-shore));
   const dir=[Math.sin(yaw),0,Math.cos(yaw)];
   const target=aim(view,aspect,dist),eye=ray([x,y,z],dir,dist*Math.cos(tilt));
   const detail=orbit?frameDetail(view,target,portrait):1;
   eye[1]+=dist*Math.sin(tilt);
   if(orbit)followCrest(view,eye,target,dist);
   const lakeFloor=f.height(eye[0],eye[2]),waterline=f.height(eye[0],eye[2],true);
   const dive=room?.water!=null;
   const canSubmerge=dive||anchored&&waterline-lakeFloor>2.432&&eye[1]<waterline+2.35;
   if(canSubmerge){
     const clearance=Math.max(0,lakeFloor+1.526-eye[1]);
     eye[1]+=clearance;
     target[1]+=clearance;
   }
   else if(room)eye[1]=eyePoint(view)[1];
   else{
    const ground=groundAt(f,eye[0],eye[2]);
    const edge=clamp((ground-f.height(eye[0],eye[2]))*.16,0,1);
    const bank=shore*clamp((74.-ground)/9.,0,1)*clamp((ground-57.)/5.,0,1);
    const lake=clamp(1-Math.abs(ground-64.)*.51,0,1)*clamp((eye[0]-459.)*.01,0,1);
    // On the open channel an orbit can descend to boat height without
    // taking the camera through the surface. Fade out on the dry banks.
    const river=clamp((eye[2]-306)*.011,0,1)*clamp((816-eye[2])*.008,0,1)*clamp((ground-16.)*.141,0,1)*clamp((63.-ground)*.183,0,1);
    const water=Math.max(edge*lake,clamp((ground-lakeFloor)/2.241,0,1)*river);
    eye[1]=Math.max(eye[1],ground+(anchored?2.139:mix(Math.min(38,dist*.117)+3.6,3.773-1.554*bank,Math.max(bank,water))));
    if(orbit)eye[1]=f.orbitTop(eye[0],eye[1],eye[2],dist);
    // Widen the orbit above the skyline on long pullbacks. A
    // low-angle view lifts progressively, including over open sea.
    if(!anchored){
       const lift=clamp((dist-628.)/911.,0,1);
       eye[1]=Math.max(eye[1],lift*(y*.693+(dist-628.)*.481));
    }
   }
   if(view.guide&&anchored){
      const sight=Math.hypot(...sub(target,eye));
      for(let i=0;i<3;i++)target[i]=eye[i]+sight*view.guide[i];
   }
   const front=unit(sub(target,eye)),right=unit(cross(front,[0,1,0])),up=cross(right,front);
   const hall=clamp((20.-Math.hypot(eye[0]+790,eye[2]+97.375))/6.5,0,1)*clamp((136.-eye[1])/15.,0,1);
   const nave=clamp((20.-Math.abs(eye[0]-620.))/9.,0,1)*clamp((-934.-eye[2])/18.,0,1)*clamp((eye[2]+1037.)/21.,0,1)*clamp((361.-eye[1])/22.,0,1);
   const hearth=clamp((33.-Math.hypot(eye[0]+900.,eye[2]+430.))/11.,0,1)*clamp((195.-eye[1])/7.,0,1);
   const zen=clamp((27.-Math.max(Math.abs(eye[0]-1250.),Math.abs(eye[2]-170.)))/9.,0,1)*clamp((86.-eye[1])/8.,0,1);
   const depth=canSubmerge?waterline-eye[1]:-2.;
   const underwater=depth>.0,submerged=clamp((depth+.292)/1.084,0,1);
   const wetLens=clamp((depth+2.3)/6.6,0,1);
   const crossing=1.-clamp((Math.hypot(x,z-540.)-5.)/88.,0,1);
   const plaza=1.-clamp((Math.hypot(x,z+70.)-5.)/68.,0,1);
   const kiva=clamp(1.-Math.hypot(x+896.,z+430.)/87.,0.,1.)*clamp((eye[1]-193.)/7.,0.,1.);
   const fit=1.+crossing*(clamp(1.745/aspect-1.,0,.372)*(1.-.484*portrait)+clamp(.504/aspect-1.,0,.54));
   // Both ends of the gate should clear the bezel beside the pagoda.
   const lakeFit=1.+shore*clamp(.709/aspect-1.,0,1.131);
   // The high overlook needs a longer lens to hold the entrance,
   // main valley and both falls together. Ease out through the descent
   // so ordinary zoom, orbit and free flight use the same optics.
   const aerial=room?0:clamp((range-684)/968,0,1);
   const optical=1.-.164*aerial*aerial*(3.-2.*aerial)*(1.-.19*portrait);
   // Keep the flags and lower bastion inside very tall viewports,
   // releasing the wider framing on the way into the nave.
   const fort=clamp(1.-Math.hypot(x-586.,z+982.)/147.,0,1)*clamp((range-91.)/224.,0,1);
   const fortFit=1.+fort*fort*(3.-2.*fort)*clamp(.471/aspect-1.,0,.57);
   // Keep the basin visible when a tall viewport narrows the
   // horizontal field of view. Release the extra space on approach.
   const tree=plaza*clamp((range-19.)/36.,0,1);
   const treeFit=1.+tree*tree*(3.-2.*tree)*clamp(.516/aspect-1.,0,.79);
   // At the formal courtyard, fit both ends of the reflecting pool.
   // Release the telephoto framing continuously during a descent.
   const court=room?0:clamp(1.-Math.hypot(x+790.,z+40.)/94.,0,1)*clamp((range-51.)/68.,0,1);
   const courtFit=1.-.202*court*court*(3.-2.*court)*(1.-portrait*.869);
   // Frame both shores from inside the river bend. On a narrow
   // screen, moving farther back would push the camera into the trees.
   const fern=clamp(1.-Math.hypot(x-197.,z+480.)/73.,0,1)*clamp((range-64.)/53.,0,1);
   const fernFit=1.+fern*fern*(3.-2.*fern)*(.093*clamp((1.51-aspect)*4.2,0,1)+clamp(.544/aspect-1.,0,.75));
   // Keep both landings in a portrait frame. In landscape, let the
   // pavilion fill the middle of the river bend, easing out on zoom.
   const frame=crossing*clamp((range-49.)/39.,0,1)*(1.-clamp((range-116.)/167.,0,1));
   const bridgeFit=1.-.159*frame*frame*(3.-2.*frame)*clamp((aspect-.936)*2.,0,1);
   const zoom=range/(range+(physical-range)/detail);
   const lens=(anchored&&view.guidedLens)||zoom*optical*fit*bridgeFit*lakeFit*fortFit*treeFit*courtFit*fernFit*Math.tan(Math.PI/180*(27-4.62*shore*(1.-portrait)+plaza*3.371*(1.-portrait)+crossing*1.141*(1.-portrait)+portrait*(7.5+4.3*panorama)+4.77*hall+5.116*nave+4.368*hearth+3.919*kiva*(1.-portrait)+(9.27-3.33*portrait)*zen+7.713*wetLens))*(room?view[7]:1);
   // Camera clearance and compositional offsets can move either endpoint.
   // Use the final sightline for the handoff into a dive or a flight.
   const distance=Math.hypot(target[0]-eye[0],target[1]-eye[1],target[2]-eye[2]);
   return {eye,right,up,front,target,inside:room,distance,underwater,waterline,depth,submerged,
     brushRadius:orbit?Math.min(8.1,dist*.42):0,lens:[aspect*lens,lens]};
 }
 function project(point,c){
   const d=sub(point,c.eye),z=dot(c.front,d);
   return [.5+.5*dot(c.right,d)/z/c.lens[0],.5-.5*dot(c.up,d)/z/c.lens[1],z];
 }
 Object.assign(W,{rooms,closeups,gardenRooms,roomFor,roomTransition,eyePoint,interiorMotion,routes,journey,vista,cataractFrame,decode,groundAt,atlasPoint,sceneParts,scene,preset,presets,camera,aim,project,clamp,mix,lerp,unit,sub,cross,dot,ray,TAU});
})();
