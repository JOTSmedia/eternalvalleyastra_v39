'use strict';
EV.world={rev:'63'};
(() => {
 const W=EV.world;
 // A full landscape needs depth precision at kilometre distances. At
 // the waterline, bring the near plane inside a small camera dome.
 // Picking and depth reconstruction share this scale with the GPU.
 W.clipScale=cam=>{
   const d=Math.abs(cam.depth??-2);
   if(d>=1.57||cam.waterline==null)return 1;
   const t=clamp((d-.12)/1.45,0,1);
   return .604+.396*t*t*(3-2*t);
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
   const width=1536/step,height=2880/step,row=2*width;
   const flow=new Float32Array(row*height),pixels=new Uint8Array(flow.length);
   const stepZ=j=>n===513&&(j===110||j===115)?j*step-4:j*step;
   const west=(2048-256)/step;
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
 function trees(field,extra){
   const {num,trees,height}=field;
   const v=new Float32Array((num+extra.length)*6);
   let live=0;
   for(let i=0;i<num;i++){
    const x=trees[i*5]*2-2048,z=trees[i*5+1]*2-1776,h=trees[i*5+2]/10;
    if(Math.abs(x+120)<74&&z>841&&z<894)continue; // Gate terraces
    if(W.courtTrees(x,z,h))continue;
    if(x>808&&x<892&&z>642&&z<732||Math.abs(x-850)<14&&z>605&&z<658)continue;
    if(z<839&&z>591&&Math.abs(x-clamp((630-z)*.923,-120,0))<9.41)continue;
    if(x>1191&&x<1281&&z>138&&z<203)continue;
    if(x>1183&&x<1312&&z>107&&z<241&&trees[i*5+4]<133)continue;
    if(x>-32&&x<141&&z>391&&z<653&&Math.abs(z-539+.189*x)<83)continue;
    const y=height(x,z);
    v.set([x,y-.66,z,h,trees[i*5+3],trees[i*5+4]/255],live++*6);
   }
   extra.forEach((e,i)=>v.set(e,6*(live+i)));
   return {key:'trees',vertices:v.subarray(0,(live+extra.length)*6),layout:[3,3],instances:live+extra.length};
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
       const y=mix(apron,value*2,fade);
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
   for(const s of [-1,1])sea(2048*s,310,10600*s,2320,11,8);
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
   yield labelled('cathedral',...W.citadel(field));
   yield labelled('cathedral-interior',...W.nave(field));
   yield labelled('canyon-path',...W.mesa(field));
   yield labelled('sun-kiva-exterior',...W.kiva(field));
   yield labelled('kiva-interior',...W.hearth(field));
   yield labelled('desert-canyon',...W.phantasm(field));
   yield labelled('zen-pagoda',...W.pagoda(field));
   yield labelled('pagoda-interior',...W.meditation(field));
   yield labelled('guardian',...W.guardian(field));
   yield labelled('kaya-island',...W.island(field));
   yield labelled('kaya-causeway',...W.causeway(field));
   yield labelled('central-plaza',...W.plaza(field,plantings));
   yield W.visitors(field);
   yield [...W.wildlife(field),rock,...scenery];
   yield W.tidelands(field);
   yield W.riverGarden(field,shore);
   yield W.grove(field,trees(field,plantings));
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
 function scene(field,parts=sceneParts(field)){
   return Array.from(parts).flat();
 }
 // Orbit centre [x,y,z], yaw measured east of south, tilt above horizontal.
 // Original tributary and waterfall north of Mirror Lake. Both camera
 // stops use the drainage model. Neither represents a catalog district.
 W.inletSites=[
    {id:'mirror-cascade',name:'Mirror Cascade',position:[1104,121,-164],
     text:'The river drops 114 meters into a spray-filled pool. Follow the current toward Mirror Lake or fly uphill to its source.'},
    {id:'high-tarn',name:'High Tarn',position:[1216,248,-824],
     text:'This mountain pool feeds the winding river above Mirror Cascade. Swim in the cool shallows or follow the river back to the lake.'}
 ];
 W.inletSite=(x,z)=>x>896&&z< -59&&z> -925?(z< -480?'high-tarn':'mirror-cascade'):null;
 const presets={
   'lake-walk':[563.71,72.933,376.87,2.678,.0973,48.51],
   'west-garden-walk':[-337,101.41,-43,1.984,.25,141.926],
   estuary:[190,8,975,.698,.296,314],
   // Same eye and look direction, with the pivot on the visible
   // shoulder of the spring so panning never starts below ground.
   'alpine-spring':[466.934922,568.779628,-1498.558946,.09,1.095,378],
   'upper-falls':[304,388,-1378,-.137,.259,336],
   'headwater-reservoir':[320,367,-1197,-.077,.386,501],
   'valley-overview':vista([-190,690,1807,-34,101,264]),
   'rainbow-bridge':[.526,61.35,541.46,1.845,.121,98.23],
   'rainbow-river':[96,56,519,1.796,.084,97],
   'sea-landing':vista([-232,50,1017,-118,19,895]),
   'grand-gate-closed':[-120,37.257,845,.003,-.136,69.016],
   'grand-gate-open':[-120,37.46,845,.007,-.091,81.79],
   'central-plaza':[0,102.712,-70,.429,.125,57.514],
   'moorish-oasis':[-790,121.703,-40,0,.144,128.84],
   'sun-kiva':[-883,187,-430,-.517,.172,115.31],
   'phantasm-tree':[-958.7,239.46,-749,2.581,.168,111.3],
   'cathedral':[586,346,-982,.75565,.19315,338.816],
   'waterfall':vista([445,319,-461,250,215,-880]),
   'plunge-pool':[244,119,-729,-.48,.39,253],
   'mirror-lake-aerial':[907,64,131,.296,.766,792],
   'mirror-cascade':vista([1045,114,50,1104,121,-164]),
   'high-tarn':vista([1245,266,-873,1200,253,-790]),
   'mirror-lake':vista([1076.25,66.42,367,1164.5,82.422,119]),
   'koi-shallows':[682,64,145,-1.32,.34,156],
   'zen-pagoda':vista([1104.6,71.48,265.513,1234.542,87.238,149.684]),
   'kaya-causeway':vista([902.6,36.027,825.6,841.9,14.485,754.86]),
   'kaya-island':vista([1015.382,48.916,1318.311,1007.312,40.715,1357.61]),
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
   // Follow the one river downstream. Every leg is opt-in. An eye
   // moving backwards near the falls keeps the actual drop in view.
   'alpine-spring':{
     to:'upper-falls',label:'To Upper Falls',duration:22000,
     shots:[
       [504,827,-1388,491,557,-1564],
       [511,768,-1462,525,582,-1615],
       [493,711,-1514,529,593,-1622],
       [462,666,-1521,507,574,-1624],
       [419,623,-1507,458,557,-1581],
       [374,588,-1491,406,528,-1557],
       [337,557,-1457,365,518,-1539],
       [309,531,-1418,310,495,-1505],
       [293,501,-1375,304,467,-1426],
       [293,464,-1339,307,438,-1406],
       [301,428,-1289,307,413,-1391],
       [319,419,-1226,308,393,-1381],
       [319,432,-1162,304,388,-1378],
       [297,451,-1110,304,388,-1378]
     ]
   },
   'upper-falls':{
     to:'headwater-reservoir',label:'To reservoir',duration:10100,
     shots:[
       [227,451,-1031,303,379,-1365],
       [202,423,-997,308,354,-1317],
       [194,409,-950,318,325,-1247],
       [202,422,-905,334,309,-1188],
       [231,451,-852,345,317,-1157],
       [267,493,-799,333,337,-1154]
     ]
   },
   'headwater-reservoir':{
     to:'waterfall',label:'To Great Cataract',duration:16400,
     shots:[
       [315,504,-763,309,312,-1084],
       [329,445,-798,297,298,-1014],
       [306,389,-819,278,288,-955],
       [264,349,-821,254,280,-916],
       [226,316,-808,241,251,-883],
       [199,265,-781,245,221,-881],
       [201,216,-735,249,196,-869],
       [242,178,-682,251,184,-872],
       [315,181,-637,242,192,-863],
       [381,221,-578,212,203,-859],
       [421,268,-512,169,210,-837]
     ]
   },
   'waterfall':{
     to:'waterfall-lake',label:'To Mirror Lake',duration:26900,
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
       [931,89,337,1091,79,168],
       [1023,78,367,1145,77,130]
     ]
   },
   'waterfall-lake':{
     to:'rainbow-river',label:'To Rainbow River',duration:21200,
     shots:[
       [1041,78,301,1141,79,93],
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
     shots:[
       [166,58.851,507,67,53,524],
       [143,56.12,512,40,53,530],
       [119,58.97,517,16,54.872,538],
       [98,65.8,521,0,57.179,540],
       [89,75.871,526,0,61.937,541.53]
     ]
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
     to:'starlight-pavilion',label:'Cross to Kaya',duration:19600,
     shots:[
       [886.8,33.6,793.61,846.877,20.719,696.455],
       [868.213,29.423,742.381,851.496,20.366,695.841],
       [851.217,24.211,709.319,841.016,16.741,699.873],
       [844.742,20.667,696.928,837.685,15.363,711.55],
       [848.898,17.617,698.644,848.774,13.77,741.72],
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
       [1006.13,39.453,1172.526,1106.797,46.881,1229.741],
       [1038.876,47.05,1199.3,1109.46,47.084,1228.847],
       [1051.123,49.176,1230.44,1110.303,49.662,1229.483],
       [1067.174,48.31,1268.251,1110.741,48.972,1230.774],
       [1088.414,45.781,1287.387,1110,48.827,1230]
     ]
   },
   'starlight-pavilion':{
     to:'kaya-island',label:'To guardian',duration:9600,
     shots:[
       [1125.293,48.421,1281.341,1110,47.846,1230],
       [1118.116,57.422,1264.148,1094.672,43.61,1245.624],
       [1094.011,59.912,1253.384,1062.143,34.754,1282.917],
       [1062.03,56.315,1265.247,1011.614,37.589,1353.447],
       [1044.612,53.38,1278.441,1010,37.91,1360],
       [1030.062,48.873,1291.71,1009.415,39.046,1359.164],
       [1021.44,46.647,1305.063,1007.888,39.975,1358.69]
     ]
   },
   'grand-gate-open':{
     to:'rainbow-bridge',label:'To bridge',duration:11600,
     shots:[
       [-121.31,25.68,890,-120,30.05,842],
       [-119.58,24.56,865,-120,25.5,821],
       [-120,24.236,845,-120,23.516,800],
       [-120,25.455,818,-118,30.157,770],
       [-120,30.227,789,-105,37.245,743],
       [-118,38.942,762,-89,41.56,731],
       [-100.36,47.135,738,-68,42.73,700],
       [-80,51.741,715,-45,39.35,674],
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
      [-180,634,1724,-47,96,334],[-170,552,1623,-70,86,419],
      [-166,441,1524,-88,74,475],[-165,332,1424,-96,63,545],
      [-162,243,1304,-107,38,661],
      [-153,167,1229,-109,32,783],
      ...gateApproach
   ]
 };
 // Approach from the west, keeping the staircase and the gate in view.
 routes['valley-overview'].branch={
   to:'sea-landing',label:'By sea',duration:21400,shots:[
      [-208,593,1710,-51,98,336],[-232,466,1581,-74,90,445],
      [-257,333,1450,-98,63,564],[-277,228,1334,-113,39,712],
      [-283,142,1221,-119,29,813],[-269,88,1127,-122,23,873],
      [-249,62,1062,-122,21,892]
   ]
 };
 routes['sea-landing']={
   to:'grand-gate-closed',label:'To the gate',duration:10400,shots:[
      [-218,43,1011,-122,21,890],[-191,33,1001,-122,22,883],
      [-155,26,984,-120,26,864],[-129,24,961,-120,29,850],
      [-121,25,937,-120,34,846]
   ]
 };
 routes['kaya-island']={
   to:'baal-temple',label:'To the temple',duration:15100,
   shots:[
      [986.884,49.821,1322.049,1009.761,40.769,1358.027],
      [965.417,53.748,1340.047,1010,41.353,1358.536],
      [962.156,57.174,1363.816,1010,40.369,1360],
      [976.442,60.617,1389.881,1011,37.146,1361],
      [1002.673,61.114,1407.352,1024.672,32.774,1366.351],
      [1031.371,54.738,1406.286,1061.9,27.206,1379.624],
      [1052.754,43.342,1398.542,1097.232,26.372,1399.121],
      [1064.229,36.738,1386.768,1128.763,24.469,1406.097],
      [1081.717,26.681,1399.307,1142.159,25.823,1411.632],
      [1107.434,33.623,1410.49,1161.49,36.312,1421.165],
      [1122.871,48.643,1444.482,1170.79,42.189,1428.138],
      [1130.875,53.256,1475.619,1182.141,45.146,1419.763],
      [1148.718,48.44,1497.656,1189.416,46.132,1411.325]
   ]
 };
 routes['baal-temple']={
   to:'grand-gate-closed',label:'Return to gate',duration:31900,
   shots:[
     [1182.41,46.733,1514.011,1188.394,45.136,1415.394],
     [1193.642,51.181,1528.979,1167.844,40.176,1418.731],
     [1190.642,55.134,1541.638,1103.17,30.213,1413.448],
     [1167.134,54.611,1552.612,1042.641,24.674,1428.754],
     [1121.617,42.428,1561.13,976.353,18.539,1462.151],
     [1059,29,1554,914,18,1468],[983,19,1530,830,12,1451],
     [901,18,1497,725,7,1382],[831,42,1440,662,13,1254],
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
    [80,169,-644,241,193,-837],
    [154,154,-701,246,187,-854],
    [224,158,-729,263,204,-852],
    [288,172,-745,282,234,-876],
    [346,209,-751,336,272,-888],
    [399,266,-761,435,306,-907],
    [449,318,-781,525,331,-917],
    [505,350,-797,587,343,-931],
    [566,374,-786,621,351,-960],
    [635,393,-751,622,354,-966],
    [698,412,-745,601,355,-969]
 ];
 routes['desert-canyon']={
   to:'cathedral',label:'Across the valley',duration:37900,
   shots:[
     [-940,254,-875,-960,239,-750],[-993,252,-868,-960,239,-750],
     [-1043,262,-841,-957,239,-749],[-1081,286,-790,-948,233,-747],
     [-1095,321,-723,-925,219,-734],[-1064,349,-660,-867,204,-696],
     [-990,368,-616,-775,197,-663],[-891,373,-597,-651,171,-633],
     [-778,354,-584,-534,172,-618],[-664,315,-576,-441,159,-613],
     [-559,260,-570,-345,173,-579],[-460,217,-567,-226,170,-569],
     [-364,198,-557,-138,163,-579],[-250,205,-551,-32,164,-603],
     [-133,208,-553,106,169,-692],[-24,194,-588,195,183,-775],
     ...rise
   ]
 };
 // Same lake and shoreline. A rising arc connects the lakeside to
 // an overlook that frames the inlet, outflow and eastern pavilion.
 const lakeRise=[
    [1061,77,390,1150,82,122],
    [1042,113,435,1114,78,128],
    [1024,179,501,1060,73,132],
    [1024,282,566,996,69,135],
    [1046,416,630,934,66,134],
    [1068,542,665,913,64,132]
 ];
 routes['waterfall-lake'].branch={
    to:'mirror-lake-aerial',label:'From above',duration:11320,shots:lakeRise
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
   branch:{to:'mirror-lake-aerial',label:'Over the lake',duration:15500,shots:[...poolApproach].reverse()}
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
    [1010,78,378,1131,81,143],
    [1051,69,370,1152,82,124]
   ]
 };
 routes.waterfall.branch={
   to:'cathedral',label:'To cathedral',duration:22400,
   shots:[
     [381,302,-457,106,213,-808],
     [308,271,-473,101,207,-802],
     [232,232,-502,125,211,-804],
     [166,201,-551,178,211,-828],
     [153,166,-609,228,203,-844],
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
      [569.115,80.73,332.71,559.389,71.691,375.611],
      [550.52,80.89,338.54,554.842,70.311,368.431],
      [539.949,76.417,343.428,553.982,70.28,368.03],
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
     [156,26,868,185,4,961],
     [196,33,953,235,5,1034],
     [256,54,1029,288,7,1091],
     [323,74,1083,260,9,1060],
     [375,102,1145,211,11,999]
   ]
 };
 function vista(shot){
   const [a,b,c,x,y,z]=shot;
   const dx=a-x,dy=b-y,dz=c-z;
   return [x,y,z,Math.atan2(dx,dz),Math.atan2(dy,Math.hypot(dx,dz)),Math.hypot(dx,dy,dz)];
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
   const shots=[cameraPose(start),...points,cameraPose(end)];
   const sample=(i,k)=>shots[clamp(i,0,shots.length-1)][k];
   // Evaluate Hermite tangents with consistent signs at both ends, then
   // redistribute time by the path length and the angle turned. Otherwise
   // each keyframe can briefly reverse the eye or whip the look direction.
   const n=shots.length-1,segments=n*20;
   function point(progress){
     const i=Math.min(n-1,Math.floor(progress)),u=progress-i;
     return shots[i].map((b,k)=>{
        const a=sample(i-1,k),c=sample(i+1,k),d=sample(i+2,k);
        return mix(b,c,u*u*(3-2*u))+.5*u*(1-u)*((1-u)*(c-a)-u*(d-b));
     });
   }
   const costs=[0],heading=p=>unit([p[3]-p[0],p[4]-p[1],p[5]-p[2]]);
   let last=shots[0],dir=heading(last);
   // Allocate more time to turning on the long, high-speed routes.
   // Keep the tighter door and dive curves at their own scale.
   const weight=route.to?82:route.shots.length<15?7.62:24.3;
   for(let i=1;i<=segments;i++){
     const q=point(i/20),next=heading(q);
     const d=Math.hypot(q[0]-last[0],q[1]-last[1],q[2]-last[2]);
     const angle=Math.hypot(...sub(dir,next));
     const cost=Math.hypot(d,angle*weight,.007);
     costs.push(costs[i-1]+cost);
     last=q;
     dir=next;
   }
   const edge=.138;
   const ramp=t=>(t-edge*Math.sin(Math.PI*t/edge)/Math.PI)*.5;
   return part=>{
     const t=part<edge?ramp(part):part>1-edge?1-edge-ramp(1-part):part-edge*.5;
     const goal=clamp(t/(1-edge),0,1)*costs[segments];
     let lo=0,hi=segments;
     while(lo+1<hi){
        const mid=(lo+hi)>>1;
        if(costs[mid]<goal)lo=mid;
        else hi=mid;
     }
     const f=(goal-costs[lo])/(costs[hi]-costs[lo]);
     return vista(point((lo+f)/20));
   };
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
   'pagoda-interior':{
      code:4,outside:'zen-pagoda',center:[1249.57,74.641,166.182],width:15.977,depth:9.926,
      view:[1264.596,74.641,156.947,1251.699,74.831,174.991],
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
    'kaya-portrait':{code:22,focus:true,outside:'kaya-island',center:[1005.438,47.326,1356.436],
       yaw:-2.398,tilt:.068,range:19.42,lens:.358,fit:.245,arc:2.064,elevation:[-.512,.612]}
 };
 for(const [id,r] of Object.entries(closeups))presets[id]=[...r.center,r.yaw,r.tilt,r.range,r.code,1];
 // These stages exist only to preview memorial designs. They do not
 // convert the original catalog's coordinates or create plot records.
 const gardenRooms={};
 for(const [i,site] of (EV.gardens||[]).entries()){
    const {id,yaw,position:[x,y,z],water}=site;
    if(water==null){
       presets[id]=[x,y+1.8,z,yaw,.31,31];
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
   const side=(southBank(view)*portraitFor(aspect)*.052-.295*falls*cataractFrame(aspect))*dist;
   return [x+side*Math.cos(yaw),y,z-side*Math.sin(yaw)];
 }
 function portraitCamera(v,room,f,aspect){
   const [x,y,z,yaw]=v,eye=eyePoint(v);
   // Leave room for the flowers on wide screens. Recenter on phones.
   const n=room.macro?1-clamp((1.13-aspect)*1.48,0,1):0;
   const target=[x+.023*n*Math.cos(yaw),y+.0016*n+.017*n,z-.023*n*Math.sin(yaw)];
   const front=unit(sub(target,eye)),right=unit(cross(front,[0,1,0])),up=cross(right,front);
   const lens=Math.max(room.lens,room.fit/Math.max(.32,aspect))*v[7];
   return {eye,target,front,right,up,lens:[aspect*lens,lens],distance:Math.hypot(...sub(target,eye)),inside:room,
      focusDistance:dot(front,sub(room.center,eye)),shadowRadius:room.macro?18:44,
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
   const panorama=Math.max(.18-.18*clamp(Math.hypot(x+120,z-845)/123,0,1),.36-.36*clamp(Math.hypot(x,z+70)/98,0,1),1-clamp(Math.hypot(x,z-540)/127,0,1),1-clamp(Math.hypot(x-465,z+1520)/165,0,1));
   // Near the southern shore, widen the lens on phones instead of
   // backing the eye into the bank or foliage.
   const shore=southBank(view);
   const dist=room||anchored?range:range*(1+portrait*(.115+.485*panorama)*(1.-shore));
   const dir=[Math.sin(yaw),0,Math.cos(yaw)];
   const target=aim(view,aspect,dist),eye=ray([x,y,z],dir,dist*Math.cos(tilt));
   eye[1]+=dist*Math.sin(tilt);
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
    // Widen the orbit above the skyline on long pullbacks. A
    // low-angle view lifts progressively, including over open sea.
    if(!anchored){
       const lift=clamp((dist-628.)/911.,0,1);
       eye[1]=Math.max(eye[1],lift*(y*.693+(dist-628.)*.481));
    }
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
   const lens=optical*fit*lakeFit*fortFit*treeFit*courtFit*Math.tan(Math.PI/180*(27-4.62*shore*(1.-portrait)+plaza*3.371*(1.-portrait)+crossing*1.141*(1.-portrait)+portrait*(7.5+4.3*panorama)+4.77*hall+5.116*nave+4.368*hearth+3.919*kiva*(1.-portrait)+(9.27-3.33*portrait)*zen+7.713*wetLens))*(room?view[7]:1);
   // Camera clearance and compositional offsets can move either endpoint.
   // Use the final sightline for the handoff into a dive or a flight.
   const distance=Math.hypot(target[0]-eye[0],target[1]-eye[1],target[2]-eye[2]);
   return {eye,right,up,front,target,inside:room,distance,underwater,waterline,depth,submerged,lens:[aspect*lens,lens]};
 }
 function project(point,c){
   const d=sub(point,c.eye),z=dot(c.front,d);
   return [.5+.5*dot(c.right,d)/z/c.lens[0],.5-.5*dot(c.up,d)/z/c.lens[1],z];
 }
 Object.assign(W,{rooms,closeups,gardenRooms,roomFor,roomTransition,eyePoint,interiorMotion,routes,journey,vista,cataractFrame,decode,groundAt,atlasPoint,sceneParts,scene,preset,presets,camera,aim,project,clamp,mix,lerp,unit,sub,cross,dot,ray,TAU});
})();
