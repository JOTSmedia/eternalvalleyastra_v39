'use strict';
(() => {
const W=EV.world;
const {sin,cos,PI,abs,min,max,hypot}=Math;

// The same instance and shape streams as W.repeats. The vein map is a
// single local gneiss sample, so its UVs stay within the clamped image.
// Fine mineral grain and erosion come from world-space repeat textures.
const graniteVertex=`layout(location=0) in vec3 origin;
layout(location=1) in vec4 transform;
layout(location=2) in vec3 position;
layout(location=3) in vec3 normal;
layout(location=4) in vec4 surface;
out vec3 world,N,tone,vein,localN;
out float crown;
void main(){
 vec2 cs=transform.xy;
 mat2 turn=mat2(cs.x,-cs.y,cs.y,cs.x);
 world=position;world.xz=turn*position.xz;
 world=origin+world*transform.z;
 localN=normal;N=normal;N.xz=turn*N.xz;
 tone=surface.rgb*transform.w;
 crown=surface.w;
 vec2 offset=fract(.0371*origin.xz)-.5;
 vein=position*vec3(.296,-.191,.332)+vec3(.5,.538,.5);
 vein.xz+=.178*offset+vec2(.031,-.027)*position.y;
 gl_Position=projectPoint(world);
}`;
const graniteFragment=`in vec3 world,N,tone,vein,localN;
in float crown;
out vec4 result;
vec3 rockSample(sampler2D source,vec3 p,vec3 w){
 return texture(source,p.zy).rgb*w.x+texture(source,p.xz).rgb*w.y+texture(source,p.xy).rgb*w.z;
}
void main(){
 vec3 n=normalize(N);
 vec3 w=n*n;
 w*=w;w/=dot(w,vec3(1.));
 vec3 p=world+vec3(.218*world.y,-.131*world.x+.077*world.z,.199*world.x);
 vec3 grains=rockSample(rockTex,p*.118,w);
 vec3 weather=rockSample(stoneNormalTex,p*.083,w);
 vec3 localW=localN*localN;
 localW*=localW;localW/=dot(localW,vec3(1.));
 vec3 faults=rockSample(wallTex,vein+.059*(grains-.51),localW);
 float abrasion=texture(stoneOrmTex,vec2(p.x*.206+p.z*.071,.165*p.z-.231*p.y)).r;
 float dark=1.-smoothstep(.146,.493,faults.g);
 float warm=smoothstep(.502,.778,faults.r*.788+grains.g*.39+.084*n.y);
 float stone=.58+.702*faults.g+.348*(grains.g-.5);
 vec3 c=mix(tone,vec3(.813,.703,.533),warm*.713)*stone;
 // White quartz running beside a fracture and dark, salt-wet toes.
 float band=abs(faults.g-.446+.042*(weather.x-.5));
 float quartz=(1.-smoothstep(.012,.043,band))*smoothstep(.311,.724,grains.g);
 c+=vec3(.107,.103,.096)*quartz;
 c*=mix(.867,1.039,abrasion)*(1.-.381*dark);
 float wet=1.-smoothstep(.196,1.317,world.y+.98*(grains.r-.532)+.53*(faults.g-.5));
 float moss=smoothstep(.458,.766,.561*n.y+.281*grains.g+.266*faults.g)*smoothstep(.63,.93,crown);
 c=mix(c,vec3(.246,.282,.121)*(.465+grains.g),moss*.47*(1.-warm));
 c*=mix(vec3(1.),vec3(.581,.671,.728),wet);
 vec3 b=vec3(weather.rg-.5,.116*(weather.b-.86))+.189*(faults.g-.54);
 n=normalize(n+2.147*(b-n*dot(n,b)));
 float sh=occlusion(world,.128);
 vec3 light=lightSurface(world,n,c,.086+.914*sh,.742+.258*sh);
 vec3 v=normalize(eye-world);
 light.rg*=1.-.103*smoothstep(.411,.812,max(light.r,light.g));
 light+=warmSun*pow(max(0.,dot(n,normalize(v+sun))),27.)*wet*sh*.212;
 light+=vec3(.019,.042,.046)*wet*max(0.,1.-n.y);
 result=vec4(haze(light,world),1.);
}`;
W.register('tidal',graniteVertex,graniteFragment);
W.register('tidalShadow',graniteVertex,'void main(){}');

// Bedding is continuous across the break. Paired notches in the section
// become gullies, with a different worn shoulder at either side of each one.
// The long axis runs along strike. Positive local z faces out to sea.
const sections=[
 [[.93,.39],[.96,-.43],[.51,-.79],[-.43,-.89],[-.97,-.33],[-.71,.66],
  [-.32,.89],[-.12,.57],[.04,.87],[.51,.74]],
 [[.98,.21],[.82,-.61],[.13,-.79],[-.57,-.69],[-.92,-.32],[-.95,.28],
  [-.29,.87],[.29,.84],[.49,.42],[.66,.59]],
 [[.91,.43],[.95,-.43],[.47,-.78],[-.14,-.66],[-.54,-.79],[-1,-.28],
  [-.92,.49],[-.36,.63],[-.21,.92],[.46,.68]],
 [[.94,.35],[.92,-.21],[.37,-.84],[-.69,-.52],[-.98,.17],[-.44,.92],[.46,.64]],
 [[.76,.36],[.96,-.54],[-.13,-.91],[-.82,-.26],[-.94,.28],[-.42,.58],[.33,.89]],
 [[.97,.42],[.79,-.51],[-.48,-.84],[-.99,-.14],[-.62,.61],[.31,.87]]
];
// Section, breadth, height, lateral and shoreward dip, cap width, albedo.
// The final row of each entry is the height of the fractured rim measured
// along each corner of its own section. Adjacent beds break at a step.
const forms=[
 [0,.89,1.67, .214,-.168,.751,[.519,.537,.563],[.943,1,.918,.657,.703,.481,.769,.542,.811,.922]],
 [1,.72,2.13,-.263,-.068,.617,[.438,.469,.498],[.481,.573,.866,.912,1,.937,.853,.71,.497,.572]],
 [2,.95,1.13,-.084,-.167,.833,[.611,.598,.568],[.711,.841,.553,.764,.972,1,.946,.817,.587,.523]],
 [3,.78,1.47, .161,-.225,.655,[.521,.492,.476],[1,.951,.778,.564,.463,.691,.872]],
 [4,.79,.74,-.191,-.077,.782,[.577,.578,.586],[.693,.778,.522,.81,1,.921,.766]],
 [5,.68,.96, .075,-.127,.593,[.488,.497,.502],[.594,.826,1,.801,.732,.58]]
];
function block(id,lite){
 const [index,depth,h,lean,dip,cap,albedo,heights]=forms[id];
 const outline=sections[index],n=outline.length,random=W.random(9049+id*827);
 const root=id<3?1.57:1.12;
 const corners=outline.map(([x,z],i)=>[x,z*depth,heights[i],random()-.5,random()-.5]);
 const pts=[],faces=[],tones=[];
 function ring(layer){
    const start=pts.length;
    for(const [x,z,f,a,b] of corners){
       const width=cap*(1+.264*a+.155*b);
       const r=layer===0?.915+.108*a:layer===1?1.04+.121*b:
          layer===2?width+.158+.21*b:width;
       const shift=[-.41,0,.667,1][layer];
       const y=layer===0?-root:layer===1?.18*b*h:
          layer===2?f*h*(.688+.247*a):f*h;
       pts.push([x*r+shift*lean,y,z*r+shift*dip]);
       tones.push([.683,.868,1.02,1.073][layer]*(1+.149*b));
    }
    if(start)for(let i=0;i<n;i++){
       const j=(i+1)%n;
       faces.push([start-n+i,start-n+j,start+i],[start+i,start-n+j,start+j]);
    }
 }
 ring(0);
 if(id<5)ring(1);
 if(id<3&&!lite||id===1)ring(2);
 const rim=pts.length;
 ring(3);
 const apex=pts.length;
 pts.push([lean,h*(id===1?.824:.791),dip],[0,-root,0]);
 tones.push(1.06,.47);
 for(let i=0;i<n;i++){
    const j=(i+1)%n;
    faces.push([rim+i,rim+j,apex],[j,i,apex+1]);
 }
 // A small amount of shared normal softens the arrises. The change in
 // plane across a fallen flake remains visible down to the water line.
 const m=W.craft(),smooth=pts.map(()=>[0,0,0]);
 const normals=faces.map(face=>{
    const [a,b,c]=face.map(i=>pts[i]);
    const normal=W.unit(W.cross(W.sub(b,a),W.sub(c,a)));
    for(const i of face)for(let k=0;k<3;k++)smooth[i][k]+=normal[k];
    return normal;
 });
 const shared=smooth.map(v=>W.unit(v));
 faces.forEach((face,j)=>{
    const f=.96+.079*random();
    const ids=face.map(i=>{
       const normal=W.unit(W.lerp(normals[j],shared[i],id===5?.36:.267));
       return m.vertex(pts[i],normal,[...albedo.map(c=>c*f*tones[i]),pts[i][1]/h]);
    });
    m.face(...ids);
 });
 return {m,root,h,crown:pts[apex],edge:pts.slice(rim,apex),
   radius:max(...pts.map(([x,,z])=>hypot(x,z)))};
}

// Locate each headland on the actual bed of the selected terrain grid.
// Every ray starts on dry ground and ends offshore, outside the estuary.
function shore(field,x,z,angle,limit){
 const u=sin(angle),v=cos(angle);
 let lo=0,hi=limit;
 for(let i=0;i<12;i++){
    const d=(lo+hi)*.5;
    if(field.height(x+u*d,z+v*d)>0)lo=d;
    else hi=d;
 }
 return [x+u*lo,z+v*lo];
}
function clear(x,z,r,isle){
 if(W.onKayaLanding(x,z,r+13.4))return false;
 if(isle){
    if(z+r>1506||W.kayaWalk(x,z)<r+17)return false;
    if(hypot(x-1010,z-1360)<r+28||hypot(x-1110,z-1230)<r+58)return false;
    return hypot(x-1190,z-1410)>r+61;
 }
 // Leave the complete river mouth open, including both sandy spits.
 if(x+r>26&&x-r<353)return false;
 if(abs(x-850)<38+r&&z-r<716)return false;
 if(abs(x+120)<100+r){
    if(z-r<854||abs(x+120)<9.31+r)return false;
    if(z+r>950&&abs(x+120)<14.42+r)return false;
 }
 return true;
}
W.tidelands=field=>{
 const lite=field.n===513;
 const blocks=forms.map((_,id)=>block(id,lite)),result=[];
 function region(isle){
    const feature=isle?'isle':'coast';
    const bounds=isle?[1062,0,1280,385]:[0,0,835,1879];
    const batches=blocks.map(b=>W.repeats(b.m,bounds,'tidal'));
    const garden=W.garden(field,isle?9478:9213),botany=W.random(isle?5927:7607);
    // Extra low plants on the ledges beside the Grand Gate. Keep their
    // random stream independent of the shoreline placements elsewhere.
    const seaGrass=W.garden(field,48004),cape=W.random(5429);
    function arbor(b,x,y,z,angle,s){
       const u=sin(angle),v=cos(angle);
       for(let k=0;k<(lite?4:6);k++){
          const j=Math.floor(cape()*b.edge.length);
          const rim=W.lerp(b.edge[j],b.edge[(j+1)%b.edge.length],cape());
          const [a,h,d]=W.lerp(b.crown,rim,.12+.872*cape());
          const X=x+s*(a*v+d*u),Y=y+s*h,Z=z+s*(d*v-a*u);
          if(Y<1.316||Y>14.55||Y<field.height(X,Z)||Z<892.96||abs(X+120)<35&&Z<918.68||abs(X+120)<11.445)continue;
          const w=min(5.338,s*(.338+cape()*.27));
          const tint=cape()<.38?seaGrass.olive:[.364,.453,.149];
          seaGrass.shrub(X,Y-.143*w,Z,w,w*(.423+cape()*.372),tint,k%8?null:seaGrass.petals[5],lite?3:5);
          if(k%2===0)seaGrass.tuft(X,Y,Z,w*.402,8,seaGrass.olive);
       }
    }
    function plant(b,x,y,z,angle,s){
       const u=sin(angle),v=cos(angle);
       const cx=b.crown;
       const col=botany()<.56?[.326,.408,.133]:[.226,.321,.126];
       const n=lite?3:5;
       for(let i=0;i<n;i++){
          // Anchor the roots on a barycentric point of a real cap facet.
          const j=Math.floor(botany()*b.edge.length);
          const onEdge=W.lerp(b.edge[j],b.edge[(j+1)%b.edge.length],botany());
          const [a,c,d]=W.lerp(cx,onEdge,(i?.35:.08)+.429*botany());
          const px=x+s*(a*v+d*u),py=y+s*c,pz=z+s*(d*v-a*u);
          if(py<2.2||py<field.height(px,pz))continue;
          if(i<2){
             const w=min(5.41,s*(.28+.31*botany()));
             garden.shrub(px,py-.114*w,pz,w,w*(.431+.189*botany()),col,null,lite?4:6);
          }else{
             const size=min(1.71,s*(.084+.082*botany()));
             garden.tuft(px,py-.028,pz,size,8,[.553,.571,.229]);
          }
       }
    }
    function place(id,x,z,yaw,s,peak,tint,green=false){
       const b=blocks[id],r=s*b.radius;
       if(!clear(x,z,r,isle))return;
       const bed=field.height(x,z);
       // No mass is suspended over deep water. The lowest face lies
       // under the sampled bed even at the foot of the Grand Gate.
       let top=min(peak,bed+s*(b.h+b.root-.148));
       if(abs(x+120)<64+r&&z-r<921)top=min(top,green?14.05:16.54);
       if(top<max(.052,bed+.112*s))return;
       const y=top-s*b.h;
       batches[id].add(x,y,z,yaw,s,tint);
       if(green&&top>3.74&&s>3.9)plant(b,x,y,z,yaw,s);
       if(!isle&&abs(x+120)<117&&z>881&&s>2.226&&top>1.96)arbor(b,x,y,z,yaw,s);
    }
    // Each cape follows one local set of tilted bedding planes. Fins
    // project from the massif, then fail into isolated benches and scree.
    function spur(x,z,angle,r,skew,seed){
       const random=W.random(seed),range=(a,b)=>a+(b-a)*random();
       const hand=random()<.5?-1:1;
       const u=sin(angle),v=cos(angle);
       const along=(a,d)=>[x+r*(a*v+d*u),z+r*(d*v-a*u)];
       const hue=range(.938,1.106);
       function piece(id,a,d,width,exposure,green=false){
          const [px,pz]=along(a,d),s=r*width;
          const yaw=angle+skew+range(-.246,.223)+(random()<.44?PI:0);
          const bed=field.height(px,pz);
          const peak=max(0,bed*.85)+blocks[id].h*s*exposure;
          place(id,px,pz,yaw,s,peak,hue*range(.856,1.109),green);
       }
       piece(random()<.54?0:2,0,range(-.51,-.14),range(.893,1.134),range(.64,.885),true);
       piece(1,hand*range(.52,.82),range(-.35,.32),range(.52,.793),range(.59,.88),random()<.34);
       piece(2,-hand*range(.856,1.194),range(-.39,.086),range(.61,.97),range(.59,.73),true);
       piece(3,hand*range(.94,1.65),range(.09,.72),range(.38,.593),range(.59,.94));
       piece(4,range(-.79,.82),range(.64,1.19),range(.66,.996),range(.32,.704));
       if(random()<.62)piece(0,range(-1.01,.381),range(.86,1.71),range(.39,.74),range(.31,.67));
       if(random()<.49)piece(4,range(-.57,.42),range(1.9,2.63),range(.55,.83),range(.19,.42));
       const count=lite?4:7;
       for(let i=0;i<count;i++){
          const a=range(-1.94,1.91),d=range(-.58,1.42);
          piece(i%3?4:3,a,d,range(.207,.507),range(.37,.96));
       }
       // Gravel gathers in pockets rather than lining every metre of beach.
       for(let j=0;j<3;j++){
          const a=(j%2?-1:1)*range(1.19,2.279),d=range(-.47,.29);
          for(let k=0;k<(lite?2:5);k++){
             const [px,pz]=along(a+range(-.297,.297),d+range(-.21,.22));
             const s=r*range(.026,.175),bed=field.height(px,pz);
             if(bed< -1.27||bed>6.94)continue;
             place(5,px,pz,range(-PI,PI),s,bed+range(.368,.778)*s,range(.756,1.123));
          }
       }
    }
    if(isle){
       // Coast bearings are measured east of south from the island interior.
       for(const [deg,r,skew] of [[47,14,.24],[54,8,-.58],[67,6,.19],[85,9,-.43],
          [92,15,-.21],[98,11,.58],[119,7,.21],[143,11,-.17],[154,17,.42],
          [165,9,.226],[188,14,-.43],[198,11,.38],[225,15,.46],[232,10,-.28],
          [244,18,.31],[257,12,-.46],[261,8,.33],[278,9,-.51],[290,16,.29],
          [297,11,-.64],[315,7,-.18],[324,10,.366]]){
          const a=deg*PI/180;
          spur(...shore(field,1062,1295,a,349),a,r,skew,13657+deg*3543);
       }
    }else{
       // Deliberately uneven intervals preserve the long crescent beaches
       // between the points. No placement seed depends on a frame or route.
       const coast=x=>shore(field,x,548,0,470)[1];
       for(const [x,r,skew] of [[-1692,9,.31],[-1614,18,-.57],[-1573,12,.31],
          [-1447,7,-.13],[-1360,11,.39],[-1318,19,.53],[-1293,9,.27],
          [-1161,14,-.63],[-1128,11,.58],[-964,7,.46],[-916,13,.243],
          [-879,17,-.51],[-854,9,-.338],[-719,6,-.24],[-634,9,.41],
          [-590,16,.36],[-548,12,-.35],[-521,7,.49],[-407,9,.18],
          [-351,14,-.67],[-334,7,.48],[-270,8,.23],[-225,13,.51],
          [-197,17,-.19],[-48,14,.52],[-24,9,-.33],[2,6,.46],
          [393,10,-.24],[433,7,.29],[509,13,.43],[547,10,.37],[607,6,-.71],
          [703,9,.19],[758,16,.53],[795,10,-.41],[907,11,.36],[954,15,.13],
          [982,9,-.53],[1074,7,.49],[1184,11,.21],[1216,17,-.52],[1262,11,.53],
          [1394,9,.26],[1501,11,-.34],[1542,15,.41],[1678,17,-.38],[1718,9,.29]]){
          const a=Math.atan2(coast(x-10)-coast(x+10),20);
          spur(x,coast(x),a,r,skew,66959+x*1387);
       }
       // The stairway descends through two shoulders of rock. These lobes
       // are set by crown elevation to follow the stone terraces, while
       // the detached teeth sit lower in the surf.
       for(const side of [-1,1]){
          const random=W.random(47833+side*17387);
          for(const [off,z,r,h,id,shrub] of [
            [64,872,11.7,15.6,2,1],[58,885,12.3,16,0,1],[46,893,11.3,14.9,0,1],
            [36,900,10.3,15.3,1,0],[43,905,9.7,12.8,0,1],[54,901,7.8,8.4,3,0],
            [64,897,9.2,7.2,2,1],[70,909,7.8,3.7,4,0],[53,916,9.7,4.5,2,0],
            [37,914,9.1,10.4,0,1],[29,920,9.4,14.2,1,1],[20,922,8.2,13.2,1,0],
            [26,928,8.6,9.4,0,1],[37,927,6.4,5.3,3,0],[45,929,8.6,2.9,4,0],
            [18,934,7.1,8.6,1,0],[25,939,6.6,5.2,0,0],[33,943,7.6,2.4,4,0],
            [17,944,6.8,4.2,1,0],[22,953,6.1,2.1,1,0]]){
             const x=-120+side*(off+random()*1.52);
             const pz=z+random()*2.73-1.287,yaw=side*(.21+.93*random());
             place(id,x,pz,yaw,r,h*(.916+.144*random()),.94+.24*random(),shrub);
             for(let i=0;i<4;i++){
                const a=yaw+i*1.71;
                const turn=yaw+random(),size=r*(.32+.37*random());
                const peak=h*(.243+.359*random()),tint=.823+.253*random();
                if(!lite||i<2)place(i%2?3:4,x+sin(a)*r*.92,pz+cos(a)*r*.911,turn,size,peak,tint);
             }
          }
       }
    }
    batches.forEach((b,id)=>{
       const m=b.finish();
       if(!m.instances)return;
       const drawSpan=id<3?[163,191,3750]:id<5?[83,156,2530]:[52,119,583];
       result.push({...m,feature,cluster:true,drawSpan,detail:'gneiss.jpg'});
    });
    for(const m of garden.finish(bounds))result.push({...m,feature});
    if(!isle)for(const m of seaGrass.finish([-120,9,917,148]))result.push({...m,feature});
 }
 region(false);
 region(true);
 return result;
};
})();
