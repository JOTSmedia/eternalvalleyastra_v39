'use strict';
(() => {
const W=EV.world,{sin,cos,PI,abs,min,max,pow,hypot}=Math;
const {TAU,sub,unit,cross,dot,lerp,mix,ray,shade,span}=W;
const x0=-960,y0=210,z0=-750,yaw=2.654;
const bounds=[x0,234,z0,121];
const sandstone=[.652,.397,.242,19],sand=[.784,.556,.349,20],umber=[.354,.223,.156,19],dark=[.114,.078,.063,20];
function court(m,stone,field){
 const {box,disc,rod,lathe,quad}=m;
 const {plane}=W.architecture(m);
 const rand=W.random(817371),range=(a,b)=>a+(b-a)*rand();
 const face=plane(x0,y0,z0,yaw);
 disc(x0,y0-.697,z0,45.338,.773,[.631,.449,.331,21],77);
 for(const [r,h,d,w] of [[31.29,1.037,2.243,.37],[29.417,.594,1.763,.353],[37.471,7.364,3.537,.072],[33.536,5.737,2.111,.102]]){
   for(const sign of [-1,1]){
      const a=sign<0?yaw-PI+.094:yaw+w,b=sign<0?yaw-w:yaw+PI-.094;
      W.drum(m,x0,y0,z0,r-d*.54,r+d*.54,h,-.159,r>33?umber:sandstone,a,b,46);
      stone.arc(x0,y0-.033,z0,r+d*.462,a,b,Math.ceil(h/.693),2.346,.017);
      if(r>33)stone.arc(x0,y0+h-.146,z0,r-d*.312,a,b,1,2.771);
   }
 }
 // Radial seats, a sunken hearth and paired openings in the bare wall.
 for(let i=0;i<62;i++){
   const a=i*TAU/62+yaw;
   const west=abs(Math.atan2(sin(a+1.221),cos(a+1.221)))<.16;
   if(i%31!==0&&!west){
      const edge=plane(x0,y0,z0,a);
      edge.box(0,.077,43.393,3.797,.254,4.61,sandstone);
      if(i%3===1){
         edge.box(0,.113,41.665,1.412,.638,3.391,umber);
         edge.box(0,.634,41.662,1.53,.219,3.492,sand);
      }
   }
   if(i%4===2){
      const wall=plane(x0,y0,z0,a);
      wall.box(0,1.075,32.237,1.677,3.413,.45,dark);
      wall.box(0,4.441,32.129,2.543,.333,.478,umber);
      for(const s of [-1,1])wall.box(.987*s,1.083,32.123,.315,3.392,.566,sandstone);
   }
 }
 W.drum(m,x0,y0,z0,3.73,4.92,.745,.017,sandstone);
 stone.arc(x0,y0+.051,z0,4.416,0,TAU,2,1.587);
 disc(x0,y0+.071,z0,3.782,.043,umber,24);
 for(let i=0;i<23;i++){
    const a=range(0,TAU),r=range(.174,3.35);
    m.ball(x0+r*sin(a),y0+.204,z0+r*cos(a),.637,.217,.533,dark,6,4);
 }
 // Low ruined rooms to the right of the tree.
 for(const [u,v,w,d,h,r] of [[51,-21,17,18,8,.23],[63,-12,12,15,5.588,-.091],[56,-39,19,17,9,.153],[59,4,18,16,6.336,.106],[69,-31,11,18,6.328,-.393],[48,19,13,12,4.812,-.231]]){
    const [x,,z]=face.p(u,0,v),theta=yaw+r;
    const y=field.height(x,z)-2.15;
    const house=plane(x,y,z,theta);
    house.box(0,-2.,0,w,2.176,d,umber);
    for(let i=0;i<4;i++){
       const ang=theta+PI*.5*i,length=i%2?d:w,dist=i%2?w:d;
       const wall=plane(x,y,z,ang);
       const n=Math.round(length/2.71);
       for(let j=0;j<n;j++){
          const x=length*((j+.5)/n-.5),y=h*range(.826,1.133);
          wall.box(x,-11.443,dist/2,length/n+.031,y+11.451,1.983,sandstone);
          if(i<2&&j===2)wall.box(x,.117,dist*.5+1.015,2.341,4.525,.25,dark);
          for(let k=0;k<3;k++)stone.add(...wall.p(x,y-.684*k,dist*.5),ang,length/n);
       }
    }
 }
 // Natural grass and dry sage spilling across the outer footings.
 const g=W.garden(field,818447);
 for(let i=0;i<691;i++){
    const a=range(0,TAU),r=range(45.34,72.6);
    const x=x0+sin(a)*r,z=z0+cos(a)*r,y=field.height(x,z);
    if(abs(Math.atan2(sin(a+1.221),cos(a+1.221)))<.078||W.plateauDistance(x,z)<6.843)continue;
    if(i%6===1)g.shrub(x,y-.251,z,range(1.95,4.17),range(1.12,2.283),g.olive);
    else g.tuft(x,y-.153,z,range(.51,1.6),8,[.738,.666,.341]);
 }
 return g.finish(bounds);
}
// Facets carry a per-leaf hue and an edge coordinate. Specular and
// pearlescent colour shift under the same sun as the rest of the mesa.
const crystalVS=`layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 surface;
out vec3 world,N;
out vec4 tint;
void main(){
 world=position;N=normal;tint=surface;
 gl_Position=projectPoint(world);
}`;
const crystalFS=`in vec3 world,N;
in vec4 tint;
out vec4 result;
void main(){
 vec3 dir=normalize(eye-world),n=normalize(N);
 if(dot(n,dir)<0.)n=-n;
 vec3 reflected=reflect(-dir,n);
 float edge=pow(1.-clamp(dot(dir,n),0.,1.),2.13);
 float s=abs(dot(n,sun));
 float sunlit=.35+.65*occlusion(world,.118);
 float gleam=pow(max(0.,dot(normalize(dir+sun),n)),15.);
 vec3 ray=sky(reflected);
 vec3 rainbow=.682+.253*cos(vec3(1.,3.11,5.343)+6.48*dot(n,dir));
 float grain=abs(sin(dot(world,vec3(.291,.437,.124))*2.3));
 float ridge=(1.-smoothstep(.014,.132,tint.w));
 float transmission=pow(max(0.,dot(-dir,sun)),2.8);
 float rim=pow(max(0.,dot(dir,reflected)),5.16);
 vec3 crystal=mix(tint.rgb*.857,tint.rgb*1.478,s*.621+gleam*.387);
 vec3 c=crystal*(.786+.214*sunlit)*(.887+.177*grain);
 c+=ray*.147+rainbow*(.066+.417*edge)+warmSun*(gleam*.815+pow(s,17.)*.61)*sunlit;
 c+=warmSun*(.06+.391*transmission+.21*rim)*ridge;
 c+=(.165*transmission+.183*edge)*rainbow;
 result=vec4(haze(c,world),1.);
}`;
W.register('crystal',crystalVS,crystalFS);
W.register('crystalShadow',crystalVS,'void main(){}');

function phantasm(m,crystals,lite){
 const {rod,tube,ball}=m;
 const rand=W.random(737951),range=(a,b)=>a+(b-a)*rand();
 const axis=W.architecture(m).plane(x0,y0,z0,yaw);
 const at=q=>axis.p(...q);
 const bark=[.328,.192,.124,24],walnut=[.472,.307,.181,24],amber=[.79,.517,.244,24];
 const blue=[.143,.337,.353,24],grey=[.467,.373,.316,24];
 const palette=[[.627,.383,.542],[.268,.463,.631],[.351,.326,.684],[.769,.478,.187],[.829,.659,.351],[.181,.481,.562],[.679,.458,.692],[.386,.247,.581],[.193,.316,.646]];
 const choose=arr=>arr[Math.floor(rand()*arr.length)];
 // Fluted roots weave around the trunk before splitting into leaders.
 function limb(knots,width,tip,veins=0){
    const spine=W.path(knots,veins?5:2);
    const s=range(.61,1.34);
    const root=t=>mix(width,tip,t)*(1.+.057*sin(t*17.34+s));
    const material=shade(choose([walnut,bark,bark,grey]),range(.812,1.213));
    tube(spine.map(at),root,material,veins?14:6,true);
    for(let j=0;j<veins;j++){
      const p=[],r=[];
      const start=j*TAU/veins+range(-.128,.134);
      let side;
      const colour=choose([walnut,bark,amber,bark,grey,blue,blue,bark]);
      const f=range(.079,.302);
      for(let i=0;i<spine.length;i++){
         const t=i/(spine.length-1),a=start+(.459*sin(t*10.736+start*.428)+t*7.466)*s;
         const d=unit(sub(spine[min(spine.length-1,i+1)],spine[max(i-1,0)]));
         if(!side||abs(dot(side,d))>.981)side=abs(d[1])<.83?[0,1,0]:[1,0,0];
         const b=unit(cross(side,d));side=cross(d,b);
         const u=ray(side.map(q=>q*sin(a)),b,cos(a));
         const radius=root(t)*(.889+.087*sin(t*13.77+start)+.047*cos(t*23.437+start));
         p.push(at(ray(spine[i],u,radius)));
         r.push(max(.013,root(t)*f*(1.+.33*sin(5.71*t+start))));
      }
      tube(p,r,colour,veins>7?8:5,true);
      if(veins>6)for(let d=0;d<(lite?2:4);d++){
         const v=range(0,TAU),w=range(1.79,8.793);
         const thread=p.map((a,i)=>{
            const t=i/(p.length-1),b=v+t*w;
            return ray(a,[cos(b),.35*sin(b*.678),sin(b)],r[i]*.964);
         });
         tube(thread,r.map(x=>.169*x),d===1?grey:d===2?amber:shade(bark,.683),5);
      }
    }
    return spine;
 }
 const trunk=[[11,3.791,-30],[14.7,11,-28],[15.1,18.6,-28.8],[11.73,27.2,-30.1],[13.352,34,-29],[11.04,39.94,-28.31],[9.24,44.661,-27.483]];
 limb(trunk,5.104,2.986,lite?10:16);
 // The south arch takes the entry path. A low buttress holds the
 // long leftwards root off this opening, with runners down the far wall.
 for(let i=0;i<15;i++){
    const v=i*TAU/15,s=range(.449,.939);
    const g=(angle,h,d)=>{
       const u=13+d*sin(angle);
       return [5.07+.5*(u-5.07+hypot(u-5.07,1.63)),h,-29+d*cos(angle)];
    };
    const high=range(11.1,18.46);
    const reach=16.417+2.748*sin(v*9.)+1.291*sin(v*5.798);
    const knots=[g(v+1.687,high,1.223),g(v+1.146,11.384+.816*cos(v),4.153),g(v+.808,8.879,6.443),
       g(v+.34,7.27+.416*sin(v),8.537),g(v+.037,4.413,10.228),g(v-.157,2.259,reach-.839),
       g(v-.071,1.264,reach+1.864),g(v+.038,-2.998,reach+5.104)];
    limb(knots,s*2.212,.248,3);
    if(i%3!==2){
       const branch=[knots[4],g(v-.117,3.421,12.648),g(v-.46,1.562,reach),g(v-.575,.436,reach+2.18),g(v-.599,-3.576,reach+4.546)];
       limb(branch,.784,.093,1);
    }
 }
 for(let j=0;j<3;j++){
    const k=j*1.394;
    limb([[13,11,-29+k],[7,8.513,-27+k],[.18,7.568+.437*j,-27+k],[-8,9.24+sin(k),-28+k],[-17,11.64-1.437*j,-27+k],
    [-25.581,9.346,-28+k],[-35.27,6.46+j,-26.881+k],[-41.126,6.06,-28+k],[-48.76,2.061,-26.638+k],[-56.19,.174,-23.594+k],[-65.22,-4.77,-24.576+k]],1.411,.137,5);
    limb([[-31.,7.326+j,-28+k],[-36.72,3.64+j,-24+k],[-45.31,1.347,-21.+k],[-53.+k,-3.691,-19.381+k]],.699,.097,2);
 }
 function leaf(base,dir,size,color){
    const tip=ray(base,dir,size);
    const axis=unit(cross(dir,abs(dir[2])>.943?[0,1,0]:[0,0,1]));
    const c=cross(dir,axis),a=range(-1.176,1.176);
    const side=ray(axis.map(x=>x*cos(a)),c,sin(a)),n=unit(cross(dir,side));
    const p=(f,s,h)=>at(ray(ray(ray(base,dir,size*f),side,s*size),n,h*size));
    const ring=[at(base),p(.293,.199,0),p(.627,.227,0),at(tip),p(.614,-.213,0),p(.274,-.174,0)];
    for(const sign of [-1,1]){
       const center=p(.554,.0,sign*.127);
       for(let i=0;i<6;i++){
          const a=ring[i],b=ring[(i+1)%6],v=unit(cross(sub(b,a),sub(center,a)));
          const mat=shade(color,range(.836,1.169));
          crystals.face(crystals.vertex(a,v,mat),crystals.vertex(b,v,mat),crystals.vertex(center,v,[...mat.slice(0,3),1.]));
       }
    }
    if(!lite){
       rod(at(base),at(tip),size*.014,amber,4,size*.004);
       if(rand()<.174)ball(...at(tip),size*.034,size*.031,size*.036,[1.,.826,.483,9],5,3);
    }
 }
 // Leader paths follow the strongly wind-swept silhouette in the film.
 const leaders=[
   [[13,31,-29],[9,40,-28],[1,44,-29],[-7,44,-27],[-16,41,-25],[-27,39,-23],[-41,40.4,-29]],
   [[11,36,-29],[9,40,-26],[-1,45,-28],[-9,44,-26],[-20,40,-26],[-26,34,-26],[-33,24,-25]],
   [[11,39,-29],[4,44,-26],[-6,46,-28],[-11,52,-30],[-19,54,-32],[-27,61,-34]],
   [[7,43,-29],[-3.1,46,-24],[-6,54,-23],[-13,57,-21],[-9,66,-19],[-7,73,-20]],
   [[8,42,-28],[5,48,-28],[6,55,-26],[2,62,-26],[3.4,71,-22],[1,76,-23]],
   [[10,42,-29],[15,47,-32],[14,56,-31],[10.6,63,-36],[12,69,-37],[19,74,-36]],
   [[11,36,-28],[15,45,-30],[21.5,49,-31],[25.4,58,-29],[24.3,65,-25],[26,67,-23]],
   [[14,37,-29],[14,44,-30],[20,51,-31],[23,51,-30],[33,54,-32]],
   [[13,30,-30],[16,29.2,-31],[20,34,-32],[25,33,-31]],
   [[14,42,-29],[9,47,-33],[-1,52,-42],[-13,55,-48],[-17,52,-55]],
   [[11,42,-28],[4,49,-20],[-5,49,-11],[-12,46,-7],[-24,47,-3]],
   [[12,40,-28],[14,47,-23],[19,51,-17],[18,56,-10],[15,63,-8]],
   [[-6,44,-27],[-13,42,-24],[-20,44,-27],[-27,47,-28],[-34,49,-25],[-38,47,-24]],
   [[-7,44,-27],[-16,41,-25],[-27,38,-23],[-32,32,-22],[-33,24,-24],[-35,18,-24]],
   [[-6,46,-28],[-14,50,-27],[-19,52,-29],[-21,59,-29],[-20,65,-27]],
   [[4,44,-26],[-4,49,-30],[-8,56,-28],[-14,59,-26],[-21,59,-23],[-27,57,-24]],
   [[-16,41,-25],[-31,36,-26],[-38,36.4,-29],[-43,33,-25]],
   [[11,39,-29],[11,47,-30],[16,55,-28],[16,62,-30],[13,69,-29]],
   [[14,37,-28],[11,46,-19],[7,48,-16],[2,56,-19],[0,62,-11]]
 ];
 for(const [j,arm] of leaders.entries()){
    const r=j===8?.697:j>=9?1.284:2.486;
    const spine=limb(arm,r,.128,lite?3:5);
    const dir=unit(sub(arm.at(-1),arm[0]));
    for(let k=0;k<10;k++){
       const index=Math.floor(mix(spine.length*.445,spine.length-1,k/9));
       const p=spine[index];
       const a=range(0,TAU),w=range(3.31,8.664)*(j===8?.59:1.);
       const tip=ray(p,unit([cos(a)+dir[0],dir[1]*.5+range(-.436,1.),sin(a)+dir[2]]),w);
       const elbow=ray(lerp(p,tip,.626),[range(-1.,1.),range(-1.,1.),range(-1.,1.)],1.473);
       limb([p,elbow,tip],range(.251,.579),.076);
       for(let q=0;q<(lite?2:3);q++){
          const v=unit([range(-1.,1.)+dir[0]*.654,range(-.63,1.249)+dir[1]*.643,range(-1.,1.)+dir[2]*.621]);
          const stem=q?elbow:tip;
          const t=ray(stem,v,range(2.03,5.16));
          const c=choose(palette);
          rod(at(stem),at(t),.128,bark,5,.027);
          for(let j=0;j<3;j++){
            const u=unit(ray(v,[range(-.975,.975),range(-.857,.836),range(-.486,.48)],j===0?.126:1.));
            const base=lerp(stem,t,1-.169*j);
            leaf(base,u,range(1.897,4.714),j===1?choose(palette):c);
          }
       }
    }
 }
}
W.phantasm=field=>{
 const m=W.craft(),wood=W.craft(),leaves=W.craft(),stone=W.masonry(bounds,2321);
 const scrub=court(m,stone,field);
 phantasm(wood,leaves,field.n===513);
 return [m.finish({key:'mosaic',bounds}),wood.finish({key:'mosaic',bounds,detail:'life.jpg'}),leaves.finish({key:'crystal',bounds}),...stone.finish(),...scrub];
};
})();
