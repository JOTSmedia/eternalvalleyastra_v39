'use strict';
(() => {
const W=EV.world;
const {PI,cos,sin,abs,max,min,hypot,atan2,sqrt}=Math;
const turn=2*PI;
const sat=x=>max(0,min(1,x));
const mix=(a,b,t)=>a+t*(b-a);
const smooth=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)};
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const tone=(a,f,part)=>[a[0]*f,a[1]*f,a[2]*f,part];
const shark=0,dolphin=1,whale=2;
const names=['sharks','dolphins','whales'];
const back=[[.276,.343,.382],[.191,.277,.346],[.093,.131,.164]];
const flank=[[.554,.604,.627],[.434,.523,.581],[.189,.242,.274]];
const belly=[[.924,.931,.904],[.837,.866,.863],[.772,.792,.784]];
// Coordinates are fractions of total length. The animal faces +Z. The
// stations record distance aft of the nose, dorsal and ventral levels,
// and half breadth at the widest point.
const sections=[
 [
  [0,.006,.002,.002],[.009,.014,-.005,.021],[.026,.023,-.01,.034],
  [.061,.037,-.017,.046],[.094,.046,-.029,.052],[.125,.056,-.042,.058],
  [.169,.065,-.055,.063],[.211,.073,-.068,.071],[.257,.08,-.075,.074],
  [.324,.082,-.078,.075],[.394,.078,-.069,.068],[.465,.065,-.057,.057],
  [.545,.048,-.041,.046],[.618,.036,-.031,.039],[.681,.028,-.023,.029],
  [.747,.021,-.018,.023],[.778,.019,-.015,.018],[.808,.024,-.012,.015],
  [.838,.036,.004,.012],[.887,.071,.055,.007],[.933,.104,.097,.002]
 ],[
  [0,-.008,-.012,.002],[.005,-.001,-.018,.012],[.017,.002,-.021,.017],
  [.052,.002,-.022,.02],[.078,.003,-.023,.024],[.089,.006,-.023,.027],
  [.095,.019,-.024,.03],[.105,.038,-.026,.036],[.126,.055,-.031,.043],
  [.16,.064,-.039,.05],[.194,.072,-.048,.055],[.243,.077,-.059,.062],
  [.305,.081,-.069,.069],[.375,.082,-.07,.071],[.439,.082,-.063,.068],
  [.507,.08,-.056,.064],[.586,.071,-.044,.055],[.663,.059,-.034,.045],
  [.736,.042,-.029,.033],[.805,.028,-.025,.022],[.86,.019,-.02,.015],
  [.898,.011,-.018,.014],[.925,.003,-.012,.012],[.945,-.004,-.008,.003]
 ],[
  [0,.004,-.005,.004],[.006,.011,-.012,.023],[.02,.017,-.029,.042],
  [.048,.023,-.043,.06],[.093,.034,-.064,.075],[.146,.048,-.078,.086],
  [.203,.063,-.088,.094],[.266,.081,-.102,.101],[.33,.094,-.108,.103],
  [.407,.102,-.102,.101],[.493,.104,-.083,.094],[.569,.099,-.063,.081],
  [.632,.094,-.054,.068],[.681,.085,-.048,.056],[.731,.058,-.042,.046],
  [.787,.037,-.036,.034],[.841,.02,-.031,.024],[.878,.009,-.025,.019],
  [.908,.002,-.021,.022],[.939,-.006,-.017,.012],[.95,-.01,-.014,.003]
 ]
];

// Loft a smooth solid from closed cross sections. Derive normals from
// both the chord and the sweep so a banked fin keeps its foil profile.
function loft(m,rings,ink){
 const rows=rings.length,n=rings[0].length;
 const pt=(i,j)=>rings[min(rows-1,max(0,i))][(j+n)%n];
 const centre=i=>{
    const v=[0,0,0];
    for(const p of rings[i])for(let j=0;j<3;j++)v[j]+=p[j]/n;
    return v;
 };
 const normal=(i,j)=>W.cross(W.sub(pt(i,j+1),pt(i,j-1)),W.sub(pt(i+1,j),pt(i-1,j)));
 const rev=W.dot(normal(1,0),W.sub(pt(1,0),centre(1)))<0;
 const start=m.count();
 for(let i=0;i<rows;i++)for(let j=0;j<n;j++){
    const k=rev?(n-j)%n:j;
    const p=pt(i,k),v=W.unit(normal(i,k));
    m.vertex(p,rev?v.map(q=>-q):v,ink(p,i,k));
 }
 for(let i=1;i<rows;i++)m.bridge(start+(i-1)*n,start+i*n,n);
 for(const i of [0,rows-1]){
    const p=centre(i),adjacent=centre(i===0?1:rows-2);
    const hub=m.vertex(p,W.unit(W.sub(p,adjacent)),ink(p,i,0));
    for(let j=0;j<n;j++){
       const a=start+i*n+j,b=start+i*n+(j+1)%n;
       if(i)m.face(hub,a,b);
       else m.face(hub,b,a);
    }
 }
}

