'use strict';
(() => {
const W=EV.world,{sin,cos,abs,sqrt,min,max,PI,pow}=Math;
const {TAU,clamp,mix,lerp,sub,cross,unit,ray,path,span,palette:C,shade}=W;
const cen=[1010,32,1360],turn=-.75*PI,feet=35.62;
const at=(x,y,z,a=turn)=>[cen[0]+x*cos(a)+z*sin(a),y,cen[2]+z*cos(a)-x*sin(a)];
const smooth=(a,b,x)=>{const v=clamp((x-a)/(b-a),0,1);return v*v*(3-2*v)};
const yaw=.404,tilt=-.158;
function repose(x,y,z){
 const t=smooth(7.06,11.891,y)*smooth(-1.61,1.1,z),a=yaw*t;
 const b=tilt*t,v=y-12.458,w=z-4.624,u=w*cos(b)-v*sin(b);
 return at(x*cos(a)+u*sin(a)+.226*t,feet+12.458+v*cos(b)+w*sin(b),4.624+u*cos(a)-x*sin(a));
}
// One surface across the joints, with the local coordinates retained for
// the direction of the engraved fur and the markings of this particular dog.
function skin(m){
 const {dims,origin,step,points}=W.hound;
 const strides=[dims[1]*dims[2],dims[2],1];
 const span=strides[0]*2;
 const cells=new Int32Array(span);
 const {face,vertex}=m;
 const map='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 const alphabet=new Uint8Array(128);
 for(let i=0;i<64;i++)alphabet[map.charCodeAt(i)]=i;
 let index=0,buffer=0,bits=0,offset=0;
 function byte(){
    while(bits<8){
       buffer=(buffer<<6)|alphabet[points.charCodeAt(index++)];bits+=6;
    }
    bits-=8;return (buffer>>bits)&255;
 }
 const length=points.length*3/4-(points.endsWith('==')?2:points.endsWith('=')?1:0);
 let read=0;
 while(read<length){
    let b=0,s=0;
    do{
       b=byte();offset+=(b&127)<<s;s+=7;read++;
    }while(b&128);
    const tag=byte();
    const x=origin[0]+(Math.floor(offset/strides[0])+byte()/255)*step;
    const y=origin[1]+(Math.floor(offset/strides[1])%dims[1]+byte()/255)*step;
    const z=origin[2]+(offset%dims[2]+byte()/255)*step;
    read+=4;
    const i=vertex(repose(x,y,z),[0,0,0],[x,y,z,0]);
    cells[offset%span]=i;
    for(let a=0;a<3;a++)if(tag&(1<<a)){
       const r=strides[(a+1)%3],t=strides[(a+2)%3];
       const j=cells[(offset-r)%span],k=cells[(offset-r-t)%span],l=cells[(offset-t)%span];
       if(tag&8){face(i,j,k);face(i,k,l)}
       else {face(i,k,j);face(i,l,k)}
    }
 }
 return m.count();
}
function normals({vertices:v,indices:tris},count){
 const end=count*10;
 for(let j=0;j<tris.length;j+=3){
    const a=tris[j]*10,b=tris[j+1]*10,c=tris[j+2]*10;
    if(a>=end)break;
    const u=v[b]-v[a],p=v[b+1]-v[a+1],s=v[b+2]-v[a+2];
    const r=v[c]-v[a],q=v[c+1]-v[a+1],t=v[c+2]-v[a+2];
    const x=p*t-s*q,y=s*r-u*t,z=u*q-p*r;
    for(let k=j;k<=j+2;k++){
       const i=tris[k]*10+3;
       v[i]+=x;v[i+1]+=y;v[i+2]+=z;
    }
 }
 for(let i=3;i<end;i+=10){
    const n=Math.hypot(v[i],v[i+1],v[i+2]);
    if(n>1e-8){v[i]/=n;v[i+1]/=n;v[i+2]/=n}
    else v[i+1]=1;
 }
}
// Along an oblique section through the actual ruff, measured in the
// unturned coordinates of the sculpt. The back slopes more steeply
// than the throat. Repose the strap and its fittings with the same neck.
function collar(m,lite){
 const edge=[.169,.166,.133,1];
 const brass=[.782,.567,.263,7],steel=[.259,.266,.239,7],gold=[.941,.659,.219,7];
 const r=[2.74,2.74,2.727,2.79,2.718,2.641,2.577,2.504,2.432,2.423,2.405,2.441,2.46];
 const strap=(a,h,raised=0)=>{
    const k=Math.acos(cos(a))/PI*12,i=min(11,Math.floor(k));
    const radius=mix(r[i],r[i+1],k-i)+h*(.065-.597*smooth(.5,2.72,k*PI/12))+.108+raised;
    const z=radius*cos(a),x=radius*sin(a);
    return repose(x,10.16-z*.391+h+.053*x,z+4.03);
 };
 const seg=lite?72:112;
 const ring=(h,r)=>span(seg+1,t=>strap(t*TAU,h,r));
 let first;
 for(const [h,thickness] of [[-.308,-.157],[-.308,-.04],[-.284,.0],[.284,.0],[.308,-.04],[.308,-.157]]){
    const n=m.count();
    for(let i=0;i<=seg;i++){
       const a=TAU*i/seg,pt=strap(a,h,thickness);
       const N=unit(cross(sub(strap(a+.003,h),strap(a-.003,h)),sub(strap(a,h+.01),strap(a,h-.01))));
       m.vertex(pt,N,[a*2.66,h,0,6]);
    }
    if(first!==undefined)m.bridge(first,n,seg+1,false);
    first=n;
 }
 for(const side of [-1,1])m.tube(ring(.294*side,-.021),.029,edge,7);
 // A rounded metal slider and a second webbing keeper.
 const buckle=(a,w,mat)=>{
    const corner=(s,d)=>[[s*(w-.124),d*.363],[s*(w-.046),d*.346],[s*w,d*.282],[s*w,.151*d]];
    const c=[...corner(1,1),...corner(1,-1).reverse(),...corner(-1,-1),...corner(-1,1).reverse()];
    const p=([u,v])=>strap(a+u/2.77,v,.07);
    m.tube([...c,c[0]].map(p),.052,mat,9);
    m.rod(p([0,.347]),p([0,-.347]),.055,mat,9);
 };
 buckle(-.286,.322,steel);buckle(.228,.174,edge);
 for(const a of [-.656,.542]){
    for(const side of [-1,1]){
       const h=side*.146;
       m.ball(...strap(a,h,.012),.042,.042,.042,brass,9,6);
    }
 }
 // Two interlinked rings and a plain, beveled brass tag. No inscription.
 const a=-.669;
 const center=strap(a,-.272,.13);
 const normal=unit(sub(strap(a,-.21,.44),strap(a,-.21)));
 const right=unit(cross([0,1,0],normal));
 const label=(u,v,d)=>ray(ray(ray(center,right,u),normal,d),[0,1,0],v);
 const hoop=(v,d,s,flat)=>m.tube(span(25,t=>{
    const x=s*sin(t*TAU);
    return label(flat?x:0,v+s*cos(t*TAU),d+(flat?0:x));
 }),.026,brass,8);
 hoop(-.018,-.049,.173,false);
 hoop(-.274,.046,.143,true);
 const shape=[[-.177,.315],[-.114,.346],[.114,.346],[.18,.323],[.289,.175],[.293,-.191],[.253,-.27],[.137,-.319],[-.139,-.319],[-.258,-.269],[-.291,-.185],[-.294,.156]];
 const plate=(u,v,d)=>label(u-.22*v,v+.22*u-.666,d+.066);
 for(const side of [-1,1]){
    const line=(i,k=.918,z=.042*side)=>plate(shape[i][0]*k,shape[i][1]*k,z);
    for(let i=0;i<shape.length;i++){
       const j=(i+1)%shape.length;
       if(side===1)m.tri(plate(0,0,.042),line(j),line(i),gold,normal);
       else m.tri(plate(0,0,-.042),line(i),line(j),brass,normal.map(v=>-v));
       m.quad(line(i),line(j),line(j,1,0),line(i,1,0),brass);
    }
 }
 m.ball(...plate(0,.259,.05),.044,.044,.033,steel,10,7);
}
function husky(lite){
 const m=W.craft(),{ball,tube}=m;
 const count=skin(m);
 const dark=[.054,.049,.053,1],pupil=[.024,.021,.028,2];
 const oval=(x,y,z,rx,ry,rz,col,a=0,n=20)=>ball(...repose(x,y,z),rx,ry,rz,col,n,Math.ceil(n*.63),turn+yaw+a);
 const line=(pts,r,color=dark)=>tube(path(pts,4).map(p=>repose(...p)),r,color,7);
 // Rounded nose leather with a broad top and a narrower base. Retain
 // the local position across lobes for the asymmetric rose marking.
 const nose=(x,y,z,a,b,c)=>{
    const n=32,k=19;
    let prev;
    for(let i=0;i<=k;i++){
       const f=PI*i/k,S=sin(f),T=cos(f),first=m.count();
       for(let j=0;j<n;j++){
          const u=S*sin(TAU*j/n),v=S*cos(TAU*j/n);
          const X=x+u*a*(1+.157*T),Y=y+b*T,Z=z+c*v;
          const p=repose(X,Y,Z);
          const normal=unit(sub(repose(X+.1*u/a,Y+.1*T/b,Z+.1*v/c),p));
          m.vertex(p,normal,[X,Y,Z,5]);
       }
       if(i)m.bridge(prev,first,n);
       prev=first;
    }
 };
 nose(0,12.044,8.462,.477,.321,.314);
 nose(0,11.909,8.533,.358,.255,.243);
 line([[0,11.379,8.286],[0,11.487,8.494],[0,11.68,8.686]],.023);
 for(const d of [-1,1]){
    nose(d*.269,12.064,8.464,.224,.241,.226);
    oval(d*.268,12.021,8.707,.118,.071,.041,pupil,d*.438,16);
    line([[d*.213,11.992,8.72],[d*.302,12.043,8.704],[d*.384,12.061,8.637],[d*.424,12.096,8.591]],
       t=>.009+.029*sin(t*PI),pupil);
    // The almond profile is modelled as a small cornea between two
    // tapered rims. Render iris, pupil, reflection and shadow on it.
    const edge=(u,v)=>{
       const h=.182*pow(max(0,1-u*u),.779);
       const X=.974+.315*u;
       const Y=12.782+.043*u+h*v*(v>0?1.012:.869);
       const Z=6.753-.376*(X-.986)-.102*u*u-.064*v*v*(1-u*u);
       return [X*d,Y,Z];
    };
    const cuts=26,crosses=12;
    for(let a=0;a<=cuts;a++){
       const u=a*2/cuts-1;
       for(let b=0;b<=crosses;b++){
          const v=b*2/crosses-1;
          const [X,Y,Z]=edge(u,v),p=repose(X,Y,Z);
          const normal=unit(sub(repose(X+d*(.37+u*.8),Y+v*.746,Z+1),p));
          const j=m.vertex(p,normal,[(X-.964*d)/.217,(Y-12.792)/.222,v,4]);
          if(a&&b){m.face(j-crosses-2,j-1,j);m.face(j-crosses-2,j,j-crosses-1)}
       }
    }
    for(const lid of [-1,1]){
       const pts=span(23,t=>repose(...edge(2*t-1,lid)));
       tube(pts,t=>.011+(lid>0?.012:.004)*sin(t*PI),dark,8);
    }
    line([edge(-1,0),[.646*d,12.704,6.775],[.626*d,12.665,6.714]],t=>.017-.015*t);

    for(const [x,z] of [[1.463*d,3.771+.494*d],[1.533*d,-5.267-.722*d]]){
       for(const i of [-1.5,-.5,.5,1.5]){
          ball(...at(x+i*.357,feet+.106,z+1.429-.193*abs(i)),.083,.083,.163,dark,10,7,turn);
       }
    }
 }
 collar(m,lite);
 const model=m.finish({key:'husky',bounds:[1010,feet+8.436,1360,14.7]});
 normals(model,count);
 return model;
}


const vs=`layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 surface;
out vec3 world,N;
out vec4 skin;
void main(){
 world=position;N=normal;skin=surface;
 gl_Position=projectPoint(world);
}`;
const fs=`in vec3 world,N;
in vec4 skin;
out vec4 result;
float row(float a,float b){return 1.-smoothstep(a-.072,a+.072,abs(b));}
void main(){
 vec3 n=normalize(N);
 vec3 v=normalize(eye-world);
 float rim=pow(max(0.,1.-abs(dot(v,n))),2.25);
 vec3 r=reflect(-v,n);
 float direct=.5+.5*occlusion(world,.84);
 float side=clamp(dot(n,normalize(vec3(.278,.863,-.55))),0.,1.);
 float key=max(0.,dot(n,sun));
 float gleam=max(0.,dot(r,sun));
 float lacquer=pow(max(0.,dot(r,normalize(vec3(-.941,.884,-.143)))),18.);
 vec3 c=skin.rgb;
 float sheen=.517,oc=1.,carve=0.;
 if(skin.w<.5){
   vec3 p=skin.xyz;
   float x=abs(p.x),y=p.y,z=p.z;
   float t=smoothstep(-1.,2.,z)*smoothstep(7.1,10.6,y);
   float plume=(1.-smoothstep(-7.75,-5.16,z))*smoothstep(8.315,10.,y);
   float skirt=y-.238*z+.254*sin(1.16*z+y*.351);
   float neck=atan(x+.001,z-4.271);
   float angle=atan(y-10.637,-z-6.226);
   float radius=length(vec2(y-10.637,z+6.226));
   float twist=sin(.82*z+1.891*y)*.105+.152*sin(p.x*1.742+z);
   // Wide engraved channels follow the fall of the ruff and curl back
   // along the tail. Fine, shorter strokes sit on top of the cast alloy.
   vec2 uv=mix(vec2(skirt+.21*p.x,.691*z-.386*y),vec2(1.698*neck-.476*y+.293*x,y+.282*neck),t);
   uv=mix(uv,vec2(radius+p.x*.466-.284*angle,angle*3.05),plume);
   uv=mix(vec2(atan(z+.0001,x+.001)*4.978+.064*sin(y),y),uv,smoothstep(2.7,5.9,y));
   uv+=vec2(twist*.478,twist*.129);
   float noise=texture(rockTex,uv*.166).r-.478;
   // Narrow wisps comb out from the centre line into the cheeks.
   // Wind the strands independently on each side of the bridge of the nose.
   float face=smoothstep(10.,11.8,y)*smoothstep(4.598,6.27,z);
   float split=p.x*(1.-.13*(12.8-y))+.021*sin(5.4*y+z+3.4*p.x);
   vec2 flow=mix(uv,vec2(abs(split)+.036*sin(.87*y+1.43*p.x),y-.312*z),face*.734);
   vec2 weave=flow*vec2(1.116,.091);
   weave.x+=noise*.053;
   float stroke=texture(soilTex,weave).g-.43;
   float line=texture(waterTex,weave*vec2(1.733,1.997)).r-.508;
   float channel=sin(uv.x*12.31+.846*sin(uv.y*3.3+uv.x*4.73)+noise*1.243);
   float sculpt=channel*.032+noise*.415+.458*stroke+.559*line;
   float size=length(fwidth(p));
   float fade=1.-smoothstep(.134,.695,size);
   float wave=(.026*channel+.115*noise)*fade;
   vec2 strands=flow*vec2(1.067,.167);
   strands.x+=.0114*sin(strands.y*18.45+strands.x*3.641)+.057*line;
   float flecks=texture(rockTex,strands).g-.493;
   sculpt+=.327*flecks;
   n=normalize(n+.086*vec3(stroke*1.7,noise,line)*fade);
   // Graphite crown, a pair of high white brows and a feathered
   // centre blaze. The same material field covers every lock of fur.
   vec3 silver=vec3(.387,.416,.429),coal=vec3(.104,.119,.128);
   vec3 pearl=vec3(.762,.748,.72),ice=vec3(.946,.922,.86);
   vec3 pewter=mix(coal,silver,.216+.264*smoothstep(7.66,10.83,y)+.218*noise);
   float fuzz=.087*noise+.248*line+.113*stroke+wave;
   float band=.161*z+.288*sin(z*1.272)+.249*sin(y*1.9+p.x*.26);
   float back=smoothstep(5.131,7.821,y+.376*band+x*.371+fuzz*.74);
   c=mix(pearl,mix(silver,pewter,back*.86),smoothstep(4.23,6.715,y+band+fuzz));
   float guardHair=smoothstep(5.141,6.762,y+band+fuzz)*smoothstep(1.,1.89,x)*smoothstep(2.043,4.766,z);
   c=mix(c,silver,guardHair*.375);
   c=mix(c,mix(silver,pearl,.491+.294*cos(angle+radius*3.47)),plume);
   float bib=z-3.663+.41*(y-7.6)-.611*x+.126*sin(4.487*y+x);
   float throat=smoothstep(-.391,1.21,bib+fuzz)*smoothstep(5.317,7.373,y);
   c=mix(c,pearl,throat);
   float cape=smoothstep(7.262,8.415,y+.149*sin(z*2.972)+fuzz*3.)*smoothstep(-.916,1.167,z)*(1.-smoothstep(4.291,6.246,z+.597*fuzz));
   c=mix(c,pewter*.76,cape*.739);
   float cap=smoothstep(10.38,12.837,y+fuzz)*t;
   c=mix(c,mix(coal,silver,.147+.324*smoothstep(12.6,14.712,y)+fuzz*.767),cap);
   float front=smoothstep(4.172,5.268,z+fuzz);
   float upper=13.753-.417*x+.144*cos(4.111*x-2.027)-.41*exp(-pow(6.86*x,2.));
   upper+=.194*exp(-pow(2.35*abs(x-.962),2.))+.058*sin(p.x*7.87)+.046*noise;
   float arch=1.-smoothstep(-.109,.173,y-upper+1.327*fuzz+.096*flecks);
   float blaze=(1.-smoothstep(.026,.136,abs(p.x-.016*sin(y*7.63))+.124*(y-13.623)+fuzz*.466))*smoothstep(5.454,6.147,z);
   float cheek=smoothstep(10.712,11.823,y-.214*x+fuzz);
   float snout=smoothstep(6.523,6.866,z-.226*x+wave);
   float plate=max(max(cheek*arch*front,blaze),snout);
   c=mix(c,mix(pearl,ice,.107+.221*wave),plate);
   float liner=y-12.779-.174*(x-.996);
   float socket=length(vec2((x-.979)*2.99,liner*5.639));
   float ink=(1.-smoothstep(.909,1.212,socket+fuzz*.146))*smoothstep(6.069,6.346,z);
   float corner=(1.-smoothstep(.047,.31,length(vec2(x-.649,liner+.063))))*smoothstep(6.494,6.734,z);
   c=mix(c,coal,.312*corner+.131*(1.-smoothstep(.914,1.64,socket+fuzz))*front);
   c=mix(c,vec3(.086,.091,.104),ink*.897);
   c=mix(c,coal,.345*smoothstep(1.17,1.279,x)*(1.-smoothstep(1.281,1.433,x))*row(.009,liner)*smoothstep(6.,6.35,z));
   // Bright ear rims and fine warm hairs in the recess. Keep the edge
   // graphite where the far side turns towards the viewer.
   float ear=smoothstep(13.563,14.158,y)*smoothstep(.57,1.18,x);
   float v0=y-14.624;
   float arc=(x-1.416-.098*v0);
   float inner=length(vec2(arc*1.67*(1.+.29*v0),v0*.842));
   float cavity=1.-smoothstep(4.331,4.821,z+.177*v0+.111*fuzz);
   float tips=smoothstep(15.62,16.102,y+fuzz*.21);
   float opening=smoothstep(3.814,4.209,z+.139*v0)*(1.-smoothstep(4.813,5.044,z+.251*v0));
   vec3 earColor=mix(pearl,vec3(.604,.384,.316),cavity*(1.-smoothstep(.14,1.01,inner+fuzz)));
   c=mix(c,earColor,ear*opening*(1.-tips));
   c=mix(c,coal,.651*ear*max(tips,1.-opening));
   // Shadow at the lower lip dips into the cheek. Keep its curvature
   // continuous even where the muzzle narrows sharply at the front.
   float lip=11.376+.032*sin((z-6.828)*3.793)-.013*exp(-pow(1.771*abs(z-7.397),2.))
                  +.053*smoothstep(7.854,8.675,z)-.022*smoothstep(.12,.34,x)+.151*(1.-smoothstep(6.71,7.419,z));
   float join=smoothstep(6.549,7.016,z-.039*x)*(1.-smoothstep(.926,1.173,x));
   float width=.008+.026*smoothstep(.316,.806,x);
   float mouth=join*(1.-smoothstep(width*.68,width+.036,abs(y-lip)));
   c=mix(c,vec3(.076,.053,.058),mouth);
   float spots=smoothstep(.51,.706,x)*smoothstep(7.316,7.962,z)*smoothstep(11.513,11.573,y)*(1.-smoothstep(11.834,12.061,y));
   c*=1.-spots*.394*smoothstep(.686,.802,texture(rockTex,p.zy*.829).r+.083*noise);
   c*=clamp(.927+sculpt*fade,.583,1.248);
   if(skin.w<0.)c*=.973-.125*skin.w;
   float grain=smoothstep(.012,.064,size);
   if(skin.w<0.)c=mix(c,mix(pearl,c,.854),grain*.441);
   oc=.847+.153*smoothstep(-.7,.311,n.y);
   oc*=.681+.319*smoothstep(-.044,.781,y);
   sheen=.634-.349*plate;
 }
 vec3 warm=vec3(1.116,.983,.863);
 vec3 light=c*(vec3(.479,.494,.505)+warm*(key*direct*.852+side*.363)+n.y*.104);
 light*=oc*(1.-carve);
 light+=sheen*vec3(.873,.648,.429)*(.122*lacquer+.105*pow(gleam,12.)+.276*pow(gleam,69.))*direct;
 light+=sky(r)*(.047+.126*rim)*sheen*oc;
 float back=smoothstep(-.37,.821,dot(n,normalize(vec3(.46,.327,.781))));
 light+=vec3(1.,.674,.307)*back*rim*(.546+.183*sheen);
 if(skin.w>6.5){
    float shine=pow(max(0.,dot(r,normalize(vec3(-.367,.743,-.19)))),5.);
    light=skin.rgb*(.514+.517*key*direct+.325*side+.53*shine+.438*rim)+
        sky(r)*(.12+.311*rim)+.341*pow(gleam,15.);
 }else if(skin.w>5.5){
    float thread=texture(soilTex,skin.xy*vec2(.12,.812)).g;
    float stitch=(1.-smoothstep(.004,.017,abs(abs(skin.y)-.234)))*(.5+.5*cos(skin.x*93.2));
    vec3 cloth=vec3(.299,.291,.256)*(.834+.412*thread+.646*stitch);
    light=cloth*(.56+.734*key*direct+.327*side)+sky(r)*(.036+.129*rim);
 }else if(skin.w>4.5){
    vec3 p=skin.xyz;
    float k=texture(soilTex,p.xy*1.98).g;
    float j=texture(rockTex,p.xy*.37).g;
    float dx=p.x+.014-.057*sin(p.y*8.18)+.059*(j-.5);
    float rose=length(vec2(dx*7.462,(p.y-12.106)*4.995))+.914*(j-.49)+.521*(k-.355);
    float pink=(1.-smoothstep(.681,1.119,rose))*smoothstep(8.44,8.682,p.z);
    vec3 nose=mix(vec3(.142,.114,.128),vec3(.588,.351,.32),pink);
    vec3 pebble=texture(waterTex,p.xz*vec2(1.,1.5)+p.xy*vec2(.53,1.27)).rgb-.5;
    nose*=1.+.386*pebble.y;
    float cleft=1.-smoothstep(.01,.027,abs(p.x));
    nose*=1.-.763*cleft*(1.-smoothstep(11.82,11.917,p.y));
    light=nose*(.424+.713*side+.352*j+.576*(k-.38))+
          sky(r)*(.052+.127*rim)+.211*pow(gleam,25.)+.177*lacquer;
 }else if(skin.w>3.5){
    vec2 uv=skin.xy;
    float rad=length(uv);
    float spoke=atan(uv.y,uv.x+.00003);
    float fiber=sin(spoke*41.+1.16*sin(spoke*22.))*sin(58.*spoke-.6*rad);
    vec3 iris=mix(vec3(.199,.327,.409),vec3(.777,.839,.863),.392-.245*uv.y+.26*fiber);
    iris=mix(iris,vec3(.09,.159,.191),smoothstep(.831,1.026,rad));
    iris=mix(iris,vec3(.347,.287,.281),smoothstep(1.028,1.687,rad));
    iris=mix(iris,vec3(.023,.028,.035),1.-smoothstep(.523,.607,rad));
    float shade=.863-.539*smoothstep(.161,.946,skin.z);
    float glint=1.-smoothstep(.036,.221,length(uv-vec2(-.247,.278)));
    float fleck=1.-smoothstep(.018,.091,length(uv-vec2(.251,.197)));
    vec3 cloud=sky(r)*(.144+.105*rim)*(.726+.183*smoothstep(-.14,.26,uv.y));
    float caustic=smoothstep(.09,.216,uv.y)*(1.-smoothstep(.412,.72,uv.y));
    light=iris*shade+cloud+glint*.698+vec3(.923,.89,.777)*fleck*.52+.041*caustic;
 }else if(skin.w>1.5)light=skin.rgb*(.887+.39*side)+.072*pow(gleam,35.);
 else if(skin.w>.5)light=skin.rgb*(.76+.52*side)+.058*sky(r);
 result=vec4(haze(light,world),1.);
}`;
W.register('husky',vs,fs);
W.register('huskyShadow',vs,'void main(){}');

// The coarser tresses are modelled relief. Follow the tangents of the
// sculpt rather than drawing billboards across its silhouette.
function ruff(hound,lite){
 const v=hound.vertices,m=W.craft(),R=W.random(38019);
 const add=(p,q,w)=>[p[0]+q[0]*w,p[1]+q[1]*w,p[2]+q[2]*w];
 for(let i=0;v[i+9]===0;i+=10){
    const x=v[i+6],y=v[i+7],z=v[i+8],s=x<0?-1:1,u=abs(x);
    if(y<2.91)continue;
    let d,L,w,raise,chance;
    const arc=(a,b,c)=>[a,b,c];
    const gust=sin(.971*z+1.255*y+.886*x);
    if(z< -5.367&&y>7.394){
       // Sickle tail. The longer feathering lies on the outer arc.
       const k=clamp(Math.hypot(z+6.14,y-10.6)/3.,.45,1.13);
       d=arc(.343*s+.263*gust,-z-6.27,y-10.566);
       L=.902*k;w=.047;raise=.123*k;chance=.554;
    }else if(z>1.23&&y>=7.412){
       const cheek=smooth(10.1,11.4,y);
       if(y>13.61&&u>1.02&&z<5.41){
          d=arc(.191*s,-.89,-.296);
          L=.217;w=.012;raise=.027;chance=.388;
       }else if(y>13.094||z>6.227&&y>11.044||y>11.383&&u<1.227)continue;
       else{
          d=arc(s*(.521+.331*cheek+.204*gust),-.94+.477*cheek,-.731-.3*cheek);
          L=.414-.164*cheek;w=.014;raise=.036;chance=.718;
       }
    }else{
       if(y<4.418||y<6.08&&u<.973)continue;
       const waist=smooth(5.31,7.666,y);
       d=arc(s*.263,-1.17+.82*waist,-.513-.786*waist+.213*gust);
       L=.291+.111*waist;w=.031;raise=.043;chance=.264;
    }
    if(R()>chance*(lite?.527:1.))continue;
    let origin=[v[i],v[i+1],v[i+2]];
    const n=[v[i+3],v[i+4],v[i+5]];
    const ref=repose(x+d[0]*.1,y+d[1]*.1,z+d[2]*.1);
    const b=unit(cross(n,unit(sub(ref,origin))));
    if(W.dot(b,b)<.8)continue;
    let t=unit(cross(b,n));
    t=unit(add(t,b,.132*(R()-.5)));
    origin=add(add(origin,b,.094*(R()-.5)),t,.073*(R()-.5));
    const length=L*(.698+.678*R()),width=w*(.619+.713*R());
    const h=raise*(.687+R()*.613),sway=(R()-.5)*.093;
    const root=add(origin,n,-.042),side=add(add(origin,t,length*.377),n,h*.332);
    const tip=add(add(add(origin,t,length),n,h*.547),b,sway*.451);
    const light=R()*.446+.21;
    const point=(p,c,g)=>m.vertex(p,unit(add(n,b,c)),[x,y,z,g]);
    const j=point(add(root,b,-width*.644),-.161,-.266);
    point(add(root,b,width*.644),.164,-.266);
    point(add(side,b,-width),-.141,-.291);
    point(add(side,n,h*.422),-.079,-light);
    point(add(side,b,width),.176,-.239);
    point(tip,.154,-light-.124);
    m.face(j,j+1,j+3);m.face(j,j+3,j+2);m.face(j+3,j+1,j+4);
    m.face(j+2,j+3,j+5);m.face(j+3,j+4,j+5);
 }
 return m.finish({key:'husky',range:238,bounds:hound.bounds});
}


// Distance to the actual paved walks on Kaya. Leave the entire path
// clear as it passes through the gardens on the way to each sanctuary.
function walkway(x,z){
 let near=Infinity;
 for(const [a,b,c,d] of W.islandLines){
    const u=c-a,v=d-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v),0,1);
    near=min(near,Math.hypot(x-a-t*u,z-b-t*v));
 }
 return near;
}
W.kayaWalk=walkway;
// Move overhanging crowns to the edge of the Island Garden. Keep the
// same random draws for every plant, even when one changes position.
W.kayaPlanting=()=>{
 const garden=EV.gardens?.find(g=>g.id==='garden-island');
 if(!garden)return (x,z)=>[x,z];
 const [cx,,cz]=garden.position,s=sin(garden.yaw),c=cos(garden.yaw);
 return (x,z,reach)=>{
    const dx=x-cx,dz=z-cz;
    if(abs(dx)>44+reach||abs(dz)>44+reach)return [x,z];
    const radius=14.72+reach,d=Math.hypot(dx,dz);
    const k=d>0?max(1,radius/d):1;
    const across=d?(dx*c-dz*s)*k:radius,forward=(dx*s+dz*c)*k;
    // The camera approach narrows towards the eye, past the circular pad.
    const margin=reach+max(1.67,9.51-.208*forward);
    const move=forward>0&&forward<39+reach&&abs(across)<margin;
    if(!move&&d>=radius)return [x,z];
    const side=move?(across<0?-margin:margin):across;
    return [cx+c*side+s*forward,cz-s*side+c*forward];
 };
};

