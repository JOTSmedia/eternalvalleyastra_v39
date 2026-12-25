'use strict';
(() => {
const W=EV.world,{PI,sin,cos,max,min,abs,hypot,atan2,sqrt,floor}=Math;
const {TAU,unit,dot,cross,sub,lerp,ray,shade,mix,clamp,span}=W;
const smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t));
const frac=t=>t-floor(t);
const sides=[-1,1];
const ink=[.074,.056,.043,1],hoof=[.348,.291,.233,1],bone=[.918,.829,.652,1];
const pale=[.953,.878,.753],black=[.122,.09,.071];
const colour=(a,b,f)=>[mix(a[0],b[0],f),mix(a[1],b[1],f),mix(a[2],b[2],f),a[3]||0];

// Poses are affine maps from the animal's bind pose. +Z points forward,
// +Y measures height in units of the shoulder height of this individual.
function matrix(p,q,r){
 const [x,y,z]=p;
 return [r[0],r[1],r[2],q[0]-x*r[0]-y*r[1]-z*r[2],
         r[3],r[4],r[5],q[1]-x*r[3]-y*r[4]-z*r[5],
         r[6],r[7],r[8],q[2]-x*r[6]-y*r[7]-z*r[8]];
}
function turn(p,pitch=0,yaw=0,roll=0,at=p){
 const a=cos(yaw),b=sin(yaw),c=cos(pitch),d=sin(pitch),e=cos(roll),f=sin(roll);
 return matrix(p,at,[a*e-b*d*f,-a*f-b*d*e,b*c,c*f,c*e,d,-b*e-a*d*f,b*f-a*d*e,a*c]);
}
function point(t,[x,y,z]){
 return [x*t[0]+y*t[1]+z*t[2]+t[3],x*t[4]+y*t[5]+z*t[6]+t[7],x*t[8]+y*t[9]+z*t[10]+t[11]];
}
function join(a,b){
 const t=[];
 for(let j=0;j<12;j+=4){
    for(let k=0;k<4;k++)t.push(a[j]*b[k]+a[j+1]*b[k+4]+a[j+2]*b[k+8]+(k===3?a[j+3]:0));
 }
 return t;
}
// Shortest arc from one bone direction to another. Keep a little
// axial compliance when a toe reaches the very limit of its stride.
function segment(a,b,p,q){
 const e=sub(b,a),d=sub(q,p),u=unit(e),v=unit(d),[x,y,z]=cross(u,v);
 const g=1/max(.001,1+dot(u,v)),s=hypot(...d)/hypot(...e)-1;
 const r=[1-(y*y+z*z)*g,x*y*g-z,x*z*g+y,
          x*y*g+z,1-(x*x+z*z)*g,y*z*g-x,
          x*z*g-y,y*z*g+x,1-(x*x+y*y)*g];
 for(let i=0;i<9;i++)r[i]+=v[floor(i/3)]*u[i%3]*s;
 return matrix(a,p,r);
}