// Rounded beak and melon, fusiform shark trunk or broad, flat whale
// rostrum. The head landmarks query the same interpolated surface.
function trunk(m,id,lite){
 const rows=W.path(sections[id],lite?1:2);
 const n=lite?16:id===whale?36:28;
 const curve=id===whale?.811:id===dolphin?.987:.948;
 function sample(s){
    let i=1;
    while(i<rows.length-1&&rows[i][0]<s)i++;
    const a=rows[i-1],b=rows[i];
    return blend(a,b,sat((s-a[0])/(b[0]-a[0])));
 }
 const width=u=>Math.pow(max(0,1-u*u),.5*curve);
 function cheek(s,y,side,lift=0){
    const [,high,low,r]=sample(s);
    return [side*(r*width((2*y-high-low)/(high-low))+lift),y,.5-s];
 }
 function roof(s,t,raise=0){
    const [,high,low,r]=sample(s);
    return [r*t,mix(low,high,.5+.5*sqrt(max(0,1-Math.pow(abs(t),2/curve))))+raise,.5-s];
 }
 const rings=rows.map(([s,high,low,r])=>Array.from({length:n},(_,j)=>{
    const a=turn*j/n,u=sin(a),v=cos(a);
    return [Math.sign(v)*r*width(u),mix(low,high,.5+.5*u),.5-s];
 }));
 loft(m,rings,(p,i,j)=>{
    const [s]=rows[i],u=sin(turn*j/n),v=cos(turn*j/n);
    let c=blend(flank[id],back[id],smooth(-.12,.958,u));
    if(id===shark){
       const edge=-.312+.071*cos(11.7*s)-.113*smooth(.57,.86,s);
       c=blend(c,belly[id],1-smooth(edge-.17,edge+.029,u));
    }else if(id===dolphin){
       const saddle=.253+.199*cos(11.47*s-.51);
       c=blend(flank[id],back[id],smooth(saddle-.224,saddle+.293,u));
       const pale=.17*cos(10.78*s+1.93)-.426;
       c=blend(c,belly[id],1-smooth(pale-.254,pale+.256,u));
       if(s<.093)c=blend(c,flank[id],smooth(-.5,.25,u)*.563);
    }else{
       const bib=smooth(.019,.138,s)*(1-smooth(.425,.821,s));
       c=blend(c,belly[id],bib*(1-smooth(-.921,-.36,u))*.77);
       c=blend(c,[.386,.414,.436],(1-smooth(.072,.241,s))*(1-smooth(-.74,-.25,u))*.64);
    }
    return tone(c,.955+.045*abs(v),0);
 });
 return {cheek,roof};
}

// Rounded leading edge, fine trailing edge. Row order follows the span
// of a flipper or the height of a vertical fin. The two lobes have their
// own leading and trailing curves and meet in a real central notch.
function foil(m,id,lite,part,side,controls,mark=null){
 const rows=W.path(controls,lite?1:2),n=lite?8:12;
 const rings=rows.map(([span,offset,lead,trail,thick])=>Array.from({length:n},(_,j)=>{
    const a=turn*j/n,u=cos(a);
    const s=mix(lead,trail,.5-.5*u);
    const t=offset+thick*sin(a)*(1+.277*u);
    return side?[side*span,t,.5-s]:[t,span,.5-s];
 }));
 loft(m,rings,(_,i,j)=>{
    const h=i/(rows.length-1),a=turn*j/n;
    const top=sin(a),chord=.5-.5*cos(a);
    let c=blend(flank[id],back[id],.507+.353*h);
    if(side)c=blend(c,belly[id],(1-smooth(-.69,.233,top))*(id===whale?.85:.384));
    if(mark)c=mark(c,h,chord,top);
    return tone(c,.94+.08*cos(a),part);
 });
}

