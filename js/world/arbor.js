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
 lit+=vec3(.094,.078,.059)*pow(max(.0,dot(n,vec3(-.734,.266,-.625))),2.)*(.651+.546*weather);
 result=vec4(haze(lit,world),1.);
}`;
const twig=`layout(location=0) in vec3 origin;
layout(location=1) in vec4 transform;
layout(location=2) in vec3 position;
layout(location=3) in vec3 normal;
layout(location=4) in vec4 surface;
out vec4 pigment;
out vec3 world,N;
void main(){
 vec2 cs=transform.xy;
 mat2 r=mat2(cs.x,-cs.y,cs.y,cs.x);
 world=origin+position*transform.z;
 world.xz=origin.xz+r*position.xz*transform.z;
 N=normal;N.xz=r*N.xz;
 float breeze=sin(.274*world.x+.474*world.z+clock*1.258);
 float reed=sin(clock*3.164+world.y*3.42+position.z);
 float s=length(position);
 // The petiole follows its supporting twig. Only the free edge of
 // the blade flutters, scaled down on the miniature garden trees.
 float freeEdge=surface.w>1.?surface.w-1.125:surface.w;
 float wave=(s*.019*breeze+.024*reed*freeEdge)*min(1.,transform.z*1.26);
 world+=wave*vec3(.716,.429,.821);
 N.y+=.157*reed*freeEdge;
 pigment=vec4(surface.rgb*transform.w,surface.w);
 gl_Position=projectPoint(world);
}`;
const canopy=`in vec4 pigment;
in vec3 world,N;
out vec4 result;
void main(){
 vec3 n=normalize(N),v=normalize(eye-world);
 if(dot(n,v)<0.)n=-n;
 float incidence=dot(n,sun);
 float sh=occlusion(world,.083);
 float back=max(0.,-incidence);
 float light=max(0.,incidence);
 float glow=pow(max(dot(-v,sun),0.),13.);
 float thin=min(1.,pigment.w);
 float leaf=step(1.093,pigment.w);
 vec3 a=pigment.rgb;
 vec3 lit=a*vec3(.563,.657,.747)*(.911+.162*n.y);
 lit+=a*sqrt(light*sh)*warmSun*1.131;
 float sunlit=pow(max(dot(n,normalize(sun+v)),0.),9.);
 lit+=thin*warmSun*sh*(sunlit*.142+.029);
 float lift=smoothstep(106.,126.,world.y);
 vec3 scatter=mix(vec3(.978,.639,.421),a*vec3(2.131,1.641,.946),leaf);
 lit+=thin*scatter*(.162+.882*back)*(.294+.706*glow)*(.361+sh)*.727;
 lit+=thin*vec3(.076,.092,.052)*lift*(1.-sh)*(.631+back*.369);
 result=vec4(haze(lit,world),1.);
}`;
// Branchlets grow in the local frame of each major fork. Share a few local
// meshes across thousands of tips so mobile retains the same silhouette.
W.arbor=(lite,bounds=[0,125,-70,44])=>{
 if(!W.programs.lifeBark){
   W.register('lifeBark',W.craftVertex,bark);
   W.register('lifeBarkShadow',W.craftVertex,'void main(){}');
   W.register('arbor',twig,canopy);
   W.register('arborShadow',twig,'void main(){}');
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
      const width=length*rnd(.242,.407);
      const l=ray(mid,across,-width),r=ray(mid,across,width);
      const c=shade(blade,rnd(.747,1.211));
      const tone=(gain,flex)=>[c[0]*gain,c[1]*gain,c[2]*gain,1.125+flex];
      // Where a blade is smaller than a pixel, pairs and then clusters
      // share a folded tip. This also keeps the shadow model independent.
      function bladeGroup(out,k){
         const root=lerp(mid,p,k);
         const side=unit(ray(normal,across,.27));
         const start=out.vertex(root,normal,tone(.721,0));
         out.vertex(lerp(mid,l,k),normal,tone(.979,.48));
         out.vertex(lerp(mid,tip,k),normal,tone(1.129,1));
         out.vertex(lerp(mid,r,k),side,tone(1.034,.48));
         out.face(start,start+1,start+2);out.face(start+2,start+3,start);
      }
      if(!(index%2))bladeGroup(midSpray,lite?1.35:1.435);
      if(!(index%5))bladeGroup(farSpray,2.115);
      if(lite){bladeGroup(m,1.041);return}
      // Rounded shoulders, a twisted blade and a drooping tip. Two
      // tapered rows use the same four triangles as the old diamond.
      const i=m.vertex(p,normal,tone(.693,0));
      for(const t of [.327,.703]){
         const axisPoint=ray(p,axis,length*t);
         axisPoint[1]-=length*.255*t*t*t;
         for(const sign of [-1,1]){
            const bulge=width*(t<.5?.938:.751);
            const roll=.174*sign*sin(index*2.399+4.17*t);
            const point=ray(ray(axisPoint,across,sign*bulge),normal,width*(roll-.169));
            const n=unit(ray(ray(normal,across,sign*.387),axis,(t-.317)*.74));
            m.vertex(point,n,tone(.881+.257*t+.053*sign,t));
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
 function bud(p,s){
   const roll=rnd(0,TAU);
   for(let j=0;j<(lite?3:5);j++){
      const k=Math.floor(random()*groups.length);
      groups[k].add(...p,roll+j*2.39997+rnd(-.28,.28),rnd(.712,1.389)*s*.158,rnd(.69,1.31));
   }
 }
 return {bud,finish:()=>groups.map(g=>({...g.finish(),range:lite?249:451}))};
};
})();
