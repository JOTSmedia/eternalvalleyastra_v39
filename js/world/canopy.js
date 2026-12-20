'use strict';
(() => {
const W=EV.world;
const {cos,sin,PI}=Math;
const {mix,lerp,ray,unit,cross,sub,TAU}=W;
const wood=[0,0,-1,0];
function model(k,lite){
 const seed=W.random(1947+k*39324);
 const r=(a,b)=>mix(a,b,seed());
 const m=W.craft(),{vertex,face,tube,rod}=m;
 // Each unit-height specimen has a tapering trunk, secondary limbs and
 // intersecting, gently folded sprays. Position and colour vary per tree.
 function spray(root,tip,w,angle,mat,value,narrow=1){
   const dir=unit(sub(tip,root));
   const up=Math.abs(dir[1])<.94?[0,1,0]:[1,0,0];
   const q=unit(cross(dir,up)),b=cross(dir,q);
   const side=ray(q.map(u=>u*cos(angle)),b,sin(angle));
   const normal=unit(cross(side,dir));
   const at=(p,s,h=0)=>ray(ray(p,side,s*w),normal,h*w);
   const off=r(.78,1.04),fold=r(.069,.169);
   // The cutout includes a bare margin below the twig. Put the start
   // of its painted stem on the actual fork, including the centre fold.
   // The conifer fan is painted with its stem at the top of the tile.
   const foot=mat===7?.191:mat===2?.316:mat===6?.247:.228;
   if(foot){
      const back=foot/(1-foot);
      root=ray(lerp(root,tip,-back),normal,-fold*back*w/.553);
   }
   const row=(p,f,x,j)=>{
      const i=m.count(),normalTop=unit(ray(normal,side,x*fold*4.2));
      vertex(p,normalTop,[f,j,mat,value*off*(.716+.378*j)]);
      return i;
   };
   const a=row(at(root,-.5*narrow),0,-.5,0),d=row(at(root,.5*narrow),1,.5,0);
   const roll=r(-.111,.111);
   const c=row(at(tip,.5,roll),1,.5,1),e=row(at(tip,-.5,-roll),0,-.5,1);
   const mid=row(at(lerp(root,tip,.553),0,fold),.5,0,.553);
   face(a,d,mid);face(d,c,mid);face(c,e,mid);face(e,a,mid);
 }
 // Rings follow the local trunk rather than projecting one strip of
 // bark through it. The duplicate seam closes on a whole texture repeat.
 function bole(ts,radii,sides){
   const line=ts.map(trunk);
   let frame=[1,0,0],length=0;
   for(let i=0;i<line.length;i++){
      const p=line[i],axis=unit(sub(line[Math.min(i+1,line.length-1)],line[Math.max(0,i-1)]));
      if(i)length+=Math.hypot(...sub(p,line[i-1]));
      const tangent=unit(cross(axis,frame));
      frame=cross(tangent,axis);
      const start=m.count(),base=1.-W.clamp(p[1]*4.,0.,1.);
      for(let j=0;j<=sides;j++){
         const angle=j*TAU/sides,drift=.47*sin(ts[i]*4.+.79*k);
         const ridge=sin(3*angle+drift)+.39*sin(5*angle+1.17);
         const radius=radii[i]*(1.+ridge*(k===3?.026:.044+.082*base));
         const normal=ray(frame.map(v=>v*cos(angle)),tangent,sin(angle));
         const n=unit(ray(normal,axis,.029+.183*base*base));
         vertex(ray(p,normal,radius),n,[j/sides,length,-1,.87+.092*ridge+.087*(1.-base)]);
      }
      if(i)m.bridge(start-sides-1,start,sides+1,false);
   }
 }
 function trunk(t){
    const h=k===3?.752:k===0?.973:.747;
    const s=k===3?.091:k===0?.007:.035;
    return [s*sin(t*2.033)*t,t*h,.45*s*t*t];
 }
 const arm=(p,a,len,h)=>[p[0]+len*sin(a),p[1]+h,p[2]+len*cos(a)];
 const common=(start,end,width,mat,light)=>{
   spray(start,end,width,r(-.86,.92),mat,light,.84);
   spray(start,end,width*.914,r(1.121,2.359),mat<4?(mat+1)%4:mat,light*.871,.76);
 };
 if(k===0){
    // Long, irregular tiers of downward boughs and turned-up tips.
    bole([-.083,.017,.094,.31,.68,1],[.022,.018,.014,.011,.008,.002],lite?7:9);
    const n=lite?26:43;
    for(let j=0;j<n;j++){
       const t=.236+.731*j/(n-1)+.009*sin(j*3.043);
       const a=j*2.399+r(-.203,.231);
       const spread=(1-t)*r(.208,.335)+.029;
       // A weighted elbow carries two hanging side fans. Only the
       // newest shoot turns up at the end of the branch.
       const start=trunk(t),v=arm(start,a,.52*spread,spread*r(-.35,-.12));
       const tip=arm(v,a+r(-.17,.17),.55*spread+.022,.036+spread*r(.01,.17));
       rod(start,v,.0031+.004*(1.-t),wood,4,.0017);
       const br=.231*(1.-t)+.073,light=.751+t*.318;
       spray(start,tip,br*1.29,r(-.46,.46),7,light,.54);
       for(const side of [-1,1]){
          const fork=arm(v,a+side*r(.57,1.327),spread*r(.41,.69),br*r(-.38,.169));
          spray(v,fork,br*1.14,side*r(.36,1.3),7,light*r(.812,1.11),.43);
       }
    }
    for(let i=0;i<5;i++)spray(trunk(.838),trunk(1.046),.113,PI*i/5,7,1.135,.737);
 }else if(k===3){
    // A bulbous root flare, long narrow stem and overlapping old leaf bases.
    bole([-.139,-.031,.025,.091,.172,.317,.516,.723,.82,.902,.972,1],
       [.042,.039,.034,.023,.0174,.0152,.0131,.0127,.0133,.016,.023,.013],lite?8:12);
    for(let j=0;j<9;j++){
       const a=j*2.399;
       tube([trunk(.153),arm(trunk(.071),a,.017,.003),arm(trunk(-.05),a,.047,.0)],
         [.007,.011,.012],wood,4);
    }
    const n=lite?14:19;
    for(let i=0;i<n;i++){
       // Young fronds in the centre, then older fronds progressively
       // curling down beyond the crown. Pinnae alternate along the rib.
       const a=2.399*i+r(-.137,.217),age=i/(n-1);
       const len=(.154+.286*sin(age*2.479))*r(.86,1.064);
       const lift=r(.083,.135)+.027*age,drop=.282-.539*age+r(-.045,.033);
       const curl=r(-.17,.17);
       const rib=t=>arm(trunk(1.01-.031*age),a+curl*t*t,len*t,
           4*lift*t*(1-t)+drop*t-.059*age*t*t*t);
       const segments=lite?6:9;
       tube(W.span(segments,rib),t=>.0079*(1.-t)+.0008,wood,4);
       const rows=Math.round((lite?12:22)*(.578+1.174*len));
       const twist=r(.885,1.214),tone=r(.829,1.194);
       for(let j=0;j<rows;j++)for(const sign of [-1,1]){
          const t=.079+.906*(j+(sign>0?.574:.141))/rows;
          const heading=a+curl*t*t;
          const start=rib(t),side=heading+sign*(twist-.287*t);
          const span=(.018+.093*sin(PI*t)**.749)*r(.858,1.101);
          const q=arm(start,side,span*.648,-span*(.117+.428*t)+.011);
          const tip=arm(start,side,span,-span*r(.571,1.044));
          const half=ray([0,0,0],sub(rib(t+.01),rib(t-.01)),.587/(.02*rows));
          const normal=unit(cross(sub(q,start),half));
          const upper=normal[1]<0?normal.map(v=>-v):normal;
          const twistAxis=unit(half),twistLeaf=r(.167,.478);
          const left=unit(ray(upper,twistAxis,-twistLeaf)),right=unit(ray(upper,twistAxis,twistLeaf));
          const droop=unit(ray(upper,arm([0,0,0],side,1,0),.61));
          const note=tone*r(.779,1.128),base=[age,0,-2,note*.693];
          const fold=[age,.54,-2,note],end=[age,1,-2,note*.937];
          const l=vertex(ray(start,half,-.831),left,base);
          const h=vertex(ray(start,half,.831),right,base);
          const v=vertex(ray(q,half,-.668),left,fold),w=vertex(ray(q,half,.668),right,fold);
          const p=vertex(tip,droop,end);
          face(l,h,v);face(v,h,w);face(v,w,p);
       }
    }
 }else{
    const shrub=k===4,cherry=k===2;
    bole([-.161,0,.062,.182,.43,.731,1],[.041,.033,.027,.023,.019,.011,.004],lite?8:12);
    for(let j=0;j<6;j++){
       const a=TAU*j/6+r(-.19,.19);
       tube([trunk(r(.107,.19)),arm(trunk(.062),a,.031,.008),arm(trunk(0),a+.12,r(.059,.093),-.022)],[.017,.012,.004],wood,5);
    }
    const limbs=lite?8:11;
    for(let i=0;i<limbs;i++){
       const a=i*2.397+r(-.216,.219);
       const lift=i/(limbs-1);
       const rise=shrub?.114:cherry?.353:.382;
       const t=rise+(.956-rise)*lift;
       const l=.096+(1.-lift)*r(.123,.239)+(cherry?.061:.029)*sin(lift*PI);
       const p=trunk(t);
       const curve=r(-.432,.432);
       const q=arm(p,a+curve,l*.41,r(.054,.123));
       const next=arm(q,a-curve*.74,l*.463,r(.081,cherry?.139:.175));
       const end=arm(next,a+curve*.93,l*.183,r(.01,.082));
       const thick=(1.-lift*.391)*(shrub?.023:.014);
       tube([p,q,next,end],[thick,thick*.819,thick*.44,.002],wood,5);
       const parts=lite?4:6;
       for(let j=0;j<parts;j++){
          const v=j/(parts-1);
          const b=v<.72?lerp(q,next,v/.72):lerp(next,end,(v-.72)/.28);
          const delta=j%2===1?1:-1;
          const heading=a+delta*r(.68,1.38);
          const u=arm(b,heading,r(.068,.136),r(.02,.107));
          const tip=arm(u,heading-delta*.31,r(.03,.085),r(.084,cherry?.121:.144));
          rod(b,u,.0046,wood,3,.0017);
          const w=r(.195,.343);
          const tile=k===2?6:(i+3*j)%4;
          const light=.862+.291*lift+r(-.154,.114);
          common(b,tip,w*1.126,tile,light);
          if(!lite||j===1){
             const lateral=arm(u,heading+delta*.913,r(.07,.134),r(-.046,.096));
             spray(u,lateral,w,r(-.73,.66),tile,light*.918,.59);
          }
       }
    }
 }
 return m.finish();
}
// A fixed set of spatial cells for each species avoids scanning the entire
// forest at every orbit event. The original survey points remain unchanged.
function grove(field,far){
 const packs=Array.from({length:5},()=>new Map());
 const raw=far.vertices;
 const grasses=W.garden(field,61737),lite=field.n===513;
 function dunes(j){
    const x=raw[j],z=raw[j+2],kind=raw[j+4];
    if(z<680||z>1001||Math.abs(x)>1680||Math.abs(x+120)<102||
       raw[j+1]<.89||raw[j+1]>11.8||kind===4)return;
    if(Math.abs(x-850)<61||raw[j+3]<5)return;
    const rnd=W.random(76957+Math.round((x+2033)*9+(z+11)*19341));
    const fringe=raw[j+1]>3.64,rocky=kind!==3;
    if(rnd()>(fringe?.844:.34))return;
    const shade=rnd()<.462?[.406,.472,.171]:[.603,.558,.231];
    const bearing=rnd()*TAU,extent=rnd()*3.09+.827;
    const n=(lite?6:10)+(fringe?7:0);
    for(let i=0;i<n;i++){
       const angle=bearing+2.399*i,span=.246+extent*(i/n)**1.261;
       const a=x+sin(angle)*span,b=z+cos(angle)*span;
       const h=field.height(a,b);
       if(h<.778||h-field.height(a,b,true)<.717)continue;
       const size=.394+.576*rnd()*(1.-.391*i/n);
       if(fringe&&i<3&&rnd()<.715)grasses.shrub(a,h-.138,b,size*2.292,size*1.519,rocky?grasses.green:grasses.olive,null,4);
       else grasses.tuft(a,h-.032,b,size,8,shade);
    }
 }
 for(let j=0;j<raw.length;j+=6){
    const k=raw[j+4],gx=Math.floor(raw[j]/96),gz=Math.floor(raw[j+2]/96);
    const key=gx*256+gz;
    const pack=packs[k];
    if(!pack)continue;
    if(!pack.has(key))pack.set(key,{x:gx*96+48,z:gz*96+48,rows:[]});
    pack.get(key).rows.push(j);
    dunes(j);
 }
 const results=[far];
 packs.forEach((pack,k)=>{
    const species=model(k,lite),cells=[];
    const count=Array.from(pack.values()).reduce((n,c)=>n+c.rows.length,0);
    if(!count)return;
    const v=new Float32Array(count*6);
    let index=0;
    pack.forEach(({x,z,rows})=>{
       const start=index;
       for(const j of rows)for(let q=0;q<6;q++)v[index++]=raw[j+q];
       cells.push({x,z,start,end:index});
    });
    results.push({key:'grove',layout:[3,3],vertices:v,instances:count,
       indices:species.indices,shape:species.vertices,shapeLayout:species.layout,
       cells,reach:lite?134:201});
 });
 for(const m of grasses.finish([0,7,838,1772]))results.push({...m,feature:'coast'});
 return results;
}
W.grove=grove;
// Two bits per planting on the two-metre grid. Only stamp trunks that
// survived the walk and landmark clearances, without moving planted extras.
W.treeRoots=vertices=>{
 const pixels=new Uint8Array(512*512*4);
 for(let i=0;i<vertices.length;i+=6){
    const x=(vertices[i]+2048)*.5,z=(vertices[i+2]+1776)*.5;
    if(!Number.isInteger(x)||!Number.isInteger(z)||x<0||x>2047||z<0||z>2047)continue;
    const target=((z>>2)*512+(x>>2))*4+(z&3);
    const strength=vertices[i+3]<6.6?1:vertices[i+3]<14?2:3;
    pixels[target]|=strength<<(2*(x&3));
 }
 return {pixels,width:512,height:512};
};

// Alpha-tested sprays carry foliage value, wood coverage and blossom
// coverage. Directions come from each limb, independent of the viewer.
const vertex=`layout(location=0) in vec3 base;
layout(location=1) in vec3 tree;
layout(location=2) in vec3 pos;
layout(location=3) in vec3 normal;
layout(location=4) in vec4 sampleInfo;
uniform float forestRadius,brushRadius;
out vec3 world;
out vec3 tint;
out vec3 axis;
out vec2 leaf;
out vec4 info;
flat out vec4 amount;
${W.treeColour}
void main(){
 int k=int(tree.y),tile=int(sampleInfo.z);
 float r=tree.z,phi=r*83.131+base.z*.347;
 mat2 rotation=mat2(cos(phi),-sin(phi),sin(phi),cos(phi));
 vec3 p=pos;
 p.xz=rotation*p.xz*(.859+.271*fract(r*41.));
 if(k==3){
    p.xz+=vec2(cos(phi*.57),sin(phi*.57))*(.186*(r-.5))*smoothstep(.01,.778,p.y);
    if(tile==-2)p.y+=.008*sin(clock*1.411+base.x+pos.x*18.2)*sampleInfo.y;
 }
 p.xz+=vec2(.021*cos(phi),.048*sin(phi*.4))*p.y*p.y;
 axis=normal;axis.xz=rotation*axis.xz;
 float sunlit=sunMask(coords(base),textureLod(surfaceTex,coords(base),1.).b);
 float height=p.y;
 float sway=sin(clock*1.08+base.x*.11+base.z*.328)+.56*sin(clock*1.437+base.x*.493);
 p.xz+=vec2(.0087,-.0053)*sway*height*height;
 if(tile>=0)p.xz+=vec2(-.0057,.0041)*sin(2.*clock+phi+dot(p,vec3(23.,11.,16.)))*sampleInfo.y*sampleInfo.y;
 world=base+p*tree.x;
 gl_Position=projectPoint(world);
 leaf=sampleInfo.xy;
 if(tile>=0){
    vec2 uv=vec2(sampleInfo.x,tile==7?sampleInfo.y:1.-sampleInfo.y);
    leaf=(vec2(tile%4,tile/4)+mix(vec2(.011),vec2(.989),uv))*.25;
 }else if(tile==-1)leaf.y*=tree.x;
 tint=treeColour(k,r,base);
 vec3 norm=normalize(vec3(p.x,p.y-(k==0?.548:.62),p.z)+.001);
 float value=dot(norm,sun)*.444+.594;
 float shell=clamp(1.527*length(p.xz)+.53*max(.0,p.y-.457),.07,.878);
 info=vec4(height,sunlit,value,sampleInfo.w*(.623+shell*.601));
 if(tile==-1)info.w=sampleInfo.w;
 // Use a complementary screen door per specimen. Adjacent crowns no
 // longer reveal the same pattern of ground through the whole forest.
 float phase=fract(r*19.19+dot(base.xz,vec2(.143,.173)));
 float away=smoothstep(.624,.887,distance(eye,base)/forestRadius-.113*phase);
 // Use one coverage value for the whole specimen. A branch should
 // never span the screen when orbiting inside its tree's crown.
 if(brushRadius>0.){
    vec3 q=eye-base;
    q.y-=clamp(q.y,tree.x*.296,tree.x*.819);
    float edge=tree.x*.295*smoothstep(0.,1.1,brushRadius)+brushRadius*.49;
    away=max(away,1.-smoothstep(edge*.688,edge*1.22,length(q)));
 }
 amount=vec4(away,float(tile),phase,k==3?-1.:float(k==2));
 if(away>=1.)gl_Position=vec4(2.,2.,2.,1.);
}`;
const fragment=`in vec3 world;
in vec3 tint;
in vec3 axis;
in vec2 leaf;
in vec4 info;
flat in vec4 amount;
uniform float brushRadius;
out vec4 result;
void main(){
 // Limit the footprint of an edge-on spray to its own atlas cell.
 // Sample before applying the screen door so derivatives stay local.
 vec4 foliage=vec4(1.);
 if(amount.y>=0.){
    vec2 dx=clamp(dFdx(leaf)*.75,vec2(-.03),vec2(.03));
    vec2 dy=clamp(dFdy(leaf)*.75,vec2(-.03),vec2(.03));
    foliage=textureGrad(botanyTex,leaf,dx,dy);
    vec3 axis=cross(dFdx(world),dFdy(world));
    float open=abs(dot(normalize(axis),normalize(eye-world)));
    float edgeOn=1.-smoothstep(.007,.329,open);
    if(foliage.a<.344+.376*edgeOn*edgeOn)discard;
 }
 // A low bough can extend beyond the faded envelope of its trunk.
 // Thin only the part beside the eye on a free orbit. Test against
 // real distance, including in the corners of tall phone screens.
 float clear=amount.x;
 if(brushRadius>0.){
    vec3 offset=eye-world;
    float gap=min(brushRadius,clamp(.343*brushRadius,1.13,2.61));
    float t=dot(offset,offset)/(gap*gap);
    clear=max(clear,1.-smoothstep(1.,3.11,t));
 }
 if(clear>0.){
    float jitter=fract(dot(floor(gl_FragCoord.xy*.25),vec2(.414,.683)));
    float d=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583)))+amount.z+.702*jitter);
    if(clear>d)discard;
 }
 float sh=(.145+.855*info.y)*mix(.367,1.,occlusion(world,.798));
 vec3 n=normalize(axis);
 if(amount.y< -1.5){
    // Thin leaf blades transmit sunlight through the lower face.
    float age=leaf.x;
    float dry=smoothstep(.727,1.,age)*(.368+.632*leaf.y);
    vec3 blade=mix(tint*vec3(.837,.978,.842),vec3(.513,.354,.176),dry);
    float direct=abs(dot(n,sun));
    float through=pow(max(0.,dot(normalize(world-eye),sun)),4.73);
    vec3 skylight=vec3(.439,.513,.537)*(.84+.189*abs(n.y));
    vec3 d=warmSun*(.467+direct*1.159+through*.864);
    float glint=pow(max(0.,dot(n,normalize(sun+normalize(eye-world)))),19.);
    vec3 color=blade*(skylight+d*sh)*info.w+warmSun*sh*glint*.097;
    result=vec4(haze(color,world),1.);return;
 }
 if(amount.y<0.){
    bool trunk=info.w>0.;
    vec2 uv=trunk?leaf*vec2(2.,.117):vec2(world.x+world.z*.477,world.y*.15);
    vec3 groove=texture(wallTex,uv).rgb;
    float fine=groove.r;
    float bark=texture(soilTex,uv*vec2(3.,1.47)+.074*fine).g;
    float root=1.-smoothstep(.021,.187,info.x);
    vec3 c=vec3(.309,.212,.139)*(.489+.731*bark+.348*fine);
    if(trunk){
       // Vertical fissures, worn ridges and cool damp wood at ground level.
       float crack=smoothstep(.191,.578,.486*bark+.429*groove.b);
       vec3 tangent=vec3(n.z,0.,-n.x);
       n=normalize(n+tangent*(groove.g-.517)*.783);
       c*=info.w*(.649+.679*crack);
       c=mix(c,vec3(.163,.193,.087),root*smoothstep(.38,.713,bark)*.74);
    }
    if(amount.w<-.5){
       float lines=world.y*4.742+fine*.391+bark*.207+world.z*.361+world.x*.476;
       float band=abs(fract(lines+.197*sin(1.277*world.y+world.x*.832))-.5);
       float scar=(1.-smoothstep(.017,.155,band))*(1.-smoothstep(.16,.83,fwidth(lines)));
       vec3 husk=mix(vec3(.462,.413,.329),vec3(.193,.144,.084),.378*scar+.472*root+.117*fine);
       c=husk*(.592+.618*fine+.377*bark);
    }
    c*=(vec3(.517,.591,.693)+warmSun*sh*max(0.,dot(n,sun))*1.416)*(.994-.237*root);
    result=vec4(haze(c,world),1.);return;
 }
 // The colour channels are coverage-weighted. Blue isolates petals,
 // green separates leaves from the small wood within the same spray.
 vec3 l=clamp(foliage.rgb/foliage.a,0.,1.);
 vec3 pigment=mix(tint,vec3(.372,.346,.205),amount.w*.862*(1.-l.b));
 vec3 albedo=mix(vec3(.261,.184,.115),pigment,l.g);
 float density=smoothstep(.109,.881,info.x);
 float value=mix(info.z,abs(dot(n,sun)),.237)*info.w;
 float full=smoothstep(.31,.84,foliage.a);
 float trans=pow(max(0.,dot(normalize(world-eye),sun)),3.512);
 float thin=smoothstep(.42,.82,l.r)*l.g;
 float shelter=smoothstep(.228,.983,info.w);
 vec3 sky=vec3(.548,.647,.736)*(.668+.383*density)*(.668+.544*l.r)*(.721+.319*shelter);
 vec3 direct=warmSun*value*(.146+2.693*l.r*l.r);
 vec3 c=albedo*(sky+direct*sh)*(.763+.347*l.r);
 // Backlight passes through the broad part of the leaf. Suppress
 // the hot fringe that an amplified, partly covered texel can create.
 c+=sh*thin*value*warmSun*(pigment*(.157+.844*trans)+vec3(.095,.073,.034)*(.16+trans));
 c*=.843+.157*full;
 result=vec4(haze(c,world),1.);
}`;
W.register('grove',vertex,fragment);
})();