function fins(m,id,lite){
 const fin=(part,side,rows,mark)=>foil(m,id,lite,part,side,rows,mark);
 if(id===shark){
    const tip=(c,h,q)=>{
       const k=h+.113*q;
       const band=blend(c,[.746,.793,.796],.63*smooth(.381,.597,k));
       return blend(band,[.064,.089,.101],smooth(.603,.827,k));
    };
    fin(1,0,[[.058,0,.285,.443,.014],[.081,0,.31,.44,.013],
      [.096,0,.321,.411,.011],[.134,0,.35,.384,.008],[.17,0,.382,.398,.004],
      [.181,0,.398,.404,.001]],tip);
    fin(1,0,[[.019,0,.634,.727,.007],[.03,0,.652,.718,.006],[.054,0,.682,.691,.001]],tip);
    fin(1,0,[[-.016,0,.663,.739,.005],[-.027,0,.67,.723,.004],[-.048,0,.694,.7,.001]]);
    // Heterocercal tail. The axial column continues into the longer
    // upper lobe, ending by the subterminal notch.
    fin(3,0,[[-.109,0,.908,.913,.001],[-.084,0,.88,.902,.004],
      [-.049,0,.838,.867,.008],[-.019,0,.807,.847,.013],
      [.003,0,.798,.857,.016],[.034,0,.819,.887,.014],
      [.073,0,.861,.939,.009],[.098,0,.901,.964,.006],
      [.106,0,.92,.955,.005],[.119,0,.941,.986,.004],
      [.145,0,.995,1,.001]],(c,h)=>blend(c,[.083,.13,.146],smooth(.32,.49,abs(h-.5))));
    for(const s of [-1,1]){
       fin(2,s,[[.045,-.03,.194,.299,.014],[.071,-.038,.212,.296,.012],
        [.111,-.058,.253,.313,.008],[.149,-.076,.319,.347,.005],
        [.179,-.084,.377,.382,.001]],tip);
       fin(1,s,[[.02,-.025,.494,.577,.008],[.045,-.034,.514,.57,.006],
        [.069,-.047,.561,.567,.001]]);
    }
 }else if(id===dolphin){
    fin(1,0,[[.065,0,.37,.561,.014],[.083,0,.405,.547,.013],
      [.101,0,.423,.514,.01],[.131,0,.45,.501,.007],
      [.158,0,.488,.518,.004],[.166,0,.52,.528,.001]]);
    for(const s of [-1,1]){
       fin(2,s,[[.043,-.017,.238,.322,.012],[.068,-.03,.249,.322,.011],
        [.094,-.054,.274,.343,.01],[.126,-.079,.316,.369,.007],
        [.148,-.095,.361,.395,.005],[.16,-.102,.406,.414,.001]]);
       fin(3,s,[[0,-.006,.877,.944,.007],[.018,-.007,.873,.968,.009],
        [.043,-.007,.879,.97,.008],[.081,-.011,.908,.967,.006],
        [.109,-.014,.95,.981,.004],[.13,-.011,.994,1,.001]]);
    }
 }else{
    fin(1,0,[[.067,0,.572,.733,.021],[.093,0,.608,.684,.014],
      [.102,0,.628,.676,.011],[.12,0,.654,.675,.007],[.127,0,.676,.68,.002]]);
    for(const s of [-1,1]){
       const arm=[[.062,-.028,.269,.363,.022],[.1,-.039,.265,.36,.019],
         [.145,-.069,.278,.386,.016],[.19,-.102,.315,.432,.014],
         [.226,-.128,.364,.473,.011],[.26,-.141,.418,.508,.01],
         [.293,-.143,.478,.544,.008],[.32,-.137,.56,.568,.001]];
       // The scallops on the leading edge are part of the foil itself.
       const blade=W.path(arm,lite?2:4).map((row,j)=>{
          if(j>2&&j%2===1&&row[0]<.307)row[2]-=.0063;
          return row;
       });
       foil(m,id,true,2,s,blade,(c,h,q,t)=>blend(c,[.916,.929,.906],
          (.774+.133*sin(q*13+h*27))*smooth(.061,.37,h)*(t<0?1:.914)));
       fin(3,s,[[0,-.012,.882,.945,.01],[.021,-.011,.875,.968,.013],
          [.056,-.012,.866,.959,.012],[.091,-.016,.876,.968,.01],
          [.121,-.015,.893,.963,.008],[.149,-.007,.923,.976,.006],
          [.177,.003,.992,1,.001]],(c,h,q,t)=>blend(c,[.863,.881,.851],
             smooth(.02,.23,h)*(1-smooth(.71,.94,h))*(1-smooth(.65,.94,q))*(t<0?.917:.076)));
    }
 }
}
// Face details are sunk into the head, with the eyelid, iris and cornea
// following its taper. This keeps the mouth and gill slits on the skin.
function face(m,id,{cheek,roof},lite){
 const dark=[.042,.051,.057,4];
 const line=(pts,r,col=dark)=>m.tube(pts,t=>r*(.294+.706*sin(PI*t)**.52),col,lite?4:6);
 for(const side of [-1,1]){
    const [s,y,w,h]=[[.092,.013,.0087,.0065],[.164,.009,.0098,.0062],[.254,-.017,.0074,.0046]][id];
    const lens=[ [1.37,-.0001],[1.07,.0017],[.78,.0022],[.507,.0028],[.19,.003] ];
    const eye=lite?10:16;
    const rows=lens.map(([r,d])=>Array.from({length:eye},(_,j)=>{
       const a=j*turn/eye;
       return cheek(s+w*r*cos(a),y+h*r*(sin(a)-.13*cos(a)),side,d*(id===whale?.62:1));
    }));
    loft(m,rows,(_,i)=>i===0?tone(back[id],.818,4):i===1?dark:
       i===2?[.227,.169,.117,5]:[.019,.025,.028,5]);
    const lid=W.span(lite?5:10,t=>{
       const a=PI*t;
       return cheek(s+1.53*w*cos(a),y+h*(1.34*sin(a)-.147*cos(a)),side,.00043);
    });
    line(lid,.0012,tone(flank[id],1.026,4));
    if(id===shark){
       for(let j=0;j<5;j++){
          const base=.159+.0124*j;
          const slit=a=>W.span(lite?5:9,t=>{
             const s=base+.0064*sin(PI*t)-.002*t+a;
             return cheek(s,mix(-.028+.0021*j,.037-.0011*j,t),side,.00011);
          });
          line(slit(0),.00172,[.134,.175,.188,4]);
          if(!lite)line(slit(-.0021),.00116,tone(flank[0],.991,4));
       }
       line(W.span(5,t=>cheek(.031+.014*t,-.004-.005*t,side,.00026)),.0023);
    }else if(id===whale){
       const vent=W.span(9,t=>roof(.189+.042*t,side*(.058+.107*t+.042*sin(t*PI)),.00022));
       line(vent,.0039);
       if(!lite)line(W.span(8,t=>roof(.191+.04*t,side*(.124+.102*t+.038*sin(t*PI)),0)),
          .00244,[.34,.389,.397,4]);
    }
 }
 if(id===dolphin){
    const vent=delta=>W.span(10,t=>roof(.197+delta+.0061*sin(PI*t),mix(-.243,.243,t),.00016));
    line(vent(0),.00184);line(vent(.0028),.00113,[.297,.409,.448,4]);
 }
 if(id===whale){
    // The sensory tubercles occur in paired lines and on a midline
    // ridge. Each small swelling grows from the actual rostrum plane.
    const bump=(s,x,r)=>{
       const n=lite?5:7;
       const rings=[[1.,-.49],[.93,.198],[.47,.633]].map(([w,h])=>
          Array.from({length:n},(_,j)=>{
             const a=turn*j/n;
             return roof(s+r*w*cos(a),x+.088*w*sin(a),h*r);
          }));
       loft(m,rings,(_,i)=>tone([.237,.279,.302],.69+i*.21,6));
    };
    for(let i=0;i<7;i++){
       const d=.021+i*.0221;
       bump(d,.057*cos(i*2.6),.0077+.0016*cos(i*3.44));
       if(lite&&i%2)continue;
       for(const side of [-1,1])bump(d+.006,side*(.656+.078*sin(i*1.811)),.0072+.0018*sin(i*1.17));
    }
 }
}
function body(id,lite){
 const m=W.craft(),head=trunk(m,id,lite);
 fins(m,id,lite);
 face(m,id,head,lite);
 return m.finish();
}

