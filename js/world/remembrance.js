'use strict';
// Private visitor display. No entry fields, images or textures are retained
// by the shared world, point picker, catalog, atlas, or common asset cache.
(() => {
const W=EV.world,G=W.exhibit;
const {at,bounds}=G,{sin,cos,PI}=Math,{span,TAU}=W;
const marble=[.922,.904,.824,41],patina=[.112,.228,.211,40],plinth=[.18,.252,.245,40],
      edge=[.638,.426,.217,42],brass=[.977,.777,.403,42],honey=[.913,.589,.264,42];

W.register('dedication',W.craftVertex,`in vec3 world,N;
in vec4 pigment;
out vec4 result;
void main(){
 vec3 n=normalize(N),v=normalize(eye-world);
 float sh=occlusion(world,.006);
 vec3 a=texture(wallTex,pigment.xy).rgb;
 // Gloss on the porcelain photograph falls away toward the inscription.
 float rim=pow(1.-abs(clamp(dot(v,n),-1.,1.)),4.);
 float porcelain=pigment.w;
 vec3 r=reflect(-v,n);
 vec3 c=mix(lightSurface(world,n,a,sh,.89),a,.48+.25*porcelain);
 c=mix(c,sky(r),(.013+.042*porcelain+.228*rim));
 c+=warmSun*pow(max(dot(v,reflect(-sun,n)),0.),71.)*.064*porcelain*sh;
 result=vec4(haze(c,world),1.);
}`);
W.register('dedicationShadow',W.craftVertex,'void main(){}');

// Use only local JPEG data made and validated by the book. Invalid or
// unsupported photographs keep the same sculpted pad as an empty frame.
async function inscription({name,years,portrait},signal){
 const width=1536,canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=1536;
 const ctx=canvas.getContext('2d',{alpha:false});
 let photo=false;
 if(portrait?.startsWith('data:image/jpeg;base64,')){
   const img=new Image();
   try{
     img.src=portrait;
     await img.decode();
     if(signal.aborted)return;
     const s=Math.min(img.naturalWidth,img.naturalHeight);
     ctx.drawImage(img,(img.naturalWidth-s)*.5,(img.naturalHeight-s)*.5,s,s,256,0,1024,1024);
     photo=true;
   }catch{}finally{img.removeAttribute('src')}
 }
 const varnish=ctx.createLinearGradient(0,1024,width,1536);
 varnish.addColorStop(0,'#193932');varnish.addColorStop(.51,'#122e28');varnish.addColorStop(1,'#213d34');
 ctx.fillStyle=varnish;ctx.fillRect(0,1024,width,512);
 const rng=W.random(681);
 for(let i=0;i<27000;i++){
    ctx.fillStyle=rng()<.5?'#a9a67614':'#06170e29';
    ctx.fillRect(rng()*width,1024+rng()*512,2+rng()*5,2+rng()*5);
 }
 ctx.textBaseline='middle';ctx.textAlign='center';
 function font(size){ctx.font=`500 ${size}px Georgia, "Times New Roman", serif`}
 function letter(text,mid,size,space){
    font(size);
    const w=ctx.measureText(text).width;
    if(w>space)font(Math.max(21,size*space/w));
    ctx.fillStyle='#001612';ctx.fillText(text,width*.5+2,mid+4,space);
    const g=ctx.createLinearGradient(0,mid-size*.42,0,mid+size*.42);
    g.addColorStop(0,'#fff4cc');g.addColorStop(.51,'#efd799');g.addColorStop(1,'#e2b564');
    ctx.fillStyle=g;ctx.fillText(text,width*.5,mid,space);
 }
 const title=(name||'Forever loved').trim().toUpperCase();
 const dates=(years||'').trim().toUpperCase();
 font(109);
 if(ctx.measureText(title).width>1360){
    const letters=Array.from(title),mid=Math.floor(letters.length*.5);
    let cut=mid;
    for(let j=0;j<letters.length*.21;j++){
       if(letters[mid+j]===' '){cut=mid+j;break}
       if(letters[mid-j]===' '){cut=mid-j;break}
    }
    letter(letters.slice(0,cut).join('').trim(),dates?1138:1194,141,1392);
    letter(letters.slice(cut).join('').trim(),dates?1282:1366,141,1392);
 }else letter(title,dates?1208:1292,192,1382);
 if(dates)letter(dates,1430,86,1260);
 return {canvas,photo};
}

function monument(photo){
 const m=W.craft(),face=W.craft(),{box,ball,tube,quad,tri}=m;
 const y0=1.123,r=.754;
 function slab(radius,base,z,depth,c){
   const arc=span(62,t=>at(radius*cos(t*PI),y0+radius*sin(t*PI),z));
   const ring=[at(radius,base,z),...arc,at(-radius,base,z)];
   const back=ring.map(([x,y,d])=>[x,y,d-depth]);
   for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length;
      tri(at(0,y0,z),ring[i],ring[j],c,[0,0,1]);
      tri(at(0,y0,z-depth),back[j],back[i],c,[0,0,-1]);
      quad(ring[i],back[i],back[j],ring[j],c);
   }
 }
 function trim(radius,base,z,w,c){
    const arc=span(72,t=>at(radius*cos(t*PI),y0+radius*sin(t*PI),z));
    tube([at(radius,base,z),...arc,at(-radius,base,z)],w,c,10);
 }
 // Recessed double cornice, rounded side returns and a polished stone sill.
 box(...at(0,-.045,0),2.054,.112,1.123,plinth);
 box(...at(0,.067,0),2.004,.045,1.05,marble);
 box(...at(0,.112,0),1.922,.033,.955,edge);
 box(...at(0,.145,0),1.881,.041,.931,patina);
 box(...at(0,.186,0),1.796,.047,.916,plinth);
 slab(r,.212,.132,.338,patina);
 trim(r-.009,.22,.129,.022,marble);
 trim(r-.009,.22,-.202,.02,plinth);
 slab(.711,.218,.151,.031,marble);
 trim(.68,.22,.151,.008,brass);
 trim(.656,.22,.151,.005,edge);
 // Both sides have a continuous rolled bronze border and laurel sprays.
 const medallion=1.246;
 const ring=(radius,z,weight,c)=>tube(span(84,t=>at(radius*cos(t*TAU),medallion+radius*sin(t*TAU),z)),weight,c,9);
 for(const side of [-1,1]){
    const z=side===1?.158:-.211;
    ring(.398,z,.012,edge);
    ring(.367,z,.019,brass);
    ring(.347,z,.009,patina);
    for(const s of [-1,1]){
       const branch=t=>[s*(.126+.441*sin(t*1.92)),.763+.761*t,z+.004*side];
       tube(span(28,t=>at(...branch(t))),t=>.011*(1.-.65*t),edge,7);
       for(let i=0;i<11;i++){
          const t=(i+.5)/12,[x,y,d]=branch(t);
          const a=s*(.34+.51*cos(t*2.4)+(i%2?.59:-.57));
          const l=.144-.032*t,w=.034-.011*t;
          const leaf=(u,v,k)=>at(x+l*u*sin(a)+w*v*cos(a),y+l*u*cos(a)-w*v*sin(a),d+side*k);
          const root=leaf(0,0,0),tip=leaf(1,0,.011),mid=leaf(.46,0,.026);
          for(const q of [-1,1]){
             const c=q===1?brass:honey,b=leaf(.41,q,.009);
             tri(root,b,mid,c);tri(b,tip,mid,c);
          }
          if(i%3===1)ball(...at(x,y,d+side*.018),.023,.023,.025,brass,10,6);
       }
    }
    if(side<0||!photo){
       // A small cast paw stands proud of the stone when there is no photo.
       const height=medallion-.086;
       for(const q of [-1,1]){
          ball(...at(q*.082,height-.028,z),.109,.088,.046,edge,22,11);
          ball(...at(q*.075,height+.236,z),.065,.091,.047,brass,18,11);
          ball(...at(q*.204,height+.145,z),.055,.077,.042,brass,16,10);
       }
       ball(...at(0,height+.008,z+.012*side),.123,.126,.049,honey,24,14);
    }else{
       const uv=(x,y)=>face.vertex(at(.354*x,medallion+.354*y,z+.003),[0,0,1],[.5+x/3,(1-y)/3,0,1]);
       const center=uv(0,0);
       for(let i=0;i<=96;i++){
          const j=uv(cos(TAU*i/96),sin(TAU*i/96));
          if(i)face.face(center,j-1,j);
       }
    }
 }
 // Green enamel inset under the medallion. Do not place the private
 // inscription on the reverse face or bake its pixels into any mesh.
 box(...at(0,.291,.149),1.221,.46,.035,edge);
 box(...at(0,.305,.174),1.193,.432,.015,brass);
 const uv=(x,y,u,v)=>face.vertex(at(x,y,.192),[0,0,1],[u,v,0,0]);
 const k=uv(-.584,.32,0,.998);
 uv(.584,.32,1,.998);uv(.584,.721,1,.669);uv(-.584,.721,0,.669);
 face.face(k,k+1,k+2);face.face(k,k+2,k+3);
 for(const x of [-.557,.557])for(const y of [.344,.699])ball(...at(x,y,.194),.009,.009,.006,brass,10,6);
 return [m.finish({key:'hewn',bounds}),face.finish({key:'dedication',detail:'privateInlay',bounds})];
}
function tennisBall(){
 const m=W.craft(),x=.729,y=.361,z=.324,r=.128;
 const wool=[.723,.847,.132,41];
 m.ball(...at(x,y,z),r,r,r,wool,44,28);
 const seam=span(148,t=>{
    const p=t*TAU,v=.73*cos(p*2+.44),u=Math.sqrt(1-v*v),d=r+.0009;
    return at(x+d*u*sin(p),y+d*v,z+d*u*cos(p));
 });
 m.tube(seam,.0052,marble,7);
 return m.finish({key:'hewn',bounds});
}
G.dedication=async(data,signal)=>{
 const ink=await inscription(data,signal);
 if(!ink||signal.aborted)return;
 return {texture:ink.canvas,pieces:monument(ink.photo),ball:tennisBall(),photo:ink.photo};
};
})();
