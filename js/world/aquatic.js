'use strict';
(() => {
const W=EV.world,{cos,sin,PI,abs,min,max,sqrt,pow}=Math;
const {TAU,span,sub,cross,unit,shade,lerp,clamp}=W;
const night=[.021,.018,.012,8],eye=[.966,.731,.351,9];
function fish(fine,slim=false){
 const m=W.craft(),{vertex,bridge,ball,quad,tri,rod,tube}=m;
 const parts=fine?15:8;
 const body=[.713,.747,.769,1],gold=[.711,.631,.371,2],fin=[.467,.437,.34,3];
 // The rings run from the caudal peduncle to the tip of the upper jaw.
 // The flanks are somewhat flatter and deeper on the reef fish.
 const rows=[
   [-.311,.021,.048,.0],[-.213,.041,.077,.004],[-.111,.069,.141,.017],
   [.059,.091,.203,.019],[.216,.101,.21,.028],[.355,.094,.171,.018],
   [.441,.069,.118,.006],[.502,.039,.056,-.021],[.531,.007,.013,-.026]
 ];
 if(slim)for(const q of rows){q[2]*=.623;q[1]*=.894}
 const profile=fine?W.path(rows,2):rows;
 const grid=profile.map(([z,x,y,b])=>span(parts,t=>[sin(t*TAU)*x,cos(t*TAU)*y+b,z]));
 for(let i=0;i<profile.length;i++){
    const first=m.count();
    for(let j=0;j<parts;j++){
       const p=grid[i][j];
       const n=unit(cross(sub(grid[min(profile.length-1,i+1)][j],grid[max(0,i-1)][j]),
         sub(grid[i][j+1],grid[i][(j-1+parts)%parts])));
       vertex(p,n,body);
    }
    if(i)bridge(first-parts,first,parts);
 }
 for(const s of [-1,1]){
    // Two lobes of the flexible forked tail.
    const h=slim?.121:.223;
    quad([0,0,-.297],[.005,s*.044,-.282],[0,s*h,-.512],[.007,s*.059,-.417],gold);
    tri([0,0,-.294],[.007,s*.059,-.417],[0,0,-.395],fin);
    if(fine){
       for(let j=1;j<=6;j++){
         const t=j/6;
         rod([0,s*t*.042,-.298],[.003,s*t*h,-.393-.116*t],.0037,fin,4,.0013);
       }
    }
    const x=.083*s,hEye=slim?.032:.057;
    ball(x,hEye,.385,.027,.031,.038,eye,fine?10:6,5);
    ball(x+s*.011,hEye,.388,.024,.023,.026,night,fine?9:5,4);
    if(fine)ball(x+s*.031,hEye+.006,.398,.006,.008,.008,[1.,1.,.896,9],5,4);
    // Gill cover and free pectoral fin.
    const point=(u,v,w)=>[u*s,v*(slim?.66:1),w];
    quad(point(.097,.019,.274),point(.102,-.053,.269),point(.196,-.141,.056),point(.212,-.057,.091),gold);
    tri(point(.063,-.108,.13),point(.084,-.271,-.071),point(.031,-.156,.04),fin);
    if(fine)tube(span(9,t=>point(.065+.038*sin(t*PI),.144-t*.242,.282-.041*sin(PI*t))),.0046,[.316,.231,.133,8],4);
 }
 const tall=slim?.611:1;
 quad([0,.077*tall,-.226],[0,.164*tall,-.17],[0,.306*tall,.096],[0,.224*tall,.217],fin);
 quad([0,-.093*tall,-.113],[0,-.174*tall,-.164],[0,-.243*tall,-.037],[0,-.161*tall,.137],gold);
 if(fine)tube([[-.027,-.031,.512],[0,-.042,.531],[.027,-.031,.512]],.006,night,4);
 return m;
}
// A separate carp profile keeps the shoulders full, the head short and
// the fork soft. The membrane coordinates also parameterize the fin rays.
function carp(fine){
 const m=W.craft(),{vertex,bridge,ball,tube}=m;
 const body=[1,1,1,1],brow=[.338,.151,.064,8],lip=[.843,.43,.192,8];
 const width=fine?27:12;
 const shape=[[-.331,.005,.021,.002],[-.289,.024,.041,.002],[-.219,.035,.056,.002],
     [-.108,.056,.084,.004],[-.011,.077,.109,.007],[.131,.092,.126,.011],
     [.238,.094,.124,.012],[.323,.083,.096,.008],[.399,.069,.068,-.003],
     [.475,.047,.045,-.013],[.511,.031,.027,-.027],[.521,.008,.013,-.028]];
 const rings=W.path(shape,fine?3:1);
 const grid=rings.map(([z,r,h,y])=>span(width,t=>{
    const a=t*TAU,s=sin(a),c=cos(a);
    return [r*s*(.99-.091*c),y+h*c*(.991+.038*c),z];
 }));
 for(let i=0;i<rings.length;i++){
    const first=m.count();
    for(let j=0;j<width;j++){
       const axial=sub(grid[min(i+1,rings.length-1)][j],grid[max(0,i-1)][j]);
       const radial=sub(grid[i][j+1],grid[i][(j+width-1)%width]);
       vertex(grid[i][j],unit(cross(axial,radial)),body);
    }
    if(i)bridge(first-width,first,width);
 }
 function fan(kind,segments,bones,surface){
    const n=fine?segments:Math.ceil(segments*.47),mids=fine?bones:Math.max(2,Math.floor(bones*.6));
    for(let j=0;j<=mids;j++){
       const first=m.count(),f=j/mids;
       for(let k=0;k<=n;k++){
          const t=k/n;
          const side=sub(surface(min(1,t+.018),f),surface(max(0,t-.018),f));
          const ray=sub(surface(t,min(1,f+.024)),surface(t,max(0,f-.024)));
          vertex(surface(t,f),unit(cross(side,ray)),[t,f,.812,kind]);
       }
       if(j)bridge(first-n-1,first,n+1,false);
    }
 }
 // A folded trailing edge, continuous through the middle of the fork.
 fan(4,24,8,(u,v)=>{
    const h=u*2-1,t=abs(h);
    const root=[0,.041*h,-.286+.012*t];
    const edge=[.011*h,.136*sin(h*PI*.5),-.407-.126*t*t*(3-2*t)+.032*pow(t,11)];
    const pt=lerp(root,edge,v);
    pt[0]+=.012*sin(3.34*h+v)*v+.0019*cos(TAU*14*u)*v;
    pt[1]+=sin(PI*v)*.014*h;
    return pt;
 });
 fan(5,18,5,(u,v)=>{
    const a=sin(PI*u);
    return [.017*a*v+.002*v*cos(12*TAU*u),.106+.023*a-.041*u+v*(.069*pow(max(0,a),.79)*(1-.76*u)+.015),.184-.358*u-.062*v];
 });

 for(const side of [-1,1]){
    fan(2,14,5,(u,v)=>{
       const s=sin(u*PI);
       const q=lerp([.085,-.019-.034*u,.278-.03*u],[.202-.076*u+.027*s,-.071-.065*u,.158-.043*u-.054*s],v);
       return [side*q[0],q[1]+.012*sin(PI*v),q[2]];
    });
    fan(3,9,4,(u,v)=>[side*(.052+.041*v+.012*u),
      -.075-.018*u-v*(.072-.036*u+.013*sin(PI*u)),.052-.06*u-v*(.054+.039*sin(PI*u))]);
    const eyeX=side*.069;
    ball(eyeX,.018,.395,.012,.018,.021,brow,10,6);
    ball(eyeX+side*.006,.018,.395,.009,.014,.017,eye,10,6);
    ball(eyeX+side*.009,.018,.397,.009,.0118,.013,night,9,6);
    if(fine){
       ball(eyeX+side*.017,.021,.401,.002,.004,.004,[.912,.937,.863,9],6,4);
       const crest=t=>[side*(.054+.034*sin(t*PI)),.069-.131*t,.336-.056*sin(t*PI)];
       tube(span(14,crest),.0036,[.432,.239,.133,8],5);
       tube(W.path([[side*.024,-.029,.496],[side*.032,-.043,.488],[side*.041,-.065,.469],[side*.04,-.067,.451]],3),span(9,t=>.0035-.0028*t),lip,5);
    }
 }
 if(fine){
    tube(span(16,t=>[.027*cos(TAU*t),-.03+.011*sin(TAU*t),.52-.006*cos(2*TAU*t)]),.0054,lip,5);
    ball(0,-.031,.521,.025,.0061,.0045,brow,10,5);
 }
 return m;
}
function turtle(){
 const m=W.craft(),{ball,vertex,bridge,tube,rod,tri,quad}=m;
 const plates=[.424,.317,.179,10],rim=[.74,.607,.343,11],skin=[.318,.354,.259,12];
 const underside=[.696,.626,.464,13];
 const pos=(a,r)=>[.58*r*sin(a)*(.888+.159*cos(a)),.319*sqrt(max(0,1.-r*r))+.041-.064*r*sin(a)*sin(a),.713*r*cos(a)];
 // Bony plates and engraved rings follow the curvature of the carapace.
 let prev;
 for(let i=0;i<=9;i++){
    const first=m.count(),r=sin(i*PI/18);
    for(let j=0;j<40;j++){
       const a=TAU*j/40;
       const N=unit([sin(a)*r,1.863*sqrt(max(0.,1.-r*r)),.791*cos(a)*r]);
       vertex(pos(a,r*(1.-.021*cos(17*a)*r)),N,i===9?rim:plates);
    }
    if(i)bridge(prev,first,40);prev=first;
 }
 for(let j=0;j<20;j++){
    const a=TAU*(j+.5)/20;
    tube(span(7,t=>pos(a+.014*sin(PI*t),.836+.153*t)),.009,rim,5);
 }
 tube(span(60,t=>pos(t*TAU,.877)),.011,rim,6);
 tube(span(60,t=>pos(t*TAU,.987)),.021,rim,6);
 ball(0,.006,.071,.511,.172,.697,underside,28,13);
 tube([[0,.001,.3],[.01,.059,.609],[.018,.11,.775],[.01,.131,.94]],[.239,.154,.132,.117],skin,15);
 ball(0,.166,.974,.177,.176,.246,skin,21,13);
 ball(0,.101,1.067,.149,.097,.154,underside,16,9);
 for(const s of [-1,1]){
    ball(.146*s,.221,1.057,.046,.038,.044,rim,10);
    ball(.151*s,.221,1.061,.046,.033,.038,night,10);
    ball(.186*s,.229,1.079,.011,.012,.012,eye,6);
    tube([[.136*s,.11,1.08],[.112*s,.128,1.182],[.044*s,.149,1.221],[0,.143,1.227]],.009,night,5);
    ball(.05*s,.215,1.185,.016,.012,.019,night,7);
    // Swept foreflippers, trailing hind flippers, and a tapered tail.
    for(let k=0;k<2;k++){
       const f=k===0,mat=[.362,.391,.261,f?14:15];
       const path=f?[[.241,.031,.429,.128],[.391,.001,.415,.172],[.552,-.037,.371,.188],
         [.735,-.116,.237,.163],[.913,-.181,.026,.128],[1.112,-.256,-.214,.073],[1.183,-.287,-.368,.007]]:
         [[.191,.016,-.249,.156],[.314,-.013,-.396,.166],[.41,-.042,-.594,.132],[.461,-.023,-.823,.077],[.431,-.027,-.941,.008]];
       let before;
       for(const [u,h,z,w] of W.path(path,3)){
          const first=m.count();
          for(let i=0;i<10;i++){
             const t=i*TAU/10;
             const tint=i===5||i===0?rim:mat;
             vertex([u*s,h+w*.342*sin(t),z+w*cos(t)],unit([.31*s,sin(t)*2.51,cos(t)]),[...tint.slice(0,3),mat[3]]);
          }
          if(before!=null)bridge(before,first,10);
          before=first;
       }
    }
 }
 rod([0,.012,-.477],[0,-.017,-.877],.077,skin,9,.011);
 return m;
}

// Use arc derivatives, rather than a separate bobbing clock, to turn
// each head and pitch it into the actual flow. The fins have a separate
// stroke clock. Sampling absolute time also works for still and scrub views.
function swimmer(track,t){
 const d=track.d;
 const a=d[3],b=d[8],c=d[9],s=d[10],size=d[6],turtle=d[11];
 const {seed,w,draft,tide,beatRate,lift,sway}=track;
 const pilot=d.pilot;
 // A change in pace reaches the outside of the school a little later.
 const follow=pilot?(d[4]-pilot.base)*.113/w:0;
 const pulse=(t+follow)*draft+seed,travel=t*tide+seed*.723;
 const cruise=.278*cos(pulse)+.124*cos(travel);
 const phase=d[4]+w*(t+.278/draft*(sin(pulse)-sin(seed))+.124/tide*(sin(travel)-sin(seed*.723)));
 const rate=w*(1+cruise);
 const u=cos(phase),v=sin(phase);
 const hx=sway*cos(2*phase+seed),hz=sway*sin(2*phase+seed);
 const x=a*(u+hx),z=b*(v+hz);
 const x1=a*(-v-2*hz)*rate,z1=b*(u+2*hx)*rate;
 const speed=Math.sqrt(x1*x1+z1*z1);
 const dx=(c*x1+s*z1)/speed,dz=(c*z1-s*x1)/speed;
 // Tangential acceleration does not affect the signed turn rate.
 const turn=(a*(-u-4*hx)*z1+b*(v+4*hz)*x1)*rate*rate/(speed*speed);
 const bend=clamp(size*turn/speed,-1.197,1.197);
 const h=phase+seed*.61;
 const height=lift*(sin(h)+.293*cos(phase*2-.311))+(pilot?.077*size*sin(t*.673+track.mark):0);
 const slope=lift*(cos(h)-.586*sin(phase*2-.311))*rate+(pilot?.051821*size*cos(t*.673+track.mark):0);
 const pitch=Math.atan2(slope,speed);
 const beat=track.mark*3.127+t*beatRate+beatRate*(.161/draft*sin(pulse)+.067/tide*sin(travel));
 const stroke=clamp(.5+cruise*1.712,0,1);
 const effort=stroke*stroke*(3-2*stroke);
 const bank=clamp(turn*speed*.331,-.268,.268);
 const roll=bank+(turtle?.043:.019)*sin(beat*.69);
 return {x:d[0]+c*x+s*z,y:d[1]+height,z:d[2]-s*x+c*z,dx,dz,speed,pitch,roll,size,
    beat,drive:.143+.691*effort+.19*min(1,abs(bend)),bend,fin:pulse};
}
function plan(d,i){
 const size=d[6],turtle=d[11];
 const seed=((d[4]*.41731+i*.381966011+d[7]*.1623)%1)*TAU;
 const w=d[5],stride=(d[3]+d[8])*.5*abs(w)/size;
 const draft=turtle?.802:1.207+.218*sin(seed)+.349*min(1,stride);
 const tide=.357+.091*cos(seed);
 const hz=turtle===2?.324+.036*cos(seed):turtle?.271+.051*cos(seed):.443+.877*Math.sqrt(min(3.6,stride))+.123*cos(seed);
 const lift=min((d[1]>62.709?.071:turtle?.162:.176)*size,min(d[3],d[8])*.109);
 return {d,seed,mark:seed,w,draft,tide,beatRate:TAU*hz,lift,sway:turtle?.054:.063+.018*cos(seed),...d.pilot};
}
const swim=`layout(location=0) in vec4 positionSize;
layout(location=1) in vec4 steering;
layout(location=2) in vec4 motion;
layout(location=3) in vec4 pattern;
layout(location=4) in vec3 position;
layout(location=5) in vec3 normal;
layout(location=6) in vec4 pigment;
out vec3 world,N,localPoint;
out vec4 color;
flat out vec4 coat;
void main(){
 vec3 p=position,n=normal;
 float k=pigment.w;
 float size=positionSize.w;
 vec2 dir=steering.xy;
 float beat=motion.x,drive=motion.y,bend=motion.z;
 if(pattern.z>1.5){
    // Inextensible pectoral fins. Integrate the local angle along the
    // span at two Gauss points. A wave travels out towards the tips and
    // then along the trailing edge. Bank the entire animal afterwards.
    float side=sign(p.x);
    float span=max(0.,abs(p.x)-.115);
    float phase=beat+.834*p.z;
    float power=.428+.567*drive;
    vec3 u=span*vec3(.211325,.788675,1.);
    vec3 angles=(.081+power*sin(phase-2.21*u))*smoothstep(.0,.754,u);
    vec3 sn=sin(angles),cs=cos(angles);
    p.x+=side*(span*(.5*(cs.x+cs.y)-1.)-sn.z*p.y);
    p.y=p.y*cs.z+span*.5*(sn.x+sn.y);
    n.xy=mat2(cs.z,side*sn.z,-side*sn.z,cs.z)*n.xy;
    float aft=max(0.,-p.z-.385);
    float lag=beat*.536-aft*2.61;
    p.x+=aft*aft*(.236*bend+.103*sin(lag)+.053*cos(.37*beat-aft*.739));
    p.y+=aft*.065*sin(lag-.642);
 }else if(pattern.z>.5){
    if(k>13.5){
       float offset=k<14.5?max(.0,abs(p.x)-.259):max(.0,-p.z-.313);
       float a=k<14.5?sin(beat+.372*p.z-.463*offset)*(.631+.282*drive):.18*cos(beat);
       float s=sin(a),c=cos(a);
       p.y+=offset*s;
       if(k<14.5){
         p.x+=sign(p.x)*offset*(c-1.);
         p.z+=.191*offset*cos(beat);
         n.xy=mat2(c,s*sign(p.x),-s*sign(p.x),c)*n.xy;
       }
    }
 }else{
    // Only the free edge of each pectoral sculls. The gill covers and
    // eyes keep their rigid relation to the skull on the downstroke.
    if(k>3.5&&k<4.5){
       // A small secondary ripple passes along the individual caudal rays.
       p.x+=pigment.y*pigment.y*(.026*drive*sin(beat-4.67+.614*pigment.x));
       p.y*=1.-.19*cos(beat-3.31)*cos(beat-3.31)*pigment.y*(1.-drive*.59);
    }else if(k>4.5&&k<5.5){
       p.y-=pigment.y*(.021*(1.-drive)-.007*sin(beat-.913));
       p.x+=.011*sin(beat-2.*pigment.x)*pigment.y;
    }
    if(k>1.5&&k<2.5&&p.z>.04){
       float edge=pattern.x==3.||pattern.x==4.?pigment.y:smoothstep(.098,.202,abs(p.x));
       float sweep=sin(beat*.713-.493+1.64*p.z);
       p.z+=edge*(.026*sweep+.033*bend*sign(p.x));
       p.y+=edge*(.048*(1.16-drive)*sweep+.017*cos(beat));
       p.x+=edge*sign(p.x)*(.027*cos(beat*.713)-.019*abs(bend));
    }
    // Curvature increases back towards the tail. Travel the wave from
    // the trunk through the peduncle to the tips of both lobes. Rotate
    // the cross section and its normal together on the local tangent.
    float back=max(0.,.261-p.z);
    float phase=beat-6.28*back;
    float wave=sin(phase),sizeWave=.218*drive;
    float offset=back*back*sizeWave*wave;
    float gradient=back*sizeWave*(6.28*back*cos(phase)-2.*wave);
    float lag=max(0.,.104-p.z);
    offset+=bend*lag*lag*.397;
    gradient-=bend*lag*.794;
    float tilt=atan(gradient);
    float c=cos(tilt),s=sin(tilt);
    p.z-=s*p.x;
    p.x=p.x*c+offset;
    p.z+=.024*drive*drive*back*back*(1.+cos(phase*2.));
    n.xz=mat2(c,-s,s,c)*n.xz;
 }
 float sr=sin(steering.w),cr=cos(steering.w);
 mat2 bank=mat2(cr,sr,-sr,cr);
 p.xy=bank*p.xy;
 n.xy=bank*n.xy;
 float sp=sin(steering.z),cp=cos(steering.z);
 mat2 tilt=mat2(cp,-sp,sp,cp);
 p.yz=tilt*p.yz;
 n.yz=tilt*n.yz;
 mat2 frame=mat2(dir.y,-dir.x,dir.x,dir.y);
 p.xz=frame*p.xz;
 n.xz=frame*n.xz;
 world=positionSize.xyz+p*size;
 N=normalize(n);color=pigment;localPoint=position;
 coat=pattern;
 gl_Position=projectPoint(world);
}`;
const skin=`in vec3 world,N,localPoint;
in vec4 color;
flat in vec4 coat;
out vec4 result;
float scute(vec2 uv){
 vec2 ratio=vec2(1.,1.732);
 vec2 a=mod(uv,ratio)-ratio*.5,b=mod(uv-ratio*.5,ratio)-ratio*.5;
 vec2 v=abs(dot(a,a)<dot(b,b)?a:b);
 return max(v.x,dot(v,vec2(.5,.866)));
}
void main(){
 vec3 v=normalize(eye-world),n=normalize(N);
 if(dot(n,v)<0.)n=-n;
 vec3 p=localPoint;
 int kind=int(color.w+.5),id=int(coat.x+.5);
 vec3 c=color.rgb;
 float mottling=texture(soilTex,p.zy*1.431+coat.y*.759).g;
 float pigment=texture(rockTex,p.xz*1.238+coat.y*.419).r;
 if(kind<8){
    float top=smoothstep(-.091,.061,p.y);
    float fin=step(1.5,color.w);
    float stripe=smoothstep(.27,.361,abs(sin(13.7*p.z+1.87*p.y+.734*mottling)));
    vec3 yellow=vec3(1.122,.711,.083);
    if(id<1){
       c=mix(vec3(.098,.122,.148),vec3(.929,.893,.764),stripe);
       c=mix(c,yellow,smoothstep(.021,.241,-p.z)+.23*fin);
    }else if(id==1){
       c=mix(vec3(1.,.839,.21),vec3(1.12,.494,.037),top);
    }else if(id==2){
       c=mix(vec3(.851,.844,.663),vec3(.079,.147,.233),top);
       c=mix(c,yellow,smoothstep(.183,.298,-p.z));
       c+=vec3(.089,.361,.586)*(1.-smoothstep(.019,.084,abs(p.y)));
    }else if(id==3||id==4){
       // Shared palette, distinct markings. Keep the mouth and ventral
       // scales lighter. A thin edge picks up green light from the pool.
       vec2 curl=p.yz*vec2(2.23,1.81)+vec2(.176,.253)*coat.w+p.xx*.371;
       float spots=texture(soilTex,curl*.614+.107*mottling).r+.46*texture(waterTex,curl*.29).b;
       float scaleNoise=.083*cos(32.*p.z+coat.w*1.37+13.*p.y+2.816*mottling);
       float ink=smoothstep(.805,.874,spots+scaleNoise)*step(.47,fract(coat.w*1.731));
       float patchy=smoothstep(.642,.693,spots+scaleNoise+.055*top);
       float w=clamp(.437+.447*top+.18*mottling,0.,1.);
       // Vary the scarlet markings across individual koi. Select
       // the pigment in the body frame so it follows every stroke.
       float red=.5+.5*sin(coat.w*3.907+.328);
       vec3 flame=mix(vec3(1.167,.321,.042),vec3(1.258,.114,.051),red);
       c=mix(vec3(1.019,.951,.839),flame,patchy);
       c=mix(c,vec3(.094,.079,.063),ink);
       if(id==4)c=mix(vec3(1.028,.86,.441),vec3(1.18,.592,.093),clamp(spots*.816+.217*top-.511*red,0.,1.));
       c=mix(c,vec3(1.,.864,.627),.38*(1.-w));
       if(fin>.5){
          float v=color.g;
          float rays=kind==4?16.:kind==5?12.:9.;
          float phase=rays*6.283*color.r;
          float rib=pow(.5+.5*cos(phase),4.)*(1.-smoothstep(1.,3.92,fwidth(phase)));
          vec3 peach=mix(c,vec3(1.046,.722,.361),.371);
          c=mix(peach,vec3(1.08,.949,.765),.31*v+.526*smoothstep(.842,1.,v));
          c*=.912+.147*rib;
       }
    }else{
       c=mix(vec3(.891,.856,.701),vec3(.233,.284,.268),top);
       c+=vec3(.21,.08,.066)*exp(-abs(p.y)*61.);
       c*=1.-smoothstep(.621,.788,mottling)*.61;
       vec2 q=p.zy*vec2(26.81,31.);
       float noise=texture(soilTex,floor(q)*.169+coat.y*.614).r;
       float spot=1.-smoothstep(.078,.206,length(fract(q)-vec2(.37+.164*noise)));
       c*=1.-.796*spot*(.191+.809*top)*smoothstep(.264,.437,noise);
       c=mix(c,vec3(.483,.373,.166),.264);
    }
    float scale=scute(p.zy*vec2(37.842,57.81)+.113*mottling);
    float closeUp=1.-smoothstep(.003,.051,length(fwidth(p.zy)));
    c*=.917+.121*pigment+.153*scale*closeUp;
 }else if(kind==10||kind==11){
    float tile=scute(p.xz*vec2(3.571,4.915)+.106*mottling);
    float edge=smoothstep(.416,.51,tile);
    float ray=sin(tile*18.86+7.39*pigment);
    c=mix(c*(.596+pigment*.744+.257*ray),vec3(.964,.842,.561),edge*.687);
 }else if(kind==16){
    // Separate spots on the dorsal surface. Fade tiny markings to
    // their area average so that the distant school cannot shimmer.
    vec2 q=p.xz*vec2(15.713,16.177)+coat.y;
    q+=.121*vec2(sin(q.y*1.344),sin(q.x*.832));
    vec2 tile=floor(q);
    float hash=fract(52.982*fract(dot(tile,vec2(.06711,.00583))));
    vec2 center=vec2(.5)+.39*(fract(hash*vec2(13.71,23.51))-.5);
    float radius=.089+.085*hash,fw=max(.02,.56*length(fwidth(q)));
    float ring=1.-smoothstep(radius-fw,radius+fw,length(fract(q)-center));
    float dots=mix(ring,.059,smoothstep(.19,.612,fw));
    vec3 mantle=mix(vec3(.029,.048,.078),vec3(.134,.214,.248),pigment*.731+.294*mottling);
    mantle=mix(mantle,vec3(.881,.893,.791),dots*.946);
    float upper=smoothstep(-.026,.06,p.y+.024-.033*exp(-15.*p.x*p.x));
    c=mix(vec3(.936,.892,.766),mantle,upper);
 }else if(kind>11&&kind<16){
    vec2 uv=abs(n.y)>.501?p.xz:p.zy;
    float tile=scute(uv*vec2(11.627,13.32)+mottling*.206);
    vec3 surface=mix(vec3(.079,.112,.106),vec3(.92,.827,.556),smoothstep(.312,.451,tile));
    c=mix(surface,c,kind==13?.836:.187);
 }
 float d=max(0.,dot(n,normalize(vec3(-.477,.816,.329))));
 float edge=pow(rimFactor(v,n),2.83);
 float spec=pow(max(0.,dot(n,normalize(v+vec3(-.612,.793,.286)))),26.);
 vec3 l=c*vec3(1.063,1.038,.923)*(.586+.441*n.y+.431*d);
 if(id==7){
    l=l*vec3(.919,1.01,1.09)+vec3(.028,.058,.074)*(.41+.59*d);
    l+=vec3(.79,.941,1.)*(edge*.106+spec*.134);
 }else l+=vec3(1.,.877,.691)*(edge*.213+spec*.642);
 if(id==6&&kind<8){
    float line=1.-smoothstep(.001,.019,abs(.028-p.y+.032*p.z));
    l=mix(vec3(.114,.285,.399),vec3(.816,.877,.896),.216+.327*d+.318*edge-.116*n.y);
    l+=vec3(.451,.614,.81)*(.538*line+.716*edge+.513*spec);
    if(kind!=1)l*=vec3(.693,.773,.861);
 }
 result=vec4(l,1.);
}`;
W.register('swimmer',swim,skin);
// Body codes select the axial, turtle or ray stroke in the shared mesh.
function shoal(mesh,bounds,body=0){
 const shape=mesh.finish(),placements=[];
 function add(x,y,z,rx,rz,t,speed,size,kind,angle=0){
   placements.push([x,y,z,rx,t,speed,size,kind,rz,cos(angle),sin(angle),Number(body)]);
 }
 // Place a loose group on nested curves around a shared pilot. Give
 // each follower some delay and fin autonomy without sending the group
 // through itself at the inside of a bend. Distances use body lengths.
 function school({seed,position,axes,angle=0,speed,phase,kind,n,length,spread=[.834,.213,1.914]}){
   const random=W.random(seed);
   const [x,y,z]=position,[a,b]=axes,minor=min(a,b);
   const [extent,width,height]=spread;
   // A mixed shoal must leave room for the tallest body in the group.
   const tall=Array.isArray(kind)?kind.some(k=>k<3):kind<3;
   const lanes=[];
   const start=phase??random()*TAU;
   const source={seed:random()*TAU,draft:.81+random()*.48,tide:.281+.173*random(),
     sway:.039+random()*.021,lift:min(.31,length*.317),base:start};
   let tries=0;
   while(lanes.length<n&&tries++<n*164){
      const ar=(random()*2-1)*extent,side=(random()*2-1)*width*minor,h=(random()*2-1)*height*length;
      if((ar/extent)**2+(side/(width*minor))**2+(h/(height*length))**2>1.175)continue;
      const size=length*(.697+.49*random()),ratio=1+side/minor;
      if(lanes.some(q=>{
         const unit=(size+q.size)*.5;
         const transverse=(side-q.side)/(.565*unit);
         const vertical=(h-q.h)/((tall?.764:.562)*unit);
         const gap=(ar-q.ar)*minor*min(ratio,q.ratio)/(1.291*unit);
         return transverse*transverse+vertical*vertical+gap*gap<1.09;
      }))continue;
      lanes.push({ar,side,h,size,ratio});
      const tint=Array.isArray(kind)?kind[Math.floor(random()*kind.length)]:kind;
      add(x,y+h,z,a*ratio,b*ratio,start+ar,speed,size,tint,angle);
      placements.at(-1).pilot=source;
   }
 }
 function finish(){
   const tracks=placements.map(plan),vertices=new Float32Array(tracks.length*16);
   function animate(time){
     for(let i=0,k=0;i<tracks.length;i++,k+=16){
       const track=tracks[i],v=swimmer(track,time),d=track.d;
       vertices[k]=v.x;vertices[k+1]=v.y;vertices[k+2]=v.z;vertices[k+3]=v.size;
       vertices[k+4]=v.dx;vertices[k+5]=v.dz;vertices[k+6]=v.pitch;vertices[k+7]=v.roll;
       vertices[k+8]=v.beat%(1000*TAU);vertices[k+9]=v.drive;vertices[k+10]=v.bend;vertices[k+11]=v.fin%TAU;
       vertices[k+12]=d[7];vertices[k+13]=d[4];vertices[k+14]=d[11];vertices[k+15]=track.mark;
     }
   }
   animate(0);
   return {key:'swimmer',layout:[4,4,4,4],shape:shape.vertices,indices:shape.indices,shapeLayout:shape.layout,
       vertices,animate,tracks,instances:placements.length,bounds,range:173};
 }
 return {add,school,finish};
}
function inhabitants(field,site){
 const {bounds}=site;
 const turtleGroup=shoal(turtle(),bounds,true),fishGroup=shoal(fish(true),bounds);
 const shoaling=shoal(fish(false),bounds),lite=field.n===513;
 const rnd=W.random(31329),range=(a,b)=>a+rnd()*(b-a);
 turtleGroup.add(1328.117,-11.126,1692.287,4.583,2.138,1.495,.248,2.515,0,-.051);
 turtleGroup.add(1312.951,-10.117,1704.616,4.914,2.361,1.924,-.177,2.019,0,.433);
 for(const s of [-1,1]){
    for(const [i,[radius,y,z]] of [
       [6.786,-16.776,1683.3],[8.329,-19.561,1687.516],
       [7.391,-15.873,1693.844],[12.738,-18.311,1698.618]
    ].entries()){
       fishGroup.school({seed:6243+2*i+s,position:[1320+s*radius,y+.493*s,z+.674*s],
          axes:[3.391,2.138],angle:.117*s,phase:range(0,TAU),
          speed:(.281+.026*cos(7.38*i))*s,kind:[0,1,2],length:.97,
          n:(lite?3:5)+(i===2?1:0),spread:[1.294,.233,1.287]});
    }
    const groups=[
       [16.283,-8.413,1682.925],[14.318,-6.914,1697.478],
       [17.11,-6.132,1712.573],[21.812,-7.654,1724.643]
    ];
    for(const [k,[u,y,z]] of groups.entries()){
       shoaling.school({seed:32961+s+2*k,position:[1320+s*u,y+.362*s,z],
          axes:[5.696,3.843],angle:s*.242,phase:k*2.12+.931+s,
          speed:(.216-.021*k)*s,n:lite?13:27,length:.581,kind:k%3});
    }
 }
 return [turtleGroup.finish(),fishGroup.finish(),shoaling.finish()];
}
Object.assign(W,{carp,swimPose:swimmer,fish,turtle,shoal,inhabitants});
})();