// Eight equal chords carry a travelling muscle wave. A Hermite spline
// reconstructs the spine at each vertex. The cross section, its fins and
// the shading normals all turn together in the moving anatomical frame.
const vertex=`layout(location=0) in vec4 centre;
layout(location=1) in vec4 orientation;
layout(location=2) in vec4 pattern;
layout(location=3) in vec3 spine1;
layout(location=4) in vec3 spine2;
layout(location=5) in vec3 spine3;
layout(location=6) in vec3 spine4;
layout(location=7) in vec3 spine5;
layout(location=8) in vec3 spine6;
layout(location=9) in vec3 spine7;
layout(location=10) in vec3 spine8;
layout(location=11) in vec3 position;
layout(location=12) in vec3 normal;
layout(location=13) in vec4 surface;
out vec3 world,N,localPoint;
out vec4 paint;
flat out vec2 variety;
void main(){
 vec3 p=position,n=normal;
 float id=pattern.x;
 float calf=id>1.5?1.-smoothstep(7.,12.,centre.w):
             id>.5?1.-smoothstep(1.7,2.6,centre.w):0.;
 p.xy*=1.+.084*calf*smoothstep(.02,.36,p.z);
 if(abs(surface.w-2.)<.1){
    float side=sign(p.x);
    vec2 root=id>1.5?vec2(.082,-.034):vec2(.057,-.032);
    root.x*=side;
    float sweep=smoothstep(abs(root.x),abs(root.x)+.041,abs(p.x))*(p.x<0.?-pattern.z:pattern.w);
    float s=sin(sweep),c=cos(sweep);
    mat2 hinge=mat2(c,s,-s,c);
    p.xy=root+hinge*(p.xy-root);
    n.xy=hinge*n.xy;
 }
 if(p.z<.3){
    vec3 path[11]=vec3[11](vec3(0.,0.,.4),vec3(0.,0.,.3),spine1,spine2,
       spine3,spine4,spine5,spine6,spine7,spine8,spine8+(spine8-spine7));
    float q=clamp(3.-10.*p.z,0.,8.);
    int k=min(7,int(q));
    float u=q-float(k),v=1.-u;
    vec3 a=path[k+1],b=path[k+2];
    vec3 ta=(b-path[k])*.5,tb=(path[k+3]-a)*.5;
    vec3 axis=mix(a,b,u*u*(3.-2.*u))+u*v*(v*ta-u*tb);
    vec3 tangent=(b-a)*(6.*u*v)+v*(1.-3.*u)*ta+u*(3.*u-2.)*tb;
    vec3 forward=normalize(-tangent),rightward=normalize(vec3(forward.z,0.,-forward.x));
    vec3 dorsal=cross(forward,rightward);
    p=axis+rightward*p.x+dorsal*p.y;
    n=mat3(rightward,dorsal,forward)*n;
 }
 float sr=sin(orientation.w),cr=cos(orientation.w);
 mat2 bank=mat2(cr,sr,-sr,cr);
 p.xy=bank*p.xy;n.xy=bank*n.xy;
 float sp=sin(orientation.z),cp=cos(orientation.z);
 mat2 pitch=mat2(cp,-sp,sp,cp);
 p.yz=pitch*p.yz;n.yz=pitch*n.yz;
 vec2 dir=orientation.xy;
 mat2 bearing=mat2(dir.y,-dir.x,dir.x,dir.y);
 p.xz=bearing*p.xz;n.xz=bearing*n.xz;
 world=centre.xyz+centre.w*p;
 N=normalize(n);localPoint=position;paint=surface;variety=pattern.xy;
 gl_Position=projectPoint(world);
}`;
const fragment=`in vec3 world,N,localPoint;
in vec4 paint;
flat in vec2 variety;
out vec4 result;
void main(){
 vec3 p=localPoint,c=paint.rgb;
 vec3 n=normalize(N),v=normalize(eye-world);
 if(dot(v,n)<0.)n=-n;
 int id=int(variety.x+.5),part=int(paint.w+.5);
 float seed=variety.y,s=.5-p.z;
 vec2 uv=vec2(s+.167*p.x,p.y+.431*p.x);
 float fleck=texture(soilTex,uv*vec2(1.733,2.245)+seed).g;
 float cloud=texture(rockTex,uv*vec2(.811,1.567)+seed*.856).r;
 if(part<4||part==6){
    c*=.821+.199*seed+.128*fleck+.093*cloud;
    // An antialiased labial crease is part of the skin. It stays solid
    // at the size of a few pixels, without a bright line of tube caps.
    if(part==0&&s<.28){
       float ends=id==0?.147:id==1?.147:.252;
       float lip=id==0?-.011-.015*smoothstep(.042,.14,s):
                 id==1?-.0085+.0138*smoothstep(.079,.148,s):
                 -.0039-.0239*sin(min(1.,s/.293)*3.14159);
       float width=id==0?.00186:id==1?.00157:.0023;
       float d=p.y-lip;
       float edge=max(.00051,.636*fwidth(d));
       float fade=(1.-smoothstep(ends-.009,ends,s))*smoothstep(id==0?.046:0.,id==0?.059:.006,s);
       float crease=(1.-smoothstep(width-edge,width+edge,abs(d)))*fade;
       float lower=(1.-smoothstep(.0,.0041+edge,abs(d+width*2.036)))*fade;
       c=mix(c,vec3(.594,.643,.667),lower*.329);
       c=mix(c,vec3(.027,.043,.052),crease*.93);
    }
    if(id==0){
       float line=1.-smoothstep(.0008,.0036,abs(p.y-.017*(1.-s)-.004*cloud));
       c+=vec3(.049,.061,.061)*line*smoothstep(.215,.414,s);
       c*=1.-.196*smoothstep(.52,.816,fleck)*smoothstep(-.018,.046,p.y);
    }else if(id==1){
       // Dark eye stripe, cheek blaze and an arc under the dorsal cape.
       float arc=.01+.127*(s-.156)-.199*(s-.156)*(s-.156);
       float stripe=(1.-smoothstep(.002,.018,abs(p.y-arc)))*(1.-smoothstep(.171,.37,s));
       float flare=1.-smoothstep(.001,.024,abs(p.y-.021+.314*(s-.267)*(s-.267)));
       if(part==0){
          c*=1.-.409*stripe;
          c+=vec3(.131,.129,.101)*flare*smoothstep(.228,.414,s)*(1.-smoothstep(.534,.672,s));
       }
    }else{
       // Ventral pleats fan out with the jaw. Fade the narrowest grooves
       // at distance to prevent flicker as the whale banks under the sun.
       if(part==0){
          float a=atan(abs(p.x),max(.005,.004-p.y));
          float phase=a*107.+.69*sin(21.*s);
          float bib=smoothstep(.021,.148,s)*(1.-smoothstep(.413,.628,s))*
                   (1.-smoothstep(-.041,-.014,p.y))*(1.-smoothstep(.946,1.358,a));
          float closeup=1.-smoothstep(.78,3.347,fwidth(phase));
          c*=1.+(.087*sin(phase)-.281*pow(max(0.,cos(phase)),5.))*bib*closeup;
          float mottling=smoothstep(.501,.776,cloud+.16*fleck)*smoothstep(-.019,.022,p.y);
          c+=vec3(.082,.094,.102)*mottling;
       }
       if(part==2||part==3){
          float barnacle=smoothstep(.592,.769,fleck+.17*cloud);
          c=mix(c,vec3(.192,.261,.28),.517*barnacle);
       }
       if(part==6)c*=.877+.452*fleck;
    }
 }
 vec3 sunward=normalize(vec3(-.463,.838,.33));
 float d=max(0.,dot(n,sunward));
 float rim=pow(clamp(1.-dot(n,v),0.,1.),3.35);
 float gloss=pow(max(0.,dot(n,normalize(sunward+v))),part==5?72.:31.);
 vec3 shade=vec3(.555,.671,.762)+vec3(.301,.299,.277)*n.y;
 vec3 l=c*(shade+vec3(.646,.616,.547)*d);
 float sheen=id==1?.251:id==0?.166:.189;
 l+=vec3(.731,.93,1.)*(rim*.162+gloss*sheen);
 if(part==4)l=mix(l,c,.631);
 if(part==5)l=c*(.627+.32*d)+vec3(.926,1.,1.)*(gloss*1.42+rim*.27);
 // Absorption, volume scattering and moving caustics are applied once
 // by the shared underwater composite, exactly as for the reef fish.
 result=vec4(l,1.);
}`;
W.register('pelagic',vertex,fragment);