// A separate drawing and skeleton for each build. Ring profiles vary in
// height, width and positive and negative depth, including the tucked
// flank, brisket, brow, stop and lower jaw. Rings share smooth normals.
function sculpt(kind,lite){
 const m=W.craft(),{tube,ball}=m,groups=[],legs=[],ears=[],tail=[],trunk=[],joints=[];
 const n=lite?12:20,detail=lite?1:2;
 const cat=kind==='cat',fox=kind==='fox',dog=kind==='dog',lion=kind==='lion';
 const hare=kind==='hare',gazelle=kind==='gazelle',zebra=kind==='zebra',giraffe=kind==='giraffe';
 const ram=kind==='ram',deer=kind==='deer',elephant=kind==='elephant';
 const ungulate=gazelle||zebra||giraffe||ram||deer;
 const coat={
    cat:[.86,.437,.189,9],dog:[.815,.512,.252],fox:[.764,.302,.117],lion:[.775,.517,.273],
    hare:[.592,.464,.318],gazelle:[.819,.546,.294,14],ram:[.491,.351,.26],deer:[.606,.434,.302],
    zebra:[.941,.921,.877,3],giraffe:[.849,.594,.304,6],elephant:[.532,.504,.471,8]
 }[kind];
 const solid=coat.slice(0,3);
 const hip=elephant?-.395:giraffe?-.348:zebra?-.365:ungulate?-.396:hare?-.482:cat?-.583:-.492;
 const shoulder=elephant?.339:giraffe?.282:zebra?.344:ungulate?.381:hare?.463:cat?.554:.463;
 const torso=elephant?.336:giraffe?.147:zebra?.188:ram?.169:ungulate?.121:hare?.362:cat?.223:lion?.194:.224;
 const neck=[0,elephant?.761:.766,shoulder-.036],head=[0,0,0];
 let nose,tailRoot;
 function bind(a,b=a,w=0){
    const start=m.count();
    if(groups.at(-1)?.start===start)groups.pop();
    groups.push({start,a,b,w:clamp(w,0,1)});
 }
 const rounded=(p,x,y,z,c,k=9)=>ball(...p,x,y,z,c,lite?max(5,k-3):k,lite?4:6);
 function rings(grid,col,attach,reverse=false,caps=true){
    const count=grid.length,width=grid[0].length;
    for(let i=0;i<count;i++){
       const start=m.count(),row=grid[i],t=i/(count-1);
       if(attach)attach(t,row[0],i);
       for(let j=0;j<width;j++){
          const a=sub(grid[min(i+1,count-1)][j],grid[max(i-1,0)][j]);
          const b=sub(row[(j+1)%width],row[(j+width-1)%width]);
          const normal=unit(reverse?cross(b,a):cross(a,b));
          const c=typeof col==='function'?col(row[j],t,TAU*j/width):col;
          m.vertex(row[j],normal,c);
       }
       if(i)m.bridge(start-width,start,width);
       if(caps&&(i===0||i===count-1))for(let j=1;j<width-1;j++)m.face(start,start+j,start+j+1);
    }
 }
 function loft(rows,col,vertical=false,parts=n,attach=null,steps=detail,joint=false){
    const profile=W.path(rows.map(([a,b,w,r,back=r,x=0])=>[a,b,w,r,back,x]),steps);
    const grid=profile.map(([a,b,w,r,back,x])=>Array.from({length:parts},(_,j)=>{
       const q=TAU*j/parts,c=cos(q),s=sin(q);
       const u=x+max(.001,w)*s,v=b+c*max(.001,c>0?r:back);
       return vertical?[u,a,v]:[u,v,a];
    }));
    const start=m.count();
    rings(grid,col,attach,vertical);
    if(joint)joints.push({profile,start,end:m.count(),v:vertical});
 }
 // Parallel transport carries the same cross-section around the bend
 // in a tail, horn or trunk. The far tip is never a floating sphere.
 function sweep(rows,col,parts,attach,steps=detail){
    const path=W.path(rows,steps);
    let u=[1,0,0];
    const grid=path.map(([x,y,z,r],i)=>{
       const axis=unit(sub(path[min(path.length-1,i+1)].slice(0,3),path[max(0,i-1)].slice(0,3)));
       if(abs(dot(axis,u))>.97)u=[0,1,0];
       const v=unit(cross(u,axis));u=cross(axis,v);
       return Array.from({length:parts},(_,j)=>{
          const a=TAU*j/parts;
          return ray(ray([x,y,z],u,max(.001,r)*cos(a)),v,max(.001,r)*sin(a));
       });
    });
    rings(grid,col,attach);
 }
 function fringe(roots,ends,radius,hue,seed){
    const random=W.random(seed);
    for(let i=0;i<roots.length;i++){
       const a=roots[i],b=ends[i],r=radius*(.73+.56*random());
       const mid=lerp(a,b,.48);
       mid[1]+=.24*r;
       tube([a,mid,b],[r*.663,r,.0016],shade(hue,.69+.474*random()),lite?4:6);
    }
 }
 function silky(tint,under=.43){
    return ([x,y,z],f,a)=>{
       const ventral=smooth((-cos(a)-under)/(1-under));
       return shade(colour(tint,pale,.67*ventral),.84+.16*smooth((cos(a)+1.03)*.86));
    };
 }
 bind('back');
 const length=shoulder-hip;
 let shape;
 if(elephant)shape=[
   [-.27,.627,.055,.071],[-.221,.657,.19,.203],[-.119,.674,.288,.288],
   [.05,.687,.325,.313],[.267,.693,.347,.323],[.546,.699,.351,.337],
   [.772,.704,.336,.32],[.994,.704,.293,.286],[1.183,.727,.235,.221],[1.261,.725,.077,.104]];
 else if(giraffe)shape=[
   [-.248,.653,.033,.058],[-.19,.693,.097,.117],[-.064,.723,.137,.148],
   [.079,.742,.146,.16],[.385,.753,.137,.183],[.741,.764,.152,.215],
   [1,.782,.14,.218],[1.127,.779,.118,.176],[1.194,.786,.04,.094]];
 else if(ungulate)shape=[
   [-.269,.732,.173,.064],[-.204,.749,.62,.146],[-.091,.773,.903,.198],
   [.061,.778,.991,.213],[.233,.763,.95,.208],[.438,.736,.966,.222],
   [.667,.718,1.037,.243],[.849,.733,1.011,.26],[1,.742,.919,.256],
   [1.143,.734,.702,.189],[1.222,.742,.22,.096]
 ].map(([t,y,r,h])=>[t,y,r*torso,h*(gazelle||deer?.86:1)]);
 else shape=[
   [-.247,.674,.156,.06],[-.204,.692,.581,.178],[-.107,.722,.906,.248],
   [.006,.741,.984,.259],[.166,.759,.837,.22],[.354,.727,.769,.226],
   [.563,.691,.927,.262],[.737,.673,1.028,.301],[.889,.684,1.012,.319],
   [1.018,.685,.903,.299],[1.139,.702,.678,.217],[1.215,.751,.222,.09]
 ].map(([t,y,r,h])=>[t,y,r*torso,h]);
 if(hare)shape=[[-.43,.59,.09,.108],[-.371,.596,.236,.296],[-.197,.637,.346,.401],
   [.006,.639,.373,.412],[.304,.614,.326,.356],[.652,.602,.275,.321],
   [.914,.627,.243,.287],[1.162,.663,.181,.227],[1.274,.669,.036,.086]];
 const bodyCol=elephant||zebra||giraffe?coat:silky(coat,fox||gazelle||hare?.13:.49);
 loft(shape.map(([t,...row])=>[hip+t*length,...row]),bodyCol,false,n,null,detail,true);

 // Each limb includes thigh / shoulder muscle, elbow or stifle,
 // forearm, carpus or rear hock, pastern, and the planted toes.
 for(const front of [false,true])for(const sign of sides){
    const id=legs.length,base=front?shoulder:hip;
    const lane=sign*torso*(elephant?.633:hare?.689:.643);
    const width=elephant?.113:hare&&!front?.183:giraffe?.059:ungulate?.066:.097;
    const y=front?.818:giraffe?.735:.814;
    const upper=[lane,y,base];
    const bend=elephant?.043:front?(ungulate?.063:.077):(ungulate?.081:hare?.228:.12);
    const elbow=[lane,front?.494:hare?.416:giraffe?.483:.513,base+(front?-1:1)*bend];
    const hock=[lane,elephant?.247:front?.207:giraffe?.317:.254,base+(front?.013:elephant?-.061:hare?-.143:-.096)];
    const foot=[lane,elephant?.088:ungulate?.059:.055,
       base+(front?.035:hare?.036:elephant?-.051:-.076)+sign*(front?.052:-.044)];
    const k=elbow[1],e=elbow[2],j=hock[1],h=hock[2],u=foot[1],p=foot[2];
    const len=hypot(...sub(upper,elbow)),lower=hypot(...sub(elbow,hock));
    const thigh='thigh'+id,calf='calf'+id,heel='heel'+id,pad='foot'+id;
    const attach=(t,[,a])=>{
       if(a>y-.091)bind(thigh,'back',smooth((a-y+.091)/.164));
       else if(a>k-.087)bind(calf,thigh,smooth((a-k+.087)/.177));
       else if(a>j-.053)bind(heel,calf,smooth((a-j+.053)/.124));
       else bind(pad,heel,smooth((a-u+.017)/.061));
    };
    const rows=elephant?[
       [.012,p,1.075,1.121],[.049,p+.008,1.11,1.131],[.11,p,1.045,1.073],
       [.16,p-.004,.962,1.01],[j,h,.919,.964],[.36,mix(h,e,.44),.979,1.07],
       [k,e,1.011,1.166],[.62,mix(e,base,.56),1.092,1.25],
       [.741,base,1.187,1.329],[.847,base,.935,1.207],[.919,base,.332,.524]
    ]:[
       [u-.028,p,.392,.41],[u+.024,p,.377,.407],[mix(u,j,.61),mix(p,h,.61),.297,.344],
       [j-.018,h,.339,.398],[j+.012,h,.399,.509],[j+.048,mix(h,e,.16),.354,.448],
       [mix(j,k,.571),mix(h,e,.608),front?.426:.527,front?.541:.778],
       [k-.057,mix(h,e,.826),.576,.669],[k,e,.702,.882],[k+.071,mix(e,base,.28),.911,1.229],
       [mix(k,y,.612),mix(e,base,.782),front?.941:1.113,front?1.441:1.627],
       [y-.021,base,front?1.041:1.177,front?1.36:1.516],[y+.055,base,.739,1.22],[y+.108,base,.238,.426]
    ];
    const legCol=([,a],t,b)=>{
       let tint=solid;
       if(zebra)tint=[.909,.889,.848,4];
       else if(giraffe)tint=[.888,.727,.498,7];
       else if(elephant)tint=shade(coat,.876+.102*smooth(a*1.567));
       else if(fox)tint=colour(black,solid,smooth((a-.243)/.237));
       else if(cat||dog||gazelle||deer||ram||hare)tint=colour(pale,solid,smooth((a-(hare?.19:.117))/.149));
       return shade(tint,(.776+.224*smooth(a*3.3))*(.846+.154*smooth(.61+sin(b)*sign)));
    };
    loft(rows.map(([a,z,r,d])=>[a,z,width*r,width*d*(hare&&!front&&a>j?1.24:1),width*d,lane]),legCol,true,lite?8:12,attach,detail,true);
    bind(pad);
    if(elephant){
       loft([[-.002,p,.122,.126],[.021,p,.124,.129],[.047,p,.122,.13],[.083,p,.111,.115]].map(row=>[...row,row[3],lane]),coat,true,lite?10:16,null,1);
       for(let i=-2;i<=2;i++){
          const a=i*.52;
          rounded([lane+.107*sin(a),.028,p+.107*cos(a)],.031,.026,.027,[.632,.567,.483,1],7);
       }
    }else if(ungulate){
       const size=giraffe?1.071:ram?1.104:zebra?1.277:1;
       for(const toe of zebra?[0]:sides){
          const w=(zebra?.042:.022)*size,x=lane+toe*.021*size;
          loft([[-.002,p+.027,w,.056*size],[.014,p+.024,w*1.023,.054*size],
             [.067,p+.003,w*.814,.046*size],[.08,p,w*.612,.035*size]].map(row=>[...row,row[3],x]),hoof,true,lite?7:10,null,1);
       }
    }else{
       const w=hare?.071:cat?.076:.069;
       const reach=hare&&!front?.226:.103;
       loft([[-.002,p+.042,w*.912,reach*.733],[.017,p+.04,w,reach*.846],
          [.051,p+.029,w*.977,reach*.793],[.085,p+.004,w*.611,reach*.538],[.102,p,w*.364,reach*.281]]
          .map(row=>[...row,row[3],lane]),fox?black:lion?solid:pale,true,lite?8:12,null,1);
       if(!lite)for(let i=-1;i<=1;i++)rounded([lane+i*w*.531,.031,p+.046+reach*(.61-.083*abs(i))],
          w*.411,.029,.037,fox?black:lion?solid:pale,6);
    }
    legs.push({front,sign,upper,elbow,hock,foot,len,lower,width,thigh,calf,heel,pad});
 }
 function neckSkin(rows,c){
    loft(rows,c,true,n,t=>t<.54?bind('back','neck',smooth(t/.54)):bind('neck','head',smooth((t-.54)/.459)),detail,true);
 }
 function eyePair(x,y,z,r,iris){
    bind('head');
    for(const s of sides){
       const p=(a,b,d)=>[s*(x+a*r),y+b*r,z+d*r];
       rounded(p(0,.077,0),r*1.144,r*1.074,r*1.16,ink,10);
       rounded(p(.281,.042,.315),r*.839,r*.878,r*.882,[...iris,2],10);
       rounded(p(.487,.038,.469),r*.647,r*.76,r*.688,[.021,.018,.014,2],9);
       rounded(p(.694,.377,.941),r*.182,r*.169,r*.177,[.992,.974,.889,2],6);
    }
 }
 // A curled rim turns inward to a shallow, warm, concave ear.
 function ear(s,base,tip,width,tint,inner,fall=false){
    const joint='ear'+ears.length;
    ears.push({joint,s,base});bind(joint);
    const direction=unit(sub(tip,base));
    const across=dog&&fall?unit(cross([s,0,0],direction)):unit([direction[1],-direction[0],0]);
    const normal=dog&&fall?cross(direction,across):cross(across,direction);
    const parts=lite?10:18;
    const grid=span(lite?6:10,t=>{
       const mid=lerp(base,tip,t);
       const reach=width*(fall?.569+.421*sin(PI*(t-.128)):hare?.203+.81*sin(PI*t):.647+.41*sin(PI*(t+.263)));
       // A minute closed ring preserves valid side normals at the tip.
       const w=max(.0026,reach*(1-smooth((t-(fall||hare?.709:.53))/(fall||hare?.289:.469))));
       mid[2]+=width*(fall?-.34:.23)*sin(PI*t);
       return Array.from({length:parts},(_,j)=>{
          const a=TAU*j/parts,u=sin(a),v=cos(a);
          const depth=(v>0?.205*v-.28*v*v:.301*v)+.28*u*u;
          return ray(ray(mid,across,w*u),normal,w*depth);
       });
    });
    rings(grid,(p,t,a)=>{
       const side=cos(a);
       const outer=hare&&t>.727||fox&&side<.36||deer&&t>.901?black:tint;
       return side>.41&&t>.056&&t<.865?colour(outer,inner,smooth((side-.412)*3.71)):outer;
    },null,true);
 }
 if(!ungulate&&!elephant){
    const z=shoulder+(hare?.302:cat?.244:lion?.239:.251);
    const y=hare?1.079:lion?1.042:cat?1.164:fox?1.172:1.192;
    const r=hare?.233:lion?.234:cat?.224:fox?.197:.189;
    head[1]=y-.087;head[2]=z-.084;
    const tint=fox?solid:cat?shade(solid,.951):lion?shade(solid,.87):solid;
    neckSkin([[.608,shoulder-.049,.139,.136],[.755,shoulder+.027,torso*.909,.206],
       [.899,shoulder+.067,torso*.902,.204],[mix(.903,y,.59),z-.101,r*.823,.153],
       [y-.012,z-.059,r*.68,.126],[y+.036,z-.048,r*.58,.089]],
       (p,t,a)=>shade(colour(solid,pale,(fox?.917:.426)*smooth((cos(a)-.417)*1.82)),.772+.228*t));
    if(lion){
       // The mane follows the neck and rolls forward under the cheeks.
       // Separate locks break the silhouette over the chest and spine.
       const umber=[.342,.179,.093,10],copper=[.575,.315,.148,10];
       bind('neck','head',.564);
       loft([[-1.904,-.83,.417,.701],[-1.624,-.416,1.183,1.283],[-1.024,-.267,1.332,1.494],
          [-.426,-.22,1.402,1.476],[.117,-.163,1.231,1.266],[.588,-.176,.904,.931]]
          .map(([a,b,w,d])=>[z+a*r,y+b*r,r*w,r*d]),([,v],t,a)=>colour(umber,copper,smooth((v-y+.304)*1.864+.226*t)));
       for(let i=0;i<3;i++){
          const random=W.random(72811+i*97),roots=[],tips=[];
          const count=lite?19:37;
          for(let j=0;j<count;j++){
             const a=TAU*(j+random()*.41)/count;
             const end=1.266+.338*random()-.052*i;
             const p=(w,v,k)=>[w*r*sin(a),y+.922*w*r*cos(a)+v,z+k*r];
             roots.push(p(1.106,-.011,-1.043+.647*i));
             tips.push(p(end,-.104-.074*random(),-1.742+.756*i+.267*random()));
          }
          fringe(roots,tips,.043,i===2?copper:umber,878+i);
       }
    }
    bind('head');
    const face=cat||lion||hare;
    const profile=face?[
       [-1.04,0,.156,.233],[-.914,.051,.612,.621],[-.561,.11,.891,.808],
       [-.063,.084,1.01,.901],[.332,.027,.936,.827],[.584,-.027,.832,.682],
       [.744,-.162,.722,.546],[.9,-.297,.571,.421],[1.081,-.339,.38,.286],
       [1.184,-.314,.199,.164]
    ]:[
       [-1.003,.037,.227,.382],[-.864,.014,.621,.764],[-.554,.029,.884,.938],
       [-.079,.041,.98,.956],[.326,.024,.924,.847],[.598,-.093,.799,.695],
       [.753,-.161,.713,.559],[.857,-.227,.573,.429],[1.12,-.298,.485,.364],
       [1.483,-.292,.376,.314],[1.704,-.274,.301,.27],[1.796,-.306,.239,.192]
    ];
    const snout=fox?1.018:lion?1.293:hare?.934:1;
    const profileZ=a=>z+r*(a<0?a:a*snout);
    const xyz=(a,b,c)=>[a*r,y+b*r,profileZ(c)];
    loft(profile.map(([a,b,w,h])=>[profileZ(a),y+r*b,r*w*(fox?1-.248*smooth(a-1):1),r*h]),
       ([x,v,q],t,a)=>{
          const cheek=smooth((y-v)/r*2.12-.17)*smooth((q-z)/r+.43);
          const stripe=dog?.418*smooth(.98-abs(x/r)*5.47)*smooth((v-y)/r+.325):0;
          return colour(tint,pale,max(cheek*(fox||hare?.978:.672),stripe));
       });
    const nz=profileZ(face?1.176:1.74);
    nose=[0,y-r*.231,nz];
    const ny=y-r*(face?.218:.201);
    const width=r*(cat?.158:hare?.118:fox?.218:lion?.292:.316);
    const leather=cat?[.486,.217,.162,1]:ink;
    loft([[-.189,.632,.37],[-.066,1,.548],[.059,.931,.447],[.12,.473,.216]]
       .map(([d,w,h])=>[nz+r*d,ny,width*w,width*h]),leather,false,lite?8:12,null,1);
    const eyeloc=face?[.583,.12,.671,hare?.116:.134]:[.561,.114,.684,.115];
    eyePair(...xyz(...eyeloc),r*(lion?.108:eyeloc[3]),cat?[.704,.691,.274]:[.564,.33,.127]);
    if(dog){
       // A narrow woven collar sits low in the retriever's ruff.
       bind('neck');
       tube(span(32,t=>[.208*sin(t*TAU),.94-.069*cos(t*TAU),shoulder+.078+.211*cos(t*TAU)]),
          .018,[.188,.362,.349,1],7);
       rounded([0,.827,shoulder+.297],.032,.046,.009,[.895,.637,.287,1],9);
    }
    bind('head');
    for(const s of sides){
       bind('head');
       if(lion||cat){
          const cheek=xyz(.249*s,-.398,.942);
          rounded(cheek,.326*r,.249*r,.266*r,lion?[.94,.766,.511]:pale,11);
          tube([xyz(.369*s,.266,.799),xyz(.54*s,.319,.648),xyz(.719*s,.283,.498)],
             [.039*r,.077*r,.027*r],shade(tint,.764),6);
       }
       const near=face?.882:1.454;
       tube([xyz(.404*s,-.451,near-.149),xyz(.329*s,-.536,near+.046),xyz(.126*s,-.508,near+.218),xyz(0,-.452,near+.249)],
           [.007*r,.037*r,.031*r,.014*r],ink,5);
       if(!lite){
          rounded([s*width*.446,ny-.029*r,nz+.079*r],width*.21,width*.138,.033*r,[.032,.018,.011,1],6);
          if(cat||lion||fox)for(let i=0;i<4;i++){
             const u=face?.818:1.316,v=face?.45:.34;
             tube([xyz(s*v,-.323-.058*i,u),xyz(s*.842,-.268-.087*i,u+.157),
                xyz(s*(1.36-.087*i),-.328-.127*i,u+.212-.093*i)],.0047*r,pale,4);
          }
       }
       if(fox||dog){
          const count=lite?6:11;
          bind('neck','head',.24);
          const roots=span(count,t=>[s*(.141+.026*sin(PI*t)),.761+.293*t,shoulder+.078+.094*t]);
          fringe(roots,roots.map(([x,y,z],j)=>[x*1.166,y-.149-.041*sin(j*2.3),z-.221]),.034,shade(solid,1.097),711);
       }
       if(hare)ear(s,xyz(.357*s,.508,-.267),xyz(.823*s,s<0?3.141:2.849,s<0?-1.27:-.613),r*.311,tint,[.683,.392,.327]);
       else if(dog)ear(s,xyz(.782*s,.526,-.094),xyz(1.091*s,-1.034,-.406),r*.562,shade(solid,.603),shade(solid,.66),true);
       else if(lion)ear(s,xyz(.658*s,.497,-.146),xyz(1.097*s,1.182,-.117),r*.324,shade(solid,.538),[.482,.326,.214],true);
       else ear(s,xyz(.632*s,.452,-.332),xyz(.977*s,fox?1.827:1.583,-.362),r*.509,shade(solid,.917),[.689,.417,.344]);
    }
 }else if(ungulate){
    const z=giraffe?.647:zebra?.696:ram?.646:.721;
    const y=giraffe?1.623:zebra?1.189:ram?1.069:deer?1.281:1.314;
    const r=giraffe?.074:zebra?.118:ram?.137:.109;
    const c=giraffe?coat:zebra?coat:ram?shade(solid,.888):solid;
    head[1]=y-.033;head[2]=z-.073;
    const nape=giraffe?[
       [.681,.229,.117,.186],[.841,.264,.142,.171],[1.01,.312,.121,.14],
       [1.186,.391,.097,.119],[1.361,.47,.074,.092],[1.513,.542,.061,.079],
       [1.593,.586,.061,.064],[1.645,.632,.054,.049]
    ]:[
       [.652,shoulder-.034,torso*.709,.146],[.792,shoulder+.033,torso*.849,.181],
       [.953,shoulder+.095,torso*.773,ram?.129:.16],
       [mix(.953,y,.52),z-.163,r*.865,zebra?.152:.114],
       [y-.021,z-.099,r*.737,.091],[y+.038,z-.057,r*.578,.059]
    ];
    neckSkin(nape,c);
    if(zebra||giraffe){
       const ridge=W.path(nape.slice(1),lite?6:11);
       for(let i=1;i<ridge.length-1;i++){
          const [v,u,,b]=ridge[i],tip=giraffe?.035:.076;
          const a=i/(ridge.length-1);
          bind(a>.6?'neck':'back',a>.6?'head':'neck',smooth((a-(a>.6?.6:0))/(a>.6?.4:.6)));
          const d=tip*(.892+.111*sin(i*2.06))*(.42+.58*sin(PI*a));
          const tone=giraffe?[.512,.305,.177,10]:[.101,.085,.073,10];
          tube([[0,v,u-b+.036],[0,v+.009,u-b-.005],[.005*sin(i*3),v+d*.591,u-b-d]],
            [tip*.616,tip*.451,.004],shade(tone,.8+.287*sin(i*.808)),lite?5:7);
       }
    }
    bind('head');
    const p=(a,b,d)=>[a*r,y+b*r,z+d*r];
    const end=zebra?2.43:giraffe?2.192:ram?1.63:1.893;
    const drop=zebra?1.899:giraffe?.657:ram?.731:.741;
    const profile=[
       [-1.218,.021,.138,.269],[-.996,-.044,.606,.679],[-.569,-.099,.871,.877],
       [-.16,-.126,.97,.942],[.237,-.14,.894,.887],[.443,-.227,.794,.734],
       [.639*end,-drop*.643,.607,.608],[.851*end,-drop*.874,.539,.511],
       [.971*end,-drop,.548,.442],[1.072*end,-drop-.051,.456,.306],[1.101*end,-drop-.038,.22,.149]];
    loft(profile.map(([a,b,w,h])=>[z+a*r,y+b*r,w*r,h*r]),([x,v,d],t,a)=>{
       const mask=smooth((t-.591)*3.941);
       const brow=gazelle?smooth(.976-abs(abs(x/r)-.625)*4.651)*smooth(.671+cos(a)):0;
       const hue=zebra?[.977,.963,.903,5]:giraffe?[.879,.699,.439]:solid;
       const fleck=colour(hue,black,.77*brow);
       return colour(fleck,zebra?ink:giraffe?[.71,.534,.338]:pale,mask*(zebra?.971:.69));
    });
    nose=p(0,-drop,end);
    eyePair(...p(.842,.046,.311),r*(ram?.133:.146),[.346,.213,.106]);
    for(const s of sides){
       bind('head');
       rounded(p(.404*s,-drop+.048,end*1.031),r*.121,r*.109,r*.152,ink,8);
       tube([p(.469*s,-drop-.044,.836*end),p(.498*s,-drop-.157,.96*end),p(.351*s,-drop-.191,1.082*end),p(0,-drop-.197,1.084*end)],.019*r,ink,5);
       const tip=zebra?[1.019,1.596,-1.268]:deer?[2.019,1.623,-.934]:[1.773,1.021,-1.073];
       ear(s,p(.513*s,.413,-.541),p(s*tip[0],tip[1],tip[2]),(deer?.538:.406)*r,zebra?black:solid,[.456,.279,.212]);
       bind('head');
       if(giraffe){
          sweep([[s*.031,y+.019,z-.04,.021],[s*.043,y+.083,z-.058,.014],[s*.051,y+.134,z-.072,.011],
             [s*.052,y+.139,z-.072,.018],[s*.053,y+.151,z-.075,.003]],shade(solid,.473),lite?6:10);
       }else if(gazelle||ram){
          const path=ram?[
             [.069,.032,-.046,.058],[.14,.093,-.103,.065],[.183,.109,-.211,.059],[.206,.041,-.262,.052],
             [.213,-.073,-.256,.047],[.223,-.137,-.181,.037],[.233,-.131,-.112,.026],[.247,-.072,-.076,.018],[.263,-.047,-.084,.002]
          ]:[
             [.041,.044,-.017,.023],[.074,.142,-.08,.021],[.091,.238,-.119,.017],
             [.084,.336,-.113,.011],[.063,.439,-.068,.002]
          ];
          const line=W.path(path,lite?2:5).map(([x,h,d,w],j)=>[x*s,y+h,z+d,w*(1+.062*cos(PI*j))]);
          sweep(line,ram?[.659,.506,.359,11]:[.208,.149,.099,11],lite?7:11,null,1);
       }else if(deer){
          const branch=[
             [.049,.043,-.029,.022],[.113,.158,-.113,.019],[.2,.219,-.156,.015],[.242,.312,-.173,.011],[.263,.462,-.129,.001]];
          const grow=line=>sweep(line.map(([x,h,d,w])=>[s*x,y+h,z+d,w]),[.681,.534,.363,11],lite?6:9);
          grow(branch);
          grow([[.127,.172,-.118,.015],[.145,.261,-.061,.011],[.148,.336,.008,.003]]);
          grow([[.212,.248,-.163,.014],[.236,.326,-.077,.009],[.193,.45,.022,.002]]);
          grow([[.237,.313,-.17,.01],[.273,.386,-.209,.007],[.303,.457,-.225,.002]]);
       }
    }
 }else{
    head[1]=.783;head[2]=.449;
    neckSkin([[.492,.393,.111,.165],[.608,.423,.207,.204],[.807,.439,.226,.233],[.911,.457,.186,.197],[.961,.478,.141,.139]],coat);
    bind('head');
    loft([[.321,.789,.131,.171],[.426,.792,.208,.216],[.517,.799,.243,.234],
       [.628,.794,.249,.237],[.701,.786,.22,.221],[.766,.789,.188,.187],
       [.83,.778,.144,.148],[.854,.763,.089,.093]],coat);
    eyePair(.179,.797,.766,.018,[.369,.24,.106]);
    nose=[0,.707,.791];
    for(const s of sides){
       bind('head');
       loft([[.509,.664,.029,.041,.041,s*.107],[.582,.686,.078,.077,.08,s*.119],
           [.667,.719,.076,.083,.102,s*.127],[.764,.712,.036,.047,.072,s*.139]],coat,true,lite?8:12);
       sweep([[s*.128,.656,.725,.039],[s*.131,.608,.801,.036],
         [s*.146,.568,.917,.027],[s*.161,.568,1.023,.018],[s*.189,.607,1.115,.004]],bone,lite?8:12);
       const joint='ear'+ears.length,base=[s*.171,.852,.604];
       ears.push({joint,base,s});bind(joint);
       // Broad folded flaps, highly curved leading edges and scalloped
       // trailing edges. A thin return keeps the rim closed from behind.
       const rows=[[.427,.246,.028,.01],[.458,.284,.073,.024],[.51,.334,.129,.031],
          [.578,.376,.183,.039],[.672,.412,.218,.042],[.763,.438,.251,.047],
          [.842,.424,.266,.049],[.916,.398,.254,.044],[.964,.342,.203,.036],
          [.991,.293,.129,.022],[1.002,.26,.042,.009]];
       const grid=W.path(rows,detail).map(([y,x,w,d])=>span(lite?11:21,t=>{
          const c=cos(TAU*t),u=sin(TAU*t),dx=.142+.762*(x+w*u-.142);
          const q=.664-.81*(dx-.155)-.17*(y-.771)**2;
          return [s*dx,y,q+c*d+.014*sin(13*u+7*y)+.014*sin(26*y)*u*u];
       }).slice(0,-1));
       rings(grid,([x,y],t,a)=>shade(coat,.783+.183*t+.083*sin(16*sin(a)+7*y)),null,s===1);
    }
    const pipe=[[0,.815,.736,.12],[0,.753,.793,.104],[0,.677,.828,.089],
       [0,.532,.848,.073],[.021,.397,.831,.061],[.046,.253,.814,.048],
       [.061,.164,.861,.041],[.066,.138,.919,.036],[.061,.159,.962,.029],[.042,.192,.967,.032]];
    for(let k=1;k<=7;k+=2)trunk.push(pipe[k].slice(0,3));
    sweep(pipe,([x,y,z],t)=>shade(coat,.909+.055*sin(t*99)),lite?10:16,t=>{
       const q=clamp((9*t-.29)*.5,0,4),i=min(3,floor(q));
       bind(i?'trunk'+(i-1):'head','trunk'+i,q-i);
    },lite?3:6);
    bind('trunk3');
    for(const s of sides)rounded([.042+s*.012,.192,.966],.009,.009,.015,ink,7);
 }
 const root=hip-length*(elephant?.167:hare?.281:.142);
 tailRoot=[0,elephant?.829:hare?.669:giraffe?.786:.841,root];
 const plume=hare?[[0,0,0,.095],[0,.044,-.129,.149],[0,.119,-.204,.109],[0,.169,-.232,.011]]:
    cat?[[0,0,0,.069],[.034,.1,-.26,.064],[.096,.443,-.502,.068],[.143,.81,-.588,.069],
       [.122,1.109,-.572,.059],[.077,1.211,-.439,.053],[.018,1.171,-.316,.036],[.009,1.12,-.29,.006]]:
    fox||dog?[[0,0,0,.086],[.029,-.096,-.19,.097],[.086,-.236,-.537,.118],[.144,-.343,-.876,.128],
       [.146,-.336,-1.111,.096],[.126,-.26,-1.287,.064],[.095,-.227,-1.384,.006]]:
    ram||deer?[[0,0,0,.051],[.013,-.038,-.126,.063],[.02,-.119,-.183,.051],[.017,-.169,-.189,.008]]:
    lion?[[0,0,0,.052],[0,-.191,-.188,.038],[.012,-.471,-.307,.031],[.103,-.626,-.56,.031],
       [.182,-.637,-.871,.029],[.233,-.56,-1.099,.057],[.241,-.504,-1.168,.006]]:
    [[0,0,0,.043],[0,-.061,-.099,.031],[0,-.182,-.126,.021],[.023,-.351,-.129,.023],
       [.044,-.512,-.126,zebra?.061:.035],[.067,-.66,-.102,.007]];
 const brush=plume.map(([x,y,z,r])=>[x,y*(cat?.764:1)+tailRoot[1],z*(dog?.687:cat?.763:fox?.854:1)+root,r*(dog?.616:fox?.892:1)]);
 tail.push(tailRoot,brush[floor(brush.length*.43)].slice(0,3),brush.at(-2).slice(0,3));
 sweep(brush,(p,t)=>{
    if(hare)return pale;
    if(cat)return colour(solid,black,smooth(.13+sin(t*37.21)));
    if(fox||dog)return colour(solid,pale,smooth((t-(fox?.666:.797))/.121));
    return colour(solid,black,smooth((t-(lion?.664:.478))/.142));
 },lite?7:12,t=>t<.673?bind('tail0','tail1',smooth((t-.213)/.454)):bind('tail1','tail2',smooth((t-.673)/.327)),lite?2:4);
 const form=m.finish();
 // Match the lighting normals on the cut between muscle groups. Estimate
 // the adjacent elliptical surface and roll the highlight across the
 // shoulder and hip, while retaining a crease at the moving elbow.
 const skin=form.vertices;
 for(const {start,end,v} of joints)for(let i=start*10;i<end*10;i+=10){
    if(skin[i+1]<.487)continue;
    for(const target of joints){
       if(target.v===v)continue;
       const row=target.profile,axis=target.v?1:2;
       const u=skin[i+axis],h=skin[i+3-axis];
       if(u<=row[0][0]||u>=row.at(-1)[0])continue;
       let k=1;
       while(row[k][0]<u)k++;
       const a=row[k-1],b=row[k],scale=b[0]-a[0],t=(u-a[0])/scale;
       const w=mix(a[2],b[2],t),l=(skin[i]-mix(a[5],b[5],t))/w;
       if(abs(l)>1.65)continue;
       const d=h-mix(a[1],b[1],t),side=d>0?3:4,r=mix(a[side],b[side],t);
       const q=d/r,dist=(hypot(l,q)-1)*min(w,r);
       if(abs(dist)>.087)continue;
       const axial=-((b[2]-a[2])*l*l/w+((b[side]-a[side])*q+(b[1]-a[1]))*q/r)/scale;
       const n=unit(target.v?[l/w,axial,q/r]:[l/w,q/r,axial]);
       const old=[skin[i+3],skin[i+4],skin[i+5]];
       const weight=.456*smooth(1-abs(dist)/.072)*smooth(dot(old,n)+.8);
       skin.set(unit(lerp(old,n,weight)),i+3);
    }
 }
 for(let j=0;j<groups.length;j++)groups[j].end=groups[j+1]?.start??m.count();
 return {kind,form,legs,groups,neck,head,tail,ears,trunk,torso,hip,shoulder,nose};
}

