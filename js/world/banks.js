'use strict';
(() => {
const W=EV.world;
const {sin,cos,PI,abs}=Math;
// An irregular rounded boulder with smooth split normals and a flattened bed.
function shape(n){
 const vertices=[];
 function corner(u,v){
   const y=sin((v-.5)*PI);
   const c=cos((v-.5)*PI);
   return [sin(u*2*PI)*c,y,cos(u*2*PI)*c];
 }
 for(let i=0;i<n;i++)for(let j=0;j<5;j++){
   const a=corner((i+j*.24)/n,j/5),b=corner((i+1+j*.24)/n,j/5);
   const c=corner((i+1.24+j*.24)/n,(j+1)/5),d=corner((i+.24+j*.24)/n,(j+1)/5);
   if(j)vertices.push(...a,...b,...d);
   if(j<4)vertices.push(...d,...b,...c);
 }
 return new Float32Array(vertices);
}
function banks(field,plantings){
 const {height,top,n,step}=field;
 const lite=n===513;
 const rng=W.random(817436);
 const rand=(a,b)=>a+(b-a)*rng();
 const delta=(x,z)=>height(x,z)-height(x,z,true);
 const boulders=[],shore=[];
 // Separate seed so a change in talus does not move the river stones,
 // bridge eddies, trees or other landmarks.
 const talus=W.random(7743);
 const stone=(x,y,z,s,w=0)=>{
   const h=s*rand(.55,1.18),d=s*rand(.68,1.46),yaw=rand(0,6.283),tone=rand(.63,1.18);
   if(x>1204.3&&x<1232&&abs(z-170)<8.2)return;
   // Keep boulders on the tidal edge outside both sides of the pier.
   if(z>1497&&z<1548.11&&abs(x-1190)<(z>1526?5.566:3.451)+1.24*Math.max(s,d))return;
   if(z< -672&&y>104){
     // Rockfalls land in fans under fractures. Leave intervening
     // reaches of bare shoreline instead of bordering the whole lake.
     const field=sin(.043*x+.071*z)+.75*sin(.128*x-.037*z)+.45*cos(.246*x+.125*z);
     const mass=W.clamp(.44+.358*field,0,1);
     if(mass<.094||talus()>.41+.58*mass)return;
     const size=.149+.834*mass*(.586+.452*talus());
     const width=s*size,level=height(x,z,true),base=height(x,z);
     const lift=h*size*(.432+.446*talus());
     if(base+lift<level-1.3)return;
     const damp=W.clamp(.47+(level-base)*.319,0,1);
     boulders.push(x,base-.134*lift,z,width,lift,d*size,yaw,damp,tone);
     if(width<1.09)return;
     const chips=lite?2:5;
     for(let i=0;i<chips;i++){
        const a=6.283*talus(),r=width*(.89+.836*talus());
        const X=x+r*sin(a),Z=z+r*cos(a),Y=height(X,Z);
        const slab=width*(.071+.27*talus());
        const water=height(X,Z,true);
        if(Y+slab<water-.627||Y-water>6.2)continue;
        boulders.push(X,Y-.16*slab,Z,slab,slab*(.346+.747*talus()),
           slab*(.674+.723*talus()),a,W.clamp(.646+(water-Y)*.44,0,1),.688+.331*talus());
     }
     return;
   }
   boulders.push(x,y,z,s,h,d,yaw,w,tone);
 };
 // Interpolate actual wet/dry zero crossings across both grid axes. The
 // tide line, rock fields, reeds and willows all use the same edge samples.
 function scatter(x,z,dx,dz,a,b){
    const t=a/(a-b);x+=dx*t;z+=dz*t;
    const w=height(x,z,true);
    if(z< -1728||w>615||x< -1760||x>1820||z>1634)return;
    if(abs(x-250)<45&&abs(z+880)<49||abs(x-304)<32&&abs(z+1390)<51)return;
    const bridge=abs(x)<146&&abs(z-537)<147;
    const river=x>-104&&x<735&&z<992&&z>-855;
    const lake=x>474&&x<1212&&z<407&&z>-64;
    const gorge=z< -670;
    const sign=delta(x+3,z)-delta(x-3,z),az=delta(x,z+3)-delta(x,z-3);
    const h=Math.hypot(sign,az)||1,s=sign/h,c=az/h;
    const chance=bridge?1:gorge?.84:lake?.64:river?.89:.17;
    if(rng()>chance)return;
    if(w>0.1&&w<151&&h<3.51)shore.push([x,z,s,c,w]);
    for(let j=0;j<(bridge?10:gorge?3:river?4:2);j++){
      const along=rand(-3.7,3.7);
      const land=rand(bridge?-5:-2.3,bridge?6.5:3.8);
      const xx=x+along*c+land*s,zz=z-along*s+land*c;
      const y=height(xx,zz),water=height(xx,zz,true);
      if(abs(y-w)>7)continue;
      const base=bridge?rand(.336,1.8):gorge?rand(.88,4.82):rand(.236,1.82);
      const scale=j?base*rand(.38,.87):base*1.193;
      const above=water-y;
      if(above>scale*1.1)continue;
      stone(xx,y-.09*scale,zz,scale,Math.min(1,Math.max(0,above*.386+.38)));
    }
 }
 for(let j=1;j<n-2;j++){
   const z=j*step-1776;
   for(let i=1;i<n-2;i++){
     const p=(j*n+i)*2,data=field.data;
     const a=data[p]-data[p+1],b=data[p+2]-data[p+3],c=data[p+2*n]-data[p+2*n+1];
     if((a<0)!==(b<0))scatter(i*step-2048,z,step,0,a,b);
     if((a<0)!==(c<0))scatter(i*step-2048,z,0,step,a,c);
   }
 }
 for(let i=0;i<(lite?460:1350);i++){
   const x=rand(-100,146),z=rand(465,604);
   const y=height(x,z);
   if(top(x,z)-y<.16||top(x,z)-y>5.52)continue;
   stone(x,y+.132,z,rand(.19,1.14),1);
 }
 // Gravel shelves, half-submerged slabs and loose cobbles in the reach
 // upstream of the bridge. Their geometry determines a local wake field.
 const yaw=rand(-.23,.27);
 const shallow=(x,z,r,top)=>{
   const base=height(x,z),level=height(x,z,true);
   if(level<33||base>level-.007)return;
   const rx=r*rand(.718,1.229),rz=r*rand(.637,1.024);
   const crown=level+top;
   const depth=crown-base;
   if(depth<.031)return;
   const h=Math.max(.337*r,depth*rand(.557,.747));
   boulders.push(x,crown-h,z,rx,h,rz,rand(-1.5,1.5)+yaw,top<.23?.973:.536,rand(.754,1.241));
 };
 const clusters=[
   [103,497.37,3.251,.88],[127,492.11,1.693,.37],[133.4,492.6,2.137,.77],
   [132.31,500.37,1.352,.318],[141.6,501.39,1.926,.344],[144.1,504.8,1.135,.257],
   [148.9,510.17,1.512,.417],[153.73,513.6,2.339,.535],[157.4,516.63,2.083,.973],
   [154.1,492.23,1.731,.393],[160.14,488.31,3.463,1.217],
   [164.21,512.03,2.455,1.423],[169.51,509.81,2.08,.711],[173.11,508.62,2.682,1.144],
   [172.27,492.36,1.477,-.26],[177.82,495.61,1.644,-.587],[180.1,495.03,1.07,-.167],
   [171.83,506.03,1.542,.334],[175.51,504.,1.217,-.041],[174.27,502.15,1.424,-.479],
   [165.71,502.03,1.762,-.559],[155.3,504.9,.881,-.642],[182.94,504.11,1.585,-.967],
   [196.81,487.14,2.273,.417],[208.54,489.58,2.722,.486]
 ];
 for(const [x,z,r,h] of clusters){
    shallow(x,z,r,h);
    for(let j=0;j<(lite?9:17);j++){
       const a=j*2.39996,d=r*rand(.889,2.692);
       const radius=r*rand(.173,.665);
       shallow(x+d*sin(a),z+d*cos(a),radius,Math.min(.211,h*rand(.272,.732))-rand(.092,.846));
    }
 }
 for(let j=0;j<(lite?1477:3476);j++){
    const x=rand(49,251),z=rand(476,555);
    const depth=top(x,z)-height(x,z);
    if(depth<.09)continue;
    const rad=rand(.063,1.028);
    stone(x,height(x,z)+rad*.297,z,rad,depth>.477?1:.573);
 }
 // Bands of bedrock emerge above the shallow flats at both ends
 // of Rainbow Bridge. Find the wet edge on each grid independently.
 const randBar=W.random(18931),pick=(a,b)=>a+randBar()*(b-a);
 for(const side of [-1,1]){
   const at=x=>{
     let z=535-x*.246;
     while(delta(x,z)<0&&abs(z-530)<94)z+=side*.41;
     if(abs(z-530)>93)return null;
     const off=.41*delta(x,z)/(delta(x,z)-delta(x,z-side*.41)||1);
     return z-side*off;
   };
   const ridge=side<0?[[7,2.74],[11.67,1.73],[14.31,2.56],[20.48,2.64],[25.5,1.86],[28.63,3.71],[35.1,2.11],[43.41,3.24],[58.13,2.41],[81.27,2.44]]:
      [[6.11,2.618],[10.77,2.481],[13.48,1.861],[18.7,2.889],[23.41,2.39],[29.18,2.87],[38.24,2.621],[51.64,1.931],[63.33,1.876],[73.114,2.413]];
   for(const [x0,s] of ridge){
      const near=at(x0);
      if(near==null)continue;
      for(let j=0;j<(lite?27:53);j++){
         const bed=j<3;
         const r=s*(j===0?.913:bed?pick(.391,.745):j<10?pick(.137,.397):pick(.043,.172));
         const x=x0+(j===0?0:pick(-1.91,1.91)*s),z=near-.383*(x-x0)+side*(j?pick(-2.04,3.26):pick(-.677,.973))*s;
         const y=height(x,z),w=height(x,z,true);
         const h=bed?pick(.595,.823)*r:pick(.537,1.14)*r;
         if(w-y>h+1.34||y>w+4.3)continue;
         // Use the same fractured silhouette above and below the surface.
         boulders.push(x,y+pick(-.21,.011)*h,z,r,h,r*pick(.763,1.387),pick(.385,.871)+.194*side,
            W.clamp(.281+(w-y)*.614,0,1),pick(.713,1.307));
      }
   }
 }
 // Fine gravel sits on the submerged benches, interrupted by runs of
 // exposed, fractured rock. Keep these below the water and out of the
 // swimming routes at the plunge pool and the western lily garden.
 {
    const seed=W.random(39251),pick=(lo,hi)=>lo+seed()*(hi-lo);
    for(const [u,v,a,b,tilt,count] of [
        [766,-14,113,48,.29,82],[1067,77,94,46,1.04,76],
        [990,363,94,36,-.36,71],[752,364,74,43,.52,70],[595,253,33,69,-.66,45],
        [172,-1174,97,49,1.177,66],[397,-1271,101,53,.58,57],
        [463,-1036,67,47,.812,48],[320,-971,66,34,-.34,39],
        [662,-1648,43,24,.343,21]
    ]){
       const s=sin(tilt),c=cos(tilt);
       for(let i=0;i<count;i++){
          const t=pick(0,6.283),rad=Math.sqrt(seed());
          const f=a*rad*cos(t),g=b*rad*sin(t);
          const px=u+f*c-g*s,pz=v+f*s+g*c;
          const mood=pick(.63,1.24),size=pick(.989,4.17);
          for(let j=0;j<(lite?4:9);j++){
             const edge=pick(-7.13,7.17),fringe=pick(-4.6,4.6);
             const x=px+c*edge-s*fringe,z=pz+s*edge+c*fringe;
             const y=height(x,z),d=height(x,z,true)-y;
             if(d<.986||d>8.87||height(x,z,true)<62.983)continue;
             const radius=size*pick(.31,1.136);
             const heightScale=Math.min(d*.636,radius*pick(.337,.568));
             boulders.push(x,y-heightScale*.141,z,radius,heightScale,radius*pick(.41,.899),-tilt+pick(-.426,.392),.941,mood*pick(.79,1.226));
          }
       }
    }
 }
 // RG store lateral deflection and a pressure ridge. B is the amount of
 // entrained air. No changes to the terrain or height of the river.
 const width=lite?640:1280,rows=width/2;
 const pixels=new Uint8Array(width*rows*4);
 const px=width/320;
 for(let k=0;k<boulders.length;k+=9){
    const x=boulders[k],z=boulders[k+2];
    if(x< -33||x>264||z<453||z>599)continue;
    const level=height(x,z,true),rise=boulders[k+1]+boulders[k+4]-level;
    if(rise<-.443||level<39||height(x,z)>level+.115)continue;
    const r=(boulders[k+3]+boulders[k+5])*.494;
    if(r<.31)continue;
    const j0=(z-448)*px,i0=(x+40)*px;
    const size=px*r;
    const amp=W.clamp((rise+.463)/.751,0,1);
    const iLo=Math.max(0,Math.floor(i0-size*7)),iHi=Math.min(width,i0+size*3.3);
    const jLo=Math.max(0,Math.floor(j0-size*3.529)),jHi=Math.min(rows,j0+size*4.22);
    for(let j=jLo;j<jHi;j++)for(let i=iLo;i<iHi;i++){
       const a=((i+.5-i0)*.979-(j+.5-j0)*.202)/size;
       const b=((j+.5-j0)*.979+(i+.5-i0)*.202)/size;
       const rho=Math.sqrt(a*a+b*b);
       const lip=Math.exp(-2.817*(rho-1.061)**2)*W.clamp(.842+.371*a,0,1);
       const tail=Math.max(0,-a),brim=abs(b)-.765-.242*tail;
       const eddy=Math.exp(-.133*tail*tail-1.82*brim*brim)*W.clamp(-a+.367,0,1);
       const curl=W.clamp(.631*lip+eddy,0,1);
       const k0=4*(j*width+i);
       const wake=amp*Math.min(1,lip+.898*eddy+.319*Math.exp(-.164*tail*tail-.72*b*b)*W.clamp(-a,0,1));
       if(pixels[k0+2]>=wake*255.)continue;
       pixels[k0]=127+Math.sign(b)*113.*curl;
       pixels[k0+1]=Math.min(255,(.988*lip+.436*eddy)*255);
       pixels[k0+2]=Math.round(wake*255.);
       pixels[k0+3]=255;
    }
 }
 field.wakes={pixels,width,height:rows};
 const rock={key:'boulder',detail:'gneiss.jpg',vertices:new Float32Array(boulders),layout:[3,3,3],shape:shape(lite?6:9),shapeLayout:[3],instances:boulders.length/9,detailLevels:[]};
 return {rock,shore};
}
const rock=`layout(location=0) in vec3 origin;
layout(location=1) in vec3 axes;
layout(location=2) in vec3 seed;
layout(location=3) in vec3 local;
out vec3 world,normal;
out vec3 tint;flat out vec2 layers;
void main(){
   float a=seed.x;
   mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
   vec3 q=local;
   float cut=dot(q,vec3(1.8,-6.23,12.71));
   float rand=sin(a*51.+cut)*.116+sin(q.y*2.37+a*11.)*.085;
   vec3 stone=sign(q)*pow(abs(q),vec3(.78))*(1.+rand);
   stone.y+=.24*q.x*sin(a*18.)+.074*q.z*cos(a*6.);
   stone*=axes;
   stone.xz=rot*stone.xz;
   world=origin+stone;
   normal=normalize(local/axes);normal.xz=rot*normal.xz;
   tint=vec3(seed.yz,stone.y/axes.y);layers=vec2(sin(a*31.),cos(a*31.));
   gl_Position=projectPoint(world);
   float d=distance(shadowMode?lightBox.xyz:eye,origin);
   if(atlas.z<.01&&d>(shadowMode?lightBox.w*1.9:515.+axes.x*360.))gl_Position=vec4(2.,2.,2.,1.);
}`;
const rockFS=`in vec3 world,normal;in vec3 tint;flat in vec2 layers;
out vec4 result;
void main(){
  vec3 n=normalize(normal);
  vec3 flatN=normalize(cross(dFdx(world),dFdy(world)));
  n=normalize(mix(n,flatN,.43));
  vec2 uv=(world.xz+vec2(.52,-.78)*world.y)*.53;
  vec3 scan=texture(rockTex,uv).rgb;
  vec3 detail=texture(stoneNormalTex,uv*1.34).rgb;
  vec3 pert=vec3(detail.xy-.5,detail.z-.52);
  float m=texture(soilTex,uv*.44).r;
  n=normalize(n+1.8*(pert-n*dot(n,pert)));
  vec3 color=mix(vec3(.476,.472,.455),vec3(.732,.661,.522),clamp(tint.y*1.77-.97,0.,1.));
  float moss=smoothstep(.72,1.2,m+.46*n.y+.42*scan.r)*(1.-tint.x);
  color=mix(color,vec3(.236,.302,.125),moss);
  color*=tint.y*(.26+1.29*scan.rgb)*(.723+.61*m)*(1.-tint.x*.24);
  // Quartz seams and iron staining break up the smooth baked rock.
  vec2 seam=vec2(dot(world.xz,layers)+.34*world.y,world.y-.312*world.z+.238*world.x);
  vec2 crease=seam*.252+(scan.bg-.5)*.199+(detail.rg-.52)*.116;
  vec3 layer=texture(wallTex,abs(fract(crease*.5)*2.-1.)).rgb;
  float band=layer.r*.31+layer.g*.54+layer.b*.15;
  float quartz=smoothstep(.598,.879,band*.731+.316*scan.r+.152*detail.r);
  float pale=smoothstep(.53,.726,scan.r*.627+scan.b*.15+band*.437);
  color=mix(color,vec3(.783,.727,.652)*(.724+.372*layer),.222*quartz+.117*pale);
  color*=.877+.174*band+.153*pale;
  float foot=smoothstep(-.271,.542,tint.z+.154*(scan.r-.546));
  float vis=occlusion(world,.088);
  // River light reaches the shaded sides under the canopy. Pick up
  // gold from the sunlit ledges and blue from the bed at grazing angles.
  float top=clamp(.571+.589*n.y,0.,1.);
  float ridge=smoothstep(.16,.741,scan.r*.544+detail.g*.534);
  vec3 bounce=mix(vec3(.067,.112,.116),vec3(.227,.172,.121),top);
  float angle=clamp(1.-abs(dot(n,normalize(eye-world))),.0,1.);
  float glitter=pow(angle,2.639);
  float scatter=.547+.391*top+.459*ridge+.203*glitter;
  vec3 c=lightSurface(world,n,color,.117+.883*vis,.975)+vec3(.04,.046,.057);
  c+=bounce*(.141+.606*color)*scatter*(1.-.583*vis);
  c+=vec3(.178,.165,.126)*glitter*(.683*ridge+.072);
  float h=clamp(dot(n,normalize(eye-world+sun*distance(eye,world))),0.,1.);
  c+=warmSun*vis*pow(h,36.)*(.083+.669*tint.x);
  c*=.643+.387*foot;
  c+=vec3(.062,.049,.027)*quartz*foot*(.37+.63*vis);
  if(world.z< -650.&&world.y>94.){
    // Keep the fallen slabs in the same band of light as the rock
    // they came from. Darken the submerged toe up to the splash line.
    vec2 at=coords(world);
    float shade=sunMask(at,texture(surfaceTex,at).b)*vis;
    vec3 crust=texture(wallTex,seam*.067+.043*scan.bg).rgb;
    float line=min(abs(world.y-118.),min(abs(world.y-300.),abs(world.y-606.)));
    float wet=max(tint.x,1.-smoothstep(.117,1.14,line+.559*(band-.61)));
    vec3 mica=mix(vec3(.315,.274,.248),vec3(.511,.506,.497),.417*ridge+.433*quartz);
    mica*=mix(.693,1.07,foot)*(.541+.851*crust)*(.493+.797*scan.g)*tint.y;
    mica=mix(mica,mica*vec3(.444,.582,.621),wet);
    vec3 slab=lightSurface(world,n,mica,.084+.916*shade,.76);
    slab+=vec3(.042,.051,.063)*(.432+.621*top);
    slab+=warmSun*shade*(.025+.14*wet)*pow(h,33.);
    c=mix(c,slab,smoothstep(94.,106.,world.y)*smoothstep(650.,687.,-world.z));
  }
  result=vec4(haze(c,world),1.);
}`;
W.register('boulder',rock,rockFS);
W.register('boulderShadow',rock,'void main(){}');
W.banks=banks;
})();