// Each pod shares a speed pulse, path and dive cycle. Members have a
// separate lateral lane, delay, depth and fluke rhythm. Angles are radians.
// Member rows give length in metres, phase offset, lane, depth offset, tint.
const water=[];
function group(id,feature,centre,axes,yaw,start,speed,lift,seed,members){
 const track={id,feature,centre,axes,yaw,start,speed,lift,seed};
 const swimmers=members.map(([length,lag,lane,rise,mark])=>({...track,length,lag,lane,rise,mark}));
 water.push(swimmers);
 return swimmers;
}
const reef=group(shark,'underwater-coral-reef',[1319.42,-13.51,1691.21],[7.89,5.81],-.091,
  -.133,1.511,.334,4.16,[[3.41,0,0,0,.513],[2.672,3.17,.247,.297,.31]]);
const shelf=group(dolphin,'underwater-bathymetric',[1054.38,-4.92,1587.33],[8.258,6.626],.073,
 .709,2.314,.921,1.73,[[2.883,0,0,0,.32],[2.631,-.412,-1.427,.457,.61],
 [1.71,-.733,.549,.372,.77],[2.758,-1.127,-.573,-.419,.403]]);
// The shelf crossing runs west of the whale pair and north of the
// western sharks. Leave room even at full tail extension on both grids.
const drop=group(whale,'sea',[1450.25,-20.6,1758.52],[29.16,25.25],-.032,
 1.097,2.291,2.068,3.671,[[13.987,0,0,0,.35],[7.401,.224,-4.781,3.081,.672]]);
