'use strict';
// Mirror Lake. All measurements below are millimetres in a frame fixed
// to the last fork. Keeping these small offsets in local coordinates
// preserves the narrow veins and the points where the feet clasp the twig.
(() => {
const W=EV.world;
const {sin,cos,PI,sqrt,min,max,abs}=Math;
const {ray,lerp,unit,cross,TAU}=W;
const turn=.338,C=cos(turn),S=sin(turn);
const local=([x,y,z])=>[(x*C+z*S)*1000,y*1000,(z*C-x*S)*1000];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const stable=[.214,.099,.056,0],skin=[.039,.043,.061,5],teal=[.081,.616,.642,1];
const shootY=x=>-10.51+.073*x-.00094*x*x,tip=x=>[x,shootY(x),-.038*x];
const axis=a=>[cos(a),0,sin(a)];
const lean=.548,U=axis(lean),V=axis(lean+PI/2);
function branch(heel){
 return W.path([heel,[-109,-42,-17],[-81,-24,-7],tip(-56),tip(-28),tip(-10),tip(0),
     tip(8),tip(22),tip(38),[65,-3,1],[84,1,2]],3);
}
const radius=t=>.673+5.846*(1.-t)**2.164+.194*cos(28*t)+.071*sin(t*61);
// Follow the interpolated spine at each foot. Stop the split tips just
// inside the inscribed circle of even the eight-sided mobile twig.
function footing(h,x,side){
 const j=h.findIndex(p=>p[0]>=x),p=h[j-1],q=h[j];
 const u=(x-p[0])/(q[0]-p[0]),center=lerp(p,q,u);
 const r=radius((j-1)/(h.length-1))*(1.-u)+radius(j/(h.length-1))*u;
 const along=unit(W.sub(q,p)),out=unit(cross(along,[0,1,0])),up=cross(out,along);
 return (angle,amount,forward=0)=>ray(ray(ray(center,along,forward),out,side*amount*r*cos(angle)),up,amount*r*sin(angle));
}
function insect(m,glass,lite,h){
  const {ball,tube,vertex,bridge}=m;
  const mul=lite?1:2;
  const body=(x,y,z)=>[U[0]*x+V[0]*z,y+2.46,U[2]*x+V[2]*z];
  const bead=(x,y,z,a,b,c,material,j=8)=>ball(...body(x,y,z),a,b,c,material,mul*j,mul*Math.ceil(.72*j),-lean);
  // Distinct head, neck and thoracic plates. The dark lips and paired
  // antennae travel with the head, independently of the lower palps.
  bead(8.34,.43,0,3.41,3.92,4.25,[.086,.343,.321,9]);
  bead(11.19,.583,0,2.48,2.61,3.29,[.092,.584,.574,9]);
  bead(11.8,-1.03,0,.913,1.13,2.286,[.568,.747,.623,9]);
  for(const side of [-1,1]){
     bead(9.963,1.568,side*2.93,3.336,3.584,3.113,[.054,.669,.739,2],14);
     bead(12.78,.17,side*1.01,.864,.559,.988,[.267,.513,.453,9]);
     bead(11.997,-1.953,side*.868,.687,.29,.869,[.086,.062,.034,9]);
     const antenna=[[12.61,2.481,.852],[13.471,3.371,1.012],[14.029,4.037,1.535],
        [14.837,4.152,1.847],[15.683,4.464,1.939]];
     tube(antenna.map(([x,y,z])=>body(x,y,z*side)),[.154,.173,.117,.089,.024],[.031,.026,.041,9],4);
  }
  bead(5.96,.241,0,1.91,2.58,2.53,skin);
  bead(-.3,.216,0,7.719,4.686,4.475,[.039,.164,.196,1],13);
  bead(.934,-1.31,0,5.312,3.953,4.49,[.088,.27,.312,1],10);
  for(const side of [-1,1]){
     for(let k=0;k<3;k++){
        const u=k*3.04;
        const points=[[1.26-u,3.867,1.78],[1.98-u,3.338,3.23],[3.43-u,1.36,4.022],
          [3.607-u,-.496,4.26],[4.013-u,-2.673,3.37]].map(([x,y,z])=>body(x,y,side*z));
        tube(W.path(points,2),t=>.646+.071*k-.324*t, k===2?[.643,.824,.44,1]:teal,6);
     }
     // Fore, middle and hind legs have separate femora, tibiae and
     // folded tarsi. The claws wrap around the same taper as the branch.
     for(let i=0;i<3;i++){
        const hip=body(3.74-3.223*i,-2.31,side*2.87);
        const knee=body(6.33-6.383*i,-1.394-i*1.05,side*(5.69+1.293*i));
        const clasp=footing(h,(1-i)*6.956+side*1.251,side);
        const ankle=clasp(.968,2.344,.07*side);
        const bend=clasp(.613,1.374,.153);
        const grip=clasp(.22,1.074,.291);
        const toe=clasp(-.19,1.063,.367);
        tube([hip,knee],[.711,.538],skin,6);
        tube([knee,ankle,bend,grip,toe],[.407,.243,.205,.168,.112],skin,6);
        for(const k of [-1,1]){
           tube([toe,clasp(-.406,1.027,.364+k*.121),clasp(-.511,.875,.392+k*.203)],
              [.096,.071,.037],skin,4);
        }
        ball(...knee,.588,.568,.526,skin,7,4);
        if(!lite)for(let j=1;j<6;j++){
           const root=lerp(knee,ankle,j/6);
           tube([root,add(root,[-.137,-.609,-side*.331])],[.091,.017],skin,3);
        }
     }
  }
  // A narrow waist between the thorax and ten articulated segments.
  const profile=[[-6.22,3.07],[-9.6,3.34],[-13.61,2.671],[-18.1,1.765],[-24.72,1.839],
     [-31.55,1.772],[-38.83,1.664],[-46.026,1.521],[-51.33,1.534],[-55.71,1.742],[-58.34,1.134]];
  const spine=x=>body(x,.718-.164*x+.000926*x*x,.00417*(x+6)*(x+6));
  const slices=10*mul;
  for(let j=1;j<profile.length;j++){
     const [x0,r0]=profile[j-1],[x1,r1]=profile[j];
     for(const [p,t] of [0,.132,.376,.897,.978,1].entries()){
        const a=m.count(),x=x0+(x1-x0)*t;
        const rad=(r0+(r1-r0)*t)*[.843,1.007,1,.931,.91,.838][p];
        const tangent=unit(W.sub(spine(x+.1),spine(x-.1))),side=unit(cross(tangent,[0,1,0]));
        const up=cross(side,tangent);
        for(let k=0;k<slices;k++){
           const phi=TAU*k/slices,normal=ray([up[0]*cos(phi),up[1]*cos(phi),up[2]*cos(phi)],side,sin(phi));
           const black=p===0||p>=4||cos(phi)<-.638||cos(phi)>.964||j===10;
           const blue=j===8||j===9?[.112,.629,.813,1]:[.067,.474+.059*sin(j),.667,1];
           vertex(ray(spine(x),normal,rad),normal,black?[.038,.063,.086,1]:blue);
        }
        if(p)bridge(a-slices,a,slices);
     }
  }
  for(const side of [-1,1]){
     const end=spine(-58.29);
     tube([ray(end,V,.741*side),ray(spine(-59.5),V,side*.79),ray(spine(-61.41),V,side*.243)],
       [.533,.449,.093],[.039,.061,.073,1],6);
  }
  wings(glass,body,lite);
}
function wings(glass,body,lite){
  // The hind pair has a wide root. The forewings narrow before the
  // dark mark near the tip. Each pair has its own camber and hinge.
  for(const side of [-1,1])for(const hind of [1,0]){
     const chord=hind?[.16,4.119,6.127,7.323,7.227,6.681,6.127,5.452,4.297,3.762,.261]:
                         [.16,1.971,3.291,4.29,4.313,4.228,4.417,4.21,4.061,3.127,.289];
     const rows=lite?24:43,cols=lite?6:11;
     for(let i=0;i<=rows;i++){
        const t=i/rows,j=min(9,Math.floor(t*10)),f=t*10-j;
        const w=max(.249,chord[j]*(1-f)+chord[j+1]*f);
        const start=glass.count();
        for(let k=0;k<=cols;k++){
           const q=k/cols,r=q*2-1;
           const x=(hind?-3.833:1.141)+(hind?-18.1:2.172)*t-1.944*t*t+r*w;
           const z=(2.638+t*(hind?44.73:48.853))*(1.-.028*r*r*t*t*t);
           const y=3.311-.884*t+2.326*t*t+(.047+.051*hind)*w*r+.671*sin(3.879*t)*(1-r*r);
           const n=unit([-U[0]*.182-V[0]*side*(.16*t),1,-U[2]*.182-V[2]*side*.16*t]);
           glass.vertex(body(x,y,side*z),n,[t,q,side*(hind+1),3]);
        }
        if(i)glass.bridge(start-cols-1,start,cols+1,false);
     }
  }
}

// Twigs and blossom cups use the same moving frame as the animal.
// Each cup has five overlapping, notched petals and a ring of anthers.
function foliage(m,h,lite){
 const {tube,vertex,bridge}=m;
 const rng=W.random(10839),r=(x,y)=>x+(y-x)*rng();
 const leaf=(base,yaw,slope,len,width)=>{
    const tangent=unit([cos(yaw),slope,sin(yaw)]),side=axis(yaw+PI/2),up=cross(side,tangent);
    const twist=r(-.65,.68),rows=lite?9:17;
    for(let i=0;i<=rows;i++){
       const start=m.count(),t=i/rows;
       const stem=ray(ray(base,tangent,len*t),up,sin(t*PI)*len*.119-.133*len*t*t);
       const half=(.002+sin(PI*t)**.77)*width*(1.1-.272*t);
       for(let k=0;k<5;k++){
          const q=.5*k-1;
          const p=ray(ray(stem,side,q*half),up,(abs(q)*.29+twist*t*q)*half);
          const n=unit(ray(ray(up,side,-(.437*q+twist*t)),tangent,.241*t-.146));
          vertex(p,n,[q,t,twist,7]);
       }
       if(i)bridge(start-5,start,5,false);
    }
 };
 function bloom(base,facing,length){
    const a=unit(facing),e=unit(cross(a,[1,.08,.13])),f=cross(a,e);
    function radial(v){return ray([e[0]*cos(v),e[1]*cos(v),e[2]*cos(v)],f,sin(v))}
    const core=ray(base,a,length*.487);
    const size=length,off=r(0,TAU),shade=r(.724,1.029);
    tube([base,lerp(base,core,.78),core],[.52,1.82,1.61],[.538,.234,.183,5],6);
    for(let j=0;j<5;j++){
       const az=TAU*j/5+off+r(-.064,.062),u=radial(az),v=radial(az+PI/2);
       const l=size*r(.852,1.073),curl=r(.144,.548),dip=r(-.16,.174);
       const steps=lite?6:12;
       for(let k=0;k<=steps;k++){
          const start=m.count(),q=2*k/steps-1;
          for(let i=0;i<=steps;i++){
             const t=i/steps;
             const y=(.002+sqrt(max(.0,1-q*q))*.493+.442-.09*Math.exp(-35*q*q))*t;
             const w=(.001+.507*(sin(t*1.572)**.928))*(1+.059*cos(t*4+j));
             const h=curl*y*y+.199*q*q*t+(dip+.029*sin(q*10.+t)+.021*j)*y;
             const p=ray(ray(ray(core,u,l*y),v,l*q*w),a,l*h);
             const n=unit(ray(ray(a,u,-(2*curl*y+dip)),v,-q*.616-.07*cos(q*12)));
             vertex(p,n,[q,t,shade,6]);
          }
          if(k)bridge(start-steps-1,start,steps+1,false);
       }
    }
    for(let j=0;j<(lite?11:19);j++){
       const u=radial(j*2.4),l=r(.175,.466);
       const p=ray(core,u,size*.054);
       const end=ray(ray(core,u,size*l*.613),a,size*(.504-l*.391));
       tube([p,end],[.132,.08],[1.,.797,.667,5],3);
       m.ball(...end,.316,.337,.401,[.949,.641,.128,8],lite?4:6,3);
    }
 }
 tube(h,radius,stable,lite?8:13);
 // A raised collar overlaps the two independently tessellated ends.
 // Its inside edge hides the join when looking up through the flowers.
 m.ball(...h[0],7.41,7.23,7.34,stable,lite?9:15,lite?6:10);
 // A low fringe of young leaves and buds frames the opening over the water.
 for(const [k,a,b,c,n] of [
   [9,-46,-18,14,3],[12,-34,-37,-4,3],[15,-15,-25,11,2],
   [22,38,-24,7,2],[25,53,-14,-6,4],[28,69,11,8,3],[30,94,-9,1,4]]){
    const p=h[k],v=[a,b,c];
    tube(W.path([p,ray(lerp(p,v,.56),[1,-1,1],.93),v],2),s=>1.127-.681*s,stable,6);
    for(let j=0;j<n;j++){
       const q=j*2.4+r(-.162,.127);
       const at=ray(v,[cos(q),r(-.46,.965),sin(q)],r(2.46,7.1));
       tube([v,at],[.532,.371],[.491,.28,.09,5],4);
       if((j===0||k===25&&j===2||k===9&&j===2)&&k!==15)
          bloom(at,[r(-1.,1.),r(-.16,1.57),r(.16,1.26)],r(10.381,16.175));
       else if(j===1||j===3)leaf(at,r(-PI,PI),r(-.87,.51),r(18.,39.),r(6.,12.));
       else{
          const w=r(1.526,3.712);
          m.ball(...at,w,w*1.48,w,[.867,.328,.412,8],9,6);
       }
    }
 }
}
W.cherryPerch=lite=>{
 const m=W.craft(),glass=W.craft();
 const support=branch(from);
 insect(m,glass,lite,support);
 foliage(m,support,lite);
 const options={range:18,bounds:[...center,.28],feature:'waterfall-lake'};
 return [m.finish({...options,key:'cherry'}),glass.finish({...options,key:'cherryWing',transparent:true})];
};

const {center,graft,sway}=W.closeups['cherry-bough'];
const from=local(graft);
const prec=v=>v.toFixed(8);
const vs=W.wind+`layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 paint;
out vec4 surface;
out vec3 localPoint,world,N;
const vec3 hinge=vec3(${center.map(prec).join(',')});
const vec3 anchor=vec3(${from.map(prec).join(',')});
const mat3 frame=mat3(${prec(C)},0.,${prec(S)},0.,1.,0.,${prec(-S)},0.,${prec(C)});
void main(){
 surface=paint;
 vec3 p=pos,n=normal;
 float k=paint.w;
 vec3 breeze=valleyWind(hinge,.254);
 float rest=.287*clock;
 if(k==3.){
    // A held-open pair slowly changes incidence and occasionally twitches.
    float side=sign(paint.b);
    float t=paint.r;
    float flick=pow(max(0.,cos(clock*1.357+.962)),34.);
    p.y+=t*(1.583*sin(clock*2.137+paint.b*.416)+.68*sin(4.237*clock)+1.573*breeze.y);
    p.y+=t*flick*(5.4+2.36*sin(clock*21.6+paint.b));
    n.z-=side*(.034*breeze.y+.112*flick);
 }
 if(k==9.||k==2.){
    float a=.184*sin(rest*3.267)+.119*tanh(sin(clock*1.81)*5.);
    mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
    vec2 neck=vec2(6.04,3.673);
    p.xz=neck+turn*(p.xz-neck);
    n.xz=turn*n.xz;
 }
 if(k==1.){
    float q=smoothstep(8.,42.,-p.x);
    p.y+=q*(.634*sin(clock*2.486)+.741*breeze.z);
 }
 if(k==7.||k==6.){
    // Let the outer tissue curl and settle. A petal's base, like the
    // midrib at the twig, has zero displacement in the shared frame.
    float blade=k==7.?1.:0.;
    float spread=paint.x;
    float t=paint.y;
    float gust=.263+breeze.z*.569+abs(breeze.x)*.423;
    float flutter=sin(clock*(5.14-1.403*blade)+paint.z*31.4+2.16*t);
    float fold=t*t*flutter*(.338+1.643*blade)*gust;
    p+=fold*(.762*n+vec3(0.,.457,.336));
    n=normalize(n+vec3(-.021*spread,.035,-.063)*fold);
 }
 vec3 root=hinge+.001*(frame*anchor);
 localPoint=p;
 world=hinge+.001*(frame*p)+branchBend(root,${prec(sway)});
 N=frame*n;
 gl_Position=projectPoint(world);
}`;
const fs=`in vec4 surface;
in vec3 localPoint,world,N;
out vec4 result;
void main(){
 vec3 v=normalize(eye-world),n=normalize(N);
 if(dot(n,v)<0.)n=-n;
 int k=int(surface.w+.5);
 vec3 albedo=surface.xyz;
 vec3 halfRay=normalize(v+sun);
 vec3 gloss=vec3(0.);
 vec3 p=localPoint;
 float rim=pow(1.-clamp(dot(n,v),0.,1.),2.);
 float beam=clamp(dot(n,halfRay),0.,1.);
 float pore=texture(rockTex,p.xz*.194+p.y*.023).r;
 float sh=.244+.756*occlusion(world,.012);
 vec3 sky=vec3(.686,.744,.814)*(.843+.256*n.y);
 float glossiness=.083;
 if(k==0){
    vec2 st=vec2(p.x*.027,atan(n.z,n.y)*.95493)+.026*pore;
    float crinkle=texture(soilTex,st).g;
    float sliver=texture(rockTex,st*vec2(4.14,.61)).r;
    float stripe=texture(wallTex,st*vec2(4.6,.23)).r;
    albedo*=.726+.719*crinkle+.946*sliver+.891*stripe;
    albedo=mix(albedo,vec3(.636,.376,.218),smoothstep(.686,.809,sliver)*smoothstep(.602,.769,pore));
    n=normalize(n+.67*(texture(stoneNormalTex,st).rgb-.5));
    float under=1.-smoothstep(-.59,.316,n.y);
    albedo*=mix(vec3(.911,.871,.892),vec3(.604,.679,.746),under);
    // Small paired lenticels, interrupted scales and thin cambium
    // seams. Wrapping the angle prevents a visible cut beneath the twig.
    vec2 lentil=vec2(p.x*.775+.177*sin(p.x*.848),atan(n.z,n.y)*.95493);
    lentil.x+=.267*sin(lentil.y*3.141593)+.183*crinkle;
    vec2 ij=floor(lentil),f=fract(lentil)-.5;
    float fleck=fract(sin(dot(vec2(ij.x,mod(ij.y,6.)),vec2(37.811,129.319)))*1433.16);
    vec2 oval=(f+vec2(.37,-.29)*(fleck-.5))*vec2(3.81,2.136);
    float poreEdge=length(oval);
    float broken=smoothstep(.463,.731,fleck);
    albedo*=1.-.39*broken*(1.-smoothstep(.34,.889,poreEdge));
    albedo+=vec3(.298,.219,.139)*broken*(1.-smoothstep(.19,.716,length(oval-vec2(.12,.349))));
    float low=exp(-.0286*abs(p.x));
    albedo*=1.-.314*low*(1.-smoothstep(-.61,.482,n.y))*.746;
    glossiness=.063;
 }else if(k==1||k==9){
    float shine=.525+.211*cos(p.y*3.278)+.659*pore;
    albedo*=shine;
    float top=smoothstep(-.52,.9,n.y);
    gloss=mix(vec3(.044,.108,.176),vec3(.075,.48,.573),top)*(.124+.813*rim);
    gloss+=vec3(.276,.676,.759)*.143*pow(max(.0,n.y),6.);
    glossiness=.731;
 }else if(k==2){
    // A dark pseudopupil surrounded by a fine hexagonal lattice.
    vec2 uv=vec2(atan(n.z,n.x),asin(clamp(n.y,-1.,1.)))*37.7;
    vec2 xy=vec2(1.,1.73205);
    vec2 first=mod(uv,xy)-.5*xy,second=mod(uv+.5*xy,xy)-.5*xy;
    vec2 cell=dot(first,first)<dot(second,second)?first:second;
    float facets=1.-smoothstep(.33,.58,length(fwidth(uv)));
    float shell=1.-smoothstep(.403,.536,length(cell));
    float pupil=smoothstep(.863,.999,dot(n,v));
    albedo=mix(vec3(.051,.739,.691),vec3(.042,.217,.311),smoothstep(-.65,.7,n.y));
    albedo*=1.-.932*pupil;
    albedo*=1.+.639*facets*(shell-.72);
    n=normalize(n+.086*facets*vec3(cell.x,cell.y,-cell.x));
    glossiness=1.;
    gloss=vec3(.263,.614,.729)*(.284*rim+.214*pow(max(.0,n.y),8.));
    gloss+=vec3(.83,.949,.996)*pow(max(0.,dot(n,normalize(v+vec3(-.22,.67,.39)))),104.);
 }else if(k==6){
    vec2 uv=surface.xy;
    float d=abs(uv.x);
    float throat=1.-smoothstep(.117,.861,uv.y);
    float veins=cos((uv.x+.023*cos(uv.y*7.38+uv.x*5.31))*21.24);
    albedo=mix(vec3(1.16,.927,.913),vec3(.904,.257,.349),throat*.949)*surface.z;
    albedo*=1.-vec3(.026,.129,.138)*pow(max(.0,veins),5.);
    albedo*=.942+.139*pore;
    sky+=vec3(.256,.167,.162)*max(0.,-dot(n,sun));
 }else if(k==7){
    vec2 uv=surface.xy;
    float side=abs(uv.x);
    float ribs=fract(8.647*uv.y-side*.963-side*side*.281);
    float line=fwidth(ribs);
    float vein=(1.-smoothstep(.009,.064+.13*line,abs(ribs-.5)))*(1.-smoothstep(.185,.781,line));
    float shade=texture(soilTex,vec2(uv.x*.344+uv.y*1.41,uv.y*1.328)).g;
    float twiglet=cos(ribs*22.6+side*31.68+uv.y*42.67+2.211*shade);
    float spine=1.-smoothstep(.01,.063,side);
    float border=fract(uv.y*43.);
    if(side>.953+border*.047)discard;
    albedo=mix(vec3(.176,.287,.044),vec3(.453,.571,.096),surface.z*.41+pore*.567);
    albedo*=mix(vec3(.756,.816,.817),vec3(1.136,1.028,.769),uv.y);
    albedo*=.865+.379*shade+.039*twiglet;
    float lip=smoothstep(.83,.982,side);
    albedo+=vec3(.363,.324,.123)*(.643*spine+.284*vein+.123*lip);
    n=normalize(n+vec3(.086,.028,-.117)*(spine+.81*vein-.26*lip));
    glossiness=.213;
    sky+=vec3(.383,.506,.113)*max(0.,-dot(n,sun));
 }
 float direct=max(.0,dot(n,sun));
 vec3 c=albedo*(sky+sh*warmSun*(.196+1.17*direct));
 c+=warmSun*glossiness*(.098+sh)*pow(beam,k==2?116.:23.);
 c+=gloss;
 if(k==6||k==7||k==8)c=leafExposure(c);
 result=vec4(haze(c,world),1.);
}`;
W.register('cherry',vs,fs);
W.register('cherryShadow',vs,'void main(){}');
const wing=`in vec4 surface;
in vec3 localPoint,world,N;
out vec4 result;
uniform float wingWeight;
float network(vec2 st){
 vec2 q=vec2(1.,1.73205);
 vec2 a=mod(st,q)-.5*q,b=mod(st+.5*q,q)-.5*q;
 vec2 cell=abs(dot(a,a)<dot(b,b)?a:b);
 return max(dot(cell,vec2(.5,.866025)),cell.x);
}
void main(){
 vec3 n=normalize(N),v=normalize(eye-world);
 if(texture(depthTex,gl_FragCoord.xy/resolution).r<gl_FragCoord.z-.000024)discard;
 float t=surface.x,u=surface.y;
 float fine=1.-smoothstep(.017,.039,fwidth(t));
 float glass=dot(v,n);
 float rim=clamp(1.-abs(glass),.0,1.);
 vec2 st=vec2(29.214*t,7.126*u+.321*sin(t*4.61+u*3.97))+ .119*vec2(sin(26.*t+7.*u),cos(u*22.+11.*t));
 float cell=network(st);
 float aa=clamp(fwidth(cell),.013,.31);
 float edge=smoothstep(.498-aa*.77,.524+aa*.52,cell)*(.698+1.314*(1.-aa));
 float cord=abs(fract((u-.104*t*t)*(5.437+1.712*t)+.166*sin(t*7.8))-.5);
 float veins=1.-smoothstep(.006,.122,cord);
 float margin=1.-smoothstep(.016,.049,min(u,1.-u));
 float mark=smoothstep(.744,.76,t)*(1.-smoothstep(.824,.841,t))*smoothstep(.824,.868,u);
 float frame=min(1.,max(max(margin,mark),fine*(.263*edge+.564*veins)));
 vec3 aurora=.5+.5*cos(vec3(0.,1.89,3.38)+17.4*glass+u*2.672+t*3.706);
 vec3 film=mix(vec3(.747,.921,1.057),aurora,.323);
 float shine=pow(abs(dot(n,normalize(v+sun))),12.);
 vec3 dark=mix(vec3(.076,.096,.12),vec3(.526,.224,.106),mark);
 vec3 c=mix(film,dark,frame)+warmSun*shine*.283;
 float a=min(.978,.076+.117*rim+.174*shine+.142*(1.-t)+.973*frame);
 result=vec4(c,a*wingWeight);
}`;
W.register('cherryWing',vs,wing);
})();