function candle(){
 const m=W.craft(),{lathe,box,ball}=m;
 const shade=[1.11,.753,.316,9];
 lathe(0,0,0,[[0,.607],[.143,.607],[.303,.432],[.409,.491],[.487,.468],[.535,.41],
    [1.517,.423,shade],[1.57,.503],[1.643,.681],[1.719,.677],[2.081,.179],[2.333,.067],[2.376,.0]],C.bronze,8);
 for(let i=0;i<8;i++){
    const a=TAU*i/8;
    box(.411*sin(a),.412,.411*cos(a),.069,1.111,.067,C.bronze,a);
 }
 ball(0,2.215,0,.132,.129,.132,C.gold,10);
 return m;
}
W.kayaLamp=candle;
// Connect both ends of the public shrine walks with the existing
// front stair. These points are used by the stonework and the walker.
W.kayaCourt=()=>W.path([[1016.38,32.03,1351.714],at(-12.21,32.087,4.31),
    at(-12.882,32.138,7.668),at(-12.181,32.153,12.508),at(-10.671,32.166,16.158),
    at(-8.194,32.177,19.634),at(-7.317,32.182,20.978)],8);
W.kayaReturn=field=>{
 const {pt,levels}=W.islandStairs(field,2);
 return W.path([W.kayaCourt()[0],at(-10.366,32.082,-3.31),at(-10.55,32.118,-7.326),
   at(-9.816,32.171,-10.736),at(-8.229,32.243,-12.512),at(-6.51,32.22,-13.908),
   pt(0,levels[8],8)],8);
};
function overlook(field,m){
 const bounds=[1010,22,1360,121];
 const lamps=W.repeats(candle(),bounds);
 const bed=W.garden(field,84251),{green,olive,pine,petals}=bed;
 const random=W.random(178921),range=(a,b)=>a+(b-a)*random();
 const lite=field.n===513;
 const {box}=m;
 const court=W.pavement(W.kayaCourt(),1),rear=W.pavement(W.kayaReturn(field),1);
 W.lay(m,rear.road,1.742,C.path,C.lime);
 W.lay(m,court.road,1.68,C.path,C.lime);
 // A low limestone belvedere shares a landing with the front steps.
 const terrace=W.architecture(m).plane(...at(-7.343,32.172,19.126),turn);
 // A stepped retaining wall under the lookout, faced right down
 // to the hillside. The side towards the path stays open.
 terrace.box(0,-8.532,0,9.173,8.544,8.228,C.path);
 for(let j=0;j<13;j++){
    const y=-.922-.598*j;
    for(let k=0;k<5;k++){
       const left=max(-4.48,-5.64+k*2.26+.979*(j%2));
       const right=min(4.48,-3.395+k*2.26+.979*(j%2));
       if(right<=left)continue;
       terrace.box((left+right)*.5,y,4.124,right-left,.578,.126,shade(C.stone,.849+.055*sin(2.1*j+2.634*k)));
    }
 }
 for(const [h,w,r,col] of [[-.517,9.38,.219,C.lime],[-.313,9.494,.116,C.bronze],[-.211,9.593,.213,C.stone]]){
    terrace.box(0,h,0,w,r,w-.902,col);
 }
 for(const x of [-4.226,-1.526,1.526,4.226]){
    terrace.box(x,-8.51,4.25,.672,7.76,.536,C.stone);
    terrace.box(x,-1.004,4.25,.872,.281,.784,C.lime);
    terrace.box(x,-.749,4.25,.993,.264,.854,C.stone);
 }
 for(let j=0;j<15;j++){
    const pt=terrace.p(-3.681+j*.526,.288,3.95);
    m.lathe(...pt,[[0,.127],[.097,.126],[.124,.069],[.234,.119],[.441,.056],[.516,.127],[.576,.128]],C.lime,lite?5:8);
 }
 terrace.box(0,.829,3.947,8.482,.133,.428,C.lime);
 terrace.box(0,.966,3.947,8.481,.062,.403,C.bronze);
 terrace.box(4.264,-2.263,-3.006,2.221,2.284,2.037,C.path);
 for(const side of [-1,1]){
    const px=side*4.283;
    terrace.box(px,-.395,3.9,.677,1.244,.674,C.stone);
    lamps.add(...terrace.p(px,.842,3.9),turn,.831);
 }
 terrace.box(0,.014,3.952,8.558,.331,.418,C.stone);
 terrace.box(0,.32,3.952,8.813,.128,.576,C.lime);
 const both=[...court.road,...rear.road];
 const onPath=(x,z,r)=>both.some(q=>abs(q.x-x)<r&&abs(q.z-z)<r)||
    Math.hypot(x-1001.61,z-1341.28)<5.42+r;
 for(const s of [-1,1]){
    for(const t of [-1,1]){
       const pt=at(6.138*s,32.156,t*9.01);
       box(...pt,1.808,.28,1.807,C.lime,turn);
       lamps.add(...ray(pt,[0,1,0],.273),turn,1.11);
    }
    // Paving beyond the base, with descending stairs flanked by boxwood.
    for(let j=0;j<15;j++){
      const h=32.542-.048*j-.241*max(0,j-9);
      box(...at(0,h-1.782,(10.826+.76*j)*s),4.58,1.806,.824,shade(C.stone,.931+.064*random()),turn);
    }
 }
 for(let i=0;i<232;i++){
    const u=range(-7.27,7.27),v=range(-9.841,9.841);
    if(abs(u)<5.791&&abs(v)<8.998||abs(u)>5.25&&abs(v)>8.172)continue;
    if(abs(u)>6.751&&v>-2.24&&v<3.911)continue;
    const p=at(u,32.124,v),col=shade(i%4?green:olive,range(.841,1.134));
    const bloom=i%2?petals[4]:i%3?petals[6]:petals[3];
    bed.shrub(...p,range(.716,1.838),range(.424,1.137),col,i%4?null:bloom,5);
    bed.tuft(...p,range(.764,1.638),10+i%4,col,bloom);
 }
 for(let i=0;i<(lite?621:1386);i++){
   const a=TAU*random(),d=12.09+64.*pow(random(),2.12);
   const u=d*sin(a),v=d*cos(a);
   if(abs(u)<2.941&&abs(v)<22.62)continue;
   const [x,,z]=at(u,0,v),y=field.height(x,z);
   if(walkway(x,z)<3.586&&d>14.||onPath(x,z,3.721))continue;
   const tint=shade(i%5===1?olive:i%5===3?pine:green,range(.687,1.23));
   const blossom=i%3===0?null:petals[[3,4,6][Math.floor(8+sin(x*.42+z*.1)*3.+i*.033)%3]];
   const r=range(1.,2.994)*min(2.286,d*.072);
   if(i%3!==1)bed.shrub(x,y-.321,z,r,r*range(.423,.871),tint,i%5===1?blossom:null,5);
   if(d<32.||i%3===1)for(let j=0;j<(lite?1:3);j++){
     const px=x+range(-.82,.82),pz=z+range(-.823,.871);
     bed.tuft(px,field.height(px,pz)-.096,pz,range(.473,1.524),blossom?10+(i%4):8,tint,blossom||petals[6]);
   }
 }
 for(let i=0;i<41;i++){
    const a=i*2.399+range(-.143,.216),d=range(19.93,69.4);
    const [x,,z]=at(d*sin(a),0,d*cos(a));
    if(x<1005.&&abs(z-1360+(x-1010)*.276)<16.23||walkway(x,z)<6.41||onPath(x,z,6.73))continue;
    if(i%2===1&&d>43)continue;
    const h=range(4.634,9.14);
    bed.tree(x,z,h,'pine',field.height(x,z),i%3?olive:pine);
 }
 // Banks of dark foliage break up the distant paths on both slopes.
 const plant=W.kayaPlanting();
 for(let i=0;i<(lite?1197:2296);i++){
    const x=range(866,1293),z=range(1092,1537),h=field.height(x,z);
    const d=Math.hypot(x-1010,z-1360);
    if(h<.372||d<32.1||walkway(x,z)<6.27||abs(x-1190)<8.3&&z>1435.)continue;
    if(x>1086&&x<1134&&z>1205&&z<1254||x>1151&&x<1229&&z>1379&&z<1443)continue;
    const col=shade(i%4===0?olive:i%3?green:pine,range(.529,1.127));
    const r=range(3.3,11.47);
    const bushHeight=r*range(.418,.876);
    if(W.onKayaLanding(x,z,r*.79)||onPath(x,z,1.943+r*.58)||walkway(x,z)<r*.69+2.674)continue;
    const [px,pz]=plant(x,z,.87*r);
    bed.shrub(px,field.height(px,pz)-.49,pz,r,bushHeight,col,i%19===0?petals[i%3]:null,4);
 }
 // Dense violet and ivory drifts along the coping leave the paved edge open.
 for(let j=0;j<104;j++){
   const side=j%2?1:-1;
   const edge=j>=66;
   const x=edge?range(-4.795,4.795):side*range(5.483,6.477);
   const z=edge?side*range(8.887,9.678):range(-7.616,7.616);
   const q=at(x,32.136,z),height=range(.548,1.093),bloom=petals[j%6===0?3:j%2?4:6];
   bed.shrub(...q,height*1.19,height*.875,j%2?green:pine,null,4);
   bed.tuft(...q,height*1.547,j%2?12:10,green,bloom);
 }
 // Flowering beds mark the ends of the two approach stairs. Follow
 // the actual grade on both grids so the lower shrubs touch the slope.
 for(let i=0;i<(lite?64:126);i++){
    const u=range(-9.068,-3.181),v=range(10.482,14.713);
    const [x,,z]=at(u,0,v),y=field.height(x,z);
    const edge=min(abs(u+9.13),abs(u+3.021),v-10.23,14.983-v);
    bed.shrub(x,y-.139,z,range(.713,1.396),.619+.455*min(1,edge),i%5?green:pine,i%3?null:petals[i%4?4:6],4);
    if(i%5===0)bed.tuft(x,y-.036,z,.91,12,olive,petals[3]);
 }
 for(let j=0;j<65;j++){
    const x=range(-5.65,5.26),z=range(5.358,9.677),p=terrace.p(x,0,z);
    const h=field.height(p[0],p[2]);
    bed.shrub(p[0],h-.266,p[2],range(1.3,2.659),range(1.172,2.566),j%3?pine:olive,j%4===0?petals[6]:null,5);
 }
 const decor=bed.finish([1064,19,1318,334]);
 for(const p of decor)p.range=682;
 return [lamps.finish(),...decor];
}