group(whale,'sea',[1289.8,-25.36,1811.8],[47.72,32.36],.36,.217,-2.96,4.6,1.16,
 [[15.727,0,0,0,.558]]);
group(shark,'sea',[1212.51,-7.76,1663.25],[26.61,14.23],-.412,1.098,-1.94,1.134,3.69,
 [[3.132,0,0,0,.41],[2.52,-1.159,1.813,-.35,.74]]);
group(shark,'sea',[1386.2,-8.038,1552.6],[24.621,13.86],-.137,1.261,1.867,1.478,2.42,
 [[3.073,0,0,0,.79]]);
function pod(centre,axes,yaw,start,speed,seed){
 group(dolphin,'sea',centre,axes,yaw,start,speed,1.114,seed,
   [[2.926,0,0,0,.517],[2.54,-.26,1.67,.26,.711],[2.818,-.38,-1.463,-.473,.451],
    [1.78,-.605,-.232,.761,.648],[2.744,-.834,1.331,-.823,.335]]);
}
pod([1337.416,-4.532,1639.81],[14.14,9.317],.154,-1.719,3.421,2.61);
pod([918.3,-5.44,1579.3],[23.86,12.47],-.419,1.821,3.48,5.51);
pod([-127.6,-4.87,1032.2],[33.91,16.75],.38,.11,3.611,3.76);

