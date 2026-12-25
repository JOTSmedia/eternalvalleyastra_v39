'use strict';
(() => {
const W=EV.world;
const {cos,sin,PI}=Math;
const {mix,lerp,ray,unit,cross,sub,TAU}=W;
const wood=[0,0,-1,0];
// A fork and every petiole on it use one moving frame. A nonlinear
// gust sampled separately at a petiole and both rings of the twig
// could otherwise lift a leaf clear of its stem. Store three shorts
// only on the close, deciduous geometry. The root stream is disjoint.
function branchFrames(m){
 const starts=[];
 function start(p){
    starts.push([m.count(),Math.round(32767*p[0]),
       Math.round(32767*(p[1]-.5)),Math.round(32767*p[2])]);
 }
 function finish(extras){
    if(!starts.length)return m.finish(extras);
    const origins=new Int16Array(3*m.count());
    for(let i=0;i<starts.length;i++){
       const [from,x,y,z]=starts[i];
       const to=i+1<starts.length?starts[i+1][0]:m.count();
       for(let j=from*3;j<3*to;j+=3){
          origins[j]=x;origins[j+1]=y;origins[j+2]=z;
       }
    }
    return m.finish({...extras,origins});
 }
 return {start,finish};
}
// Extra stems and individually folded leaves only within a few crown
// lengths of the lens. Keep these on a separate stream from survey
// placement and distant silhouettes, so changing the detail budget
// cannot move a trunk, branch attachment, walk or memorial garden.
function shoots(k,lite,detail){
 const m=W.craft(),rng=W.random(13713+532791*k);
 const r=(a,b)=>mix(a,b,rng());
 const {vertex,face,rod}=m;
 const bark=[0,0,-6,0];
 const frames=branchFrames(m);
 function leaf(root,angle,len,tilt,light,type){
    const needle=type===-3,petal=type===-4;
    const roll=r(-.82,.82);
    const along=unit([sin(angle),tilt,cos(angle)]);
    const side=unit(cross(along,[.13,1,.037]));
    const up=cross(side,along);
    const normal=unit(ray(up,side,roll));
    const right=cross(along,normal);
    const w=(needle?.094:petal?.418:r(.204,.355))*len;
    const mid=ray(root,along,len*(needle?.287:.54));
    const end=ray(ray(root,along,len),up,len*(petal?.23:needle?-.05:-.234));
    const tint=light*r(.817,1.211);
    if(!needle){
       // Bound a curved silhouette with two triangles. The pigment
       // follows a petiole between the two lower corners, not an edge.
       const i=m.count();
       for(const t of [0,1])for(const s of [-1,1]){
          const corner=t?end:root;
          const width=petal?(t?1.284:.847):(t?.765:1.226);
          const n=unit(ray(ray(normal,right,.443*s),along,t*(petal?-.484:.63)));
          vertex(ray(corner,right,w*s*width),n,[.5+.5*s*width,t,type,tint*(.778+.368*t+.047*s)]);
       }
       face(i,i+1,i+2);face(i+1,i+3,i+2);
       return;
    }
    const i=vertex(root,normal,[.5,0,type,tint*.776]);
    for(const sign of [-1,1]){
       const p=ray(ray(mid,right,w*sign),normal,w*(petal?.327:-.213));
       vertex(p,unit(ray(normal,right,.383*sign)),[.5+.5*sign,.52,type,tint*(1+.087*sign)]);
    }
    vertex(end,unit(ray(normal,along,petal?-.318:.491)),[.5,1,type,tint*1.17]);
    face(i,i+1,i+2);face(i+1,i+3,i+2);
 }
 // Split each comb along its load bearing rib. Roll down each
 // of the short rows so the two faces do not share a plane.
 function comb(heel,elbow,end,side,rise,radius,tone){
    const a=m.count(),turn=unit(sub(end,elbow));
    const phase=283*heel[1]+117*heel[0]+121*end[2];
    const crook=sin(phase),curve=cos(phase*1.39);
    const crown=[];
    for(const [j,x,at,d,exposure] of [
      [0,.191,heel,.641,.639],[1,.516,elbow,.54,.936],[2,1,end,.213,1.112]
    ]){
       // Twist the folds around the centre rib, which stays rooted
       // at the heel. Each shoulder sweeps back by a different amount.
       const twist=(j===0?-.284:j===1?.343:.59)*crook;
       const lift=j===0?.459:j===1?.692:.318;
       const heading=j===2?unit(ray(rise,turn,.471)):unit(ray(rise,side,-twist));
       const mid=j===1?ray(ray(at,rise,.037*radius),side,.108*curve*radius):at;
       crown.push(mid);
       for(const s of [-1,0,1]){
          const reach=d*radius*(1.+s*.136*curve);
          const drop=lift-s*twist;
          const wing=ray(ray(mid,side,reach*s),rise,-drop*reach);
          const line=s===0?mid:ray(wing,turn,(.196-.187*j+.188*s*curve)*reach);
          const bladeNormal=unit(ray(heading,side,1.132*drop*s));
          vertex(line,bladeNormal,[.5+s*.5,x,-7,exposure*tone*(1.+.109*s)]);
       }
       if(j){
          const k=a+(j-1)*3;
          face(k,k+1,k+3);face(k+1,k+4,k+3);
          face(k+1,k+2,k+4);face(k+2,k+5,k+4);
       }
    }
    // The pale top shoots stand above the rib and break its silhouette,
    // especially when a visitor looks along the branch instead of down.
    const edge=curve<0?1:0;
    const top=unit(ray(rise,side,.771*curve));
    for(let j=0;j<3;j++){
       const jump=(.217+.069*crook)*[.792,1.04,.221][j];
       const point=ray(ray(crown[j],top,radius*jump),turn,radius*(.162-.079*j+.121*curve));
       const normal=unit(ray(top,side,.751*crook));
       vertex(point,normal,[edge,[.191,.516,1][j],-7,tone*(.984+.148*j)]);
       if(j){
          const i=a+3*j-2,h=a+8+j;
          face(i,h,i+3);face(h,h+1,i+3);
       }
    }
 }
 // Long side limbs carry uneven hanging shoots. The bare parts of
 // their stalks show against the sky when looking up from the path.
 function sideStem(root,end,sign,age,light){
    const axis=unit(sub(end,root)),rib=unit(cross(axis,[0,1,0]));
    const up=cross(rib,axis),extent=Math.hypot(...sub(end,root));
    const count=lite?5:7;
    const joints=Array.from({length:count},(_,j)=>(j+.493+.318*sin(5.164*j+age*171.))/count);
    const pos=t=>{
       const bow=extent*t*(1-t);
       const p=ray(lerp(root,end,t),up,-bow*(.13+.407*age+.086*sin(t*8.641+age*19.14)));
       return ray(p,rib,bow*(.099*sin(7.4*t+age*13.7)+.144*sign));
    };
    const radius=t=>t<.556?mix(.00127,.00068,t/.556):mix(.00068,.00024,(t-.556)/.444);
    // Sample the bent stem at each real attachment. Interpolating
    // across a gust between the two endpoints would open a gap.
    const steps=[0,...joints,.556,1].sort((a,b)=>a-b);
    m.tube(steps.map(pos),steps.map(radius),bark,3);
    for(let j=0;j<count;j++){
       const t=joints[j],base=pos(t);
       const wave=sin(t*18.267-13.57*age+sign);
       const side=(j%2?-1:1)*sign;
       const local=unit(sub(pos(t+.024),pos(t-.024)));
       const dir=unit(ray(ray(local,rib,side*(.884+.385*wave)),up,-.221-.557*age+.363*wave));
       const along=extent*(.379+.148*wave)*(.974-.316*t)+.008;
       const middle=ray(base,dir,.376*along);
       const tip=ray(ray(base,dir,along),up,-along*.223);
       const lateral=unit(cross(dir,[.083,1.,.193]));
       const normal=unit(ray(cross(lateral,dir),lateral,.681*wave));
       comb(base,middle,tip,cross(dir,normal),normal,along*(lite?1.062:.879),light*(.827+.241*t+.084*wave));
    }
    // A shorter pair straddles the shoulder. The final tuft grows
    // from the last ring, so the wind cannot lift it off the stem.
    detail.cone(pos(joints[count-2]));
    const knee=pos(.556),bud=unit(ray(axis,up,.571-.729*age));
    const fresh=unit(ray(bud,rib,-sign*.431)),newTip=ray(knee,fresh,.396*extent);
    comb(knee,lerp(knee,newTip,.473),newTip,rib,up,extent*.218,light*.947);
    const shoulder=pos(joints[count-2]);
    const upright=unit(ray(ray(axis,up,.967-.326*age),rib,.645*sign));
    const brush=ray(shoulder,upright,.271*extent+.005);
    const back=unit(cross(rib,upright));
    comb(shoulder,lerp(shoulder,brush,.484),brush,rib,back,extent*.171,light*1.134);
    const last=unit(sub(end,pos(.924)));
    const head=ray(end,unit(ray(last,up,-.146)),extent*.299);
    const normal=unit(ray(cross(rib,last),rib,.612*sign));
    comb(end,lerp(end,head,.402),head,cross(last,normal),normal,extent*.183,light*1.137);
 }
 function needles(start,elbow,tip,angle,span,light,bend){
    // The living end bends under the weight of the sprays. Lay the
    // terminal buds back up to the sky. Use this same curve to locate
    // the side forks in both detail profiles.
    const end=lerp(elbow,tip,.965);
    const count=lite?3:6;
    const arm=unit(sub(end,elbow)),across=unit(cross(arm,[0,1,0])),up=cross(across,arm);
    const reach=Math.hypot(...sub(end,elbow)),slope=.866*sin(angle*13.417);
    const shaft=t=>{
       const w=t*(1-t)*reach;
       const p=ray(lerp(elbow,end,t),up,-w*(.289+.101*slope));
       return ray(p,across,w*(.144*slope-.128*sin(5.986*t+angle)));
    };
    const joints=lite?[0,1/3,.489,.623,.755,.846,.93,1]:
                      [0,1/6,2/6,3/6,.591,4/6,.714,.791,.871,.944,1];
    const line=joints.map(shaft);
    m.tube(line,joints.map(t=>mix(.00134,.00017,t)),bark,3);
    const first=lite?1:3;
    for(let j=first;j<line.length;j++){
       const p=line[j],t=joints[j],out=unit(sub(p,line[j-1]));
       const roll=sin(7.941*j+angle*3.417),side=(j%2?1:-1);
       const turn=unit(ray(ray(out,across,(1.273+.527*roll)*side),up,-.783+.414*roll+.546*t));
       const along=.0076+reach*(.493+.083*roll-.237*t);
       const q=ray(p,turn,.509*along);
       const head=ray(ray(p,turn,along),up,-along*.18);
       const n=unit(ray(cross(cross(turn,up),turn),across,.461*side));
       comb(p,q,head,cross(turn,n),n,along*(lite?.893:.681),light*(.751+.257*t+.117*roll));
    }
    const final=unit(sub(end,line[line.length-2])),length=.008+.294*reach;
    const bud=ray(ray(end,final,length),up,.214*length);
    comb(end,lerp(end,bud,.477),bud,across,up,length*.722,light*1.116);
    for(let i=0;i<count;i++){
       const side=i%2===0?1:-1;
       const a=angle+side*r(.71,1.239);
       const from=i<2?lerp(bend||start,elbow,(bend?.391:.579)+.16*i):shaft((i-1)/count);
       const len=r(.146,.343)*span;
       const to=ray(from,[sin(a),r(-.74,.067),cos(a)],len);
       const joints=lite?[0,.18,.257,1]:[0,.18,.257,.504,1];
       m.tube(joints.map(t=>lerp(from,to,t)),joints.map(t=>mix(.00087,.00019,t)),bark,3);
       detail.cluster(from,to,a,light);
       // The parent has a bare heel. The first comb follows its axis
       // and the others fork out at different angles. Spring growth on
       // top catches the sun. The older lateral shoots sag below them.
       const v=unit(sub(to,from));
       const w=unit(cross(v,[.13,1.,-.09]));
       const roll=r(-.731,.731);
       const normal=unit(ray(cross(w,v),w,roll));
       const lateral=cross(v,normal);
       const reach=Math.max(.024,len);
       const low=lerp(from,to,.18);
       const arc=ray(ray(to,v,reach*.536),normal,-.293*reach);
       comb(low,lerp(low,to,.712),arc,lateral,normal,reach*.844,light);
       const nFans=lite?1:2;
       for(let j=0;j<nFans;j++){
          const sign=(j+i)%2?1:-1,s=.257+.247*j;
          const p=lerp(from,to,s);
          let dir=ray(v,lateral,sign*(j===1?1.037:1.382));
          dir=unit(ray(dir,normal,.226*Math.sin(2.6*i+j)-.697));
          const length=reach*(.943-.318*s);
          const q=ray(p,dir,.469*length),tip=ray(ray(p,dir,length),[0,1,0],-.24*length);
          const crossbar=unit(cross(dir,[.171,1.,0.]));
          const axis=unit(ray(cross(crossbar,dir),crossbar,.496*sign));
          comb(p,q,tip,cross(dir,axis),axis,length*.689,light*(j===0?.781:.914));
       }
       const n=lite?6:11;
       for(let j=0;j<n;j++){
          const base=lerp(from,to,(j+r(.09,.94))/n);
          const yaw=a+(j%2?-1:1)*r(.497,1.21);
          leaf(base,yaw,r(.004,.013),r(-1.19,.397),light,-3);
       }
    }
 }
 function fork(base,end,heading,light,sign){
    frames.start(base);
    rod(base,end,.00121,bark,3,.00037);
    const n=lite?1:3;
    const len=k===4?.028:.0157;
    for(let j=0;j<n;j++){
       const a=heading+sign*(j%2?-1:1)*r(.683,1.741);
       const start=lerp(base,end,(j+r(.17,.916))/n);
       const to=ray(start,[sin(a),r(-.718,.871),cos(a)],r(.033,.089));
       rod(start,to,.000934,bark,3,.000213);
       const count=lite?5:9;
       for(let i=0;i<count;i++){
          const p=lerp(start,to,(i+r(.17,.951))/count);
          const yaw=a+(i%2?-1:1)*r(.586,1.552);
          leaf(p,yaw,len*r(.628,1.33),r(-1.34,1.06),light,-5);
       }
       if(k===2&&(!lite||rng()>.36)){
          const offset=r(-.613,.642);
          const width=r(.0082,.0134);
          for(let i=0;i<5;i++)
             leaf(to,a+1.256637*i,width,offset+r(-.23,.219),light,-4);
       }
    }
 }
 // In the shade of a spruce, the lost lower limbs leave
 // different stages of a break, from a jagged spur to a raised scar.
 // Keep this detail out of the distant stand and its shadow draw.
 function scars(at){
    const random=W.random(7350551);
    const rand=(a,b)=>mix(a,b,random());
    for(let j=0;j<13;j++){
       if(lite&&j%3===2)continue;
       const t=.069+.0113*j+rand(-.0068,.0056);
       const {point,axis:up,radius}=at(t);
       const a=2.39996*j+rand(-.391,.381);
       const out=[sin(a),0,cos(a)],right=unit(cross(up,out));
       const limb=unit(ray(out,up,rand(-.569,.316)));
       const across=cross(limb,right);
       const thickness=rand(.137,.299)*radius;
       const old=j<3||j%4===3||j===6;
       const broken=!old&&j%3===1;
       const length=old?.583*thickness:broken?rand(.009,.021):rand(.0023,.0061);
       const depth=radius+length;
       const n=lite?6:9,ragged=[];
       const edge=[],normal=[];
       const material=-9-(j+1)/16,first=m.count();
       for(let i=0;i<n;i++)ragged.push(rand(-.328,.47)+(broken&&i%3===2?.872:0));
       for(let s=0;s<4;s++){
          const reach=[.263*radius,.893*radius,radius+.306*length,depth][s];
          const pivot=ray(point,limb,reach);
          for(let i=0;i<=n;i++){
             const u=i/n,angle=TAU*u,c=cos(angle),b=sin(angle);
             const ledge=.97+.094*sin(3*angle-j*.45)+.076*cos(4*angle+.137*j);
             const width=thickness*ledge;
             const x=width*b*[1.548,1.92,1.113,old?.616:.731][s];
             const y=width*(c*[1.827,2.121,1.174,old?.641:.739][s]+[-.463,-.417,-.167,0][s]);
             const dent=s===3?ragged[i%n]*thickness*(old?.265:.631):-.26*b*b*width;
             const p=ray(ray(ray(pivot,limb,dent),right,x),across,y);
             const dir=unit(ray(ray(limb.map(v=>v*[.114,.709,.945,.082][s]),right,b),across,c));
             const tone=[.739,.977,1.116,.73][s]+.083*sin(angle*3.+.446*j);
             vertex(p,dir,[u+j*1.731,reach*1.791,material,tone]);
             if(s===3){edge.push(p);normal.push(dir)}
          }
          if(s)m.bridge(first+(s-1)*(n+1),first+s*(n+1),n+1,false);
       }
       const hub=m.count();
       const ring=material-1;
       vertex(ray(point,limb,depth-.181*thickness),limb,[.5,.5,ring,.517]);
       for(let i=0;i<n;i++){
          const u=TAU*i/n;
          vertex(edge[i],unit(ray(limb,normal[i],.276)),[.5+.5*cos(u),.5+.5*sin(u),ring,1.073]);
          face(hub,hub+i+1,hub+(i+1)%n+1);
       }
    }
 }
 return {needles,fork,sideStem,scars,finish:frames.finish};
}
// Buds nearest a visitor. Extra branchlets grow in opposite pairs
// from the same twigs as the larger crown. Keep this random sequence
// independent of the main wood, the backing sprays and the land survey.
// The current year's growth at arm's reach. Each shoot inherits its
// parent twig's end and pitch. Needles spiral around the actual wood,
// folding in the light instead of all turning towards the camera.
function candles(lite){
 const m=W.craft(),rng=W.random(1347215);
 const r=(a,b)=>mix(a,b,rng());
 const {vertex,face,rod}=m;
 function cluster(from,to,angle,light){
    const node=lerp(from,to,r(.791,.969));
    const direction=unit(sub(to,from));
    const along=unit(ray(direction,[sin(angle+.224),r(.196,.549),cos(angle+.224)],.693));
    const u=unit(cross(along,[.167,1,.119])),v=cross(u,along);
    const reach=r(.0117,.027);
    const end=ray(node,along,reach);
    rod(node,end,.00043,[0,0,-16,0],3,.00012);
    const initial=r(0,TAU),count=lite?7:18;
    const warmth=light*r(1.018,1.317);
    for(let i=0;i<count;i++){
       const t=(i+r(.073,.937))/count,angle=initial+i*2.3999;
       const outward=ray(u.map(x=>x*cos(angle)),v,sin(angle));
       const axis=unit(ray(outward,along,t*t*1.7+.183));
       const side=unit(cross(axis,along));
       const normal=cross(side,axis);
       const length=r(.0041,.0083)*(1.31-.661*t);
       const w=length*(lite?.127:.079);
       const base=lerp(node,end,t),tip=ray(base,axis,length);
       const tone=warmth*(.786+.326*t);
       const j=vertex(base,normal,[.5,0,-13,tone*.723]);
       for(const h of [.25,.693]){
          const p=ray(lerp(base,tip,h),normal,w*.817);
          for(const s of [-1,1]){
             vertex(ray(p,side,w*s*(1.195-.571*h)),
                 unit(ray(ray(normal,side,s*.474),axis,.841*(h-.5))),[.5+s*.5,h,-13,tone]);
          }
       }
       vertex(tip,unit(ray(normal,axis,.663)),[.5,1,-13,tone*1.084]);
       face(j,j+1,j+2);face(j+1,j+3,j+2);face(j+2,j+3,j+4);face(j+3,j+5,j+4);
    }
 }
 // The base is the attachment point of a real stem ring. A short
 // stalk carries spiralling rows of scales. Cones only exist in the
 // closest level and share the branch's wind sample at that joint.
 let serial=0;
 function cone(pin){
    const id=serial++;
    if(pin[1]>.412&&id%3!==0)return;
    const seed=W.random(751631+id*11699);
    const phase=seed()*TAU;
    const tag=-11-(id+1)/128;
    const len=.00796+seed()*.00343;
    const width=len*(.142+.041*seed()),bearing=seed()*.104;
    const down=unit([sin(phase)*bearing,-1,cos(phase)*bearing]);
    const u=unit(cross(down,[0,0,1])),v=cross(down,u);
    const rings=[[.061,.094],[.126,.139],[.167,.541],[.243,.83],
      [.36,1.],[.509,.971],[.657,.891],[.791,.713],[.893,.504],[.974,.247]];
    const n=lite?6:9;
    const a=vertex(pin,[0,1,0],[.5,0,tag,.38]);
    let last=a;
    for(const [i,[t,w]] of rings.entries()){
       if(lite&&(i===0||i===4||i===8))continue;
       const origin=ray(ray(pin,down,t*len),u,width*t*t*.381);
       const ring=m.count(),roll=(i%2?.452:0)+.136*i;
       const lip=i<2?.312:i===2?-.514:i<4?-.364:.239;
       for(let j=0;j<=n;j++){
          const theta=TAU*(j+roll)/n+phase;
          const r=ray(u.map(x=>x*cos(theta)),v,sin(theta));
          const growth=.974+.092*sin(theta*3+i*2.128);
          const p=ray(origin,r,w*width*growth);
          const normal=unit(ray(r,down,lip));
          vertex(p,normal,[(j+roll)/n,t,tag,(.521+.471*w)*growth]);
       }
       if(last===a)for(let j=0;j<n;j++)face(a,ring+j+1,ring+j);
       else m.bridge(last,ring,n+1,false);
       last=ring;
    }
    // Open the lower lip of each overlapping bract. Higher rows sit
    // under the one above them. The two faces of a ridge have their
    // own highlight and the lip darkens the next row down.
    const count=lite?5:7,rows=lite?6:8;
    for(let j=0;j<rows;j++){
       const t=.209+.689*j/(rows-1),dy=.684/rows;
       let i=1;
       while(t>rings[i][0])i++;
       const [h0,r0]=rings[i-1],[h1,r1]=rings[i];
       const radius=mix(r0,r1,(t-h0)/(h1-h0))*width;
       const stalk=ray(ray(pin,down,t*len),u,width*t*t*.381);
       for(let q=0;q<count;q++){
          const a=(q+.434*j)/count+.023*seed();
          const theta=TAU*a+phase;
          const r=ray(u.map(x=>x*cos(theta)),v,sin(theta));
          const side=cross(down,r);
          const age=seed(),s=.922+age*.471;
          const flare=1.143+.16*age;
          const h=len*dy*(1.071+.114*seed());
          const at=m.count();
          for(const [x,y,d,l] of [[-.194,-.614,.65,.361],[.194,-.614,.65,.411],
                     [-.52,.232,flare,.838],[.52,.232,flare,.993],[0,.657,flare+.059,1.24]]){
             const lateral=x*6.283/count;
             const pos=ray(ray(ray(stalk,down,y*h),r,radius*d),side,lateral*radius);
             const normal=unit(ray(ray(r,side,.878*lateral),down,.319-y*.719));
             vertex(pos,normal,[a+x/count,t+y*dy,tag,l*s]);
          }
          face(at,at+1,at+2);face(at+1,at+3,at+2);face(at+2,at+3,at+4);
       }
    }
    const tip=vertex(ray(ray(pin,down,len),u,.419*width),down,[.5,1,tag,.733]);
    for(let j=0;j<n;j++)face(last+j,last+j+1,tip);
 }
 return {cluster,cone,finish:m.finish};
}
function flush(k,lite){
 if(k===3)return null;
 if(k===0)return candles(lite);
 const m=W.craft(),{vertex,face,rod}=m;
 const rng=W.random(90107+k*9334);
 const r=(lo,hi)=>mix(lo,hi,rng());
 const cherry=k===2,low=k===4,stem=[0,0,-16,0];
 const frames=branchFrames(m);
 function blade(p,a,h,len,w,curl,tone,petal){
    const forward=unit([sin(a),h,cos(a)]);
    const side=unit(cross([.017,1.,.048],forward));
    const up=unit(ray(cross(forward,side),side,r(-.93,.94)));
    const across=cross(up,forward);
    const tile=petal?-14:-15;
    const center=t=>ray(ray(p,forward,len*t),up,curl*len*t*t);
    // Three cross-sections follow the cup of a petal or the hanging
    // tip of a leaf. The blade itself is trimmed in material space.
    const j=m.count();
    for(const t of lite?[0,1]:[0,petal?.617:.446,1]){
       const width=lite?(petal?(t?1.284:.847):(t?.765:1.226)):
                         (petal?(t===0?.463:t===1?.818:1.264):(t===0?.819:t===1?.25:1.181));
       const v=m.count();
       for(const s of [-1,1]){
          const n=unit(ray(ray(up,across,s*.481*width),forward,-2.*curl*t));
          vertex(ray(center(t),across,s*w*width),n,[.5+s*.5*width,t,tile,tone*(.767+.33*t+s*.051)]);
       }
       if(v>j){face(v-2,v-1,v);face(v-1,v+1,v)}
    }
 }
 function fork(p,end,heading,light,sign){
    frames.start(p);
    const pairs=lite?3:5;
    for(let a=0;a<pairs;a++){
       const s=(a%2===1?-1:1)*sign;
       const t=(a+r(.23,.962))/pairs;
       const base=lerp(p,end,t),angle=heading+s*r(.831,1.969);
       const range=(low?1.09:1.)*(1.12-.32*t);
       const length=range*r(.064,.143);
       const tip=ray(base,[sin(angle),r(-.633,.764),cos(angle)],length);
       // Thin side shoots dip under the weight of their leaves, then
       // reach up and outward. Keep the youngest stems short and
       // straight. The leaf joints use the physical wood segments.
       const bent=!lite&&(!cherry||a!==1)||lite&&!cherry&&a===0;
       const f0=.523+.121*sin(3.13*angle+12.9*t);
       const twist=s*.104*sin(1.666*heading+7.372*t);
       const elbow=ray(lerp(base,tip,f0),[cos(angle),0,-sin(angle)],length*twist);
       elbow[1]-=length*(.067+.052*cos(2.815*angle+12.71*t));
       const girth=.000893*range*(.923+.141*sin(7.828*t+angle));
       if(bent)m.tube([base,elbow,tip],[girth,.718*girth,.000177],stem,3);
       else rod(base,tip,girth,stem,3,.000168);
       const count=lite?(cherry?8:10):11;
       const turn=r(-.236,.213),lift=r(-.824,.447);
       for(let j=0;j<count;j++){
          const f=(j+r(.26,.919))/count;
          const join=!bent?lerp(base,tip,f):f<f0?lerp(base,elbow,f/f0):lerp(elbow,tip,(f-f0)/(1-f0));
          const scale=(low?.031:.021)*r(.641,1.414);
          const az=angle+(j%2?-1:1)*r(.719,1.349)+turn*f;
          const tone=light*r(.682,1.175)*(.78+.211*f);
          blade(join,az,lift+r(-.473,.629),scale,scale*r(.204,.391),r(-.439,.098),tone,false);
       }
       if(cherry&&(a%2===0||!lite)){
          const bud=angle+r(-.428,.409),turn=r(-.431,.29);
          for(let i=0;i<5;i++){
             const w=r(.011,.015);
             blade(tip,bud+TAU*i/5,turn+r(-.376,.337),w,.521*w,r(.098,.451),light*r(.987,1.239),true);
          }
       }
    }
 }
 return {fork,finish:frames.finish};
}
// Four signed shorts per vertex are sufficient for the anchor in the
// tree's unit frame and the bearing of its blade. Only the two close
// levels have this stream. A long-distance tree never pays for it.
W.shootPivots=(mesh,lite)=>{
 const v=mesh.vertices,count=v.length/10,packed=new Int16Array(count*4);
 for(let i=0;i<count;){
    const type=v[i*10+8],kind=type<=-13?type+10:type;
    const cone=Math.trunc(type)===-11;
    if(kind!==-3&&kind!==-4&&kind!==-5&&kind!==-7&&!cone){i++;continue}
    const comb=kind===-7,needle=kind===-3||comb||cone;
    let n=comb?12:type===-13||type<=-14&&!lite?6:4;
    if(cone){
       n=1;
       while(i+n<count&&v[(i+n)*10+8]===type)n++;
    }
    // The central row runs through the stem, unlike the folded wings.
    const a=(i+(comb?1:0))*10,b=a+(comb?6:n-1)*10;
    // A needle starts in a single point. A flat petiole sits halfway
    // between its two bounding corners, including on a curled blossom.
    const x=needle?v[a]:.5*(v[a]+v[a+10]);
    const y=needle?v[a+1]:.5*(v[a+1]+v[a+11]);
    const z=needle?v[a+2]:.5*(v[a+2]+v[a+12]);
    const dx=(needle?v[b]:.5*(v[b]+v[b-10]))-x;
    const dz=(needle?v[b+2]:.5*(v[b+2]+v[b-8]))-z;
    // A long spray flexes more slowly than a single tuft. Store its
    // free length in the high bits, common to all the vertices of a spray.
    const bearing=Math.atan2(dx,dz)+PI;
    const tier=comb?Math.min(14,Math.round(108*Math.hypot(dx,v[b+1]-y,dz))):0;
    // Give a broad blade a direction in 3D. Use ten bits for azimuth
    // and five for inclination in the same signed-short slot as the
    // comb length. All corners share an identical hinge and axis.
    let az=1024+(comb?tier*2048+Math.round(bearing*2047/TAU):Math.round(bearing*4500));
    if(kind===-5||kind===-4){
       const dy=.5*(v[b+1]+v[b-9])-y;
       const inclination=Math.atan2(dy,Math.hypot(dx,dz));
       const slope=Math.max(0,Math.min(30,15+Math.round(inclination/.085)));
       az=1024+slope*1024+Math.round(bearing*1023/TAU);
    }
    const precision=comb||cone?60000:16384;
    for(const end=i+n;i<end;i++){
       const u=i*4;
       packed[u]=Math.round(x*precision);
       packed[u+1]=Math.round((y-(comb||cone?.5:0))*precision);
       packed[u+2]=Math.round(z*precision);
       packed[u+3]=az;
    }
 }
 return packed;
};
function model(k,lite){
 const crownTips=flush(k,lite);
 const near=k===3?W.craft():shoots(k,lite,crownTips);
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
   // Upper whorls and the new growth on the leader keep more of
   // their shorter twigs. Record the joint height once per fan.
   const material=mat===7?7.+.9*root[1]:mat;
   if(foot){
      const back=foot/(1-foot);
      root=ray(lerp(root,tip,-back),normal,-fold*back*w/.553);
   }
   const row=(p,f,x,j)=>{
      const i=m.count(),normalTop=unit(ray(normal,side,x*fold*4.2));
      vertex(p,normalTop,[f,j,material,value*off*(.716+.378*j)]);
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
 function bole(ts,radii,sides,line=ts.map(trunk),branch=false){
   let frame=[1,0,0],length=0;
   for(let i=0;i<line.length;i++){
      const p=line[i],axis=unit(sub(line[Math.min(i+1,line.length-1)],line[Math.max(0,i-1)]));
      if(i)length+=Math.hypot(...sub(p,line[i-1]));
      const tangent=unit(cross(axis,frame));
      frame=cross(tangent,axis);
      const start=m.count(),base=branch?0:1.-W.clamp(p[1]*4.,0.,1.);
      for(let j=0;j<=sides;j++){
         const angle=j*TAU/sides,drift=.47*sin(ts[i]*4.+.79*k);
         const ridge=sin(3*angle+drift)+.39*sin(5*angle+1.17);
         const flare=base*base*(.086+.227*sin(5*angle+.183+.856*ts[i]));
         const radius=radii[i]*(1.+ridge*(k===3?.026:.062+.107*base)+(k===3?0.:flare));
         const normal=ray(frame.map(v=>v*cos(angle)),tangent,sin(angle));
         const n=unit(ray(normal,axis,.029+.183*base*base));
         vertex(ray(p,normal,radius),n,[j/sides,length,-1,(branch?.939:.87)+.092*ridge+.087*(1.-base)]);
      }
      if(i)m.bridge(start-sides-1,start,sides+1,false);
   }
 }
 function trunk(t){
    const h=k===3?.752:k===0?.973:.747;
    const s=k===3?.091:k===0?.007:.035;
    if(k===0||k===3)return [s*sin(t*2.033)*t,t*h,.45*s*t*t];
    // The oldest part of a deciduous trunk bears a slight crook at the
    // first fork. Evaluate the same line under each lateral attachment.
    const crook=sin(6.19*t)*Math.min(1,Math.max(0,3.82*t));
    return [s*sin(2.033*t)*t+.017*crook,t*h,.45*s*t*t+.012*sin(8.4*t)];
 }
 // Measure the axis and thickness on the two rings that actually
 // enclose this crotch. A curved trunk's theoretical centreline can be
 // outside the wood at the upper forks.
 function section(t,ts,radii){
    let i=1;
    while(t>ts[i]&&i<ts.length-1)i++;
    const from=trunk(ts[i-1]),to=trunk(ts[i]),f=(t-ts[i-1])/(ts[i]-ts[i-1]);
    return {point:lerp(from,to,f),axis:unit(sub(to,from)),radius:mix(radii[i-1],radii[i],f)};
 }
 // Stitch two seam-duplicated rings. There are more sides at a swollen
 // branch base than at its tapered tip. Keep all edges monotonic in U.
 function join(start,a,b){
    const end=start+a+1;
    let i=0,j=0;
    while(i<a||j<b){
       if((i+1)*b<=(j+1)*a){face(start+i,start+i+1,end+j);i++}
       else{face(start+i,end+j+1,end+j);j++}
    }
 }
 function bough(body,heel,fork,tip,end,size,lift){
    const {point:p,axis:up,radius:r}=body;
    const d=unit(sub(heel,p)),across=unit(cross(d,up)),out=cross(up,across);
    const extent=Math.hypot(...sub(heel,p));
    const thickness=Math.min(size,.713*r);
    const lip=Math.min(.817*extent,(r+.611*thickness)/Math.max(.567,W.dot(d,out)));
    const collar=ray(p,d,lip);
    const sides=!lite&&lift<.215?[8,6,5,4,3,3]:lift<.51?[7,5,4,4,3,3]:
       lift<.729?[6,5,4,3,3,3]:[5,4,3,3,3];
    const short=sides.length===5;
    const path=short?[p,heel,fork,tip,end]:[p,collar,heel,fork,tip,end];
    const widths=short?[0,.98,.79,.47,.23]:[0,1.267,1.,.829,.454,.197];
    let frame=up,distance=0,last;
    for(let j=0;j<sides.length;j++){
       const at=path[j],n=sides[j],first=m.count();
       if(j)distance+=Math.hypot(...sub(at,path[j-1]));
       const axis=j?unit(sub(path[Math.min(j+1,path.length-1)],path[j-1])):out;
       const tangent=unit(cross(axis,frame));
       frame=cross(tangent,axis);
       for(let i=0;i<=n;i++){
          const a=TAU*i/n,c=cos(a),s=sin(a);
          // Wrap a saddle around the bole instead of leaving a flat
          // end exposed behind it. The lower rib runs farther down.
          let pos,normal,light;
          if(!j){
             const arc=s*Math.min(1.096,1.91*thickness/r);
             const height=thickness*(2.306*c-.317+.161*sin(2*a));
             const side=ray(out.map(v=>v*cos(arc)),across,sin(arc));
             pos=ray(ray(p,up,height),side,r*(.471-.124*lift-.231*sin(PI*lift)));
             normal=unit(ray(side,up,.32*c));
             light=.736-.191*c;
          }else{
             const grain=1.+.069*sin(3*a+.719*lift)+.049*cos(2*a+.061);
             const radius=thickness*widths[j]*grain;
             const ring=ray(frame.map(v=>v*c),tangent,s);
             pos=ray(at,ring,radius);
             normal=unit(ray(ring,axis,j===1?.389:.081));
             light=(j===1?.902-.117*c:1.01)+.716*(grain-1);
          }
          vertex(pos,normal,[i/n,distance,-1,light]);
       }
       if(j)join(last,sides[j-1],n);
       last=first;
    }
 }
 // A spruce limb starts under the fissured bark and emerges from
 // a downward-pointing swelling. The narrow end still lands at the
 // surveyed fork so the outer twigs and all their needles stay put.
 function knot(body,bend,fork,age){
    const {point:start,axis:up,radius:r}=body;
    const direction=unit(sub(bend,start));
    const across=unit(cross(direction,up)),out=cross(up,across);
    const width=Math.min(.517*r,.00183+.00437*age);
    const lip=Math.min(.781*Math.hypot(...sub(start,bend)),
                       (r+.93*width)/Math.max(.613,W.dot(out,direction)));
    const path=[start,ray(start,direction,lip),bend,fork];
    const sides=lite?[5,4,3,3]:age>.49?[7,6,4,3]:[5,4,3,3];
    const radii=[0,1.158,.697,.264];
    let frame=up,last=0,distance=0;
    for(let j=0;j<4;j++){
       const a=path[j],n=sides[j],first=m.count();
       if(j)distance+=Math.hypot(...sub(a,path[j-1]));
       const d=j?unit(sub(path[Math.min(3,j+1)],path[j-1])):out;
       const side=unit(cross(d,frame));
       frame=cross(side,d);
       for(let i=0;i<=n;i++){
          const theta=i*TAU/n,s=sin(theta),c=cos(theta);
          let p,N,light;
          if(!j){
             const arc=s*(1.899*width/r);
             const root=ray(out.map(v=>v*cos(arc)),across,sin(arc));
             p=ray(ray(a,up,(2.174*c-.525)*width),root,.55*r);
             N=unit(ray(root,up,.31*c));
             light=.593-.123*c;
          }else{
             const ring=ray(frame.map(x=>x*c),side,s);
             const ridge=1.+.059*sin(theta*2.+7.33*age)+.04*sin(theta*3.);
             const weight=j===1?1.-.189*c:1.;
             p=ray(a,ring,radii[j]*width*weight*ridge);
             N=unit(ray(ring,d,j===1?.367:.061));
             light=(j===1?.843-.112*c:1.048)*ridge;
          }
          vertex(p,N,[i/n,1.37*distance,-1,light]);
       }
       if(j)join(last,sides[j-1],n);
       last=first;
    }
 }
 // The slighter alternating fork curves under load. Keep the low
 // profile on a single taper. Both meet their shoots in the same place.
 function twig(p,q){
    const d=unit(sub(q,p)),u=unit(cross(d,[0,1,0])),v=cross(d,u);
    if(!lite){
       const phase=11.7*p[0]-38.95*p[1]+17.17*p[2];
       const len=Math.hypot(...sub(q,p));
       const bend=ray(lerp(p,q,.52+.107*sin(phase)),u,.088*len*cos(phase*.63));
       bend[1]-=len*(.037+.047*sin(phase*1.89));
       const girth=.00476+.000647*sin(phase);
       tube([p,bend,q],[girth,.626*girth,.00137],wood,3);
       return;
    }
    const start=m.count();
    for(let j=0;j<3;j++){
       const a=TAU*j/3,h=ray(u.map(x=>x*cos(a)),v,sin(a));
       vertex(ray(p,h,.0049),unit(ray(h,d,.061)),wood);
    }
    vertex(q,d,wood);
    for(let j=0;j<3;j++)face(start+j,start+(j+1)%3,start+3);
 }
 const arm=(p,a,len,h)=>[p[0]+len*sin(a),p[1]+h,p[2]+len*cos(a)];
 const common=(start,end,width,mat,light)=>{
   spray(start,end,width,r(-.86,.92),mat,light,.84);
   spray(start,end,width*.914,r(1.121,2.359),mat<4?(mat+1)%4:mat,light*.871,.76);
 };
 if(k===0){
    // Branches gather in irregular annual whorls. Older members sag
    // beneath the weight of the side shoots. Only the leader and new
    // tips lift. Retain open sections of trunk below the oldest limbs.
    const ts=[-.083,-.006,.031,.114,.232,.367,.568,.71,.891,1];
    const girth=[.0238,.0243,.019,.0141,.0128,.0104,.00831,.00571,.00291,.00097];
    bole(ts,girth,lite?9:13);
    near.scars(t=>section(t,ts,girth));
    const n=lite?26:43,whorls=lite?8:11;
    const tiers=Array.from({length:whorls},(_,i)=>({
       at:.226+.683*(i/(whorls-1))**.929+r(-.012,.009),
       heading:i*2.399+r(-.31,.31),reach:r(.83,1.1),sun:r(.923,1.071)
    }));
    for(let j=0;j<n;j++){
       const row=Math.floor(j*whorls/n),tier=tiers[row];
       const members=Math.ceil((row+1)*n/whorls)-Math.ceil(row*n/whorls);
       const t=tier.at+r(-.019,.022);
       const a=tier.heading+j*TAU/members+r(-.249,.212);
       const age=1-t,spread=(.017+.283*age)*tier.reach*r(.813,1.158);
       const body=section(t,ts,girth);
       const start=body.point,sag=spread*r(.12,.316)*(.353+.913*age);
       const v=arm(start,a,.48*spread,-sag+spread*.059);
       const tip=arm(v,a+r(-.243,.193),.593*spread,.008+spread*r(.039,.228));
       // A flared branch collar carries the weight into the trunk.
       // The branch curves down past it before lifting at the new tip.
       const bend=lerp(start,v,.347);
       bend[1]-=.118*sag;
       knot(body,bend,v,age);
       const br=.247*age+.045,light=(.877+t*.383)*tier.sun;
       spray(start,tip,br*1.218,r(-.41,.43),7,light,.452);
       near.needles(start,v,tip,a,spread,light,bend);
       for(const side of [-1,1]){
          const fork=arm(v,a+side*r(.552,1.199),spread*r(.39,.631),br*r(-.361,.133));
          near.sideStem(v,fork,side,age,light);
          spray(v,fork,br*1.092,side*r(.36,1.19),7,light*r(.896,1.11),.481);
       }
    }
    for(let i=0;i<5;i++){
       const start=trunk(.866+i*.023);
       const tip=arm(trunk(.986),i*2.399,.041-.008*i,.018+i*.0086);
       spray(start,tip,.094-.016*i,PI*i/5,7,1.184,.743);
    }
 }else if(k===3){
    // A bulbous root flare, long narrow stem and overlapping old leaf bases.
    bole([-.139,-.031,.025,.091,.172,.317,.516,.723,.82,.902,.972,1],
       [.042,.039,.034,.023,.0174,.0152,.0131,.0127,.0133,.016,.023,.013],lite?8:12);
    for(let j=0;j<9;j++){
       const a=j*2.399;
       tube([trunk(.153),arm(trunk(.071),a,.017,.003),arm(trunk(-.05),a,.047,.0)],
         [.007,.011,.012],wood,4);
    }
    // Old boot bases spiral up into the living crown. Tuck their
    // points between the ribs instead of ending in a bare tube.
    const n=lite?14:19;
    for(let j=0;j<(lite?9:16);j++){
       const age=j/16,a=j*2.39996+.74,root=trunk(.957+.039*age);
       const bottom=arm(root,a,.018,-.027),tip=arm(root,a,.032+r(.0,.011),r(.002,.019));
       const c=arm(root,a+.634,.026,.012),d=arm(root,a-.634,.026,.012);
       m.tri(bottom,d,tip,wood);m.tri(bottom,tip,c,wood);
       m.tri(d,c,tip,wood);
    }
    for(let i=0;i<n;i++){
       const rand=W.random(42189+i*27971);
       const f=(a,b)=>mix(a,b,rand());
       const a=2.39996*i+f(-.205,.201),age=i/(n-1);
       const len=(.134+.296*sin(age*2.613))*f(.862,1.084);
       const lift=f(.105,.159)*(.81+.244*age);
       const drop=.309-.517*age+f(-.056,.043);
       const curl=f(-.257,.266),socket=trunk(.999-.033*age);
       const rib=t=>arm(socket,a+curl*t*t,len*t,
           4.*lift*t*(1.-t)+drop*t-.094*age*t*t*t);
       const segments=lite?6:9;
       const points=W.span(segments,rib);
       tube(points,t=>.0086*(1.-t)**1.52+.00084,wood,4);
       const joint=t=>{
          const p=W.clamp(t,0,1)*segments,j=Math.min(segments-1,Math.floor(p));
          return lerp(points[j],points[j+1],p-j);
       };
       const rows=Math.round((lite?12:22)*(.605+1.054*len));
       const twist=f(.833,1.296),tone=f(.874,1.237);
       const damage=Math.max(0,age-.387)*.172;
       const close=W.random(317821+i*7261);
       const vary=(a,b)=>mix(a,b,close());
       for(let j=0;j<rows;j++)for(const sign of [-1,1]){
          const t=.084+.896*(j+(sign>0?.691:.19)+f(-.14,.14))/rows;
          const p=joint(t);
          const half=f(.338,.516)/rows;
          const u=joint(t-half),v=joint(t+half);
          const along=unit(sub(v,u));
          const side=a+curl*t*t+sign*(twist-.262*t+.097*sin(j*.677)+f(-.077,.081));
          const span=(.018+.082*sin(PI*t)**.747)*f(.83,1.197)*(rand()<damage?f(.21,.69):1);
          const inclination=f(-.122,.147)+.154*sin(4.49*t)-.213*age;
          const droop=span*f(.417,.973)*(1.+.431*age);
          const q=arm(p,side,span*.565,inclination*span-.146*droop);
          const tip=arm(p,side+sign*f(-.176,.067),span,inclination*span*1.5-droop);
          const normal=unit(cross(sub(q,p),along));
          const upper=normal[1]<0?normal.map(v=>-v):normal;
          const roll=f(-.65,.65);
          const n0=unit(ray(upper,along,roll));
          const n1=unit(ray(ray(upper,along,-.31*roll),sub(tip,q),4.13));
          const n2=unit(ray(ray(upper,along,-.883*roll),[sin(side),0,cos(side)],1.086));
          const note=tone*f(.811,1.176);
          // Use the fractional part of the blade code for age. Across-
          // blade and along-blade coordinates remain continuous at the fold.
          const tag=-2-.927*age,width=.33*Math.hypot(...sub(u,v));
          const l=vertex(u,n0,[0,0,tag,note*.638]);
          vertex(v,n0,[1,0,tag,note*.735]);
          vertex(ray(q,along,-width),n1,[0,.496,tag,note*.913]);
          vertex(ray(q,along,width),n1,[1,.496,tag,note]);
          vertex(tip,n2,[.5,1,tag,note*.852]);
          face(l,l+1,l+2);face(l+2,l+1,l+3);face(l+2,l+3,l+4);

          // Near the eye each of these bundles separates into its own
          // curved blades. Interpolate along the real rib segments so
          // each pair of basal vertices physically straddles the wood.
          const divisions=lite?2:3,steps=lite?3:4;
          for(let s=0;s<divisions;s++){
             const index=(s+.5)/divisions-.5;
             const center=t+2*half*index;
             const length=vary(.855,1.136)*(close()<damage?vary(.49,.816):1);
             const heading=side+.186*index*sign+vary(-.067,.074);
             const root=joint(center);
             const roll=inclination+vary(-.116,.133);
             const gravity=droop*vary(.861,1.196);
             const bend=vary(-.222,.171);
             const edge=half/divisions*vary(.716,.991);
             const baseA=joint(center-edge),baseB=joint(center+edge);
             const size=.53*Math.hypot(...sub(baseA,baseB));
             const phase=vary(-1.1,1.1);
             const bulb=span*length;
             const point=t=>arm(root,heading+bend*t*t,
                 bulb*t*(1.-.12*t**3),
                 1.24*roll*bulb*t-gravity*length*(.217*t+.781*t*t*t));
             const value=note*vary(.801,1.214);
             const id=near.count();
             for(let row=0;row<=steps;row++){
                const d=row/steps;
                const p=point(d);
                const flow=unit(sub(point(d+.005),point(d-.005)));
                const frame=unit(cross(flow,along));
                const normal=frame[1]<0?frame.map(q=>-q):frame;
                const width=unit(cross(normal,flow)).map(q=>q*(frame[1]<0?-1:1));
                const turn=sin(phase+.811*d)*(.118+.717*d);
                const across=ray(width.map(q=>q*cos(turn)),normal,sin(turn));
                const n=ray(normal.map(q=>q*cos(turn)),width,-sin(turn));
                const radius=size*(1.-.276*d-.513*d*d);
                const a=near.count();
                const h=value*(.661+.482*d-.216*d*d);
                for(let side=-1;side<=1;side+=2){
                   const pos=row===0?side>0?baseB:baseA:ray(p,across,side*radius);
                   near.vertex(pos,unit(ray(n,across,.291*side)),[.5+.5*side,d,tag-6,h*(1.+side*.036)]);
                }
                if(a>id){
                   near.face(a-2,a-1,a);
                   near.face(a,a-1,a+1);
                }
             }
          }
       }
    }
 }else{
    const shrub=k===4,cherry=k===2;
    const levels=[-.161,0,.062,.182,.43,.731,.861,1],radii=[.043,.041,.031,.022,.019,.011,.00836,.004];
    bole(levels,radii,lite?8:12);
    for(let j=0;j<6;j++){
       const a=TAU*j/6+r(-.19,.19);
       tube([trunk(r(.086,.137)),arm(trunk(.046),a,.029,-.003),arm(trunk(0),a+.166,r(.07,.119),-.038)],[.011,.015,.003],wood,4);
    }
    const limbs=lite?8:11;
    for(let i=0;i<limbs;i++){
       const a=i*2.397+r(-.216,.219);
       const lift=i/(limbs-1);
       const rise=shrub?.114:cherry?.353:.382;
       const t=rise+(.956-rise)*lift+(.009+.013*(1.-lift))*sin(i*5.79+.93*k);
       const l=.096+(1.-lift)*r(.123,.239)+(cherry?.061:.029)*sin(lift*PI);
       const body=section(t,levels,radii),p=body.point;
       const curve=r(-.432,.432);
       const q=arm(p,a+curve,l*.41,r(.054,.123));
       const next=arm(q,a-curve*.74,l*.463,r(.081,cherry?.139:.175));
       const end=arm(next,a+curve*.93,l*.183,r(.01,.082));
       const thick=(1.-lift*.391)*(shrub?.023:.014);
       // The collar swells around the crotch, then the bough narrows
       // below its younger forks. Let the older, heavier limbs droop.
       const heel=lerp(p,q,.447);
       const weight=(1.-lift)*(.73+.27*sin(1.317*a+.6));
       heel[1]+= .011-.043*weight;
       heel[0]+=curve*.026;
       heel[2]-=.009*cos(3.48*a);
       const girth=thick*(.92+.137*cos(i*3.161+k));
       bough(body,heel,q,next,end,girth,lift);
       const parts=lite?4:6;
       for(let j=0;j<parts;j++){
          const v=j/(parts-1);
          const b=v<.72?lerp(q,next,v/.72):lerp(next,end,(v-.72)/.28);
          const delta=j%2===1?1:-1;
          const heading=a+delta*r(.68,1.38);
          const u=arm(b,heading,r(.068,.136),r(.02,.107));
          const tip=arm(u,heading-delta*.31,r(.03,.085),r(.084,cherry?.121:.144));
          if(j%2)twig(b,u);
          else rod(b,u,.0046,wood,3,.0017);
          const w=r(.195,.343);
          const tile=k===2?6:(i+3*j)%4;
          const light=.862+.291*lift+r(-.154,.114);
          near.fork(u,tip,heading,light,delta);
          crownTips.fork(u,tip,heading,light,delta);
          // Let light through between whorls. The overhanging fans
          // below the first crotch are older and turn downward.
          common(b,tip,w*(.833+.272*lift),tile,light);
          if(!lite||j===1){
             const lateral=arm(u,heading+delta*.913,r(.07,.134),r(-.087,.069));
             spray(u,lateral,w,r(-.73,.66),tile,light*.918,.59);
          }
       }
    }
 }
 return m.finish({near:near?.finish(),tips:crownTips?.finish(),fluting:k<3?fluting(k,lite,trunk):null});
}
// Six roots widen at the foot of the trunk and taper into the slope.
// One small template per species. The instanced height profile follows
// four actual soil contacts on each root only within walking distance.
function fluting(k,lite,trunk){
 const m=W.craft(),pine=k===0,route=[];
 const r=W.random(438107+k*235);
 const n=lite?5:7;
 for(let i=0;i<6;i++){
    const heading=i*TAU/6+.057+.48*r();
    const hook=(r()-.5)*.941;
    const length=(pine?.097:.128)*(.666+.647*r());
    const lift=(pine?.111:.130)*(.69+.321*r());
    const broad=(pine?.0097:.0132)*(.639+.502*r());
    let last=null,dist=0;
    const sink=.3+.71*r();
    const steps=[[0,lift,.21],[.211,.012*sink,1.133],[.477,.0014*sink,.769],[.741,-.0041*(1.41-sink),.476],[1.,-.034,.187]];
    for(let j=0;j<steps.length;j++){
       const [t,h,w]=steps[j];
       const turn=heading+hook*(t*t+.196*sin(t*8.141)),dir=[sin(turn),0,cos(turn)];
       const c=j?[dir[0]*length*t,h,dir[2]*length*t]:trunk(h/(pine?.973:.747));
       if(j){route.push(c[0],c[2]);dist+=Math.hypot(...sub(c,last))}
       last=c;
       const tangent=turn+hook*.664*t*t;
       const out=[sin(tangent),0,cos(tangent)],across=[cos(tangent),0,-sin(tangent)];
       const skew=j===0?1.1:j===1?.94:j===2?.477:.257;
       const code=-12-(j?4*i+j-1:31)/32;
       const start=m.count();
       for(let b=0;b<=n;b++){
          const a=b*TAU/n,cx=sin(a),up=cos(a);
          const radius=broad*w*(1.+.069*sin(2*a+.234*i)+.127*up);
          const side=unit(ray(ray([0,up,0],out,up*skew),across,cx));
          const v=ray(c,across,radius*cx);
          v[1]+=radius*(up>0?.92:2.64)*up;
          v[0]+=radius*out[0]*up*skew;v[2]+=radius*out[2]*up*skew;
          const light=.486+.26*up+.114*cx+.127*(1.-t);
          m.vertex(v,side,[b/n,dist,code,light]);
       }
       if(j)m.bridge(start-n-1,start,n+1,false);
    }
 }
 return m.finish({route:new Float32Array(route)});
}
// Support is stored as a fraction of tree height. Do not project a
// pine on a stone shelf through the cap onto the valley floor.
W.rootHeights=(field,path,visible,j,buffer,offset)=>{
 const x=visible[j],z=visible[j+2],y=visible[j+1],h=visible[j+3],seed=visible[j+5];
 const angle=Math.fround(Math.fround(seed*Math.fround(83.131))+Math.fround(z*Math.fround(.347)));
 const width=h*(.811+.332*seed),c=cos(angle)*width,s=sin(angle)*width;
 if(W.surveyPair(field,x,z)[0]<y-.016)return false;
 for(let i=0;i<24;i++){
    const a=path[2*i],b=path[2*i+1];
    const soil=W.surveyPair(field,x+c*a+s*b,z+c*b-s*a)[0];
    let dy=(soil-y)/h;
    // On a steep rise the root tunnels into the slope. Downhill it
    // follows exposed soil until the tip drops below the surface.
    if(i%4)dy=Math.min(dy,buffer[offset+i-1]/32767+.004);
    if(!(dy>-.105&&dy<.147))return false;
    buffer[offset+i]=Math.round(dy*32767);
 }
 return true;
};
// A fixed set of spatial cells for each species avoids scanning the entire
// forest at every orbit event. The original survey points remain unchanged.
function grove(field,far){
 const packs=Array.from({length:5},()=>new Map());
 const raw=far.vertices;
 const grasses=W.garden(field,61737),lite=field.n===513;
 // Preserve the forks seen from the Avenue canopy camera on small
 // screens. Share the existing plant positions and distant shadows.
 // Only this tree needs full-sized leaves in the low-detail forest.
 const subject=lite&&W.closeups?.['avenue-canopy']?.center;
 const portrait=new Map();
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
    const pack=subject&&k===1&&raw[j]===subject[0]&&raw[j+2]===subject[2]?portrait:packs[k];
    if(!pack)continue;
    if(!pack.has(key))pack.set(key,{x:gx*96+48,z:gz*96+48,rows:[]});
    pack.get(key).rows.push(j);
    dunes(j);
 }
 const results=[far];
 function collect(pack,k,full=false){
    const count=Array.from(pack.values()).reduce((n,c)=>n+c.rows.length,0);
    if(!count)return;
    const simple=lite&&!full,species=model(k,simple),cells=[];
    const v=new Float32Array(count*6);
    let index=0;
    pack.forEach(({x,z,rows})=>{
       const start=index;
       for(const j of rows)for(let q=0;q<6;q++)v[index++]=raw[j+q];
       cells.push({x,z,start,end:index});
    });
    results.push({key:'grove',layout:[3,3],vertices:v,instances:count,
       indices:species.indices,shape:species.vertices,shapeLayout:species.layout,
       cells,reach:lite?134:201,shoots:species.near,tips:species.tips,
       fluting:species.fluting,simple});
 }
 packs.forEach((pack,k)=>collect(pack,k));
 if(portrait.size)collect(portrait,1,true);
 for(const m of grasses.finish([0,7,838,1772]))results.push({...m,feature:'coast'});
 return results;
}
W.grove=grove;
// Shift the camera test up from the root to the heart of each crown.
// Radii include sway, the widest seed-dependent warp and tilted leaves.
// The outer reach still uses the planted base, as in the vertex program.
W.groveBounds=(kind,fine)=>{
 if(kind===0)return [.461,fine?.634:.682];
 if(kind===3)return [.53,.902];
 return [.633,.987];
};
// Root the younger generation around the existing mature stands.
// Quantise to the same survey as the planted forest and keep all
// registered paths, display gardens, and open courts free of stems.
W.youngTrees=(field,stand)=>{
 const raw=stand.vertices;
 const walk=W.walkMargins(field);
 const clearings=EV.gardens.filter(g=>g.water==null).map(g=>g.position);
 const used=new Uint8Array(1024*1024);
 const cell=(x,z)=>((x+2048)>>2)+1024*((z+1776)>>2);
 for(let j=0;j<raw.length;j+=6)used[cell(raw[j],raw[j+2])]=1;
 const out=new Float32Array(raw.length+6*26000);
 out.set(raw);
 let at=raw.length;
 function publicSpace(x,z,h){
    if(walk(x,z)||W.courtTrees(x,z,h))return true;
    for(const [a,,b] of clearings)if(Math.abs(a-x)<23&&Math.abs(b-z)<23&&(x-a)**2+(z-b)**2<492)return true;
    return false;
 }
 function clear(x,z,h){
    if(publicSpace(x,z,h))return false;
    if(Math.abs(x+120)<86&&z>800||x>803&&x<903&&z>605&&z<741)return false;
    if(x>905&&x<1320&&z>1120||x>1180&&x<1340&&z>97&&z<249)return false;
    if(z<839&&z>591&&Math.abs(x-W.clamp((630-z)*.923,-120,0))<15.2)return false;
    if(x>-101&&x<159&&z>389&&z<675&&Math.abs(z-539+.189*x)<87)return false;
    if(Math.abs(x)<109&&Math.abs(z+70)<96||x>485&&x<766&&z< -806&&z> -1160)return false;
    if(x< -657&&x> -934&&z<91&&z> -218)return false;
    return true;
 }
 for(let j=0;j<raw.length&&at<out.length;j+=6){
    const x=raw[j],y=raw[j+1],z=raw[j+2],h=raw[j+3],kind=raw[j+4];
    if(h<6.4||kind>=3||y<2.9||y>334||z< -1270||z>980||x< -544&&z< -237)continue;
    const rng=W.random(Math.imul((x+2033)*2,387137)^Math.imul((z-1163)*2,246933));
    const cover=.439+.123*sin(.041*x+.01*z)+.176*cos(.057*z+.016*x);
    if(rng()>cover)continue;
    const n=1+(rng()<.36?1:0);
    const angle=TAU*rng();
    for(let k=0;k<n&&at<out.length;k++){
       const r=2.43+.172*h+6.31*rng(),a=angle+1.434*k;
       const u=2*Math.round(.5*(x+sin(a)*r)),v=2*Math.round(.5*(z+cos(a)*r));
       const id=cell(u,v);
       if(used[id])continue;
       const young=rng()<.189,h0=Math.min(h*.77,(young?4.75:2.1)+rng()*3.359);
       const b=field.height(u,v);
       if(b<2.7||b-field.height(u,v,true)<1.12||Math.abs(b-y)>.547*r)continue;
       if(!clear(u,v,h0))continue;
       const ux=field.height(u+2,v)-field.height(u-2,v);
       const vz=field.height(u,v+2)-field.height(u,v-2);
       if(ux*ux+vz*vz>6.76)continue;
       used[id]=1;
       out[at++]=u;out[at++]=b-.344;out[at++]=v;out[at++]=h0;
       out[at++]=young?(kind===0?0:1):4;
       out[at++]=rng();
    }
 }
 // Stands between the old garden edges and the bend in Rainbow
 // River. Keep a long open sightline down the water and a clearing
 // around the small tennis ball, with low shrubs on the near bank.
 function bankSeed(x,z,h,kind,value){
    const id=cell(x,z);
    if(used[id]||x<18||x>218||publicSpace(x,z,h))return;
    if((x-138.2)**2+(z-556.94)**2<(7.24+h*.55)**2)return;
    if(x<27&&z>461&&z<613||Math.abs(z-539+.189*x)<35.6)return;
    const y=field.height(x,z),dry=y-field.height(x,z,true);
    if(dry<1.16+.178*h||y>93||y<13.)return;
    const d=Math.min(h*.31,2.1);
    if(Math.abs(field.height(x+d,z)-field.height(x-d,z))>d||
       Math.abs(field.height(x,z+d)-field.height(x,z-d))>d)return;
    if(at>=out.length)return;
    used[id]=1;
    out[at++]=x;out[at++]=y-.344;out[at++]=z;
    out[at++]=h;out[at++]=kind;out[at++]=value;
 }
 const ribbon=W.random(8461371);
 for(const sign of [-1,1])for(let i=0;i<104;i++){
    const x=19+ribbon()*196,side=38+61*ribbon();
    const z=539-.189*x+sign*side;
    const warm=.52+.26*sin(x*.223-z*.131)+.2*cos(z*.374+.091*x);
    const rich=warm>.692;
    for(let j=0;j<7;j++){
       const az=2.398*j+1.172*ribbon(),r=(2.8+7.*ribbon())*Math.sqrt(j/6);
       const a=2*Math.round(.5*(x+sin(az)*r)),b=2*Math.round(.5*(z+cos(az)*r));
       const sapling=(side>58&&j===0&&ribbon()<.79)||(side>81&&j===1&&ribbon()<.49);
       const kind=sapling?(rich?2:ribbon()<.44?0:1):4;
       const size=sapling?5.71+5.286*ribbon():(1.13+2.07*ribbon())*(.83+.391*warm)*(j<3?1.271:.816);
       bankSeed(a,b,size,kind,ribbon());
    }
 }
 // A broken forest margin at the foot of Mirror Cascade. The steep
 // faces carry lower scrub. Sheltered seams grow a mix of conifers,
 // young broadleaf and a few flowering trees, in loose family groups.
 const stream=W.random(3142551);
 for(let j=0;j<415;j++){
    const cx=772+677*stream(),cz=-208+stream()*(cx>1346?389:154);
    if(Math.abs(cx-1104)<42)continue;
    const warm=.436+.286*sin(.071*cx+.026*cz)+.236*cos(.091*cz-.041*cx);
    const fir=stream()<.721;
    const clump=5+Math.floor(10*stream());
    for(let i=0;i<clump;i++){
       const a=2.4*i+j*.617+stream()*.882,r=Math.sqrt(i)*(3.31+4.92*stream());
       const x=2*Math.round((cx+r*cos(a))*.5),z=2*Math.round((cz+r*sin(a))*.5);
       const id=cell(x,z);
       if(used[id]||Math.abs(x-1104)<36||x<1342&&z> -47||x>944&&x<1277&&z< -119)continue;
       const y=field.height(x,z);
       if(y<65.22||y>237||y<field.height(x,z,true)+1.13)continue;
       const grade=Math.hypot(field.height(x+3,z)-field.height(x-3,z),field.height(x,z+3)-field.height(x,z-3))/6;
       if(grade>1.139||at>=out.length)continue;
       const mature=grade<.871&&i<clump*.563,conifer=fir||grade>.652;
       const kind=mature?(conifer?0:warm>.685?2:1):stream()<.781?4:conifer?0:1;
       const height=(mature?(conifer?13.51:7.29)+11.57*stream():2.37+4.37*stream())*(1.-.14*grade)*(.917+.242*warm);
       if(z>162||publicSpace(x,z,height))continue;
       used[id]=1;
       // Allow for the downhill face without sinking the trunk
       // base into the wet band beside the cascade.
       const root=Math.max(y-.421-.44*grade,field.height(x,z,true)+.805);
       out[at++]=x;out[at++]=root;out[at++]=z;
       out[at++]=height;out[at++]=kind;out[at++]=stream();
    }
 }
 // Mixed-age stands on the two shoulders of Mirror Cascade. An open
 // cleft follows the stream down to the rock bar. Older leaders rise
 // above a broken line of smaller firs at the edge of the blossom grove.
 const timber=W.random(42978183);
 for(const [cx,cz,width,depth,tall,n] of [
    [892,-109,49,24,31,28],[959,-118,48,30,36,27],
    [999,-87,22,25,42,15],[1037,-71,20,21,29,11],
    [1167,-43,26,39,33,18],[1204,-12,30,47,46,19],
    [1221,49,23,24,39,16],[1263,69,26,29,45,15],
    [1319,115,34,45,41,18],[1346,149,27,41,49,21],
    [1334,214,37,46,42,21],[1316,256,35,17,33,12]
 ]){
    for(let i=0;i<n&&at<out.length;i++){
       const a=2.4*i+timber()*1.041,reach=Math.sqrt(i/n);
       const x=2*Math.round(.5*(cx+width*sin(a)*reach));
       const z=2*Math.round(.5*(cz+depth*cos(a)*reach));
       const level=field.height(x,z),age=timber(),kind=timber();
       const h=tall*(.683+.326*age)*(1.-.443*reach*reach);
       if(level<65.24||level>221||level<field.height(x,z,true)+1.074||used[cell(x,z)])continue;
       if(publicSpace(x,z,h)||W.nearLakePath(x,z,13.)||Math.abs(x-1104)<46)continue;
       const slope=Math.hypot(field.height(x+3,z)-field.height(x-3,z),field.height(x,z+3)-field.height(x,z-3))/6;
       if(slope>.973)continue;
       const id=cell(x,z);
       if(h>32&&used[id+1]+used[id-1]+used[id+1024]+used[id-1024]>2)continue;
       used[id]=1;
       const root=Math.max(level-.53-.367*slope,field.height(x,z,true)+.458);
       out[at++]=x;out[at++]=root;out[at++]=z;
       out[at++]=h;out[at++]=0;out[at++]=kind;
    }
 }
 // Stagger the edge of the forest along the drainage folds seen
 // from the estuary. Light gaps and strips of grass separate each
 // small family from the next. Older trees stand above younger ones.
 // The same roots go to distant silhouettes and fully branched trees.
 const folds=W.random(487154);
 const families=[
    [-551,850,48,17,23,14],[-476,806,38,33,34,19],[-455,349,42,28,29,18],
    [-402,351,22,57,32,18],[-362,392,31,18,24,9],[-319,335,31,23,29,14],
    [-161,364,28,53,25,11],[-288,57,27,56,32,15],[-370,98,59,22,30,16],
    [146,411,35,41,26,15],[207,299,47,36,32,17],[275,318,29,48,23,14],
    [233,759,21,24,26,15],[289,815,36,24,22,13],[359,794,49,43,24,15],
    [407,866,58,30,23,18],[432,718,44,31,31,15],[523,647,43,22,24,14],
    [339,-86,33,45,29,14],[394,-39,56,19,25,15],[439,67,31,38,31,19],
    [32,-661,29,43,36,21],[-33,-633,51,22,38,19],[-98,-583,38,15,29,15],
    [-165,-628,55,25,32,15],[-217,-668,37,57,35,22],[142,-693,32,47,31,18],
    [105,-748,22,40,39,14],[-91,-474,34,46,34,18],[-40,-421,36,32,28,21]
 ];
 for(const [cx,cz,w,d,high,n] of families){
    const dir=folds()*3.1416,c=cos(dir),s=sin(dir);
    for(let j=0;j<n&&at<out.length;j++){
       const a=j*2.4+folds(),r=Math.sqrt((j+.27)/n)*(.74+.38*folds());
       const u=w*cos(a)*r,v=d*sin(a)*r;
       const x=2*Math.round(.5*(cx+u*c-v*s)),z=2*Math.round(.5*(cz+u*s+v*c));
       const h=high*(.763+folds()*.263)*(1.-.572*r*r),seed=folds();
       const id=cell(x,z);
       if(used[id]||!clear(x,z,h))continue;
       const y=field.height(x,z);
       if(y<6.5||y<=field.height(x,z,true)+2.81||!Number.isFinite(y))continue;
       const grade=Math.hypot(field.height(x+3,z)-field.height(x-3,z),field.height(x,z+3)-field.height(x,z-3))/6;
       if(grade>.612||h>21&&used[id+1]+used[id-1]+used[id+1024]+used[id-1024]>1)continue;
       used[id]=1;
       out[at++]=x;out[at++]=y-.344;out[at++]=z;
       out[at++]=h;out[at++]=0;out[at++]=seed;
    }
 }
 // Low country. Coppiced trees spring from the same light gaps along
 // the headland. In each grove the tall trunk stands back from the
 // windward edge, with small secondary shoots on its exposed side.
 const coppice=W.random(18735157);
 const belts=[
    [322,831,64,53],[364,769,33,67],[433,742,60,49],[381,696,59,57],
    [516,834,53,37],[484,678,83,51],[273,701,31,43],[541,625,49,34],
    [73,835,35,49],[35,734,81,73],[92,691,57,49],[7,774,29,87],
    [-261,856,73,34],[-346,822,38,58],[-493,866,54,33],
    [-508,739,75,38],[-588,819,62,52],[-686,780,83,63]
 ];
 // Reserve the secondary coastal paths too. They aren't all walking
 // routes. This is a sparse set of the same four-metre planting cells.
 const margins=new Set();
 for(const path of [
    [[341,572],[290,602],[288,655],[336,699],[384,756],[456,806],[520,780],[610,709],[664,660]],
    [[586,526],[607,582],[664,660]],
    [[-529,592],[-611,577],[-699,610],[-759,650],[-811,662]]
 ]){
    for(const [x,z] of W.path(path,19)){
       const index=cell(x,z);
       for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)margins.add(index+i+j*1024);
    }
 }
 for(const [cx,cz,w,d] of belts){
    for(let group=0;group<18;group++){
       const angle=coppice()*TAU,distance=Math.sqrt(coppice());
       const u=cx+w*distance*cos(angle),v=cz+d*distance*sin(angle);
       const rot=coppice()*TAU,c=cos(rot),s=sin(rot);
       const old=10.73+coppice()*10.96,fir=coppice()<(u<0?.19:.36);
       const colour=.048+.733*coppice(),n=3+Math.floor(7*coppice());
       for(let i=0;i<n&&at<out.length;i++){
          const a=2.4*i+coppice(),r=Math.sqrt(i/n);
          const dx=cos(a)*r*17.3,dy=sin(a)*r*8.67;
          const x=2*Math.round(.5*(u+c*dx+s*dy)),z=2*Math.round(.5*(v+c*dy-s*dx));
          const id=cell(x,z);
          const size=old*(1.-.615*r)*(.816+.31*coppice());
          const kind=i===0&&fir?0:i>3&&r>.721&&size<7.7?4:1;
          const seed=colour+.201*coppice();
          if(used[id]||margins.has(id)||z<610||x> -219&&x< -21||!clear(x,z,size))continue;
          if(size>12&&used[id+1]+used[id-1]+used[id+1024]+used[id-1024]>1)continue;
          const ground=field.height(x,z);
          if(ground<5.71||ground<field.height(x,z,true)+2.61)continue;
          const gradient=Math.hypot(field.height(x+4,z)-field.height(x-4,z),field.height(x,z+4)-field.height(x,z-4));
          if(gradient>4.53)continue;
          used[id]=1;
          out[at++]=x;out[at++]=ground-.344;out[at++]=z;
          out[at++]=size;out[at++]=kind;out[at++]=seed;
       }
    }
 }
 return {...stand,vertices:out.subarray(0,at),instances:at/6};
};

W.settleTrees=(field,stand)=>{
 const out=stand.vertices,at=out.length;
 // Placement uses the smooth survey, but the trunk must intersect the
 // triangle drawn under it. A saddle can put that surface metres lower.
 // Settle after seeding so the change never propagates to nearby stands.
 // A pine on a cliff has a separate rock support above this grid.
 for(let j=0;j<at;j+=6){
    const x=out[j],y=out[j+1],z=out[j+2];
    const ground=W.surveyPair(field,x,z)[0];
    const bury=Math.min(.196,.038+.0114*out[j+3]);
    if(y>ground-bury&&y<=field.height(x,z)+.002)out[j+1]=ground-bury;
 }
};

// Two bits per planting on the two-metre grid. Only stamp trunks that
// survived the walk and landmark clearances, without moving planted extras.
W.treeRoots=(trees,gardens=[])=>{
 // The upper half stores exact two-bit root strengths at two metres.
 // The lower half stores crown interception at three heights and
 // a wider litter footprint. Unlike the terrain map it also includes
 // cliff and bank trees, which are planted between grid vertices.
 const pixels=new Uint8Array(512*1024*4);
 const start=512*512*4;
 for(const vertices of [trees,...gardens])for(let i=0;i<vertices.length;i+=6){
    const x=(vertices[i]+2048)*.5,z=(vertices[i+2]+1776)*.5;
    if(x<0||x>2047||z<0||z>2047)continue;
    const h=vertices[i+3],kind=vertices[i+4];
    if(Number.isInteger(x)&&Number.isInteger(z)){
       const target=((z>>2)*512+(x>>2))*4+(z&3);
       const strength=h<6.6?1:h<14?2:3;
       pixels[target]|=strength<<(2*(x&3));
    }
    const conifer=kind===0;
    const radius=h*(conifer?.292:kind===3?.321:.398);
    const u=x*.25-.5,v=z*.25-.5;
    const size=.597+radius*.091;
    const area=1/(size*size),r=size*1.473;
    const shade=Math.min(1.,radius*.242)*(kind===3?.59:.946);
    const peak=h*(conifer?.564:kind===3?.861:.648);
    const low=W.clamp((11.-peak)/6.4,.0,1.);
    const tall=W.clamp((peak-11.)/6.7,.0,1.);
    const mid=1.-low-tall;
    const x0=Math.max(0,Math.ceil(u-r)),x1=Math.min(511,Math.floor(u+r));
    const y0=Math.max(0,Math.ceil(v-r)),y1=Math.min(511,Math.floor(v+r));
    for(let b=y0;b<=y1;b++){
       const dy=(b-v)*(b-v);
       for(let a=x0;a<=x1;a++){
          const d=((a-u)*(a-u)+dy)*area;
          if(d>2.164)continue;
          const weight=Math.max(0,1.-d*.468),core=Math.max(0,1.-.813*d);
          const gain=shade*core*core;
          const off=start+4*(b*512+a);
          // Accumulate projected cover front to back, including gaps.
          pixels[off]+=Math.round((255-pixels[off])*low*gain);
          pixels[off+1]+=Math.round((255-pixels[off+1])*mid*gain);
          pixels[off+2]+=Math.round((255-pixels[off+2])*tall*gain);
          pixels[off+3]+=Math.round((255-pixels[off+3])*weight*weight*shade);
       }
    }
 }
 return {pixels,width:512,height:1024};
};

// Wind travels (+.806,-.592) across the horizontal plane. Channel it
// through gaps in the relief and attenuate it behind trees. Use a
// single shared field for close branches, distant crowns, ground cover
// and falling leaves. No camera-dependent or per-frame simulation.
W.windGrid=(relief,roots)=>{
 const {pixels:h,width:n}=relief;
 const forest=roots.pixels,step=512/n,start=4*512*512;
 const pixels=new Uint8Array(4*n*n);
 const {min,max,round}=Math;
 const along=(i,j)=>4*(n*min(n-1,max(0,j))+min(n-1,max(0,i)));
 const shade=(i,j)=>{
    let sum=0;
    for(let y=0;y<step;y++)for(let x=0;x<step;x++){
       const p=start+4*((j*step+y)*512+i*step+x);
       sum+=.39*forest[p]+.791*forest[p+1]+forest[p+2]+.134*forest[p+3];
    }
    return min(1.,sum/(255*step*step));
 };
 const ridge=round(10/step),rise=round(7/step),edge=round(5/step);
 const cover=new Float32Array(n*n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)cover[j*n+i]=shade(i,j);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const p=4*(j*n+i),ground=h[p];
    // Sample a short windbreak, then a longer, upwind ridge. The two
    // sides measure the local turn toward the lower shoulder.
    const lip=along(i-2,j+1),mid=along(i-edge,j+round(.73*edge));
    const back=along(i-ridge,j+rise);
    const left=along(i-2*edge,j-1),right=along(i-1,j+2*edge);
    const slope=(ground-h[back])*.027+(ground-h[mid])*.036;
    const gradient=max(-1,min(1,slope));
    const shelter=min(1,.52*cover[lip/4]+.204*cover[mid/4]+.276*cover[p/4]);
    const lateral=(h[left]-h[right])*.028+.56*(cover[left/4]-cover[right/4]);
    const terrain=.984+gradient*(gradient>0?.269:.483);
    pixels[p]=round(terrain*192);
    pixels[p+1]=128+round(126*max(-1,min(1,lateral)));
    pixels[p+2]=ground;
    pixels[p+3]=round(255*shelter);
 }
 return {pixels,width:n,height:n};
};