// Arc length, including the lateral sweep of the approach. A leg stores
// its last and next *ground* positions in terms of this same distance,
// so slowing down, pausing and turning do not drag the supporting feet.
function route(curve,ground,loop=false){
 const n=loop?128:48;
 const points=span(n,curve),arc=[0],angle=[];
 for(let i=0;i<=n;i++){
    const a=points[i?i-1:loop?n-1:0],b=points[i<n?i+1:loop?1:n];
    angle.push(atan2(b[0]-a[0],b[1]-a[1]));
    if(i)arc.push(arc[i-1]+hypot(points[i][0]-a[0],points[i][1]-a[1]));
 }
 const length=arc[n];
 function sample(s){
    s=loop?frac(s/length)*length:clamp(s,0,length);
    let i=0,j=n;
    while(j>i+1){
       const m=(i+j)>>1;
       if(arc[m]<s)i=m;
       else j=m;
    }
    const t=(s-arc[i])/(arc[j]-arc[i]);
    const [x,z]=lerp(points[i],points[j],t),delta=angle[j]-angle[i];
    const yaw=angle[i]+t*(delta-TAU*Math.round(delta/TAU));
    return {x,z,y:ground(x,z),yaw,c:cos(yaw),s:sin(yaw)};
 }
 return {sample,ground,length,loop};
}
function arrival(z0,z1,offset,drift){
 return route(t=>{
    const z=mix(z0,z1,t),u=clamp((z-854.811)/36.581,0,1);
    const lane=-120+2.193*sin(TAU*u)*smooth((z-854)/11);
    return [lane+offset+drift*sin(PI*t),z];
 },()=>18.24);
}
// Match the triangular split of the dry-ground strip, even on the
// coarser relief. These three clearings sit well above the waterline.
function clearing(field,x,z,wide,deep,yaw){
 const ground=(x,z)=>{
    const {step,n,data}=field;
    const u=(x+2048)/step,v=(z+1776)/step,i=floor(u),j=floor(v);
    const a=(i+j*n)*2,b=a+2*n,p=u-i,q=v-j;
    const h=p+q<=1?data[a]*(1-p-q)+data[a+2]*p+data[b]*q:
       data[b+2]*(p+q-1)+data[a+2]*(1-q)+data[b]*(1-p);
    return h/16-256;
 };
 return route(t=>{
    const q=TAU*t,a=wide*sin(q+.32),b=deep*cos(q+.32)+.087*wide*sin(2*q+.8);
    return [x+cos(yaw)*a+sin(yaw)*b,z+cos(yaw)*b-sin(yaw)*a];
 },ground,true);
}
const stride={elephant:.672,giraffe:.756,hare:1.57,fox:1.174,cat:1.162,dog:1.069,lion:.987};
function march(actor,time){
 const {kind,route,height,phase,start,pace}=actor;
 const stepLength=(stride[kind]||.859)*height;
 const distance=route.length/(route.loop?4:1);
 const walk=(distance+2.24*stepLength)/pace;
 const cycle=walk+4.183+1.22*sin(phase);
 const seq=route.loop?max(0,floor((time-start)/cycle)):0;
 const t=clamp(time-start-seq*cycle,0,walk);
 const cursor=t*pace-1.12*stepLength,base=seq*distance;
 function position(d){
    const h=min(.327*stepLength,distance*.5);
    const ease=x=>x>=h?x:x<=-h?0:(x+h)**2/(4*h);
    return base+(d<distance*.5?ease(d):distance-ease(distance-d));
 }
 const s=position(cursor),frame=route.sample(s);
 const speed=smooth((cursor/stepLength+.36)/.746)*smooth(((distance-cursor)/stepLength+.36)/.746);
 const q=cursor/stepLength,step=TAU*q;
 const rabbit=kind==='hare',pacing=kind==='giraffe',heavy=kind==='elephant';
 const scale=heavy?.48:pacing?.65:1;
 const breath=sin(time*(1.732+scale*.493)+phase);
 const lift=rabbit?.151*sin(PI*clamp((frac(q)-.118)/.571,0,1))**2:scale*.017*cos(step*2+.456);
 const sway=(.019*scale+.009)*sin(step+.197)*speed+.004*breath;
 const ground=route.ground;
 const dy=.52*height;
 const incline=atan2(ground(frame.x+frame.s*dy,frame.z+frame.c*dy)-ground(frame.x-frame.s*dy,frame.z-frame.c*dy),2*dy);
 const p=[0,.687,0];
 const back=turn(p,incline+.017*scale*sin(step*2)*speed+(rabbit?.158*speed*sin(step-.2):0),
    .022*sin(step+.689)*speed,sway*.742,[sway,.684+lift*speed+.005*breath,0]);
 const bones={back},pose=actor.form;
 const sniff=sin(time*.593+phase);
 const settle=1-speed;
 const look=.184*sin(.637*time+phase)+.227*settle*sin(.962*time+phase*2.113);
 const nod=.032*speed*cos(step*2-.522)+.039*sin(time*.849+phase)-(heavy?.048:.151)*settle*smooth((sniff-.409)/.58);
 const glance=look*(pacing?.44:heavy?.307:1);
 bones.neck=join(back,turn(pose.neck,nod*.588,glance*.456));
 bones.head=join(bones.neck,turn(pose.head,nod*.644+.013*breath,glance*.852,.032*sniff));
 for(const {joint,s,base} of pose.ears){
    const flick=smooth((sin(1.719*time+phase+s*.36)-.865)/.135);
    const wave=sin(time*2.413+phase*s);
    bones[joint]=join(bones.head,turn(base,.055*wave+.127*flick,s*(.263*flick+.056*wave+(heavy?.117*breath:0))));
 }
 const wag=kind==='dog'?4.71:kind==='cat'?2.014:kind==='fox'?2.961:1.794;
 const width=kind==='dog'?.429:kind==='hare'?.109:heavy?.293:.184;
 let current=back;
 for(let i=0;i<pose.tail.length;i++){
    const wave=sin(wag*time+phase-i*.777);
    current=bones['tail'+i]=join(current,turn(pose.tail[i],.086*cos(wag*time*.51+phase-i*.419),width*wave,.079*wave));
 }
 current=bones.head;
 for(let i=0;i<pose.trunk.length;i++){
    const curl=sin(time*1.456+phase-.391*i);
    current=bones['trunk'+i]=join(current,turn(pose.trunk[i],.064*curl,.049*sniff,.098*sin(.941*time-i*.423+phase)));
 }
 const root=turn([0,0,0],0,frame.yaw,0,[frame.x,frame.y,frame.z]);
 for(let i=0;i<12;i++)if(i%4!==3)root[i]*=height;
 const feet=[];
 for(let i=0;i<4;i++){
    const leg=pose.legs[i],{front,foot,elbow,upper,hock,sign,len,lower}=leg;
    const lag=rabbit?[0,.039,.266,.309][i]:(sign<0?0:.5)+(front?(pacing?.116:heavy?.187:.251):0);
    const air=rabbit?.524:heavy?.34:.387;
    const tau=frac(q-lag),v=clamp(tau/air,0,1);
    const a=cursor-(tau+(1-air)*.5)*stepLength;
    const before=position(a),after=position(a+stepLength);
    const support=d=>{
       const f=route.sample(d);
       return [f.x+height*(foot[0]*f.c+foot[2]*f.s),f.z+height*(foot[2]*f.c-foot[0]*f.s)];
    };
    const [x,z]=lerp(support(before),support(after),smooth(v));
    const travel=clamp((after-before)/stepLength,0,1);
    const flex=sin(PI*v)**2*travel;
    const up=flex*(rabbit?.286:heavy?.047:front?.118:.104);
    const y=ground(x,z)+up*height;
    const dx=(x-frame.x)/height,dz=(z-frame.z)/height;
    const target=[dx*frame.c-dz*frame.s,(y-frame.y)/height+foot[1],dz*frame.c+dx*frame.s];
    const shoe=turn(foot,incline+(front?-.239:-.192)*flex*cos(PI*v),0,0,target);
    let ankle=point(shoe,hock);
    ankle[2]-=flex*(front?.063:.045)+(front?.177:.215)*(target[2]-foot[2]);
    let shoulder=point(back,upper);
    shoulder[2]+=(front?.269:.119)*(target[2]-foot[2]);
    // First solve the range of ankle angles that can reach the ground.
    // This keeps the calf and pastern at their measured lengths, even
    // in a bound or when one shoulder is higher on uneven rock.
    const axis=unit(sub(shoulder,target)),ankleDir=unit(sub(ankle,target));
    const pastern=hypot(...sub(hock,foot)),reach=len+lower-.002;
    const d=min(hypot(...sub(shoulder,target)),reach+pastern-.001);
    shoulder=ray(target,axis,d);
    const limit=clamp((d*d+pastern*pastern-reach*reach)/(2*d*pastern),-1,1);
    const joint=dot(axis,ankleDir);
    if(joint<limit){
       const normal=unit(ray(ankleDir,axis,-joint));
       ankle=ray(ray(target,axis,pastern*limit),normal,pastern*sqrt(max(0,1-limit*limit)));
    }else ankle=ray(target,ankleDir,pastern);
    const delta=sub(ankle,shoulder),distance=hypot(...delta);
    const along=clamp((len*len+distance*distance-lower*lower)/(2*distance),.012,len-.001);
    const offset=sqrt(max(0,len*len-along*along));
    const across=unit([0,delta[2],-delta[1]]);
    const knee=ray(ray(shoulder,unit(delta),along),across,(front?-1:1)*offset);
    bones[leg.thigh]=segment(upper,elbow,shoulder,knee);
    bones[leg.calf]=segment(elbow,hock,knee,ankle);
    bones[leg.heel]=segment(hock,foot,ankle,target);
    bones[leg.pad]=shoe;
    feet.push({x,y,z,up,knee:point(root,knee),shoulder:point(root,shoulder)});
 }
 for(const key in bones)bones[key]=join(root,bones[key]);
 return {bones,s,frame,feet,speed};
}