const waves=[0,.046,.112,.206,.306,.432,.573,.476];
function pose(q,time){
 const {id,centre,axes,yaw,start,speed,lift,seed,length,lag,lane,rise,mark}=q;
 const phaseRate=2*speed/(axes[0]+axes[1]);
 const beatCycle=id===whale?.376:id===dolphin?1.196:.764;
 const pulse=beatCycle*time+seed,drift=.137*time+seed*.47;
 const draft=.171*cos(pulse)+.093*cos(drift);
 const clock=time+.171/beatCycle*(sin(pulse)-sin(seed))+.093/.137*(sin(drift)-sin(seed*.47));
 const phase=start+lag+phaseRate*clock,rate=phaseRate*(1+draft);
 const a=axes[0]+lane,b=axes[1]+lane*.945;
 const u=sin(phase),v=cos(phase);
 const e=.061*sin(phase*2+seed),f=.061*cos(phase*2+seed);
 const lx=a*(u+e),lz=b*(v+.83*f);
 const vx=a*(v+2*f)*rate,vz=-b*(u+1.66*e)*rate;
 const ax=-a*(u+4*e)*rate*rate,az=-b*(v+3.32*f)*rate*rate;
 const velocity=hypot(vx,vz),yawRate=(vz*ax-vx*az)/(velocity*velocity);
 const bend=max(-1.163,min(1.163,yawRate*length/velocity));
 const c=cos(yaw),s=sin(yaw);
 const dx=(vx*c+vz*s)/velocity,dz=(vz*c-vx*s)/velocity;
 const dive=1.82*phase+seed,breathRate=id===whale?.153:.434;
 const breath=breathRate*time+seed+lag*1.16;
 const personal=.238*time+turn*mark;
 const height=lift*(.61*sin(dive)+.31*cos(breath)+.176*sin(personal));
 const vertical=lift*(.61*1.82*rate*cos(dive)-.31*breathRate*sin(breath)+.176*.238*cos(personal));
 const x=centre[0]+lx*c+lz*s,y=centre[1]+rise+height,z=centre[2]+lz*c-lx*s;

 const cadence=(id===whale?.213:id===dolphin?1.138:.588)*(.947+.122*mark);
 const beat=mark*turn+turn*cadence*(.31*time+.69*clock);
 const effort=smooth(-.168,.157,draft+.046*sin(personal));
 const drive=(id===shark?.645:.359)+(id===shark?.406:.831)*effort;
 const pitch=atan2(vertical,velocity)+(id===shark?0:.023*drive*sin(beat+.27));
 const roll=max(-.322,min(.322,-.307*yawRate*velocity))+
   (id===dolphin?.147:id===whale?.185:.036)*sin(personal);
 const reach=id===whale?.182:id===dolphin?.117:.046;
 const left=reach*(.72*sin(breath+mark)+.26*cos(beat))-.42*roll;
 const right=reach*(.76*sin(breath+mark+.371)+.22*cos(beat+.4))+.42*roll;
 return {x,y,z,dx,dz,pitch,roll,length,left,right,bend,beat,drive,velocity,phase};
}

