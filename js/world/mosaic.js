'use strict';
(() => {
const W=EV.world;
// Shared indexed meshes for repeated architecture. Each placement stores
// only its position, orientation, scale and weathering tint.
function repeats(mesh,bounds,key='inlay'){
 const base=mesh.finish(),placements=[];
 function add(x,y,z,yaw=0,scale=1,brightness=1){
    placements.push(x,y,z,Math.cos(yaw),Math.sin(yaw),scale,brightness);
 }
 function finish(){
   return {key,layout:[3,4],vertices:new Float32Array(placements),...(mesh.pinnate?{pinnate:true}:{}),
     instances:placements.length/7,indices:base.indices,shape:base.vertices,shapeLayout:base.layout,bounds};
 }
 return {add,finish};
}
// Repeated carvings reach the main camera and the reflected camera at
// very different projected sizes. Preserve all material boundaries and
// the original normals. Vertices that meet in the original model must
// land on the same grid point, including across a colour seam.
function outline(shape,indices,pitch,distance){
 const places=new Int32Array(shape.length/10).fill(-1);
 const xyz=new Int32Array(places.length*3);
 for(let i=0,j=0;i<shape.length;i+=10){
    xyz[j++]=Math.round(shape[i]/pitch);
    xyz[j++]=Math.round(shape[i+1]/pitch);
    xyz[j++]=Math.round(shape[i+2]/pitch);
 }
 // Compare exact integer cross products. Do not leave zero-area
 // fragments in the buffer, even on diagonal or sloping roof faces.
 const faces=new Uint32Array(indices.length);
 let count=0,size=0;
 for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
    const u=xyz[b]-xyz[a],v=xyz[b+1]-xyz[a+1],w=xyz[b+2]-xyz[a+2];
    const x=xyz[c]-xyz[a],y=xyz[c+1]-xyz[a+1],z=xyz[c+2]-xyz[a+2];
    if(u*y===v*x&&u*z===w*x&&v*z===w*y)continue;
    for(let k=i;k<i+3;k++){
       const p=indices[k];
       if(places[p]<0)places[p]=size++;
       faces[count++]=places[p];
    }
 }
 if(!count)return null;
 const vertices=new Float32Array(size*10);
 for(let i=0;i<places.length;i++){
    if(places[i]<0)continue;
    const j=10*places[i];
    for(let k=0;k<3;k++)vertices[j+k]=xyz[i*3+k]*pitch;
    for(let k=3;k<10;k++)vertices[j+k]=shape[i*10+k];
 }
 const compact=size<=65535?new Uint16Array(faces.subarray(0,count)):faces.slice(0,count);
 return {shape:vertices,indices:compact,distance};
}
W.distantCarvings=m=>{
 if(m.key!=='inlay'||!m.shape||!m.indices||m.detailLevels||m.animate||
    m.feature==='sample'||m.drawSpan||m.instances*m.indices.length<43800)return m;
 let lo=Infinity,hi=-Infinity;
 for(let i=1;i<m.shape.length;i+=10){
    lo=Math.min(lo,m.shape[i]);hi=Math.max(hi,m.shape[i]);
 }
 const detailLevels=[];
 let last=m.indices.length;
 // Bound the maximum motion of a vertex at the transition. On a
 // 1440 px long edge it is less than a third of a pixel. The smaller
 // mirror pass uses the very same levels at shorter distances.
 for(const [pitch,distance] of [[.091,207],[.282,634],[.619,1390]]){
    const v=outline(m.shape,m.indices,pitch,distance);
    if(!v||v.indices.length>last*.78)continue;
    detailLevels.push(v);
    last=v.indices.length;
 }
 return detailLevels.length?{...m,centerY:(lo+hi)*.5,detailLevels}:m;
};
// The pads and flowers ride the rendered lake triangle at the point
// of attachment. A passing crest pitches each head as a whole. Let the
// submerged portion of the stem bend while the roots remain planted.
const floatGarden=`
float gardenCrest(vec2 at){
 return waveMask(at)*(entryWave(length(entryOffset(at))).x+patter(at).x);
}
// Match the strip diagonal and spacing in entryTile. Evaluating only
// the analytic wave at the stem misses the lip on a coarse grid.
vec3 gardenWave(vec2 anchor){
 float scale=wetStep>6.?6.:8.;
 vec2 uv=anchor*scale;
 vec2 at=floor(uv)/scale;
 uv=fract(uv);
 float stepSize=1./scale;
 if(uv.x+uv.y>1.){
    at+=stepSize;
    uv=1.-uv;
    stepSize=-stepSize;
 }
 float a=gardenCrest(at);
 vec2 diff=vec2(gardenCrest(at+vec2(stepSize,0.)),gardenCrest(at+vec2(0.,stepSize)))-a;
 return vec3(a+dot(diff,uv),diff/stepSize);
}
void floatLily(inout vec3 p,inout vec3 n,float kind,vec2 anchor){
 if(kind<38.5||kind>41.5||p.y<61.8||p.y>65.1||abs(p.x-649.)>70.||abs(p.z-145.)>70.)return;
 float support=smoothstep(61.8,63.91,p.y);
 float level=rimSwell(anchor,false);
 if(entryExtent>0.&&abs(entryPoint.y-64.)<.72&&distance(anchor,entryPoint.xz)<entryExtent){
    vec3 wave=gardenWave(anchor);
    level+=wave.x;
    if(kind<40.5){
       // The leaf spans a range of surface slopes. Limit its tilt
       // where the water curls over the lip of the impact.
       vec2 grade=wave.yz;
       grade*=.53*inversesqrt(1.+8.*dot(grade,grade));
       vec3 arm=p-vec3(anchor.x,64.,anchor.y);
       p+=vec3(-(arm.y*grade.x),dot(arm.xz,grade),-(arm.y*grade.y));
       n=normalize(n+vec3(-n.y*grade.x,dot(n.xz,grade),-n.y*grade.y));
    }
 }
 p.y+=level*support;
}
`;
const vertex=floatGarden+W.wind+`layout(location=0) in vec3 origin;
layout(location=1) in vec4 transform;
layout(location=2) in vec3 position;
layout(location=3) in vec3 normal;
layout(location=4) in vec4 surface;
out vec3 world,N;
out vec4 pigment;
out vec3 model;
flat out float handoff;
void main(){
 handoff=0.;
 vec2 cs=transform.xy;
 mat2 rotation=mat2(cs.x,-cs.y,cs.y,cs.x);
 model=position;
 world=position;
 world.xz=rotation*position.xz;
 world=origin+world*transform.z;
 if(surface.w==41.&&(abs(origin.x-649.)<56.&&abs(origin.z-145.)<56.||origin.x< -827.||origin.x>944.&&origin.z< -63.)){
    float bend=smoothstep(.09,1.42,position.y);
    float drift=dot(origin.xz,vec2(.681,.743))+.741*clock;
    world.xz+=bend*(.08*sin(drift)+.043*sin(1.739*drift+position.y))*vec2(.861,-.51);
 }
 N=normal;N.xz=rotation*N.xz;
 floatLily(world,N,surface.w,origin.xz);
 pigment=vec4(surface.rgb*transform.w,surface.w);
 // Negative blue encodes the age and flexibility of a folded rush.
 // Rotate about its root. The heavier flower shares the stem's phase.
 if(surface.w==41.&&surface.b<0.){
    float age=fract(-surface.b);
    float tip=max(0.,position.y),weight=min(tip,1.);
    float lag=.107+.137*transform.z+.15*tip;
    vec3 air=valleyWind(origin,lag);
    float phi=clock*(2.621+.971*age)+age*15.731+dot(origin.xz,vec2(.724,-1.329));
    vec2 rustle=vec2(sin(phi),cos(.833*phi))*air.z;
    vec2 sway=(.169*air.xy+(.027+.031*age)*rustle)*weight;
    if(surface.b< -3.)sway*=.761;
    vec3 axis=vec3(sway.y,0.,-sway.x);
    vec3 p=world-origin,arc=cross(axis,p);
    world+=arc+.5*cross(axis,arc);
    N=normalize(N+cross(axis,N));
    pigment=surface;
    model=vec3(transform.w,cs.x,position.y);
 }
 bool blade=surface.w>=109.&&surface.w<110.;
 if(blade||surface.w==107.||surface.w==108.){
    bool frond=blade||surface.w==107.;
    float tint=transform.w;
    if(tint<0.){
       float tag=-tint;
       tint=mod(floor(tag),2048.)/1024.;
       float portion=clamp((fract(tag)-.105)/.79,0.,1.);
       handoff=(tag>=2048.?-1.:1.)*(portion+1.);
       pigment.rgb=surface.rgb*tint;
    }
    if(blade){
       float age=(surface.w-109.)/.857;
       model=vec3(surface.xy,age);
       vec3 tone=mix(vec3(.202,.354,.118),vec3(.368,.479,.136),.5+.5*sin(3.7*cs.x+position.z*.412));
       pigment=vec4(tone*surface.z*tint,109.);
    }
    float h=frond?1.:clamp(position.y/12.734,0.,1.);
    vec2 swing=leaderShift(origin,12.734*transform.z,abs(cs.x),3);
    world.xz+=swing*(h*h*12.734*transform.z);
    if(frond){
       vec2 extent=rotation*(position.xz-vec2(.666,.7));
       vec3 air=valleyWind(world,.273+.087*length(extent));
       float lift=sin(2.197*clock-dot(world.xz,vec2(.301,-.192))+.67*world.y);
       float turn=sin(5.36*clock+world.y*1.98-dot(world.xz,vec2(1.57,-.59)));
       float hinge=min(1.,.0234*dot(extent,extent));
       float dip=.198*lift*air.z-.041*dot(extent,air.xy);
       world.xz+=.242*air.xy*hinge*transform.z;
       world.y+=(dip+.083*turn*air.z)*hinge*transform.z;
       N.xz+=vec2(.81,-.59)*(.244*turn*air.z+.122*lift)*hinge;
       if(blade){
          float oscillation=sin(4.363*clock+.63*position.y-dot(position.xz,vec2(.761,.47))-.951*surface.y);
          float fan=(.47+.53*hinge)*surface.y*surface.y*air.z*oscillation;
          world+=vec3(.039,.064,-.034)*fan*transform.z;
          N+=vec3(.23,-.21,.26)*fan;
       }
    }else N.y-=2.*h*dot(swing,N.xz);
 }
 gl_Position=projectPoint(world);
}`;
const single=floatGarden+`layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 surface;
out vec3 world,N;
out vec4 pigment;
out vec3 model;
flat out float handoff;
void main(){
 handoff=0.;
 model=world=position;
 N=normal;
 floatLily(world,N,surface.w,position.xz);
 pigment=surface;
 gl_Position=projectPoint(world);
}`;
const fragment=W.shoji+`in vec3 world,N,model;
flat in float handoff;
in vec4 pigment;
out vec4 result;
float randomTile(vec2 v){
 vec3 p=fract(vec3(v.xyx)*vec3(.1031,.103,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float rosette(vec2 st){
 vec2 uv=abs(st);
 vec2 q=vec2(max(uv.x,uv.y),.7071*(uv.x+uv.y));
 return min(q.x,q.y);
}
float chain(vec2 st){
 vec2 p=abs(fract(st)-.5);
 float inner=abs(rosette(p)-.224),outer=abs(rosette(p)-.358);
 vec2 q=abs(fract(st+.5)-.5);
 return min(min(inner,outer),abs(rosette(q)-.219));
}
vec3 tesserae(vec2 st,vec3 base){
 float r=rosette(fract(st)-.5);
 float corner=rosette(fract(st+.5)-.5);
 vec3 glaze=mix(vec3(.043,.201,.246),vec3(.107,.236,.431),randomTile(floor(st)));
 vec3 mosaic=mix(base,glaze,1.-smoothstep(.21,.239,r));
 mosaic=mix(mosaic,glaze*1.296,1.-smoothstep(.19,.213,corner));
 mosaic=mix(mosaic,vec3(.834,.574,.268),1.-smoothstep(.016,.057,chain(st)));
 return mosaic;
}
float relief(vec2 st){
 float trace=chain(st);
 return smoothstep(.027,.056,trace)*(1.-smoothstep(.068,.172,trace));
}
// Project the west-facing window openings along the sun direction.
// The mottling is evaluated at the opening, independent of the viewer.
float windowRay(vec3 room,vec2 side){
 float facing=dot(sun.xz,side);
 if(facing<=0.)return 0.;
 vec2 across=vec2(-side.y,side.x);
 vec3 hit=room+sun*(16.263-dot(side,room.xz))/facing;
 float u=dot(across,hit.xz);
 if(abs(u)>6.09)return 0.;
 vec2 slot=vec2(mod(u+2.032,4.064)-2.032,hit.y);
 float dist=length(vec2(slot.x,max(0.,slot.y-8.065)*.782));
 float shape=(1.-smoothstep(1.053,1.25,dist))*smoothstep(4.217,4.549,hit.y);
 float pane=.303+.697*smoothstep(.014,.082,chain(slot*1.538));
 return shape*pane*facing;
}
float sanctuary(vec3 p){
 float edge=max(max(abs(p.x),abs(p.z)),.7071*dot(abs(p.xz),vec2(1.)));
 return (1.-smoothstep(15.412,17.469,edge))*(1.-smoothstep(23.6,26.8,p.y));
}
// The island temple. Work in metres above the upper landing. Five stone
// finishes share the same mineral deposits, as do the cut faces of a block.
vec3 templeSurface(int kind,vec3 c,vec3 n,vec3 v,float vis,float direct,float d){
 vec3 p=world-vec3(1190.,32.14,1410.);
 vec3 q=abs(n);
 vec2 vertical=vec2(q.x>q.z?-p.z:p.x,p.y);
 vec2 uv=q.y>.707?p.xz:vertical;
 vec2 veins=p.xz+vec2(.469,-.735)*p.y;
 float wash=texture(soilTex,veins*vec2(.072,.041)).r;
 float layer=texture(rockTex,veins*vec2(.167,.352)+wash*.063).g;
 float stain=texture(wallTex,veins*vec2(.14,.048)).g;
 vec3 detail=texture(stoneNormalTex,uv*.527).rgb-.5;
 float grit=texture(soilTex,uv*.932).r;
 float crosslight=clamp(.571+.293*n.y,0.,1.);
 float crisp=1.-smoothstep(.091,.527,length(fwidth(uv)));
 float low=1.-smoothstep(.18,4.1,p.y);
 float spec=.026,gloss=29.,shade=1.;
 float side=abs(p.x),face=abs(p.z+1.8);
 float shelter=(1.-smoothstep(19.65,25.314,abs(p.z)))*(1.-smoothstep(26.5,31.102,side));
 float underneath=1.-smoothstep(17.817,18.625,p.y);
 float limestone=.729+.241*layer+.138*wash+.139*stain+.047*grit;
 float iron=smoothstep(.537,.746,.542*layer+.49*wash+.084*stain);
 float salt=1.-smoothstep(.002,.073,abs(.562-.731*layer-.317*wash));
 float streak=texture(soilTex,vec2(p.x+p.z,p.y)*vec2(.168,.016)).g;
 float age=clamp(1.18*streak+.527*wash+.21*low-.124,0.,1.);
 bool metal=kind==74||kind==78;
 if(kind<=73||kind==79){
    c*=limestone;
    c*=mix(vec3(.901,.952,1.028),vec3(1.063,.994,.931),iron);
    c*=.923+.084*age+.061*salt;
    // Dark deposits collect against the ground and inside the carved flutes.
    c*=1.-.124*low-.041*smoothstep(.51,.713,streak);
    n=normalize(n+(detail-n*dot(detail,n))*(.314+.31*crisp));
    if(kind==71){
       // Beds between drums run around the shaft. In the distance the
       // arrises retain a darker core after the smaller grooves disappear.
       float h=model.y-1.375;
       bool front=abs(p.z)>17.9;
       vec2 axis=front?model.xz:vec2(model.z,-model.x);
       vec3 radial=normalize(vec3(axis.x,.016,axis.y));
       float carved=1.-smoothstep(.044,.32,length(fwidth(world)));
       n=normalize(mix(radial,n,carved));
       float shaft=front?floor(p.x/8.02)+sign(p.z)*8.:floor(p.z/7.166+.5)+sign(p.x)*18.;
       float bed=abs(fract(h*.5946+.012)-.5);
       float join=smoothstep(.468,.5,bed);
       float overhang=1.-smoothstep(11.137,12.077,h);
       float angle=atan(model.x,model.z);
       float flute=.5+.5*cos(angle*24.);
       c*=.849+.142*flute*carved+.047*randomTile(vec2(floor(h*.5946+.012),shaft));
       c*=1.-.216*join*crisp;
       shade*=.733+.267*overhang;
       shade*=.779+.221*smoothstep(.0,.348,h);
    }else if(kind==72||kind==73){
       vec2 st=uv/(kind==72?vec2(2.613,.913):vec2(1.534,.889));
       float row=floor(st.y);
       st.x+=.5*mod(row,2.)+.245*randomTile(vec2(row,13.031));
       vec2 block=floor(st);
       float variation=randomTile(block+47.3);
       vec2 edge=.5-abs(fract(st)-.5);
       vec2 bevel=vec2(.021,.045)+min(vec2(.052),.47*fwidth(st))+.013*(grit-.472);
       vec2 line=1.-smoothstep(vec2(.004),bevel,edge);
       float joint=max(line.x,line.y);
       float weather=variation+.137*salt;
       c*=vec3(.859,.884,.896)+weather*vec3(.237,.187,.155);
       c*=1.-joint*crisp*(kind==72?.319:.274);
       vec2 grad=sign(fract(st)-.5)*line*crisp;
       n=normalize(n+.214*(q.y>.707?vec3(grad.x,0.,grad.y):q.x>q.z?vec3(0.,grad.y,-grad.x):vec3(grad,0.)));
       if(kind==73&&abs(p.z)<26.39&&side<33.41){
          // Follow the actual corner, flank and porch plinths. Keep
          // the contact footprint square until it clears each pedestal.
          float a=abs(mod(p.x,8.02)-4.01);
          float b=abs(mod(p.z+3.583,7.166)-3.583);
          float frontBase=max(a,abs(abs(p.z)-21.491));
          float sideBase=max(b,abs(side-28.072));
          float base=min(frontBase,sideBase);
          float wall=max(side-21.11,face-12.87);
          shade*=.52+.48*smoothstep(1.607,2.623,base);
          shade*=.54+.46*smoothstep(-.1,2.139,wall);
          float tread=max((side-30.605)/.2505,(abs(p.z)-23.523)/.254);
          float riser=1.-smoothstep(.04,.741,fract(tread+.032));
          shade*=1.-.172*riser*step(.0,tread)*crisp;
       }
    }
 }else if(metal){
    vec3 verdigris=vec3(.143,.266,.242);
    float patina=smoothstep(.423,.72,.551*wash+.43*layer+.248*detail.g+.087*stain);
    c=mix(c,verdigris,(kind==78?.141:.733)*patina);
    c*=.832+.247*layer+.136*grit;
    vec3 reflected=reflect(-v,n);
    c*=mix(vec3(.563,.458,.356),vec3(1.033,1.078,1.129),smoothstep(-.39,.619,reflected.y));
    c+=vec3(.076,.059,.036)*pow(max(0.,1.-abs(dot(n,v))),3.);
    spec=(kind==78?.679:.326)*(1.-.611*patina);
    gloss=kind==78?42.:23.;
 }else if(kind==75){
    c*=.621+.398*layer+.33*wash+.228*stain;
    c=mix(c,vec3(.153,.35,.344),.47*iron);
    spec=.163;
 }else if(kind==76){
    // Salt leaching and smoky firing vary from pantile to pantile.
    vec2 tile=vec2(p.z/1.011+.5,side*.97);
    float fired=randomTile(floor(tile));
    float grain=texture(soilTex,vec2(tile.x,tile.y*.49)).g;
    c*=vec3(.729,.691,.661)+.43*fired+.36*grain;
    c*=1.-.256*(1.-smoothstep(.0,.12,fract(tile.y)))*crisp;
    c=mix(c,vec3(.536,.477,.385),.138*salt);
    spec=.032;
 }else if(kind==77){
    float beam=mod(p.x+.221,.478);
    float wood=texture(wallTex,vec2(p.x,p.y)*vec2(.694,.052)+stain*.017).r;
    float ring=sin(139.1*p.x+wood*9.123+wash*24.);
    c*=.577+wood*.863+.066*ring*crisp+.219*grit;
    c*=1.-.378*(1.-smoothstep(.0,.028,beam))*crisp;
    spec=.122;
 }
 float soffit=1.-smoothstep(.0,1.65,abs(p.y-18.01));
 float heel=1.-smoothstep(.002,.64,abs(p.y));
 shade*=1.-underneath*shelter*(.139+.097*soffit);
 shade*=1.-.213*heel*(1.-q.y);
 shade*=1.-.236*soffit*underneath*(1.-.48*q.y);
 shade*=.855+.145*vis;
 if(kind==79)shade*=.791;
 float incidence=max(0.,dot(n,sun));
 float l=clamp(dot(n,sun+v)/max(.001,length(sun+v)),0.,1.);
 vec3 hemi=mix(vec3(.503,.452,.388),vec3(.531,.593,.683),crosslight);
 vec3 bounced=vec3(.13,.085,.043)*(.76-.379*n.y)*(.583+.417*vis);
 // Reflected light from the paving catches the cedar panels and coffers.
 bounced+=vec3(.119,.096,.074)*shelter*underneath*(1.-.66*direct);
 if(kind==73)bounced+=vec3(.069,.062,.051);
 vec3 skyLight=hemi*hemi+warmSun*warmSun*(1.198*direct*incidence);
 vec3 col=c*(sqrt(skyLight)+bounced)*shade;
 col+=warmSun*pow(l,gloss)*spec*direct;
 // Light the chamber from its open portals and real banks of lamps.
 // Axes are folded about the east and north walls for the paired lamps.
 if(side<20.29&&face<11.95&&p.y>-.016&&p.y<16.174){
    vec3 hall=vec3(p.x,p.y,p.z+1.802);
    vec3 folded=vec3(side,p.y,face);
    vec3 lamp=folded-vec3(14.517,3.844,4.23);
    vec3 votive=folded-vec3(14.787,2.053,1.831);
    vec3 star=folded-vec3(16.03,5.391,0.);
    vec3 pendant=hall-vec3(0.,7.041,0.);
    float oil=1.736/(1.714+dot(lamp,lamp))+.834/(1.07+dot(votive,votive));
    float glow=5.54/(7.21+dot(star,star))+11.34/(11.37+dot(pendant,pendant));
    float threshold=(1.-smoothstep(3.,8.71,side))*smoothstep(1.6,11.76,face);
    float high=smoothstep(10.,18.1,side)*smoothstep(5.34,12.54,p.y);
    float cool=.251*threshold+.147*high;
    float rim=1.-smoothstep(9.19,15.21,p.y);
    vec3 warm=vec3(1.,.628,.321);
    col*=vec3(.871,.906,.981)*(.721+.279*rim);
    col+=c*(warm*(.417*glow+.504*oil)+vec3(.833,.912,1.)*cool);
    col+=warm*(.061*oil+.027*glow);
    if(metal){
       vec3 lightDir=-pendant*inversesqrt(max(.001,dot(pendant,pendant)));
       vec3 r=reflect(-v,n);
       float shine=pow(max(0.,dot(lightDir,r)),22.);
       col+=vec3(1.,.817,.496)*(.413*shine+.097*rimFactor(n,v));
       col+=c*vec3(.229,.181,.113)*(.73+.27*rim);
    }
    // Soft contact at the dais and square column plinths.
    vec2 base=abs(folded.xz-vec2(13.921,8.68));
    float contact=1.-smoothstep(1.09,2.691,max(base.x,base.y));
    contact=max(contact,smoothstep(11.426,12.614,side)*(1.-smoothstep(5.764,7.127,face)));
    col*=1.-.416*contact*(1.-smoothstep(.061,.671,p.y));
 }

 // An unpolished face retains its grain in the low afternoon light.
 vec3 shoulder=max(vec3(.0),col-.531);
 col=min(col,vec3(.531))+.414*(1.-exp(-2.415*shoulder));
 return col*(1.-.093*smoothstep(105.,187.,d));
}
void main(){
 if(handoff!=0.){
    float sampleAt=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
    if((sampleAt<abs(handoff)-1.)==(handoff>0.))discard;
 }
 int kind=int(pigment.w+.5);
 vec3 v=normalize(eye-world);
 vec3 n=dot(N,N)>1e-10?normalize(N):vec3(0.,1.,0.);
 n=dot(n,v)<0.?-n:n;
 vec3 q=abs(n);
 vec2 uv=q.y>.617?world.xz:vec2(q.x>q.z?world.z:world.x,world.y);
 vec3 c=pigment.rgb;
 float occ=occlusion(world,.066);
 float direct=occ*mix(.416,1.,sunMask(coords(world),texture(surfaceTex,coords(world)).b));
 float d=distance(world,eye);
 if(kind==41&&pigment.b<0.){
    float age=fract(-pigment.b),t=clamp(pigment.y,0.,1.);
    bool head=pigment.b< -3.&&pigment.r>0.;
    float u=pigment.x;
    float seed=clamp(.496+.318*model.y+.261*age,0.,1.);
    vec3 fresh=mix(vec3(.146,.247,.043),vec3(.469,.517,.084),seed);
    float cut=smoothstep(.42,1.,t)*smoothstep(.69,1.,age);
    float pale=smoothstep(.61,.979,abs(u))+.711*(1.-smoothstep(0.,.113,abs(u)));
    float furrow=sin(26.17*u+age*77.3+t*.771);
    float ridges=1.-smoothstep(.08,.256,fwidth(u));
    vec3 albedo=mix(fresh,vec3(.689,.468,.138),cut);
    albedo*=model.x*(.796+.198*t+.116*pale+.053*furrow*ridges);
    if(head)albedo=vec3(.397,.193,.068)*(.816+.312*model.x);
    vec3 fill=albedo*vec3(.542,.612,.754);
    float tissue=head?.092:.523;
    float through=pow(max(0.,dot(-v,sun)),2.7);
    vec3 transmitted=warmSun*albedo*vec3(1.221,1.207,.57)*tissue;
    transmitted*=.346*abs(dot(n,sun))+through*(.891+.19*pale);
    vec3 sunlight=albedo*warmSun*(.368+.833*max(.0,dot(sun,n)));
    float spec=pow(max(0.,dot(n,normalize(sun+v))),31.);
    vec3 color=fill+(sunlight+transmitted+.173*warmSun*spec)*direct;
    color*=.528+.533*smoothstep(.0,.597,model.z);
    result=vec4(haze(color,world),1.);return;
 }
 if(kind==107||kind==109){
    // Thin waxed leaflets transmit a warm green edge against the sun.
    float u=model.x,t=model.y;
    if(kind==109){
       float wear=smoothstep(.629,1.,model.z);
       float edge=1.-smoothstep(.016,.091+fwidth(u),abs(u));
       float ribs=cos(27.16*u+.827*sin(5.247*t));
       float split=smoothstep(.13,.82,t);
       float dapples=texture(soilTex,world.xz*.994+world.y*.371).g;
       float dry=clamp(wear*(.387+.826*t)+.426*smoothstep(.56,.93,dapples)*split,0.,1.);
       vec3 old=vec3(.589,.363,.125)*(.563+.598*dapples);
       c=mix(c,old,dry);
       c*=.828+.36*dapples+.361*edge+.056*ribs*(1.-smoothstep(.061,.256,fwidth(u)));
       n=normalize(n+u*vec3(.133,-.127,.099));
    }
    float through=pow(max(0.,dot(-v,sun)),3.33);
    float sunward=dot(n,sun);
    vec3 sky=vec3(.541,.633,.698)*(.773+.227*abs(n.y));
    float scatter=max(0.,sunward)+(.536+.591*through)*max(0.,-sunward);
    vec3 key=warmSun*(.237+1.264*scatter+.561*through);
    float rim=pow(max(0.,dot(n,normalize(sun+v))),21.);
    vec3 color=c*(sky+key*direct)+warmSun*direct*(.157*rim+.027*through);
    result=vec4(haze(color,world),1.);return;
 }
 if(kind==108){
    vec2 p=vec2(dot(world.xz,vec2(.883,.472)),world.y);
    float r=texture(soilTex,p*vec2(2.716,.921)).g;
    vec3 rough=texture(stoneNormalTex,p*vec2(1.3,2.76)).rgb-.5;
    float ridge=smoothstep(.182,.617,r+.158*rough.g);
    c*=vec3(1.031,1.112,1.24)*(.626+.49*ridge+.281*r);
    n=normalize(n+.791*rough);
    c*=vec3(.627,.677,.731)+warmSun*direct*max(0.,dot(n,sun))*1.181;
    result=vec4(haze(c,world),1.);return;
 }
 if(kind>=70&&kind<=79){
    result=vec4(haze(templeSurface(kind,c,n,v,occ,direct,d),world),1.);
    return;
 }
 vec3 room=world-vec3(-790.,112.441,-97.375);
 float alcove=sanctuary(room);
 float grain=texture(rockTex,uv*.321).g-.575;
 float dust=texture(wallTex,uv*.116).r-.479;
 float grit=texture(soilTex,uv*.513).g-.473;
 vec3 grime=texture(stoneNormalTex,uv*.412).xyz-.5;
 float spec=.084,power=21.;
 float fade=1.-smoothstep(.15,.688,length(fwidth(uv)));
 c*=.931+.27*grain+.133*grit+.27*dust;
 if(kind==1){
    vec3 r=reflect(-v,n);
    c*=vec3(.929,.846,.812)*(.661+.814*sky(r));
    spec=1.276;
    power=42.;
 }else if(kind==3||kind==4||kind==12){
    vec2 st=uv*(kind==3?vec2(.684,1.556):kind==4?vec2(2.33,3.072):vec2(.765));
    if(kind!=12)st.x+=.5*mod(floor(st.y),2.);
    vec2 q=abs(fract(st)-.5);
    float line=smoothstep(.474,.499,max(q.x,q.y));
    c*=1.+(.113*randomTile(floor(st))-.046-.285*line)*fade;
    if(kind==12){
       float veins=texture(rockTex,uv*.111+grit*.024).r+grain*.372;
       c*=1.-.093*(1.-smoothstep(.008,.081,abs(veins-.58)));
       spec=.517;power=31.;
    }
 }else if(kind==5){
    c*=.664+.851*texture(soilTex,uv*vec2(.093,.823)).r;
 }else if(kind==6){
    vec2 st=uv*vec2(3.66,2.12);
    c*=1.-.361*fade*(1.-smoothstep(.009,.148,abs(fract(st.x)-.5)));
    spec=.226;
 }else if(kind==7){
    c*=.567+texture(grassTex,uv*.54).g*.931+grit*.36;
 }else if(kind==9){
    vec3 emissive=pigment.rgb*1.34;
    vec3 shrine=world-vec3(1251.742,70.178,186.844);
    if(abs(shrine.x)<6.1&&abs(shrine.z)<5.5&&abs(shrine.y-2.8)<4.5){
       float y=shrine.y;
       vec2 paper=vec2(abs(shrine.x)-4.941,y-2.18);
       float shade=smoothstep(.047,.923,abs(paper.y))*.186+.22*abs(paper.x);
       float ribs=1.-smoothstep(.039,.134,abs(fract(y*3.419)-.5));
       float flicker=sin(clock*3.375+paper.x)*cos(clock*5.69+shrine.y*.149);
       vec3 silk=vec3(1.,.894,.71)*(.041*grain+.092*dust+1.12+.038*flicker);
       if(y>3.7)shade=.214*smoothstep(.016,.732,abs(y-5.24));
       emissive=pigment.rgb*silk*max(.493,1.15-shade-ribs*.119);
    }
    result=vec4(lamplight(emissive,world,1.),1.);
    return;
 }else if(kind==10){
    vec2 st=uv*1.607;
    c=mix(vec3(.155,.354,.373)*(1.+grain*.62),tesserae(st,c),fade);
    spec=.482;
 }else if(kind==11){
    vec2 st=uv*1.366;
    float h=relief(st);
    c*=1.-.271*h*fade;
    float u=relief(st+vec2(.067,0.))-h;
    float w=relief(st+vec2(0.,.067))-h;
    n=normalize(n+.337*(q.x>q.z?vec3(0.,w,u):vec3(u,w,0.))*fade);
 }else if(kind==14){
    vec2 leaded=fract(uv*vec2(1.061,1.128));
    float strut=smoothstep(.421,.483,max(abs(leaded.x-.5),abs(leaded.y-.5)));
    float knot=chain(uv*.86);
    c*=.95+.56*randomTile(floor(uv))+.257*grain;
    c*=1.-fade*.68*strut;
    c=mix(c,vec3(.628,.412,.152),.31*fade*(1.-smoothstep(.019,.053,knot)));
    c=mix(c,sky(reflect(-v,n)),.143*max(n.y,0.)+.068);spec=.714;
    if(moonlit()){
       float bright=.772+.298*randomTile(floor(world.xz*.196));
       result=vec4(lamplight(c*2.17*bright,world,.859),1.);
       return;
    }
 }else if(kind==25){
    vec2 st=uv*vec2(.572,.073);
    st.x+=.081*texture(soilTex,uv*.253).r+.021*dust;
    float timber=texture(soilTex,st).r;
    float ring=sin(st.x*67.31+grain*.846);
    c*=.593+.693*timber+.059*ring*fade+.264*dust+.302*grain;
    spec=.187;power=51.;
 }else if(kind==27){
    n=normalize(n+grime*.082);
    vec3 r=reflect(-v,n);
    c*=.813+.246*grain+.192*dust;
    c*=vec3(.663,.462,.263)+.569*smoothstep(-.34,.31,r.y);
    spec=1.23;power=38.;
 }else if(kind==28){
    float stripe=.971+.048*grain+.068*grit;
    float center=1.-smoothstep(1.,16.,abs(world.z-169.));
    result=vec4(haze(c*stripe*(1.28+.105*center),world),1.);
    return;
 }else if(kind==29){
    float near=1.-smoothstep(.021,.126,length(fwidth(uv)));
    float weft=sin(uv.x*103.74+sin(uv.y*7.36)*.031)*(.67+.33*cos(uv.y*17.62));
    float joint=smoothstep(.357,.492,abs(fract(uv.y*4.56)-.5));
    c*=.98+.126*weft*near-.078*joint*fade+.221*grit;
    spec=.045;
 }else if(kind==34||kind==36){
    vec2 uv=world.xz*.784+world.y*vec2(.114,.466);
    float hue=texture(rockTex,uv).r+.67*grit;
    float lobes=sin((model.y+model.z*.421+.014*grit)*113.1+7.261*sin(model.x*17.11));
    float bumps=texture(soilTex,uv*2.21).r;
    float polyp=smoothstep(.611,.771,hue+.187*bumps);
    c*=.748+.496*hue+.247*grit;
    if(kind==36)c*=.62+.375*lobes+.296*bumps;
    c=mix(c,vec3(1.,.819,.59),polyp*.179);
    n=normalize(n+grime*.54);
    spec=.196;
 }else if(kind==32||kind==35){
    vec3 patina=texture(rockTex,uv*.218+grit*.016).rgb;
    float mineral=texture(soilTex,uv*.136).g;
    float lichen=smoothstep(.37,.641,.539*mineral+.624*patina.g+.191*dust-.092);
    c*=.75+.481*grain+.316*grit+.626*mineral;
    c=mix(c,c*vec3(.313,.471,.441),lichen*.63);
    n=normalize(n+.634*(grime-n*dot(n,grime)));
    if(kind==35)c*=.652+.657*patina.r;
    spec=.186;
 }else if(kind==45){
    float a=atan(model.x,model.z);
    float h=model.y;
    vec2 t=vec2(a*2.86478898,h*3.41+.427);
    float border=smoothstep(.672,.718,h)*(1.-smoothstep(1.338,1.371,h));
    float ribbon=1.-smoothstep(.019,.04,abs(abs(h-1.017)-.362));
    vec3 patina=texture(rockTex,uv*2.667).rgb;
    vec3 fired=mix(c,c*vec3(.823,.626,.34),.452*patina.g);
    vec3 paint=tesserae(t,vec3(.843,.762,.549));
    c=mix(fired,paint,border*(.93-.297*grain)*fade);
    c=mix(c,vec3(.174,.258,.22),ribbon*.914);
    c*=.79+patina*.32+.181*grit;
    c*=.52+.48*smoothstep(.015,.518,h);
    float streaks=sin(137.21*h+sin(13.*a)*.21);
    n=normalize(n+.062*grime+vec3(.0,streaks*.025,.0)*fade);
    spec=.228+.432*border;power=69.;
 }else if(kind==42){
    // World-space triplanar granite, moss and bright water-worn edges.
    vec3 w=pow(abs(n),vec3(3.41));
    w/=max(.0001,dot(w,vec3(1.)));
    vec3 stone=texture(rockTex,world.yz*.371).rgb*w.x
             +texture(rockTex,world.xz*.371).rgb*w.y
             +texture(rockTex,world.xy*.371).rgb*w.z;
    vec3 gritN=texture(stoneNormalTex,uv*.783).rgb-.5;
    vec3 m=texture(grassTex,uv*.451+stone.rb*.074).rgb;
    float debris=texture(soilTex,uv*1.51).g;
    if(world.x>884.&&world.x<1254.&&world.z> -174.&&world.z<417.){
       // Refresh wet mineral glints with the same sun and shadow
       // test as the trees. The coolest faces catch blue lake fill.
       vec3 grainN=normalize(n+(gritN-n*dot(n,gritN))*.824);
       vec2 seam=vec2(dot(world.xz,vec2(.327,-.264)),world.y+.136*world.z);
       vec3 veins=texture(wallTex,seam*.481+stone.rg*.125+(debris-.64)*.047).rgb;
       float stratum=.367*stone.g+.496*veins.r+.164*debris;
       float quartz=smoothstep(.613,.741,stratum);
       float cracks=1.-smoothstep(.233,.357,stratum);
       float lichen=smoothstep(.38,.867,m.g+.338*debris+.217*stone.r+.631*grit-.128);
       float water=world.y-64.+.063*gritN.x+.137*(debris-.5);
       float soaked=1.-smoothstep(.043,.19+.164*stone.g,water);
       vec3 stoneTint=c*(.456+stone*1.156)*(.718+.536*veins);
       stoneTint=mix(stoneTint,vec3(.756,.686,.589)*(.714+.48*stone),quartz*.48);
       stoneTint*=1.-.496*cracks;
       vec3 moss=mix(vec3(.113,.134,.043),vec3(.376,.401,.124),lichen);
       float upward=smoothstep(.081,.812,n.y+.481*grit+.437*(stone.b-.5));
       float colony=upward*smoothstep(.228,.597,lichen+.38*debris)*(1.-soaked);
       vec3 surface=mix(stoneTint,moss*(.716+.464*stone+.576*grit),colony*.917);
       surface*=mix(vec3(1.),vec3(.482,.567,.602),soaked);
       float grazing=pow(1.-clamp(dot(v,grainN),0.,1.),3.);
       float sparkle=clamp(dot(grainN,normalize(v+sun)),0.,1.);
       float sheen=pow(sparkle,mix(28.,87.,soaked))*(.112+.647*soaked+.116*quartz);
       vec3 glint=direct*warmSun*sheen*(1.-.748*colony);
       float ambient=.791+.282*n.y+.209*stone.g;
       // Soft sky at grazing incidence outlines damp caps even under
       // the cherry. A broken highlight falls away down the verticals.
       float skyline=smoothstep(-.092,.786,reflect(-v,grainN).y);
       float polish=(.301+.433*quartz+.267*debris)*(.734+.517*soaked-.269*colony);
       float caplight=smoothstep(.051,.893,n.y+grit+.182*gritN.x);
       vec3 illuminated=lightSurface(world,grainN,surface,direct,ambient);
       illuminated+=vec3(.082,.126,.152)*(.267+.517*soaked)*(.812-.576*n.y);
       illuminated+=vec3(.381,.431,.474)*polish*skyline*(.072+.782*grazing);
       illuminated+=caplight*vec3(.184,.217,.163)*(.362+.757*debris);
       illuminated*=.897+.146*veins+.143*stone;
       illuminated+=glint+vec3(.136,.166,.213)*grazing*(.223+.53*soaked);
       // A film above the water carries a sky reflection. Beneath
       // it, deposited silt makes the shelf converge on the lake bed.
       float submerged=smoothstep(.116,1.144,-water);
       if(submerged>.001){
          float shelfTop=smoothstep(.218,.814,n.y+gritN.y*.516);
          float fines=smoothstep(.116,.823,shelfTop*.857+.483*stone.g+.386*debris-.131);
          vec3 gravel=vec3(.516,.498,.413)*(.676+.288*stone+.432*debris);
          vec3 deep=mix(stoneTint*vec3(.918,.986,1.112),gravel,fines);
          illuminated=mix(illuminated,deep*(.476+.512*shelfTop),submerged);
       }
       result=vec4(haze(illuminated,world),1.);
       return;
    }
    float green=smoothstep(.187,.614,.371*n.y+.469*stone.r+1.024*grit+.367*m.g-.306);
    n=normalize(n+(gritN-n*dot(n,gritN))*.917);
    float incidence=max(0.,dot(n,normalize(vec3(.341,.884,-.432))));
    vec3 moss=mix(vec3(.082,.116,.014),vec3(.45,.508,.087),smoothstep(.101,.871,m.g+grit+.431*debris));
    vec3 ore=mix(c*(.244+stone*1.464),moss,green)*(.793+.717*grit+.618*dust+.481*grain);
    float rim=pow(rimFactor(n,v),3.147);
    float fleck=smoothstep(.72,.933,debris+.713*grain+grit);
    float specular=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.417,.758,-.467)))),19.17);
    vec3 light=ore*(.198+.211*n.y+1.156*incidence+.151*rim);
    light+=vec3(.84,.937,1.)*(specular*.471+.791*fleck+.064*rim);
    light=mix(light,lightSurface(world,n,ore,direct,.86),smoothstep(117.61,118.31,world.y));
    result=vec4(haze(light,world),1.);
    return;
 }else if(kind>=38&&kind<=41){
    vec3 key=normalize(vec3(.518,.811,-.239));
    float shine=max(0.,dot(key,n));
    float rim=pow(rimFactor(n,v),2.77);
    float fleck=texture(soilTex,uv*1.586).g;
    float strand=texture(rockTex,uv*.734+.162*grit).b;
    float gloss=pow(max(0.,dot(reflect(-v,n),key)),28.);
    if(kind==38){
      float wet=texture(grassTex,uv*.416).g;
      float lichen=smoothstep(.169,.706,wet+.317*strand+1.248*grit+.193*n.y-.346);
      vec3 velour=mix(vec3(.062,.118,.031),vec3(.348,.389,.078),smoothstep(.174,.774,fleck+.561*wet+.373*dust));
      vec2 seam=world.xz+world.y*vec2(.574,-.631);
      vec3 rock=texture(rockTex,seam*.471).rgb;
      float salt=texture(soilTex,seam*2.07).r;
      float flecks=smoothstep(.514,.911,salt+.487*rock.r+.323*grain);
      float vein=smoothstep(.728,.846,.51+.486*sin(dot(world,vec3(3.1,8.1,-1.35))+7.*rock.g+1.41*grain));
      float gravel=smoothstep(.278,.786,rock.b+.531*grit+.219*n.y);
      lichen*=.926+.138*gravel;
      vec3 ore=mix(c*vec3(1.183,1.066,.996),velour,lichen);
      ore*=.371+.796*strand+.386*grain+.277*grit+.547*salt;
      ore+=vec3(.351,.28,.179)*flecks*(.37+vein*.63);
      vec3 grainN=texture(stoneNormalTex,uv*.829).rgb-.5;
      n=normalize(n+(grainN-dot(grainN,n)*n)*1.56);
      shine=max(0.,dot(key,n));
      float sheen=pow(max(0.,dot(reflect(-v,n),key)),19.);
      vec3 color=ore*(.204+.141*n.y+.911*shine+.116*rim);
      color+=vec3(.748,.744,.473)*(.724*sheen+.353*gloss+.836*pow(max(.0,lichen*fleck),3.17)+.372*smoothstep(.718,.943,grain+fleck));
      result=vec4(haze(color,world),1.);
    }else{
      float veins=.411*fleck+.39*strand+.297*grit;
      vec3 diffuse=c*(.548+.663*shine+.597*veins+.29*rim);
      if(kind==39&&n.y<0.){
         // Thin leaves transmit a warmer light from the sky overhead.
         float glow=(.449+.571*strand+.436*veins)*smoothstep(-.02,.696,-n.y);
         diffuse=diffuse*vec3(.79,.816,.563)+vec3(.204,.149,.031)*glow;
      }
      if(kind==40)diffuse+=c*vec3(.379,.128,.241);
      if(kind==41&&(abs(world.x-649.)<56.&&abs(world.z-145.)<56.||world.x< -827.||world.x>944.&&world.z< -63.)){
         float light=abs(dot(n,key));
         float sunBack=pow(max(.0,dot(key,-v)),3.);
         diffuse=diffuse*vec3(.783,.781,.719)+c*vec3(.694,.635,.493)*(.13+.398*light+.625*sunBack)*(.4+strand);
      }
      result=vec4(haze(diffuse+.247*gloss,world),1.);
    }
    return;
 }else if(kind==37){
    float beam=max(0.,dot(n,v));
    result=vec4(mix(vec3(.016,.338,.531),vec3(.686,.974,1.),beam),1.);
    return;
 }else if(kind==33){
    vec3 r=reflect(-v,n);
    float fissure=texture(soilTex,uv*.313+grime.r*.074).g;
    float glow=pow(rimFactor(v,n),3.746);
    float inner=pow(abs(r.y),2.);
    vec3 top=vec3(1.,.977,.954);
    float white=glow*.783+inner*.491+.737*fissure+.248*n.y;
    vec3 hue=mix(vec3(.661,.819,.872),top,white);
    vec3 crystal=mix(hue,c,.251)*(.643+.421*white);
    crystal+=vec3(.997,.842,.658)*(.313*glow+.263*n.y+.217*pow(max(.0,r.y),7.));
    crystal+=vec3(.808,.654,.337)*(.61*(1.-smoothstep(-21.431,-17.129,world.y)));
    if(world.y< -86.){
       vec3 mineral=mix(vec3(.178,.317,.397),vec3(.681,.89,.989),clamp(.271*glow+.587*inner+.316*fissure,0.,1.));
       crystal=mineral*(.742+.713*glow+.419*fissure+.463*n.y+.312*grit);
    }
    result=vec4(crystal,1.);
    return;
 }else if(kind==31){
    vec3 r=reflect(-v,n);
    float veins=texture(rockTex,uv*vec2(.481,.352)).r;
    c*=.917+.161*veins+.252*grain;
    c+=vec3(.11,.096,.084)*sky(r)*(.214+.816*pow(rimFactor(n,v),2.1));
    n=normalize(n+grime*.113);
    spec=.514;power=35.;
 }else if(kind==30){
    float thread=sin(uv.x*93.)*cos(uv.y*114.);
    c*=.796+.223*thread*fade+.264*dust+.216*grain;
    c+=vec3(.116,.081,.074)*pow(rimFactor(v,n),3.);
    spec=.041;
 }else if(kind==26){
    vec2 st=fract(uv*vec2(1.969,1.424));
    float gap=fade*smoothstep(.431,.494,max(abs(st.x-.5),abs(st.y-.5)));
    c*=.886+.342*grain+.121*grit;
    c*=1.-gap*.737;
    result=vec4(lamplight(c*(.649+.113*occ),world,.964),1.);
    return;
 }else if(kind==24){
    // Driftwood and mineral threads run diagonally around the stem.
    // The arcing grain follows the low runners out from the court.
    vec3 k=world-vec3(-960.,210.,-750.);
    vec2 p=vec2(dot(k.xz,vec2(-.883467,-.46849)),dot(k.xz,vec2(.46849,-.883467)));
    float low=(1.-smoothstep(9.81,16.228,k.y))*(1.-smoothstep(-4.,6.,p.x));
    float sweep=smoothstep(31.,42.,k.y)*(1.-smoothstep(-6.,4.,p.x));
    float horizontal=max(low,sweep);
    vec2 vert=vec2(p.x+.73*p.y+sin(k.y*.351)*.591,k.y-.32*p.x);
    vec2 runner=vec2(p.y+k.y*.673+sin(p.x*.368)*.412,p.x);
    vec2 g=mix(vert,runner,horizontal)*vec2(.418,.137);
    vec3 growth=texture(wallTex,g+.063*grit+.117*grain).rgb;
    float channel=sin(g.x*37.137+growth.b*4.27+2.71*grit);
    float flutes=.481+.645*growth.b+.263*grit+.143*grain+.146*channel*fade;
    float polished=smoothstep(.07,.594,growth.r)*(.689+.387*grit);
    vec3 r=reflect(-v,n);
    c*=flutes;
    c=mix(c,c*vec3(.741,1.134,1.356),clamp(.46*growth.r+.47*growth.b,0.,1.)*.391);
    n=normalize(n+.618*vec3(growth.r-.5,.324*(growth.g-.5),grime.y*.458));
    c+=sky(r)*(.039+.127*pow(rimFactor(v,n),2.))*polished;
    spec=.263+.436*polished;power=28.+28.*polished;
 }else if(kind==22){
    float thread=sin(uv.x*142.)*cos(uv.y*98.);
    c*=.957+.143*thread*fade+.179*grit;
 }else if(kind==23){
    vec3 q=world-vec3(-897.412,180.,-424.83);
    float u=dot(q.xz,vec2(-.896,.445));
    float h=q.y+.393*max(0.,1.34-abs(dot(q.xz,vec2(.445,.896))));
    vec2 st=vec2(u,h-1.36);
    vec2 stepped=floor(abs(st)*13.)/13.;
    float d=stepped.x+stepped.y*1.287;
    vec3 clay=vec3(.816,.217,.071),gold=vec3(.984,.768,.393);
    c=vec3(.562,.085,.063);
    if(d<1.127)c=clay;
    if(d<.924)c=gold;
    if(d<.705)c=vec3(.169,.214,.239);
    if(d<.423)c=clay;
    if(d<.217)c=gold;
    if(abs(u)>1.118)c=mod(floor(abs(u)*16.),2.)<1.?gold:clay;
    c*=.957+.141*grit+.138*grain;
 }else if(kind==53){
    float tip=smoothstep(.009,.92,model.y);
    vec3 straw=c*(.467+.467*tip)*(.412+.372*abs(n.y));
    float back=pow(max(0.,dot(sun,-v)),3.);
    straw+=c*warmSun*(.237+.224*tip+.382*back)*direct;
    result=vec4(haze(straw,world),1.);
    return;
 }else if(kind==51||kind==52){
    // Bedding planes and joints follow the formation at world scale.
    // Separate vertical and horizontal film samples meet on the bevel.
    vec3 k=world-vec3(-917.,146.,-624.);
    vec2 topUV=world.xz*.096;
    float plane=pow(q.y,2.);
    vec2 p=vec2(k.x*.057+k.z*.077,k.y*.093);
    vec3 face=texture(wallTex,p+grit*.011).rgb;
    float joint=texture(wallTex,p*vec2(1.842,.771)+.126).b;
    float crust=texture(wallTex,topUV+grit*.023).g;
    float wash=texture(soilTex,topUV*.448+.098*crust).r;
    float rough=texture(wallTex,topUV*2.37+vec2(.047,.174)).g;
    float warp=sin(k.x*.194+.116*k.z)*.176+.247*wash+.281*face.g;
    float elevation=k.y+warp+.081*grit;
    float ledge=.061*sin(elevation*5.184)+.053*cos(elevation*9.462);
    float cleft=1.-smoothstep(.016,.086,abs(fract(elevation*.319)-.5));
    float layers=clamp(.256+.847*face.r+.401*joint+.279*wash+ledge-.193*cleft,.29,1.376);
    float slab=.352+.651*crust+.344*rough+.316*wash;
    vec3 lightTop=vec3(.784,.604,.424)*(.766+.384*wash);
    c=mix(c*vec3(1.,.963,.963)*layers,mix(c,lightTop,.681)*slab,plane);
    c*=.849+.136*n.y+.182*face.g;
    c*=1.-.24*smoothstep(.087,.479,-n.y);
    if(kind==52)c*=.741+.264*smoothstep(-.032,.32,model.y);
    float gritWeight=.031+.574*(1.-smoothstep(.1,.68,length(fwidth(p))));
    n=normalize(n+(grime-n*dot(grime,n))*gritWeight);
    spec=.097;power=12.;
 }else if(kind==50){
    vec3 rel=world-vec3(-900.,180.,-430.);
    float radial=length(rel.xz);
    float collar=smoothstep(6.4,8.1,radial);
    vec2 st=world.xz*.083;
    vec3 shale=texture(rockTex,st+grit*.071).rgb;
    float hue=texture(soilTex,st*.832+shale.g*.124).g;
    float chips=texture(wallTex,st*2.172+vec2(.117,.716)).r;
    float course=1.-smoothstep(.013,.082,abs(fract(radial*.416+.317*hue+.217*shale.r)-.5));
    c*=max(.247,.326+.597*shale.g+.418*hue+.228*chips+.216*grit-.166*course);
    c*=.46+.585*collar;
    n=normalize(n+vec3(grime.x,.041,grime.y)*1.184);
    spec=.114;
 }else if(kind==46||kind==47){
    // Long grain follows the axes of the joists and the cross poles.
    vec3 p=world-vec3(-900.,180.,-430.);
    vec2 st=kind==47?vec2(p.x+n.y*.443,p.z):vec2(p.z+n.y*.261,p.x);
    float a=kind==47?1.:.512;
    float offset=sin(st.y*.496+st.x*.669)*.094;
    st.x+=offset+a*grit*.125;
    float bark=texture(wallTex,st*vec2(.514,.125)/a).b;
    float grain0=texture(wallTex,st*vec2(.853,.057)+.046*bark).b;
    float lines=sin(st.x*51.4+2.78*bark+grain0*7.36);
    float split=smoothstep(.675,.971,lines)*smoothstep(.356,.861,bark);
    float knot=1.-smoothstep(.089,.168,length(fract(st*vec2(.529,.237))-.45));
    c*=max(.31,.129+1.237*bark+.623*grain0+.106*lines-.209*split-.436*knot);
    n=normalize(n+(grime-n*dot(grime,n))*.687);
    spec=.307;power=15.;
 }else if(kind==48){
    vec3 p=world-vec3(-900.,180.,-430.);
    vec2 st=vec2(atan(p.x,p.z)*4.297,p.y*-.163);
    float rough=texture(wallTex,st).r;
    float divot=texture(wallTex,st.yx*1.743+vec2(.167,.226)).r;
    float track=texture(soilTex,st*.424+grit*.035).g;
    float sill=smoothstep(1.,2.78,p.y)*(1.-smoothstep(7.485,10.439,p.y));
    float scour=1.-smoothstep(.003,.038,abs(divot*.669+rough*.392-.351));
    c*=max(.439,.088+.791*rough+.496*divot+.655*track+.117*sill-.15*scour);
    // Repaired plaster and wear near the foot of the wall.
    float lime=texture(rockTex,st*.17+track*.17).r;
    float mineral=texture(soilTex,st.yx*.327+divot*.082).g;
    float scrape=smoothstep(.44,.641,lime+.29*(mineral-.48)+.24*grit);
    float patina=smoothstep(.353,.612,track*.59+.24*rough+.111*divot+.274*mineral);
    c*=vec3(.687,.641,.604)+.369*sill;
    c*=vec3(1.137,1.084,.965)-vec3(.162,.226,.217)*patina;
    c=mix(c,c*vec3(.823,.893,.977),scrape);
    c*=.78+.241*smoothstep(.81,2.381,p.y-.571*scour-.216*grit);
    n=normalize(n+(grime-n*dot(grime,n))*(.473+scour*.927));
    spec=.073;
 }else if(kind==49){
    // Use the film's worn paving at two scales. Read the gradient of
    // the height field in floor space for the grazing doorway highlight.
    vec2 p=world.xz-vec2(-900.,-430.);
    vec2 st=vec2(dot(p,vec2(.138,.071)),dot(p,vec2(-.048,.093)));
    vec2 shift=texture(soilTex,p*.046).rg;
    st+=.107*shift+.021*grime.rg;
    float wear=texture(wallTex,st).g;
    float pale=texture(wallTex,st.yx*.643+.118).g;
    float crack=1.-smoothstep(.086,.314,wear*.79+pale*.21);
    float rough=texture(rockTex,p*.394).r;
    float scuff=texture(soilTex,p*.128+shift*.051).g;
    float clay=texture(rockTex,st*.367+shift*.556).r;
    c*=max(.278,.206+.314*wear+.302*pale+.328*rough+.264*scuff+.481*clay+.153*grit-.153*crack);
    float ash=1.-smoothstep(2.776,6.382,length(p)+.746*shift.r-.738*rough);
    c*=vec3(1.,.957,.886)-vec3(.245,.179,.097)*ash;
    vec2 dd=vec2(.0084,0.);
    vec2 dH=vec2(texture(wallTex,st+dd).g-texture(wallTex,st-dd).g,
                 texture(wallTex,st+dd.yx).g-texture(wallTex,st-dd.yx).g);
    n=normalize(n+vec3(-.994*dH.x,.041,-.952*dH.y)+vec3(grime.x,.0,grime.y)*.626);
    spec=.193;power=16.;
 }else if(kind==44){
    // Sandstone gravel, stretches of hard-packed sand and shallow
    // changes of slope form a footpath without a continuous curb.
    vec2 g=world.xz*vec2(.358,.343);
    vec3 chips=texture(rockTex,g+vec2(.152*grit,.331*dust)).rgb;
    vec3 talc=texture(soilTex,g*.221+chips.r*.082).rgb;
    float dusting=smoothstep(.31,.712,talc.r+.294*dust+.214*grain);
    float rock=smoothstep(.332,.624,grit+chips.r*.839);
    float crust=.592+.481*chips.r+.393*talc.g+.341*dust;
    c*=vec3(1.,.983,.97)*crust;
    c=mix(c,c*vec3(.802,.879,.971)+vec3(.033,.031,.016),dusting*.887);
    c+=vec3(.154,.143,.087)*rock*(.62+.538*talc.r);
    n=normalize(n+vec3(grime.x,.042,grime.y)*(.527+rock)*fade);
    spec=.051;
 }else if(kind==20){
    vec2 tile=uv*vec2(.169,.214);
    float dirt=texture(soilTex,tile+.013*grit).r;
    float silt=texture(rockTex,tile*.457).r;
    float edge=texture(wallTex,tile*.677+tile.yx*.192+grain*.023).r;
    c*=.618+dirt*.334+silt*.177+edge*.266+grain*.21;
    c*=1.-.119*(1.-smoothstep(.008,.051,abs(edge*.765+grit*.099-.329)));
 }else if(kind==21){
    vec2 st=uv*.671;
    vec2 cell=floor(st);
    float a=38.,b=38.,h=0.;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
       vec2 box=cell+vec2(float(i),float(j));
       float hash=randomTile(box);
       vec2 origin=box+.147+.698*vec2(hash,randomTile(box+26.431));
       vec2 delta=origin-st;
       float d=dot(delta,delta);
       b=min(b,max(a,d));
       if(d<a){a=d;h=hash;}
    }
    float crack=1.-smoothstep(.001,.038,abs(b-a+grit*.081));
    float scuff=texture(rockTex,uv*.345).r+.224*grit+.464*dust;
    c*=.769+.473*scuff+(h-.5)*.208-.397*crack;
    n=normalize(n+vec3(.432*grime.x,0.,grime.y)*(.61+crack));
    spec=.352;power=15.;
 }else if(kind==19){
    vec2 face=vec2(uv.x*.071,world.y*.191);
    vec3 rock=texture(wallTex,face).rgb;
    float z=world.y+.413*sin(world.x*.067-world.z*.075)+.162*dust+.164*rock.g;
    float groove=1.-smoothstep(.0,.069,abs(fract(z*.602+.54)-.5));
    float band=sin(z*2.831)*.067+.022*cos(z*7.141)-.181*groove;
    float weather=.739*rock.r+.472*grain+.267*grit;
    c*=.574+.862*weather+band*(1.-q.y);
    // Pale chalk and iron stains break up the more uniform sandstone.
    float salt=smoothstep(.33,.842,rock.g+grit*.216);
    c=mix(c,vec3(.639,.532,.427)*(.491+.833*weather),.267*salt);
    c=mix(c,c*vec3(1.174,1.36,1.476),q.y*.343);
    n=normalize(n+(grime-n*dot(grime,n))*.659);
 }else if(kind==63){
    // Kaya's honed marble has inclusions that cross the bevels of a
    // single block. The diagonal veins follow its own local axes.
    vec2 xi=world.xz-vec2(1010.,1360.);
    vec2 st=vec2(xi.y-xi.x,-xi.x-xi.y)*.70710678;
    vec2 tile=st+vec2(-.273,.468)*(world.y-35.62);
    vec2 vein=tile*vec2(.096,.062);
    float crimp=texture(soilTex,vein*.249,1.5).g;
    float warp=texture(rockTex,vein*.337,1.87).g;
    float wave=texture(rockTex,vein*.172+crimp*.018,1.28).r;
    // Diagonal mineral seams broaden at grazing angles and in the
    // smaller render buffer. Preserve their energy below one pixel.
    float streak=.724*tile.x+.487*tile.y+1.14*sin(.661*tile.y+.47*wave)
                +(wave-.43)*1.49+(crimp-.42)*.778+(warp-.49)*.367;
    float ore=abs(sin(streak));
    float filterWidth=min(1.,fwidth(streak)*.47);
    float mineral=(1.-smoothstep(.013,.114+filterWidth,ore))*.114/(.114+filterWidth);
    float capillary=(1.-smoothstep(.003,.036+filterWidth,abs(ore-.148+.098*warp)))*.036/(.036+filterWidth);
    c=pigment.rgb*(.804+.195*crimp+.124*warp+.096*wave+.072*grain);
    c*=vec3(1.-.211*mineral-.109*capillary,1.-.187*mineral-.097*capillary,1.-.157*mineral-.089*capillary);
    if(n.y>.76&&world.y>35.5){
       float f=length(vec2(abs(st.x)-1.463,st.y-4.112-.494*sign(st.x)));
       float b=length(vec2(abs(st.x)-1.533,st.y+4.924+.722*sign(st.x)));
       c*=.611+.389*smoothstep(.18,1.63,min(f,b));
    }
    float patina=smoothstep(32.757,33.929,world.y);
    c*=.718+.282*patina;
    spec=.166;power=46.;
 }else if(kind==15){
    vec2 st=uv*vec2(.22,.328);
    float v=texture(rockTex,st+grit*.037).r;
    float w=texture(soilTex,st*1.41).g;
    float veins=1.-smoothstep(.006,.047,abs(.46-v*.624-.427*w));
    c*=.739+.397*v+.343*w+.082*dust;
    c=mix(c,vec3(.848,.706,.594),.345*veins*fade);
    spec=.819;power=63.;
 }else if(kind==16){
    float v=texture(rockTex,uv*.739).g+grit*.436;
    c*=.653+.571*v;
    spec=1.277;power=26.;
 }else if(kind==83){
    // The recessed side altars have a dark blue enamel field with
    // radiating gold leaf behind the carved wreath.
    vec2 a=vec2(mod(world.z+953.238,13.661)-6.8305,world.y-337.846);
    float r=length(a);
    float angle=atan(a.y,a.x+.00001)*12.;
    float leaf=.5+.5*cos(2.*angle);
    float ray=pow(leaf,6.)*(1.-smoothstep(1.531,2.433+.344*cos(angle),r));
    float ring=1.-smoothstep(.027,.069,abs(r-1.097));
    vec2 st=mat2(.707,-.707,.707,.707)*(a*2.112);
    float glint=smoothstep(.77,.961,randomTile(floor(st)));
    float fleck=smoothstep(.33,.52,max(abs(fract(st.x)-.5),abs(fract(st.y)-.5)));
    vec3 enamel=vec3(.196,.156,.207)*(.907+.386*grain+.373*grit+.188*glint);
    vec3 gold=vec3(.828,.549,.25)*(.937+.259*dust);
    c=mix(enamel,gold,clamp((ray*.731+ring+.121*fleck)*fade,0.,1.));
    c+=.327*gold*(1.-smoothstep(.74,2.021,r));
    spec=.471;power=54.;
 }else if(kind==17){
    // Antique glass. Keep a large continuous roundel legible behind
    // the physical ironwork, down to the smallest tour viewport.
    vec3 pos=world-vec3(620.,331.171,-953.238);
    float paneX=mod(pos.z,13.661)-6.8305;
    vec2 panel=vec2(paneX,pos.y-16.056);
    if(q.z>q.x)panel=vec2(pos.x,pos.y-16.056);
    vec2 st=panel*vec2(.9643,.91575);
    vec2 cell=fract(st)-.5;
    float id=randomTile(floor(st));
    vec2 tile=abs(cell);
    float band=abs(length(st)-3.285);
    float crest=rosette(st*.435);
    float tracery=min(band,abs(crest-1.73)*2.3);
    float bloom=rosette(cell);
    float border=1.-smoothstep(.179,.392,tracery);
    float ruby=1.-smoothstep(.16,.346,abs(length(st)-1.586));
    vec3 blue=vec3(.257,.591,.971);
    vec3 wine=vec3(.993,.314,.124);
    vec3 quartz=mix(vec3(1.,.903,.75),vec3(.788,.865,.974),id);
    vec3 paint=mix(quartz,mix(blue,wine,step(.802,id)),border);
    paint=mix(paint,wine,ruby*.89);
    float flower=1.-smoothstep(.169,.217,bloom);
    paint=mix(paint,mix(blue,vec3(1.35,.746,.234),step(.384,id)),flower*.92);
    float lead=min(abs(bloom-.205),min(abs(tile.x+tile.y-.524),abs(bloom-.414)));
    float line=smoothstep(.009,.041,lead);
    vec3 glass=mix(vec3(.306,.166,.082),paint,.082+.918*line);
    float warmth=smoothstep(-.86,.1,pos.y-12.49);
    vec3 tone=glass*(1.162+grit*.317+warmth*.133+id*.236);
    float width=length(fwidth(st));
    tone=mix(paint*1.217,tone,1.-smoothstep(.068,.204,width));
    result=vec4(haze(mix(vec3(.918,.829,.758),tone,fade),world),1.);
    return;
 }else if(kind==18){
    vec2 st=mat2(.7071,-.7071,.7071,.7071)*(uv-vec2(620.,-958.687))*.783;
    vec2 f=abs(fract(st)-.5);
    float line=smoothstep(.486,.499,max(f.x,f.y));
    float white=mod(dot(floor(st),vec2(1.)),2.);
    float veins=texture(rockTex,st*.252+grit*.023).r+grain*.372;
    vec3 tile=mix(vec3(.369,.231,.169),vec3(.94,.841,.698),white);
    c=mix(vec3(.618,.524,.467),tile*(.99-.33*line+.112*randomTile(floor(st))),fade);
    c*=1.-.173*(1.-smoothstep(.008,.081,abs(veins-.61)));
    spec=.896;power=42.;
 }else if(kind==13){
    vec2 st=uv*1.538;
    float pierced=smoothstep(.025,.096,chain(st));
    vec3 light=mix(vec3(.349,.211,.122),pigment.rgb*1.355,.23+.77*pierced);
    light=mix(light,mix(vec3(.69,.481,.302),vec3(1.37,1.168,.977),pierced),alcove);
    if(abs(world.x+790.)<85.&&abs(world.z+51.)<139.&&alcove<.01){
       // Screened amber glass. Let individual groups of windows
       // brighten towards the centre without losing the dark fret.
       float panel=randomTile(floor(world.xz*.233+vec2(.324,.16)));
       float low=.53+.51*smoothstep(5.7,10.,world.y-112.441);
       vec3 amber=vec3(1.63,.882,.277)*(.699+.428*panel)*low;
       light=mix(amber,mix(vec3(.227,.125,.057),amber*1.14,pierced),fade*.79);
       result=vec4(lamplight(light,world,.794),1.);
       return;
    }
    result=vec4(lamplight(mix(pigment.rgb,light,fade),world,.776),1.);
    return;
 }
 n=normalize(n+.391*(grime-dot(grime,n)*n));
 float facing=max(0.,dot(n,sun));
 vec3 light=lightSurface(world,n,c,direct,.865+.112*occ);
 light+=c*vec3(.149,.092,.048)*(.561+.439*n.y);
 float l=max(0.,dot(n,normalize(v+sun)));
 light+=warmSun*pow(l,power)*spec*direct;
 if(kind>=32&&kind<=36){
   vec3 axis=normalize(vec3(-.511,.847,.388));
   float sunlit=max(.0,dot(n,axis));
   float cells=pow(rimFactor(n,v),3.7);
   light=c*vec3(1.127,1.,.893)*(.556+.783*sunlit+.193*n.y)*(.751+.249*direct);
   light+=c*cells*.273;
   if(kind==32){
      light+=c*.321;
      // Deposits collect in low, shaded ledges. Preserve the brighter
      // polished edges and the detailing of the stone under moving light.
      if(world.y<-.15&&world.y>-49.){
        float stain=texture(rockTex,uv*.123).g;
        float speckle=texture(soilTex,uv*.537).r;
        float accent=smoothstep(.281,.776,stain*.643+speckle*.476-.111*n.y);
        float limy=smoothstep(.3,.741,stain*.883+grit*.474+.112*speckle);
        vec3 metal=vec3(.177,.211,.183)*(.611+1.091*speckle);
        light*=.91-.393*accent+.084*limy;
        light=mix(light,metal,accent*accent*.389);
      }
   }
   if(kind==34||kind==36)light=light*.669+c*.201+.059*cells;
   if(world.y< -96.){
      float ore=texture(rockTex,uv*.532).g;
      float rough=texture(soilTex,uv*1.673).r;
      float frost=smoothstep(.394,.886,ore*.575+rough*.741+grit*.456);
      vec3 strata=texture(stoneNormalTex,uv*.357).rgb-.5;
      n=normalize(n+(strata-dot(strata,n)*n)*1.23);
      float incidence=max(0.,dot(n,normalize(vec3(.681,.714,-.457))));
      float gleam=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.551,.671,-.416)))),19.);
      light=c*(.193+1.046*incidence+.316*cells+.352*n.y)*(.431+1.548*frost+.529*grit);
      light+=vec3(.364,.698,.847)*(.372*pow(frost,4.)+.377*gleam);
      if(kind==34||kind==36)light=light*1.219+c*.326;
      float pearl=smoothstep(.617,.737,rough+grit*1.4+.57*dust-.29);
      light+=vec3(.183,.651,.912)*pearl*frost*.586;
   }
 }
 if(kind==31){
   vec3 r=reflect(-v,n);
   vec3 warm=vec3(.967,.795,.592);
   vec3 alabaster=c*(.396+.27*(.5+.5*n.y)+warm*(.528*direct*facing));
   float edge=pow(rimFactor(n,v),2.7);
   float bevel=pow(max(dot(n,normalize(v+vec3(.469,.341,-.712))),0.),21.);
   light=alabaster+warm*(.156*direct*pow(l,38.)+.48*bevel+.158*edge);
   light=mix(light,light*vec3(.733,.777,.848),.256*max(0.,-r.y));
 }
 if(kind==24){
   float rim=pow(rimFactor(n,v),1.64);
   light+=c*(.113+.133*abs(n.y))+warmSun*rim*(.084+.664*max(0.,dot(n,sun)));
 }
 // A warm bounce along the sunlit courtyard, with isolated pools
 // of amber light beside the evening lamps in each bay.
 vec2 garden=world.xz-vec2(-790.,-17.);
 if(abs(garden.x)<82.&&abs(garden.y)<145.&&world.y<180.&&alcove<.1){
   float h=world.y-112.441;
   float x=abs(garden.x);
   float z=world.z;
   float nave=1.-smoothstep(32.1,37.7,x);
   float court=(1.-smoothstep(51.,71.,abs(garden.y)))*nave;
   float bays=smoothstep(27.11,32.29,x)*(1.-smoothstep(11.4,15.4,h));
   float deep=(1.-smoothstep(-73.9,-69.31,z))*(1.-smoothstep(12.54,16.73,h));
   float arch=(1.-smoothstep(4.48,6.04,x))*(1.-smoothstep(10.51,14.24,h));
   float fill=max(bays,deep*(.764+arch*.236))*(1.-smoothstep(70.,81.,abs(garden.y)));
   float zone=1.-smoothstep(65.,81.,x);
   // The roof shelters the arcade. Occlusion grows at the raised
   // garden walls, the foot of each arch, and the pool coping.
   float row=abs(mod(z+56.,10.438)-5.219);
   float contact=min(abs(x-11.645),abs(x-21.15));
   contact=min(contact,length(vec2(abs(x-30.67),row))*.416);
   contact=min(contact,length(vec2(x-14.112,mod(z+65.18,15.541)-7.77))*.317);
   float shade=1.-.32*exp(-max(0.,h)*.96)*(1.-smoothstep(.041,1.153,contact))*court;
   light*=mix(vec3(1.),vec3(.849,.824,.813),zone);
   light*=shade*(1.-zone*fill*.387);
   vec3 delta=vec3(x-20.42,h-1.431,mod(z+66.,14.)-7.);
   float near=1.-smoothstep(48.,52.,abs(z+10.));
   float s=near/(.97+dot(delta,delta)*.687);
   vec3 fin=vec3(x,h,z)-vec3(x>7.?11.213:3.068,1.37,32.826);
   s+=1./(.97+dot(fin,fin)*.544);
   vec3 portal=vec3(x,h,z)-vec3(0.,10.411,-72.052);
   s+=2.24/(2.11+dot(portal,portal)*.21);
   vec3 wall=vec3(x,h,z)-vec3(x>19.?24.126:13.77,8.969,-72.639);
   s+=1.32/(1.61+dot(wall,wall)*.265);
   light+=vec3(1.,.572,.189)*s*.55;
   if(kind==1&&x<31.&&abs(garden.y)<64.){
      float pane=smoothstep(.12,.7,n.y);
      light=mix(light,vec3(.47,.284,.138)*(.633+.437*pane),.269);
   }
   light+=c*vec3(.137,.073,.027)*fill;
 }
 if(alcove>0.){
   float beam=windowRay(room,vec2(-1.,0.))+windowRay(room,vec2(-.7071,.7071));
   float surround=1.-smoothstep(9.1,18.3,length(room.xz));
   float up=smoothstep(5.,20.,room.y);
   float bounce=(.126+.112*surround+.29*up)*(.753+.247*n.y);
   light+=alcove*c*vec3(1.,.741,.482)*(bounce+beam*1.016);
   light+=vec3(1.,.665,.321)*(.026+.053*up)*alcove;
   if(kind==12&&mirrorWeight>0.&&abs(plane.w+112.454)<.035&&!reflecting){
     vec2 st=gl_FragCoord.xy/resolution+grime.xy*.012;
     vec3 image=textureLod(mirrorTex,st,0.).rgb;
     float amount=.209+.465*pow(max(0.,1.-abs(v.y)),2.6);
     light=mix(light,image,amount*alcove*mirrorWeight);
     light+=image*(.086*mirrorWeight);
   }
 }
 // The carved limestone of the citadel catches direct sun above
 // the lake. Keep the mortar visible beneath the gold highlights,
 // and leave the interior's own stained-light pass below untouched.
 vec2 fort=world.xz-vec2(620.,-979.);
 if(world.y>213.&&abs(fort.x)<58.&&abs(fort.y)<129.&&
    (kind==0||kind==3||kind==4||kind==6||kind==14)){
    float vertical=1.-q.y;
    vec2 grainUV=vec2(world.x+.629*world.z,world.y);
    float oxide=texture(soilTex,grainUV*vec2(.143,.041)+.067*grain).g;
    float runoff=texture(rockTex,grainUV*vec2(.274,.025)).b;
    float fadeBase=1.-smoothstep(282.,346.,world.y);
    float moss=clamp(.46*runoff+.66*oxide+.222*fadeBase+.082*dust,0.,1.);
    vec3 calcium=mix(vec3(.973,.98,1.019),vec3(.628,.671,.679),moss*moss);
    float mottled=.934+.196*grain+.132*grit;
    if(kind==6){
       light*=vec3(.773,.938,1.064)*(.946+.274*oxide);
    }else if(kind==14){
       // Cool sky reflection from the dark, leaded openings.
       light=light*vec3(.828,.887,.973)+vec3(.049,.084,.108)*(.811+.221*runoff);
    }else{
       light*=mix(vec3(1.),calcium,.649+.319*vertical);
       light*=mottled*vec3(.965,1.,1.04);
       light+=c*vec3(.073,.086,.105)*(.366+.634*max(.0,n.y))*(1.-direct);
       vec3 shoulder=max(vec3(.0),light-.623);
       light=min(light,vec3(.623))+.37*(1.-exp(-2.703*shoulder));
    }
 }
 vec3 nave=world-vec3(620.,331.171,-953.238);
 if(abs(nave.x)<18.077&&nave.z<8.88&&nave.z> -77.&&nave.y<34.451){
    vec3 amber=vec3(1.,.693,.379);
    float dx=nave.x+11.245;
    float z=nave.z-dx*.593;
    float u=mod(z,13.661)-6.8305;
    float h=nave.y+dx*.913;
    float ray=(1.-smoothstep(2.541,5.061,length(vec2(u,max(h-16.113,0.)))))*smoothstep(11.671,12.463,h);
    ray*=smoothstep(-68.3,-65.7,z)*(1.-smoothstep(-1.7,-.4,z));
    vec2 lattice=abs(fract(vec2(u*.9643,(h-12.585)*.91575)+.5)-.5);
    float lead=smoothstep(.022,.134,min(lattice.x,lattice.y));
    ray*=mix(.593,.854+.518*lead,fade)*smoothstep(.0,.966,dx);
    float bounce=(.135+.116*smoothstep(1.,15.,nave.y))*(.571+.429*n.y);
    vec3 delta=vec3(abs(nave.x)-7.4,nave.y-4.163,mod(nave.z+6.83,13.661)-6.83);
    float lamps=.506/(1.141+dot(delta,delta)*.329);
    float choir=1.-smoothstep(5.,19.,length(vec3(nave.x,nave.y-11.457,nave.z+70.013)));
    float front=max(dot(n,normalize(vec3(-1.,.913,-.593))),0.);
    light=c*(vec3(.411,.316,.271)+amber*(bounce+lamps+choir*.313+ray*(.227+front*.753)));
    light+=c*vec3(.139,.154,.153)*(.5+.5*n.y);
    vec3 r=reflect(-v,n);
    float sheen=pow(max(0.,dot(r,normalize(vec3(-sign(nave.x),.797,-.387)))),power);
    float highlight=pow(max(0.,dot(r,normalize(vec3(-1.,.913,-.593)))),power);
    light+=vec3(1.,.753,.526)*spec*(sheen*.673+highlight*.395+pow(rimFactor(n,v),3.3)*.147);
    if(kind==16)light+=c*(.098+.326*pow(abs(r.y),4.));
    if(abs(nave.x)>11.6&&nave.y<10.03){
       vec3 votive=vec3(abs(nave.x)-15.98,nave.y-4.27,mod(nave.z,13.661)-6.8305);
       float local=1.066/(3.142+.112*dot(votive,votive));
       light*=.621+.313*max(0.,dot(n,normalize(vec3(-sign(nave.x),.766,.41))));
       light+=c*vec3(1.,.734,.431)*local;
    }
    light=mix(light,vec3(dot(light,vec3(.3,.562,.138))),.112)*vec3(.941,.954,1.046);
    if(kind==18&&mirrorWeight>0.&&abs(plane.w+331.205)<.035&&!reflecting){
      vec2 st=gl_FragCoord.xy/resolution+grime.xy*.009;
      vec3 mirror=textureLod(mirrorTex,st,0.).rgb;
      float amount=.193+.489*pow(max(0.,1.-abs(v.y)),2.3);
      light=mix(light,mirror,amount*mirrorWeight)+mirror*(.107*mirrorWeight);
    }
 }
 vec3 hearth=world-vec3(-900.,180.,-430.);
 float around=length(hearth.xz);
 if(around<30.352&&hearth.y<12.824&&hearth.y>-.531){
    float f=clock*3.428;
    float flicker=.966+.079*sin(f)+.032*sin(f*3.227)+.096*cos(f*1.898);
    float fire=5.62/(7.3+dot(hearth,hearth)*1.58)*flicker;
    vec3 door=vec3(0.,4.107,26.71)-hearth;
    float entry=1.-smoothstep(3.6,19.26,length(door.xz));
    vec3 towards=normalize(door+vec3(.0,.0,.08));
    vec2 aperture=hearth.xz+vec2(-.098,.134)*(11.7-hearth.y);
    float opening=1.-smoothstep(2.489,4.713,length(aperture));
    float pool=1.-smoothstep(1.492,17.11,around);
    float wall=smoothstep(18.,26.,around);
    float hem=smoothstep(.11,3.01,hearth.y);
    float sunward=.58+.42*dot(n,towards);
    float rim=1.-smoothstep(3.012,5.612,around);
    float height=smoothstep(8.417,11.273,hearth.y);
    vec3 r=reflect(-v,n);
    // Broad fill from the doorway, plus a much smaller source from the roof.
    vec3 bounce=vec3(.318,.285,.268)+vec3(.118,.106,.098)*(.46+.54*n.y);
    bounce+=vec3(.703,.594,.518)*(.106+.212*pool+.087*hem);
    // The frame and the far side of the bowl face the opening. The
    // leading edge beneath the viewer stays in shadow.
    vec3 toFlame=normalize(vec3(.0,1.47,.0)-hearth);
    float wrap=smoothstep(-.312,.97,dot(n,toFlame));
    bounce+=vec3(1.,.441,.153)*wrap*flicker*(1.-smoothstep(.49,5.642,around))*.628;
    bounce+=vec3(1.,.724,.518)*(fire*.46+entry*sunward*.837);
    bounce+=vec3(1.,.924,.806)*max(0.,n.y*.824+.176)*(opening*.371+pool*.192);
    bounce*=1.-.41*wall*(1.-hem)-height*.287*(1.-rim);
    // Occlusion where props touch the floor and a low patch of sky light
    // entering at the doorway. Account for the reflection's grazing angle.
    vec2 nearTable=hearth.xz-vec2(2.588,5.17);
    float occlude=(1.-smoothstep(2.1,4.823,length(nearTable*vec2(.844,1.23))))*(1.-smoothstep(.0,.76,hearth.y));
    float floorLight=.5+.5*max(0.,dot(n,towards));
    float canopy=(1.-smoothstep(4.,13.244,around))*height;
    vec3 key=vec3(1.,.779,.546)*(.279*canopy+.373*rim*height);
    vec3 diff=c*(bounce+key)*mix(1.,.468,occlude);
    // Dark contact under the vessels around the rim of the bench.
    if(around>22.51&&around<26.41){
       float shelf=mod(atan(hearth.x,hearth.z)*2.2281692-.917+.5,1.)-.5;
       float band=length(vec2(11.27*shelf,around-25.107));
       float feet=(1.-smoothstep(.099,1.03,band))*(1.-smoothstep(.073,.483,abs(hearth.y-1.323)));
       diff*=1.-.648*feet;
       diff*=1.-.336*(1.-smoothstep(.0,.365,abs(around-24.156)))*(1.-smoothstep(.1,1.49,hearth.y));
    }
    if(kind==49){
       float cut=smoothstep(17.39,26.,hearth.z)*(1.-smoothstep(2.643,5.92,abs(hearth.x)));
       float stone=smoothstep(.23,.81,c.r);
       float low=1.-smoothstep(3.516,4.719,around+.677*grit);
       float reflection=pow(max(0.,dot(r,towards)),9.8)*floorLight;
       vec3 doorFill=vec3(.679,.769,1.)*reflection*(.12+.34*stone)*(.60+.4*entry);
       diff+=doorFill+vec3(1.,.796,.599)*(.296*cut);
       diff*=vec3(.818,.896,.962)*(1.-.642*low);
       // The south doorway casts a wide trapezoid of light. A narrow
       // reflection survives farther into the room on burnished patches.
       float raking=smoothstep(3.11,25.37,hearth.z);
       float wedge=(1.-smoothstep(1.911,3.131+4.834*(1.-raking),abs(hearth.x-.229*(25.-hearth.z))));
       float dusk=1.-smoothstep(.053,.757,sun.y);
       float shine=pow(max(0.,dot(r,normalize(door))),22.)*wedge;
       diff+=vec3(.801,.775,.728)*wedge*(.11+.66*raking)*raking;
       diff+=vec3(.817,.868,1.)*shine*(.391+.225*stone+.122*dusk);
       vec2 stand=vec2(dot(nearTable,vec2(-.8958,.4445)),dot(nearTable,vec2(-.4445,-.8958)));
       float feet=length(max(abs(vec2(abs(stand.x)-2.341,stand.y))-vec2(.413,1.089),vec2(.0)));
       diff*=.246+.754*smoothstep(.0,.391,feet);
       diff*=mix(.643,1.,smoothstep(.584,3.613,length(stand*vec2(.57,1.))));
       diff*=1.-.639*smoothstep(20.739,24.47,around)*(1.-cut);
    }
    if(kind==46||kind==47){
       float sheen=pow(max(.0,dot(r,normalize(vec3(-hearth.x,1.,-hearth.z)))),7.);
       float lateral=1.-smoothstep(3.3,12.6,abs(hearth.x));
       diff+=vec3(.936,.834,.761)*(.291*sheen+.137*opening)*lateral;
    }
    if(kind==48)diff=diff*vec3(.818,.86,.901)+vec3(.963,.748,.602)*.083*sunward*hem;
    float shell=smoothstep(25.17,28.216,around);
    float sky=height*smoothstep(11.19,12.3,hearth.y);
    float exterior=max(shell,sky);
    light=mix(diff,light,mix(clamp(.062+direct*.781,.0,1.),1.,exterior));
    float threshold=1.-smoothstep(.921,4.1,length(vec2(abs(hearth.x)-3.82,hearth.z-27.341)));
    light+=c*vec3(.882,.636,.375)*threshold*.561;
    light+=vec3(1.,.799,.529)*height*rim*max(.0,1.-.688*n.y)*.169;
 }
 // As the eye approaches the opening it adapts to the darker room.
 // Leave the sunlit step and exposed sides of the lintel in daylight.
 if(around<31.294&&hearth.y<15.141&&hearth.y>-.812){
    vec3 fromRoom=eye-vec3(-900.,180.,-430.);
    float outside=smoothstep(26.4,39.3,length(fromRoom.xz));
    float ceiling=1.-smoothstep(11.193,12.286,hearth.y);
    float under=1.-smoothstep(25.119,26.814,around);
    float jamb=(1.-smoothstep(2.7,4.587,abs(hearth.x)));
    float doorway=smoothstep(21.,25.,hearth.z)*(1.-smoothstep(25.794,29.831,hearth.z))*jamb;
    float litThreshold=smoothstep(.03,.942,hearth.y);
    float aperture=max(under,doorway*(.446+.554*litThreshold));
    light*=1.-.838*outside*aperture*ceiling;
    if(kind==19&&around>26.561){
       float verticalWall=1.-smoothstep(9.201,13.24,hearth.y);
       float lip=1.-smoothstep(3.2,4.923,abs(hearth.x));
       float flanks=1.-smoothstep(3.46,4.616,abs(hearth.z-28.416));
       float arch=lip*flanks*(1.-smoothstep(8.416,9.313,hearth.y));
       float cool=.531-.44*sun.y;
       light*=vec3(.926,.971,1.026)*(.978-.134*verticalWall)*(1.-arch*cool);
    }
 }
 // Daylight projected from the eastern shoji onto the tatami.
 vec3 zen=world-vec3(1250.,70.178,170.);
 if(abs(zen.x)<19.78&&abs(zen.z)<19.61&&zen.y<12.196&&zen.y>-.02){
    vec2 angle=latticeRay();
    float dx=max(.0,18.769-zen.x);
    vec2 aperture=zen.zy+angle*dx;
    float blur=.016+.017*dx;
    float beam=paperGate(aperture,blur);
    // Project the two inner pairs of columns along the screen light.
    // Each shaft tapers upward where it meets the cedar bracket.
    vec2 ahead=vec2(11.243,-7.809)-zen.x;
    vec2 zGap=abs(zen.z+angle.x*ahead+2.442)-12.81;
    vec2 inFront=smoothstep(vec2(.12),vec2(.912),ahead);
    inFront*=1.-smoothstep(vec2(8.24),vec2(9.1),zen.y+angle.y*ahead);
    vec2 pilasters=inFront*(1.-smoothstep(vec2(.673-blur),vec2(.793+blur),abs(zGap)));
    beam*=1.-max(pilasters.x,pilasters.y);
    vec3 a=vec3(abs(zen.x-1.742),zen.y,zen.z);
    vec3 delta=a-vec3(4.6,5.,15.67),delta2=a-vec3(4.94,2.28,12.653);
    float glow=1.403/(1.24+.294*dot(delta,delta))+.919/(1.58+.38*dot(delta2,delta2));
    float altar=1.-smoothstep(2.02,10.427,length(a-vec3(0.,5.,16.113)));
    float exit=1.-smoothstep(2.621,17.397,length(zen.xz+vec2(18.9,0.)));
    vec3 day=normalize(vec3(1.,angle.y,angle.x));
    float facing=.112+.888*max(0.,dot(day,n));
    float lanterns=.84+.36*(1.-smoothstep(.19,.62,sun.y));
    vec2 softSpot=abs(zen.xz-vec2(1.742,16.844));
    if(kind==25){
       // Grain follows the column, a horizontal sill, or an exposed
       // beam end. Warped growth bands keep the uprights cylindrical.
       bool beamFace=zen.y>8.764||q.y>.77;
       vec2 timber=beamFace?uv.yx:uv;
       vec3 strand=textureLod(soilTex,timber*vec2(.143,.053),1.16).rgb;
       float knots=textureLod(waterTex,timber*vec2(.157,.094),1.771).g-.5;
       float rough=textureLod(soilTex,timber*vec2(.757,.061)+knots*.21,1.32).r;
       float edge=2.*rough-.841;
       float grain=.873+.216*strand.r+.56*edge+.179*knots;
       c*=grain*vec3(.991,1.017,1.057);
       n=normalize(n+vec3(.039*knots,.019*edge,.034*rough));
    }
    float ceiling=1.-smoothstep(7.282,11.78,zen.y);
    float wall=max(abs(zen.z)-16.764,zen.x-16.859);
    float lee=smoothstep(-.883,2.368,wall);
    // Paper diffuses light on the east side and the wide lake opening
    // fills the west side with a cooler reflection.
    float east=smoothstep(-5.,20.,zen.x);
    float sky=smoothstep(-10.,16.,-zen.x);
    vec3 bounce=mix(vec3(.182,.127,.083),vec3(.359,.331,.284),.51+.49*n.y);
    bounce+=vec3(.283,.224,.157)*east*(.721+.262*n.x);
    bounce+=vec3(.251,.329,.387)*sky*(.719-.243*n.x);
    bounce*=1.157-.178*ceiling;
    bounce*=1.-.34*lee;
    bounce+=vec3(1.,.622,.26)*lanterns*(glow*.413+.116*altar);
    float sunlit=.414+1.013*smoothstep(.102,.367,sun.y);
    bounce+=vec3(1.,.882,.712)*beam*sunlit*facing+vec3(.328,.415,.482)*exit;
    vec3 r=reflect(-v,n);
    float glint=pow(max(0.,dot(r,day)),power);
    float sunset=pow(max(0.,dot(r,normalize(vec3(-.812,.534,-.644)))),power);
    light=c*bounce+vec3(.992,.833,.651)*spec*(glint*(.127+.804*beam)+sunset*.386);
    light+=vec3(.776,.427,.18)*glow*.097;
    if(kind==29){
      vec2 pos=zen.xz-vec2(1.71,-1.8355);
      vec2 row=vec2(5.733,7.887);
      vec2 foot=clamp(round(pos/row-vec2(0.,.5)),vec2(-1.),vec2(1.,.0));
      vec2 delta=pos-row*(foot+vec2(0.,.5));
      vec2 shade=delta+vec2(1.,angle.x)*(.69/angle.y);
      float outer=length(max(abs(delta)-vec2(1.506,1.221),vec2(0.)));
      float edge=length(max(abs(shade)-vec2(1.14,1.2),vec2(0.)));
      light*=.341+.659*smoothstep(.163,.932,outer);
      light*=1.-.912*beam*(1.-smoothstep(.156,.653,edge));
      vec2 reach=abs(abs(zen.xz-vec2(1.717,-2.442))-vec2(9.526,12.81));
      light*=.325+.675*smoothstep(.783,1.731,length(reach));
      // Narrow sunlight and diffuse occlusion under the incense stand,
      // altar table and lanterns. Contact remains even in the shade.
      vec2 stand=zen.xz-vec2(9.18,7.36);
      vec2 projection=vec2(1.,angle.x)/angle.y;
      vec2 legs=abs(abs(stand)-vec2(.631,.609));
      float tray=length(max(abs(stand+projection*1.375)-.734,vec2(0.)));
      float pot=length(stand+projection*1.912);
      float shield=min(smoothstep(.014,.381,tray),smoothstep(.42,.82,pot));
      float lamp=length(max(abs(softSpot-vec2(4.941,4.191))-.586,vec2(.0)));
      float table=length(max(abs(softSpot-vec2(.0,5.187))-vec2(3.2,.76),vec2(.0)));
      light*=.427+.573*smoothstep(.067,.623,min(length(legs),lamp));
      light*=1.-.741*beam*(1.-shield);
      light*=.613+.387*smoothstep(.713,1.625,length(stand));
      light*=.495+.505*smoothstep(.01,1.072,table);
      light*=.643+.357*smoothstep(.21,2.733,18.941-max(abs(zen.x),abs(zen.z)));
    }
    if(kind==30)light+=c*.47*(.41+max(n.y,0.))+vec3(.153,.126,.094)*pow(rimFactor(v,n),2.)*(.28+beam);
    if(kind==27){
       float setback=softSpot.y;
       float crown=smoothstep(.71,2.4,zen.y)*(1.-smoothstep(3.,4.436,setback));
       float lamp=pow(max(.0,dot(r,normalize(vec3(sign(zen.x-1.742)*.671,.35,-.571)))),19.);
       float narrow=pow(max(.0,dot(r,normalize(vec3(-.699,.337,-.631)))),39.);
       float edge=pow(rimFactor(v,n),2.4);
       vec3 bronze=light*vec3(.732,.879,1.194)+c*(.097+.162*max(n.y,0.));
       bronze+=vec3(.927,.703,.294)*(.361*edge+(.191+.717*crown)*(.611*lamp+1.344*narrow));
       light=bronze;
    }
 }
 result=vec4(haze(light,world),1.);
}`;
for(const [name,vert] of [['inlay',vertex],['mosaic',single]]){
 W.register(name,vert,fragment);
 W.register(name+'Shadow',vert,'void main(){}');
}
W.repeats=repeats;
})();