// Skin each run with the same pair of transforms. Keep the original
// local coordinate in the last attribute so fur cannot slide on a turn.
function skin(actor,bones,out){
 const src=actor.form.form.vertices;
 const t=new Float64Array(12);
 for(const {a,b,w,start,end} of actor.form.groups){
    const u=bones[a],v=bones[b];
    for(let i=0;i<12;i++)t[i]=mix(u[i],v[i],w);
    for(let i=start,j=(start+actor.offset)*13;i<end;i++,j+=13){
       const k=i*10,x=src[k],y=src[k+1],z=src[k+2],l=src[k+3],m=src[k+4],n=src[k+5];
       out[j]=t[0]*x+t[1]*y+t[2]*z+t[3];
       out[j+1]=t[4]*x+t[5]*y+t[6]*z+t[7];
       out[j+2]=t[8]*x+t[9]*y+t[10]*z+t[11];
       out[j+3]=t[0]*l+t[1]*m+t[2]*n;
       out[j+4]=t[4]*l+t[5]*m+t[6]*n;
       out[j+5]=t[8]*l+t[9]*m+t[10]*n;
    }
 }
}
const furVertex=`layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 material;
layout(location=3) in vec3 local;
out vec3 world,N,p;
out vec4 tint;
void main(){
 world=position;N=normal;p=local;tint=material;
 gl_Position=projectPoint(position);
 if(atlas.z>0.)gl_Position=vec4(2.,2.,2.,1.);
}`;
const furFragment=`in vec3 world,N,p;
in vec4 tint;
out vec4 result;
vec3 spotHash(vec3 x){
 x=fract(x*vec3(.1031,.11369,.13787));
 x+=dot(x,x.yzx+19.19);
 return fract((x.xxy+x.yxx)*x.zyx);
}
// Distances to the two nearest cells form the light reticulation.
// Using the bind pose in three dimensions closes the pattern across
// the neck, shoulders, opposite flanks and ridge of the back.
vec3 patches(vec3 pt,float softness){
 vec3 q=floor(pt),f=fract(pt);
 float best=8.,second=9.,id=.5;
 for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
   vec3 u=vec3(float(i),float(j),float(k));
   vec3 h=spotHash(q+u);
   vec3 a=u+.5+.65*(h-.5)-f;
   float d=dot(a,a);
   if(d<best){second=best;best=d;id=h.y;}
   else second=min(second,d);
 }
 float line=sqrt(second)-sqrt(best);
 float shade=smoothstep(.024-softness,.156+softness,line);
 vec3 tawny=mix(vec3(.513,.279,.126),vec3(.793,.482,.234),id);
 return mix(vec3(.997,.848,.581),tawny,shade);
}
void main(){
 vec3 n=normalize(N),v=normalize(eye-world);
 if(dot(n,v)<0.)n=-n;
 int k=int(tint.w+.5);
 vec3 c=tint.rgb;
 float dist=length(world-eye);
 float width=length(fwidth(p));
 float close=1.-smoothstep(.012,.114,width);
 vec2 uv=vec2(p.z+.622*p.x,p.y-.337*p.x);
 vec2 g=texture(grassNormalTex,uv*vec2(.834,2.94)+.377).rg-.5;
 float grain=texture(soilTex,uv*vec2(.654,1.263)).g-.416;
 float fleck=texture(rockTex,uv*.914).r-.522;
 float coat=1.;
 if(k==1||k==2)coat=0.;
 if(k==3||k==4||k==5){
    float side=abs(p.x);
    float wave;
    if(k==3){
       float rump=smoothstep(.063,.374,-p.z);
       float neck=smoothstep(.204,.491,p.z);
       wave=p.z+.078*sin(6.2*p.y+2.471*p.z)+.123*side;
       wave+=rump*.636*(p.y-.761)-neck*1.036*(p.y-.779);
       wave+=.033*sin(p.z*16.91+9.78*p.y);
       wave*=54.7;
    }else if(k==4)wave=96.33*(p.y+.027*sin(p.z*26.02)+.31*side);
    else wave=(p.y+1.417*p.z-.32*side)*103.4;
    float a=min(1.51,.137+.54*fwidth(wave));
    float band=smoothstep(-a,a,sin(wave+grain*.4)+.146);
    float amount=k==4?1.-smoothstep(.47,.732,p.y):k==5?1.-smoothstep(.789,.932,p.z):1.;
    c=mix(c,mix(vec3(.085,.072,.069),c,band),amount);
 }else if(k==6||k==7){
    vec3 q=p*vec3(8.23,8.611,9.137)+.106*vec3(g,grain)+.042*fleck;
    float soft=min(.353,width*2.915);
    vec3 tone=patches(q,soft);
    c=mix(c,tone,smoothstep(.23,.54,p.y));
 }else if(k==8){
    // Broken folds in dusty hide. Sample in the bind pose, with
    // broader creases around the trunk and soft wear on the rump.
    vec2 w=vec2(p.x+.83*p.z,p.y-.195*p.x);
    vec2 crease=texture(stoneNormalTex,w*vec2(1.47,2.91)+.021*g).rg-.5;
    float fold=texture(rockTex,w*vec2(.83,2.66)+.031*crease).g-.589;
    float wrinkle=texture(soilTex,w*vec2(1.336,3.894)+.068*g).r-.447;
    c*=1.+.198*fleck+.201*grain+.236*fold+.277*wrinkle*close;
    c*=mix(vec3(1.043,.993,.957),vec3(.967,.986,1.044),smoothstep(.022,.55,p.y));
    n=normalize(n+.271*vec3(crease.x,crease.y,fold)+.145*vec3(g,wrinkle));
    coat=.14;
 }else if(k==9){
    float line=p.z+.109*sin(3.66*p.y+1.139*p.z)+.046*sin(7.01*p.z+6.2*p.y);
    float marking=smoothstep(.274,.783,sin(line*39.+grain*1.06));
    c*=1.-.427*marking*smoothstep(.492,.81,p.y);
 }else if(k==10){
    c*=1.+.412*grain+.218*g.x;
 }else if(k==11){
    c*=.889+close*.114*sin((p.y+p.z*.587+p.x*.439)*251.);
    coat=0.;
 }else if(k==14){
    float h=p.y+.038*cos(4.813*p.z);
    c=mix(c,vec3(.149,.095,.057),.914*(1.-smoothstep(.021,.054,abs(h-.657)))*smoothstep(.523,.133+1.,1.-abs(p.z)));
 }
 n=normalize(n+coat*close*vec3(.222*g,.176*grain));
 float fiber=texture(grassTex,uv*vec2(1.317,4.962)+g*.051).g-.435;
 c*=1.+coat*(.255*grain+.16*fleck+.229*g.x+.231*fiber*close);
 float vis=occlusion(world,.052);
 float terrain=sunMask(coords(world),texture(surfaceTex,coords(world)).b);
 float sunlit=vis*(.51+.49*terrain);
 float key=max(0.,dot(n,sun));
 float facing=clamp(dot(n,v),0.,1.);
 float rim=pow(1.-facing,3.1);
 float glossy=pow(max(0.,dot(n,normalize(v+sun))),k==2?73.:29.);
 float ao=.683+.317*smoothstep(.0,.216,p.y);
 vec3 ambient=vec3(.574,.617,.689)*(.854+.17*n.y);
 vec3 light=sqrt(ambient*ambient+warmSun*warmSun*sunlit*(1.338*key+.054));
 vec3 colour=ao*c*light;
 colour+=vec3(.092,.053,.032)*max(0.,-n.y)*c;
 colour+=warmSun*glossy*sunlit*(k==2?1.05:k==1?.201:.065);
 colour+=rim*(.031+.119*coat)*warmSun*(.412+.588*sunlit);
 if(k==2)colour+=.098*sky(reflect(-v,n));
 result=vec4(haze(colour,world),1.);
}`;
W.register('wildlife',furVertex,furFragment);