const layout=[4,4,4,3,3,3,3,3,3,3,3],stride=36;
function write(out,k,q,time){
 const p=pose(q,time);
 out.set([p.x,p.y,p.z,p.length,p.dx,p.dz,p.pitch,p.roll,q.id,q.mark,p.left,p.right],k);
 // Sharks propel a vertical caudal fin side to side. Mammals flex the
 // spine dorsoventrally. The terminal chord lags the peduncle on reversal.
 let x=0,y=0,z=.3;
 for(let i=0;i<8;i++){
    const wave=waves[i]*p.drive*sin(p.beat-i*(q.id===shark?.669:.621)-(i===7?.573:0));
    const heading=p.bend*max(0,i-.5)*.1+(q.id===shark?wave:0);
    const lift=q.id===shark?0:wave;
    const run=.1*cos(lift);
    x+=run*sin(heading);y+=.1*sin(lift);z-=run*cos(heading);
    const j=k+12+3*i;
    out[j]=x;out[j+1]=y;out[j+2]=z;
 }
}
W.cetaceans=field=>{
 const lite=field.n===513,models=[shark,dolphin,whale].map(id=>body(id,lite));
 return water.map(tracks=>{
    const {id,feature,centre,axes}=tracks[0],model=models[id];
    const vertices=new Float32Array(stride*tracks.length);
    const animate=time=>tracks.forEach((q,i)=>write(vertices,i*stride,q,time));
    animate(0);
    const radius=max(...axes)*1.125+max(...tracks.map(t=>abs(t.lane)+t.length*.72+abs(t.rise)+t.lift));
    return {key:'pelagic',feature,species:names[id],layout,vertices,shape:model.vertices,
       indices:model.indices,shapeLayout:model.layout,instances:tracks.length,
       bounds:[...centre,radius],range:radius+(id===whale?166:lite?89:117),subsea:0,animate,tracks};
 });
};

// A side-on view from the open centre of a swimming lane. These targets
// can be passed straight to W.freeSwim or to an existing swim.go action.
function encounter(field,tracks,time,aspect){
 const q=tracks[0],id=q.id;
 const portrait=smooth(1.19,.481,aspect);
 const members=tracks.slice(0,id===shark?1:id===whale?2:3).map(t=>pose(t,time));
 const favour=id===dolphin?.256+.744*portrait:id===whale?.223:0;
 const mean=key=>mix(members.reduce((sum,t)=>sum+t[key],0)/members.length,members[0][key],favour);
 const vx=mean('dx'),vz=mean('dz'),v=hypot(vx,vz);
 const dx=vx/v,dz=vz/v;
 const narrow=max(1,min(1.31,.451/aspect));
 const tablet=smooth(.703,1.137,aspect)*(1-smooth(1.139,1.578,aspect));
 const d=narrow*q.length*(id===whale?.868+portrait*.947+.179*tablet:id===shark?1.156+.682*portrait:1.923+.422*portrait);
 const aimX=mean('x'),aimY=mean('y'),aimZ=mean('z');
 const lead=q.length*(id===whale?.15:id===shark?.109:.017);
 // Use the continuous orbit angle for the long pan. Follow only a
 // fraction of the changing heading as the animal banks into a turn.
 // The nearest equivalent angle has no discontinuity at north.
 const orbit=PI+q.yaw+mean('phase');
 const offset=atan2(dz,-dx)-orbit;
 const yaw=orbit+(id===whale?.41:.152)*atan2(sin(offset),cos(offset))-atan2(lead,d);
 const radius=hypot(d,lead);
 const x=aimX+sin(yaw)*radius,z=aimZ+cos(yaw)*radius;
 const y=max(field.height(x,z)+1.96,aimY-q.length*(id===whale?.247:id===shark?.125:.221));
 return {x,y,z,yaw,pitch:atan2(y-aimY,radius)};
}
W.oceanEncounters=(field,time=0,aspect=16/9)=>({
 sharks:encounter(field,reef,time,aspect),
 dolphins:encounter(field,shelf,time,aspect),
 whales:encounter(field,drop,time,aspect)
});
W.pelagicPose=pose;
})();
