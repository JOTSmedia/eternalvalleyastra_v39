'use strict';
(() => {
const W=EV.world;
const {sin,cos,PI}=Math;
// These light and wildlife studies have no plot, account or storage effects.
// The scene clock starts at reveal and only advances with the landscape.
const discoveries=W.discoveries={};
function veil(key,vert,frag,values,layout,shape,shapeLayout){
 if(!W.programs[key])W.register(key,vert,frag);
 return {key,layout,shape,shapeLayout,vertices:new Float32Array(values),
         instances:shape?values.length/layout.reduce((s,v)=>s+v):0};
}
// A curtain of fine spray rising beyond the span. The two arcs have
// reversed spectra. The tinted light thins near the banks and against sky.
discoveries['rainbow-bridge']=()=>{
 const arcs=[];
 for(let i=0;i<144;i++){
   const at=(k,v)=>arcs.push(PI*(k/144*1.04-.02),v);
   at(i,-1);at(i,1);at(i+1,1);
   at(i,-1);at(i+1,1);at(i+1,-1);
 }
 const beam=veil('bow',`
 layout(location=0) in vec2 arc;
 out vec2 where;
 void main(){
   vec3 across=vec3(-.2658,0.,-.964);
   float r=59.1+arc.y*13.5;
   vec3 pos=vec3(-34.,41.6,549.4)+r*(cos(arc.x)*across+vec3(0.,sin(arc.x),0.));
   where=vec2(arc.x,r);
   gl_Position=projectPoint(pos);
 }`,`
 in vec2 where;
 out vec4 result;
 float bell(float x){return exp(-x*x);}
 void main(){
   float a=where.x,d=where.y;
   float u=(54.5-d)*.38;
   float v=(d-64.8)*.368;
   float k=d<59.5?u:v;
   vec3 spectral=vec3(bell((k+.566)*2.38),bell((k+.106)*2.06),bell((k-.437)*2.26));
   vec3 c=vec3(1.27,.906,1.03)*spectral+vec3(.57,.47,1.1)*bell((k-.812)*3.8);
   float fog=bell(k*.617);
   float bloom=max(c.r,max(c.g,c.b));
   float density=.944+.045*sin(13.2*a+clock*.471)+.017*sin(51.4*a-clock*.182);
   float strength=smoothstep(-.054,.67,sin(a))*density*smoothstep(.0,1.,(clock-abs(a-1.57)*.93)*.784);
   strength*=d<59.5?1.:.31;
   float alpha=strength*(.14*fog+.34*bloom);
   result=vec4(mix(vec3(1.,.961,.9),c/max(.12,bloom),.77),alpha);
 }`,arcs,[2]);
 const drops=[],random=W.random(9480);
 for(let i=0;i<278;i++)drops.push(random()*PI,random(),random(),random());
 const spray=veil('bowDroplets',`
 layout(location=0) in vec4 seed;
 layout(location=1) in vec2 st;
 out vec2 uv;
 out vec4 tint;
 void main(){
   float a=seed.x;
   float r=53.95+(seed.y-.5)*5.53;
   float phase=fract(seed.z+clock*(.082+.076*seed.w));
   vec3 pos=vec3(-34.,41.6,549.4)+r*vec3(-.2658*cos(a),sin(a),-.964*cos(a));
   pos.x+=seed.w*10.;
   pos.y+=3.1-7.5*phase;
   float size=.073+seed.w*.412;
   float glint=pow(max(0.,sin(seed.z*184.2+clock*1.274)),4.);
   tint=vec4(mix(vec3(.892,.966,1.),vec3(1.,.84,.526),seed.y),glint*(1.-abs(2.*phase-1.))*smoothstep(.17,.83,sin(a))*smoothstep(.9,2.,clock-abs(a-1.57)*.728));
   uv=st;
   gl_Position=projectPoint(pos+(right*st.x+up*st.y)*size);
 }`,`
 in vec2 uv;
 in vec4 tint;
 out vec4 result;
 void main(){
   float glow=exp(-dot(uv,uv)*8.);
   result=vec4(tint.rgb,tint.a*glow);
 }`,drops,[4],square(),[2]);
 return [beam,spray];
};

// Two hinged wings per butterfly, patterned in wing coordinates. The
// body travels on a rising, banked arc under the canopy. Slow coasting
// intervals reduce the wing beat, and the left and right pairs trail a bit.
discoveries['central-plaza']=()=>{
 const seeds=[],shape=[],rng=W.random(7907);
 for(let j=0;j<103;j++)seeds.push(rng(),rng(),rng(),rng());
 for(const side of [-1,1])for(let j=0;j<4;j++){
    const p=(i,t)=>shape.push(i/4,t,side);
    p(j,-1);p(j,1);p(j+1,1);p(j,-1);p(j+1,1);p(j+1,-1);
 }
 const wing=veil('butterflies',`
 layout(location=0) in vec4 seed;
 layout(location=1) in vec3 local;
 out vec2 uv;
 out vec4 tint;
 void main(){
    float t=clock;
    float phi=seed.z*6.2832;
    float rise=smoothstep(0.,2.23,t-seed.y*.76);
    float a=seed.x*6.2832+t*(.148+.188*seed.w)+.061*sin(phi+2.39*t);
    float wide=6.43+7.36*seed.y+1.316*sin(phi+.711*t);
    float height=2.4+10.57*seed.z+.942*sin(a*3.2+.18*t)+.316*cos(t*3.04+seed.y*83.);
    vec3 orbit=vec3(sin(a),0.,cos(a));
    vec3 pos=vec3(0.,96.72,-70.)+orbit*mix(6.2,wide,rise);
    pos.y+=mix(.61+.492*sin(phi),height,rise);
    vec3 tangent=vec3(cos(a),.284*sin(2.13*t+phi)+.444*(1.-rise),-sin(a));
    vec3 head=normalize(tangent+.447*cos(1.16*t+phi)*orbit);
    vec3 span=normalize(cross(head,vec3(0.,1.,0.)));
    vec3 upWing=cross(span,head);
    float s=local.z;
    float phase=t*(19.83+17.461*seed.z)+seed.w*421.;
    float glide=smoothstep(.41,.861,sin(phi+1.88*t+seed.y*3.));
    float roll=.287+.388*cos(phi+t*2.+a);
    float bend=(sin(phase-.737*local.x)*.932+.301)*(1.-.858*glide)+roll*s;
    vec3 wing=span*(s*cos(bend))+upWing*sin(bend);
    // Large near silhouettes against the tree and finer wings up high.
    float size=(.333+.532*seed.w)*(1.+.392*smoothstep(.618,.927,seed.y));
    pos+=orbit*(7.306*smoothstep(.852,.993,seed.y))*rise;
    vec3 point=pos+size*(head*(.741*local.y+.166*local.x)+wing*local.x);
    float light=abs(dot(normalize(cross(head,wing)),sun));
    float f=seed.z<.191?.78:.107+.293*seed.y;
    tint=vec4(mix(vec3(1.572,.552,.024),vec3(1.5,1.46,.86),f)*(.89+.4*light),rise);
    uv=local.xy;
    gl_Position=projectPoint(point);
 }`,`
 in vec2 uv;
 in vec4 tint;
 out vec4 result;
 float oval(vec2 p,vec2 at,vec2 r){vec2 d=(p-at)/r;return dot(d,d);}
 void main(){
    vec2 q=uv;
    float wing=min(oval(vec2(q.x,q.y-.472*q.x),vec2(.473,.028),vec2(.518,.419)),
                   oval(vec2(q.x,q.y+.163*q.x),vec2(.37,-.343),vec2(.381,.461)));
    float abdomen=oval(q,vec2(0.,.011),vec2(.052,.61));
    float d=min(wing,abdomen);
    if(d>1.03)discard;
    float split=abs(q.y+.097-.148*q.x);
    float veins=sin(12.3*atan(q.y+.13,q.x+.09)+q.x*1.37);
    float cell=smoothstep(.052,.137,abs(veins))*.27+.73;
    vec3 black=vec3(.238,.089,.016);
    vec3 pigment=mix(black,tint.rgb,cell*(1.-smoothstep(.627,.88,wing)));
    pigment+=vec3(.954,.834,.55)*smoothstep(.76,.873,wing)*smoothstep(.86,.996,veins);
    pigment=mix(pigment,black,1.-smoothstep(.043,.101,split));
    if(abdomen<1.)pigment=black;
    result=vec4(pigment,tint.a*(1.-smoothstep(.817,1.03,d)));
 }`,seeds,[4],new Float32Array(shape),[3]);
 return [wing];
};
// Individual lights drift towards a paw at the threshold, separate
// for a breath, then regroup. Each pad follows its own angled contour.
discoveries['grand-gate-closed']=()=>{
 const motes=[],rng=W.random(7744);
 for(const [x,y,a,b,tilt,n] of [
   [-4.12,1.44,1.04,1.628,.491,29],[-1.573,3.527,1.213,1.708,.212,33],
   [1.573,3.527,1.213,1.708,-.212,33],[4.12,1.44,1.04,1.628,-.491,29],
   [0,-1.921,3.782,2.683,0,104]
 ]){
    for(let i=0;i<n;i++){
       const t=PI*2*i/n;
       let u=a*cos(t),v=b*sin(t);
       if(!x){u*=1.-.256*sin(t);v+=1.3*Math.pow(Math.max(0,-sin(t)),12)}
       const dx=u*cos(tilt)-v*sin(tilt),dy=u*sin(tilt)+v*cos(tilt);
       motes.push(x+dx,y+dy,rng(),rng());
       if(i%3===0){
          const k=.38+.467*rng();
          motes.push(x+dx*k,y+dy*k,rng(),1+rng());
       }
    }
 }
 const dim=veil('twilight',`
 layout(location=0) in vec2 st;
 out vec2 uv;
 void main(){
    uv=st;
    gl_Position=projectPoint(vec3(-120.,29.73,854.)+vec3(st.x*13.6,st.y*11.313,0.));
 }`,`
 in vec2 uv;
 out vec4 result;
 void main(){
    float near=length(uv);
    float glow=1.-smoothstep(.338,1.,near);
    float haze=.174+.382*glow;
    vec3 shade=mix(vec3(.025,.094,.12),vec3(.041,.047,.119),glow);
    result=vec4(shade,glow*haze*smoothstep(.0,.92,clock));
 }`,square(),[2]);
 return [dim,veil('gateLights',`
 layout(location=0) in vec4 seed;
 layout(location=1) in vec2 st;
 out vec2 uv;
 out vec4 tint;
 void main(){
    float t=clock;
    float z=seed.z,w=fract(seed.w),a=z*6.2832;
    float loose=step(1.,seed.w);
    float lift=smoothstep(.073,2.92,t-z*.832);
    float scatter=smoothstep(.693,.989,sin(.468*t+3.91+.033*seed.y+.163*z));
    float hold=lift*(1.-.917*scatter);
    vec3 drift=vec3(sin(a+1.12*t+1.4*w),cos(a+1.528*t),sin(a+1.76*t+.78*w));
    vec3 pos=vec3(-120.,29.756,857.284)+vec3(seed.xy,0.);
    pos+=drift*(.084+.091*loose);
    pos.z+=.102*(2.*w-1.)+.696*loose;
    pos+=vec3(9.8*drift.x+6.*z,-3.7+4.34*drift.y,3.+5.*drift.z)*(1.-hold);
    float spark=.574+.426*sin(w*17.+t*(1.961+z*2.814));
    float size=(.551+.333*spark)*(.989-.291*loose);
    tint=vec4(1.896,1.711+.587*w,.733+.584*z,(.647+.348*spark)*smoothstep(0.,.65,t));
    gl_Position=projectPoint(pos+(right*st.x+up*st.y)*size);
    uv=st;
 }`,`
 in vec2 uv;
 in vec4 tint;
 out vec4 result;
 void main(){
    float d=length(uv);
    float halo=exp(-4.5*d*d),core=exp(-34.*d*d);
    vec2 q=abs(uv);
    float ray=exp(-32.*min(q.x,q.y)-5.*max(q.x,q.y));
    vec3 c=mix(vec3(.19,.224,.069),tint.rgb,clamp(.16*halo+1.47*core+.823*ray,0.,1.));
    float alpha=tint.w*min(1.,.234*halo+3.372*core+ray);
    result=vec4(c,alpha);
 }`,motes,[4],square(),[2])];
};

function square(){return new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1])}
})();