// The static depth atlas can remain cached while the animals walk.
// Project soft, articulated shadows onto the local tangent plane and
// add a separate short contact patch beneath each supporting foot.
W.register('wildlifeShade',`layout(location=0) in vec4 origin;
layout(location=1) in vec4 tip;
layout(location=2) in vec4 floorPlane;
out vec3 world;
out vec2 local;
flat out vec4 shape;
flat out float weight;
float floorY(vec2 x){return floorPlane.x+dot(x,floorPlane.yz);}
void main(){
 vec2 s=sun.xz/max(.22,sun.y-dot(sun.xz,floorPlane.yz));
 bool ambient=floorPlane.w<0.;
 float h=ambient?0.:max(0.,origin.y-floorY(origin.xz));
 float k=ambient?0.:max(0.,tip.y-floorY(tip.xz));
 vec2 a=origin.xz-h*s,b=tip.xz-k*s;
 float d=length(b-a);
 vec2 dir=d<.0001?vec2(1.,0.):(b-a)/d;
 float spread=.016+.049*max(h,k);
 float width=max(origin.w,tip.w)+spread*2.;
 vec2 uv=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));
 local=vec2(mix(-width,d+width,uv.x),width*(2.*uv.y-1.));
 vec2 u=a+mat2(dir,vec2(-dir.y,dir.x))*local;
 world=vec3(u.x,floorY(u)+.013,u.y);
 weight=floorPlane.w*(1.-smoothstep(88.,159.,length(eye-world)));
 shape=vec4(d,origin.w,tip.w,spread);
 gl_Position=projectPoint(world);
 if(atlas.z>0.)gl_Position=vec4(2.,2.,2.,1.);
}`,`in vec3 world;
in vec2 local;
flat in vec4 shape;
flat in float weight;
out vec4 result;
void main(){
 float h=clamp(local.x/max(.0001,shape.x),0.,1.);
 float r=mix(shape.y,shape.z,h);
 float d=length(local-vec2(shape.x*h,0.));
 float a;
 if(weight<0.)a=-weight*exp(-2.93*d*d/(r*r));
 else {
    float edge=shape.w+.33*fwidth(d);
    a=weight*(1.-smoothstep(r-edge,r+edge,d))*occlusion(world,.048);
    a*=r/(r+.69*edge);
 }
 if(world.z>850.&&world.z<892.){
    float t=clamp((world.z-854.811)/36.581,0.,1.);
    float gap=8.412-4.733*sin(2.54469*t)-abs(world.x+120.-3.143*sin(t*6.283185));
    a*=smoothstep(.179,.391,gap);
 }
 result=vec4(.059,.041,.032,a);
}`);
function shadows(actor,pose,out,k){
 const {height:h,route:{ground},form}=actor;
 const {bones,frame:{x,y,z},feet}=pose;
 const u=(ground(x+h*.5,z)-ground(x-h*.5,z))/h;
 const v=(ground(x,z+h*.5)-ground(x,z-h*.5))/h;
 const b=y-u*x-v*z;
 const put=(a,c,r,s,opacity)=>{
    out.set([...a,r*h,...c,s*h,b,u,v,opacity],k);k+=12;
 };
 const hip=point(bones.back,[0,.699,form.hip]),chest=point(bones.back,[0,.714,form.shoulder]);
 const neck=point(bones.head,form.head),nose=point(bones.head,form.nose);
 put(hip,chest,form.torso*2.293,form.torso*2.748,-.216);
 put(hip,chest,form.torso*1.33,form.torso*1.4,.476);
 put(chest,neck,form.torso*.837,form.torso*.761,.377);
 put(neck,nose,form.torso*.932,form.torso*.446,.346);
 put(hip,point(bones.tail2,form.tail[2]),.044,.028,.151);
 if(form.trunk.length){
    const bend=point(bones.trunk1,form.trunk[1]),tip=point(bones.trunk3,form.trunk[3]);
    put(nose,bend,.094,.071,.387);
    put(bend,tip,.071,.042,.422);
 }
 for(let i=0;i<4;i++){
    const {x,y,z,up,knee,shoulder}=feet[i];
    const p=[x,y,z],r=form.legs[i].width;
    put(shoulder,knee,r*1.179,r*.74,.271);
    put(knee,p,r*.687,r*.686,.33);
    put(p,p,r*2.324,r*2.324,-.512*max(.059,1-up/.129));
 }
 return k;
}
function group(actors,bounds,range){
 let count=0,total=0,stamps=0;
 for(const a of actors){
    const {vertices,indices}=a.form.form;
    a.offset=count;
    count+=vertices.length/10;
    total+=indices.length;
    stamps+=a.form.trunk.length?19:17;
 }
 const vertices=new Float32Array(count*13),indices=new Uint32Array(total),shadow=new Float32Array(stamps*12);
 let at=0;
 for(const a of actors){
    const src=a.form.form;
    for(const i of src.indices)indices[at++]=i+a.offset;
    for(let i=0,j=13*a.offset;i<src.vertices.length;i+=10,j+=13){
       vertices.set(src.vertices.subarray(i+6,i+10),j+6);
       vertices.set(src.vertices.subarray(i,i+3),j+10);
    }
 }
 let last;
 function animate(time){
    if(time===last)return;
    let k=0;
    for(const a of actors){
       a.pose=march(a,time);
       skin(a,a.pose.bones,vertices);
       k=shadows(a,a.pose,shadow,k);
    }
    last=time;
 }
 animate(0);
 const visible=()=>!EV.quiet?.();
 return [{key:'wildlife',vertices,indices,layout:[3,3,4,3],actors,bounds,range,visible,animate},
   {key:'wildlifeShade',layout:[4,4,4],vertices:shadow,instances:shadow.length/12,bounds,
     range:min(range,175),visible,animate,transparent:true}];
}
// A shared flight mesh in units of half-span. The wrist leads each
// stroke and the tips trail behind it. Separate flights include a long
// glide, individual correction strokes and banking into a thermal.
function winged(kind,lite){
 const m=W.craft(),raven=kind==='raven',eagle=kind==='eagle';
 const feathers=raven?[.106,.112,.135]:eagle?[.291,.197,.131]:[.497,.324,.193];
 const dark=shade(feathers,.569),chin=eagle?[.928,.916,.831]:raven?feathers:[.864,.707,.518];
 const beak=raven?ink:[.925,.636,.245];
 const n=lite?8:13;
 const body=[[-.236,.018,.016,0],[-.168,.066,.053,0],[-.039,.091,.086,.004],
   [.067,.091,.089,.004],[.143,.077,.071,.002],[.197,.056,.048,.021],
   [.234,.061,.057,.027],[.274,.054,.047,.026],[.299,.034,.027,.019],[.318,.018,.012,.012]];
 for(let j=0;j<body.length;j++){
    const [z,w,h,y]=body[j],first=m.count();
    const a=body[max(0,j-1)],b=body[min(j+1,body.length-1)];
    for(let i=0;i<n;i++){
       const t=TAU*i/n,u=sin(t),v=cos(t);
       const normal=unit([u,v,((a[1]-b[1])*u*u+(a[2]-b[2])*v*v)/(b[0]-a[0])]);
       const c=j>4?chin:colour(feathers,chin,(eagle?.13:.684)*smooth(-v));
       m.vertex([w*u,y+h*v,z],normal,c);
    }
    if(j)m.bridge(first-n,first,n);
 }
 m.tube([[0,.026,.281],[0,.024,.328],[0,.012,.361],[0,-.008,.356]],[.035,.029,.018,.003],beak,7);
 for(const s of sides)m.ball(s*.052,.034,.263,.012,.011,.012,ink,6,4);
 function vane(start,end,width,hue,side){
    const axis=unit(sub(end,start)),sideways=unit([axis[2],0,-axis[0]]);
    const normal=unit(cross(axis,sideways));
    const steps=lite?3:5;
    for(let k=0;k<=steps;k++){
       const t=k/steps,w=width*(.547+.496*sin(PI*t))*(1-.936*t**6),mid=lerp(start,end,t);
       const first=m.count();
       mid[1]+=.013*sin(PI*t);
       for(const f of [-1,0,1]){
          const p=ray(mid,sideways,f*w);
          p[1]+=f===0?.004:0;
          m.vertex(p,normal,[...shade(hue,(.802+.21*(1-t))*(1+side*f*.078)).slice(0,3),side?1:2]);
       }
       if(k)m.bridge(first-3,first,3,false);
    }
 }
 // The secondaries overlap a cambered wing. Gaps appear only at
 // the outer fingers. The hawk has a reddish fan, the raven a wedge.
 for(const s of sides){
    const profile=[[.041,.151,-.162,.008],[.181,.138,-.187,.029],[.351,.12,-.17,.041],
       [.547,.162,-.139,.043],[.695,.131,-.096,.037],[.791,.084,-.04,.021]];
    for(let i=0;i<profile.length;i++){
       const [x,lead,rear,y]=profile[i],first=m.count();
       for(let j=0;j<n;j++){
          const a=TAU*j/n,c=cos(a),q=sin(a);
          const w=(lead-rear)*.5;
          const p=[s*x,y+.026*c+.012*(1-q*q),rear+w*(q+1)];
          m.vertex(p,unit([-.031*s,c,.276*q]),[...shade(feathers,.817+.219*c+.163*q).slice(0,3),1]);
       }
       if(i)m.bridge(first-n,first,n);
    }
    const count=lite?8:15;
    for(let j=0;j<count;j++){
       const t=j/(count-1),x=.079+.518*t;
       const f=shade(feathers,.718+.269*cos(7*j));
       vane([s*x,.016+.044*t,.004],[s*(x+.071),.014+.023*t,-.227+.036*t],.439/count,f,s);
    }
    const primaries=eagle?8:7;
    for(let j=0;j<primaries;j++){
       const t=j/(primaries-1);
       const end=.742+.258*sin(.24+2.068*t);
       const z=-.19+.324*t-.026*sin(PI*t);
       vane([s*(.496+.118*t),.034+.012*t,-.076+.174*t],
         [s*end,.012+.021*t,z],.042-(raven?.01:0),shade(dark,.842+.193*cos(j*7.26)),s);
    }
 }
 const fan=eagle?chin:raven?dark:[.713,.329,.147];
 const count=lite?7:11;
 for(let j=0;j<count;j++){
    const f=2*j/(count-1)-1;
    vane([.031*f,.009,-.133],[f*(raven?.134:.169),.026,-.43+abs(f)*(raven?.109:.047)],.251/count,
       shade(fan,.932+.093*cos(j*3.47)),0);
 }
 return m.finish();
}
const soarVertex=`layout(location=0) in vec4 origin;
layout(location=1) in vec4 heading;
layout(location=2) in vec4 axis;
layout(location=3) in vec4 beat;
layout(location=4) in vec3 position;
layout(location=5) in vec3 normal;
layout(location=6) in vec4 surface;
out vec3 world,N,p;
out vec4 tint;
mat2 bend(float angle){
 float s=sin(angle),c=cos(angle);
 return mat2(c,s,-s,c);
}
void main(){
 p=position;
 vec3 q=p,n=normal;
 if(surface.w>.5&&surface.w<1.5){
    float side=sign(p.x);
    float primary=smoothstep(.466,.841,abs(p.x));
    mat2 wrist=bend(side*beat.y*primary);
    q.xy=wrist*(q.xy-vec2(side*.526,.026))+vec2(side*.526,.026);
    n.xy=wrist*n.xy;
    mat2 wing=bend(side*beat.x);
    q.xy=wing*(q.xy-vec2(.051*side,0.))+vec2(.051*side,0.);
    n.xy=wing*n.xy;
    q.z+=primary*.054*beat.y;
 }else if(surface.w>1.5){
    q.x*=beat.z;
    q.y+=(q.z+.169)*beat.w;
 }
 mat3 rotation=mat3(axis.xyz,cross(heading.xyz,axis.xyz),heading.xyz);
 world=origin.xyz+rotation*q*origin.w;
 N=rotation*n;
 tint=vec4(surface.rgb,0.);
 
 gl_Position=projectPoint(world);
 if(atlas.z>0.)gl_Position=vec4(2.,2.,2.,1.);
}`;
W.register('soaring',soarVertex,`in vec3 world,N,p;
in vec4 tint;
out vec4 result;
void main(){
 vec3 v=normalize(eye-world),n=normalize(N);
 if(dot(n,v)<0.)n=-n;
 float vis=occlusion(world,.061);
 float light=max(0.,dot(n,sun))*vis;
 float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
 float line=p.z+.037*sin(7.18*abs(p.x));
 float band=cos(122.*line)*(1.-smoothstep(.009,.05,fwidth(line)));
 vec3 body=tint.rgb*(1.+.137*band*smoothstep(.074,.47,abs(p.x)));
 vec3 skyLight=vec3(.587,.621,.712)*(.871+.171*n.y);
 vec3 c=body*sqrt(skyLight*skyLight+1.32*light*warmSun*warmSun);
 c+=warmSun*edge*vis*.122;
 result=vec4(haze(c,world),1.);
}`);
function soarers(kind,tracks,bounds,lite){
 const mesh=winged(kind,lite),vertices=new Float32Array(tracks.length*16);
 function animate(t){
    tracks.forEach(([x,y,z,rx,rz,w,phase,yaw,span],i)=>{
       const u=t*w+phase,d=sin(.196*t+phase);
       const path=q=>{
          const a=rx*sin(q)+.081*rx*sin(2*q+.763);
          const b=rz*cos(q)+.106*rz*cos(2*q+.193);
          return [x+a*cos(yaw)+b*sin(yaw),y+2.153*sin(2*q+.634)+1.27*d,z+b*cos(yaw)-a*sin(yaw)];
       };
       const pos=path(u),prev=path(u-.035*w),next=path(u+.035*w);
       const forward=unit(sub(next,prev)),right=unit(cross([0,1,0],forward)),up=cross(forward,right);
       const lateral=dot(right,sub(sub(next,pos),sub(pos,prev)))/(.035*.035);
       const bank=clamp(atan2(lateral,9.81),-.78,.78);
       const axis=ray(right.map(v=>v*cos(bank)),up,-sin(bank));
       const pulse=smooth((sin(t*(kind==='raven'?1.299:.883)+phase*2.12)-.374)/.459);
       const wave=t*(kind==='eagle'?14.146:kind==='hawk'?18.43:23.492)+phase*4;
       vertices.set([...pos,span*.5,...forward,0,...axis,0,.087+pulse*.555*sin(wave),
          -.043+.61*pulse*sin(wave-1.177),1+.105*d,.056*sin(.789*t+phase)],16*i);
    });
 }
 animate(0);
 return {key:'soaring',kind,vertices,layout:[4,4,4,4],shape:mesh.vertices,indices:mesh.indices,
    shapeLayout:mesh.layout,instances:tracks.length,bounds,range:lite?303:466,animate,visible:()=>!EV.quiet?.()};
}
function birds(lite){
 return [
    soarers('eagle',[[663,433,-876,42.64,34.91,.286,1.162,.841,2.238]],[663,433,-876,52],lite),
    soarers('hawk',[[608,469,-986,73.27,53.56,-.194,3.411,2.553,1.345]],[608,469,-986,87],lite),
    soarers('raven',[[-946.4,253,-799,18.21,14.87,-.51,.638,.17,1.256],
       [-917,265,-764,23.16,16.19,.396,4.749,-1.161,1.157]],[-928,259,-781,54],lite)
 ];
}
function wildlife(field){
 const forms=new Map(),lite=field.n===513;
 function actor(kind,height,phase,start,pace,route){
    if(!forms.has(kind))forms.set(kind,sculpt(kind,lite));
    return {kind,height,phase,start,pace,route,form:forms.get(kind)};
 }
 // The two files keep the turn through the centre of the garden free.
 // A procession gathers outside the closed gate. Each takes a few
 // measured steps, settles, then looks about independently.
 const gate=[
    ['hare',.258,2.593,-.646,.877,860.51,855.923,-3.338,.337],
    ['cat',.268,1.961,-.328,.582,860.871,856.727,3.627,.511],
    ['fox',.403,4.741,.489,.771,863.719,858.093,2.642,.247],
    ['dog',.594,5.327,-.831,.849,865.617,859.414,-2.814,-.431],
    ['gazelle',.792,2.591,.341,.873,869.139,861.718,3.388,-.291],
    ['lion',1.107,3.711,.159,.876,872.743,865.167,-2.494,-.196],
    ['zebra',1.367,1.233,-1.981,.82,875.442,869.994,2.309,.222],
    ['giraffe',2.703,4.484,-1.571,.884,884.139,878.182,2.123,.002],
    ['elephant',2.593,2.134,-2.563,.81,886.381,882.496,-3.135,-.021]
 ].map(([kind,h,p,t,s,...path])=>actor(kind,h,p,t,s,arrival(...path)));
 const meshes=group(gate,[-120,20,873,23],lite?227:327);
 for(const [kind,h,phase,begin,pace,x,z,rx,rz,yaw] of [
    ['hare',.314,3.47,-1.361,.82,-1025.97,-459.67,.811,.616,-.71],
    ['ram',.969,1.139,-2.371,.534,-1103.62,-708.94,1.285,1.127,.971],
    ['deer',1.053,5.127,-3.421,.764,-1055.98,-717.64,3.897,2.736,.449]
 ]){
    const r=clearing(field,x,z,rx,rz,yaw);
    meshes.push(...group([actor(kind,h,phase,begin,pace,r)],[x,r.ground(x,z)+h,z,rx+2.731],lite?122:189));
 }
 return [...meshes,...birds(lite)];
}
W.wildlife=wildlife;
})();
