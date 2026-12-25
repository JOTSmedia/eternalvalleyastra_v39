'use strict';
(() => {
const W=EV.world;
const {sin,cos,PI,abs,min,max,sqrt,exp}=Math;
const {unit,ray,sub,cross,dot,lerp,shade,mix,TAU}=W;
const coats=[[.201,.354,.323],[.577,.247,.191],[.141,.208,.287],[.699,.615,.496],[.391,.255,.192],[.318,.196,.301],[.404,.481,.51],[.279,.296,.224]];
const skin=[[.741,.522,.406],[.471,.301,.234],[.784,.578,.48],[.598,.394,.307]];
const hair=[[.186,.13,.103],[.118,.089,.081],[.256,.159,.106],[.513,.467,.429],[.171,.132,.105],[.149,.106,.09],[.591,.569,.531],[.325,.211,.143]];
const sides=[-1,1];
// Negative material codes are reserved for people. The companion
// animals keep their original skinning codes and draw program.
function person(id,lite){
 const m=W.craft(),{tube}=m;
 const cloth=(rgb,kind=1)=>[...rgb,-(id*10+kind)];
 const slim=id%2===1,skirt=id===1||id===5,formal=id===2||id===5;
 const clasp=id===1||id===4,gesture=id===5;
 const coat=cloth(coats[id]),lining=shade(coat,.69);
 const face=cloth(skin[id%4],4),ear=cloth(skin[id%4],6),hands=cloth(skin[id%4],3);
 const locks=cloth(hair[id],5);
 const pants=cloth(id===3||id===7?[.223,.207,.193]:id===6?[.223,.191,.156]:[.145,.151,.169]);
 const leather=cloth(skirt?[.238,.157,.148]:[.19,.154,.142],7),sole=shade(leather,.51);
 const shirt=cloth(id===4?[.552,.483,.406]:[.791,.768,.724],2);
 const metal=cloth([.449,.361,.247],8);
 const sections=lite?10:14;

 // Smooth the normals over the actual contours, including offsets,
 // folds and changing cross sections. Every pair of rings shares an edge.
 function sheet(rows,n,c,point,loop=true,caps=false){
    const N=rows.length,first=m.count();
    const grid=rows.map((q,i)=>Array.from({length:n},(_,j)=>point(q,j/(loop?n:n-1),i,j)));
    for(let i=0;i<N;i++){
       const row=grid[i],low=grid[max(i-1,0)],high=grid[min(i+1,N-1)];
       for(let j=0;j<n;j++){
          const p=row[j],l=row[j?j-1:loop?n-1:0],r=row[j<n-1?j+1:loop?0:n-1];
          const ax=r[0]-l[0],ay=r[1]-l[1],az=r[2]-l[2];
          const bx=high[j][0]-low[j][0],by=high[j][1]-low[j][1],bz=high[j][2]-low[j][2];
          const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
          const inv=1/sqrt(nx*nx+ny*ny+nz*nz);
          m.vertex(p,[nx*inv,ny*inv,nz*inv],p[3]===undefined?c:shade(c,p[3]));
       }
       if(i)m.bridge(first+(i-1)*n,first+i*n,n,loop);
    }
    if(caps)for(const at of [first,first+(N-1)*n])for(let k=1;k<n-1;k++)m.face(at,at+k,at+k+1);
 }
 // Cross sections are height, half-width, half-depth, fore/aft offset,
 // lateral offset and local value. Keep the weave on the material itself.
 function loft(rows,n,c,pleat=0,caps=true){
    sheet(rows,n,c,([y,w,d,z=0,x=0,v=1],u)=>{
       const a=TAU*u,s=sin(a),q=cos(a);
       const fold=1+pleat*(.72*sin(7*a+3.1*y)+.48*cos(4*a-5.6*y));
       return [x+w*s*fold,y,z+d*q*fold,v*(1.+(fold-1)*1.8)];
    },true,caps);
 }
 // Orient elliptical sections along a bent limb. A transported frame
 // keeps the wrist continuous when the forearm turns toward the body.
 function sweep(points,widths,depths,base,c,n,values=null){
    let across=base;
    const frames=points.map((p,i)=>{
       const axis=unit(sub(points[min(i+1,points.length-1)],points[max(0,i-1)]));
       across=unit(ray(across,axis,-dot(across,axis)));
       return [across,cross(across,axis)];
    });
    sheet(points,n,c,(p,t,i)=>{
       const q=TAU*t,[a,b]=frames[i];
       const v=ray(ray(p,a,widths[i]*sin(q)),b,depths[i]*cos(q));
       v[3]=values?values[i]:1;
       return v;
    },true,true);
 }
 function oval(x,y,z,w,h,d,c,n=7){
    loft([[-1,.16],[-.62,.785],[0,1],[.62,.785],[1,.16]].map(([t,r])=>[y+t*h,w*r,d*r,z,x]),n,c);
 }
 // Grounded shoes with a low heel, a shaped toe and an instep.
 const shift=[-.016,.013,.009,-.018,.012,-.009,-.017,.014][id];
 for(const s of sides){
    const x=s*(slim?.094:.104),step=s*(slim?.075:.044);
    const yaw=s*(.108+.037*cos(id*4.3+s)),a=cos(yaw),b=sin(yaw);
    function shoe(rows,c){
       sheet(rows,sections,c,([y,w,d,f,v],u)=>{
          const q=TAU*u,l=w*sin(q)*(1+.114*cos(q)),z=f+d*cos(q);
          return [x+l*a+z*b,y,step-l*b+z*a,v];
       },true,true);
    }
    if(skirt){
       shoe([[0,.035,.102,.042,.79],[.012,.042,.114,.048,.95]],sole);
       shoe([[.011,.041,.113,.048,.85],[.034,.042,.108,.047,.98],[.047,.039,.094,.037,1.07],
             [.068,.034,.065,.006,1.02],[.084,.031,.043,0,.77]],leather);
    }else{
       shoe([[0,.045,.116,.055,.61],[.009,.051,.125,.055,.87],[.021,.051,.125,.055,1]],sole);
       shoe([[.019,.05,.124,.056,.72],[.047,.049,.118,.054,.91],[.062,.046,.106,.047,1.04],
             [.085,.044,.076,.02,1],[.115,.043,.055,.003,.79]],leather);
    }
    const knee=.5*step+.029;
    const rows=[
       [.083,.057,.06,step,x,.63],[.099,.064,.065,step,x,1.05],[.141,.057,.06,step-.004,x,.84],
       [.219,.059,.062,step-.007,x,1],[.324,.066,.071,step*.82-.016,x-.005*s,1.04],
       [.431,.061,.064,knee-.014,x-.012*s,.92],[.479,.066,.071,knee,x-.016*s,1.03],
       [.514,.069,.069,knee-.003,x-.014*s,.94],[.59,.076,.084,.53*knee,x-.011*s,1.03],
       [.738,.085,.096,-.014,x-.016*s+shift*.72,.97],[.866,.082,.095,-.021,x-.025*s+shift,.81],
       [.956,.068,.074,-.019,x-.033*s+shift,.71]
    ];
    if(skirt)loft([[.059,.031,.04,step,x,.71],[.101,.03,.035,step,x,.92],
       [.157,.031,.037,step-.008,x,1.01],[.247,.042,.05,step*.91-.014,x,1.04],
       [.347,.053,.061,step*.8-.016,x-s*.005,.88],[.431,.049,.053,knee-.014,x-s*.012,.69]],
       lite?7:10,cloth([.337,.26,.223]));
    else loft(lite?rows.filter((_,i)=>i!==2&&i!==5&&i!==7):rows,sections,pants,.031);
 }
 if(skirt){
    const hem=id===1?.302:.238;
    loft([[hem,.228,.171,-.012,0,.83],[hem+.017,.231,.171,-.012,0,1.02],
       [.496,.211,.157,.002,0,1.03],[.695,.169,.124,-.018,shift*.91,.934],
       [.873,.155,.108,-.021,shift,.91],[.949,.124,.093,-.019,shift,.78]],lite?14:22,shade(coat,.836),.071);
 }else loft([[.794,.114,.08,-.027,shift,.66],[.85,.16,.114,-.022,shift,.79],
             [.927,.157,.11,-.02,shift,.91],[1.035,.122,.092,-.016,shift*.66,1]],sections,pants,.013);
 // Neck and throat recede into the collar. The chin shadows the front.
 loft([[1.381,.067,.06,.002,0,.71],[1.469,.059,.06,.005,0,.91],
       [1.52,slim?.047:.052,.055,.012,0,.875],[1.587,.054,.055,.021,0,.71]],sections,hands);
 const chest=slim?.961:1.,hip=slim?1.022:1.;
 const hem=formal?.758:id===3?.806:.902;
 const body=[
    [hem,.185*hip,.142,-.02,shift,.737],[hem+.016,.189*hip,.143,-.02,shift,1.04],
    [.962,.176,.128,-.019,shift,.993],[1.044,slim?.145:.165,.119,-.016,shift*.64,.917],
    [1.102,slim?.14:.163,.115,-.009,shift*.414,.981],
    [1.187,.16*chest,.126,-.004,shift*.25,1.02],[1.286,.185*chest,.139,-.003,0,1.031],
    [1.355,.196*chest,.123,-.006,0,.991],[1.407,.207*chest,.111,-.008,0,1.027],
    [1.432,.186*chest,.102,-.009,0,1.02],[1.457,.132,.087,-.005,0,.953],
    [1.477,.073,.064,.004,0,.942],[1.479,.052,.047,.007,0,.853]
 ];
 loft(body,lite?14:20,coat,formal?.011:.021);
 // Drape collar pieces over the same cross sections as the jacket.
 function front(x,y,dz){
    let i=1;while(i<body.length-1&&body[i][0]<y)i++;
    const a=body[i-1],b=body[i],f=(y-a[0])/(b[0]-a[0]);
    const w=mix(a[1],b[1],f),l=(x-mix(a[4],b[4],f))/w;
    return [x,y,mix(a[3],b[3],f)+mix(a[2],b[2],f)*sqrt(max(.013,1-l*l))+dz];
 }
 function inset(rows,c,z,drape=0){
    // Include the seams of the underlying cloth in each overlay, so
    // the shirt follows the chest when seen from the side.
    const aligned=[rows[0]];
    for(let i=1;i<rows.length;i++){
       const a=rows[i-1],b=rows[i];
       for(const [y] of body)if(y>a[0]+.005&&y<b[0]-.005){
          aligned.push(lerp(a,b,(y-a[0])/(b[0]-a[0])));
       }
       aligned.push(b);
    }
    sheet(aligned,drape?5:3,c,([y,a,b],t)=>{
       const wave=drape*sin(5.2*t+13.1*y);
       const p=front(mix(a,b,t),y,z+wave);
       p[3]=1.+17.*wave;
       return p;
    },false);
 }
 const open=formal||id===0||id===3;
 if(open){
    const low=formal?1.162:1.276;
    inset([[low,-.004,.004],[1.308,-.042,.042],[1.385,-.062,.062],
           [1.448,-.078,.078],[1.466,-.065,.065],[1.477,-.059,.059]],shirt,.008);
    loft([[1.45,.075,.076,.006,0,.917],[1.469,.071,.074,.006,0,1.04],
       [1.49,.066,.066,.006,0,1.03],[1.494,.055,.056,.006,0,.886]],sections,shirt,0,false);
    for(const s of sides){
       const lapel=[[low,.002,.011],[1.292,.038,.072],[1.355,.054,.099],
                    [1.395,.062,.108],[1.409,.068,.094],[1.425,.072,.118],
                    [1.455,.069,.093],[1.471,.056,.075]];
       inset(lapel.map(([y,a,b])=>[y,s<0?-b:a,s<0?-a:b]),shade(coat,formal?1.205:1.113),.014);
       inset([[1.41,s*.042,s*.046],[1.453,s*.008,s*.066],[1.477,s*.012,s*.059]].map(
          ([y,a,b])=>[y,min(a,b),max(a,b)]),shade(shirt,.941),.018);
    }
    if(id===2){
       const tie=cloth([.344,.191,.187],2);
       inset([[1.176,-.003,.003],[1.291,-.017,.017],[1.423,-.011,.011],[1.437,-.009,.009],
              [1.469,-.017,.017],[1.475,-.011,.011]],tie,.021);
    }
    for(let i=0;i<(formal?3:2);i++){
       const y=low-.042-i*.106;
       const [x,,z]=front(shift*.49,y,.009);
       oval(x,y,z,.008,.008,.004,metal,5);
    }
    if(!lite)for(const s of sides){
       tube([front(.069*s,1.011,.006),front(.101*s,1.021,.006),front(.133*s,1.031,.006)],.0033,lining,4);
    }
 }else{
    loft([[1.445,.086,.081,.002,0,.759],[1.457,.087,.082,.002,0,1.1],
       [1.482,.067,.069,.004,0,1.04],[1.485,.059,.061,.004,0,.91]],sections,shade(coat,.863),.023,false);
 }
 if(id===1||id===5||id===6){
    const scarf=cloth(id===1?[.828,.508,.263]:id===5?[.541,.316,.313]:[.409,.19,.135],2);
    loft([[1.407,.099,.104,.006,0,.705],[1.422,.113,.124,.004,0,1.033],
       [1.446,.111,.119,.003,0,.824],[1.471,.119,.111,0,0,1.128],
       [1.497,.095,.087,.004,0,1.029],[1.495,.064,.067,.007,0,.833]],sections,scarf,.03,false);
    inset([[1.068,.049,.121],[1.12,.057,.129],[1.19,.064,.137],[1.24,.051,.13],
           [1.29,.031,.116],[1.378,.036,.13],[1.433,.019,.092]],scarf,.028,.006);
 }
 // A hand follows its own frame. Preserve the thumb web and the
 // staggered ends of four gently curved fingers, even on the lite grid.
 function hand(s,wrist,bent){
    const axis=unit(bent?gesture?[-s,-.23,.377]:[-s,clasp?-.29:.63,.191]:[-.071*s,-1,.094]);
    const broad=unit(bent?gesture?[.377*s,0,1]:[axis[1]*s,-axis[0]*s,0]:[0,.094,1]);
    let inward=unit(cross(axis,broad));
    if(bent?gesture?inward[1]<0:inward[2]>0:inward[0]*s>0)inward=inward.map(v=>-v);
    const at=(t,u=0,h=0)=>ray(ray(ray(wrist,axis,t),broad,u),inward,h);
    sweep([at(-.025),at(.011),at(.046,.003),at(.074),at(.089)],
       [.029,.028,.039,.037,.031],[.022,.021,.022,.016,.012],broad,hands,lite?6:8,[.66,.92,1,.97,.83]);
    for(let k=0;k<4;k++){
       const u=(1.5-k)*.0173,len=[.069,.078,.073,.057][k];
       const curl=(gesture&&bent?1.43:bent?.86:1.15)*(.019+.0032*k);
       const end=at(.077+len,u*.943,curl);
       const line=[at(.07,u),at(.082+len*.373,u*1.041,.004),at(.079+len*.803,u,curl*.52),end];
       tube(lite?[line[0],line[2],line[3]]:line,lite?[.0097,.0079,.0043]:[.0097,.009,.0079,.0043],shade(hands,1.-.025*k),lite?4:5,true);
    }
    tube([at(.026,.022),at(.052,.04,.004),at(.082,.044,.015),at(.099,.036,.022)],
       [.0139,.014,.011,.0054],hands,lite?4:6,true);
 }
 for(const s of sides){
    const bent=clasp||s===1&&(id===2||gesture||id===6);
    const wrist=bent?gesture?[s*.153,1.039,.155]:clasp?[s*.079,1.08+.019*s,.166+.019*s]:[.104,id===2?1.208:1.124,.168]:
       [s*(slim?.211:.222)+shift*.63,.877+.009*s,.036+.023*s+.016*sin(id)];
    const elbow=[s*(slim?.218:.223),bent?1.112:1.127,bent?.005:-.029-.017*s];
    const shoulder=[s*(slim?.17:.18),1.365,-.012];
    const cuff=lerp(elbow,wrist,.911);
    const points=[[s*.146,1.427,-.009],[s*.164,1.402,-.012],shoulder,
       lerp(shoulder,elbow,.37),lerp(shoulder,elbow,.77),elbow,
       lerp(elbow,wrist,.211),lerp(elbow,wrist,.416),lerp(elbow,wrist,.737),cuff];
    const size=slim?.929:1.;
    const widths=[.023,.055,.069,.065,.055,.054,.057,.054,.046,.043];
    const depths=[.039,.068,.081,.076,.064,.057,.063,.059,.052,.049];
    const values=[.87,1,1.01,.956,.823,1.023,.904,1.031,.97,.822];
    if(bent){
       // Round the outside of the elbow without inflating the folded
       // underside of the sleeve or changing the hand position.
       const arc=t=>lerp(lerp(points[4],elbow,t),lerp(elbow,points[6],t),t);
       points.splice(5,1,arc(.265),arc(.5),arc(.735));
       widths.splice(5,1,.054,.056,.055);
       depths.splice(5,1,.059,.061,.06);
       values.splice(5,1,.949,1.017,.95);
    }
    sweep(points,widths.map(r=>r*size),depths.map(r=>r*size),[1,0,0],coat,lite?8:12,values);
    tube([lerp(elbow,wrist,.897),cuff,lerp(elbow,wrist,.963)],[.032,.038,.035].map(r=>r*size),formal?shirt:lining,lite?8:12,true);
    hand(s,wrist,bent);
 }
 // Build one continuous face. Concentrate samples around the bridge
 // of the nose, orbital rims, mouth, jaw and the underside of the chin.
 // Sections are height, half-width, front and rear planes, in metres.
 const head=[
    [1.521,.018,.096,.042],[1.526,.032,.111,.023],[1.535,.044,.118,-.004],
    [1.548,.056,.114,-.024],[1.557,.061,.114,-.036],[1.564,.064,.116,-.043],
    [1.571,.067,.116,-.049],[1.581,.07,.112,-.058],[1.587,.072,.111,-.063],
    [1.593,.073,.111,-.067],[1.6,.075,.111,-.071],[1.611,.077,.111,-.075],
    [1.62,.078,.111,-.076],[1.629,.077,.11,-.077],[1.638,.076,.11,-.077],
    [1.648,.075,.111,-.075],[1.662,.075,.112,-.072],[1.679,.074,.108,-.067],
    [1.696,.071,.099,-.06],[1.712,.064,.086,-.048],[1.727,.051,.066,-.028],
    [1.736,.032,.048,-.009],[1.741,.011,.031,.011]
 ];
 const jaw=slim?.929:id===2||id===4?1.092:1.015;
 const wide=[1.,.974,.993,1.026,1.017,.96,.974,1.008][id];
 for(const row of head)row[1]*=wide*mix(jaw,1,W.clamp((row[0]-1.54)/.07,0,1));
 const faceAngles=lite?[0,.109,.226,.416,.588,.805,1.108,1.428,1.82,2.275,2.701,PI]:
   [0,.078,.154,.232,.317,.419,.53,.661,.818,1.036,1.31,1.576,1.938,2.345,2.76,PI];
 const angles=[...faceAngles,...faceAngles.slice(1,-1).reverse().map(a=>TAU-a)];
 const gauss=(x,y)=>exp(-x*x-y*y);
 function section(y){
    let i=1;while(i<head.length-1&&head[i][0]<y)i++;
    const a=head[i-1],b=head[i];
    return lerp(a,b,W.clamp((y-a[0])/(b[0]-a[0]),0,1));
 }
 function skull(q,t){
    const [y,w,front,back]=q,a=sin(t),b=cos(t);
    const center=max(.023,back+.006);
    return [w*a,y,center+b*(b>0?(front-center)*(1.+.234*a*a):center-back)];
 }
 const planes=lite?head.filter((_,i)=>![1,4,6,8,12,16,20].includes(i)):head;
 sheet(planes,angles.length,face,(section,u,i,j)=>{
    const angle=angles[j],p=skull(section,angle);
    const x=abs(p[0]),y=p[1];
    let ao=1.;
    if(cos(angle)>.03){
       const brow=gauss((x-.032)/.025,(y-1.645)/.009);
       const recess=gauss((x-.032)/.019,(y-1.629)/.008);
       const cheek=gauss((x-.043)/.022,(y-1.608)/.016);
       const arch=gauss(x/.009,(y-1.614)/.027);
       const tip=gauss(x/.011,(y-1.596)/.009);
       const ala=gauss((x-.012)/.006,(y-1.59)/.0054);
       const lower=gauss(x/.019,(y-1.558)/.004);
       const upper=gauss((x-.006)/.013,(y-1.569)/.004);
       const depth=(slim?.902:1.)*(.0128*arch+.0179*tip+.0094*ala);
       p[2]+=depth+(slim?.0039:.0058)*brow-.0056*recess+.0054*cheek+.0027*lower+.0029*upper;
       ao-=.173*recess+.114*gauss(x/.017,(y-1.586)/.005);
       ao-=.049*gauss((x-.044)/.021,(y-1.575)/.017);
    }
    p[3]=ao*(.809+.191*W.clamp((y-1.521)/.031,0,1));
    return p;
 },true,true);
 for(const s of sides){
    const x=.076*wide*s;
    // The helix stands proud of a softly recessed inner ear.
    sheet([[.11,.004,.648],[.47,.005,.729],[.72,.011,1.024],[.924,.009,1.05],
           [1,.004,.99],[.826,-.005,.799],[.17,-.009,.66]],lite?7:10,ear,([r,h,v],u)=>{
       const t=-s*TAU*u,l=r*cos(t);
       return [x+s*(h+.0018*l),1.611+.028*l,.019+.015*r*sin(t)*(1.+.154*l)-.005*l,v];
    },true,true);
    if(id===1||id===3||id===5)oval(x+s*.008,1.59,.026,.0038,.0042,.0033,shade(ear,1.204),5);
 }
 // Fit the hairline over the same skull sections. The part sweeps
 // toward one temple while the other side turns down behind the ear.
 const part=id%3===0?-.49:.431;
 const short=id===0||id===2||id===4||id===6;
 const hairline=[[0,1.682],[.3,1.689],[.6,1.679],[.81,1.658],[1.05,1.648],
    [1.223,1.614],[1.337,1.634],[1.547,1.642],[1.813,1.624],[2.189,1.586],[PI,1.56]];
 const rim=lite?20:32;
 const tiers=lite?[-.05,0,.144,.316,.541,.753,.945,.996]:[-.05,0,.063,.162,.297,.451,.597,.733,.877,.965,.998];
 sheet(tiers,rim,locks,(v,u)=>{
    const theta=TAU*u,t=theta>PI?theta-TAU:theta,f=abs(t);
    let k=1;while(k<hairline.length-1&&hairline[k][0]<f)k++;
    const [a,ay]=hairline[k-1],[b,by]=hairline[k];
    const sweep=sin(t*3.04+id*1.31);
    const low=mix(ay,by,(f-a)/(b-a))+.0041*sweep+(id===6?.015:slim?-.003:0)*max(0,cos(t));
    const top=1.751,amount=sin(max(0,v)*PI*.5);
    const sy=mix(low,1.741,amount);
    const crown=skull(section(sy),t);
    const groove=exp(-((t-part+.443*v)**2)/.008);
    const wave=sin(t*9+3.78*v+id)*.46+cos(13*t-1.98*v)*.54;
    const expansion=(v<0?-.0048:.0056+(short?.0038:.0091)*sin(v*PI)+wave*.0024-.003*groove)*(1.-amount*.28);
    crown[0]+=sin(t)*expansion+.009*sin(v*PI)*sin(id*1.87);
    crown[1]=mix(low,top,amount)+.0037*wave*sin(v*PI)*(1-amount);
    crown[2]+=cos(t)*expansion;
    crown[3]=(.873+.19*v+.121*wave-.23*groove)*(v<0?.74:1.);
    return crown;
 },true,false);
 // Close the tiny crown opening without stretching a triangle across
 // the hairline. Keep the lower edge tucked within the head.
 const cap=m.count()-rim;
 for(let j=1;j<rim-1;j++)m.face(cap,cap+j,cap+j+1);
 if(id===2||id===3||id===5||id===7){
    const side=part>0?1:-1;
    sheet(lite?[0,.38,.76,1]:[0,.14,.34,.57,.79,1],lite?11:17,locks,(v,u)=>{
       if(side<0)u=1.-u;
       const a=-1.26+2.01*u,angle=a*side;
       const fringe=sin(u*PI);
       const low=1.655+.025*u+.013*fringe+.0032*sin(12.4*u+id);
       const y=low+v*(.018+.024*fringe);
       const p=skull(section(y),angle);
       const bulge=(.001+(.012+.007*fringe)*sin(v*PI)+.005*fringe)*(.31+.69*fringe);
       p[0]+=sin(angle)*bulge;
       p[2]+=cos(angle)*bulge;
       p[3]=.824+.293*sin(PI*v)+.133*sin(14.3*v-3.71*a);
       return p;
    },false);
 }
 if(short){
    for(const s of sides){
       const low=1.612+.004*cos(id*1.283+s);
       loft([[low,.002,.005,.051,s*.074,.82],[low+.013,.005,.008,.052,s*.073,.917],
             [1.647,.007,.012,.054,s*.071,.985],[1.659,.004,.009,.052,s*.068,.933]],
             lite?5:7,locks);
    }
 }else{
    const end=id===5?1.393:id===3?1.475:id===7?1.49:1.551;
    const back=[[end,.078,.091,.992],[end+.026,.086,.101,.999],
       [1.58,.089,.108,1.035],[1.619,.087,.104,1.111],[1.655,.083,.099,1.137],
       [1.69,.072,.089,1.112],[1.708,.054,.066,1.183]];
    sheet(back,lite?14:24,locks,([y,w,d,edge],u,i)=>{
       const a=edge+u*(TAU-2*edge),s=sin(a),c=cos(a);
       const wave=sin(14*a+14*y+id)+.379*sin(21*a-y*18);
       const width=w+.0028*wave;
       return [width*s,y+(i<2?.012*wave-.02*abs(s):0),.019+d*c+.0027*wave,.946+.077*wave];
    },false);
    if(id!==1)for(const s of sides){
       const low=end+.009*sin(s*id)-.008;
       loft([[low,.004,.006,.058,s*.077,.794],[low+.028,.011,.016,.052,s*.078,.98],
          [1.548,.016,.021,.053,s*.076,1.047],[1.603,.014,.021,.056,s*.073,1.048],
          [1.645,.014,.017,.059,s*.068,1.027],[1.681,.008,.013,.054,s*.061,.951]],
          lite?6:8,shade(locks,s===1?1.067:.977),.041);
    }
    if(id===1)oval(.001,1.695,-.064,.049,.063,.053,locks,lite?9:14);
 }
 return m;
}

// Retriever, pricked-ear shepherd and a seated spaniel. Each has its own
// spine, forelegs, folded rear hocks, muzzle, ears and articulated tail.
function dog(id,lite){
 const m=W.craft(),{ball,tube}=m;
 const sitting=id===2,raised=id===1;
 const coat=[[.826,.534,.253],[.174,.143,.115],[.681,.342,.186]][id];
 const guard=[...coat,3],cream=[.918,.841,.688],chest=raised?[.647,.437,.281]:cream;
 const ears=W.shade(guard,.711);
 const dark=[.096,.07,.056,3];
 const hip=sitting?.241:.537,rise=sitting?.063:0;
 const n=lite?8:11;
 const ell=(x,y,z,w,h,d,material)=>ball(x,y,z,w,h,d,material,n,7);
 ell(0,hip,-.259,.146,.165,.181,coat);
 tube([[0,hip,-.242],[0,.424+.03*(1-id),0],[0,.503,.213]],[.131,.145,.169],coat,n);
 ell(0,.494,.213,.159,.203,.198,coat);
 tube([[0,.422,.278],[0,.561,.308],[0,.68+rise,.373]],[.136,.129,.109],chest,n);
 tube([[0,.552,.217],[0,.741+rise,.315]],[.157,.116],coat,n);
 for(const s of [-1,1]){
   const x=.11*s,offset=.023*s;
   tube([[x,.51,.248],[x,.319,.205],[x,.126,.251+offset],[x,.051,.265+offset]],[.062,.051,.026,.031],coat,7);
   ell(x,.037,.293+offset,.044,.038,.068,chest);
   if(!sitting){
     tube([[x,.519,-.261],[x,.353,-.189],[x,.164,-.343-offset],[x,.061,-.313-offset]],[.084,.062,.037,.025],coat,8);
     ell(x,.036,-.291-offset,.046,.036,.058,coat);
   }else{
     ell(.116*s,.167,-.165,.083,.147,.213,coat);
     tube([[x,.205,-.113],[x,.068,-.312],[x,.045,-.026]],[.076,.058,.039],coat,7);
     ell(x,.041,-.027,.059,.045,.082,chest);
   }
   tube([[.093*s,.793+rise,.318],[.115*s,(raised?.924:.728)+rise,.296],[s*(raised?.108:.129),(raised?.992:.607)+rise,.293]],[.064,.047,raised?.003:.041],ears,8,true);
   ell(s*.046,.785+rise,.429,.014,.015,.013,dark);
   ell(s*.047,.789+rise,.44,.004,.004,.003,[.978,.891,.754,3]);
 }
 ell(0,.766+rise,.343,.122,.121,.117,guard);
 tube([[0,.724+rise,.399],[0,.734+rise,.526]],[.078,.047],raised?dark:guard,n,true);
 ell(0,.746+rise,.522,.051,.035,.03,dark);
 ell(0,.686+rise,.47,.044,.027,.063,dark);
 if(id===0)ell(0,.66,.505,.031,.038,.018,[.739,.294,.254,3]);
 const neck=[0,.66+rise*.5,.283];
 tube([W.ray(neck,[0,-1,-.4],.027),neck],[.151,.148],id===2?[.285,.507,.521]:[.624,.134,.103],12);
 ell(0,.605+rise*.5,.425,.024,.03,.008,[.963,.736,.346]);
 const tail=sitting?[[0,.177,-.385],[.127,.073,-.464],[.245,.062,-.382],[.37,.057,-.207],[.378,.058,-.151]]
    :[[0,.566,-.338],[.053,.515,-.493],[.155,.48,-.604],[.219,raised?.528:.476,-.733],[.26,raised?.651:.564,-.802]];
 tube(tail,[.054,.047,.056,.036,.006],[...coat,2],9,true);
 return m;
}
const vertex=`layout(location=0) in vec3 origin;
layout(location=1) in vec4 pose;
layout(location=2) in vec3 position;
layout(location=3) in vec3 normal;
layout(location=4) in vec4 cloth;
out vec3 world,N,color,local;
out float contact;
flat out int style;
flat out float blink;
mat2 turn(float angle){
 return mat2(cos(angle),-sin(angle),sin(angle),cos(angle));
}
void main(){
 mat2 rotation=mat2(pose.x,-pose.y,pose.y,pose.x);
 vec3 p=position;
 N=normal;
 local=position;
 style=int(max(0.,-cloth.a)+.5);
 blink=1.;
 float phase=dot(origin.xz,vec2(.733,.175))*2.187;
 float breath=sin(1.789*clock+phase);
 if(cloth.a>2.5){
    float r=.189*sin(.886*clock+phase)+.11*cos(clock*.317+phase);
    p.xz=turn(r)*(p.xz-vec2(0.,.273))+vec2(0.,.273);
    N.xz=turn(r)*N.xz;
 }else if(cloth.a>1.5){
    float wave=.36*sin(4.33*clock+phase)*(.51+.49*sin(1.12*clock+phase));
    p.xz=turn(wave)*(p.xz+vec2(0.,.34))-vec2(0.,.34);
    N.xz=turn(wave)*N.xz;
 }else {
    int part=style%10;
    float id=float(style/10);
    // The two visitors paused on the upper avenue turn gently toward
    // one another. Their different heights set the sightlines.
    bool pair=origin.z>57.&&origin.z<59.&&origin.x<0.;
    if(part>=4&&part<=6){
       float angle=.127*sin(.39*clock+phase)+.043*sin(.76*clock+phase)+.082*cos(id*2.76);
       float dip=-.042+.026*cos(.527*clock+phase);
       if(pair){
          angle=.071*sin(.497*clock+phase)+(id==5.?.324:-.139);
          dip=.027*cos(.721*clock+phase)+(id==5.?.106:-.128);
       }
       p.yz=turn(dip)*(p.yz-vec2(1.517,.012))+vec2(1.517,.012);
       N.yz=turn(dip)*N.yz;
       p.xz=turn(angle)*p.xz;
       N.xz=turn(angle)*N.xz;
       float t=fract(clock*(.218+.024*cos(id))+.317*phase);
       blink=smoothstep(.004,.024,abs(t-.5));
    }else if(cloth.a>.5){
       float angle=.24*sin(.43*clock+phase)+.075*sin(1.31*clock+phase);
       p.xz=turn(angle)*p.xz;
       N.xz=turn(angle)*N.xz;
    }
    if(pair){
       float twist=smoothstep(.867,1.389,p.y)*(id==5.?.126:-.061);
       p.xz=turn(twist)*p.xz;
       N.xz=turn(twist)*N.xz;
    }
    p.x+=smoothstep(.628,1.41,p.y)*.016*sin(clock*.566+phase);
    p.y+=smoothstep(1.014,1.456,p.y)*.0056*breath;
    p.z+=smoothstep(.91,1.467,p.y)*.0067*breath;
 }
 p.xz=rotation*p.xz;
 N.xz=rotation*N.xz;
 world=origin+p*pose.z;
 float ground=style==0?.51:.766;
 contact=ground+(1.-ground)*smoothstep(.007,.236,p.y);
 color=cloth.rgb*pose.w;
 gl_Position=projectPoint(world);
 if(atlas.z>0.||length(origin-eye)>427.)gl_Position=vec4(2.,2.,2.,1.);
}`;
const fragment=`in vec3 world,N,color,local;
in float contact;
flat in int style;
flat in float blink;
out vec4 result;
float oval(vec2 p,vec2 radii){
 vec2 v=p/radii;
 return exp(-dot(v,v));
}
// Keep small details on the facial surface. Fade them below pixel
// size, retaining only the broader shadow of the brow and cheekbones.
vec3 portrait(vec3 a,float stepSize,float identity){
 float x=abs(local.x),y=local.y;
 float detail=1.-smoothstep(.0025,.011,stepSize);
 float aa=clamp(.52*stepSize,.00032,.0041);
 float temple=smoothstep(.051,.085,local.z);
 if(temple<.002)return a;
 float eyeY=1.628+.0011*cos(identity*2.);
 vec2 p=vec2(x-.0318,y-eyeY);
 vec3 skin=a;
 float cavity=oval(p,vec2(.021,.012));
 a*=1.-.073*cavity;
 a+=vec3(.045,-.009,-.006)*oval(p+vec2(-.011,.023),vec2(.026,.014));
 float browY=.012+.0045*(1.-pow(min(1.,abs((p.x-.003)/.02)),2.))+.019*p.x;
 float brow=oval(vec2(p.x,p.y-browY),vec2(.019,.00265+aa));
 float silver=identity==3.||identity==6.?1.:0.;
 a=mix(a,mix(vec3(.122,.083,.063),vec3(.327,.273,.228),silver),brow*(.35+.53*detail));
 if(detail>0.){
    float q=p.x/.0146;
    float arc=max(0.,1.-q*q);
    float line=p.y-.065*p.x;
    float low=-.0033*arc;
    float high=low+blink*.0084*arc;
    float depth=min(min(line-low,high-line),.0146-abs(p.x));
    float aperture=smoothstep(-aa,aa,depth)*blink;
    vec2 pupil=p-vec2(.0002,.0006);
    float radius=length(pupil);
    vec3 white=mix(skin,vec3(.852,.814,.768),.646);
    vec3 iris=mix(vec3(.059,.047,.039),vec3(.248,.161,.104),smoothstep(.0011,.0035,radius));
    iris*=1.-.53*smoothstep(.0036,.0053,radius);
    vec3 eye=mix(iris,white,smoothstep(.0053-aa,.0053+aa,radius));
    eye+=vec3(.673,.624,.542)*oval(pupil-vec2(.0012,.0012),vec2(.00078));
    a=mix(a,eye,aperture*detail);
    float lid=1.-smoothstep(0.,.0015+aa,abs(line-high));
    float corner=1.-smoothstep(.011,.016,abs(p.x));
    a*=1.-.51*corner*lid*detail;
    a*=1.-.119*corner*detail*oval(vec2(0.,line-high-.0037),vec2(.002,.0014+aa));
    float nostril=oval(vec2(x-.0077,y-1.589),vec2(.0038,.00159+aa*.6));
    a*=1.-.49*nostril*detail;
    float scale=.0228+.0014*sin(identity);
    float f=x/scale;
    float shape=1.-smoothstep(.72,1.078,f);
    float smile=1.563+.0026*f*f+.00042*cos(8.7*f);
    float lip=y-smile;
    vec3 tint=mix(a*vec3(1.011,.682,.711),vec3(.491,.218,.167),.246);
    float lips=1.-smoothstep(.002,.0064+aa,abs(lip+.0005));
    a=mix(a,tint,shape*lips*.764*detail);
    a*=1.-.537*shape*detail*(1.-smoothstep(0.,.0016+aa,abs(lip)));
    a*=1.-.128*detail*oval(vec2(x,lip+.008),vec2(.016,.0029+aa));
    a+=vec3(.035,.022,.016)*shape*detail*oval(vec2(x,lip+.0039),vec2(.012,.0017));
 }
 if(identity==4.||identity==0.||identity==2.){
    float beard=1.-smoothstep(1.56,1.58,y-.061*x-.021*smoothstep(.034,.059,x));
    beard*=.18+.21*smoothstep(.023,.051,x);
    beard*=identity==2.?.691:1.;
    a=mix(a,a*vec3(.413,.477,.569),beard);
 }
 return mix(skin,a,temple);
}
void main(){
 vec3 v=normalize(eye-world),n=normalize(N);
 float vis=occlusion(world,.061);
 if(style==0){
    float edge=smoothstep(.43,.996,1.-abs(dot(n,v)))*vis;
    float light=max(0.,dot(sun,n))*.92+.08;
    vec3 base=vec3(.555,.593,.681)*(.909+.127*n.y);
    vec3 c=color*contact*sqrt(base*base+1.74*vis*light*warmSun*warmSun);
    c+=edge*warmSun*(.157+.146*light)+vec3(.086,.048,.027)*max(0.,-n.y);
    result=vec4(haze(c,world),1.);return;
 }
 int part=style%10;
 float identity=float(style/10);
 float pixel=max(length(dFdx(local)),length(dFdy(local)));
 float detail=1.-smoothstep(.002,.015,pixel);
 vec3 a=color;
 bool skin=part==3||part==4||part==6;
 float spec=.021;
 if(part==4)a=portrait(a,pixel,identity);
 if(part==5){
    float curl=atan(local.x,local.z-.021);
    float fall=local.y-1.54;
    float comb=curl+fall*(2.78+.62*cos(identity))+.072*sin(24.*fall+curl*2.);
    float groups=sin(comb*11.+.52*sin(comb*7.));
    float fine=sin(97.*comb+4.1*sin(comb*16.));
    a*=.986+.087*groups+.089*fine*detail;
    spec=.046+.028*(groups*.5+.5);
 }else if(part==1||part==2){
    // Broad creases follow the drape. The fine weave only resolves up close.
    float grain=sin((local.x+local.z*.73)*1243.)*cos(local.y*1722.);
    float folds=sin(79.*local.x+26.*local.z+.846*sin(local.y*13.37+identity));
    float pinch=1.-smoothstep(.012,.154,abs(local.y-1.076));
    a*=1.+.028*grain*detail+.041*folds*(.391+pinch);
    spec=part==2?.031:.011;
 }else if(part==7||part==8)spec=part==7?.063:.178;
 else if(skin)spec=.029;
 float facing=dot(n,sun);
 float fill=skin?.241:.129;
 float diffuse=clamp((facing+fill)/(1.+fill),0.,1.);
 vec3 sky=vec3(.566,.601,.659)*(.956+.163*n.y);
 vec3 direct=warmSun*sqrt(max(0.,vis*diffuse))*(skin?1.014:1.116);
 vec3 bounce=vec3(.109,.075,.054)*max(.0,.72-n.y);
 vec3 c=a*contact*(sqrt(sky*sky+direct*direct)+bounce);
 float rim=pow(max(0.,1.-abs(dot(n,v))),3.);
 vec3 halfVec=normalize(sun+v);
 float gloss=pow(max(.0,dot(n,halfVec)),part==7?27.:15.);
 c+=warmSun*vis*(gloss*spec+rim*(.032+.046*diffuse));
 if(skin)c+=vec3(.061,.021,.009)*vis*(.22+.78*rim)*max(0.,.36-facing);
 result=vec4(haze(c,world),1.);
}`;
W.register('companions',vertex,fragment);
W.register('companionsShadow',vertex,'void main(){}');

// Local contact shade is much smaller than a shadow-map texel at plaza
// scale. A short soft occlusion patch follows the slope at each foot.
W.register('footfall',`layout(location=0) in vec3 origin;
layout(location=1) in vec4 shape;
out vec2 uv;
out float attenuation;
void main(){
 uv=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;
 float a=shape.x;
 vec2 delta=mat2(cos(a),-sin(a),sin(a),cos(a))*(uv*shape.yz);
 vec3 p=origin+vec3(delta.x,.018+shape.w*delta.y,delta.y);
 attenuation=1.-smoothstep(94.,118.,length(eye-origin));
 gl_Position=projectPoint(p);
 if(atlas.z>0.)gl_Position=vec4(2.,2.,2.,1.);
}`,`in vec2 uv;
in float attenuation;
out vec4 result;
void main(){
 float d=dot(uv,uv);
 result=vec4(.039,.023,.01,attenuation*(.27*exp(-4.9*d)+.171*exp(-24.*d)));
}`);

// Small pauses beside the stone rim, in pairs along the walk, and at the
// rail. Avoid the approach, the central lane and the garden designer.
W.visitors=field=>{
 const lite=field.n===513;
 const batches=Array.from({length:11},(_,i)=>W.repeats(i<8?person(i,lite):dog(i-8,lite),[0,53,343,589],'companions'));
 const contacts=[];
 const add=(id,x,y,z,a,scale=1,light=1)=>{
   batches[id].add(x,y,z,a,scale,light);
   const hill=z>20&&z<485;
   const slope=hill?(W.grade(z+1)-W.grade(z-1))*.5:z>485&&z<595?-4.35*PI/55*sin(PI*(z-540)/55):0;
   const q=id<8?.394:.592;
   contacts.push(x,y,z,a,scale*.439,scale*q,slope);
 };
 function terrace(id,t,r,a,scale=1){
   add(id,r*sin(t),88.166,-70+r*cos(t),a+t,scale);
 }
 for(const [t,r,id,pair,pet] of [
    [.28,27.72,3,4,10],[.81,30.127,6,1,-1],[1.382,26.68,2,-1,8],[1.831,27.924,4,7,-1],
    [2.269,30.93,1,0,10],[2.917,26.9,2,-1,-1],[3.461,28.16,7,3,9],[4.103,30.72,5,4,-1],
    [4.797,26.681,0,-1,10],[5.359,29.722,3,2,-1],[5.991,26.886,5,6,8],
    [.527,30.517,1,6,-1],[1.023,28.617,7,-1,-1],[1.626,30.162,5,0,-1],
    [2.596,27.321,4,-1,9],[3.773,30.161,2,-1,-1],[4.414,27.131,6,1,-1],
    [5.051,30.428,5,3,-1],[5.803,28.139,2,-1,-1]
 ]){
    const approach=r<28?-2.971:-1.92;
    terrace(id,t,r,approach,id%2?.953:1.063);
    if(pair>=0)terrace(pair,t-.036,r+.307,approach-.809,pair%2?.938:1.027);
    if(pet>=0)terrace(pet,t+.032,r+.332,-2.383,pet===10?.692:1.01);
 }
 for(const a of [.651,2.696,4.75,5.829]){
    terrace(6,a,52.689,2.889,.998);
    terrace(5,a+.022,52.339,3.36,.956);
 }
 const bridge=(id,x,u,a,h)=>add(id,x,54+4.35*(1+cos(PI*u/55)),540+u,a,h);
 bridge(3,4.63,6.403,1.11,.966);
 bridge(2,4.51,7.413,1.732,1.013);
 bridge(8,4.36,8.526,2.131,.868);
 bridge(4,-4.76,-18.578,-1.937,.997);
 bridge(1,-4.381,-17.55,-1.713,.938);
 bridge(9,-3.579,-17.83,2.71,1.046);
 bridge(5,3.437,-32.471,1.153,1.031);
 bridge(6,4.163,35.183,-.74,1.031);
 for(const [id,x,z,a,h] of [[3,3.38,454,1.7,1.016],[7,3.39,452.95,.311,.989],[10,2.724,453.47,.391,.765],
    [6,-3.651,298,-1.881,1.052],[8,-3.52,296.908,-2.137,.953],[5,-4.067,58,1.947,.963],[2,-3.442,57.3,-.509,1.024]]){
    add(id,x,W.grade(z)+.018,z,a,h);
 }
 // The gate procession now lives in wildlife.js.
 const visible=()=>!EV.quiet?.();
 const foot={key:'footfall',visible,layout:[3,4],instances:contacts.length/7,vertices:new Float32Array(contacts),transparent:true};
 return [...batches.map(b=>({...b.finish(),cluster:true,visible})),foot];
};
})();
