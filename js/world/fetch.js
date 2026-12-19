'use strict';
(() => {
const W=EV.world;
const {cos,sin,hypot,max,min,abs}=Math;
const {TAU,unit,sub,cross,ray,shade,clamp}=W;
// The top of this stone is the same on the coarse and fine riverbanks.
// Work in metres in a tangent frame looking west, across Rainbow River.
const x=138.2,y=52.34,z=556.94,angle=.318,c=cos(angle),s=sin(angle);
const vector=(u,v,w)=>[u*s+w*c,v,w*s-u*c];
const at=(u,v,w)=>[x+u*s+w*c,y+v,z+w*s-u*c];
const radius=.0335,center=at(0,radius-.0016,0);
const fs=`in vec3 world,N;
in vec4 pigment;
out vec4 result;
uniform bool ballShown;
const vec3 ball=vec3(${center.join(',')});
// A single continuous seam curves around both halves of the sphere.
// The tangent gradient converts the implicit curve to a constant width.
vec3 felt(vec3 n,vec3 view){
 vec3 axis=normalize(vec3(.963,.119,.243));
 vec3 side=normalize(cross(vec3(0.,1.,0.),axis)),rise=cross(axis,side);
 vec3 u=side*.912+rise*.41,v=rise*.912-side*.41;
 float a=dot(n,u),b=dot(n,v);
 vec3 g=axis-10.24*(a*u-b*v);
 g-=n*dot(n,g);
 float t=(dot(n,axis)-5.12*(a*a-b*b))/max(.06,length(g));
 // Fine irregular fibres catch the light independently of the green
 // underneath. The recessed rubber joins stay smooth and off-white.
 vec2 uv=vec2(a,b)+dot(n,axis)*vec2(.21,.13);
 vec3 fibre=texture(grassNormalTex,uv*vec2(1.28,.61)).rgb-vec3(.51,.50,.382);
 float grain=texture(stoneNormalTex,uv*vec2(.917,1.81)).b-.5;
 vec3 h=fract(floor(184.*n)*.1031);
 h+=dot(h,h.yzx+33.33);
 float speck=fract((h.x+h.y)*h.z)-.5;
 float seam=abs(t+.009*fibre.g+.004*speck);
 float aa=min(.061,.004+.55*fwidth(seam));
 float white=1.-smoothstep(.042-aa,.042+aa,seam);
 float lip=exp(-1610.*(seam-.049)*(seam-.049));
 vec3 normal=normalize(n+.15*fibre-.083*lip*sign(t)*g/max(.1,length(g)));
 float sunward=dot(normal,sun);
 float level=clamp(.63+.347*normal.y+.245*sunward,0.,1.);
 float rim=pow(1.-clamp(dot(n,view),0.,1.),2.67);
 vec3 color=mix(vec3(.677,.774,.114),vec3(.818,.897,.192),level);
 vec3 base=mix(color,vec3(.997,.987,.913),white);
 vec3 bounce=vec3(.951,.994,.941)*(.932+.211*normal.y+.117*sunward);
 vec3 key=warmSun*max(.0,sunward+.154)*.238;
 vec3 col=base*(bounce+key);
 col*=1.+(.158*grain+.27*fibre.r+.136*speck)*(1.-.731*white)-.115*lip;
 col+=rim*(.075+.307*max(.0,sunward+.14))*vec3(1.,.97,.612);
 // The surrounding turf reflects green light into the lower hemisphere.
 float under=1.-smoothstep(-1.,-.618,n.y);
 col=col*(1.-.258*under)+vec3(.076,.092,.032)*under;
 return col;
}
void main(){
 vec3 view=normalize(eye-world),n=normalize(N);
 vec3 p=world-ball;
 float kind=pigment.a;
 if(kind>3.5){
    result=vec4(felt(n,view),1.);
    return;
 }
 n=dot(view,n)<0.?-n:n;
 vec3 base=pigment.rgb;
 vec2 uv=p.xz+vec2(.48,-.7)*p.y;
 vec3 fleck=texture(stoneNormalTex,uv*2.4).rgb-.5;
 if(kind<.5){
    vec3 meadow=texture(grassTex,uv*3.69).rgb;
    float quartz=texture(rockTex,uv*5.6).r;
    float grain=texture(soilTex,uv*14.).r;
    float green=smoothstep(.348,.596,meadow.g+.19*fleck.b+.277*(grain-.42));
    float patchy=.468+.88*(meadow.g-.57)+.683*(quartz-.66)+.7*(grain-.42);
    vec3 moss=mix(vec3(.16,.246,.062),vec3(.536,.599,.18),clamp(patchy,0.,1.));
    base=mix(base,moss,green*smoothstep(-.18,-.046,p.y));
    base*=.412+.362*quartz+.46*grain+.279*meadow.g+.584*fleck.b;
    n=normalize(n+vec3(fleck.r,.0,fleck.g)*1.8);
 }else{
    base*=.995+.156*fleck.b;
 }
 // At this scale the sun map is coarser than a blade of grass. Trace
 // the ball's penumbra against the actual ground and every leaf.
 float dist=length(p),alongLight=dot(-p,sun);
 float edge=max(.0007,.038*alongLight);
 float lit=mix(1.,smoothstep(.0335-edge,.0335+edge,length(cross(p,sun))),step(.0,alongLight));
 float proximity=exp(-46.*max(.0,dist-.0335));
 float contact=1.-.284*proximity-.129*exp(-283.*max(.0,dist-.0335));
 if(!ballShown){lit=1.;contact=1.;}
 float sunward=dot(n,sun),transmit=kind>.5?.514*max(.0,-sunward):.0;
 vec3 col=base*(vec3(.49,.574,.676)+.12*n.y+warmSun*lit*(.123+.73*max(0.,sunward)+transmit));
 if(kind>1.5)col+=base*.092;
 col*=contact*(.96+.04*lit);
 if(ballShown)col+=vec3(.087,.113,.036)*proximity*(1.-.44*lit);
 result=vec4(haze(col,world),1.);
}`;
W.register('fetchBank',W.craftVertex,fs);
W.fetchBank=field=>{
 const m=W.craft(),lite=field.n===513;
 const seed=W.random(837262),rnd=(a,b)=>a+(b-a)*seed();
 const rock=[.536,.511,.392,0];
 const blade=[.361,.527,.112,1],stem=[.375,.555,.138,1];
 // A worn, fairly level patch above the fractured rock. The short grass
 // roots and the flower stems follow precisely the same surface.
 // The lip rolls away from the lens so tall phone views never look
 // through a near-plane cut in the stone at the bottom of the frame.
 const ground=(u,w)=>-.277*(u*u+w*w)-2.26*max(0,w-.184)**2+.00095*(sin(74*u+31*w)*sin(46*w-28*u)+.36*sin(184*w+88*u));
 const n=42;
 let first=0;
 for(let j=0;j<=15;j++){
    const r=.023*(j+1);
    const start=m.count();
    for(let i=0;i<n;i++){
       const a=i*TAU/n,u=cos(a)*r,w=sin(a)*r;
       const h=ground(u,w);
       const normal=unit(vector((ground(u-.003,w)-h)/.003,1,(ground(u,w-.003)-h)/.003));
       m.vertex(at(u,h,w),normal,shade(rock,rnd(.86,1.12)));
    }
    if(j)m.bridge(first,start,n);
    first=start;
 }
 const peak=m.vertex(at(0,0,0),[0,1,0],rock);
 for(let i=0;i<n;i++)m.face(peak,i,(i+1)%n);
 for(const [r,fall,offset,tilt] of [[.48,.071,.064,.77],[.647,.29,.188,.38],[.78,.94,.319,.19],[.767,1.86,.343,-.53]]){
   const start=m.count();
   for(let i=0;i<n;i++){
     const a=i*TAU/n,rad=r*(1+.091*sin(3*a)+.052*cos(7*a)+.037*sin(11*a));
     const p=at(cos(a)*rad-offset,-fall*(1+.095*sin(5*a))-.129*max(0,sin(a))**4,sin(a)*rad*1.22);
     m.vertex(p,unit(vector(cos(a),tilt,sin(a))),shade(rock,rnd(.737,1.026)));
   }
   m.bridge(first,start,n);first=start;
 }
 // A close, continuous sward under the longer, arching blades.
 // The short blades follow small patches of longer and shorter growth.
 const meadow=(u,w)=>.58+.225*sin(113*u+41*w)+.168*cos(86*w-61*u);
 const tint=(a,b)=>seed()<a?[.631,.712,.192,1]:seed()<b?[.224,.412,.129,1]:blade;
 for(let i=0;i<(lite?1390:3050);i++){
    const u=rnd(-.202,.208),w=rnd(-.106,.252);
    const d=hypot(u,w);
    if(d>.286||d<.009)continue;
    const patch=meadow(u,w),h=(.0028+.0095*patch)*rnd(.48,1.168);
    const base=ground(u,w)-.0011,angle=rnd(-1.91,1.49)+.73*sin(47*w+13*u);
    const dx=cos(angle),dz=sin(angle),r=rnd(.00044,.00148),lean=h*rnd(.23,1.19);
    const row=m.count(),n=unit(vector(dx,.39,dz)),line=tint(.187,.33);
    m.vertex(at(u-dz*r,base,w+dx*r),n,shade(line,.476));
    m.vertex(at(u+dz*r,base,w-dx*r),n,shade(line,.661));
    m.vertex(at(u+lean*dx,base+h,w+lean*dz),n,shade(line,1.+patch*.38));
    m.face(row,row+1,row+2);
 }
 function grass(u,w,h,wide,angle,lean,color){
    const dx=cos(angle),dz=sin(angle),row=m.count(),y=ground(u,w)-.0017;
    const bend=rnd(.18,.81),twist=rnd(-.71,.71),tip=rnd(.83,1.13);
    const leaf=(t,width,light)=>{
       const side=wide*width,reach=lean*t*(bend+(1-bend)*t),a=angle+t*twist;
       const norm=unit(vector(cos(a),.22+t*.62,sin(a)));
       const px=u+reach*dx-sin(a)*side;
       const height=min(h*t*(1+t*(tip-1)),.013+max(0,abs(px)-.023)*2.81);
       m.vertex(at(px,y+height,w+reach*dz+cos(a)*side),norm,shade(color,light));
    };
    leaf(0,-1,.48);leaf(0,1,.56);
    leaf(.53,-.77,.911);leaf(.53,.77,.993);leaf(1,0,1.284);
    m.bridge(row,row+2,2,false);m.face(row+2,row+3,row+4);
 }
 const longGrass=W.random(383692);
 for(let i=0;i<(lite?346:607);i++){
    const u=longGrass()*.458-.216,w=longGrass()*.431-.224,d=hypot(u,w);
    if(d<.024||d>.292)continue;
    const side=clamp((abs(u)-.034)*15,0,1);
    const high=clamp(side+max(0,-w-.068)*5,.0,1);
    const h=(.006+.009*longGrass()+high*(.008+.044*longGrass()))*(.59+.66*meadow(u,w));
    const lush=tint(.179,.34),flow=sin(21*u-33*w)*.77;
    for(let j=0;j<(lite?4:6);j++){
      const a=flow+rnd(-1.93,1.78)+(j===0?Math.PI:0),l=h*rnd(.49,1.18);
      grass(u+rnd(-.008,.008),w+rnd(-.008,.008),l,rnd(.00048,.00156),a,l*rnd(.089,.981),shade(lush,rnd(.72,1.14)));
    }
 }
 // Round, folded clover leaflets sit between the narrow blades.
 for(let i=0;i<(lite?33:61);i++){
    const u=rnd(-.184,.178),w=rnd(-.107,.202);
    if(hypot(u,w)<.031)continue;
    const v=ground(u,w)+rnd(.005,.016),start=rnd(0,TAU);
    m.rod(at(u,v-.023,w),at(u,v,w),.00041,stem,4);
    for(let j=0;j<3;j++){
       const a=start+j*TAU/3,r=rnd(.005,.0104),du=cos(a),dw=sin(a);
       const normal=unit(vector(-du*.59,1,-dw*.59)),k=m.count();
       const material=shade([.281,.52,.123,1],rnd(.742,1.23));
       for(const [d,b] of [[0,0],[.53,-.416],[.59,0],[.53,.416],[.91,-.33],[1.,0],[.91,.33]]){
          const height=r*(.384*d+.219*d*d+.265*abs(b));
          m.vertex(at(u+r*(d*du+b*dw),v+height,w+r*(d*dw-b*du)),normal,shade(material,.576+.471*d+.284*abs(b)));
       }
       m.face(k,k+1,k+2);m.face(k,k+2,k+3);m.bridge(k+1,k+4,3,false);
    }
 }
 // Small meadow daisies. Each petal curls toward a raised pollen head.
 function flower(u,w,h,r,paint){
    const from=ground(u,w)-.002;
    const p=at(u,h,w),lean=rnd(-.013,.013);
    m.tube([at(u-lean,from,w),at(u-lean*.76,h*.56,w+.004),p],[.00067,.00051,.00039],stem,5);
    const normal=unit(vector(rnd(-.62,.62),rnd(.41,1),rnd(.06,.89)));
    const a=unit(cross(normal,[0,1,0])),b=cross(normal,a);
    const petals=9+Math.floor(4*seed());
    for(let i=0;i<petals;i++){
      const theta=TAU*i/petals,cs=cos(theta),sn=sin(theta);
      const length=r*rnd(.84,1.09),curl=rnd(.08,.42);
      const point=(f,d)=>ray(ray(ray(p,a,length*(cs*f+sn*d)),b,length*(sn*f-cs*d)),normal,length*(curl*f*f-.171*f+.18*d*d));
      const k=m.count(),tint=shade(paint,rnd(.86,1.08));
      for(const [f,d] of [[.13,0],[.68,-.182],[.68,.184],[.938,-.13],[.942,.125],[1.,0]])
        m.vertex(point(f,d),normal,shade(tint,.735+.313*f));
      m.face(k,k+1,k+2);m.bridge(k+1,k+3,2,false);m.face(k+3,k+4,k+5);
    }
    m.ball(...ray(p,normal,r*.024),r*.276,r*.227,r*.249,[1.,.632,.104,3],8,5);
 }
 const cream=[.925,.891,.81,2],butter=[1.,.684,.15,2],pink=[.944,.533,.45,2];
 for(const [u,w,h,r,color] of [
    [-.093,-.034,.046,.012,cream],[-.117,-.011,.027,.009,cream],
    [-.069,-.062,.027,.0068,butter],[.083,-.12,.057,.012,cream],
    [.116,-.147,.081,.0091,cream],[.069,-.085,.036,.0081,butter],
    [.139,.023,.036,.0072,pink],[.17,-.021,.054,.0092,pink],
    [-.15,-.183,.058,.0091,cream],[-.186,-.134,.079,.0124,butter],
    [.203,-.123,.066,.0107,cream],[-.076,-.157,.061,.0092,cream],[-.156,.12,.021,.0072,cream],[.068,.038,.016,.0058,cream]
 ])flower(u,w,h,r,color);
 const support=m.finish({key:'fetchBank',range:48,bounds:[x,y-.86,z,1.86]});
 const sphere=W.craft();
 const felt=[.824,.972,.147,4];
 sphere.ball(...center,radius,radius,radius,felt,lite?52:72,lite?35:46);
 // A short, irregular nap breaks the smooth outline at grazing angles.
 const nap=W.random(8912),strands=lite?423:906;
 for(let i=0;i<strands;i++){
    const theta=TAU*(i+nap())/strands,dx=cos(theta),dy=sin(theta);
    const n=unit(vector(dx,dy,.121*nap()-.026-.072*dy));
    const side=vector(-dy,dx,0),start=ray(center,n,radius-.00016);
    const width=.000074+.000079*nap(),tip=ray(center,n,radius+.00022+.000474*nap());
    const k=sphere.vertex(ray(start,side,-width),n,felt);
    sphere.vertex(ray(start,side,width),n,felt);
    sphere.vertex(ray(tip,side,(nap()-.53)*.000876),n,felt);
    sphere.face(k,k+1,k+2);
 }
 const visible=()=>W.ballShown===true;
 return [support,sphere.finish({key:'fetchBank',range:48,bounds:[...center,.0344],visible})];
};
})();
