'use strict';
(() => {
const W=EV.world;
// A maple has no petals. Reserve the unused blue channel on its
// painted sprays so nearSprays can substitute the seven-lobed mesh.
W.mapleTag=-8;
const {sin,cos,min,max,PI}=Math;
function garden(field,seed=469109){
 const {shade,TAU,path}=W;
 const random=W.random(seed),range=(a,b)=>a+(b-a)*random();
 const bark=W.craft();
 const lite=field.n===513;
 const layers=[],rootSites=[];
 let branchesInWind=false;
 // Transport a ring along a limb. Keep whole repeats around each stem
 // and accumulate distance along the grain, even on a near-horizontal fork.
 // Channel 8 still identifies solid bark for the world and swim surveys.
 function wood(points,radius,sides,phase,species,flex){
    branchesInWind=true;
    const {sub,unit,dot,cross}=W;
    let frame,d=phase*.139;
    const stride=sides+1;
    const repeats=max(1,Math.round(radius(0,0)*3.12));
    for(let i=0;i<points.length;i++){
       const a=points[i],t=i/(points.length-1);
       if(i)d+=Math.hypot(...sub(a,points[i-1]));
       const axis=unit(sub(points[min(i+1,points.length-1)],points[max(i-1,0)]));
       if(!frame||Math.abs(dot(axis,frame))>.992)frame=Math.abs(axis[1])>.823?[1,0,0]:[0,1,0];
       const side=unit(cross(axis,frame));frame=cross(side,axis);
       const r=radius(t,i),start=bark.count();
       const behind=max(i-1,0),ahead=min(i+1,points.length-1);
       const taper=(radius(behind/(points.length-1),behind)-radius(ahead/(points.length-1),ahead))/
          max(.001,Math.hypot(...sub(points[ahead],points[behind])));
       const lean=min(.475,max(-.475,taper));
       for(let j=0;j<=sides;j++){
          const u=j/sides,angle=u*TAU+phase;
          const warp=.099*sin(phase+4.33*t)+.14*t;
          const c=cos(angle+warp),s=sin(angle+warp);
          const lobe=sin(angle*3.+.731+phase-t*1.26);
          const ridge=sin(angle*5.+2.136*phase+.72*t);
          const scale=r*(1.+.074*lobe+.058*ridge+.034*sin(7.*angle+3.*t));
          const normal=[c*frame[0]+s*side[0],c*frame[1]+s*side[1],c*frame[2]+s*side[2]];
          const v=[a[0]+normal[0]*scale,a[1]+normal[1]*scale,a[2]+normal[2]*scale];
          const twist=.134*cos(angle*3.+.731+phase-t*1.26)+.107*cos(angle*5.+2.136*phase+.72*t);
          // Follow the flare of the root plate and the raised lip at
          // each junction. A radial normal misses the top of these folds.
          const n=unit([normal[0]+(s*frame[0]-c*side[0])*twist+lean*axis[0],
             normal[1]+(s*frame[1]-c*side[1])*twist+lean*axis[1],
             normal[2]+(s*frame[2]-c*side[2])*twist+lean*axis[2]]);
          bark.vertex(v,n,[u*repeats,d,species+flex(i,t),8]);
       }
       if(i)bark.bridge(start-stride,start,stride,false);
    }
 }
 const green=[.28,.424,.108],olive=[.393,.48,.145],pine=[.113,.257,.172];
 const petals=[[.98,.49,.45],[1.,.674,.72],[.954,.857,.792],[.958,.677,.181],[.49,.414,.764],[.78,.415,.67],[.85,.896,.962]];
 function sprite(x,y,z,w,h,a,lean,kind,col,flower=col,ambient=1,twig=false,flex=0){
   const u=sin(a),v=cos(a),f=sin(lean),t=cos(lean);
   // Turn each spray about the growing shoot, keeping its attachment
   // fixed. Branches pointing out into a path no longer lie in shelves.
   const tilt=twig?.806*sin(x*3.7+y*1.93-z*2.815+a*1.67)*(kind===4||kind===5?.353:1):0;
   const c=cos(tilt),s=sin(tilt);
   layers.push(x,y,z,w*(v*c-u*t*s),w*f*s,-w*(u*c+v*t*s),h*u*f,h*t,h*v*f,
     col[0],col[1],col[2],flower[0],flower[1],flower[2],kind,random(),twig?-ambient-2*Math.round(flex*1000):ambient);
 }
 function tuft(x,y,z,s,kind=8,base=green,flower=petals[0],clear=false){
   const mark=layers.length;
   const q=range(0,PI);
   const shade=range(.65,1.14);
   for(let i=0;i<(lite?2:3);i++){
      const h=range(.89,1.24)*s;
      sprite(x,y+h*.412,z,h*range(.8,1.43),h,q+i*2.08,range(-.26,.31),kind,base,flower,shade);
   }
   // Clear a localized patch without reseeding the rest of the riverbank.
   if(clear)layers.length=mark;
 }
 function shrub(x,y,z,w,h,col=green,flower=null,count=6,clear=false){
   const mark=layers.length;
   const kind=flower?6:Math.floor(random()*4);
   for(let i=0;i<count;i++){
     const a=TAU*i/count+range(-.21,.21);
     sprite(x+sin(a)*w*.19,y+h*.46,z+cos(a)*w*.19,w*range(.78,1.06),h*1.18,a,range(-.77,.93),kind,col,flower||col,range(.64,1.09));
   }
   if(clear)layers.length=mark;
 }
 function crown(x,y,z,s,col=green,flower=null,count=9,flex=0,maple=false,spur=null){
    for(let i=0;i<count;i++){
      // Let a few loose clusters spill below the supporting limb.
      // Their stems share its joint, even as the outer flowers sway.
      const low=spur&&(i===1||i===4);
      const root=low?spur.p:null;
      const size=low?s*(.624+.091*sin(spur.a+i)):s;
      const a=(low?spur.a+(i===1?1.047:-1.047):i*2.3999683)+range(-.27,.27),lift=range(-.29,.29);
      const roll=range(-.291,.291);
      const height=size*range(.766,1.143);
      const choice=flower?6:Math.floor(random()*4);
      const kind=maple?3:choice;
      const w=size*range(.807,1.164),rise=range(.248,1.51)-lift;
      const lean=low?1.51+.512*rise:maple?.976+.583*rise+.186*sin(a+2*y):rise;
      // The painted bare stem starts inside each tile. Seat it on
      // the fork, with some tips sagging down under their own weight.
      const stem=(kind===2?.184:kind===6?.253:.272)*height;
      const rad=stem*sin(lean);
      const young=.51+.37*lift+.43*roll;
      const tint=[col[0]*(.939+.117*young),col[1]*(.943+.131*young),col[2]*(1.149-.227*young)];
      sprite((low?root[0]:x)+rad*sin(a),(low?root[1]:y)+stem*cos(lean),(low?root[2]:z)+rad*cos(a),
         w,height,a,lean,kind,tint,maple?[0,0,W.mapleTag]:flower||tint,
         (range(.737,1.148)+lift*.481)*(low?.934:1),true,low?spur.flex:flex);
    }
 }
 function tree(x,z,h,kind='willow',y=field.height(x,z),tint=null,twigs=null){
   const willow=kind==='willow',blossom=kind==='cherry',maple=kind==='maple';
   const flower=blossom?petals[Math.floor(range(0,3))]:null;
   const color=shade(tint|| (willow?[.319,.421,.148]:blossom?[.314,.288,.157]:green),range(.762,1.151));
   const angle=range(0,TAU);
   // Include planted trees in the shade and ground-cover pass without
   // adding a second trunk or disturbing the garden's random stream.
   if(h>=3.49)rootSites.push(x,y,z,h,blossom?2:1,angle/TAU);
   // Old cherries reach out into the open bank. A low dogleg and a
   // compensating lean in the crown keep the trunk off its own axis.
   const old=blossom&&h>3.49&&!twigs?.fixed;
   const bearing=old?angle+.618*sin(x+z):angle;
   const slant=old?.086+.067*sin(x*.237-z*.422):0;
   const point=(f,r,a)=>{
      const d=slant*f*(1.23-.35*f);
      const knee=old?.049*sin(7.81*f)*min(1,3.2*f):0;
      return [x+(r*sin(a)+sin(angle+f*5)*(maple?.082:.046)+d*sin(bearing)+knee*cos(bearing))*h,
           y+f*h,z+(r*cos(a)+cos(angle+f*3)*(maple?.057:.038)+d*cos(bearing)-knee*sin(bearing))*h];
   };
   const woodType=blossom?3:willow?4:2;
   const leader=point(.863,.035,angle);
   const trunk=path([[x,y-h*.132,z],[x,y,z],point(.147,.018,angle+.127),
      point(.286,.015,angle+.451),point(.397,.031,angle),point(.544,.039,angle-.363),
      point(.68,.042,angle-.944),leader],2);
   const radii=[.051,.056,.062,.049,.039,.037,.036,.034,.03,.025,.021,.016,.012,.008,.0023];
   const sway=twigs?.fixed?0:min(h,16)*(willow?.0123:blossom?.0094:.0084);
   const trunkFlex=i=>sway*.579*(max(0,i-5)/9)**2;
   wood(trunk,(_,i)=>h*radii[i],lite?8:12,angle,woodType,trunkFlex);
   // Root flares track the local bank, widening where the stem meets
   // the ground, then tapering to toes buried along the slope.
   const onBank=h>3.49&&field.height&&Math.abs(field.height(x,z)-y)<h*.194;
   const soil=(u,v)=>onBank?min(y+.13*h,W.surveyPair?.(field,u,v)?.[0]??field.height(u,v)):y;
   for(let j=0;j<6;j++){
      const a=angle+j*1.047+.148*cos(3.27*j+angle);
      const length=range(.096,.15)*(1.019+.229*sin(a*4.743));
      const k=.585*sin(5.8*a+z*.125);
      const ray=(t,level,exposure,side=0)=>{
         const u=a+k*t*t+side;
         const X=x+h*length*t*sin(u),Z=z+h*length*t*cos(u);
         return [X,y+h*level+exposure*(soil(X,Z)-y),Z];
      };
      const sockets=[trunk[4],W.lerp(trunk[3],ray(.26,.084,.187),.63),
         ray(.334,.05,.574),ray(.417,.029,.897),ray(.542,.012,1),
         ray(.703,.006,1),ray(.879,.0007,1),ray(1.081,-.018,1)];
      const rad=[.022,.025,.0256,.0221,.0174,.0124,.0068,.0026];
      const scale=.963+.216*sin(a*3.663+4.63);
      wood(sockets,(_,i)=>h*rad[i]*scale,lite?5:7,a,woodType+10,()=>0);
      if(h>9.3&&!lite&&j%2===1){
         // Smaller lateral roots emerge where the overlying soil thins.
         const side=k>0?-.561:.561;
         const toes=[sockets[4],ray(.655,.0054,1,side*.24),ray(.768,.001,1,side*.52),
            ray(.921,.0017,1,side*.647),ray(1.086,-.017,1,side)];
         wood(toes,(_,i)=>[.012,.0096,.0076,.0053,.0028][i]*h,5,a+.176,woodType+10,()=>0);
      }
   }
   const branches=lite?8:12;
   for(let j=0;j<branches;j++){
     const a=angle+j*2.4+(old?.312*cos(3.41*j+bearing):0);
     let reach=range(.18,willow?.392:.461),dy=range(willow?.628:.492,.859);
     if(willow){
        // The short inner leaders crest above the longer, pendant
        // forks. A few gaps expose the arch below the outer curtains.
        dy=.891-.704*(reach-.18)+.583*(dy-.753)+.041*sin(3.07*a+.521);
     }
     if(maple){
        // Spread the lower fans over the bank. Give the top leader
        // shorter, ascending arms and the lower forks an uneven reach.
        const layer=j%4;
        dy=.369+.137*layer+.267*(dy-.543)+.041*sin(1.271*a);
        reach=(.197+reach*.655)*(1.159-.146*layer);
     }
     // Remnants of an early wide fork grow out below the younger
     // uprights. Stagger their angles and heights between individuals.
     const tier=old?(j*5+Math.floor(7*angle))%branches:0;
     if(old){
        const t=tier/(branches-1);
        const growth=(.831+.294*reach+.159*cos(a-bearing));
        reach=(.497-.297*t+.051*sin(a*4.918+angle))*growth;
        dy=.374+.446*t+.26*(dy-.626)+.047*sin(3.174*a+angle);
     }
     const high=point(dy,reach,a);
     // Choose the insertion by the height and reach of this branch.
     // The first tangent continues upward before carrying the limb out.
     const node=old?4+Math.round(7*tier/(branches-1)):maple?4+Math.floor(1.53*(j%4))+Number(cos(a)>.5):
       max(5,min(10,Math.floor(6.34+5.92*(dy-.47)-3.9*(reach-.303)+sin(a+angle))));
     const fork=trunk[node];
     const delta=high[1]-fork[1];
     const knee=point(dy,reach*.396,a+range(-.582,.511));
     knee[1]=fork[1]+delta*(willow?.627:maple?.746:.458)+h*.031*cos(a*3.643);
     const bend=point(dy,reach*.736,a+.199*sin(a*3.1+angle));
     bend[1]=fork[1]+delta*(willow?.953:maple?1.119:.742)-h*.021*cos(a*2.741);
     if(old){
        // Measure sideways bends across the actual reach. Even a short
        // limb on the inside of the leaning trunk keeps heading out.
        const dx=high[0]-fork[0],dz=high[2]-fork[2];
        const span=min(h*.374,Math.hypot(dx,dz));
        const curve=.138*sin(a*3.73+bearing)+.038;
        knee[0]=fork[0]+.379*dx+curve*dz;
        knee[1]=fork[1]+.61*delta+span*(.092+.098*cos(a*3.421));
        knee[2]=fork[2]+.379*dz-curve*dx;
        bend[0]=fork[0]+.72*dx-.29*curve*dz;
        bend[1]=fork[1]+.831*delta+span*(.067+.127*sin(a*3.544));
        bend[2]=fork[2]+.72*dz+.29*curve*dx;
     }
     const heel=W.lerp(fork,knee,.389);
     heel[1]+=old?.122*delta:.069*delta;
     heel[0]+=h*.013*cos(a+angle);
     heel[2]-=h*.011*sin(a+angle);
     const radius=h*min(radii[node]*.769,.0129+.0157*reach+.003*cos(a*4.318));
     const scaffold=path([fork,heel,knee,bend,high],2);
     // The collar swells into its parent. Secondary forks taper to
     // living twigs, leaving room for light below the crown.
     const widths=[1.12,1.04,.846,.749,.639,.539,.43,.329,.233];
     const branchFlex=i=>trunkFlex(node)+sway*(.338+.314*reach+.296*dy)*(i/8)**1.64;
     wood(scaffold,(_,i)=>radius*widths[i],lite?4:5,a,woodType,branchFlex);
     for(let k=0;k<3;k++){
       let r=reach*range(.67,1.14),q=a+range(-.47,.47);
       let f=dy+(maple?.491:willow?.596:1)*range(-.071,.116);
       if(old){
          r=reach*[1.064,.862,.539][k]+.297*(r-reach*.848);
          q=a+[.036,.317,-.416][k]*(j%2?1:-1)+.478*(q-a);
          f=dy+.546*(f-dy)+[.004,.057,.082][k]+.041*sin(q*3.716);
       }
       const p=point(f,r,q);
       // Keep one shoot on the live tip. Grow the two laterals
       // from the curved limb instead of fanning rods from the trunk.
       const start=k===0?high:k===1?bend:knee;
       const elbow=W.lerp(start,p,.54);
       elbow[1]+=(willow?.036:.018)*h;
       elbow[0]+=.016*h*sin(q*3.731+angle);
       elbow[2]+=.014*h*cos(q*2.57+a);
       const base=branchFlex(8-2*k);
       const flex=base+sway*(.142+.327*Math.hypot(...W.sub(p,start))/h);
       if(old){
          const section=path([start,elbow,p],2);
          const foot=radius*widths[8-k*2]*.887;
          wood(section,t=>foot*(.084+.916*(1-t)),4,q,woodType,(_,t)=>base+(flex-base)*t*t);
       }else wood([start,elbow,p],(_,i)=>h*[.0057,.0036,.0007][i],3,q,woodType,(_,t)=>base+(flex-base)*t*t);
       const scale=h*range(.176,.34);
       if(old){
          // Mix unfolding bronze leaf and deep pink buds in the shade
          // with pale, spent flowers near the exposed ends of a shoot.
          const young=.5+.311*cos(q*3.69+angle)+.184*sin(q*7.861+f*4.18);
          const light=.719+.316*f+.082*sin(4.71*q-angle);
          const hue=[light*flower[0],light*flower[1]*(.971-.274*young),light*flower[2]*(1.051-.194*young)];
          const leaf=[color[0]*(.761+.209*young),color[1]*(.84+.062*f),color[2]*(.937-.146*young)];
          crown(...p,scale*(twigs?.702:.882),leaf,hue,lite?4:7,flex,false,
             {p:elbow,a:q,flex:base+(flex-base)*.25});
       }else if(maple){
          const fresh=.521+.261*sin(q*4.87+r*12)+.218*cos(2.119*a+f*2);
          const tint=[color[0]*(.622+.411*f+.232*fresh),color[1]*(.741+.693*fresh)+.069*f*fresh,
             color[2]*(1.563-.784*fresh)];
          crown(...p,scale*1.06,tint,null,lite?4:7,flex,true);
       }else crown(...p,twigs?scale*.72:willow?scale*.663:scale,color,flower,lite?4:7,flex);
       if(twigs)twigs.bud(p,scale*1.34,flex);
       if(willow)for(let n=0;n<(lite?5:8);n++){
          const turn=q+range(-1.02,1.02);
          const pt=[p[0]+sin(turn)*scale*.257,p[1]+range(.03,.2)*scale,p[2]+cos(turn)*scale*.257];
          const length=range(.219,.726);
          const len=h*min(f*.957,length+1.146*(r-.241)),width=scale*range(.269,.647);
          const yaw=turn+range(-.576,.576),drop=range(-.177,.063),reach=-sin(drop)*len*.423;
          sprite(pt[0]+sin(yaw)*reach,pt[1]-len*.423*cos(drop),pt[2]+cos(yaw)*reach,
             width,len,yaw,drop,4+(n%2),[color[0]*(1.011+f*.191),color[1]*(1.024+f*.077),color[2]*1.139],W.sub(p,pt),range(.816,1.223),true,flex);
       }
     }
   }
   crown(...leader,h*(maple||old?.268:willow?.261:.335),color,flower,lite?7:14,trunkFlex(14),maple);
 }
 // Fifteen ascending forks. Every spray grows from a joint in
 // that fork. The seed stream still advances 6 steps per branch.
 function spire(x,y,z,h,r=.113,col=pine){
    const radius=h*r,turn=sin(x*2.314+z*1.09)*PI;
    if(h>=3.49)rootSites.push(x,y,z,h,0,.5+turn/TAU);
    // Cypress shoots tend to grow upright at the ends. Vary the
    // length of the skirt and let successive tiers overlap. A row
    // beside a path has the same habit but a different outline.
    const habit=sin(5.311*turn+1.74*x+z*.617),gust=sin(turn*2.215+.631*z);
    const bend=radius*(.118+.152*sin(turn));
    const stem=t=>[x+sin(turn)*bend*t*t+.037*radius*t*sin(turn+4.9*t),
       y+h*t,z+cos(turn)*bend*t*t+.031*radius*t*sin(turn+6.1*t)];
    const nodes=[-.527/h,0,.051];
    for(let i=0;i<15;i++)nodes.push(.067+.747*i/14+.0137*sin(i*1.971+turn)+.028*habit*(1-i/14));
    nodes.push(.885,.965);
    const guide=nodes.map(stem);
    const girth=min(.0207,.00834+r*.086)*h;
    const sway=min(29,h)*(.009+.0028*cos(turn*7.773));
    const baseFlex=i=>sway*max(0,nodes[i]-.071)**1.914;
    wood(guide,(_,i)=>girth*(i===0?1.287:i===1?1.496:1.075-1.035*nodes[i]),
       lite?5:7,turn,2,baseFlex);
    const green=col[1]*.76+.081;
    for(let j=0;j<15;j++){
       const t=j/14,roll=random(),a=turn+2.39996*j+.503*(roll-.5);
       const level=nodes[3+j],base=guide[3+j];
       const crown=1.-.858*t*t*t;
       const envelope=(1.031+.205*sin(PI*min(1,t*(1.26+.154*habit))))*crown;
       const w=radius*envelope*(.993+.212*roll)*(.991+.084*gust);
       const edge=w*(.347+.089*roll)*(1.-.578*t*t*t);
       const rise=h*(.054+.033*roll-.026*t*t+.0095*sin(2.794*j+turn));
       const span=girth*(.36-.234*t);
       const elbow=[base[0]+sin(a-.147)*edge*.63,base[1]+rise*.354,base[2]+cos(a-.147)*edge*.63];
       const tip=[base[0]+sin(a)*edge,base[1]+rise,base[2]+cos(a)*edge];
       const flex=baseFlex(3+j);
       const give=(rise+.66*edge)*.029;
       const move=[flex,flex+.249*give,flex+give];
       wood([base,elbow,tip],(_,i)=>span*[1.,.627,.192][i],lite?3:4,a,2,i=>move[i]);
       for(let k=0;k<3;k++){
          const side=k===0?0:k===1?1:-1;
          const pick=k===0?roll:random(),seed=random();
          const angle=a+side*(.816+1.343*pick);
          const u=sin(angle),v=cos(angle),yaw=angle+side*(.219+.724*seed)+.408*gust;
          const width=w*(k===0?1.023:1.16)*(.918+.228*pick);
          // Shorter outer fans point out into the light, tall leaders
          // fill the hollows above their elbows and bend back in.
          const reach=w*(k===0?.387:.728)*(1.-.791*t*t)*(1.132-.511*seed);
          const length=h*(k===0?.376-.192*t:.349-.149*t)*(.682+.614*seed)*(1.-.077*habit);
          const age=.121*habit+.095*(roll-.5)+.043*gust;
          const kind=16+((j+k)%2);
          const open=(k===0?.984:.897)*(.864+.263*pick);
          // The top spray starts at the tip, its neighbours at
          // the elbow. The stored centre is above the living joint.
          const at=k===0?tip:elbow;
          const joint=move[k===0?2:1];
          layers.push(at[0]+.319*u*reach,at[1]+.319*length,at[2]+.319*v*reach,
            width*cos(yaw),0,-width*sin(yaw),u*reach,length,v*reach,
            (col[0]*.713+.084)*(1.+age),green*(1.014+.583*age),(col[2]*.756+.023)*(1.-age),
            u,level,v,kind,seed,open+2*Math.round(1000*joint));
       }
    }
 }
 // Pines on the headland carry an open, wind-pruned crown. Grow the
 // trunk first, then attach long ascending limbs at its actual collars.
 // Branches on the exposed side grow short. Downwind branches turn
 // horizontal before their smaller shoots curl back towards the sun.
 function shorePine(x,z,h,heading,lean,seed){
    const rng=W.random(seed),vary=(lo,hi)=>lo+(hi-lo)*rng();
    const ground=(u,v)=>W.surveyPair(field,u,v)[0];
    const y=ground(x,z),drift=sin(heading),sweep=cos(heading);
    const phase=vary(0,TAU),radius=h*vary(.025,.039);
    const color=shade([.189,.297,.142],vary(.85,1.167));
    const bend=h*lean,flex=h*vary(.0051,.0086);
    const cross=vary(-.086,.091)*h;
    const line=t=>{
       const run=bend*t*(1.051-.049*t)+sin(10.37*t+phase)*h*.024*t;
       const side=t*cross+.04*h*sin(6.37*t)*t;
       return [x+drift*run+sweep*side,y+h*t,z+sweep*run-drift*side];
    };
    const points=[-.146,0,.053,.163,.309,.414,.506,.571,.641,.712,.78,.842,.903,.936];
    const trunk=points.map(line),sway=points.map(t=>flex*max(0,t-.098)**1.941);
    wood(trunk,(_,i)=>radius*(i<2?1.425:i===2?1.196:1.062-1.084*points[i]),
       lite?6:10,phase,2,i=>sway[i]);
    rootSites.push(x,y,z,h,0,phase/TAU);
    for(let j=0;j<5;j++){
       const a=phase+j*TAU/5+vary(-.36,.4),w=radius*vary(2.6,5.3);
       const root=[trunk[3],trunk[2]];
       for(const t of [.324,.691,1.]){
          const b=a+.243*sin(4.*t),u=x+w*t*sin(b),v=z+w*t*cos(b);
          root.push([u,ground(u,v)+radius*(t===1?-.592:.178-.32*t),v]);
       }
       wood(root,(_,i)=>radius*[.116,.539,.418,.251,.052][i],lite?4:6,a,2,i=>i===0?sway[3]:0);
    }
    function step(base,angle,span,rise){
       return [base[0]+span*sin(angle),base[1]+rise,base[2]+span*cos(angle)];
    }
    function fan(tip,wind,angle,length,high,light){
       const spread=length*vary(.777,1.163),a=angle+vary(-.222,.237);
       const t=vary(.382,1.353),width=spread*vary(.733,1.006);
       const u=sin(a),v=cos(a),reach=spread*sin(t),rise=spread*cos(t);
       const age=vary(.774,1.166),col=shade(color,age);
       const paint=(rng()>.45?16:17),level=light*vary(.823,1.071);
       layers.push(tip[0]+.319*reach*u,tip[1]+.319*rise,tip[2]+.319*reach*v,
          v*width,0,-u*width,reach*u,rise,reach*v,col[0],col[1],col[2],u,high,v,paint,rng(),
          level+2*Math.round(1000*wind));
    }
    for(let j=0;j<11;j++){
       const row=4+min(9,j),at=trunk[row],s=points[row];
       const a=phase+2.39996*j+vary(-.412,.386);
       const lee=.5+.5*cos(a-heading),young=j/10;
       const span=h*(.159+.283*sin(PI*(.08+.866*young)))*(.69+.337*lee)*vary(.833,1.168);
       const rise=h*min(.983-s,vary(.156,.268)),dip=h*vary(-.075,.038);
       const turn=vary(-.64,.707);
       const baseSway=sway[row],spring=span*vary(.012,.02);
       const run=[at],pull=[baseSway];
       for(const t of [.248,.56,.818,1.]){
          const b=a+turn*t*t;
          const v=rise*(.46*t+.54*t*t)+dip*sin(PI*t);
          const p=step(at,b,span*t,v);
          p[0]+=.318*bend*t*t;p[2]-=.205*bend*t*t;
          run.push(p);pull.push(baseSway+spring*t*t);
       }
       const thickness=radius*(.534-.32*young);
       wood(run,(_,i)=>thickness*[1.,.811,.523,.347,.103][i],lite?4:6,a,2,i=>pull[i]);
       const light=.71+.271*young+.164*lee;
       for(let f=0;f<3;f++){
          const k=f+2,b=a+turn*.77+(f===2?0:(f?.984:-.95))+vary(-.361,.37);
          const shift=h*vary(.078,.167),vertical=h*vary(.046,.124)*(1.-.514*young);
          const hand=step(run[k],b+.176,shift*.54,vertical*.151);
          const tip=step(run[k],b,shift,vertical);
          const w=pull[k]+shift*.026;
          const gust=[pull[k],W.mix(pull[k],w,.383),w];
          wood([run[k],hand,tip],(_,i)=>thickness*[.39,.21,.052][i],lite?3:4,b,2,i=>gust[i]);
          for(let i=0;i<6;i++){
             const low=i%3===1,c=low?hand:tip;
             const scale=h*(.202-.056*young)*(low?.827:1.);
             fan(c,low?gust[1]:w,b+i*2.39996,scale,s,light*(low?.821:1.));
          }
       }
    }
    for(let j=0;j<8;j++)fan(trunk[13],sway[13],phase+2.39996*j,h*.181,.96,1.11);
 }
 function finish(bounds=null,shedding=false){
   const result=[];
   if(bark.count()){
      const tree=bark.finish({bounds,branches:branchesInWind});
      if(rootSites.length)tree.rootSites=new Float32Array(rootSites);
      result.push(tree);
   }
   if(layers.length)result.push({key:'garden',vertices:new Float32Array(layers),layout:[3,3,3,3,3,3],instances:layers.length/18,bounds,shedding});
   return result;
 }
 return {tree,crown,tuft,shrub,spire,shorePine,sprite,wood,petals,green,olive,pine,finish};
}
const plantVS=W.wind+W.crownMotion+`layout(location=0) in vec3 center;
layout(location=1) in vec3 branch;
layout(location=2) in vec3 stalk;
layout(location=3) in vec3 color;
layout(location=4) in vec3 flower;
layout(location=5) in vec3 info;
out vec3 world,C,F;
out vec4 localInfo;
out vec2 tremor;
uniform float forestRadius;
out vec2 tex;
void main(){
 int k=int(info.x);
 float coverage=1.;
 bool shrub=info.z>=0.&&(k<4||k==6);
 if(shrub&&!shadowMode&&!reflecting&&atlas.z==0.){
    float radius=forestRadius<160.?7.6:10.6;
    float d=distance(eye,center)/radius;
    float start=.154+.417*info.y;
    coverage=smoothstep(start,start+.375,d);
 }else if((info.z<0.||k>=16)&&(!shadowMode||(k==3&&flower.b< -7.9&&lightBox.w==18.))&&!reflecting&&atlas.z==0.){
    // Near the camera full twigs take over from painted clusters.
    // Tuck each backing spray back into its fork. Cutting holes in
    // a blossom by pixel left a fixed screen of dots on moving trees.
    float radius=forestRadius<160.?12.:18.;
    float keep=k==6?.058:k>=16?.181:k<4?.117:.035;
    float dist=distance(eye,center)/radius;
    float t=.467+.317*info.y;
    float strip=k>=16?.972:1.;
    coverage-=strip*(1.-smoothstep(t-.189,t+.117,dist))*smoothstep(keep,keep+.127,info.y);
 }
 vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));
 bool willow=k==4||k==5;
 bool twig=info.z<0.;
 float pivot=shrub?.108:willow?.077:k==2?.316:k==6?.247:k>=16?.181:twig?.228:.064;
 float root=willow?.423:pivot-.5;
 vec3 r=branch*(q.x-.5)+stalk*(q.y-.5);
 localInfo=vec4(q.y,sprayTint(info.z),info.x,info.y);
 if(info.z<0.){
    // Negative exposure marks a tree spray. Its actual orientation
    // gives the lit and sheltered sides, also in reflected views.
    bool trailing=k==4||k==5;
    vec3 normal=cross(branch,stalk);
    vec3 outside=normalize(vec3(normal.x,0.,normal.z)+vec3(-branch.z,0.,branch.x)*.23);
    float tip=trailing?1.-q.y:q.y;
    // The triangle strip folds across the diagonal. Subtract
    // exactly the distance of this species' stem from that line.
    float curl=abs(q.x+q.y-1.)-abs(root);
    r+=outside*(length(branch)*curl*(trailing?.147:.119));
    vec3 n=normalize(outside+vec3(0.,trailing?.187:.513*tip,0.)+normalize(branch)*(1.21*q.x-.605));
    localInfo.w=dot(n,sun);
 }
 vec3 vane=vec3(0.);
 if(k>=16){
    vec3 outside=vec3(flower.x,0.,flower.z);
    // Fold the spray along its diagonal, with sun on the outward tips.
    r-=outside*(length(branch)*.122*(abs(q.x+q.y-1.)-abs(root)));
    vane=normalize(outside+vec3(0.,.124+.417*q.y,0.)+normalize(branch)*(.9*q.x-.45));
    localInfo.y*=.919+.155*flower.y;
 }
 float tip=willow?1.-q.y:q.y;
 float height=length(stalk);
 // The hinge is the painted stem, inside the texture border. An
 // affine bend about it keeps the root fixed when the spray tilts.
 float extent=sqrt(max(0.,coverage));
 vec3 join=stalk*root;
 r=join+(r-join)*extent;
 float arm=height*(tip-pivot)*extent;
 vec3 air=valleyWind(center,(willow?.37:twig?.19:.075)+height*.042);
 float phase=(3.698+.924*info.y)*clock+center.y*.861+info.y*6.28+.742*center.z-1.016*center.x;
 float flutter=sin(phase+1.267*air.x+.49*sin(phase*.581));
 tremor=vec2(0.);
 if(k<8||k>=16)tremor=vec2(flutter,sin(phase*1.41-1.052*center.y+.539*air.y))*air.z;
 float weight=willow?.103:twig?.054:k>=16?.036:.119;
 float twist=height*extent*(q.x-.5)*flutter*(.27+air.z)*(twig?.021:.013);
 vec2 swing=air.xy+vec2(.31,.15)*flutter*air.z;
 if(twig)localInfo.w+=.242*flutter*air.z*tip;
 if(k>=16){
    vec4 rotor=pineTurn(center,normalize(stalk),air,height,info.y,flutter);
    r=join+pineSweep(rotor,r-join);
    localInfo.w=dot(pineSweep(rotor,vane),sun);
 }
 world=center+r;
 // Draw the top of a willow down to its actual supporting fork.
 // The free end keeps its spread when the wind comes through.
 if(willow&&twig)world+=flower*(q.y/(1.-pivot));
 if(twig||k>=16){
    vec3 start=center+join;
    // Bend the whole card at the painted branch joint. Bending each
    // corner independently displaces its interpolated attachment.
    if(twig)world+=fountainBend(start+(willow?flower:vec3(0.)));
    world+=branchBend(start+(willow?flower:vec3(0.)),sprayFlex(info.z));
 }
 if(willow){
    world+=arm*willowArc(center,-normalize(stalk),air,height,info.y,flutter);
    world+=vec3(.592,.612,.806)*twist;
 }else if(k<16){
    world.xz+=swing*weight*arm+vec2(.592,.806)*twist;
    world.y+=twist-.46*weight*arm*dot(swing,stalk.xz)/max(height,.001);
 }
 gl_Position=projectPoint(world);
 if(extent<.001)gl_Position=vec4(2.,2.,2.,1.);
 if(!shadowMode&&atlas.z==0.&&distance(eye,center)>(k>=8&&k<14?421.:1190.))gl_Position=vec4(2.,2.,2.,1.);
 if(shadowMode&&distance(lightBox.xyz,center)>lightBox.w*2.21+84.)gl_Position=vec4(2.,2.,2.,1.);
 vec2 uv=vec2(info.y>.47?q.x:1.-q.x,1.-q.y);
 int tile=k>=16?k-2:k;
 tex=.25*(vec2(tile%4,tile/4)+mix(vec2(.011),vec2(.989),uv));
 C=color;F=flower;
}`;
const plantFS=W.twigMotion+W.bladeLight+`in vec3 world,C,F;
uniform float brushRadius;
in vec4 localInfo;
in vec2 tex;
out vec4 result;
void main(){
 // Keep grazing leaves in their own tile. Large derivatives used
 // to pull neighbouring grass and branches into a flat, bright bar.
 bool cypress=localInfo.z>15.5;
 vec2 lim=cypress?vec2(.028,.0456):vec2(.026);
 float scale=cypress?.749:.705;
 int tile=int(localInfo.z+.5);
 vec2 uv=tile>15?twigUV(tex,tile-2):tile<8?twigUV(tex,tile):tex;
 vec2 dx=clamp(dFdx(uv)*scale,-lim,lim),dy=clamp(dFdy(uv)*scale,-lim,lim);
 vec4 l=textureGrad(botanyTex,uv,dx,dy);
 // Fine stems lose coverage at grazing incidence. A flat branch
 // seen edge-on must not become a solid strip of average leaf colour.
 vec3 dp=dFdx(world),dq=dFdy(world);
 vec3 axis=cross(dp,dq);
 vec3 slope=bladeSlope(l.gb/max(l.a,.039),dp,dq,dx,dy);
 float open=abs(dot(normalize(axis),normalize(eye-world)));
 float edgeOn=1.-smoothstep(.01,.331,open);
 // Let individual leaves thin out as the camera enters a spray.
 // Preserve intentional macro subjects and the original cast shadows.
 float brush=brushRadius>0.?1.-smoothstep(.46*brushRadius,brushRadius,distance(eye,world)):0.;
 if(l.a<.363+.378*edgeOn*edgeOn+brush*.87)discard;
 float value=clamp(l.r/l.a,.04,1.);
 bool greenLeaf=cypress||localInfo.z<5.5;
 float hue=clamp(l.b/l.a,0.,1.);
 float fresh=clamp(l.g/l.a,0.,1.);
 if(greenLeaf)fresh=leafMaterial(fresh);
 float turn=greenLeaf?clamp(dot(slope,sun),-.64,.64)*fresh:0.;
 vec3 tint=mix(vec3(.234,.146,.078),mix(C,F,greenLeaf?0.:hue),fresh);
 vec3 v=normalize(eye-world);
 float low=localInfo.z>7.5?1.:0.;
 float sh=.22+.78*occlusion(world,.416);
 float trans=pow(max(0.,dot(-v,sun)),3.);
 if(localInfo.y<0.){
    bool trailing=localInfo.z>3.5&&localInfo.z<5.5;
    float side=smoothstep(-.641,.912,localInfo.w+1.13*turn);
    float height=smoothstep(.019,.948,localInfo.x);
    float light=(.117-.896*localInfo.y)*(.757+.281*height)*(1.-.274*edgeOn);
    float thin=smoothstep(.341,.853,value)*fresh;
    float bloom=greenLeaf?0.:hue;
    if(trailing){
       // A trailing branch is lit along its vertical seams. Thin tips
       // still pick up skylight beneath a denser crown.
       tint*=mix(vec3(.793,.947,1.126),vec3(1.097,1.043,.911),height);
       float gleam=smoothstep(.421,.79,value)*side;
       light*=1.072+.316*gleam+.117*trans;
       sh=sh+.134*thin*(1.-sh);
    }
    vec3 sky=vec3(.551,.667,.802)*(.712+.455*value)*(.751+.281*height);
    vec3 sunbeam=warmSun*sh*(.351+.87*side)*(.113+1.863*value*value);
    sunbeam*=1.-.384*bloom;
    vec3 color=tint*(sky+sunbeam)*light;
    // Waxy leaf margins catch a compact glint. Preserve a cooler
    // underside in the shade and a warmer glow through the blade.
    float sheen=smoothstep(.58,.91,side*.42+turn+.29*value);
    color*=vec3(1.+.192*turn,1.+.048*turn,1.-.213*turn);
    color+=thin*sunbeam*light*(sheen*.119+.031*trans);
    color+=tint*vec3(.11,.063,.0)*turn;
    color+=thin*sh*warmSun*light*(.133+trans)*(.473*tint+vec3(.047,.035,.017));
    color+=bloom*sh*vec3(.071,.043,.036)*(.213+side);
    color*=.861+.139*smoothstep(.357,.831,l.a);
    result=vec4(haze(leafExposure(color),world),1.);return;
 }
 if(localInfo.z>15.5){
    // Tufts receive cool sky light lower down and warm, translucent
    // highlights where the needles catch the sun high on a branch.
    value=.019+.943*value;
    float side=smoothstep(-.467,.829,localInfo.w+.879*turn);
    float tips=smoothstep(.18,.888,localInfo.x);
    float open=localInfo.y*(.783+.362*tips);
    float mottling=(.451+1.016*value)*(.827+.173*smoothstep(.35,.83,l.a));
    vec3 needle=mix(C*vec3(1.04,.984,1.062),C*vec3(1.311,1.135,.861),tips);
    vec3 sky=vec3(.549,.683,.802)*(.721+.317*open);
    vec3 direct=warmSun*sh*(.298+1.11*side+.331*trans)*(.211+1.13*value*value);
    needle=mix(vec3(.278,.188,.094),needle,fresh);
    vec3 col=needle*mottling*(sky+direct)*open;
    col+=sh*fresh*warmSun*(.029+trans*.093)*smoothstep(.409,.942,value+.736*turn);
    col+=warmSun*sh*open*smoothstep(.549,.832,value)*(.015+.045*side+.084*trans);
    result=vec4(haze(leafExposure(col),world),1.);return;
 }
 float bright=value*value*localInfo.y*.86;
 float edge=clamp(localInfo.x*1.29,0.,1.);
 float shadow=mix(.73,.47,low)+.29*edge;
 float bounce=.469+.6*bright;
 vec3 ambient=vec3(.654,.749,.817)*bounce*shadow;
 vec3 light=vec3(1.32,1.064,.668)*(.43+.24*trans+.41*edge)*bright*sh*1.41;
 vec3 col=tint*(ambient+light)*(.46+.55*localInfo.y);
 float fringe=smoothstep(.197,.746,trans)*sh;
 float tip=smoothstep(.2,.883,localInfo.x)*.52+.67;
 col+=vec3(.29,.142,.067)*trans*sh*bright;
 col+=tint*vec3(1.37,1.116,.437)*fringe*bright*.84*tip;
 if(localInfo.z==4.||localInfo.z==5.)col*=vec3(1.248,1.117,.846);
 if(low>.5){
    // A tuft contains dozens of blades. Even when the supporting
    // plane is in shade, its upward faces still see a wide sky.
    // Reserve the cool, occluded tone for the base of the stems.
    float blade=smoothstep(.021,.816,localInfo.x);
    float density=smoothstep(.219,.781,value);
    float sky=.31+.26*blade+.291*density;
    float sheen=.142+.359*blade+.511*density;
    float variation=.762+.271*localInfo.y;
    vec3 fill=vec3(.779,.874,.937)*sky;
    vec3 key=warmSun*sh*sheen*(.311+.761*blade+.314*trans);
    vec3 stem=tint*variation*(fill+key);
    stem*=mix(vec3(.883,.936,1.011),vec3(1.102,1.029,.929),blade);
    stem+=warmSun*sh*blade*(.047+.16*trans)*density;
    col=mix(col,stem,.769-.314*hue);
    // Thin grass blades near the coast are lit by the ground as well as
    // the sky. Small, distant tufts pick up more of the surrounding turf.
    if(world.z>1010.&&world.x>780.&&localInfo.z<9.5){
       float tip=smoothstep(.042,.627,localInfo.x);
       float vane=clamp(.797+.62*(value-.421)+.19*tip,.631,1.181);
       vec3 grass=mix(C,vec3(.381,.403,.186),.372);
       vec3 sky=vec3(.56,.604,.668)*(.806+.178*tip);
       vec3 amber=warmSun*(.337+.639*tip+.58*trans)*(.47+.53*variation);
       float sunlit=smoothstep(.013,.798,sh);
       vec3 field=grass*vane*(sky+amber*(.246+.754*sunlit));
       float small=smoothstep(7.,63.,distance(eye,world));
       col=mix(col,field,.776+.179*small);
    }
 }
 result=vec4(haze(leafExposure(col),world),1.);
}`;
const plantDepth=W.twigMotion+`in vec2 tex;
in vec4 localInfo;
void main(){
 int tile=int(localInfo.z+.5);
 vec2 uv=tile>15?twigUV(tex,tile-2):tile<8?twigUV(tex,tile):tex;
 float cover=texture(botanyTex,uv).a;
 if(cover<.44)discard;
}`;
W.register('garden',plantVS,plantFS);
W.register('gardenShadow',plantVS,plantDepth);
W.garden=garden;
// The old cherry bends north over the shallow shelf. Anchor every
// fork to a ring of its parent. The matching flex at that ring lets
// the upper twigs follow the wood even in the strongest gusts.
W.mirrorOrchard=field=>{
 const lite=field.n===513,bed=garden(field,63733);
 const {wood,crown,tuft,shrub}=bed;
 const rng=W.random(571977),rand=(a,b)=>a+(b-a)*rng();
 const bounds=[977,69,396,23];
 let perch=null;
 const petals=[];
 const root=field.height(977.67,396.316);
 const local=([x,h,z])=>[977.67+x,root+h,396.316+z];
 const stem=(knots,radii,base,extra,n,angle)=>{
    // Preserve every fork at a knot or half knot on both profiles.
    // Use more sections only on visible elbows, never the last twigs.
    const size=radii[0],step=size>.097?(lite?3:5):size>.045?2:1;
    const points=W.path(knots,2*step);
    const width=W.path(radii.map(r=>[r]),2*step);
    const flex=i=>base+extra*(i/(points.length-1))**1.91;
    const count=n+(size>.082?(lite?1:4):size>.03?1:0);
    const girth=(t,i)=>{
       const strength=size>.021?1:.27;
       const bulge=.197*Math.exp(-((t-.108)**2)/.0027);
       const node=.183*Math.exp(-((t*(radii.length-1)-.551)**2)/.017);
       return width[i][0]*(1+strength*(bulge+node+.047*sin(angle+18.617*t)+.038*sin(9.74*t+angle*2)));
    };
    wood(points,girth,count,angle,3,flex);
    return {p:i=>points[i*step],f:i=>flex(i*step)};
 };
 const trunk=stem([[0,-.96,0],[0,0,0],[.17,.64,-.09],[.167,1.42,-.392],
    [-.113,2.05,-.945],[-.322,2.43,-1.673],[-.668,3.84,-2.074],
    [-.498,5.657,-2.586],[-1.444,7.184,-3.05]].map(local),
    [.514,.749,.521,.393,.365,.32,.243,.179,.078],0,.016,lite?10:16,.418);
 for(let j=0;j<8;j++){
    const a=j*2.4,p=local([2.14*sin(a),0,1.746*cos(a)]);
    p[1]=field.height(p[0],p[2])-.137;
    const k=W.lerp(trunk.p(4),p,.335);k[1]=root+rand(.025,.269);
    stem([trunk.p(4),k,p],[.173,.137,.041],0,0,6,a);
 }
 const axes=[
    [8,[[.61,2.34,-2.13],[1.74,2.69,-3.21],[3.108,3.212,-3.684],[3.97,3.419,-4.772],[5.14,3.498,-5.73],[6.34,3.99,-6.22],[7.759,4.145,-7.61]]],
    [9,[[-1.248,2.943,-2.792],[-1.32,3.075,-4.641],[-1.11,3.812,-5.852],[.356,3.979,-7.24],[.941,4.481,-8.31]]],
    [12,[[.413,4.815,-2.659],[1.813,5.044,-3.008],[3.435,5.033,-3.994],[4.876,5.912,-4.22],[6.072,6.34,-5.31]]],
    [13,[[-1.804,5.312,-2.168],[-3.114,5.651,-1.88],[-4.615,5.832,-1.925],[-5.113,6.561,-2.44]]],
    [14,[[.651,6.334,-1.764],[2.11,6.454,.294],[3.418,6.613,1.491],[4.86,7.115,1.252]]],
    [15,[[-.323,7.71,-3.794],[.459,7.98,-4.813],[1.362,8.72,-6.026],[1.38,9.4,-6.931]]],
    [16,[[-2.53,7.84,-3.434],[-3.31,8.436,-4.726],[-4.482,9.027,-4.765]]]
 ];
 for(let i=0;i<axes.length;i++){
    const [join,pts]=axes[i],length=pts.length;
    const size=join===16?.081:join>=14?.111:.186;
    const radii=Array.from({length:length+1},(_,k)=>size*(1.024-.869*k/length)*(k?1:1.261));
    const a=stem([trunk.p(join),...pts.map(local)],radii,trunk.f(join),.041+.003*length,lite?6:9,i);
    if(i===0&&W.cherryPerch){
       // An arch under its own weight, then a short upward turn at
       // the unopened bud. The two terrain grids share the last nodes.
       const {center:tip,graft,sway:flex}=W.closeups['cherry-bough'],base=a.p(12);
       const shoot=(x,y,z)=>W.ray(tip,[x,y,z],1);
       const reach=stem([base,W.ray(base,[.482,-.062,.264],1),shoot(-2.568,.747,-1.267),
          shoot(-1.826,.324,-1.137),shoot(-1.554,.29,-.987),shoot(-1.081,-.021,-.782),
          shoot(-.72,-.083,-.561),shoot(-.554,-.139,-.361),shoot(-.336,-.117,-.237),
          shoot(-.246,-.092,-.139),shoot(...graft)],
          [.059,.047,.038,.031,.027,.022,.016,.011,.008,.0074,.0065],
          a.f(12),flex-a.f(12),lite?6:9,1.7);
       // Side growth and short flower spurs emerge at real rings of
       // the taper. Stage the sprays after the old tree to keep its
       // original species mix and the breaks in its silhouette.
       for(const [j,x,y,z] of [
          [2,.277,.49,-.393],[3,-.438,.124,.294],[5,.446,.194,-.556],
          [6,-.231,.295,.386],[7,.346,.362,-.277],[9,-.098,.069,.434],
          [10,.31,.199,-.263],[11,-.104,-.055,.279],[12,.18,.239,-.243],
          [13,-.092,.096,-.138],[14,.054,-.061,.148],[15,.123,.092,-.082],
          [16,-.033,.012,.07],[17,-.024,.074,-.053],[18,.056,-.048,.071]
       ]){
          const node=reach.p(j),v=[x,y,z],d=Math.hypot(x,y,z),size=d*.025;
          const elbow=W.ray(node,v,.424);
          elbow[1]-=.143*d;elbow[0]+=.176*z;elbow[2]+=.131*x;
          const sub=stem([node,elbow,W.ray(node,v,1)],[size,.516*size,.121*size],
             reach.f(j),.028*d,lite?4:6,j*1.331);
          for(let k=0;k<(j<12?3:j<15?2:1);k++){
             const i=4-k;
             const dir=[.273*k*z,.122*d+.063*k*d,-.331*k*x];
             const bud=stem([sub.p(i),W.ray(sub.p(i),dir,1)],[.227*size,.067*size],sub.f(i),.009*d,4,j+k);
             petals.push([bud.p(2),Math.max(.135,d*(.66+.094*k)),bud.f(2),j+k]);
          }
       }
       perch=W.cherryPerch(lite);
    }
    for(let j=2;j<=length*2;j++){
       const node=a.p(j),roll=2.394*j+i*.437;
       const u=[sin(roll),rand(.032,.926),cos(roll)],reach=rand(1.,2.217);
       // Leave daylight under the reaching limb.
       const p=W.ray(node,u,reach),q=W.lerp(node,p,.483);
       q[1]+=rand(.043,.39);
       q[2]-=rand(.15,.43);
       const branch=stem([node,q,p],[.054,.033,.011],a.f(j),.046,lite?3:5,roll);
       for(let k=0;k<3;k++){
          const phi=roll+(k-1)*1.478,dist=rand(.294,.942);
          const from=branch.p(4-k),end=W.ray(from,[sin(phi),rand(-.356,.743),cos(phi)],dist);
          const bud=stem([from,end],[.018,.0031],branch.f(4-k),.014,3,roll);
          const s=rand(.583,1.397);
          const blossom=W.shade(rng()<.424?[1.16,.658,.662]:[1.162,.456,.466],rand(.801,1.186));
          crown(...end,s,[.275,.359,.136],blossom,lite?2:3,bud.f(2));
       }
    }
 }
 for(let i=0;i<91;i++){
    const a=rand(0,W.TAU),r=rand(.417,4.191),x=977.39+sin(a)*r,z=396.28+cos(a)*r;
    const y=field.height(x,z);
    if(y<64.1||x>980.427)continue;
    const shade=W.shade([.366,.464,.127],rand(.593,1.173));
    if(i<11)shrub(x,y-.106,z,1.628,.698,shade,[1.,.791,.651],3);
    else tuft(x,y-.079,z,rand(.25,.84),i%7?8:12,shade);
 }
 for(const [at,size,sway,index] of petals){
    const pink=index%3===0?[1.14,.482,.494]:[1.13,.764,.749];
    crown(...at,size,[.33,.398,.143],index%4?pink:null,size>.146?3:2,sway);
 }
 return [...bed.finish(bounds,true),...(perch||[])];
};
})();
(() => {
const W=EV.world;
W.riverGarden=(field,bank)=>{
 const garden=W.garden(field),lite=field.n===513;
 const {tuft,shrub,petals,olive,green,tree}=garden;
 const rng=W.random(652658);
 const rnd=(a,b)=>a+(b-a)*rng();
 const {abs,min,max,sin,cos}=Math;
 const paint=i=>petals[(i+21)%7];
 for(const [x,z,s,c,w] of bank){
   const near=abs(x)<198&&abs(z-540)<191;
   const selected=near||Math.hypot(x-1131,z-181)<185||Math.hypot(x-244,z+755)<184;
   if(!selected&&rng()>.31)continue;
   const off=rnd(0,7);
   const amount=near?(lite?12:28):selected?7:3;
   for(let j=0;j<amount;j++){
     const p=off+rnd(-2.91,3.19),d=rnd(-5,5);
     const px=x+s*p+c*d,pz=z+c*p-s*d;
     const y=field.height(px,pz);
     if(y<w-.24||y<w+.41&&field.top(px,pz)-y>.24)continue;
     if(px>1206.1&&px<1232&&abs(pz-170)<8.67)continue;
     const flower=near&&p>3&&sin(px*.5+pz*.14)>.35;
     const type=flower?10+(j%4):p<1?9:8;
     const color=W.shade(olive,rnd(.56,1.36));
     // Low, individually modeled grasses take over along the Fetch lens.
     // A metre-high crossed card here can intersect the close camera.
     const clear=near&&abs(px-139.25)<2.35&&Math.hypot(px-139.25,pz-557.29)<2.35;
     tuft(px,y,pz,rnd(.29,1.52)*(flower?1.26:1),type,color,flower?paint(Math.floor(pz*.133+px*.111+200)):paint(3),clear);
     if(j===0&&p>=1.28)shrub(px,y-.21,pz,rnd(1.8,4.5),rnd(1.12,2.32),green,flower?paint(1):null);
   }
 }
 const groves=[
   [35,490,13.57],[58,486,17.87],[66,484,11.699],[86,482,14.628],
   [46,564,6.943],[67,552,8.1],[-54,525,12.65],[-77,552,8.451],[-31,597,9.4],
   [34.13,562,4.274],[58,555,13],[76,552,8],[25,490,10.5],[50,485,15.1],[73,482,12.9],
   [-41,609,20.17],[-69,570,11],[-22,502,12],[-56,524,14],[-94,658,11],
   [1118,112,13],[1147,110,19],[1157,262,18],[1134,307,16],[1064,357,16],
   [73,700,14],[126,751,19],[182,684,17],
   [144,530,12.44],[139,533,9.73],[126,534,8.161],[167,526,7.153],
   [164,479,8.895],[139,482,10.113],[127,483,7.443],[213,513,11.171]
 ];
 for(const [x,z,h] of groves){
   if(field.top(x,z)-field.height(x,z)<.28)tree(x,z,h);
 }
 for(const [x,z,h] of [[17.3,605.5,8.7],[40,574,6.13],[54,567,7.7],[25,480,8.8],[43,469,12.6],[62,481,6.4],[-24,482,9.5],[-26,595,12.6],[1117,121,12],[1182,229,11],[1168,202,9.7],[1182,133,11.2]]){
   if(field.top(x,z)-field.height(x,z)<.1)tree(x,z,h,'cherry');
 }
 for(const sign of [1,-1]){
   for(let i=0;i<11;i++){
     const x=rnd(13,91),z=532-x*.19+sign*rnd(61,108),h=rnd(8,19);
     if(field.top(x,z)===field.height(x,z))tree(x,z,h,'oak');
   }
   // Flowering drifts around the newels, broken by low box hedges.
   for(let i=0;i<(lite?240:476);i++){
     const x=rnd(-29,79),z=538-.17*x+sign*rnd(36,57);
     if(abs(x)<9)continue;
     const y=field.height(x,z);
     if(y<field.top(x,z))continue;
     const hue=paint(Math.floor(180+x*.087+z*.153));
     if(i%4===0)shrub(x,y-.22,z,rnd(1,4.23),rnd(.82,2.3),green,i%3?hue:null);
     else tuft(x,y,z,rnd(.42,1.81),10+(i%4),olive,hue);
   }
 }
 // Lower branching trees keep the view open from the footpath.
 const pass=(x,z)=>abs(x)<12.4||z>592&&z<835&&abs(x-W.clamp((630-z)*.923,-120,0))<11.5;
 for(const [x,z] of [[-17.1,506],[-27.5,506],[-13,593],[15,601],[24.4,595],
    [29.7,483],[42.66,481],[35,591.5],[47,564],[72,475],[63,561],[-49,612],[-46,638]]){
    if(field.top(x,z)<=field.height(x,z)+.041&&!pass(x,z))tree(x,z,rnd(5.3,9.61),'cherry');
 }
 for(const side of [-1,1]){
    const near=side===-1?489:554;
    for(let i=0;i<(lite?51:89);i++){
       const x=rnd(12.6,96),z=near-(x-51)*.224+side*rnd(3.3,53.89);
       const y=field.height(x,z);
       if(y<field.top(x,z)||pass(x,z))continue;
       const h=rnd(4.1,13.7);
       if(i%6===1)garden.spire(x,y,z,side>0&&x<36.8&&z<596?min(h,3.65):h,.183);
       else if(i%4===1)tree(x,z,h*.84,'oak');
       else shrub(x,y-.294,z,rnd(2.271,7.2),h*.421,olive);
    }
    for(let i=0;i<(lite?417:852);i++){
       const x=rnd(-67.,78.);
       const bank=side>0?573.:511.;
       const z=bank-x*.397+side*rnd(.213,33.761);
       const y=field.height(x,z);
       if(y<field.top(x,z)||pass(x,z))continue;
       const color=W.shade(green,rnd(.65,1.391));
       const bloom=sin(.288*x+.366*z)+cos(.146*z-.194*x);
       const hue=paint(Math.floor(196+x*.131+z*.266));
       if(i%7===3)shrub(x,y-.136,z,rnd(1.449,4.67),rnd(.638,2.06),color,bloom>.18?hue:null);
       else tuft(x,y,z,rnd(.616,1.877),bloom>.27?10+i%4:8,color,hue);
    }
 }
 // A seasonal border frames the approach. Place it from the bank, so it
 // stays on land in both terrain grids. The central crossing is unobstructed.
 const bounds=[0,64,536,131];
 const blossoms=W.craft(),distantPetals=W.craft();
 for(let k=0;k<(lite?13:27);k++){
    const a=k*2.39996,r=rnd(.079,.943);
    const x=r*sin(a),z=r*cos(a),y=rnd(-.32,.56);
    const c=W.shade(k%3===2?[1.,.534,.557,.4]:[1.,.783,.828,.4],rnd(.718,1.136));
    const size=rnd(.044,.163);
    // A tiny four-petal blossom shares one flared quad at distance.
    const w=size*.734;
    distantPetals.quad([x-w,y,z-w],[x-w,y+.43*w,z+w],[x+w,y,z+w],[x+w,y+.43*w,z-w],c,W.unit([sin(a),.534,cos(a)]));
    // The close flowering sprays take over near the eye. In the
    // middle distance retain a curved, five-lobed silhouette.
    for(let j=0;j<5;j++){
       const q=a+W.TAU*j/5,r=size*(.731+.14*sin(3.78*q));
       const pos=(s,h,d)=>[x+r*(s*cos(q)+d*sin(q)),y+r*h,z+r*(d*cos(q)-s*sin(q))];
       const n=W.unit([-sin(q),1.412,-cos(q)]);
       const o=blossoms.vertex([x,y,z],n,W.shade(c,.671));
       for(const [s,h,d] of [[-.441,.214,.559],[-.26,.347,.94],[.259,.487,1.],[.47,.214,.461]])
          blossoms.vertex(pos(s,h,d),W.unit([s*cos(q)-h*sin(q),1.,-h*cos(q)-s*sin(q)]),c);
       for(let f=1;f<4;f++)blossoms.face(o,o+f,o+f+1);
    }
 }
 const arbor=W.arbor(lite,bounds);
 const petals3=W.repeats(blossoms,bounds,'arbor');
 let count=0;
 const tips={bud(p,size,flex){
    if(count++%(lite?8:5)===0)arbor.bud(p,size*.731,flex);
    const q=rnd(-3.14,3.14);
    for(let j=0;j<(lite?2:4);j++){
      const a=q+j*2.4;
      const u=Math.max(1.042,size);
      const h=rnd(.033,.319)*u;
      petals3.add(p[0]+h*sin(a),p[1]+u*rnd(-.156,.262),p[2]+h*cos(a),a,rnd(.223,.38)*u,rnd(.755,1.283)+2*Math.round(flex*1000));
    }
 }};
 const flowerBank=[
    [14.47,489.21,10.57],[17.63,474.57,11.23],[22.85,492.38,7.26],[30.51,489.39,10.27],
    [33.194,482.735,12.021],[39.236,485.123,6.246],[40.32,476.817,9.518],
    [14.35,578.38,3.47],[16.12,583.7,3.61],[33.762,562.65,6.611],
    [-17.28,484.17,11.71],[-21.23,497.46,9.26],[-21.04,597.16,8.21]
 ];
 for(const [x,z,h] of flowerBank){
    if(field.top(x,z)-field.height(x,z)>.16||pass(x,z))continue;
    tree(x,z,h,'cherry',field.height(x,z),[.499,.364,.116],tips);
 }
 for(const [x,z,h] of [[-28.13,490.83,16.1],[-42.337,488.022,19.96],[-31.83,509.886,22.138],[-39.417,630.09,24.74],[40.397,578.34,9.91],[-46.28,620.8,18.521]]){
    if(field.top(x,z)-field.height(x,z)<.26&&!pass(x,z))tree(x,z,h,'willow');
 }
 // Scale down the blossom nearest the north shore so the small
 // abutment windows stay open when looking along the river.
 for(const [x,z,h,flower] of [[17.341,493.713,6.022,1],[22.74,494.5,3.74,1],[28.294,491.13,6.98,1],
    [51.24,565.49,14.472,0],[54.62,567.3,10.936,0],[28.1,560.92,3.441,1],
    [-58.737,617.418,22.27,0],[-75.176,493.37,17.172,0],[-86.679,503.531,16.887,0]]){
    const y=field.height(x,z);
    if(field.top(x,z)>y+.03||pass(x,z))continue;
    tree(x,z,h,flower?'cherry':'willow',y,flower?[.694,.561,.345]:[.469,.539,.148],flower?tips:null);
 }
 // Reflections of low boughs at the two bends. Leave the road and
 // the openings in the abutments clear from water level.
 for(const [x,z,h,flower] of [[55.78,556.06,10.77,0],[47.993,556.071,4.159,1],[44.27,560.37,6.24,1],
    [18.25,496.201,4.027,1],[26.862,495.617,5.217,1],[31.117,491.784,9.253,1],
    [-30.41,590.43,14.55,0],[-46.113,606.883,12.41,0],[-17.407,588.319,8.679,1]]){
    const y=field.height(x,z);
    if(field.top(x,z)>y+.02||pass(x,z))continue;
    tree(x,z,h,flower?'cherry':'willow',y,flower?[.719,.573,.451]:[.399,.471,.142],flower?tips:null);
 }
 // Low bands of azalea, bankside grasses and willowherb break up
 // the large areas of stone. Do not place them over open water.
 for(const [x,z,s,hue] of [[14.59,498.7,4.1,4],[16.472,495.23,4.63,1],[19.736,497.4,4.41,5],
    [21.316,494.6,5.14,2],[26.145,493.7,4.117,1],[28.63,493.14,4.372,6],
    [13.73,572.3,4.163,0],[16.361,569.61,3.687,1],[22.91,564.23,4.196,4],
    [26.161,564.643,5.021,1],[31.713,562.71,4.26,0],[38.271,560.17,4.492,6],
    [45.17,554.074,3.375,5],[48.131,553.572,3.427,1],[53.27,553.113,4.713,4]]){
   for(let i=0;i<(lite?18:36);i++){
     const t=2.39996*i,d=rnd(.27,.84)*s;
     const a=x+d*sin(t),b=z+.824*d*cos(t),y=field.height(a,b);
     if(field.top(a,b)>y)continue;
     const f=paint(hue);
     if(i<5)shrub(a,y-.38,b,rnd(.57,.97)*s,rnd(.317,.694)*s,green,i===3?null:f,8);
     else tuft(a,y-.07,b,rnd(1.,2.231),10+(i%4),W.shade(green,rnd(.697,1.075)),W.shade(f,rnd(.967,1.573)));
   }
 }
 // Break up the exposed soil between the two lines of river trees.
 // Sunlit grasses give way to a denser, lower green above the stones.
 // The walk, the ball clearing and the bank itself remain passable.
 const path=W.walkMargins(field),grass=W.random(6132225);
 const courts=EV.gardens.filter(q=>q.water==null).map(q=>q.position);
 const meadow=field.n===513?14:25;
 for(const sign of [-1,1])for(let j=0;j<193;j++){
    const x=21+186*grass(),distance=36+53*grass();
    const z=539-.189*x+distance*sign;
    const r=3+10*grass(),chroma=grass();
    const seed=sin(x*.238+z*.083)+cos(.117*z-.06*x);
    const bloom=seed>.86&&grass()>.56;
    const hue=seed>1.41?petals[2]:seed>.98?petals[4]:petals[3];
    const light=W.shade(chroma>.279?olive:green,.926+.51*grass());
    for(let i=0;i<meadow;i++){
       const t=6.272*grass(),d=Math.sqrt(grass())*r;
       const a=x+sin(t)*d*1.451,b=z+cos(t)*d*.67;
       if(a<19||a<27&&b>461&&b<613||path(a,b)||W.courtTrees(a,b,1.8))continue;
       if((a-138.2)**2+(b-556.94)**2<21.8||Math.abs(b-539+.189*a)<31.)continue;
       if(courts.some(p=>(a-p[0])**2+(b-p[2])**2<278))continue;
       const y=field.height(a,b),dry=y-field.height(a,b,true);
       if(dry<.781||y>93||y<13)continue;
       const size=(1.21-.453*d/r)*(.476+.949*grass());
       if(i<3&&chroma>.42&&dry>1.8)shrub(a,y-.235,b,1.86+1.88*size,.78+1.16*size,
           light,bloom&&i!==1?hue:null,5);
       else tuft(a,y-.063,b,size,bloom&&i%3?10+(i%4):dry<2.46?9:8,light,hue);
    }
 }
 const {vertices:shape,indices}=distantPetals.finish();
 return [...garden.finish(),{...petals3.finish(),detailLevels:[{shape,indices,distance:89}]},...arbor.finish(),...W.mirrorOrchard(field)];

};
})();
