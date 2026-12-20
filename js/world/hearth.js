'use strict';
(() => {
const W=EV.world,{cos,sin,PI,hypot}=Math;
const {TAU,shade,span,random}=W;
const cx=-900,y0=180,cz=-430;
const pale=[.812,.559,.391,19],clay=[.641,.388,.221,20],ochre=[.806,.536,.282,20],dark=[.292,.143,.093,20],ash=[.199,.147,.114,19];
const white=[.914,.85,.657,20],wine=[.609,.068,.052,20],braid=[.789,.587,.317,22],coal=[.901,.259,.047,9],wood=[.474,.259,.119,5];
const bounds=[cx,185,cz,34];
function vessel(){
 const m=W.craft(),{lathe,loop}=m;
 lathe(0,0,0,[[0,.349],[.087,.409],[.303,.661],[.573,.784],[.728,.812],
   [.869,.717,white],[.983,.586,dark],[1.103,.413],[1.247,.309],[1.276,.371,dark],[1.364,.366,white],
   [1.381,.264],[1.243,.218,dark],[.896,.619,dark],[.571,.634,dark],[.571,0,ash]],clay,16);
 loop(0,.619,0,.799,.026,dark,17,5);
 for(let j=0;j<15;j++){
    const pt=(u,v,r)=>[r*sin((u+j)*TAU/15),v,r*cos((u+j)*TAU/15)];
    m.tri(pt(0,.367,.706),pt(.54,.629,.82),pt(1,.367,.706),white);
    m.tri(pt(0,.383,.708),pt(.5,.561,.811),pt(1,.383,.708),dark);
 }
 return m;
}
// Uneven groups of storage jars and shallow bowls. Keep the narrow
// shelf at the edge of the room and the full south entrance clear.
function stores(m,j,point,rand){
 const {lathe,tube,loop,rod}=m;
 const charcoal=[.237,.179,.14,20],sand=[.793,.574,.358,20];
 const soot=[.111,.076,.062,20],copper=[.606,.302,.164,20];
 const jar=(offset,scale,base,band)=>{
    const p=point(offset,1.316,24.922);
    const profile=[[0,.31,soot],[.108,.343],[.541,.556],[.986,.683],
       [1.324,.732],[1.621,.702],[1.87,.608],[1.924,.576,band],[2.072,.432],
       [2.18,.313,band],[2.263,.289],[2.466,.286],[2.52,.336,band],
       [2.581,.327],[2.601,.25,sand],[2.511,.215,soot],[2.113,.232,soot],[1.868,0,soot]];
    lathe(...p,profile.map(([y,r,c])=>[y*scale,r*scale,c||base]),base,18);
    for(const h of [1.413,1.474])loop(p[0],p[1]+h*scale,p[2],.727*scale,.019*scale,band,19,4);
    for(const s of [-1,1]){
       const a=.341*rand()-.261;
       tube(span(12,t=>{
          const w=(.277+.366*t+.257*sin(PI*t))*scale*s;
          return point(offset+w*cos(a),p[1]-y0+(2.37-.71*t)*scale,24.922+w*sin(a));
       }),.056*scale,base,7);
    }
 };
 if(j===0||j===6||j===9||j===12){
    jar(-1.68,.78+.387*rand(),j%2?copper:sand,j%2?sand:charcoal);
    jar(-3.11,.567+.26*rand(),charcoal,ochre);
 }
 if(j===2||j===5||j===9||j===11){
    const count=j===5?4:2;
    const [x,y,z]=point(1.719,1.314,24.819);
    for(let k=0;k<count;k++){
       const c=k%2?clay:sand;
       lathe(x,y+.18*k,z,[[0,.268],[.074,.314],[.226,.526],[.393,.631],
          [.461,.661,dark],[.512,.642],[.491,.577,white],[.286,.451],[.131,.292,clay],[.131,0,dark]],c,21);
    }
 }
 if(j===2||j===7||j===11){
    // Narrow sticks tied into leaning bundles, with staggered ends.
    for(let i=0;i<15;i++){
       const a=i*2.39996,w=.365*Math.sqrt(i/15);
       const rise=2.719+rand()*1.128;
       const dx=-2.236+w*cos(a),d=24.816+w*sin(a);
       rod(point(dx,1.311,d),point(dx-.12*rise,1.31+rise,d+.18*rise),.058+.046*rand(),i%2?wood:dark,6);
    }
    for(let i=0;i<6;i++){
       const h=1.362+i*.06+(i>2?.57:0);
       loop(...point(-2.236-.12*h,1.31+h,24.816+.18*h),.446,.032,braid,13,5);
    }
 }
}
function rack(m,pots,cloth){
 const {plane}=W.architecture(m);
 const {ball,rod,tube,quad,lathe,box}=m;
 const rand=random(6629),range=(a,b)=>a+rand()*(b-a);
 for(let j=0;j<13;j++){
   const a=TAU*(j+.917)/14;
   const rack=plane(cx,y0,cz,a);
   const point=(u,v,d)=>rack.p(u,v,d);
   const size=range(.677,1.291);
   pots.add(...point(0,1.328,25.107),a,size,.709+.414*rand());
   stores(m,j,point,random(2487+j));
   if(j%3===1){
     cloth.add(...point(1.731,2.843,24.936),a,range(1.165,1.787));
     for(let i=0;i<6;i++){
        const p=i*.172-1.035;
        rod(point(p-.671,1.348,24.816),point(p-.289,range(3.61,5.061),25.953),.047,wood,6);
     }
   }
   if(j===3||j===8)for(let k=0;k<3;k++)pots.add(...point(1.66+k,1.318,24.621+rand()*.522),a,range(.381,.596),range(.64,1.21));
   // Small recessed shelves in the plaster wall.
   if(j%2===1){
     const r=plane(cx,y0,cz,a);
     r.box(0,4.467,25.937,1.329,1.869,.206,dark);
     r.box(0,4.664,25.825,.969,1.461,.177,ash);
     r.box(0,4.324,25.861,1.516,.203,.684,pale);
     pots.add(...point(.144,4.522,25.687),a,.533);
   }
 }
 // The woven panels rest against the curved wall, with a slight lean.
 // The reference shows a low stand behind the fire and a draped runner.
 const table=plane(cx+2.588,y0,cz+5.17,-2.681);
 for(const s of [-1,1]){
    table.box(s*2.343,.043,0,.762,1.993,2.101,clay);
    table.box(s*2.342,.057,0,.833,.242,2.181,pale);
    table.box(0,1.434,s*.967,5.132,.347,.181,wood);
 }
 table.box(0,1.919,0,5.982,.306,2.63,pale);
 for(const y of [1.921,2.146])table.box(0,y,0,6.084,.061,2.666,wood);
 const fabric=[.813,.716,.542,23];
 const row=[[-1.614,1.766],[-1.385,2.232],[1.244,2.254],[1.375,2.224],[1.429,1.623],[1.372,.584]];
 for(let j=0;j<row.length-1;j++){
    const p=(i,u)=>table.p(u*1.421,row[i][1]+.042*cos(u*7.611),row[i][0]+.027*sin(5.13*u));
    for(let k=0;k<16;k++){
       const u=k*.125-1;
       quad(p(j,u),p(j,u+.125),p(j+1,u+.125),p(j+1,u),fabric);
    }
 }
 for(let i=0;i<37;i++)rod(table.p(-1.416+i*.078,.592,1.381),table.p(-1.407+i*.078,.374+rand()*.097,1.441),.017,i%3?white:wine,5);
 for(const [u,d,size] of [[1.901,-.633,.747],[2.471,.124,.359],[1.537,.741,.492]]){
   pots.add(...table.p(u,2.247,d),1,size);
 }
 // A shallow basket holds two touching layers of grain.
 lathe(...table.p(-.783,2.228,.116),[[0,.64],[.136,.771],[.403,1.],[.447,.941,dark],[.163,.721],[.144,0]],braid,17,1.493,1.);
 for(let row=0;row<2;row++)for(let j=0;j<7-row;j++){
    const angle=range(-.127,.148)-2.681;
    const v=table.p(-1.661+j*.299+row*.141,2.492+row*.244,.121);
    ball(...v,.179,.139,range(.446,.594),shade(j%3?ochre:white,range(.773,1.218)),9,6,angle);
 }
}
function storage(){
 // A shallow woven tray tilted upright, with concentric wicker bands.
 const m=W.craft();
 const p=(a,r,d)=>[sin(a)*r,cos(a)*r,d+cos(a)*r*.291];
 for(let j=0;j<20;j++){
    const at=(f,t)=>p(TAU*t,f,-f*f*f*.397);
    const col=j%5===2?dark:braid;
    const r=j/20,s=(j+1)/20;
    for(let i=0;i<24;i++)m.quad(at(r,i/24),at(s,i/24),at(s,(i+1)/24),at(r,(i+1)/24),col);
    m.tube(span(28,t=>at(s,t)),.014+.002*(j%4),col,4);
 }
 return m;
}
function pit(m,stone){
 const {tube,lathe,disc,ball,loop}=m;
 const rand=random(193),range=(a,b)=>a+rand()*(b-a);
 const point=(a,h,d)=>[cx+d*sin(a),y0+h,cz+d*cos(a)];
 disc(cx,y0-.241,cz,3.127,.203,ash,29);
 W.drum(m,cx,y0,cz,2.323,3.033,.289,-.279,pale);
 stone.arc(cx,y0-.092,cz,2.762,0,TAU,2,.918,.096);
 stone.arc(cx,y0-.094,cz,3.566,0,TAU,1,.824);
 for(let j=0;j<22;j++){
   const v=j*TAU/22;
   ball(...point(v,.017,2.298),.338,.221,.361,shade(dark,range(.66,1.479)),7,4);
 }
 for(let j=0;j<106;j++){
   const v=range(0,TAU),r=range(.121,1.742);
   ball(...point(v,.062,r),range(.056,.153),.067,range(.041,.114),j%4?ash:coal,5,3);
 }
 for(let j=0;j<11;j++){
   const a=j*.594+.213*sin(j*2.988);
   const b=point(a,.129,range(.832,1.556)),e=point(a+.674,range(.438,.926),.231);
   tube([b,e],[.184,.147],j%4?ash:wood,9,true);
   tube([b,point(a,.076,1.821)],[.143,.162],dark,7,true);
 }
}

const plumeVS=`layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 surface;
out vec3 world;
void main(){
 // Trace from the far face even when the camera crosses the box.
 // The opaque scene depth clips the volume in the fragment shader.
 world=position;gl_Position=projectPoint(world);
 gl_Position.z=-gl_Position.w*.91;}`;
const plumeFS=`in vec3 world;
out vec4 result;
float dust(vec3 p){
 vec2 uv=p.xz*vec2(.071,.087)+p.y*vec2(.064,-.062);
 return clamp(.5+1.59*(textureLod(waterTex,uv,2.66).r-.5),.0,1.);
}
void main(){
 if(gl_FrontFacing)discard;
 vec3 origin=vec3(-900.,180.,-430.);
 vec3 dir=normalize(world-eye);
 vec3 start=eye-origin;
 vec3 inv=mix(-vec3(1.),vec3(1.),greaterThanEqual(dir,vec3(.0)))/max(vec3(.00001),abs(dir));
 vec3 t0=(vec3(-3.8,.04,-3.8)-start)*inv;
 vec3 t1=(vec3(3.8,16.3,3.8)-start)*inv;
 vec3 lo=min(t0,t1),hi=max(t0,t1);
 float a=max(0.,max(max(lo.x,lo.y),lo.z));
 float b=min(min(hi.x,hi.y),hi.z);
 float bg=viewDepth(textureLod(depthTex,gl_FragCoord.xy/resolution,0.).r);
 b=min(b,bg/max(.01,dot(dir,front)));
 if(b<=a)discard;
 int n=economy?23:40;
 float stepRay=(b-a)/float(n);
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 vec3 c=vec3(0.);float alpha=0.;
 for(int i=0;i<40;i++){
   if(i>=n||alpha>.986)break;
   vec3 p=start+dir*(a+stepRay*(.345+jitter*.31+float(i)));
   float v=p.y;
   float rise=clock*1.638;
   float u=rise-.626*v;
   float h=smoothstep(.264,3.854,v);
   // Buoyancy moves the narrow column first. It spreads into lighter
   // rolling pockets under the oculus as it catches cross ventilation.
   vec3 flow=p-vec3(.0,rise,.0);
   float curl=dust(flow*.433)*2.-1.;
   float eddy=dust((flow.zyx+1.841)*.613)*2.-1.;
   p.x-=(.406*sin(u*.989)+.946*sin(.517*v-.648*clock)+.527)*h;
   p.z-=(.518*cos(u*.714)+.425*sin(.589*v+.166*clock))*h;
   p.xz+=vec2(curl,eddy)*(.138+min(v,7.)*.087);
   vec3 column=vec3(p.x,v-rise,p.z);
   float swirl=dust(column*.779+curl*.138);
   float grain=dust(column*1.263+eddy*.463);
   float billow=.239*curl+.151*eddy+.597*swirl+.373*grain;
   float r=length(p.xz);
   float width=.348+.141*v+.286*billow;
   float mass=1.-smoothstep(.105*width,width+.371,r+.17*eddy);
   float density=mass*(.011+.361*smoothstep(.231,.716,billow))*smoothstep(.354,1.68,v)*(1.-smoothstep(7.317,13.11,v));
   float flame=0.;
   if(v<3.209){
      vec2 q=p.xz;
      q.x+=.13*v*sin(4.016*v-4.277*clock+curl*2.79);
      q.y+=.128*v*eddy;
      float fringe=dust(p*1.911-vec3(.0,clock*2.74,.183));
      float body=min(length(q+vec2(.181,.301)),length(q-vec2(.237,.152))*.897);
      float plume=min(length(q+vec2(.671,-.46)),length(q-vec2(.711,-.369)));
      float edge=min(body+v*.287,.161+plume+v*.446)+.259*curl-.311*fringe;
      flame=(1.-smoothstep(.103,.642,edge))*smoothstep(.061,.326,v)*(3.351+swirl);
   }
   float k=1.-exp(-stepRay*(density+flame));
   vec3 shadow=vec3(.292,.324,.402);
   vec3 veil=vec3(.923,.964,1.044)*(.785+.18*swirl);
   vec3 smoke=mix(shadow,veil,smoothstep(.124,.817,billow+.087*h));
   vec3 fire=mix(vec3(1.346,.216,.028),vec3(1.621,1.013,.423),smoothstep(.449,2.922,flame));
   c+=(1.-alpha)*k*mix(smoke,fire,min(1.,flame*7.2));
   alpha+=(1.-alpha)*k;
 }
 if(alpha<.002)discard;
 result=vec4(c/alpha,alpha);
}`;
W.register('embers',plumeVS,plumeFS);
W.hearth=field=>{
 const m=W.craft(),stone=W.masonry(bounds,3347);
 const pots=W.repeats(vessel(),bounds),baskets=W.repeats(storage(),bounds);
 rack(m,pots,baskets);pit(m,stone);
 const fire=W.craft();
 fire.box(cx,y0+.04,cz,7.6,16.26,7.6,coal);
 const parts=[m.finish({key:'mosaic',bounds}),pots.finish(),baskets.finish(),...stone.finish(),fire.finish({key:'embers',transparent:true,bounds})];
 for(const p of parts)p.range=175;
 return parts;
};
})();
