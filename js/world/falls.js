'use strict';
(() => {
const W=EV.world;
const {sin,cos,PI,sqrt,max,abs}=Math;
function falls(field){
 let seed=41368;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const lite=field.n===513;
 const water=[],faces=[],filaments=[],threads=[],spray=[];
 const {clamp,mix}=W;
 const bump=(p,w)=>Math.exp(-p*p/(w*w));
 function drop(origin,foot,scale,upper,feeder=false){
   // All profiles use local X across the sill and +Z downstream. Turn
   // the western chute, the detached ribbons and their spray together.
   const east=foot[0]>origin[0];
   const [cx,lip,cz]=origin,dz=east?foot[0]-cx:foot[2]-cz,H=lip-foot[1];
   // A deep current curls over the sill. In front of it, the faster
   // channels swell into rounded tongues with shadowed sides. The same
   // path parameter carries every parcel down its parabolic trajectory.
   function tongue(x0,span,bow,phase,kind){
     const streams=kind<2?water:filaments,indices=kind<2?faces:threads;
     const columns=kind===0?(lite?52:116):kind===1?(lite?10:21):kind===2?(lite?5:9):(lite?3:6);
     const rows=kind<2?(lite?41:84):(lite?29:61);
     const width=feeder?Math.max(3,Math.ceil(columns*.686)):columns;
     const length=feeder?Math.ceil(rows*.733):rows;
     const first=streams.length/7;
     const twist=sin(phase*87.186),drift=cos(phase*127.43);
     for(let i=0;i<=length;i++){
       const age=i/length*1.201-.156;
       const f=max(0,age),over=clamp((age+.138)*7.3,0,1);
       const fan=clamp((age+.082)*3.77,0,1);
       const bend=sin(f*PI),breakup=f*f;
       for(let j=0;j<=width;j++){
         const u=j/width*2-1,q=x0+span*u;
         const lobe=.871*sin(q*.238)+.436*cos(q*.487)+.22*sin(q*1.052);
         const slot=1.24*bump(q+19.7,6.1)+.92*bump(q-.39,6.113)+1.15*bump(q-12.3,6.77);
         const rib=bump(q+8.4,3.24)+bump(q-23.04,2.43)+.93*bump(q+31.7,3.414);
         const current=1.14*sin(q*.13+phase)+.711*cos(q*.285+phase*2.);
         const round=kind?sqrt(max(0,1-u*u)):0;
         // The dense sheet contracts. Faster tongues shed their outer
         // edges into a wider fan, especially near the bottom third.
         const spread=breakup*(2.22*lobe+5.414*sin(q*.18+phase*15.1));
         const bowing=mix(kind===0?0:twist*3.63,lobe*.762,bend)*f;
         // Gravity narrows the heavy streams. Lighter ones detach from
         // ledges and catch a crosswind before landing farther out.
         const flare=(kind>1?1.49:1.076)*max(0,f-.538)**2;
         const edge=clamp((abs(q)-16.)*.067,0,1);
         const driftSide=kind===0?-.183:kind===1?-.163:kind===2?.035:.191;
         const widthGain=1.-.229*f-.213*bend+flare+edge*driftSide*(.49+.51*f);
         const trail=kind===3?2.78*twist:kind===2?3.41*drift:.864*drift;
         const crosswind=trail*bend+(2.13*drift-3.371)*breakup;
         const x=cx+scale*(q*widthGain+spread+bowing+crosswind);
         const spill=(1.954*lobe+1.26*slot-1.67*rib)*over*(1.-.61*f);
         const channel=(slot-.41)*3.126-2.33*rib+current;
         const crest=kind===1?round*span*.731:kind===2?round*1.335:.34*round;
         const foam=fan*(bow+crest*(1.-.31*f)+channel*(.42+.46*breakup))+
            f*1.368*sin(q*.231+phase*21.+f*5.66);
         const carry=kind?drift*5.48+2.11*twist+3.858*round:0;
         const z=cz+dz*age+scale*(spill+foam+carry*f);
         const hollow=.312*lobe+.196*sin(phase*31.+u*3.)+.517*slot-.571*rib-.514*edge;
         const pile=kind?.95*round+.517*twist-.532:0;
         const y=lip-H*f*f+(hollow*1.345*over+pile*fan-.737*(1.-over))*(1.-f);
         if(east)streams.push(cx+(z-cz),y,cz-(x-cx),q,age,u,phase);
         else streams.push(x,y,z,q,age,u,phase);
         if(i<length&&j<width){
            const p=first+i*(width+1)+j;
            indices.push(p,p+width+1,p+1,p+1,p+width+1,p+width+2);
         }
       }
     }
   }
   // Wide channels run between ledges. Narrower threads cross their
   // fronts at different speeds before dispersing into the mist.
   if(feeder){
     // Two separated spills curl around a broken central buttress.
     tongue(-18.1,16.158,-2.44,.011,0);
     tongue(19.47,15.2,-3.817,.052,0);
   }else tongue(0,35.6,-2.73,.041,0);
   const flumes=feeder?[[-29.3,5.14,1.3],[-20.15,6.1,3.8],[-9.869,6.005,2.863],
     [9.45,5.211,3.021],[20.54,7.48,1.17],[30.3,4.328,1.966]]:[[-28.6,5.821,.513],[-18.86,8.23,3.236],[-5.745,6.726,1.711],
      [3.278,7.647,4.337],[13.711,6.731,2.583],[21.428,3.627,1.211],[29.14,5.573,.232]];
   for(let i=0;i<flumes.length;i++){
      const [x,w,b]=flumes[i];
      tongue(upper?x+.943*sin(i*2.294):x,w,b,.126+.0489*i+(upper?.017:0),1);
   }
   const secondary=feeder?(lite?5:9):(lite?8:13);
   for(let i=0;i<secondary;i++){
      const q=65*(i+.21+rand()*.613)/secondary-32.5;
      tongue(q,1.276+rand()*2.376,5.44+rand()*5.812,.517+rand()*.242,2);
   }
   for(let i=0;i<(feeder?(lite?5:9):(lite?8:15));i++){
      const side=i%2?1:-1,q=side*(23.012+rand()*13.77);
      tongue(q,1.437+rand()*1.938,3.61+rand()*6.86,.823+rand()*.169,3);
   }
   function vapor(x,y,z,w,h,alpha,time){
      spray.push(foot[0]+(east?z:x)*scale,foot[1]+y,foot[2]+(east?-x:z)*scale,w*scale,h*(feeder?.764:1),alpha,time,rand());
   }
   // The wet ground feeds a low, drifting cloud. Shorter-lived bursts
   // fly up from the points where the heavy tongues hit the pool.
   const amount=feeder?(lite?47:83):(lite?72:131);
   for(let i=0;i<amount;i++){
      const a=rand()*PI,r=rand()**.7,size=12+rand()*23;
      vapor(cos(a)*r*74,1.7+rand()*8,5+sin(a)*r*35,size,size*(1.+rand()*.52),(.076+rand()*.236)*(1.-r*.56),5.13+rand()*6.89);
   }
   for(let i=0;i<amount*2;i++){
      const size=1.27+rand()*5.82;
      const x=flumes[i%flumes.length][0]*.791+(rand()-.5)*7.17;
      vapor(x,-.37+rand()*2.2,5.+rand()*11.,size,2.16+size*(1.42+rand()*.82),.33+rand()*.466,1.65+rand()*2.94);
   }
   for(let i=0;i<amount;i++){
      const f=.142+.778*sqrt(rand()),side=i%2?-1:1;
      const x=side*(19+rand()*17)*(1.-f*.243);
      const z=(f-1)*dz/scale+4.+rand()*10;
      vapor(x,H*(1.-f*f),z,2.41+rand()*4.7+f*f*5.3,6.37+f*9.53,.24+rand()*.423,-.576-rand()*.857);
   }
 }
 const main=EV.geography.waterEdges.find(e=>e.id==='great-cataract').points;
 drop(...main,1,false);
 drop(...EV.headwaters.falls,.682,true);
 drop(...EV.headwaters.mirrorInlet.falls,.461,false,true);
 drop(...EV.headwaters.westernBranch.falls,.786,true,true);
 return [
   {key:'cascade',layout:[3,4],vertices:new Float32Array(water),indices:new Uint32Array(faces)},
   {key:'cascade',layout:[3,4],vertices:new Float32Array(filaments),indices:new Uint32Array(threads),transparent:true},
   {key:'spray',layout:[3,3,2],vertices:new Float32Array(spray),instances:spray.length/8,transparent:true}
 ];
}
const cascadeVS=`layout(location=0) in vec3 position;
layout(location=1) in vec4 flow;
out vec3 world;
out vec4 path;
out float release;
void main(){
  path=flow;
  float f=max(0.,flow.y),seed=flow.w;
  // Elapsed time from launch is proportional to the square root of
  // distance fallen. Edge drag changes the length of the longest jets.
  float drop=position.x< -950.?192.:(position.x>850.?114.:(position.z < -1130.?172.:182.));
  float lag=.027*sin(71.38*seed)+.044*smoothstep(.52,.876,seed)+.017*sin(flow.x*.473);
  release=flow.y*(1.+lag*(.42+.58*f))-clock*sqrt(4.905/drop);
  vec2 w=textureLod(waterTex,vec2(flow.x*.017+.37*seed,release*.704+seed),1.76).gr-.5;
  vec2 t=textureLod(waterTex,vec2(flow.x*.056+seed,release*1.91)+w*.123,1.13).rb-.5;
  float shear=smoothstep(.364,1.,f);
  float breakup=(.481+shear*5.943+f*1.313)*(.737+.839*seed);
  float lip=smoothstep(-.126,.12,flow.y)*(1.-smoothstep(.217,.51,f));
  float wind=sin(17.32*release+flow.x*.051+seed*32.3)*shear*(1.+seed);
  world=position+vec3(w.x+t.x*.382,t.x*.337,w.y*1.133+t.y*.477)*breakup;
  world.x+=wind;
  world.y+=lip*2.13*(w.x+.493*t.y);
  world.z+=lip*2.712*(w.y+.211*t.x);
  if(position.x< -950.)world.xz=position.xz+(world.zx-position.zx)*vec2(1.,-1.);
  gl_Position=projectPoint(world);
}`;
const cascadeFS=`in vec3 world;
in vec4 path;
in float release;
out vec4 result;
void main(){
 float q=path.x,f=clamp(path.y,0.,1.),seed=path.w;
 // The airborne ribbons break up at the pool, where entrained air
 // takes over. The spare rows below the lip are for wave clearance.
 float waterline=world.x< -950.?56.:(world.x>850.?64.:(world.z< -1130.?300.:118.));
 if(world.y<waterline-.372-.234*sin(4.13*q+release*8.97))discard;
 float body=1.-step(.1,seed),cord=step(.49,seed),wisp=step(.8,seed);
 // Scroll in release time. Pools of entrained air stretch into
 // long streaks, broadening again where the falling strands break.
 vec2 uv=vec2(q*.0163+seed*.71,release*.362+seed);
 vec3 eddy=texture(waterTex,uv).rgb;
 vec2 shift=(eddy.gr-.5)*(.049+.136*f*f);
 vec3 tongue=texture(waterTex,vec2(q*.0347,release*.516)+shift+seed*1.31).rgb;
 vec2 streak=vec2(q*.084+seed*.93,release*(1.063+.421*seed))+.163*(tongue.rb-.5)+shift;
 vec3 rip=texture(waterTex,streak).rgb;
 vec3 boil=texture(waterTex,streak*vec2(1.683,2.33)+rip.gr*.192).rgb;
 vec3 bead=texture(waterTex,uv*vec2(18.3,24.1)+.192*boil.rb).rgb;
 // Sheets released on the same surge break into overlapping plumes.
 // The young bands are thin and closely spaced near the lip.
 vec2 roll=vec2(.0413*q+seed,release*.758);
 roll+=.149*(eddy.rb-.5)+(.239+.183*f)*vec2(tongue.g,rip.b);
 vec3 fold=texture(waterTex,roll).rgb;
 float cloudlet=eddy.b*.514+tongue.r*.34+rip.b*.146;
 float threads=.472*tongue.b+.32*rip.g+.208*boil.b;
 float fizz=.421*boil.r+.37*bead.g+.209*rip.b;
 float rough=.463*threads+.351*cloudlet+.186*fizz;
 float white=smoothstep(.173,.792,cloudlet);
 float spray=smoothstep(.294,.761,threads+.23*(fizz-.5));
 float spread=(.247+f*f*.944)*(rough-.5);
 float side=path.z+spread*.732+.197*(eddy.r-.5)+(.215+.331*f)*(fold.b-.5);
 float edge=abs(side)+.341*spread+.107*f*f;
 float alpha=1.;
 if(cord>.5){
    float fringe=1.-smoothstep(.157,.978,abs(path.z)+spread*.742);
    float flux=.207*white+.633*spray+.16*fizz;
    alpha=(.13+.572*flux)*fringe*(1.-.317*wisp);
    alpha*=smoothstep(.22,.61,flux+.082-.141*f);
    // A filament can otherwise run through the near plane as the
    // camera passes below a chute. Yield to the underwater plume.
    float nearPool=(1.-smoothstep(1.5,7.,eye.y-waterline))*(1.-smoothstep(6.,20.,distance(world,eye)));
    alpha*=mix(1.,smoothstep(.038,1.12,world.y-waterline)*smoothstep(.79,4.4,distance(eye,world)),nearPool);
    if(alpha<.009)discard;
 }else if(edge>1.)discard;
 // Each broad chute has a sunward face and a cooler, denser fold.
 // Adjacent chutes overlap in depth and reveal the dark sheet behind.
 float arc=sqrt(max(.0,1.-side*side));
 float bend=tongue.r-.5+.453*(rip.g-.5);
 float lip=1.-smoothstep(-.038,.153,path.y);
 vec3 n=normalize(vec3((side+.256*bend)*.864,.052+lip*.982,arc+.054));
 if(world.x< -950.)n.xz=vec2(n.z,-n.x);
 float incidence=smoothstep(-.34,.941,dot(n,sun));
 float contact=smoothstep(.043,.721,arc);
 float plume=smoothstep(.328,.711,rough+.038*f);
 float shade=.143+.307*incidence+.145*contact+.216*plume+.057*white;
 shade+=.273*(threads-.5)+.216*(fizz-.49)+.086*(bead.b-.5);
 shade*=1.-.221*body-.096*smoothstep(21.,34.,abs(q));
 shade+=.079*smoothstep(.232,.844,cloudlet+.161*threads)+.194*(eddy.b-.5);
 // The channel in the lee of the eastern lip stays denser, while
 // torn-off veils pick up the warm light from the other bank.
 float lee=smoothstep(5.,31.,q+9.*(tongue.g-.47)+f*2.12);
 float ridge=smoothstep(.214,.736,fold.b*.631+fold.r*.31+.2*threads);
 float hollow=1.-smoothstep(.221,.645,fold.g*.6+cloudlet*.4);
 shade+=.29*(ridge-.52)-.234*hollow-.186*lee;
 shade+=.197*(fold.g-.48)+.041*(boil.b-.52);
 shade+=cord*(.124+.076*f)+.081*wisp;
 vec3 deep=vec3(.119,.211,.273);
 vec3 mist=vec3(.979,.92,.847);
 vec3 milk=mix(deep,mist,clamp(shade,.135,1.));
 vec3 lipColor=mix(vec3(.139,.319,.348),vec3(.611,.733,.723),smoothstep(.262,.719,threads));
 vec3 col=mix(milk,lipColor,lip*(.895-.408*cord));
 col+=vec3(.091,.121,.152)*lip*smoothstep(.439,.712,fizz*.58+rough*.593);
 col+=vec3(.04,.079,.111)*hollow;
 float visibility=occlusion(world,.469);
 col*=.769+.231*visibility;
 col+=warmSun*.053*visibility*pow(max(.0,dot(n,normalize(sun+normalize(eye-world)))),13.)*(.38+fizz);
 col+=.094*(fizz-.47)+.069*(bead.b-.5);
 // A heavy jet wraps around its own darker core. The thinnest
 // spray still catches light as it shears off the sides.
 float density=smoothstep(.178,.947,arc)*smoothstep(.061,.592,f);
 float wrap=smoothstep(.138,.899,incidence+.228*(rough-.5));
 col*=1.-(.101+.146*(1.-wrap))*(.56+.44*density);
 col=mix(col,vec3(.604,.626,.673),smoothstep(.438,.967,f)*(.151+.173*plume));
 // Keep the silver streaks of aerated water legible once an individual
 // thread is smaller than a pixel. A sum of broad channels follows q
 // across the same sill as the geometry, without fixing light to the lens.
 float farField=smoothstep(223.,1064.,distance(world,eye));
 float gap=.5+.5*sin(.432*q+.923+.57*(eddy.g-.49)+.33*release);
 float stream=.34+.33*gap+.18*smoothstep(.26,.78,rough)+.15*contact;
 float froth=smoothstep(.043,.42,f)*(1.-.56*body);
 float scatter=froth*(.207+.59*farField)*stream;
 vec3 daylight=mix(vec3(.69,.771,.836),vec3(1.038,1.047,1.063),
                  clamp(.38*sun.y+.412*visibility+.36*wrap+.11*plume,0.,1.));
 col=mix(col,daylight,scatter);
 col+=vec3(.033,.077,.109)*froth*(1.-wrap);
 // Dense flumes leave slower, darker seams behind them. Centre the
 // shelter on the gaps between the actual jets rather than a regular
 // stripe texture. Their crests lose coherence as the flow aerates.
 float seam=q+(.71+4.91*f*f)*(fold.r+.53*tongue.g-.736)+1.427*(eddy.g-.483);
 float canyon=min(abs(seam+11.69),min(abs(seam-8.99),abs(seam-19.34)));
 float shearBand=exp(-canyon*canyon*.137)+.581*exp(-.034*(seam+13.73)*(seam+13.73));
 float pale=1.-smoothstep(.111,.543,abs(path.z)-.271*(eddy.b-.5));
 float leeSide=clamp(.422-.539*side*sign(sun.x)+.16*(.5-tongue.g),.0,1.);
 float drape=smoothstep(.046,.234,f)*(1.-smoothstep(.688,1.,f));
 float occluded=mix(.383*leeSide,.878*shearBand+.267*leeSide,.687);
 float air=.866+.368*(cloudlet-.49)+.21*(fizz-.476);
 vec3 bodyTint=mix(vec3(.67,.818,.944),vec3(.981,.919,.839),wrap);
 float deposit=(.154+.176*farField)*(.814+.226*rough);
 vec3 veined=col*mix(vec3(1.),bodyTint,deposit*1.468);
 veined*=1.-(.109+.449*occluded)*air*(.636+.364*visibility);
 veined+=vec3(.049,.067,.093)*(1.-visibility)*(.42+.56*plume);
 veined+=vec3(.13,.109,.098)*pale*plume*(.315+wrap)*(.853-.687*shearBand);
 col=mix(col,veined,(.346+.614*drape)*(.873+.127*farField));
 result=vec4(haze(col,world),alpha);
}`;
const sprayVS=`layout(location=0) in vec3 start;
layout(location=1) in vec3 shape;
layout(location=2) in vec2 cycle;
out vec3 world;
out vec2 quadUV;
out float opacity;
out float seed;
out float burst;
void main(){
  seed=cycle.y;
  float seconds=abs(cycle.x),t=fract(seed+clock/seconds),life=seconds*t;
  bool fall=cycle.x<0.;
  burst=fall||seconds>5.?0.:1.;
  vec3 p=start;
  float angle=seed*33.43;
  float spread=1.,tilt=0.;
  if(fall){
    float h=(start.x< -950.?248.:(start.x>850.?178.:(start.z < -1130.?472.:300.)))-start.y;
    float side=start.x< -950.?392.-start.z:p.x-(start.x>850.?1104.:(start.z < -1130.?304.:250.));
    p.x+=life*(3.61*sin(angle)+sign(side)*4.66);
    p.y-=life*(sqrt(max(0.,h*19.62))*.714+4.905*life);
    p.z+=life*(2.33+seed*4.91);
    spread=.66+t*.889;tilt=.223*(seed-.5)+.133;
  }else if(burst>.5){
    p.xz+=life*vec2(5.26*sin(angle),4.37+3.41*cos(angle));
    p.y+=4.905*life*(seconds-life);
    spread=.677+t*.756;
    tilt=sin(angle)*(.76-.93*t);
  }else{
    p.x+=t*shape.x*.79*sin(angle);
    p.z+=t*shape.x*(.19+.652*seed);
    p.y+=shape.y*1.115*t*(1.68-.933*t);
    spread=.59+t*.887;tilt=seed*15.+t*.33;
  }
  if(start.x< -950.)p.xz=start.xz+(p.zx-start.zx)*vec2(1.,-1.);
  quadUV=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;
  vec2 r=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*quadUV;
  world=p+(right*r.x*shape.x+up*r.y*shape.y)*spread;
  float fade=smoothstep(.0,.142,t)*(1.-smoothstep(.431,1.,t));
  opacity=(fall?.512:burst>.5?.427:.143)*shape.z*fade;
  opacity*=1.-smoothstep(.03,.87,immersion.y);
  gl_Position=projectPoint(world);
}`;
const sprayFS=`in vec3 world;
in vec2 quadUV;
in float opacity,seed,burst;
out vec4 result;
void main(){
  vec2 st=quadUV*(.296+.147*burst)+seed*1.75;
  vec3 a=texture(waterTex,st*.64+vec2(clock*.014,-clock*.021)).rgb;
  float n=texture(waterTex,st*1.355+a.xy*.27).b;
  float f=dot(quadUV,quadUV);
  float lace=a.b*.52+n;
  float alpha=opacity*(1.-smoothstep(.027,.938,f))*max(0.,lace-.19);
  alpha*=mix(1.,smoothstep(.381,.914,lace),burst);
  vec2 pix=gl_FragCoord.xy/resolution;
  float z=viewDepth(texture(depthTex,pix).r);
  alpha*=smoothstep(.0,7.,z-dot(world-eye,front));
  if(alpha<.002)discard;
  vec3 fog=mix(vec3(.476,.593,.676),vec3(.883,.878,.85),a.b*.56+n*.46);
  // Colour from suspended droplets is integrated in the volume pass.
  result=vec4(haze(fog,world),alpha);
}`;
W.register('cascade',cascadeVS,cascadeFS);
W.register('spray',sprayVS,sprayFS);
W.falls=falls;
})();
