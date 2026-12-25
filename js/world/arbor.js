'use strict';
(() => {
const W=EV.world;
(W.detailFiles??=[]).push('life.jpg');
const bark=`in vec3 world,N;
in vec4 pigment;
out vec4 result;
void main(){
 vec3 n=normalize(N),v=normalize(eye-world);
 if(dot(n,v)<0.)n=-n;
 vec2 st=pigment.gb;
 vec2 uv=vec2(st.x+.018*sin(27.*st.y+6.*st.x),st.y);
 vec3 groove=textureGrad(wallTex,fract(uv),dFdx(uv),dFdy(uv)).rgb;
 vec2 sc=uv*vec2(3.91,1.34)+.023*groove.b;
 vec3 grain=texture(stoneNormalTex,sc).rgb-.5;
 float fissure=texture(soilTex,sc*vec2(2.121,.829)).g;
 float sap=texture(rockTex,world.xz*.12+world.y*.243).b;
 float trace=texture(soilTex,vec2(uv.x*22.+uv.y+.161*groove.b,uv.y*1.44)).g;
 float weather=.281+.769*groove.b+.437*trace+.318*fissure;
 vec3 across=vec3(n.z,0.,-n.x);
 vec3 relief=across*(.5-groove.r)+vec3(0.,.5-groove.g,0.);
 n=normalize(n+relief*.942+grain*.438);
 float damp=1.-smoothstep(96.72,100.91,world.y);
 float moss=damp*.791+.043+.311*(1.-smoothstep(7.,8.,pigment.a));
 moss*=smoothstep(.384,.714,sap*.684+fissure*.627+.175*n.y+.081*trace);
 // Lengthwise fluting catches the rim light along the largest roots.
 float edge=texture(soilTex,vec2(uv.x*8.413,uv.y*.582+.276*groove.r)).b;
 float ridges=.35*sin(uv.x*36.29+1.742*groove.b+edge*7.)+.277*sin(117.1*uv.x+7.83*trace);
 n=normalize(n+across*ridges*.339);
 vec3 albedo=pigment.r*vec3(.891,.804,.713);
 // Sheltered cracks stay dark. The outward ridges weather to silver
 // and lichen breaks the edge of the damp moss above the fountain.
 float exposed=smoothstep(.18,.731,.638*edge+.371*trace+.29*ridges);
 albedo*=.748+.241*edge+.289*exposed;
 albedo=mix(albedo,vec3(.521,.522,.416),smoothstep(.651,.818,sap*.737+trace*.417)*exposed*.341);
 albedo=mix(albedo,vec3(.191,.254,.088)*(.611+.791*trace),moss);
 albedo*=1.-.211*damp;
 // Reconstruct tangent directions from the traced bark coordinates.
 // A world-up tangent makes grain slide sideways around a twisted limb.
 vec3 dx=dFdx(world),dy=dFdy(world);
 vec2 du=dFdx(st),dv=dFdy(st);
 vec3 ax=dx*dv.y-dy*du.y,bx=dy*du.x-dx*dv.x;
 float signUV=sign(du.x*dv.y-dv.x*du.y);
 vec3 U=signUV*ax*inversesqrt(max(1.e-24,dot(ax,ax)));
 vec3 V=signUV*bx*inversesqrt(max(1.e-24,dot(bx,bx)));
 // Wrapping on whole repeats also closes the seam in the normals.
 vec2 base=st*vec2(2.,1.876)+.025*groove.bg;
 base.x+=.058*sin(st.y*8.731+st.x*6.283185);
 vec3 shell=texture(stoneOrmTex,base).rgb;
 vec3 fleck=texture(stoneOrmTex,vec2(1.5,1.822)*base+vec2(.728,.954)).rgb;
 float detail=1.-smoothstep(77.,183.,distance(eye,world));
 vec3 plate=mix(shell,fleck,.289+.197*groove.b);
 float recess=1.-smoothstep(.203,.504,plate.r);
 float lichen=smoothstep(.661,.891,.59*trace+.311*groove.b+.381*fissure+.149*plate.r);
 float coat=detail*(1.-.526*moss);
 n=normalize(n+1.329*coat*(U*(plate.g-.5)+V*(plate.b-.5)));
 albedo*=mix(vec3(1.),vec3(.862,.905,.958)*(.358+1.041*plate.r)*(1.-.217*recess),coat);
 albedo=mix(albedo,vec3(.417,.461,.293)*(.652+.597*plate.r),.687*lichen*detail*(.717+.191*n.y-.192*n.z));
 float open=smoothstep(2.01,4.72,length(world.xz+vec2(0.,70.)));
 float sh=occlusion(world,.057);
 float rim=pow(rimFactor(n,v),3.);
 vec3 c=albedo*weather*(.773+.349*fissure);
 // Deep ridges receive light from the pale fountain, while the
 // outward bark breaks up the sunlight into narrow vertical strips.
 float cut=texture(wallTex,uv*vec2(2.83,1.41)+.019*edge).g;
 float ridged=smoothstep(.13,.72,cut*.672+edge*.534+.114*ridges);
 c*=vec3(.893,.959,.974)*(.683+.439*ridged);
 vec3 lit=lightSurface(world,n,c,sh*(.529+.204*ridged),.59+.389*open);
 float glancing=pow(max(.0,dot(n,normalize(v+sun))),9.);
 float skyFill=smoothstep(-.8,.8,n.y)*.184;
 lit+=c*vec3(.232,.204,.187)*(.71+.37*open)+warmSun*(.083*rim+.018+.088*glancing)*sh;
 lit+=c*vec3(.647,.741,.826)*skyFill+vec3(.031,.022,.009)*rim;
 // The pale stone basin sends warm diffuse light into downward
 // facing bark. A thin edge picks up the same low sun as the leaves.
 float reach=smoothstep(92.,102.,world.y)*(1.-smoothstep(109.,138.,world.y));
 float halo=pow(max(0.,dot(-v,sun)),12.);
 float reflection=(.406+.594*max(.0,-n.y))*(.321+.679*open);
 lit+=c*reach*reflection*vec3(.567,.462,.318);
 lit+=warmSun*(.033+.047*ridged)*open*halo*(.427+1.779*rim);
 lit+=vec3(.094,.078,.059)*pow(max(.0,dot(n,vec3(-.734,.266,-.625))),2.)*(.651+.546*weather);
 result=vec4(haze(lit,world),1.);
}`;
const barkVS=W.wind+W.crownMotion+`layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 surface;
out vec3 world,N;
out vec4 pigment;
void main(){
 world=position+fountainBend(position);
 N=normal;
 pigment=surface;
 gl_Position=projectPoint(world);
}`;
const twig=W.wind+W.crownMotion+`layout(location=0) in vec3 origin;
layout(location=1) in vec4 transform;
layout(location=2) in vec3 position;
layout(location=3) in vec3 normal;
layout(location=4) in vec4 surface;
layout(location=5) in vec4 pivot;
out vec4 pigment;
out vec3 world,N;
void main(){
 vec2 cs=transform.xy;
 mat2 r=mat2(cs.x,-cs.y,cs.y,cs.x);
 float span=transform.z;
 if(surface.w==.4&&!shadowMode&&!reflecting&&atlas.z==0.)
    span*=smoothstep(6.7,18.7,length(eye-origin));
 // Explicit petal anchors use the same hinge as a folded blade.
 bool hinged=pivot.w>1.;
 vec3 pin=hinged?pivot.xyz/4096.:position;
 world=origin+pin*span;
 world.xz=origin.xz+r*pin.xz*span;
 N=normal;N.xz=r*N.xz;
 float s=length(pin)*span/max(.001,transform.z);
 float lever=surface.w>1.?surface.w-1.125:surface.w;
 float scale=min(1.12,span);
 vec3 flow=valleyWind(origin,.136+.18*s);
 float phase=dot(world,vec3(-.307,.173,.213));
 float nod=sin(2.344*clock+phase+.3*s);
 // Each blade has a free tip. Adjacent blades share the movement of
 // the underlying branch, but turn independently in a passing gust.
 float turn=sin(6.871*clock+phase*4.93+pin.z*4.5+pin.x*5.33+.91*nod);
 float twist=turn*lever*(.29+.89*flow.z);
 world+=fountainBend(origin)+branchBend(origin,sprayFlex(transform.w));
 world.xz+=s*scale*.033*(flow.xy+vec2(.173,.207)*nod);
 world.y+=scale*.016*nod*s*flow.z;
 if(hinged){
    vec3 delta=(position-pin)*span;
    delta.xz=r*delta.xz;
    float a=(pivot.w-1024.)/4500.-3.14159265;
    vec2 along=r*vec2(sin(a),cos(a));
    float eddy=sin(a*3.+.73*phase-7.188*clock+.83*nod);
    float wave=(.18+.82*flow.z)*(.769*turn+.231*eddy);
    float swing=.309*wave-.089*dot(flow.xy,along);
    vec2 lateral=vec2(along.y,-along.x)+.443*along*eddy;
    vec3 axle=normalize(vec3(lateral.x,.176*nod,lateral.y));
    turnBlade(delta,N,axle,swing);
    world+=delta;
 }else{
    world.y+=scale*.031*twist;
    world+=.014*twist*scale*N;
    N+=vec3(N.y,-.75*N.x+.3*N.z,-.4*N.y)*(.476*twist+.078*nod*flow.z);
 }
 pigment=vec4(surface.rgb*sprayTint(transform.w),surface.w);
 if(surface.w>1.)pigment.b=surface.b;
 gl_Position=projectPoint(world);
}`;
// Pack a whole-number species variant above the across-blade coordinate.
// The colour and depth passes trim the same outline. Once the teeth are
// smaller than a pixel they give way to the continuous margin, then to the
// low-detail mesh. Keeping the stem joins each tip to its moving shoot.
const margin=`in vec4 pigment;
vec4 bladeUV(){
 float kind=floor(pigment.b*.5+.25);
 float u=pigment.b-2.*kind-.5,t=pigment.w-1.125;
 float px=max(fwidth(u),fwidth(t));
 float seed=fract(kind*.618034);
 if(t>-.032&&px<.181){
   float s=clamp((t-.062)*1.0661,0.,1.);
   float mid=s*(1.-s)*4.;
   // A faint bend in the midrib. The older foliage carries a longer tip.
   float bend=.067*(seed-.43)*mid;
   u+=bend;
   float width=pow(max(.00001,mid),.62+.11*seed)*(.99-.224*s);
   float diamond=1.012-sqrt((1.-2.*t)*(1.-2.*t)+.021);
   float tooth=abs(fract(s*(18.+seed*8.)+sign(u)*.127)-.46);
   width=mix(diamond,width,step(.5,kind));
   width*=1.-.11*tooth*(1.-smoothstep(.004,.033,px));
   float edge=mix(max(.034,width),1.06,smoothstep(.027,.181,px));
   if(2.*abs(u)>edge)discard;
 }
 return vec4(u,t,px,seed);
}`;
const canopy=margin+`in vec3 world,N;
out vec4 result;
void main(){
 vec4 uv=bladeUV();
 vec3 n=normalize(N),v=normalize(eye-world);
 if(dot(n,v)<0.)n=-n;
 float sh=occlusion(world,.083);
 float glow=pow(max(dot(-v,sun),0.),13.);
 float thin=min(1.,pigment.w);
 float leaf=step(1.093,pigment.w);
 vec3 a=pigment.rgb;
 float u=uv.x,t=uv.y,pixel=uv.z;
 float vein=0.;
 if(leaf>.5){
    a.b=.796*a.g-.564*a.r;
    float detail=1.-smoothstep(.046,.187,pixel);
    if(detail>0.){
       float edge=abs(u);
       float width=max(.007,pixel);
       float mid=(1.-smoothstep(.003,.014+width,edge));
       float ridge=fract((6.3+1.7*uv.w)*(t-.358*edge+.21*edge*edge)+.067*sign(u));
       float rib=(1.-smoothstep(.021,.055+1.5*width,abs(ridge-.5)))*(1.-smoothstep(.12,.48,edge));
       vec2 sampleAt=vec2(u*.262+uv.w,t*.433-uv.w);
       vec3 grain=texture(soilTex,sampleAt).rgb;
       float freckle=smoothstep(.34,.58,grain.r);
       float border=smoothstep(.197,.46,edge);
       vein=detail*(.77*mid+.268*rib)*(1.-.52*t);
       a*=1.+.443*vein+detail*(.189*(border-.42)+.362*(grain.g-.264));
       a.r+=detail*(.056*freckle+.046*uv.w*border);
       a.b*=1.-detail*.241*uv.w;
       n=normalize(n+detail*(vec3(.11,-.167,.135)*(grain.g-.26)+
            vec3(.084,.035,-.053)*(mid-.25*border)*sign(u)));
    }
 }
 float incidence=dot(n,sun);
 float back=max(0.,-incidence);
 float light=max(0.,incidence);
 vec3 lit=a*vec3(.563,.657,.747)*(.911+.162*n.y);
 lit+=a*sqrt(light*sh)*warmSun*1.131;
 float sunlit=pow(max(dot(n,normalize(sun+v)),0.),9.);
 lit+=thin*warmSun*sh*(sunlit*.142+.029);
 float lift=smoothstep(106.,126.,world.y);
 vec3 scatter=mix(vec3(.978,.639,.421),a*vec3(2.131,1.641,.946),leaf);
 lit+=thin*scatter*(.162+.882*back)*(.294+.706*glow)*(.361+sh)*.727;
 lit+=leaf*vec3(.089,.114,.062)*(.14+.86*vein)*sh*(.23+back);
 // Light filtered through the edge of the canopy favours warmer
 // leaves. Keep shaded lower surfaces cooler next to these flashes.
 float sunward=glow*pow(max(0.,dot(-v,sun)),12.);
 float golden=thin*sunward*(.166+.834*sh)*(.22+.78*back);
 lit+=golden*vec3(.467,.239,.046);
 lit+=thin*vec3(.076,.092,.052)*lift*(1.-sh)*(.631+back*.369);
 lit=leafExposure(lit);
 result=vec4(haze(lit,world),1.);
}`;
// Branchlets grow in the local frame of each major fork. Share a few local
// meshes across thousands of tips so mobile retains the same silhouette.
W.arbor=(lite,bounds=[0,125,-70,44])=>{
 if(!W.programs.lifeBark){
   W.register('lifeBark',barkVS,bark);
   W.register('lifeBarkShadow',barkVS,'void main(){}');
   W.register('arbor',twig,canopy);
   W.register('arborShadow',twig,margin+'void main(){bladeUV();}');
 }
 const random=W.random(8721107),rnd=(a,b)=>a+random()*(b-a);
 const {PI,sin,cos}=Math,{unit,shade,cross,lerp,ray,TAU}=W;
 function spray(tilt){
   const m=W.craft(),midSpray=W.craft(),farSpray=W.craft();
   const branch=[.278,.184,.109,0];
   function leaf(p,a,length,blade,index){
      const axis=unit([sin(a),rnd(-1.11,1.28),cos(a)]);
      const across=unit(cross(axis,[rnd(-.64,.64),1.,rnd(-.49,.71)]));
      const normal=unit(cross(across,axis));
      const mid=ray(p,axis,length*.513);
      const tip=ray(p,axis,length);tip[1]-=length*.255;
      const width=length*rnd(.242,.407)*(lite?1.11:1);
      const l=ray(mid,across,-width),r=ray(mid,across,width);
      const c=shade(blade,rnd(.747,1.211));
      // A longitudinal fold runs between the left and right margins.
      let tag=0;
      const tone=(gain,flex,side=0)=>[c[0]*gain,c[1]*gain,tag+.5+.5*side,1.125+flex];
      // Where a blade is smaller than a pixel, pairs and then clusters
      // share a folded tip. This also keeps the shadow model independent.
      function bladeGroup(out,k){
         const root=lerp(mid,p,k);
         const side=unit(ray(normal,across,.27));
         const start=out.vertex(root,normal,tone(.721,0));
         out.vertex(lerp(mid,l,k),normal,tone(.979,.48,-1));
         out.vertex(lerp(mid,tip,k),normal,tone(1.129,1));
         out.vertex(lerp(mid,r,k),side,tone(1.034,.48,1));
         out.face(start,start+1,start+2);out.face(start+2,start+3,start);
      }
      if(!(index%2))bladeGroup(midSpray,lite?1.35:1.435);
      if(!(index%5))bladeGroup(farSpray,2.115);
      if(lite){bladeGroup(m,1.041);return}
      // Rounded shoulders, a twisted blade and a drooping tip. Two
      // tapered rows use the same four triangles as the old diamond.
      tag=2+2*Math.floor((length*67)%14);
      const i=m.vertex(p,normal,tone(.693,0));
      for(const t of [.238,.733]){
         const axisPoint=ray(p,axis,length*t);
         axisPoint[1]-=length*.255*t*t*t;
         for(const sign of [-1,1]){
            const bulge=width*(t<.5?1.065:.934);
            const roll=.174*sign*sin(index*2.399+4.17*t);
            const point=ray(ray(axisPoint,across,sign*bulge),normal,width*(roll-.169));
            const n=unit(ray(ray(normal,across,sign*.387),axis,(t-.317)*.74));
            m.vertex(point,n,tone(.881+.257*t+.053*sign,t,sign));
         }
      }
      m.vertex(tip,unit(ray(normal,axis,.531)),tone(1.137,1));
      m.face(i,i+1,i+2);
      m.face(i+1,i+3,i+2);m.face(i+2,i+3,i+4);
      m.face(i+3,i+5,i+4);
   }
   const end=[rnd(-.381,.433),tilt,2.42];
   const fork=[-.13,tilt*.4+.131,1.041];
   m.tube([[0,0,0],fork,end],[.046,.029,.005],branch,5);
   midSpray.tube([[0,0,0],fork,end],[.046,.029,.005],branch,3);
   for(let i=0;i<(lite?8:11);i++){
      const t=(i+rnd(.33,.976))/(lite?8:11);
      const from=t<.4?lerp([0,0,0],fork,t/.4):lerp(fork,end,(t-.4)/.6);
      const sign=i%2?-1:1;
      const a=[from[0]+sign*rnd(.423,1.227),from[1]+rnd(-.555,.829),from[2]+rnd(.11,.946)];
      const b=lerp(from,a,.57);b[1]+=.216;
      m.tube([from,b,a],[.017,.012,.003],branch,3);
      midSpray.rod(from,a,.015,branch,3,.005);
      const tint=shade(i%3?[.327,.429,.157,1]:[.221,.349,.156,1],rnd(.737,1.147));
      const n=lite?9:14;
      const heading=Math.atan2(a[0]-from[0],a[2]-from[2]);
      for(let j=0;j<n;j++){
         const u=.083+.916*(j+rnd(.06,.983))/n;
         const pos=u<.57?lerp(from,b,u/.57):lerp(b,a,(u-.57)/.43);
         const angle=heading+(j%2?1:-1)*rnd(.497,1.893);
         leaf(pos,angle,rnd(.218,.488)*(lite?1.39:1),tint,j);
      }
   }
   const high=W.repeats(m,bounds,'arbor');
   const detailLevels=[midSpray,farSpray].map((spray,k)=>{
      const {vertices:shape,indices}=spray.finish();
      return {shape,indices,distance:k?281:117};
   });
   return {add:high.add,finish:()=>({...high.finish(),detailLevels})};
 }
 const groups=[-.812,.196,1.273].map(spray);
 function bud(p,s,flex=0){
   const roll=rnd(0,TAU);
   for(let j=0;j<(lite?3:5);j++){
      const k=Math.floor(random()*groups.length);
      groups[k].add(...p,roll+j*2.39997+rnd(-.28,.28),rnd(.712,1.389)*s*.158,rnd(.69,1.31)+2*Math.round(flex*1000));
   }
 }
 return {bud,finish:()=>groups.map(g=>({...g.finish(),range:lite?249:451}))};
};
})();