// Double-sided dedication. The same small bronze lettering is readable
// from the garden path and from a close approach by the sea.
function dedication(m,lite){
 const arch=W.architecture(m);
 const strokes={
    K:[[[0,0],[0,1]],[[.68,1],[0,.42]],[[.229,.626],[.729,0]]],
    A:[[[0,0],[.352,1],[.714,0]],[[.155,.378],[.566,.378]]],
    Y:[[[0,1],[.353,.512],[.694,1]],[[.353,.512],[.353,0]]]
 };
 const dark=[.131,.169,.182,6];
 for(const side of [-1,1]){
    const {p,box}=arch.plane(...at(5.046*side,33.936,0),turn+side*PI*.5);
    box(0,-.79,0,4.91,1.58,.234,C.bronze);
    box(0,-.708,.133,4.73,1.416,.097,dark);
    for(const s of [-1,1]){
       box(0,s*.672-.023,.19,4.643,.044,.051,C.gilt);
       box(s*2.293,-.663,.19,.044,1.326,.052,C.gold);
       for(const t of [-1,1])m.ball(...p(2.164*s,.531*t,.192),.066,.066,.066,C.gold,6);
    }
    for(const [i,letter] of Array.from('KAYA').entries()){
       const point=([u,h])=>p((i-1.5)*.94+u*.911-.322,h*.911-.448,.217);
       for(const line of strokes[letter]){
          for(let j=1;j<line.length;j++){
             const a=point(line[j-1]),b=point(line[j]);
             m.rod(a,b,.051,C.gilt,6,.044);
          }
          for(const [u,y] of line)if(!y||y===1)box((i-1.5)*.94+u*.911-.322,y*.91-.468,.217,.224,.057,.073,C.gold);
       }
    }
    // Hand-set bronze fronds. Each leaf has a folded ridge.
    for(const s of [-1,1]){
       const leaf=(t,h=0,z=.0)=>p((2.72+t*4.799)*s,-.43+.925*t*t+h,z);
       const n=lite?7:12;
       for(let i=0;i<n;i++){
          const t=i/n;
          m.rod(leaf(t),leaf(t+1/n),.032,C.bronze,5);
          for(const k of [-1,1]){
             const a=leaf(t),b=leaf(t+.112,k*.286),c=leaf(t+.072,k*.101),d=leaf(t+.031,k*.191);
             const mid=leaf(t+.047,k*.146,.086);
             for(const [e,f] of [[a,c],[c,b],[b,d],[d,a]])m.tri(e,mid,f,k>0?C.gold:C.bronze);
          }
       }
    }
 }
 for(const s of [-1,1]){
    const {box,p}=arch.plane(...at(0,33.91,s*8.368),turn+(s<0?PI:0));
    box(0,-.819,0,2.161,1.638,.223,C.bronze);
    box(0,-.752,.115,2.,1.504,.068,dark);
    // A small paw set into each end of the stone.
    m.ball(...p(0,-.169,.172),.363,.258,.141,C.gold,9);
    for(const side of [-1,1]){
       m.ball(...p(.267*side,-.304,.17),.183,.164,.113,C.gold,8);
       m.ball(...p(.471*side,.122,.17),.116,.181,.088,C.gilt,8);
       m.ball(...p(.18*side,.326,.17),.142,.191,.099,C.gilt,8);
    }
    for(const side of [-1,1])box(side*2.789,-.03,-.014,2.84,.069,.086,C.gold);
 }
}
W.guardianSculpture=husky;
W.guardian=field=>{
 const m=W.craft(),{box}=m;
 const base=(y,w,h,d,c)=>box(1010,y,1360,w,h,d,c,turn);
 const ivory=[.703,.701,.707,63],shadow=[.328,.32,.297,3];
 base(30.,16.299,2.168,20.885,C.path);
 base(32.156,10.969,.508,17.462,ivory);
 base(32.639,10.319,.306,16.921,shade(ivory,.911));
 base(32.88,9.992,2.096,16.579,shadow);
 for(let i=0;i<2;i++)for(let j=0;j<4;j++){
    const p=at(2.53*(2*i-1),32.933,-6.269+4.183*j);
    box(...p,5.022,2.008,4.139,shade(ivory,.884+.089*sin(i*1.586+j*2.331)),turn);
 }
 base(34.942,10.28,.213,16.968,shade(ivory,.868));
 base(35.14,10.44,.48,17.236,ivory);
 base(35.11,10.411,.094,17.106,C.bronze);
 base(32.758,10.378,.094,16.999,C.gold);
 dedication(m,field.n===513);
 const hound=husky(field.n===513);
 return [hound,ruff(hound,field.n===513),...overlook(field,m),m.finish({key:'mosaic',bounds:[1010,32,1360,31]})];
};
})();