// Alpha-tested sprays carry foliage value, wood coverage and blossom
// coverage. Directions come from each limb, independent of the viewer.
const vertex=`layout(location=0) in vec3 base;
layout(location=1) in vec3 tree;
layout(location=2) in vec3 pos;
layout(location=3) in vec3 normal;
layout(location=4) in vec4 sampleInfo;
layout(location=5) in vec4 pivot;
layout(location=6) in vec4 soil0;
layout(location=7) in vec4 soil1;
layout(location=8) in vec4 soil2;
layout(location=9) in vec4 soil3;
layout(location=10) in vec4 soil4;
layout(location=11) in vec4 soil5;
uniform float forestRadius,brushRadius;
out vec3 world;
out vec3 tint;
out vec3 axis;
out vec2 leaf;
out vec2 tremor;
out vec4 info;
flat out vec4 amount;
${W.treeColour}
${W.wind}
void main(){
 tremor=vec2(0.);
 int k=int(tree.y),tile=int(sampleInfo.z);
 bool foot=tile==-12;
 if(foot)tile=-1;
 bool splinter=tile==-10;
 bool scar=tile==-9||splinter;
 if(scar)tile=-1;
 bool bud=tile<=-13;
 if(bud)tile+=10;
 float r=tree.z,phi=r*83.131+base.z*.347;
 mat2 rotation=mat2(cos(phi),-sin(phi),sin(phi),cos(phi));
 bool comb=tile==-7&&pivot.w>1.;
 bool cone=tile==-11&&pivot.w>1.;
 bool hinged=comb||cone||(tile<=-3&&tile>=-5&&pivot.w>1.);
 vec3 p=(comb||cone)?pivot.xyz/60000.+vec3(0.,.5,0.):hinged?pivot.xyz/16384.:pos;
 vec3 blade=pos-p;
 // Attribute six holds surveyed soil at a buttress and a shared
 // branch base for close shoots. No extra stream on distant trees.
 bool twig=(k==1||k==2||k==4)&&tile<=-4&&tile>=-6&&any(notEqual(soil0.xyz,vec3(0.)));
 vec3 socket=soil0.xyz/32767.+vec3(0.,.5,0.);
 vec3 offset=twig?p-socket:vec3(0.);
 if(twig)p=socket;
 vec2 leverArm=p.xz;
 float span=length(p.xz);
 // Warp in the tree's local frame. Branches on one side can lift
 // toward a gap while their shaded neighbors dip below the crown.
 if(k!=3){
    float lean=.86*phi+p.y*4.4;
    vec2 tipLight=vec2(cos(lean),sin(lean));
    float limb=dot(p.xz,tipLight)*smoothstep(.157,.497,p.y);
    float edge=1.-smoothstep(.89,1.162,p.y);
    p.y+=.226*limb*edge;
    p.xz+=.193*limb*tipLight;
    if(twig){
       // Preserve the local lean without curving a straight stem
       // between its rings. This is affine throughout one fork.
       float branch=dot(offset.xz,tipLight)*smoothstep(.157,.497,socket.y);
       offset.y+=.226*branch*edge;
       offset.xz+=.193*branch*tipLight;
    }
 }
 float width=spreadOf(k,r,base);
 p.xz=rotation*p.xz*width;
 if(hinged)blade.xz=rotation*blade.xz*width;
 if(twig)offset.xz=rotation*offset.xz*width;
 if(k==3){
    p.xz+=vec2(cos(phi*.57),sin(phi*.57))*(.186*(r-.5))*smoothstep(.01,.778,p.y);
 }
 p.xz+=vec2(.021*cos(phi),.048*sin(phi*.4))*p.y*p.y;
 axis=normal;axis.xz=rotation*axis.xz;
 if(k!=0&&k!=3){
    // Individual trunks seek different gaps in the canopy. Bend the
    // whole specimen along the same line, down to the join of a twig.
    vec2 dir=vec2(cos(phi*.331),sin(phi*.331));
    float bend=max(.0,p.y);
    float spring=(.125*r-.057)*bend;
    float turn=sin(phi*2.26+bend*6.167);
    vec2 stray=dir*(spring+.026*turn*min(.79,1.85*bend));
    p.xz+=stray;
    axis.y-=dot(axis.xz,dir)*(.125*r-.057+.159*cos(phi*2.26+bend*6.167)*min(.79,1.85*bend));
 }
 float sunlit=sunMask(coords(base),textureLod(surfaceTex,coords(base),1.).b);
 float height=p.y;
 // The bole carries the whole limb. Boughs bend farther from the stem
 // and lag behind the front. Fronds sag when the gust dies away.
 vec2 shift=foot?vec2(0.):leaderShift(base,tree.x,r,k);
 float bend=max(0.,height);
 p.xz+=shift*bend*bend;
 axis.y-=2.*bend*dot(axis.xz,shift);
 if(k==3&&pos.y>.261)span=min(span,length(pos.xz-vec2(.081,.041)*smoothstep(.266,.73,pos.y)));
 if(span>.032&&height>.121){
    float reach=smoothstep(.032,k==3?.44:.368,span);
    vec3 e=base+p*tree.x;
    vec3 air=valleyWind(e,.151+.39*reach);
    float angle=.812*e.x-.571*e.z+.62*e.y;
    float bounce=sin((2.298+.69*r)*clock-angle*.46+.8*air.y);
    float bob=reach*(k==3?.031:k==0?.011:.016);
    p.xz+=bob*(air.xy+vec2(.21,.32)*bounce*air.z);
    p.y+=bob*(.42*bounce*air.z-dot(leverArm,air.xy));
    if(twig){
       // Let the lighter branch follow the woody joint. Rotate the
       // branch, its shading normal and each blade by the same angle
       // before adding flutter around the individual midrib.
       float delay=sin((3.72+.48*r)*clock-angle*1.094+.481*bounce);
       float pressure=.82*air.x-.574*air.y;
       float turn=.076*pressure+.091*delay*air.z+.027*bounce;
       vec3 hinge=normalize(vec3(.592+.23*air.y,.23*delay,.806+.16*air.x));
       turnBlade(offset,axis,hinge,turn);
       if(hinged){
          vec3 spare=vec3(0.);
          turnBlade(blade,spare,hinge,turn);
       }
    }
    if(tile!=-1&&tile!=-6){
       float lever=sampleInfo.y;
       if(abs(tile)==7){
          lever=(lever-.191)/.809;
       }else if(tile>=0&&tile<=6){
          float pivot=tile==2?.316:tile==6?.247:.228;
          lever=(lever-pivot)/(1.-pivot);
       }
       float frequency=4.961+.983*r+.923*sin(phi);
       float wave=sin(frequency*clock-angle*1.46+.81*bounce);
       if(tile>=0||tile==-7){
          tremor=vec2(wave,sin(6.231*clock+phi-1.721*angle+.512*bounce))*air.z;
       }
       if(cone){
          // A weighted pendulum below the joint, with a weaker return
          // across the breeze. Rotate the normals with the scales.
          float swing=.913*air.x-.536*air.y;
          float drag=.091*swing+.039*air.z*sin(4.36*clock-angle*.302+.91*air.y);
          turnBlade(blade,axis,normalize(vec3(.536,0.,.913)),drag);
          turnBlade(blade,axis,normalize(vec3(.913,0.,-.536)),.037*air.z*bounce);
       }else if(hinged){
          // Wind pressure lifts a blade and turns it about the joint.
          // Use one rotation across the entire leaf. A short needle
          // is much stiffer than the broad leaf above the same path.
          float az=pivot.w-1024.;
          float tier=comb?floor(az/2048.):0.;
          bool broad=tile==-5||tile==-4;
          float level=broad?floor(az/1024.):0.;
          float pitch=(level-15.)*.085;
          float bearing=(comb?(az-2048.*tier)*.003069460397:
                         broad?(az-level*1024.)*.00614192171:az/4500.)-3.14159265;
          vec2 spoke=rotation*vec2(sin(bearing),cos(bearing));
          float weight=comb?smoothstep(.31,3.14,tier*tree.x/108.):0.;
          if(comb)wave=sin((frequency-2.627*weight)*clock-angle*1.46+.81*bounce);
          float eddy=sin((8.117-3.483*weight)*clock-2.271*angle+3.136*bearing+.74*air.y);
          float load=dot(air.xy,spoke);
          float roll=(.134+.866*air.z)*(.72*wave+.321*eddy)-.374*load;
          float swing=roll*(comb?mix(.169,.047,weight):tile==-3?.121:tile==-4?.344:k==4?.237:.302);
          float torsion=.321*eddy+.351*dot(vec2(-spoke.y,spoke.x),air.xy);
          vec3 hinge=normalize(vec3(spoke.y+torsion*spoke.x,.213*wave,-spoke.x+torsion*spoke.y));
          if(broad){
             // The wind reaches the blade after its petiole. During a
             // gust, turn the surface along its midrib first. The paired
             // rotation at the stem carries the midrib and both edges.
             float crosswind=dot(air.xy,vec2(spoke.y,-spoke.x));
             float drag=sin(pitch);
             float flank=sin(1.87*bearing+pitch*2.33+phi);
             float beat=sin(clock*(7.63+1.265*flank)-angle*2.14+.713*wave);
             float flutter=(.421*beat+.379*eddy+.219*wave)*(.081+.919*air.z);
             float fold=.391*crosswind*(.76+.24*drag)+.364*flutter;
             float lag=sin(frequency*clock-angle*1.46+.81*bounce-.72+.647*drag);
             swing=.734*swing+.071*lag*air.z+.122*load*drag;
             vec3 midrib=normalize(vec3(spoke.x*width*cos(pitch),drag,spoke.y*width*cos(pitch)));
             turnBlade(blade,axis,midrib,fold*(tile==-4?.638:1.));
          }
          turnBlade(blade,axis,hinge,swing);
       }else{
          if(k==3){
             // The tip follows the rachis, then releases in the trough.
             float whorl=clock*3.32-.73*angle+span*7.63-lever*.914;
             wave=.98*sin(whorl)+.42*sin(1.751*whorl+e.z*.91);
             p.y+=.0062*wave*air.z*lever*lever;
          }
          float flutter=lever*lever*(.13+.87*air.z)*wave;
          vec3 twirl=vec3(axis.y,dot(axis.xz,vec2(-.81,.59)),axis.y*-.591);
          p+=.0039*flutter*axis;
          axis+=.36*flutter*twirl;
       }
    }
 }
 if(foot){
    // Root sockets never turn in the wind. The last strip of bark
    // disappears under the surface, even on a descending bank.
    int code=int(fract(-sampleInfo.z)*32.+.5);
    // Code 31 starts inside the original curved trunk. This inner
    // ring follows its lean, without inheriting the swaying crown.
    if(code<24){
       p=pos;
       p.xz=rotation*p.xz*(.811+.332*r);
       int leg=code/4;
       vec4 ys=leg<3?(leg<1?soil0:leg==1?soil1:soil2):(leg==3?soil3:leg==4?soil4:soil5);
       int part=code%4;
       p.y+=ys[part];
       float slope=(ys[min(3,part+1)]-ys[max(0,part-1)])*(part==3?30.:15.);
       vec2 radial=normalize(p.xz+vec2(.000001));
       axis.xz-=radial*axis.y*clamp(slope,-1.21,1.21);
    }
    height=p.y;
    blade=vec3(0.);
 }
 p+=blade+offset;
 world=base+p*tree.x;
 gl_Position=projectPoint(world);
 leaf=sampleInfo.xy;
 if(tile==-7){
    leaf=(vec2(3.,1.)+mix(vec2(.011),vec2(.989),sampleInfo.xy))*.25;
 }else if(tile>=0){
    vec2 uv=vec2(sampleInfo.x,tile==7?sampleInfo.y:1.-sampleInfo.y);
    leaf=(vec2(tile%4,tile/4)+mix(vec2(.011),vec2(.989),uv))*.25;
 }else if(tile==-1&&!splinter)leaf.y*=tree.x;
 tint=treeColour(k,r,base);
 vec3 norm=normalize(vec3(p.x,p.y-(k==0?.548:.62),p.z)+.001);
 float value=dot(norm,sun)*.444+.594;
 float shell=clamp(1.527*length(p.xz)+.53*max(.0,p.y-.457),.07,.878);
 info=vec4(height,sunlit,value,sampleInfo.w*(.623+shell*.601));
 if(tile==-1)info.w=sampleInfo.w;
 if(foot)info.z=pos.y-.25;
 // Put the fade on the same clusters as the distant view.
 float phase=fract(r*19.19+dot(base.xz,vec2(.143,.173)));
 float ratio=distance(eye,base)/forestRadius;
 float nearby=smoothstep(.145,.232,ratio-.021*phase);
 float outer=distance(eye,base)/timberRange(forestRadius,tree.x);
 registerTree(base,tree.x,outer>=.622&&tile> -3);
 float away=tile<=-3?nearby:smoothstep(.624,.887,outer-.113*phase);
 if(scar){
    float damage=fract(-sampleInfo.z);
    float retention=fract(17.85*r+1.36*phase+damage*17.161);
    away=retention<.419?1.:nearby;
 }
 if(foot)away=smoothstep(.089,.143,ratio-.009*phase);
 if(tile==-2)away=max(away,1.-nearby);
 if(bud||cone)away=smoothstep(.088,.115,ratio-.003*phase);
 if(cone){
    float loss=fract(-sampleInfo.z*51.16+13.721*r+phase*2.92);
    if(loss<.217||tree.x<6.42)away=1.;
 }
 if((tile==-5||tile==-4)&&away>0.&&away<1.){
    // The cutout contracts about its petiole. Even a leaf wider than
    // a fingertip on a phone stays whole during a slow approach.
    float grow=1.-away;
    leaf=vec2(.5+(leaf.x-.5)/max(.001,grow),leaf.y/max(.001,sqrt(grow)));
    away=0.;
 }
 if(tile==7&&!shadowMode){
    // Hand over to the denser wood and needles at each actual joint.
    // The projected origin stays pinned to the parent while scaling.
    // A large forest silhouette gives way to rows of small, folded
    // combs as each branch comes within reach. Distance from the axis
    // of the crown also covers looking straight down into its leader.
    float keep=1.;
    if(sampleInfo.z>0.){
       vec3 gap=eye-base;
       gap.y-=clamp(gap.y,.24*tree.x,.932*tree.x);
       float clearance=max(0.,length(gap)-.153*tree.x);
       float nearStem=1.-smoothstep(.034,.139,clearance/forestRadius);
       float newGrowth=smoothstep(.472,.853,fract(sampleInfo.z));
       float retire=forestRadius<158.?.779:.952;
       keep=1.-(retire-.853*retire*newGrowth)*nearStem*(1.-smoothstep(.139,.216,ratio));
    }
    vec2 pin=vec2(.875,(1.+.011+.978*.191)*.25);
    leaf=pin+(leaf-pin)/keep;
 }
 if(tile>=0&&tile<=6&&!shadowMode){
    // Retire entire layers in succession so traced leaves can emerge
    // from the whorls. The normalized pigment is constant on a spray.
    float weight=sampleInfo.w/(.716+.378*sampleInfo.y);
    float row=.5+.5*sin(140.717*weight+6.283*phase);
    // The visitor may be at the top of a fifteen-metre tree. A
    // distance from the root alone can leave a large painted bough
    // across the lens, even among fully resolved individual leaves.
    vec3 gap=eye-base;
    gap.y-=clamp(gap.y,.28*tree.x,.898*tree.x);
    float local=max(0.,length(gap)-.168*tree.x)/forestRadius;
    float view=mix(local,ratio,smoothstep(.072,.178,ratio));
    float retire=1.-smoothstep(.028+.048*row,.067+.044*row,view);
    float trunkGap=smoothstep(.029,.086,view);
    float hold=forestRadius<160.?.243:.037;
    float keep=1.-.966*retire*(1.-(hold+.211*trunkGap)*(1.-smoothstep(.018,.284,row)));
    vec2 offset=vec2(tile%4,tile/4);
    vec2 pivot=vec2(.5,tile==2?.684:tile==6?.753:.772);
    // The sprig recedes toward its hinge across a few metres. Do not
    // dissolve a stationary spray into dots around the closer leaves.
    vec2 pin=(offset+mix(vec2(.011),vec2(.989),pivot))*.25;
    leaf=pin+(leaf-pin)/keep;
 }
 // Use one coverage value for the whole specimen. A branch should
 // never span the screen when orbiting inside its tree's crown.
 if(brushRadius>0.){
    vec3 q=eye-base;
    q.y-=clamp(q.y,tree.x*.296,tree.x*.819);
    float edge=tree.x*.295*smoothstep(0.,1.1,brushRadius)+brushRadius*.49;
    away=max(away,1.-smoothstep(edge*.688,edge*1.22,length(q)));
 }
 float woodKind=splinter?.125:tile==-1?(k==0?.25:k==1?.51:k==2?1.:.722):float(k==2);
 if(tile==-5||tile==-4){
    // Recover a single constant from either side of the same leaf.
    // No screen coordinate or animated position contributes to its age.
    float side=sign(sampleInfo.x-.5);
    float shade=bud?.767+.33*sampleInfo.y+.051*side:.778+.368*sampleInfo.y+.047*side;
    float tone=sampleInfo.w/shade;
    woodKind=float(k==2)+.984*(.5+.5*sin(tone*21.58+phase*11.3));
 }
 amount=vec4(away,float(abs(tile)==7?7:tile==-8?-2:tile),phase,k==3?((tile==-2||tile==-8)?sampleInfo.z:-1.):woodKind);
 if(shadowMode){
    // The matching distant tree is clipped by the same radial test.
    if(!localBranches(base,forestRadius))gl_Position=vec4(2.,2.,2.,1.);
 }else if(away>=1.)gl_Position=vec4(2.,2.,2.,1.);
}`;
const fragment=W.treeCoverage+W.twigMotion+W.bladeLight+`in vec3 world;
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
 vec3 surface=vec3(0.);
 if(amount.y>=0.){
    int tile=int(amount.y);
    vec2 uv=twigUV(leaf,tile);
    vec2 dx=clamp(dFdx(uv)*.75,vec2(-.03),vec2(.03));
    vec2 dy=clamp(dFdy(uv)*.75,vec2(-.03),vec2(.03));
    vec2 q=uv*4.-vec2(tile%4,tile/4);
    if(any(greaterThan(abs(q-.5),vec2(.492))))discard;
    foliage=textureGrad(botanyTex,uv,dx,dy);
    vec3 dp=dFdx(world),dq=dFdy(world);
    vec3 plane=cross(dp,dq);
    if(amount.y!=6.)surface=bladeSlope(foliage.gb/max(.031,foliage.a),dp,dq,dx,dy);
    float open=abs(dot(normalize(plane),normalize(eye-world)));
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
    float d=crownCover(world,amount.z);
    if(amount.y==-2.&&amount.w>-4.)d=1.-d;
    if(clear>d)discard;
 }
 float sh=(.145+.855*info.y)*mix(.251,1.,occlusion(world,.644));
 vec3 n=normalize(axis);
 if(amount.y==-11.){
    // Offset the overlapping scale pattern by half a row. Filter
    // the grooves away when their width drops below a pixel.
    vec2 uv=leaf*vec2(8.,13.);
    vec2 footprint=fwidth(uv);
    float row=floor(uv.y);
    vec2 q=fract(uv+vec2(.5*mod(row,2.)+.14*uv.y,0.))-.5;
    float scale=q.y+.89*q.x*q.x;
    float detail=1.-smoothstep(.24,.932,max(footprint.x,footprint.y));
    float ridge=smoothstep(-.437,.298,scale)*(1.-smoothstep(.284,.446,scale));
    float glint=1.-smoothstep(.014,.126,abs(scale-.248));
    float grain=texture(soilTex,leaf*2.+amount.z).g;
    float age=fract(amount.z*.614+.582*info.z+.763*grain);
    vec3 husk=mix(vec3(.367,.192,.086),vec3(.688,.439,.238),age);
    vec3 edge=normalize(vec3(n.z+.004,0.,-n.x));
    n=normalize(n+detail*(edge*.663*q.x+vec3(0.,.293-ridge*.569,0.)));
    vec3 light=vec3(.649,.689,.747)*(.933+.217*n.y)+warmSun*sh*(.189+1.33*max(0.,dot(n,sun)));
    float value=.849+.43*grain+detail*(.472*ridge+.093*glint-.21);
    vec3 c=husk*light*value*info.w*(.812+.311*leaf.y);
    result=vec4(haze(leafExposure(c),world),1.);return;
 }
 if(amount.y< -5.5){
    // Sun bleaches the exposed shoots, while current growth has a
    // trace of green just beyond its darker branch collar.
    vec2 p=vec2(world.x*.91+world.z*.677,world.y*2.371);
    vec3 grain=texture(soilTex,p).rgb;
    float exposure=smoothstep(.11,.82,info.z);
    float pores=smoothstep(.57,.829,grain.r+.481*grain.g);
    vec3 dry=vec3(.347,.244,.142)+vec3(.107,.083,.042)*pores;
    vec3 twig=mix(dry,vec3(.293,.317,.129),.24*exposure+.33*grain.b);
    float side=.587+.353*exposure+.475*grain.g;
    float wrap=max(.0,.27+.73*dot(n,sun));
    vec3 lit=twig*side*(vec3(.571,.662,.729)+warmSun*sh*(.136+1.122*wrap));
    result=vec4(haze(leafExposure(lit),world),1.);return;
 }
 if(amount.y< -2.5){
    bool bloom=amount.y==-4.,needle=amount.y==-3.;
    vec3 v=normalize(eye-world);
    // The stem and the blade are in the same moving frame. Widths
    // are measured across the blade, independent of its two folds.
    float t=clamp(leaf.y,0.,1.),u=2.*leaf.x-1.;
    float shoulder=clamp((t-.086)*1.094,0.,1.);
    float span=abs(u);
    float hue=fract(amount.w);
    float cherry=step(1.,amount.w);
    float cells=6.18+1.74*cherry+4.293*hue;
    float phase=6.283*(amount.z+hue)+1.7*info.w;
    float arc=sqrt(max(0.,4.*shoulder*(1.-shoulder)));
    float radius=arc*(1.142-.548*shoulder)*(1.-smoothstep(.819,1.026,t));
    radius*=.79+.209*hue+.049*u+.124*(.46-hue)*t;
    float twist=.019*sin(22.14*t+phase+u*2.69)+.034*sin(t*9.31+u*3.7);
    float aa=max(fwidth(u),1.431*fwidth(t));
    float detail=1.-smoothstep(.041,.228,aa);
    float saw=t*cells*1.77+twist*1.66+sign(u)*.197;
    float margin=.5-abs(fract(saw)-.5);
    float teeth=(.068+.073*hue)*(1.-smoothstep(.034,.127,aa))*(margin-.313);
    // Keep the narrow green petiole legible between stem and blade.
    float neck=mix(.023,.048,smoothstep(.002,.083,t));
    float feather=max(neck,radius*(.98+twist+teeth));
    // Rare worn margins. Pin the chip to the same point on the blade
    // as it turns, then smooth it away below the width of a tooth.
    if(!needle&&!bloom){
       float wear=fract(7.419*hue+2.317*amount.z);
       float edge=sign(2.*fract(hue*4.729)-1.)*u;
       float gap=(t-.22-.517*fract(hue*3.639+.812*amount.z))*15.;
       float chip=sqrt(max(0.,1.-gap*gap))*smoothstep(.772,.982,wear);
       feather*=1.-.169*chip*step(.0,edge)*detail;
    }
    float zone=span/feather;
    // A pair of rounded tips and a tiny notch at the heart of each
    // petal. Do not project the deciduous vein pattern on a blossom.
    if(bloom){
       float band=clamp(t-.376*smoothstep(.612,.999,t),0.,1.);
       float cup=max(.0,.993-abs(u)*4.);
       float a=t+(.077+.028*hue)*cup*cup;
       float delta=(a-.67)*3.03;
       float lip=sqrt(max(.0,1.-delta*delta));
       feather=mix(.046+.947*min(1.,band*1.69),.936*lip,smoothstep(.61,.742,t));
       zone=span/max(.003,feather);
    }
    float along=t;
    float blade=clamp(t-.186*span-.081*span*span,0.,1.);
    float veins=cells*blade+.109*sin(14.3*blade+phase)+.13*sign(u)+.083*sin(18.3*t+phase+7.141*span);
    float cost=fwidth(veins);
    vec2 fineUV=vec2(1.126*u+.152*t*t,2.741*t-.332*span)+amount.z;
    vec3 tissue=texture(soilTex,fineUV).rgb;
    // The two slopes of a vein need to rotate with the actual leaf,
    // even as the viewer orbits underneath. Recover the directions of
    // increasing U and V from the deformed surface. The signed area
    // keeps their orientation the same on the back face.
    vec2 sx=dFdx(leaf),sy=dFdy(leaf);
    vec3 dx=dFdx(world),dy=dFdy(world);
    float orientation=sign(sx.x*sy.y-sy.x*sx.y);
    vec3 du=dx*sy.y-dy*sx.y,dv=dy*sx.x-dx*sy.x;
    du*=orientation*inversesqrt(max(1.e-22,dot(du,du)));
    dv*=orientation*inversesqrt(max(1.e-22,dot(dv,dv)));
    if(!needle&&(span>feather||leaf.y>1.))discard;
    float border=smoothstep(.833,.989,zone);
    float side=smoothstep(.007,.132,span);
    float crease=sin(6.28318*veins)*(1.-smoothstep(.17,.65,cost));
    if(!needle){
       float curl=(.073*crease+.121*border+.211*(1.-side))*sign(u);
       float grain=dot(tissue,vec3(.481,.31,.381))-.53;
       n=normalize(n+du*(curl+detail*.318*grain)
         +dv*(.078*crease+.134*detail*(tissue.b-.55)));
    }
    if(dot(n,v)<0.)n=-n;
    float view=dot(n,sun);
    float frontLight=max(0.,view),back=max(0.,-view);
    float scatter=pow(max(0.,dot(-v,sun)),4.);
    float rib=(1.-smoothstep(.004,.024+.29*aa,span))*(1.-smoothstep(.046,.244,aa));
    vec3 c=mix(tint,vec3(.291,.389,.148),bloom?0.:cherry);
    if(needle)c*=mix(vec3(.769,.867,.824),vec3(1.086,1.,.936),t);
    else{
       float speck=.74*tissue.r+.439*tissue.g+.23*tissue.b;
       c*=mix(vec3(.89,.976,.851),vec3(1.21,1.128,.971),t);
       c*=1.+detail*(.972*(speck-.626)+.063*crease);
       c*=mix(vec3(.873,.919,1.067),vec3(1.151,1.089,.849),hue);
       c*=mix(vec3(.908,.967,1.067),vec3(1.114,1.126,.924),info.w*.816);
    }
    vec3 sky=vec3(.574,.691,.788)*(.742+.323*abs(n.y));
    vec3 light=warmSun*(.117+1.291*frontLight+back*(.337+.993*scatter));
    float glint=pow(max(0.,dot(n,normalize(sun+v))),18.);
    float vein=(1.-smoothstep(.012,.057+.182*cost,abs(fract(veins)-.5)))*
          (1.-smoothstep(.12,.57,cost))*side*(1.-smoothstep(.61,.967,zone));
    vec3 lightSide=mix(vec3(.775,.828,.878),vec3(1.167,1.097,1.027),along);
    float fold=.862+.076*span+.113*view;
    if(bloom){
       float stripe=sin(26.*u/(.43+t)+1.22*tissue.b)*detail;
       float pollen=smoothstep(.048,.973,along);
       c=mix(vec3(.729,.273,.142),c,pollen);
       c=mix(c,vec3(1.,.809,.831),(.517+.146*border)*pollen);
       fold=.978+.109*along+.046*view+.056*stripe;
       vein=0.;rib*=.202;
    }
    float transparency=needle?.047:bloom?.11:.086;
    vec3 lit=c*(sky+sh*light)*lightSide*info.w*(fold+.352*rib+.174*vein);
    if(!needle){
       lit+=vec3(.224,.243,.142)*(.219*rib+.113*vein+.114*border*detail);
       lit+=warmSun*(.028+.187*back)*c*(.438+.44*info.w);
    }
    if(!needle&&!bloom){
       // Light passing through a leaf favours its thinner margin. Mask
       // the denser centre rib and secondary veins and keep the shaded
       // underside cool. Grazing wax reflections follow the bent normal.
       float young=clamp(.291+.674*hue+.214*t,.0,1.);
       // Smaller veins fork toward the rim between consecutive ribs.
       // Crossing points collect light. Let sun through the thinner
       // tissue between them and soften the relief with distance.
       float gap=fract(veins)-.5;
       float clearNet=1.-smoothstep(.093,.371,max(cost,aa*6.69));
       float lattice=span*(7.31+2.961*hue)+.43*sin(8.19*t+phase)
          +.331*abs(gap)-.349*gap+.857*tissue.g+.294*tissue.b;
       float fineVein=(1.-smoothstep(.028,.153+.152*cost,abs(fract(lattice)-.5)))
          *clearNet*side*(1.-smoothstep(.688,.973,zone));
       float lightNet=(1.-smoothstep(.061,.449,abs(gap)))*(.29+.711*tissue.r);
       float pores=smoothstep(.604,.817,.58*tissue.b+.77*tissue.r+.063*hue);
       vec3 ochre=vec3(.412,.301,.084)*(sky+.533*light*sh);
       float dry=pores*detail*(.066+.463*border+.149*(1.-young));
       lit=mix(lit,ochre,dry);
       lit+=c*(.088+.101*back)*fineVein*lightNet;
       float transmission=(1.-.619*rib-.411*vein-.073*fineVein)*(.737+.263*zone);
       float clear=smoothstep(.119,.756,info.z);
       float cap=clamp(.217+.793*sh,.0,1.);
       vec3 thin=mix(vec3(.228,.369,.049),vec3(.661,.684,.132),young);
       float through=transmission*(.374+.626*scatter)*(.062+.708*back);
       thin*=vec3(.979,1.058,.921)*(1.+.407*detail*(tissue.b-.495));
       lit+=thin*warmSun*cap*through*(.381+.619*clear);
       lit+=c*vec3(.142,.165,.174)*(.288+.829*clear);
       float wax=pow(max(.0,dot(n,normalize(sun+v))),46.);
       lit+=warmSun*sh*wax*(.037+.115*detail)*(.714+.286*border);
       lit*=1.-.097*side*(1.-smoothstep(.081,.57,along));
    }
    lit+=warmSun*sh*(glint*.146+scatter*transparency);
    result=vec4(haze(leafExposure(lit),world),1.);return;
 }
 if(amount.y< -1.5){
    // A bundle of tapering pinnae is narrow enough for one triangle at
    // distance. Resolve the gaps, waxy ridges and sun damage as it nears.
    bool individual=amount.w< -4.;
    float age=clamp((-amount.w-(individual?8.:2.))/.927,0.,1.);
    float along=leaf.y,edge=2.*leaf.x-1.;
    float across=individual?edge:edge/max(.058,min(1.,(1.-along)*1.986));
    float u=across+.052*sin(5.44*along+3.117*info.w)+.044*along;
    float count=individual?.936:2.83-.791*smoothstep(.54,1.,along);
    float row=.5+u*count*.5;
    float d=abs(fract(row)-.5);
    float aa=max(.003,fwidth(row));
    float resolve=1.-smoothstep(.21,.78,aa);
    float gap=individual?.009:mix(.011,.072+.087*age,smoothstep(.017,.629,along));
    float border=.963-.173*smoothstep(.47,1.,along);
    if(resolve>.041&&(d>.5-gap*resolve||abs(u)>border+.057*(1.-resolve)))discard;
    float glade=sin(row*6.28318)*resolve;
    float vein=(1.-smoothstep(.004,.031+aa,d))*resolve;
    float streak=sin(51.82*row+5.*along)*(1.-smoothstep(.023,.156,aa));
    float oil=texture(soilTex,vec2(world.x*.631+world.z*.419,world.y*1.167)).g;
    float old=smoothstep(.723,1.,age);
    float dry=smoothstep(.664,.928,.447*oil+.51*along+.261*old);
    vec3 gold=mix(vec3(.351,.268,.091),vec3(.572,.367,.115),oil);
    vec3 blade=mix(tint*vec3(.784,.953,.811),gold,old*.68+.29*dry);
    blade*=.753+.313*oil+.083*glade+.053*streak+.518*vein;
    n=normalize(n+glade*vec3(.348,-.17,.211));
    vec3 eyeDir=normalize(eye-world);
    float direct=abs(dot(n,sun));
    float through=pow(max(0.,dot(-eyeDir,sun)),3.973);
    vec3 skylight=vec3(.414,.516,.567)*(.761+.26*abs(n.y));
    vec3 light=warmSun*(.399+direct*1.417+through*.971);
    float glint=pow(abs(dot(n,normalize(sun+eyeDir))),28.);
    vec3 color=blade*(skylight+light*sh)*info.w+warmSun*sh*(glint*.217+.017*through);
    result=vec4(haze(leafExposure(color),world),1.);return;
 }
 if(amount.y<0.){
    if(amount.w==.125){
       vec2 grain=(leaf-.5)*2.;
       float spot=texture(soilTex,leaf*vec2(1.,.693)+amount.z).g;
       float width=length(grain)+.381*(spot-.41);
       float ring=cos(34.*width)*(1.-smoothstep(.09,.42,fwidth(width)));
       vec3 wood=mix(vec3(.237,.143,.097),vec3(.671,.507,.343),smoothstep(.263,.714,spot));
       wood*=info.w*(.87+.113*ring-.29*smoothstep(.743,1.,width));
       vec3 glow=vec3(.624,.711,.826)+warmSun*sh*max(.0,dot(n,sun))*1.327;
       result=vec4(haze(leafExposure(wood*glow),world),1.);return;
    }
    bool trunk=info.w>0.;
    vec2 uv=trunk?leaf*vec2(2.,.117):vec2(world.x+world.z*.477,world.y*.15);
    vec3 groove=texture(wallTex,uv).rgb;
    float fine=groove.r;
    float bark=texture(soilTex,uv*vec2(3.,1.47)+.074*fine).g;
    float root=1.-smoothstep(.021,.187,info.x);
    vec3 c=vec3(.291,.227,.157)*(.489+.731*bark+.348*fine);
    // Strips of raised outer bark and lichen run up the stem. A
    // coarser break in the vertical rhythm distinguishes flowering trees.
    vec2 fibers=uv*vec2(4.754,1.471);
    fibers.x+=.033*sin(2.618*fibers.y+.4*fibers.x)+.073*groove.b;
    vec3 barkNormal=texture(stoneNormalTex,fibers).rgb-.5;
    float fissure=texture(soilTex,fibers*vec2(2.316,.811)+.114*groove.g).r;
    c*=.61+.574*fissure+.241*groove.g;
    c=mix(c,c*vec3(1.12,1.061,.967),max(0.,amount.w));
    n=normalize(n+.391*barkNormal+vec3(n.z,0.,-n.x)*.651*(fissure-.5));
    if(trunk){
       // Vertical fissures, worn ridges and cool damp wood at ground level.
       float crack=smoothstep(.191,.578,.486*bark+.429*groove.b);
       vec3 tangent=vec3(n.z,0.,-n.x);
       n=normalize(n+tangent*(groove.g-.517)*.783);
       c*=info.w*(.727+.564*crack);
       c=mix(c,vec3(.284,.294,.178),.471*smoothstep(.59,.8,fissure*.62+bark*.413));
       c=mix(c,vec3(.163,.193,.087),root*smoothstep(.38,.713,bark)*.74);
    }
    if(amount.w<-.5){
       float lines=world.y*4.742+fine*.391+bark*.207+world.z*.361+world.x*.476;
       lines+=.137*sin(6.71*world.y+.19*world.x)+.123*sin(world.z*3.75+world.x*4.24);
       float band=abs(fract(lines+.197*sin(1.277*world.y+world.x*.832))-.5);
       float scar=(1.-smoothstep(.017,.155,band))*(1.-smoothstep(.16,.83,fwidth(lines)));
       float notch=smoothstep(.47,.63,fissure+.19*groove.r);
       vec3 husk=mix(vec3(.473,.419,.337),vec3(.201,.141,.079),.347*scar+.469*root+.178*fine);
       float tough=smoothstep(.547,.773,info.x);
       c=husk*(.398+.833*fine+.433*bark)*(.84+.267*notch);
       c=mix(c,vec3(.289,.219,.123)*(.67+.7*notch),.747*tough);
       n=normalize(n+vec3(0.,.481*scar*(.5-notch),0.)+.39*barkNormal);
    }
    // Follow the cylinders around their actual circumference. Integer
    // repeats avoid a vertical seam at the back of the tree. The wood
    // under the flared foot extends up into the first fork.
    vec2 st=trunk?vec2(leaf.x*2.,leaf.y*.694):vec2(world.x*.591+world.z*.619,world.y*.528);
    st.x+=.019*sin(3.183*st.y+fissure*.41);
    if(trunk&&amount.w>0.){
       st.y*=.726+.324*amount.z;
       st+=vec2(.029*(bark-.52),.113*(fine-.41))+vec2(1.133,.79)*amount.z;
    }
    vec3 plate=texture(stoneOrmTex,st).rgb;
    vec3 splinter=texture(stoneOrmTex,st*vec2(1.5,1.286)+vec2(.528,.093)).rgb;
    plate=mix(plate,splinter,.213+.273*groove.b);
    float close=1.-smoothstep(31.,131.,distance(eye,world));
    float weight=(amount.w<-.5?.255:trunk?1.:.571)*close;
    vec3 side=normalize(vec3(n.z+.0001,0.,-n.x));
    vec3 etch=side*(plate.g-.5)+vec3(0.,plate.b-.5,0.);
    n=normalize(n+weight*1.269*etch);
    vec3 wood=mix(c,vec3(.37,.319,.263)*(.91+.287*fine),weight*.564);
    float lichen=smoothstep(.584,.801,.436*groove.b+.483*plate.r+.27*bark);
    wood=mix(wood,vec3(.292,.367,.17),root*lichen*.573*weight);
    c=wood*mix(1.,.357+.934*plate.r,weight);
    vec3 sky=vec3(.604,.665,.773);
    if(trunk&&amount.w>0.){
       // Stippled lichen builds on the cooler flank, crossing the
       // vertical fissures. Follow the radial UVs through each fork.
       vec2 local=vec2(leaf.x,leaf.y*.339)+amount.z*1.291;
       float clouds=texture(soilTex,local*vec2(1.,.446)).b;
       float rings=texture(soilTex,local*vec2(1.,2.874)+.17).r;
       float crevice=1.-smoothstep(.209,.686,plate.r);
       float cool=smoothstep(-.639,.796,n.z-.146*n.x);
       float fleck=clamp(.633*clouds+.366*bark+.297*plate.r-.096*crevice,0.,1.);
       float scale=smoothstep(.593,.771,fleck+.171*cool+.034*amount.z);
       vec3 pale=vec3(.419,.391,.356)*(.871+.281*plate.r);
       float young=smoothstep(.426,.831,info.x);
       float sap=amount.w>.89?.399:.193;
       c=mix(c,pale,weight*(.264+.283*amount.z+.256*clouds));
       c*=mix(vec3(.966,1.,.94),vec3(1.141,.936,.879),sap+young*.21);
       if(amount.w>.89){
          // Fine horizontal lenticels on the younger cherry bark.
          float lines=leaf.y*29.7+.446*rings+.379*sin(6.283*leaf.x)+9.71*amount.z;
          float aa=fwidth(lines);
          float flick=(1.-smoothstep(.031,.158+aa,abs(fract(lines)-.5)))*
              (1.-smoothstep(.23,.63,aa))*smoothstep(.377,.574,rings+.064*groove.r);
          c=mix(c,vec3(.736,.586,.408),weight*.57*flick*(.565+.41*young));
       }
       vec3 scales=mix(vec3(.267,.332,.169),vec3(.676,.693,.541),smoothstep(.341,.733,rings+.137*root));
       c=mix(c,scales,weight*scale*(.61-.38*young)*(.766+.19*cool));
       float occlude=1.-.182*crevice-.073*(1.-smoothstep(.144,.562,fissure));
       float wet=clamp(.17+.52*clouds+.15*groove.g+.26*rings,0.,1.);
       c*=mix(1.,(.868+.203*plate.r)*occlude*(.601+.718*wet),weight);
       if(amount.w==.25){
          // Break the long fissures into overlapping bark plates.
          // Follow the cylinder around the trunk and out along each
          // knot. Wrap at whole repeats so the back has no seam.
          vec2 cuts=leaf*vec2(12.,3.17);
          cuts.x+=.163*sin(leaf.y*7.+amount.z*4.87)+.287*(rings-.416);
          cuts.y+=.781*groove.g+.283*fine+.611*sin(6.283*leaf.x+amount.z*15.68);
          cuts.y+=.429*mod(floor(cuts.x),2.);
          vec2 gap=abs(fract(cuts)-.5);
          float ridge=gap.y+.91*gap.x*gap.x;
          float aa=clamp(length(fwidth(cuts)),.018,.46);
          float fall=1.-smoothstep(.093,.512,aa);
          float split=(1.-smoothstep(.017,.043+aa,abs(ridge-.454)))*fall;
          float flake=smoothstep(.28,.49,ridge)*fall;
          float dry=smoothstep(.379,.688,.601*clouds+.347*plate.r+.355*fine);
          vec3 scaleColor=mix(vec3(.238,.149,.094),vec3(.521,.398,.282),dry);
          float shade=.714+.226*plate.r+.206*groove.r+.247*flake-.414*split;
          c=mix(c,scaleColor*shade,weight*(.602+.171*young-.219*scale));
          c*=1.-weight*(.163*split+.116*crevice);
          n=normalize(n+vec3(.0,.142,.0)*flake*weight);
          // Drier grey scales grow across older grain. Tiny rain
          // fissures separate them on the shaded side of the bole.
          vec2 detailUV=vec2(leaf.x*4.,leaf.y*2.071)+amount.z;
          vec3 chip=texture(stoneOrmTex,detailUV+vec2(.119*rings,.047*fine)).rgb;
          vec3 grain=texture(soilTex,detailUV*vec2(1.,1.583)+.013*plate.r).rgb;
          float rubble=clamp(.209*plate.r+.504*chip.r+.494*grain.r+.282*flake,0.,1.);
          float old=smoothstep(.32,.73,rubble);
          vec3 grey=mix(vec3(.217,.178,.151),vec3(.483,.439,.379),old);
          grey*=.657+.39*chip.r+.277*grain.b;
          float coat=smoothstep(.237,.672,.468*grain.g+.549*clouds+.163*cool+.183*root);
          c=mix(c,grey,weight*coat*(.573-.164*young));
          c*=1.+weight*(.242*(chip.r-.546)+.147*(grain.b-.517));
          vec3 fibres=side*(chip.g-.5)+vec3(0.,chip.b-.5,0.);
          n=normalize(n+fibres*weight*.637);
          sky*=mix(vec3(1.),vec3(1.089,1.072,.997),weight);
       }else if(amount.w>.481){
          // Older bark flakes off between fluted ribs. Cross-grain chips
          // bridge neighbouring grooves and turn with the branch at a fork.
          // Keep the horizontal repeats integral around the cylinder.
          vec2 cut=leaf*vec2(3.,.983)+amount.z*2.791;
          cut+=vec2(.161*rings+.093*plate.r+.152*clouds,.293*groove.g+.177*fine+.102*sin(12.566*leaf.x));
          vec3 chip=texture(stoneOrmTex,cut*vec2(1.,1.442)).rgb;
          vec3 grain=texture(soilTex,cut*vec2(1.,2.864)+.032*chip.r).rgb;
          float high=smoothstep(.31,.69,.527*chip.r+.323*plate.r+.209*grain.g);
          float flake=smoothstep(.413,.697,.613*high+.241*groove.b+.303*rings);
          float worn=smoothstep(.284,.721,.542*clouds+.496*grain.r+.215*plate.r);
          float thick=weight*(.816-.467*young)*(amount.w>.89?.486:1.);
          vec3 fresh=mix(vec3(.331,.212,.151),vec3(.497,.395,.281),worn);
          vec3 ashen=mix(vec3(.294,.271,.223),vec3(.583,.549,.476),worn);
          vec3 coat=mix(fresh,ashen,clamp(cool*.431+high*.598,0.,1.));
          coat*=.698+.417*plate.r+.243*chip.r+.174*grain.b;
          c=mix(c,coat,thick*(.382+.293*flake+.089*high));
          float seam=1.-smoothstep(.047,.156,abs(chip.r-.429));
          float dry=smoothstep(.246,.681,.463*grain.b+.515*plate.r+.174*root);
          c*=1.+thick*(.307*(grain.b-.483)+.243*(chip.r-.432)-.113*seam*dry);
          // Pale crusts cluster on the sheltered face. Keep a narrow,
          // darker edge between the lichen and exposed wood.
          float island=.416*clouds+.247*rings+.184*grain.g+.248*cool+.124*root;
          vec3 moss=mix(vec3(.249,.269,.121),vec3(.699,.692,.523),dry);
          c*=1.-thick*.231*smoothstep(.697,.749,island);
          c=mix(c,moss*(.653+.693*chip.r),thick*.668*smoothstep(.751,.819,island));
          n=normalize(n+(side*(chip.g-.5)+vec3(0.,chip.b-.5,0.))*thick*.934);
          sky*=mix(vec3(1.),vec3(1.119,1.067,.982),thick);
       }
       sky*=vec3(.979,1.063,1.043)*(.842+.413*smoothstep(-.43,.74,n.y));
    }
    if(!trunk&&amount.w>.37){
       // Young branches still have smoother, light-catching bark.
       vec3 fresh=mix(vec3(.262,.167,.102),vec3(.519,.409,.261),.39*groove.g+.54*plate.r);
       float sheen=(.613+.437*fissure+.24*bark)*(.778+.39*info.z);
       c=mix(c,fresh*sheen,.728*close);
       sky*=1.+.271*close;
    }
    if(info.z<-.074){
       float dirt=1.-smoothstep(.001,.027,info.z+.25+.008*(plate.r-.526));
       float moss=smoothstep(.423,.66,.37*plate.r+.39*bark+.43*groove.g);
       c=mix(c,vec3(.126,.162,.056)*(.427+1.1*plate.r),dirt*moss*.807);
       c*=mix(.879,.462,dirt);
    }
    c*=(sky+warmSun*sh*max(0.,dot(n,sun))*1.312)*(.994-.18*root);
    result=vec4(haze(leafExposure(c),world),1.);return;
 }
 // The colour channels are coverage-weighted. Blue isolates petals,
 // green separates leaves from the small wood within the same spray.
 vec3 l=clamp(foliage.rgb/foliage.a,0.,1.);
 vec3 pigment=mix(tint,vec3(.294,.392,.178),amount.w*.896*(1.-l.b));
 if(amount.y!=6.)l.g=leafMaterial(l.g);
 // Light wraps around each half of the blade. The tangent direction
 // tracks both branch sway and the turn of a single leaf at its hinge.
 vec3 axisLeaf=normalize(n+.932*l.g*surface);
 float tilt=clamp(dot(surface,sun),-.65,.65)*l.g;
 vec3 albedo=mix(vec3(.261,.184,.115),pigment,l.g);
 albedo*=vec3(1.+.236*tilt,1.+.063*tilt,1.-.25*tilt);
 float density=smoothstep(.109,.881,info.x);
 // Younger growth on the outside of an evergreen catches much more
 // skylight than the blue-green foliage carried by woody inner forks.
 if(amount.y==7.){
    float bright=smoothstep(.33,.842,l.r)*smoothstep(.49,1.197,info.w);
    float shoot=clamp(leaf.y*4.-1.,0.,1.);
    albedo*=mix(vec3(.939,1.,1.068),vec3(1.303,1.177,.786),
                (.197+.628*bright)*(.319+.681*shoot)*l.g);
 }
 float viewLight=abs(dot(axisLeaf,sun));
 float value=mix(info.z,viewLight,.483)*info.w;
 float full=smoothstep(.31,.84,foliage.a);
 float trans=pow(max(0.,dot(normalize(world-eye),sun)),3.512);
 float thin=smoothstep(.42,.82,l.r)*l.g;
 float shelter=smoothstep(.228,.983,info.w);
 vec3 sky=vec3(.547,.677,.782)*(.648+.357*density+.206*axisLeaf.y)*(.668+.544*l.r)*(.721+.319*shelter);
 vec3 direct=warmSun*value*(.184+2.443*l.r*l.r);
 float scatter=clamp(.78+.21*info.z+.128*info.w,.683,1.02);
 vec3 c=albedo*(sky+direct*sh)*(.771+.353*l.r)*scatter;
 // Backlight passes through the broad part of the leaf. Suppress
 // the hot fringe that an amplified, partly covered texel can create.
 c+=sh*thin*value*warmSun*(pigment*(.157+.844*trans)+vec3(.095,.073,.034)*(.16+trans));
 float glaze=abs(dot(axisLeaf,normalize(sun+normalize(eye-world))));
 c+=sh*warmSun*thin*(.155*pow(glaze,23.)+.053*trans*abs(tilt));
 c*=.828+.172*full;
 result=vec4(haze(leafExposure(c),world),1.);
}`;
W.register('grove',vertex,fragment);
W.register('groveShadow',vertex,W.twigMotion+`in vec2 leaf;
flat in vec4 amount;
void main(){
 if(amount.y>=0.){
    vec2 uv=twigUV(leaf,int(amount.y));
    vec2 dx=clamp(dFdx(uv),vec2(-.031),vec2(.031));
    vec2 dy=clamp(dFdy(uv),vec2(-.031),vec2(.031));
    if(textureGrad(botanyTex,uv,dx,dy).a<.483)discard;
 }
}`);
})();
