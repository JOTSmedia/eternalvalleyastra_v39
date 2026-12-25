'use strict';
(() => {
const W=EV.world,{cos,sin,abs,PI,min,max,pow}=Math;
const {TAU,palette,shade,span,mix,lerp,ray,clamp}=W;
const {ivory,lime,white,stone,grey,bronze,gold,gilt,lantern,slate}=palette;
const cream=[.769,.69,.573,15],vein=[.856,.817,.741,15],warm=[.785,.632,.454,0],rose=[.684,.494,.338,3],
   teal=[.139,.322,.343,0],copper=[.537,.294,.143,1],night=[.105,.188,.296,0],aqua=[.247,.536,.571,1];
const south=0;
// Common column, with a fluted shaft, rings of acanthus leaves, volutes,
// and a dressed capital. Model once and repeat at each colonnade.
function shaft(lite){
 const m=W.craft(),{lathe,rod,tube,box,ball,tri}=m;
 box(0,0,0,2.828,.371,2.828,cream);
 lathe(0,.345,0,[[0,1.395],[.312,1.436],[.387,1.204,ivory],[.568,1.283,white],[.767,1.033],
   [.898,.992],[1.04,1.089,gilt],[1.095,.997],[12.97,.817,vein],[13.077,.969],[13.229,.941,gilt],
   [13.253,.931],[13.984,1.036],[14.486,1.239],[14.616,1.467],[14.854,1.529,white]],cream,20);
 const count=lite?12:18;
 for(let j=0;j<count;j++){
    const a=TAU*j/count,v=sin(a),w=cos(a);
    rod([.957*v,1.362,.957*w],[.785*v,13.384,.785*w],.132,vein,6,.121);
    for(let row=0;row<2;row++){
       const r=j*TAU/count+.181*row;
       const pt=(u,y,d)=>[d*sin(r+u),13.533+y+.581*row,d*cos(r+u)];
       const tip=pt(0,.81,1.353+row*.205);
       const line=pt(0,.327,1.274+row*.092);
       for(const s of [-1,1]){
          const outer=pt(s*.159,.417,1.326+row*.145);
          tri(pt(0,0,.941),outer,line,ivory);
          tri(tip,outer,line,warm);
          tri(tip,outer,pt(0,.63,1.141),cream);
       }
       rod(pt(0,.016,1.05),tip,.036,bronze,4,.017);
    }
 }
 for(const s of [-1,1])for(const r of [-1,1]){
    tube(span(15,t=>[s*(1.089+(.49-.341*t)*sin(t*8.13)),14.724+(.49-.341*t)*cos(t*8.13),r*1.257]),.099,cream,7);
    ball(s*1.089,14.724,r*1.257,.171,.171,.174,gold,8);
 }
 box(0,15.071,0,3.079,.286,3.079,lime);
 box(0,15.357,0,3.198,.235,3.198,vein);
 return m;
}
function emblem(m,x,y,z,r,a){
 const site=W.architecture(m).plane(x,y,z,a);
 const pt=(j,s=0)=>site.p(sin(j*PI/8)*r*(j%2?.311:j%4?.784:1.),cos(j*PI/8)*r*(j%2?.311:j%4?.784:1.),s);
 for(const s of [-1,1]){
    for(let i=0;i<16;i++){
       const high=site.p(0,0,r*.296*s);
       m.tri(high,pt(i),pt(i+1),i%2?gilt:copper);
       m.rod(pt(i),pt(i+1),r*.023,ivory,5);
    }
 }
 m.ball(x,y,z,r*.119,r*.119,r*.414,lantern,10,7,a);
}
function rotunda(m,pillars,lamps){
 const x=1110,y=36,z=1230;
 const {lathe,box,rod,loop,tube,ball,tri,quad}=m;
 const {dome,plane,finial}=W.architecture(m);
 const site=(r,a,h)=>[x+r*sin(a),y+h,z+r*cos(a)];
 // A low circular apron supports the top of both stairways. The
 // northwest and southwest bays are open above the radial paving.
 m.disc(x,y-1.941,z,19.662,2.049,stone,64);
 for(const r of [18.207,18.396,19.408])loop(x,y+.116,z,r,.042,teal,64,4);
 for(const j of [10,14]){
    const a=j*TAU/16;
    for(const u of [-.93,.93])rod(site(16.64,a+.06*u,.129),site(18.18,a+.056*u,.126),.039,gilt,4);
 }
 lathe(x,y,z,[[-2.432,18.97],[-1.016,18.96],[-.881,18.212],[-.644,18.196],[-.553,17.713],[-.338,17.713],
   [-.302,17.29],[-.064,17.29],[-.062,16.397],[.212,16.397],[.239,15.916],[.476,15.916],[.486,15.664],[.661,15.664],[.661,0,vein]],cream,64);
 for(const radius of [3.754,6.774,7.522,10.063,11.008])loop(x,y+.671,z,radius,.073,teal,64,6);
 for(let j=0;j<16;j++){
   const a=j*TAU/16,b=a+PI/16;
   tri(site(1,a,.698),site(3.742,a-.21,.698),site(6.744,b,.698),night);
   tri(site(1,b,.702),site(3.742,b+.13,.702),site(6.744,b,.702),aqua);
   pillars.add(...site(12.708,b,.659),b,.936,.973+.057*cos(a*3.776));
   const mid=site(12.708*cos(PI/16),a,12.771);
   W.architecture(m).vault(...mid,a,1.976,1.813,.533,1.781,'round',vein,cream,true,11);
   const section=plane(...site(12.773,a,0),a);
   section.box(0,15.109,0,5.286,1.849,2.182,cream);
   section.box(0,15.835,1.119,5.159,.71,.164,teal);
   for(let i=-3;i<=3;i++){
      section.box(i*.705,16.512,1.218,.363,.327,.596,white);
      ball(...section.p(i*.705,16.182,1.269),.164,.163,.134,gold,8);
   }
   if(j%4!==0&&j!==10&&j!==14){
     section.box(0,.67,.249,5.114,.339,1.007,cream);
     section.box(0,1.937,.249,5.104,.293,1.036,vein);
     for(let k=-3;k<=3;k++){
        lathe(...section.p(k*.514,1.,.256),[[0,.226],[.164,.203],[.493,.116],[.854,.178],[.983,.164]],ivory,7);
     }
   }
   if(j%2)lamps.add(...site(16.22,a,.21),a,.893);
 }
 for(const [level,r,c] of [[15.231,14.,vein],[15.561,14.012,gold],[16.904,14.322,white],[17.173,14.482,gold],[17.418,14.546,ivory]])loop(x,y+level,z,r,.15,c,64);
 lathe(x,y,z,[[16.943,11.56],[16.943,14.693],[17.61,14.693],[17.76,13.167],[18.02,12.77,teal],
    [18.79,12.77],[19.07,12.08,gilt],[20.321,12.091,night],[20.665,12.441,white],[20.717,11.87]],cream,64);
 dome(x,y+20.631,z,12.336,9.281,teal,48,false);
 for(let j=0;j<32;j++){
    const a=j*TAU/32;
    const r=j%2?10.922:11.398;
    rod(site(r,a,16.722),site(.96,a,29.111),.076,bronze,5,.029);
    if(j%2===0)emblem(m,...site(12.132,a,19.668),.54,a);
    if(j%4===0)finial(...site(13.781,a,17.453),2.771,vein);
 }
 lathe(x,y+29.624,z,[[0,1.717],[.493,1.696],[.687,.836],[1.446,.533,gilt],[1.772,.973,white],[2.106,.583]],gold,17);
 emblem(m,x,y+34.218,z,2.856,0);
 emblem(m,x,y+34.218,z,2.856,PI*.5);
 // The star under the cupola is visible through the open south bay.
 lathe(x,y+.676,z,[[0,2.972],[.29,2.974],[.352,2.713],[.661,2.691],[.71,2.338],[.931,2.353],
    [1.107,1.566],[2.196,1.177,teal],[2.371,1.948,gilt],[2.617,2.032],[2.641,0]],cream,24);
 for(const r of [3.879,4.182])tube(span(54,t=>[x+r*sin(t*TAU),y+7.523+r*cos(t*TAU),z]),.128,r>4?gold:bronze,7);
 // Paired bronze meridians frame the star when seen from the
 // western walk as well as through the original open south bay.
 const orbital=(a,b,r=4.009)=>[x+r*sin(a)*sin(b),y+7.523+r*cos(a),z+r*sin(a)*cos(b)];
 for(const a of [-.643,.643,0]){
   const r=a?3.955:4.116;
   tube(span(56,t=>orbital(t*TAU,a,r)),a?.067:.108,a?gilt:bronze,6);
   for(let j=0;j<48;j++){
     const a0=j*PI/24;
     rod(orbital(a0,a,r-.081),orbital(a0,a,r+(j%4?.084:.177)),.027,gold,5);
     if(j%8===4)ball(...orbital(a0,a,r),.169,.172,.169,teal,8,5);
   }
 }
 for(const h of [-1.,1.]){
    const point=t=>[x+4.141*cos(t),y+7.523+1.488*h*sin(t),z+3.863*sin(t)];
    tube(span(52,t=>point(t*TAU)),.063,gold,7);
 }
 emblem(m,x,y+7.523,z,3.7,.0);
 emblem(m,x,y+7.523,z,3.173,PI*.5);
}

// Warmer quarry beds on the walls, pale carved limestone under the eaves,
// aged cedar leaves and oxidised bronze. These channels belong to the temple.
const limestone=[.705,.661,.581,70],chalk=[.792,.748,.669,70],umber=[.478,.393,.284,70],
  drum=[.831,.792,.703,71],blocks=[.647,.524,.411,72],pavement=[.755,.675,.565,73],
  brass=[.649,.426,.213,74],enamel=[.119,.292,.311,75],terra=[.414,.237,.158,76],
  cedar=[.41,.218,.126,77],leaf=[.892,.656,.312,78],soffit=[.535,.455,.378,79];
function corinthian(lite){
 const m=W.craft(),{lathe,box,rod,tube}=m;
 const sides=lite?18:24;
 box(0,0,0,2.826,.253,2.826,shade(limestone,.816));
 box(0,.248,0,2.697,.144,2.697,limestone);
 // Twin tori and a recessed scotia keep the base clear of the shaft.
 lathe(0,.379,0,[[0,1.298],[.054,1.347],[.148,1.385],[.235,1.356],
    [.321,1.243],[.351,1.226,umber],[.391,1.162],[.47,1.114],[.574,1.143],
    [.633,1.209],[.701,1.244,chalk],[.769,1.222],[.837,1.131],[.859,1.138],
    [.894,1.137,umber],[.927,1.086],[.999,1.078],[1.028,1.067],[1.041,.972]],limestone,sides);
 // A continuous shaft with entasis. The flutes cut into each drum and
 // fade into round fillets below the necking and just above the foot.
 const profile=lite?[[0,.0],[.168,.2],[.5,1],[.832,.2]]:
    [[0,0],[.104,.022],[.256,.657],[.5,1],[.744,.657],[.896,.022]];
 const levels=lite?[0,.017,.297,.621,.983,1]:[0,.011,.269,.559,.798,.989,1];
 const count=24*profile.length;
 for(let k=0;k<levels.length;k++){
    const t=levels[k],r=1.037-.18*t+.028*sin(t*PI);
    const first=m.count(),depth=k===0||k===levels.length-1?0:.062*(1.-.127*t);
    for(let j=0;j<24;j++){
       for(let i=0;i<profile.length;i++){
          const [u,cut]=profile[i],a=TAU*(j+u)/24,rad=r-depth*cut;
          const last=profile[(i+profile.length-1)%profile.length],next=profile[(i+1)%profile.length];
          const slope=(next[1]-last[1])*depth/(rad*(TAU/24)*(next[0]-last[0]+(next[0]<last[0]?1:0)));
          const n=W.unit([sin(a)+cos(a)*slope,.016,cos(a)-sin(a)*slope]);
          m.vertex([sin(a)*rad,1.374+11.792*t,cos(a)*rad],n,shade(drum,1.-.154*cut));
       }
    }
    if(k)m.bridge(first-count,first,count);
 }
 lathe(0,13.151,0,[[0,.816],[.011,.889],[.081,.912],[.146,.988],[.199,.969],[.228,.896,umber],
    [.267,.956],[.312,.986],[.46,.907],[.813,.957],[1.241,1.056],[1.759,1.342],
    [1.845,1.457],[1.92,1.498]],shade(limestone,.894),sides);
 // Two staggered courses of folded acanthus, each tip curving back
 // towards the ground. The midrib is a shared crease in the leaf.
 for(let row=0;row<2;row++)for(let j=0;j<8;j++){
    const a=TAU*(j+row*.5)/8,height=13.415+row*.522;
    let first=0;
    const rings=[[.0,.06,.938],[.261,.234,1.063],[.42,.201,1.143],[.54,.296,1.212],
       [.632,.224,1.24],[.741,.157,1.366],[.712,.081,1.449],[.602,.019,1.482]];
    for(const [h,w,r] of rings){
       const base=m.count();
       for(const s of [-1,0,1]){
          const b=a+w*s,R=r-.11*abs(s)+row*.058;
          const norm=W.unit([sin(b)+.473*s*cos(b),h>.69?.633:.102,cos(b)-.473*s*sin(b)]);
          m.vertex([R*sin(b),height+h,R*cos(b)],norm,shade(s?limestone:chalk,.73+.31*h));
       }
       if(first)m.bridge(first,base,3,false);
       first=base;
    }
 }
 for(let j=0;j<4;j++){
    const face=W.architecture(m).plane(0,14.224,0,j*PI*.5);
    for(const sign of [-1,1]){
       const route=[face.p(sign*.441,.024,1.091),face.p(sign*.613,.269,1.214)];
       route.push(...span(lite?9:13,t=>{
          const a=PI+7.239*t,r=.352-.268*t;
          return face.p(sign*(1.085+r*cos(a)),.421-r*sin(a),1.279+.081*t);
       }));
       tube(route,t=>.103-.046*t,shade(chalk,.941),lite?4:5);
    }
    rod(face.p(0,.188,1.169),face.p(0,.684,1.416),.102,limestone,6,.211);
 }
 // A narrow cast fillet protects the foot of the flutes. A second
 // collar sits in the shade of the acanthus below the abacus.
 lathe(0,1.243,0,[[0,1.101],[.051,1.116,brass],[.109,1.088,leaf],[.134,1.061]],brass,sides);
 lathe(0,13.374,0,[[0,.953],[.054,.998,brass],[.136,1.018,leaf],[.168,.952]],brass,sides);
 box(0,14.985,0,2.946,.176,2.946,shade(limestone,.855));
 box(0,15.15,0,3.02,.118,3.02,chalk);
 box(0,15.258,0,3.143,.192,3.143,limestone);
 box(0,15.449,0,3.189,.143,3.189,chalk);
 return m;
}
// Cast rosettes and leaf sprays in low relief against the dressed stone.
function rosette(m,p,u,v,d,radius,n=8,base=brass){
 const pt=(a,s,h)=>p(u+radius*sin(a)*s,v+radius*cos(a)*s,d+h*radius);
 for(let i=0;i<n;i++){
    const a=TAU*i/n;
    const heel=pt(a,.107,.013),l=pt(a-.386*TAU/n,.627,.036),r=pt(a+.386*TAU/n,.627,.036);
    const tip=pt(a,.997,.082),ridge=pt(a,.547,.296);
    m.tri(heel,l,ridge,base);m.tri(heel,ridge,r,shade(base,.691));
    m.tri(l,tip,ridge,shade(base,.934));m.tri(ridge,tip,r,shade(base,.827));
 }
}
function palmette(m,p,u,v,d,r,bright=false,solid=false){
 const paint=bright?leaf:shade(chalk,.86);
 for(let i=-3;i<=3;i++){
    const a=i*.354,L=r*(1-.043*abs(i)),c=cos(a),s=sin(a);
    const q=(h,x,b)=>p(u+L*(s*h+c*x),v+L*(h*c-x*s),d+L*b);
    const toe=q(0,0,0),l=q(.648,-.111,.019),right=q(.648,.111,.019),tip=q(1,0,.082),rib=q(.596,0,.161);
    m.tri(toe,l,rib,paint);m.tri(l,tip,rib,shade(paint,.83));
    m.tri(rib,tip,right,paint);m.tri(toe,rib,right,shade(paint,.84));
    if(solid){
       const back=q(.593,0,-.101),bronze=shade(brass,.923);
       m.tri(toe,l,back,bronze);m.tri(l,tip,back,brass);
       m.tri(back,tip,right,bronze);m.tri(toe,back,right,brass);
    }
 }
}
function sunDisc(m,x,y,z,yaw){
 const site=W.architecture(m).plane(x,y,z,yaw);
 const {p}=site;
 const ring=(r,w,c,d)=>m.tube(span(48,t=>p(sin(t*TAU)*r,cos(t*TAU)*r,d)),w,c,8);
 m.ball(x,y,z,2.231,2.189,.781,brass,29,18,yaw);
 m.ball(...p(0,0,.571),1.639,1.638,.643,leaf,29,18,yaw);
 ring(2.351,.184,limestone,.114);ring(1.813,.136,enamel,.473);
 ring(2.128,.107,brass,.381);
 ring(1.426,.053,leaf,.926);
 for(let j=0;j<28;j++){
    const a=j*TAU/28;
    const pt=(r,d)=>p(r*sin(a),r*cos(a),d);
    m.tube([pt(1.949,.482),pt(1.949,.631)],[.071,.052],leaf,5,true);
 }
 for(const s of [-1,1]){
    for(let j=0;j<3;j++){
       const span=16+j*1.34,n=19+5*j;
       for(let i=0;i<n;i++){
          const t=i/n,u=(i+1)/n;
          const root=v=>2.037+span*v;
          const upper=v=>1.531+.789*sin(v*PI)-1.13*j-.988*v;
          const top=v=>p(root(v)*s,upper(v),.014+.16*j);
          const low=p((root(t)+.723+1.147*t)*s,upper(t)-1.453-.489*sin(PI*t),.172+.169*j);
          const mid=p((root(t)+.424)*s,upper(t)-.496,.523+.172*j);
          m.tri(top(t),mid,low,j===0?leaf:i%3===0?shade(enamel,1.174):enamel);
          m.tri(top(u),mid,low,j===0?brass:shade(enamel,.687));
          m.tri(top(t),mid,top(u),leaf);
          m.rod(top(t),low,.081,brass,4,.042);
       }
    }
    m.tube(span(21,t=>p(s*(2.01+t*17.167),1.484+.814*sin(t*PI)-1.011*t,.22)),.192,leaf,7);
    m.tube(span(21,t=>p(s*(1.756+t*4.164),-1.451-1.372*sin(t*PI),.886)),.249,leaf,7);
 }
}
// Each cedar leaf is hinged against the inside of the stone reveal. Rotate
// the whole panel around its hinge, including studs, handles and inlay.
function openDoor(m,face,sign,angle){
 const pivot=face.p(sign*5.166,0,-1.284),yaw=angle-sign*2.619;
 const panel=W.architecture(m).plane(...pivot,yaw);
 const p=(u,v,d)=>panel.p(u-sign*5.164,v,d-.522);
 const box=(u,v,d,w,h,t,c)=>m.box(...p(u,v,d),w,h,t,c,yaw);
 const band=(u,v,d,w,h,t,c)=>box(u,v-h*.5,d,w,h,t,c);
 const ring=(u,v,d,r,t,c,n=18)=>m.tube(span(n,a=>p(u+r*sin(TAU*a),v+r*cos(TAU*a),d)),t,c,5);
 const stud=(u,v,d,r,c=brass)=>m.tube([p(u,v,d-.012),p(u,v,d+.063)],[r,r*.731],c,7,true);
 const u=2.591*sign;
 box(u,.108,.522,5.126,12.941,.331,cedar);
 for(const k of [-1,1]){
    box(u+k*2.339,.13,.758,.362,12.92,.246,shade(cedar,.841));
    box(u+k*2.097,.231,.839,.086,12.712,.126,brass);
    box(u+k*2.384,.229,.894,.072,12.709,.103,brass);
 }
 for(const v of [.468,3.87,8.11,12.691]){
    band(u,v,.787,4.888,.63,.287,shade(cedar,.763));
    band(u,v,.952,4.943,.318,.105,brass);
    for(let i=-3;i<=3;i++)stud(u+i*.709,v,1.011,.084,leaf);
 }
 for(const [v,h] of [[2.169,2.689],[5.991,3.512],[10.404,3.843]]){
    for(const k of [-1,1]){
       box(u+k*1.967,v-h*.5,.722,.178,h,.367,brass);
       band(u,v+k*(h*.5-.074),.738,3.997,.14,.291,brass);
       box(u+k*1.792,v-h*.5+.222,.743,.091,h-.444,.129,shade(leaf,.871));
       band(u,v+k*(h*.5-.208),.737,3.676,.087,.13,shade(leaf,.871));
    }
    // A chased corner plate folds into the deep-set timber panels.
    // Its bevel catches light from the entrance on either side.
    for(const a of [-1,1])for(const b of [-1,1]){
       const at=(x,y,d)=>p(u+a*(1.731-x),v+b*(h*.5-.263-y),d);
       const c=at(.098,.098,.868);
       m.tri(at(0,0,.803),at(.562,0,.756),c,leaf);
       m.tri(c,at(.562,0,.756),at(0,.562,.756),brass);
       m.tri(at(0,0,.803),at(0,.562,.756),c,shade(leaf,.771));
    }
    if(v>9.){
       ring(u,v,.749,1.388,.082,brass,26);
       ring(u,v,.788,1.251,.044,leaf,26);
       // A pair of eight-pointed stars retains the existing door motif.
       for(let i=0;i<16;i++){
          const edge=j=>p(u+sin(j*PI/8)*(j%2?.354:j%4?.888:1.151),v+cos(j*PI/8)*(j%2?.354:j%4?.888:1.151),.732);
          m.tri(p(u,v,1.116),edge(i),edge(i+1),i%2?leaf:brass);
       }
    }else if(v>5.){
       box(u,v-1.281,.681,3.118,2.589,.074,shade(cedar,.776));
       rosette(m,p,u,v+.08,.726,1.247,12,brass);
       ring(u,v+.08,.766,1.378,.041,leaf);
       ring(u,v+.08,.768,1.303,.027,brass);
       for(let i=0;i<12;i++){
          const a=(i+.5)*PI/6;
          stud(u+1.081*sin(a),v+.08+1.081*cos(a),.749,.053,leaf);
       }
    }else{
       for(const k of [-1,1]){
          const left=p(u+k*1.497,v,.791),base=p(u,v-.878,.791),top=p(u,v+.878,.791);
          m.rod(left,top,.071,brass,5);m.rod(left,base,.071,brass,5);
       }
       rosette(m,p,u,v,.729,.566,8,leaf);
    }
 }
 // Forged handles, paired inside the meeting stiles.
 const handle=.627*sign;
 box(handle,.828,.946,.309,1.536,.233,brass);
 for(const h of [1.046,2.127])stud(handle,h,1.061,.126,leaf);
 m.tube(span(12,t=>p(handle,1.046+t*1.081,1.083+.205*sin(t*PI)**.47)),.059,leaf,7);
 // The reverse faces the wall and can be seen from the side aisles.
 for(const h of [.468,3.87,8.11,12.691]){
    band(u,h,.327,5.092,.539,.143,shade(cedar,.727));
    band(u,h,.245,5.141,.143,.097,brass);
    m.lathe(...face.p(sign*5.166,h-.337,-1.284),[[0,.201],[.099,.238],[.127,.183],[.582,.183],[.636,.239],[.697,.192],[.697,0]],brass,10);
 }
 m.rod(pivot,face.p(sign*5.166,13.29,-1.284),.103,brass,9);
}
function portal(m,face,lite,angle){
 const {p,box}=face;
 const band=(u,v,d,w,h,t,c)=>box(u,v-h*.5,d,w,h,t,c);
 for(const sign of [-1,1]){
    openDoor(m,face,sign,angle);
    box(sign*5.199,0,-.603,.214,13.301,1.411,shade(cedar,.721));
    box(sign*5.12,0,-1.081,.147,13.301,.204,brass);
    for(const [u0,w,d,t,col] of [[5.404,.416,.527,1.189,umber],[5.747,.238,.843,1.045,chalk],
      [6.333,.976,.627,1.299,limestone],[6.877,.146,.619,1.579,chalk],[7.019,.165,.453,1.229,umber]]){
       box(sign*u0,0,d,w,13.311,t,col);
    }
    box(sign*6.166,.072,.773,2.233,.821,1.778,shade(limestone,.761));
    box(sign*6.166,.883,.792,2.317,.193,1.84,chalk);
    box(sign*6.166,12.61,.818,2.282,.51,1.71,limestone);
    box(sign*6.166,13.12,.893,2.466,.212,1.84,chalk);
    for(let i=0;i<6;i++){
       const y=1.698+1.872*i;
       if(!lite)rosette(m,p,sign*6.327,y,1.284,.323,7,shade(limestone,.934));
       band(sign*6.327,y+.817,1.286,.962,.061,.086,shade(umber,.846));
    }
 }
 box(0,13.319,.693,14.662,.419,1.894,limestone);
 box(0,13.731,.736,14.876,.164,1.991,chalk);
 box(0,13.894,.614,14.604,.909,1.68,enamel);
 for(let j=-7;j<=7;j++){
    if(j%2)rosette(m,p,j*.886,14.344,1.463,.36,8,leaf);
    else palmette(m,p,j*.886,14.031,1.466,.626);
 }
 box(0,14.785,.776,15.02,.187,2.08,shade(umber,.799));
 box(0,14.968,.861,15.279,.233,2.254,chalk);
 for(let j=-12;j<=12;j++)box(j*.604,15.192,1.588,.288,.31,1.019,limestone);
 box(0,15.503,.924,15.641,.286,2.618,limestone);
 box(0,15.789,.899,15.873,.151,2.764,chalk);
}
function coffer(m,x,y,z,w,h,lite){
 // The side walls of each recess splay into a smaller, darker panel.
 const inset=(a,b,tone)=>{
    const pt=(s,r,q)=>[x+s*(w*.5-q),y+q*.81,z+r*(h*.5-q)];
    for(const sign of [-1,1]){
       m.quad(pt(sign,-1,a),pt(sign,1,a),pt(sign,1,b),pt(sign,-1,b),tone);
       m.quad(pt(-1,sign,a),pt(1,sign,a),pt(1,sign,b),pt(-1,sign,b),tone);
    }
 };
 inset(.0,.166,shade(limestone,.872));
 inset(.166,.269,umber);inset(.269,.396,limestone);
 m.box(x,y+.315,z,w-.787,.146,h-.787,soffit);
 if(lite)return;
 const pt=(a,b,d)=>[x+a,y+.308-d,z+b];
 rosette(m,pt,0,0,.0,.641,8,shade(chalk,.716));
}
// Faceted amber shades. The flame is brightest near the belly and falls
// away under the bronze rims. Small ribs pick up different amounts of light.
function amberGlass(m,x,y,z,profile,n){
 let last;
 for(const [h,r,light] of profile){
    const row=m.count();
    for(let i=0;i<n;i++){
       const a=i*TAU/n,u=sin(a),v=cos(a);
       const k=light*(i%2?.978:.865);
       const mat=[.522+.594*k,.216+.512*k,.042+.306*k*k,9];
       m.vertex([x+r*u,y+h,z+r*v],[u,0,v],mat);
    }
    if(last!==undefined)m.bridge(last,row,n);
    last=row;
 }
}
// Pendant lamps are carried by three chains from the capitals. The wall
// behind the outer bays is lined with panels of chased bronze and stone.
function colonnade(m,wall,s,lite){
 const {p,box}=wall,{rod,lathe,tube}=m;
 for(const sign of [-1,1]){
    const u=sign*16.04;
    const [x,y,z]=p(u,9.916,s>0?10.371:6.797);
    const n=lite?10:16;
    lathe(x,y,z,[[0,.039],[.331,.191],[.4,.157],[.714,.782],[.877,.798,leaf],
       [.968,.686],[2.117,.584],[2.179,.818,leaf],[2.292,.824],[2.758,.223],
       [2.886,.286],[3.091,.114],[3.191,0]],brass,n);
    amberGlass(m,x,y,z,[[.929,.694,.087],[1.171,.722,.518],[1.494,.692,.994],
       [1.969,.621,.614],[2.216,.595,.148]],n);
    for(let j=0;j<8;j++){
       const a=TAU*j/8;
       rod([x+.717*sin(a),y+.895,z+.717*cos(a)],
          [x+.596*sin(a),y+2.172,z+.596*cos(a)],.049,brass,4);
    }
    for(const k of [-1,1]){
       rod([x+k*.503,y+2.489,z],[x+k*2.181,y+7.932,z],.049,brass,5);
       rod([x+k*.441,y+2.568,z],[x,y+3.782,z],.034,brass,4);
    }
    rod([x,y+3.093,z],[x,y+7.659,z],.053,brass,5);
    for(const off of [10.291,16.855]){
       const at=off*sign;
       box(at,1.603,.171,3.426,10.627,.519,shade(limestone,.871));
       box(at,1.88,.419,2.988,10.011,.098,shade(umber,.697));
       box(at,2.089,.463,2.641,9.603,.106,off>14?shade(soffit,.83):shade(blocks,.866));
       for(const k of [-1,1]){
          box(at+1.616*k,1.672,.498,.148,10.491,.253,chalk);
          box(at+1.307*k,2.034,.536,.058,9.742,.059,brass);
       }
       box(at,1.429,.279,3.698,.311,.893,limestone);
       box(at,12.134,.303,3.741,.281,.874,chalk);
       box(at,12.408,.285,3.431,.154,.781,limestone);
       tube(span(18,t=>p(at+1.058*sin(t*TAU),7.736+1.058*cos(t*TAU),.589)),.087,brass,5);
       rosette(m,p,at,7.736,.579,.922,10,shade(leaf,.946));
       palmette(m,p,at,3.822,.529,1.356);
       palmette(m,p,at,9.286,.529,1.346);
    }
 }
}

// Standing lanterns at both thresholds have a stone foot, curved panels
// of blown glass, cap ribs and bronze wire around the fastenings.
function porchLantern(){
 const m=W.craft(),{rod,lathe,loop}=m;
 lathe(0,0,0,[[0,.671],[.251,.671],[.337,.586],[.409,.552,brass],[.477,.587],
    [.541,.429,leaf],[.558,.381],[1.526,.339],[1.567,.453,leaf],[1.684,.591],
    [1.75,.584,brass],[1.946,.161],[2.054,.117],[2.132,.176,leaf],[2.308,0]],shade(brass,.912),12);
 amberGlass(m,0,0,0,[[.527,.423,.131],[.719,.435,.513],[.972,.427,1.113],[1.283,.413,.669],[1.556,.401,.213]],12);
 for(let i=0;i<6;i++){
    const a=TAU*i/6,point=(r,h)=>[r*sin(a),h,r*cos(a)];
    rod(point(.449,.528),point(.416,1.584),.039,brass,5);
    rod(point(.591,1.736),point(.145,1.972),.037,leaf,5,.019);
 }
 for(const h of [.584,1.447])loop(0,h,0,h<1?.449:.419,.021,brass,12,5);
 return m;
}
// The projecting window sills are carried on stepped brackets. Recessed
// stone panels under the sills hold palmettes carved into the limestone.
function sideBays(m,side){
 const {p,box}=side;
 for(const j of [-1.5,-.5,.5,1.5]){
    const u=j*5.982;
    box(u,10.167,.192,3.723,.231,.685,limestone);
    box(u,10.379,.231,3.903,.137,.821,chalk);
    for(const s of [-1,1]){
       const x=u+s*1.332;
       box(x,9.412,.061,.341,.774,.427,shade(limestone,.887));
       box(x,9.823,.159,.457,.384,.611,limestone);
       box(x,10.092,.146,.516,.151,.712,chalk);
    }
    const corner=(s,k,d,w,h)=>p(u+s*w,5.537+k*h,d);
    for(const k of [-1,1]){
       const pt=(s,t,o)=>corner(s,t,o?.167:.014,o?1.673:1.816,o?2.851:2.994);
       m.quad(pt(k,-1,0),pt(k,-1,1),pt(k,1,1),pt(k,1,0),limestone);
       m.quad(pt(-1,k,0),pt(1,k,0),pt(1,k,1),pt(-1,k,1),chalk);
    }
    box(u,2.678,.029,3.353,5.718,.279,shade(soffit,.893));
    box(u,3.026,.138,2.933,5.021,.112,shade(blocks,1.07));
    palmette(m,p,u,4.454,.221,1.627);
    rosette(m,p,u,6.961,.217,.454,8,shade(leaf,.723));
 }
}

function temple(m,pillars,lamps,lite){
 const {box,quad,tri,rod}=m;
 const {plane}=W.architecture(m);
 const cx=1190,y=30,cz=1410,d=y+2.14,h=d+18.087,base=h+5.071;
 const random=W.random(4839821);
 // All twelve stair elevations and both landings match the island walks.
 box(cx,y-3.764,cz,66.781,3.728,52.673,blocks);
 for(let i=0;i<12;i++){
    const w=66.72-i*.501,t=52.634-i*.508,a=y-.061+.182*i;
    box(cx,a,cz,w,.199,t,shade(pavement,.918+.083*random()));
    box(cx,a+.134,cz,w+.044,.051,t+.045,shade(chalk,.847));
 }
 const foot=d-.001;
 for(let i=0;i<8;i++)for(const s of [-1,1]){
    pillars.add(cx+(i-3.5)*8.02,foot,cz+s*21.491,0,1.16,.924+.119*random());
 }
 for(let i=1;i<6;i++)for(const s of [-1,1]){
    pillars.add(cx+s*28.072,foot,cz+(i-3)*7.166,PI*.5,1.16,.928+.117*random());
 }
 // Cut two full-height doorways through every course of the plinth.
 // Below the roof, four openings between the pilasters admit side light.
 const mid=cz-1.802;
 function course(v,w,t,h,col){
    if(v>=16.)return box(cx,d+v,mid,w,h,t,col);
    const width=w*.5,depth=t*.5,side=width-20.07,end=depth-11.811;
    const opening=v<13.3?5.149:0;
    for(const s of [-1,1]){
       for(const q of [-1,1]){
          box(cx+q*(width+opening)*.5,d+v,mid+s*(depth-end*.5),width-opening,h,end,col);
       }
       const x=cx+s*(width-.5*side);
       if(v!==10.522&&v!==13.314)box(x,d+v,mid,side,h,23.622,col);
       else for(let i=-2;i<=2;i++){
          const a=max(-11.811,i*5.982-1.327),b=min(11.811,i*5.982+1.327);
          box(x,d+v,mid+(a+b)*.5,side,h,b-a,col);
       }
    }
 }
 for(const [v,r] of [[1.512,9.01],[10.522,2.792],[13.314,1.118],[14.432,1.706]]){
    course(v,42.221,25.732,r,blocks);
 }
 for(const [v,w,t,r,col] of [[.0,42.961,26.445,.821,shade(blocks,.761)],
   [.82,43.061,26.557,.212,limestone],[1.025,42.716,26.225,.358,shade(blocks,.811)],
   [1.379,42.851,26.341,.137,limestone],[16.126,42.855,26.373,.264,umber],
   [16.384,43.195,26.697,.387,limestone],[16.77,43.643,27.147,.265,chalk],
   [17.012,43.923,27.447,.91,soffit]]){
    course(v,w,t,r,col);
 }
 function pilaster(face,u){
    face.box(u,0,.312,1.356,16.11,1.129,shade(limestone,.942));
    for(const s of [-1,1])face.box(u+.621*s,1.186,.903,.136,14.156,.191,shade(chalk,.933));
    for(const [v,w,a,t,col] of [[.0,2.023,.963,1.878,shade(blocks,.88)],
      [.951,2.123,.213,2.041,limestone],[1.163,1.812,.301,1.522,limestone],
      [14.914,1.568,.21,1.482,umber],[15.118,1.762,.71,1.753,limestone],
      [15.825,2.07,.261,2.066,chalk],[16.081,2.181,.119,2.179,umber]]){
       face.box(u,v,.352,w,a,t,col);
    }
    palmette(m,face.p,u,15.144,1.237,.626);
 }
 for(const s of [-1,1]){
    const side=plane(cx+21.159*s,d,cz-1.787,s*PI*.5);
    const end=plane(cx,d,cz-1.787+s*12.907,s>0?0:PI);
    for(let i=-2;i<=2;i++)pilaster(side,i*5.982);
    sideBays(m,side);
    for(const i of [-3,-2,2,3])pilaster(end,i*6.751);
    portal(m,end,lite,s>0?0:PI);
    colonnade(m,end,s,lite);
    for(const k of [-1,1])lamps.add(cx+s*7.462,y+1.922,cz+22.464*k,0,1.535);
    // Coffers behind the architrave on the north and south porches.
    const depth=s>0?3.869:2.849;
    for(let i=-7;i<7;i++)for(let j=0;j<2;j++){
       coffer(m,cx+(i+.5)*4.01,h-.579,cz+s*(21.491-(j+.5)*depth),4.01,depth,lite);
    }
    for(let j=-4;j<4;j++){
       coffer(m,cx+s*25.119,h-.579,cz+j*3.583,5.917,3.583,lite);
    }
    for(let i=-3;i<=3;i++)box(cx+i*8.02,h-.793,cz+s*(21.491-depth),.213,.797,depth*2,shade(limestone,.83));
    box(cx,h-.717,cz+s*(21.491-depth),56.14,.727,.212,shade(limestone,.83));
 }
 // Three fasciae and a cutback bed below the decorated frieze.
 const bands=[
    [0.,61.593,48.972,.568,limestone],[.557,61.878,49.118,.101,umber],
    [.653,61.943,49.224,.423,shade(chalk,.887)],[1.071,62.081,49.362,.361,limestone],
    [1.423,62.394,49.665,.171,chalk],[1.589,62.112,49.332,1.966,enamel],
    [3.544,62.434,49.726,.186,shade(umber,.863)],[3.723,62.821,50.113,.221,limestone],
    [3.941,62.831,50.125,.484,shade(umber,.799)],[4.415,63.653,50.928,.368,chalk],
    [4.777,63.883,51.153,.171,umber],[4.942,64.131,51.439,.153,limestone]
 ];
 for(const [v,w,t,r,col] of bands)box(cx,h+v,cz,w,r,t,col);
 function frieze(wall,bays,run){
    const {p,box}=wall,spacing=run/bays;
    for(let j=0;j<=bays;j++){
       const u=(j-bays*.5)*spacing;
       const tone=.896+.127*random();
       box(u,1.61,.134,1.491,1.928,.533,shade(limestone,tone));
       box(u,1.823,.391,1.163,1.481,.113,shade(umber,tone));
       rosette(m,p,u,2.558,.464,.564,8,shade(chalk,tone));
       for(const k of [-1,1])box(u+.684*k,1.626,.39,.119,1.888,.191,chalk);
       if(j===bays)continue;
       const mid=u+.5*spacing;
       for(const [v,r,color] of [[1.726,.119,brass],[3.398,.102,shade(leaf,.758)]])
          box(mid,v,.081,spacing-1.41,r,.201,color);
       palmette(m,p,mid,1.879,.109,1.38,true);
       for(const k of [-1,1]){
          palmette(m,p,mid+1.946*k,2.069,.127,.811);
          const line=span(lite?5:9,t=>p(mid+k*(.04+2.729*t),1.959+.221*t+.437*sin(TAU*t),.183));
          m.tube(line,.055,shade(chalk,.894),4);
       }
    }
    // A square end block returns around each corner of the frieze.
    for(const sign of [-1,1]){
       const u=sign*(run*.5+1.889);
       box(u,1.612,.138,2.256,1.924,.314,shade(enamel,.814));
       for(const y of [1.726,3.398])box(u,y,.301,2.254,.101,.142,brass);
       box(u+sign*.989,1.606,.239,.289,1.926,.286,limestone);
       rosette(m,p,u-sign*.128,2.579,.346,.694,10,leaf);
    }
    const n=bays*7+4,len=run+4.592;
    for(let i=0;i<n;i++){
       const u=((i+.5)/n-.5)*len;
       box(u,3.944,.569,.481,.407,.884,shade(limestone,.908+random()*.079));
       if(i%2===0)box(u,4.246,.693,.541,.129,.934,chalk);
    }
 }
 for(const s of [-1,1]){
    const angle=s>0?0:PI;
    frieze(plane(cx,h,cz+24.666*s,angle),7,56.14);
    frieze(plane(cx+31.056*s,h,cz,s*PI*.5),6,42.982);
    const {p}=plane(cx,base,cz+s*24.744,angle);
    tri(p(-32.178,0),p(0,11.644),p(32.178,0),shade(blocks,.886));
    tri(p(-29.113,.591,.103),p(0,10.689,.103),p(29.113,.591,.103),shade(blocks,.812));
    sunDisc(m,...p(0,4.109,.331),angle);
    for(const k of [-1,1]){
       // Raking cornices return down the eaves. Each moulding has an
       // underside and a vertical face, with a projecting drip edge.
       const rake=(u,v,w)=>p(k*32.789*u,11.614-11.496*u+v,w);
       for(const [lift,t,w,col] of [[-.968,.23,.471,umber],[-.742,.293,.714,limestone],
         [-.447,.139,.864,shade(umber,.792)],[-.311,.474,1.216,chalk],
         [.162,.128,1.316,brass],[.289,.227,1.389,limestone]]){
          quad(rake(0,lift,w),rake(1,lift,w),rake(1,lift+t,w),rake(0,lift+t,w),col);
          quad(rake(0,lift,-.24),rake(1,lift,-.24),rake(1,lift,w),rake(0,lift,w),shade(col,.741));
          quad(rake(0,lift+t,-.22),rake(0,lift+t,w),rake(1,lift+t,w),rake(1,lift+t,-.22),col);
          quad(rake(1,lift,-.18),rake(1,lift+t,-.18),rake(1,lift+t,w),rake(1,lift,w),col);
       }
       for(let j=1;j<=35;j++){
          const a=(j-.65)/36,b=(j-.12)/36;
          quad(rake(a,-1.194,.346),rake(a,-.961,.346),rake(b,-.961,.346),rake(b,-1.194,.346),shade(limestone,.934));
       }
    }
    for(const k of [-1,0,1]){
       const u=k*30.781,v=k?.67:11.903,r=k?1.831:2.406;
       box(...p(u,v,.172),r*1.112,.613,1.852,limestone);
       box(...p(u,v+.592,.172),r*1.216,.189,2.034,chalk);
       palmette(m,p,u,v+.746,.168,r*1.179,true,true);
       for(const sign of [-1,1]){
          const side=(x,y,z)=>p(u+sign*z,v+.746+y,.172+x);
          palmette(m,side,0,0,0,r*.691,true,true);
       }
       m.lathe(...p(u,v+.694,.175),[[0,.427],[.345,.486],[r*.744,.137],[r*.904,.192],[r*1.271,.012]],brass,9);
    }
    // Overlapping clay pans, a raised cover tile over each vertical seam.
    const line=(x,z,up=0)=>[cx+s*x,base+11.639-.347*x+up,cz+z];
    quad(line(0,-25.81,-.162),line(33.08,-25.81,-.162),line(33.08,25.81,-.162),line(0,25.81,-.162),shade(terra,.711));
    for(let j=0;j<32;j++){
       const a=j*1.0333,b=(j+1)*1.0333+.013;
       quad(line(a,-25.791),line(b,-25.791,.059),line(b,25.791,.059),line(a,25.791),shade(terra,.931+random()*.098));
       quad(line(b,-25.791,.059),line(b,-25.791,-.036),line(b,25.791,-.036),line(b,25.791,.059),shade(terra,.74));
    }
    const eave=plane(cx+33.09*s,base+.172,cz,s*PI*.5);
    for(let i=-25;i<=25;i++){
       const z=i*1.011;
       m.tube([line(.073,z,.032),line(33.093,z,.032)],.158,shade(terra,1.064+.159*random()),7,true);
       if(i%4!==0)continue;
       // Terracotta shell-shaped antefixes close alternating cover tiles.
       const u=-s*z;
       for(let j=-3;j<3;j++){
          const arc=k=>eave.p(u+.289*sin(k*.467),.417*cos(k*.467),.057);
          tri(eave.p(u,-.047,.113),arc(j),arc(j+1),j%2?shade(terra,1.21):shade(terra,.91));
          tri(eave.p(u,.011,-.181),arc(j),arc(j+1),shade(terra,.814));
       }
    }
    box(cx+s*32.53,base-.268,cz,1.11,.449,51.721,shade(limestone,.822));
    box(cx+s*32.641,base+.157,cz,.894,.114,51.797,brass);
 }
 m.tube([[cx,h+16.724,cz-25.379],[cx,h+16.724,cz+25.379]],.428,shade(terra,1.129),10,true);
 for(let i=-12;i<=12;i++){
    const z=cz+i*2.022;
    rod([cx,h+16.724,z-.108],[cx,h+16.724,z+.083],.461,shade(terra,1.267),10,.437);
 }
}

const paths=[
   [920,1110,1094.401,1220.146,5.967,8.,35.986],
   [1098.77,1244.602,1016.38,1351.714,5.266,36.167,32.03],
   [1019.327,1363.887,1156.491,1421.038,5.546,32.104,30.013],
   [1190,1436.282,1190,1502.49,9.704,30.073]
];
W.islandLines=paths;
W.islandStairs=(field,index,m=null)=>{
    const h=field.height;
    const [x,z,X,Z,width,level0,endLevel]=paths[index];
    // Edge samples keep the retaining wall seated on uneven terrain. Match
    // the landings, even when the browser is using the coarser terrain grid.
    const d=Math.hypot(X-x,Z-z),a=Math.atan2(X-x,Z-z);
    const n=Math.ceil(d/.823),step=d/n;
    const site=W.architecture(m).plane(x,0,z,a);
    const pt=(u,v,i)=>site.p(u,v,i*step);
    const surface=(i,r)=>{
        const [px,,pz]=pt(r,0,i);
        return h(px,pz);
    };
    function height(i){
       const r=width*.5+.22;
       const high=max(...[-1,-.77,-.5,-.27,0,.27,.5,.77,1].map(u=>surface(i,u*r)));
       return high+.282;
    }
    // Carry each high point in both directions so a steep patch
    // becomes a longer stair rather than a few enormous risers.
    const level1=endLevel??height(n);
    const rise=step*(index===3?.558:.463);
    const limits=span(n,(_,i)=>min(level0+i*rise,level1+(n-i)*rise));
    const ground=span(n,(_,i)=>min(limits[i],height(i)));
    ground[0]=level0;ground[n]=level1;
    for(let i=1;i<=n;i++)ground[i]=max(ground[i],ground[i-1]-rise);
    for(let i=n-1;i>=0;i--)ground[i]=max(ground[i],ground[i+1]-rise);
    const levels=span(n,(_,i)=>{
       if(i===0||i===n)return ground[i];
       const avg=.28*ground[i]+.212*(ground[i-1]+ground[i+1])+
          .111*(ground[max(0,i-2)]+ground[min(n,i+2)])+
          .037*(ground[max(0,i-3)]+ground[min(n,i+3)]);
       return min(limits[i],max(ground[i]-.08,avg));
    });
    const count=i=>max(1,Math.ceil(abs(levels[i+1]-levels[i])/.17));
    return {pt,a,step,site,n,width,levels,surface,count};
};
// Beyond the south stair a short timber pier continues to the tidal
// edge. It follows the actual beach profile on both terrain grids.
W.kayaPier=(field,start)=>{
 let top=start;
 const line=span(108,t=>{
    const z=mix(1502.49,1539.818,t);
    const level=max(...[-3.31,0,3.31].map(x=>field.height(1190+x,z)))+.252;
    top=t?max(1.578,top-.059,level):start;
    return [1190,top,z];
 });
 return line;
};
function pier(m,field,lamps){
 const {timber,iron}=W.palette;
 const posts=W.islandStairs(field,3);
 const pts=W.kayaPier(field,posts.levels.at(-1));
 for(let i=0;i<pts.length;i++){
    const [x,y,z]=pts[i],w=i>=87?5.466:3.366;
    m.box(x,y-.266,z,w*2,.268,.338,shade(timber,.936+.119*sin(i*6.719)));
    for(const sign of [-1,1]){
       const a=x+sign*(w-.276);
       m.box(a,y-.353,z,.259,.457,.346,bronze);
       if(i%6===0||i===86||i===87){
          m.lathe(a,y-4.633,z,[[0,.253],[4.732,.31],[4.888,.23,iron],[5.663,.201],[5.722,.248,gilt],[5.775,.253],[5.851,.201]],timber,9);
          if(i%24===0||i===108)lamps.add(a,y+1.213,z,0,.572);
       }
       if(i>0&&i!==87){
          const [,h,v]=pts[i-1];
          for(const rise of [.533,.967])
             m.rod([a,y+rise,z],[a,h+rise,v],rise>.7?.063:.032,iron,6);
       }
    }
 }
 const [x,y,z]=pts.at(-1);
 for(let i=-2;i<=2;i++)m.box(x+i*1.731,y-.32,z,.192,1.39,.192,timber);
 for(const rise of [.531,1.023])m.box(x,y+rise,z,10.568,.081,.083,iron);
}
// Two planted retaining walls follow the shoulder of the southern stair.
// The upper and lower beds step back at the corners, exposing the masonry
// and leaving the long view to the pavilion open on the west side.
function forecourt(m,field,garden){
 const {box,lathe,tube}=m,{shrub,tuft,spire}=garden;
 const lite=field.n===513,rand=W.random(71311),range=(a,b)=>a+(b-a)*rand();
 const sage=[.326,.458,.241],evergreen=[.169,.314,.121],olive=[.381,.462,.169],
    blush=[.979,.642,.596],cream=[.991,.936,.761],violet=[.664,.465,.832];
 const shades=[sage,evergreen,olive],bloom=[cream,violet,blush];
 for(const s of [-1,1]){
    const X=u=>1190+s*u;
    // Low native planting leads to the rear colonnade without screening
    // the opening on the approach from the pavilion.
    const rear=W.random(s===1?82031:64567);
    for(let i=0;i<(lite?13:25);i++){
       const u=7.332+rear()*21.79,z=1380.582+rear()*2.232;
       shrub(X(u),field.height(X(u),z)-.238,z,1.491+rear()*2.841,1.184+rear()*1.347,
          shades[i%3],i%3?null:bloom[Math.floor(u*.368)%3],4);
    }
    for(const [u,z,h] of [[31.134,1440.32,12.724],[34.672,1443.61,9.191],[27.631,1448.411,6.956]]){
       const x=X(u+range(-.516,.516)),v=z+range(-1,1);
       spire(x,field.height(x,v)-.416,v,h*range(.923,1.103),range(.106,.139),evergreen);
    }
    for(const lower of [false,true]){
       const left=lower?8.131:6.582,right=lower?23.47:28.635;
       const back=lower?1442.771:1436.929,front=lower?1447.761:1442.719;
       const center=X((left+right)*.5),z=(back+front)*.5,w=right-left,d=front-back;
       const y=lower?field.height(X(14.8),back)+.393:29.928;
       // A dark soil plane is recessed between dressed coping stones.
       box(center,y-4.12,z,w,4.04,d,shade(blocks,.808));
       box(center,y-.197,z,w+.163,.222,d+.164,shade(limestone,.897));
       box(center,y+.021,z,w+.219,.074,d+.219,chalk);
       box(center,y+.083,z,w-.71,.023,d-.792,[.157,.114,.063,70]);
       for(const k of [-1,1]){
          box(center,y+.079,z+k*(d-.228)*.5,w+.212,.152,.384,limestone);
          box(center+k*(w-.229)*.5,y+.078,z,.386,.155,d-.613,limestone);
       }
       const posts=lower?2:3;
       for(let i=0;i<=posts;i++){
          const x=X(left+(right-left)*i/posts);
          box(x,y-3.883,front,.706,3.887,.628,limestone);
          box(x,y-.159,front,.829,.188,.793,shade(umber,.935));
          box(x,y+.026,front,.956,.246,.924,chalk);
       }
       // Bowls overflowing with white and rose flowers bracket the landing.
       if(!lower)for(const u of [left,right]){
          const x=X(u),h=y+.263;
          lathe(x,h,front,[[0,.511],[.116,.535],[.192,.348],[.371,.296,brass],
             [.463,.404],[.618,.612,brass],[1.106,.826],[1.238,.814,brass],
             [1.353,.72],[1.483,.931,brass],[1.577,.932],[1.592,.748,leaf],
             [1.414,.718],[1.414,0,shade(umber,.38)]],shade(enamel,1.086),lite?10:16);
          for(const k of [-1,1]){
             tube(W.path([[x+k*.641,h+.746,front],[x+k*1.013,h+.972,front],
                [x+k*.979,h+1.262,front],[x+k*.74,h+1.227,front]],3),.071,brass,5);
          }
          shrub(x,h+1.297,front,2.641,1.557,sage,cream,7);
          for(let i=0;i<7;i++){
             const a=i*TAU/7;
             tuft(x+.625*sin(a),h+1.137,front+.611*cos(a),range(.911,1.463),11,olive,i%3?blush:cream);
          }
       }
       // Willow-like trailing shoots root in pockets on the inside lip.
       // Use the wind-driven spray geometry already shared by the garden.
       for(const fraction of (lower?[.115,.73]:[.192,.61,.941])){
          const u=left+w*fraction+.446*s,number=lite?4:7;
          for(let i=0;i<number;i++){
             const a=i/(number-1);
             const len=range(.571,.943)+sin(PI*a)*range(.588,1.512);
             const x=X(u+(a-.5)*2.967);
             garden.sprite(x,y+.439-.471*len,front+.267,range(.564,1.13),len,
                range(-.39,.39),range(-.241,-.034),i%2?4:5,shades[i%3],olive,range(.91,1.25),true);
             if(i%2===0)shrub(x,y+.083,front-.164,1.57,.828,evergreen,i%4===2?cream:null,3);
          }
       }
       const n=Math.ceil(w/(lite?1.281:.857));
       for(let i=0;i<n;i++){
          const u=left+.423+(w-.846)*(i+.5)/n;
          const tone=bloom[(Math.floor(i*.149)+Number(lower))%3];
          const h=range(.921,1.656)+.323*sin(u*1.132);
          shrub(X(u),y-.063,back+range(1.23,2.123),range(1.971,3.647),h,shades[i%3],i%4===0?tone:null,4);
          shrub(X(u+range(-.38,.38)),y-.095,front-range(.643,1.967),range(1.589,2.453),range(.787,1.312),evergreen,i%4?tone:cream,4);
          for(let r=0;r<(lite?1:3);r++){
             tuft(X(u+range(-.339,.339)),y+.062,front-range(.301,d-.363),range(.729,1.276),10+r%3,sage,i%3?tone:cream);
          }
       }
    }
    // Stagger sprays below each terrace. Break up the contours without
    // covering the carved end blocks and the lights along the handrail.
    for(let i=0;i<(lite?45:99);i++){
       const u=range(6.83,32.118),z=range(u<24?1448.096:1443.135,1457.685);
       const x=X(u);
       tuft(x,field.height(x,z)-.141,z,range(.781,1.617),9+i%4,shades[i%3],bloom[Math.floor(u*.413)%3]);
    }
 }
}

// Salt wind keeps the pines on the island lower than the inland firs.
// Both graphics settings share the same leaders, limbs and silhouettes.
function cape(field){
 const grove=W.garden(field,9877651),gardenSite=W.kayaPlanting();
 const sites=[
    [997,1338,6.66],[990,1331,9.43],[984,1331,5.2],[1002,1324,8.1],
    [1011,1337,7.21],[1016,1325,6.2],[1048,1336,7.7],[1047,1352,9.3],
    [1023,1385,6.47],[1014,1389,8.11],[1016,1395,5.72],[991,1392,6.67],
    [979,1377,9.48],[973,1384,7.7],[983,1345,6.2],[990,1315,8.74],
    [1004,1304,10.9],[1014,1309,6.3],[1032,1293,10.69],[1043,1292,6.31],
    [1055,1274,8.9],[1065,1247,11.1],[1061,1236,7.33],[1071,1239,6.28],
    [1042,1255,9.33],[1038,1262,6.72],[1029,1255,10.67],[1048,1241,8.98],
    [1108,1288,11.5],[1126,1286,13.44],[1126,1342,12.6],[1124,1356,7.89],
    [1117,1361,9.3],[1139,1348,11.09],[1036,1415,8.45],[1046,1424,10.6]
 ];
 for(const [x,z,h] of sites){
    const room=h*.997,[u,v]=gardenSite(x,z,room);
    if(x!==u||z!==v||W.onKayaLanding(x,z,h)||W.kayaWalk(x,z)<5.+room)continue;
    const seed=389743*x+17*z,rng=W.random(seed);
    grove.shorePine(x,z,h,2.16+.294*sin(361.*rng()),.112+.211*rng(),seed);
 }
 const beds=grove.finish([1048,26,1331,167]);
 for(const m of beds)m.range=991;
 return beds;
}
// The low western knolls dry to honey grass. Put denser green
// patches in the sheltered folds and keep a few pale flower heads.
// The same basal points grow articulated bent grass at close range.
function heath(field){
 const lite=field.n===513;
 const bed=W.garden(field,3720012),buds=[];
 const guard=W.kayaPlanting();
 const valid=(x,z,r)=>{
    if(W.kayaWalk(x,z)<4.21+r||W.onKayaLanding(x,z,4.38+r))return false;
    const near=Math.hypot(x-1010,z-1360);
    if(near<18.3+r||near<29.5+r&&abs(x-1010-(z-1360))<8.1+r)return false;
    if(Math.hypot(x-1110,z-1230)<20.92+r)return false;
    if(abs(x-1190)<37.91+r&&abs(z-1410)<39.41+r||z>1435&&abs(x-1190)<9.38+r)return false;
    const [u,v]=guard(x,z,r);
    return x===u&&z===v;
 };
 const hills=[[1010,1360,86],[1110,1230,72],[1190,1410,84]];
 for(const [x0,z0,extent] of hills){
    const rng=W.random(x0*321983);
    for(let i=0;i<(lite?451:761);i++){
       const d=extent*Math.sqrt(.043+.957*rng()),a=i*2.399+1.2*rng();
       const x=x0+d*sin(a),z=z0+d*cos(a);
       if(!valid(x,z,2.04))continue;
       const warm=.5+.239*sin(.093*x+.144*z)+.241*cos(.107*z-.051*x);
       const slope=field.height(x-4,z)-field.height(x+4,z);
       const vane=.819+.448*sin(x*.214+z*.066)+.38*cos(z*.329+x*.277);
       if(vane<.019)continue;
       const roll=W.random(i*13577+z0),bloom=roll()<.074;
       const hue=warm+.041*slope+.32*(roll()-.5);
       const tint=hue<.372?[.288,.41,.126]:hue<.588?[.362,.422,.173]:hue<.771?[.551,.525,.24]:[.721,.616,.359];
       const size=clamp((.91+roll()*.838)*(.431+.641*vane),.93,2.181),k=.687+roll()*.549;
       const flower=bed.petals[roll()>.571?6:4];
       for(let j=0;j<(lite?5:8);j++){
          const angle=2.399*j+a,step=roll()*Math.sqrt(j);
          const u=x+step*(2.096*sin(angle)+.44*cos(angle)),v=z+step*(.431*sin(angle)+1.3*cos(angle));
          const sc=size*(.514+.714*roll());
          const [h,w]=W.surveyPair(field,u,v);
          if(h<3.84||h<w+1.14||!valid(u,v,sc))continue;
          const s=clamp(sc,.739,2.02);
          const col=shade(tint,k*(.706+roll()*.55));
          const kind=bloom&&j%2===0?10+(i%4):hue>.617?9:8;
          bed.tuft(u,h-.086*s,v,s,kind,col,flower);
          buds.push(u,h,v,s*1.083,j===4?2:j===3&&warm<.5?0:1,warm);
       }
    }
 }
 const parts=bed.finish([1098,26,1322,238]);
 if(parts.length){
   parts[0].groundCover=new Float32Array(buds);
   parts[0].range=421;
 }
 return parts;
}
function walks(m,field,lamps,bounds){
 const lite=field.n===513,random=W.random(631904),range=(a,b)=>a+random()*(b-a);
 const palm=W.repeats(W.palm(lite),bounds),garden=W.garden(field,898516);
 const {petals,green,olive,pine,shrub,tuft}=garden;
 const h=field.height;
 const {box,rod,lathe,tube}=m;
 const flower=i=>[petals[4],petals[6],petals[3],petals[1]][(i+20)%4];
 const junction=[...W.kayaCourt(),...W.kayaReturn(field)];
 // Distances include overhanging palm leaves. The joining path runs
 // across the upper garden below the stone stair, behind the shrine.
 const open=(x,z,r)=>!junction.some(p=>(p[0]-x)**2+(p[2]-z)**2<r*r);
 function walk(index){
    const {pt,a,step,site,n,width,levels,surface,count}=W.islandStairs(field,index,m);
    for(let i=0;i<n;i++){
       const y=levels[i],v=levels[i+1],mid=i+.5;
       const deep=max(y,v),bottom=min(deep-.741,surface(i,-width*.5),surface(i,width*.5))-1.411;
       const col=shade(index>=2?pavement:i%8?stone:cream,.89+.087*random());
       // Each slab spans the full width under the parapet. More
       // treads are cut wherever the local change of height requires it.
       const pieces=count(i);
       for(let j=0;j<pieces;j++){
          const at=(j+.5)/pieces,level=mix(y,v,at);
          const tread=(i+at)*step,run=step/pieces;
          site.box(0,bottom,tread,width,level-bottom,run+.002,col);
          if(index===3){
             // Pale inset side courses and fine green lines trace each
             // riser, including short cuts on the steepest part of the hill.
             const strip=(u,w,h,c)=>{
                const p=(s,k)=>site.p(u+s*w*.5,level+h,tread+k*run*.5);
                m.quad(p(-1,-1),p(-1,1),p(1,1),p(1,-1),c);
             };
             for(const s of [-1,1]){
                strip(3.867*s,.673,.017,shade(chalk,1.037));
                strip(3.417*s,.159,.019,enamel);
                if(!lite)strip(4.271*s,.109,.016,brass);
             }
          }
       }
       for(const s of [-1,1]){
          if(index===1&&n-i<8||index===2&&s===1&&i<10)continue;
          const u=s*(width*.5+.146),side=pt(u,deep,mid);
          box(...pt(u,bottom,mid),.456,deep+.221-bottom,step+.026,index>=2?limestone:cream,a);
          const rail=u*.986;
          rod(pt(rail,y+1.083,i),pt(rail,v+1.083,i+1),.079,bronze,6);
          if(!lite)rod(pt(rail,y+.863,i),pt(rail,v+.863,i+1),.026,gilt,4);
          if(i%16!==0)rod(pt(rail,deep+.157,mid),pt(rail,(y+v)*.5+1.084,mid),.086,cream,6,.059);
          if(i%16===0){
             lathe(...side,[[0,.622],[.293,.632],[.378,.477],[1.045,.372],[1.084,.453],[1.23,.469],[1.262,0]],cream,8);
             lamps.add(...pt(u,deep+1.253,mid),a,index===3?.842:.587);
          }
          // The upper fork beside the guardian is also a walking path.
          if(i%2===1||lite&&i%4===2)continue;
          const r=u+s*range(1.254,2.541);
          const [qx,,qz]=pt(r,0,mid);
          const sy=h(qx,qz);
          const color=shade(i%4?olive:green,range(.71,1.18));
          if(!W.onKayaLanding(qx,qz,2.1)&&open(qx,qz,3.952))shrub(qx,sy-.331,qz,range(2.21,4.11),range(1.261,2.621),color,i%10===4?flower(Math.floor(i/8)):null,4);
          const [fx,,fz]=pt(u+s*.777,0,mid);
          if(!W.onKayaLanding(fx,fz,.91)&&open(fx,fz,2.48))tuft(fx,h(fx,fz)-.071,fz,1.418,10+(i%3),green,flower(Math.floor(i/8)));
          if(i%24===8&&i>13&&i<n-12){
            const clearance=range(7.41,10.571);
            const [tx,,tz]=pt(u+s*clearance,0,i+range(-4.,3.5));
            const yaw=random()*TAU,size=min(range(.807,1.32),(abs(u)+clearance-2.362)/8.495);
            const tint=range(.842,1.086);
            if(open(tx,tz,2.451+8.495*size))palm.add(tx,h(tx,tz)-.446,tz,yaw,size,tint);
          }
       }
    }
 }
 for(let i=0;i<paths.length;i++)walk(i);
 // A shallow planting border follows the steps, with clear gaps for
 // the two routes up to the star and the axial approach to the temple.
 for(const [x,z,r] of [[1110,1230,21.921],[1190,1410,34.391]]){
    const round=x===1110;
    for(let i=0;i<(lite?236:541);i++){
       const a=TAU*random(),k=range(0.,9.13)+17.02*pow(random(),3.);
       const reach=round?r:1./max(abs(sin(a))/35.791,abs(cos(a))/28.487);
       const u=x+sin(a)*(reach+k);let v=z+cos(a)*(reach+k);
       if(W.kayaWalk(u,v)<4.717||v>1435&&abs(u-1190)<6.642)continue;
       // Transplant the old low shrubs below the new beds. Keep the
       // sequence of draws identical for all the trees farther down.
       if(!round&&v>1436&&v<1449&&abs(u-1190)<29.42)v+=11.6;
       const y=h(u,v),col=shade(i%3?olive:green,range(.63,1.19));
       if(i%4===0&&k>8.){
          const size=range(2.,5.37);
          shrub(u,y-.321,v,1.629*size,size,col,null,6);
          continue;
       }
       if(i%2)shrub(u,y-.29,v,range(1.12,3.84),range(1.12,2.91),col,i%9===1?flower(i):null,5);
       else tuft(u,y-.094,v,range(.879,1.716),10+(i%4),green,flower(Math.floor(a*1.91)));
    }
 }
 // Keep the north approach to the open portals clear of entire crowns,
 // including the fronds of the palms on the higher terrain grid.
 const gardenSite=W.kayaPlanting();
 const plant=(x,z,reach)=>{
    const [u,v]=gardenSite(x,z,reach);
    const margin=reach+5.71;
    if(v+reach<1320||v-reach>1391||abs(u-1190)>=margin)return [u,v];
    return [1190+(u<1190?-margin:margin),v];
 };
 for(let i=0;i<160;i++){
    let x=range(873.,1291.);
    const z=range(1091.,1519.);
    let y=h(x,z);
    if(y<.641||W.kayaWalk(x,z)<9.67||Math.hypot(x-1010,z-1360)<59.73)continue;
    if(x>1071.&&x<1141.&&z>1196&&z<1261||x>1145&&x<1236&&z>1374&&z<1446||z>1435&&abs(x-1190)<11.)continue;
    // Retain a clear path between both balustrades all the way
    // to Kaya. Move any stray trunk onto the nearby garden slope.
    if(W.onKayaLanding(x,z,4.526)){
       x+=x<916?-13.416:13.416;
       y=h(x,z);
       if(y<.641||W.kayaWalk(x,z)<8.61||W.onKayaLanding(x,z,4.526))continue;
    }
    if(i%3===1&&abs(x-1110)>66){
       const a=random()*TAU,size=range(.632,1.614),[u,v]=plant(x,z,size*8.52);
       palm.add(u,h(u,v)-.831,v,a,size,range(.736,.996));
    }else if(i%4===0){
       const size=range(5.891,13.46),[u,v]=plant(x,z,size);
       garden.tree(u,v,size,'oak',h(u,v),random()>.5?green:olive);
    }else{
       const size=range(6.74,15.43),radius=range(.074,.164),[u,v]=plant(x,z,size*radius*1.12);
       garden.spire(u,h(u,v),v,size,radius,i%3===2?pine:green);
    }
 }
 forecourt(m,field,garden);
 const parts=[palm.finish(),...garden.finish(bounds)];
 for(const p of parts)p.range=554;
 return parts;
}

// The court and room share one floor. Leave both portals clear as well as
// the rectangle x ±11.10, z ±7.65 where the visitor can turn and walk.
const hallX=1190,hallY=32.164,hallZ=1408.198;
const alabaster=[.942,.87,.739,12],lapis=[.075,.158,.223,70],jasper=[.604,.253,.164,70],
 pyrite=[.996,.732,.336,78],malachite=[.153,.496,.474,75],amber=[1.,.586,.193,9];
function inlaidFloor(m,lite){
 const x=hallX,y=hallY,z=hallZ;
 const flat=(u,v,w,d,h,col)=>m.quad([x+u-w/2,y+h,z+v-d/2],[x+u+w/2,y+h,z+v-d/2],
    [x+u+w/2,y+h,z+v+d/2],[x+u-w/2,y+h,z+v+d/2],col);
 m.box(x,y-.027,z,40.16,.027,23.628,alabaster);
 for(const sign of [-1,1]){
    // Level sills, edged with narrow bands of brass.
    m.box(x,y-.029,z+sign*12.651,10.291,.032,1.696,limestone);
    for(const u of [11.96,12.209,13.275])flat(0,sign*u,10.292,u===12.209?.151:.037,.008,u===12.209?lapis:pyrite);
    for(const [u,w,c] of [[6.148,.491,lapis],[6.571,.123,jasper],[6.806,.091,brass]]){
       flat(0,sign*u,26.701,w,.006,c);
       flat(sign*(u+7.02),0,w,2*u+w,.007,c);
    }
    for(const s of [-1,1]){
       for(const [u,w,col] of [[3.721,.112,lapis],[3.479,.072,brass]])
          flat(sign*u,s*9.132,w,5.357,.008,col);
       flat(sign*9.791,s*4.24,5.474,2.302,.012,shade(limestone,.847));
       flat(sign*9.791,s*4.24,5.216,2.083,.015,alabaster);
    }
    // A chain of diamonds runs beside the star and across the doorways.
    for(let j=-21;j<=21;j++){
       const u=j*.617,v=sign*6.148;
       m.quad([x+u-.296,y+.011,z+v],[x+u,y+.011,z+v-.197],
          [x+u+.296,y+.011,z+v],[x+u,y+.011,z+v+.197],j%3?malachite:pyrite);
    }
 }
 const polar=(r,a,h=.019)=>[x+sin(a)*r,y+h,z+cos(a)*r];
 const count=lite?64:96;
 // Narrow, coplanar courses form the mosaic instead of a raised plinth.
 for(const [a,b,c] of [[.001,.924,lapis],[.924,1.033,pyrite],[1.033,4.311,lapis],
    [4.311,4.399,pyrite],[4.399,4.692,malachite],[4.692,4.782,brass],
    [4.782,5.432,lapis],[5.432,5.576,pyrite],[5.576,5.651,jasper]]){
    for(let i=0;i<count;i++){
       const u=i*TAU/count,v=(i+1)*TAU/count;
       m.quad(polar(a,u),polar(b,u),polar(b,v),polar(a,v),c);
    }
 }
 const pt=(r,a)=>polar(r,a,.026);
 for(let j=0;j<16;j++){
    const a=TAU*j/16,b=a+PI/16;
    const tip=pt(j%2?3.459:4.281,a),root=pt(1.058,a);
    for(const s of [-1,1]){
       const edge=pt(1.941,a+s*.188);
       m.tri(root,edge,tip,s<0?pyrite:j%2?jasper:alabaster);
       m.tri(edge,tip,pt(4.282,a+s*.169),s<0?enamel:malachite);
    }
    for(const p of [a,b]){
       const l=pt(5.112,p-.092),r=pt(5.112,p+.092);
       m.tri(l,r,pt(4.822,p),jasper);
       m.tri(l,r,pt(5.397,p),alabaster);
    }
    m.tri(pt(.91,a),pt(.336,b),pt(.002,b),pyrite);
    m.tri(pt(.91,a+PI/8),pt(.336,b),pt(.002,b),brass);
 }
}
// Daylight reaches the room through eight open, bronze-latticed windows.
// The grille and the splayed lining are visible from the colonnade too.
function highWindow(){
 const m=W.craft(),{box,rod}=m;
 for(const s of [-1,1]){
    box(s*1.606,0,0,.135,3.91,1.089,limestone);
    box(s*1.229,.154,0,.083,3.678,.141,brass);
    for(const k of [-1,1]){
       box(s*1.712,-.146,k*.584,.303,4.202,.324,chalk);
       box(0,s*1.968+1.954,k*.583,3.978,.238,.451,limestone);
       box(0,s*1.817+1.954,k*.514,3.272,.082,.189,brass);
    }
    for(const v of [.943,2.969]){
       rod([s*1.242,v,0],[0,v-.82,0],.047,brass,5);
       rod([s*1.242,v,0],[0,v+.82,0],.047,brass,5);
    }
 }
 box(0,.101,0,.075,3.714,.159,brass);
 box(0,1.917,0,3.212,.075,.159,brass);
 emblem(m,0,1.955,0,.633,0);
 m.tube(span(20,t=>[.646*sin(TAU*t),1.955+.646*cos(TAU*t),.016]),.052,leaf,6);
 for(const s of [-1,1]){
    for(const k of [-1,1]){
       const arc=span(10,t=>[s*(.786+.291*cos(PI*t)),1.955+k*(.649+.374*sin(PI*t)),0]);
       m.tube(arc,.031,brass,5);
       rod(arc[0],[s*1.222,1.955+k*.676,0],.032,brass,5);
       rod(arc.at(-1),[s*.408,1.955+k*.491,0],.036,brass,5);
    }
 }
 return m;
}
// Galleries on each side of the central mosaic. Timber ribs cross the
// ceiling over fluted green columns with gilded lotus capitals.
function templeColumn(lite){
 const m=W.craft(),n=lite?12:20;
 m.box(0,0,0,2.219,.241,2.219,shade(limestone,.863));
 m.lathe(0,.24,0,[[0,1.05],[.157,1.048],[.255,.944,chalk],[.472,.893],[.54,.937,pyrite],
    [.63,.957],[.716,.784],[.871,.831,brass],[.887,.769],[12.423,.606,enamel],
    [12.53,.749,pyrite],[12.646,.719],[12.788,.816,brass],[13.521,1.022,malachite],
    [13.781,1.182],[13.921,1.213,leaf],[14.199,1.146],[14.201,0]],limestone,n);
 for(let j=0;j<n;j++){
    const a=j*TAU/n,at=(r,h,u=0)=>[r*sin(a+u),h,r*cos(a+u)];
    m.rod(at(.749,1.119),at(.599,12.664),.096,shade(malachite,.807+.174*cos(3*a)),5,.063);
    // Cast water-leaf sabots rise from the base of the inner shaft.
    const peak=at(.832,j%2?1.826:2.356),knee=at(.932,1.496);
    for(const side of [-1,1]){
       const edge=at(.834,1.446,side*PI/n);
       m.tri(at(.879,1.174),edge,knee,side<0?brass:leaf);
       m.tri(edge,peak,knee,side<0?leaf:brass);
    }
    const top=at(1.175,13.986),root=at(.799,12.94),rib=at(1.17,13.681);
    for(const s of [-1,1]){
       const edge=at(.974,13.618,s*PI/n);
       m.tri(edge,rib,top,s<0?leaf:brass);
       m.tri(edge,rib,root,s<0?brass:leaf);
    }
 }
 m.loop(0,1.161,0,.848,.069,leaf,n*2,5);
 m.loop(0,12.559,0,.693,.064,brass,n*2,5);
 m.box(0,14.39,0,2.251,.226,2.251,limestone);
 m.box(0,14.606,0,2.417,.283,2.417,chalk);
 return m;
}
function cedarSeat(){
 const m=W.craft(),{box,lathe}=m;
 for(const u of [-1.569,1.569])for(const v of [-.299,.299]){
    lathe(u,0,v,[[0,.143],[.071,.136],[.139,.096],[.283,.091],[.399,.147]],brass,7);
 }
 box(0,.379,0,3.774,.204,.938,cedar);
 box(0,.432,.472,3.61,.035,.032,pyrite);
 box(0,.571,0,3.542,.126,.876,shade(enamel,1.071));
 for(const s of [-1,1]){
    box(s*1.824,.548,0,.148,.327,.948,cedar);
    m.rod([s*1.824,.877,-.512],[s*1.824,.877,.512],.083,brass,8);
 }
 return m;
}
// A freestanding sun on the eastern altar echoes the pediments. Each
// wing has overlapping rows of folded gold and enamel flight feathers.
// A cast amber lens sits proud of the gilt disc. Vary thickness at the
// edge and across the glass, keeping the warm centre visible in shade.
function sunLens(m,pos,lite){
 const count=lite?24:48;
 let previous;
 for(const [r,d,k] of [[.852,.701,0],[.801,.765,.162],[.739,.793,.487],
    [.561,.834,.701],[.373,.866,.876],[.182,.884,.957],[.0,.891,1]]){
    const row=m.count();
    for(let i=0;i<count;i++){
       const a=TAU*i/count;
       const hue=k+.091*r*(cos(12*a)+.347*sin(5*a+.73))+r*.111*cos(a+.43);
       const tone=[.714+.361*hue,.312+.481*hue,.087+.543*hue*hue,9];
       m.vertex(pos(r*sin(a),r*cos(a),d),[-1,0,0],tone);
    }
    if(previous!==undefined)m.bridge(previous,row,count);
    previous=row;
 }
}
// A cloth under the hammered bowl, folded over the front of the cedar
// table. Each pleat carries its gold weft into the hanging fringe.
function offeringCloth(m,p,lite){
 const linen=[.489,.128,.091,29],light=[.764,.359,.173,29];
 const n=lite?16:32;
 const point=(t,h)=>{
    const x=(t-.5)*1.588,k=sin(t*PI*6+.33)+.347*sin(t*PI*16);
    const fold=.036*k*(1+h*.76);
    return p(x*(1.-.038*h),1.615-h*(.697+.063*sin(PI*t)+.032*k),5.879+fold-.046*h);
 };
 const hem=(t)=>p((t-.5)*1.588,1.612,4.529);
 for(let j=0;j<n;j++){
    const a=j/n,b=(j+1)/n;
    const trim=min(j,n-1-j)<=n/16;
    m.quad(hem(a),hem(b),point(b,0),point(a,0),trim?pyrite:linen);
    for(const [h,k,col] of [[0,.727,linen],[.727,.762,leaf],[.762,.851,light],[.851,.901,pyrite],[.901,1,linen]]){
       m.quad(point(a,h),point(b,h),point(b,k),point(a,k),trim?brass:col);
    }
    const end=point(a,1);
    m.rod(end,[end[0]+.007,end[1]-.103-.039*cos(j*2.11),end[2]+.013],.013,leaf,4,.022);
 }
}
// Small white flowers, cut as folding petals around ochre stamens.
function blossom(m,x,y,z,r,angle){
 const ivory=[.994,.911,.742,0],rose=[.894,.627,.434,0];
 for(let i=0;i<5;i++){
    const a=angle+i*TAU/5;
    const pt=(d,w,h)=>[x+r*(sin(a)*d+cos(a)*w),y+h*r,z+r*(cos(a)*d-sin(a)*w)];
    const heel=pt(.0,.0,0),tip=pt(.958,0,.331),ridge=pt(.49,0,.322);
    for(const s of [-1,1]){
       const edge=pt(.622,.36*s,.184);
       m.tri(heel,edge,ridge,s<0?rose:ivory);m.tri(edge,tip,ridge,ivory);
    }
 }
 m.ball(x,y+.23*r,z,.27*r,.213*r,.27*r,pyrite,6,3);
}

function wingedSun(m,face,lite){
 const {p}=face,{tube,ball,tri,rod}=m;
 const h=5.336;
 const pos=(u,v,d=0)=>p(u,h+v,3.198+d);
 const pt=(r,a,d)=>pos(sin(a)*r,cos(a)*r,d);
 const ring=(r,d,w,col)=>tube(span(lite?36:60,t=>pt(r,t*TAU,d)),w,col,7);
 for(const s of [-1,1]){
    const reach=t=>2.619+4.53*t;
    const arch=t=>1.213+1.323*t+.503*sin(t*PI);
    for(let j=0;j<3;j++){
       const n=(lite?9:13)+2*j;
       const fluke=(t,y,r)=>pos(s*(reach(t)+y*(.221+.527*t)),arch(t)-j*.94*(1.-.413*t)-y*(1.15+.071*j),r-.546*t*t+.092*j);
       for(let i=0;i<n;i++){
          const t=i/n,u=(i+1)/n;
          const a=fluke(t,.0,.031),b=fluke(u,.0,.031);
          const c=fluke((t+u)*.5,1.239,.091),ridge=fluke((t+u)*.5,.473,.213);
          const l=fluke(t,.814,.081),r=fluke(u,.813,.081);
          const tone=j===0?pyrite:j===1?malachite:i%2?brass:leaf;
          tri(a,b,ridge,tone);
          tri(a,l,ridge,shade(tone,1.136));tri(b,r,ridge,shade(tone,.732));
          tri(ridge,l,c,tone);tri(ridge,r,c,shade(tone,.843));
          rod(a,l,.024,pyrite,4,.014);
          if(!lite){
             rod(ridge,c,.019,j===1?leaf:brass,4,.008);
             for(const edge of [l,r]){
                const from=lerp(ridge,c,.321),to=lerp(edge,c,.633);
                rod(from,to,.012,j===1?leaf:brass,3,.006);
             }
          }
       }
    }
    tube(span(15,t=>pos(s*reach(t),arch(t)+.028,-.536*t*t+.043)),.131,pyrite,7);
    tube(span(18,t=>pos(s*(2.612+t*4.858),arch(t)-2.742+1.172*t,.256-.459*t*t)),.084,brass,6);
    // A paired, scrolled support carries the disc above the altar.
    const strut=[[.683,-2.472],[.809,-2.839],[1.547,-3.096],[2.192,-2.772],
       [2.046,-2.452],[1.768,-2.612],[1.616,-3.172],[.683,-3.696]];
    tube(W.path(strut.map(([u,v])=>pos(u*s,v)),4),.142,pyrite,8);
 }
 for(let j=0;j<40;j++){
    const a=j*TAU/40;
    const peak=pt(j%2?2.753:3.019,a,.023);
    const base=pt(1.769,a,.383);
    for(const s of [-1,1])tri(peak,base,pt(1.693,a+s*.079,.073),s<0?pyrite:brass);
 }
 ball(...pos(0,0),1.881,1.881,.516,brass,32,15,-PI*.5);
 ring(2.657,-.036,.118,brass);ring(2.782,-.043,.043,pyrite);
 ring(1.869,.121,.122,pyrite);ring(1.442,.376,.119,malachite);
 ball(...pos(0,0,.364),1.314,1.314,.457,pyrite,32,16,-PI*.5);
 ring(.916,.696,.052,brass);
 sunLens(m,pos,lite);
 ring(.844,.724,.026,leaf);
 for(let i=0;i<16;i++){
    const a=TAU*i/16;
    rod(pt(.832,a,.744),pt(.762,a,.799),.039,pyrite,5,.019);
 }
 for(let i=0;i<24;i++){
    const a=TAU*i/24;
    ball(...pt(1.637,a,.334),.089,.093,.092,i%2?leaf:amber,7,4);
 }
}
// A pair of turned bronze lamps and an amphora of long olive sprays.
function templeLamp(lite){
 const m=W.craft(),{rod,lathe,loop}=m;
 lathe(0,0,0,[[0,.532],[.104,.533],[.214,.387],[.267,.43,pyrite],
   [.336,.283],[.706,.141],[1.167,.09],[1.212,.182],[1.438,.138],[1.493,.29,leaf],
   [1.528,.256],[1.918,.803],[1.997,.874],[2.049,.801,pyrite],[2.103,.526],
   [2.226,.341],[2.712,.191],[2.831,.416,leaf],[2.91,.49],
   [3.734,.368,amber],[3.844,.631],[4.073,.238],[4.287,.093],[4.297,0]],brass,lite?10:16);
 amberGlass(m,0,0,0,[[2.891,.497,.11],[3.013,.489,.544],[3.318,.467,1.118],
    [3.639,.406,.619],[3.775,.382,.074]],16);
 for(let i=0;i<8;i++){
    const a=TAU*i/8;
    rod([.51*sin(a),2.894,.51*cos(a)],[.502*sin(a+.393),3.33,.502*cos(a+.393)],.022,brass,5);
    rod([.399*sin(a),3.763,.399*cos(a)],[.502*sin(a+.393),3.33,.502*cos(a+.393)],.022,brass,5);
    rod([.512*sin(a),2.9,.512*cos(a)],[.414*sin(a),3.732,.414*cos(a)],.033,brass,5);
 }
 loop(0,3.361,0,.487,.025,pyrite,16,5);
 loop(0,1.983,0,.875,.042,leaf,16,5);
 loop(0,.367,0,.27,.034,leaf,12,4);
 return m;
}
function oliveJar(lite){
 const m=W.craft(),random=W.random(6428071);
 m.lathe(0,0,0,[[0,.306],[.116,.332],[.251,.271],[.642,.501],[1.148,.569],[1.275,.532,malachite],
    [1.329,.501,pyrite],[1.591,.226],[1.862,.248],[1.914,.318,pyrite],
    [1.972,.285],[1.972,.212],[1.512,.169,lapis],[1.512,0]],jasper,lite?10:17);
 for(const s of [-1,1])m.tube(W.path([[s*.463,1.294,0],[s*.732,1.571,0],[s*.637,1.817,0],[s*.226,1.811,0]],5),.067,brass,6);
 const olive=[.245,.329,.142,7],sage=[.53,.61,.357,7];
 for(let j=0;j<(lite?7:12);j++){
    const a=j*2.389,h=1.516+1.226*random(),r=.341+.816*random();
    const q=(t,l=0,v=0,w=0)=>[(r*t*t+w)*sin(a)+l*cos(a),1.761+h*t+v,(r*t*t+w)*cos(a)-l*sin(a)];
    m.tube(span(6,t=>q(t)),t=>.032-.023*t,shade(cedar,.713),4);
    if(j%3!==2){
       blossom(m,...q(1),.201+.051*cos(a),a);
       if(!lite)blossom(m,...q(.943,-.159,.036,.031),.164,a+1.027);
    }
    for(let i=0;i<(lite?6:11);i++){
       const t=1.-i*(lite?.121:.067),s=i%2?1:-1;
       const l=.272+.151*random(),d=.234*random();
       const base=q(t),tip=q(t,s*l,.412-l*.636,d),ridge=q(t,s*l*.53,.196,d*.5);
       for(const k of [-1,1]){
          const edge=q(t,s*l*.481,.091,k*.107+d*.5);
          m.tri(base,edge,ridge,olive);m.tri(tip,ridge,edge,k<0?sage:olive);
       }
    }
 }
 return m;
}
// A ring of hanging oil cups lights the compass rose. The anchor rods
// and the bottoms of the bowls are visible when looking up from below.
function corona(m,lite){
 const x=hallX,y=hallY,z=hallZ;
 const point=(r,h,a)=>[x+r*sin(a),y+h,z+r*cos(a)];
 const {rod,loop,lathe}=m;
 const n=lite?12:16;
 for(const [r,h,t,c] of [[3.116,8.17,.098,pyrite],[3.116,8.613,.081,leaf],[2.923,8.419,.072,brass],
    [1.524,7.724,.079,pyrite],[1.524,8.11,.061,leaf]]){
    loop(x,y+h,z,r,t,c,n*3,6);
 }
 lathe(x,y,z,[[6.118,0],[6.431,.219],[6.526,.182],[6.833,.673,amber],
    [7.417,.914,amber],[7.573,1.03],[7.676,.834,leaf],[7.983,.343],[8.166,.192],
    [8.347,.428],[8.561,.123],[15.473,.081],[15.627,.513]],brass,n);
 // The ribs follow the bowl so that the metal stays above the curved
 // shade even at eye level directly underneath it.
 const shadeProfile=[[6.503,.207,.096],[6.647,.452,.674],[6.842,.704,1.181],
    [7.075,.857,.972],[7.297,.937,.531],[7.483,.992,.138]];
 amberGlass(m,x,y,z,shadeProfile,n*2);
 loop(x,y+6.638,z,.451,.032,brass,n*2,5);
 loop(x,y+7.434,z,.979,.061,pyrite,n*2,5);
 for(let j=0;j<n;j++){
    const a=j*TAU/n;
    m.tube(shadeProfile.map(([h,r])=>point(r+.014,h,a)),.027,brass,5);
    const q=(h,b=0)=>point(3.116,h,a+b);
    rod(q(7.662),q(7.437),.022,brass,4);
    m.ball(...q(7.379),.064,.139,.064,leaf,6,4);
    rod(point(1.524,7.724,a),point(1.524,8.11,a),.041,leaf,4);
    rod(point(3.116,8.098,a),point(3.116,8.825,a),.068,brass,5);
    rod(point(3.116,8.15,a),point(3.116,8.618,a+TAU/n),.043,leaf,4);
    if(j%2===0){
       rod(point(.429,7.907,a),point(3.131,8.27,a),.072,brass,6);
       rod(point(3.116,8.598,a),point(.181,13.773,a),.04,brass,5);
    }
    lathe(...point(3.116,7.669,a),[[0,0],[.257,.258],[.392,.259,amber],[.51,.116],
       [.903,.086],[1.057,.293],[1.113,.263],[1.424,.191,amber],[1.553,.292],[1.763,.016]],brass,8);
 }
}
function altarWall(m,wall,east,lite){
 const {box,p}=wall;
 // Slab joints continue to the wall through a low, three-step dais.
 for(const [y,w,h,t,col] of [[0,12.014,.192,7.412,shade(limestone,.82)],
    [.19,11.35,.183,6.961,chalk],[.371,10.793,.19,6.508,limestone]]){
    box(0,y,t*.5,w,h,t,col);
    box(0,y+h-.067,t,w,.048,.082,shade(brass,.879));
 }
 // Two ranks of inset panels in cut stone, lapis and gilt.
 box(0,.528,.126,18.758,9.759,.462,shade(soffit,.866));
 for(let j=-4;j<=4;j++){
    const u=j*2.026;
    box(u,.809,.397,1.994,8.682,.117,j%2?lapis:shade(lapis,1.19));
    box(u-1.013,.702,.477,.081,8.926,.112,brass);
    palmette(m,p,u,8.169,.498,1.07,true);
    if(j!==0)palmette(m,p,u,1.08,.486,.809);
 }
 for(const [y,w,h,t,c] of [[.67,18.966,.274,.671,limestone],[8.026,18.472,.071,.542,pyrite],
    [9.487,18.983,.123,.586,pyrite],[9.679,19.202,.344,.743,limestone],
    [10.024,19.636,.182,.905,chalk]]){
    box(0,y,t*.5,w,h,t,c);
 }
 for(const s of [-1,1]){
    box(s*9.384,.282,.449,.582,9.492,.563,chalk);
    box(s*9.328,.531,.728,.115,8.914,.151,leaf);
 }
 if(east){
    box(0,.558,3.197,6.592,.169,2.095,shade(chalk,.83));
    box(0,.72,3.197,6.174,.809,1.827,enamel);
    box(0,1.512,3.197,6.591,.18,2.194,chalk);
    box(0,1.69,3.197,6.648,.093,2.261,pyrite);
    for(let j=-4;j<=4;j++)rosette(m,p,j*.639,1.107,4.117,.25,8,pyrite);
    wingedSun(m,wall,lite);
 }else{
    // The star faces the sun across the room and repeats the pavilion.
    const rim=(r,d,w,c)=>m.tube(span(lite?32:52,t=>p(r*sin(t*TAU),5.207+r*cos(t*TAU),d)),w,c,6);
    emblem(m,...p(0,5.207,1.609),3.479,PI*.5);
    for(const [r,d,w,c] of [[3.384,1.572,.093,leaf],[3.616,1.384,.082,brass],
       [3.91,1.196,.074,malachite],[4.012,1.189,.031,pyrite]])rim(r,d,w,c);
    for(let j=0;j<24;j++){
       const a=TAU*j/24;
       m.rod(p(3.386*sin(a),5.207+3.386*cos(a),1.557),p(3.92*sin(a),5.207+3.92*cos(a),1.196),.047,leaf,5);
       if(j%3===0)m.rod(p(3.92*sin(a),5.207+3.92*cos(a),.416),p(3.92*sin(a),5.207+3.92*cos(a),1.205),.069,brass,6);
    }
    for(const s of [-1,1])for(let i=0;i<2;i++){
       const u=s*(5.817+i*1.912);
       palmette(m,p,u,2.112,.521,1.331,true,true);
       rosette(m,p,u,5.253,.577,.748,10,leaf);
       palmette(m,p,u,6.261,.521,1.307,true);
    }
 }
 // A low cedar offering table with a hammered dish and a line of votives.
 for(const s of [-1,1])for(const k of [-1,1]){
    m.lathe(...p(2.541*s,.559,5.147+.439*k),[[0,.182],[.143,.131],[.441,.084],[.78,.151],[.93,.189]],brass,8);
 }
 box(0,1.422,5.147,5.736,.174,1.278,cedar);
 box(0,1.513,5.777,5.748,.04,.046,leaf);
 offeringCloth(m,p,lite);
 m.lathe(...p(0,1.614,5.133),[[0,.391],[.109,.343],[.298,.811],[.391,.821,pyrite],[.351,.742],[.121,0]],brass,22);
 for(let j=-4;j<=4;j++){
    if(!j)continue;
    const u=Math.sign(j)*(.912+.389*abs(j)),h=.119+.066*(j*j%5);
    m.lathe(...p(u,1.596,5.145),[[0,.141],[.064,.181],[.119,.145],[.142,.123],[h+.093,.119,chalk],[h+.104,0]],brass,9);
    m.ball(...p(u,h+1.828,5.145),.046,.143,.059,amber,7,4);
    if(abs(j)===1){
       for(let i=0;i<3;i++)blossom(m,...p(Math.sign(j)*(.849+.103*i),1.636,5.434-.282*i),.136,.71*i);
    }
 }
}
function sunChamber(lite){
 const bounds=[hallX,40.23,hallZ,25.6],m=W.craft();
 const {box}=m,{plane}=W.architecture(m);
 const x=hallX,y=hallY,z=hallZ,aisle=8.68;
 const column=W.repeats(templeColumn(lite),bounds),window=W.repeats(highWindow(),bounds),
    jars=W.repeats(oliveJar(lite),bounds),lamps=W.repeats(templeLamp(lite),bounds),
    seats=W.repeats(cedarSeat(),bounds);
 inlaidFloor(m,lite);corona(m,lite);
 for(const s of [-1,1]){
    const yaw=-s*PI*.5;
    const side=plane(x+s*19.934,y,z,yaw);
    altarWall(m,side,s>0,lite);
    for(const j of [-1.5,-.5,.5,1.5])window.add(x+s*20.594,y+10.498,z+j*5.982,yaw);
    const a=s===1?PI:0;
    const wall=plane(x,y,z+s*11.824,a);
    wall.box(0,13.299,.059,40.128,2.217,.292,shade(enamel,.717));
    wall.box(0,13.322,.332,40.076,.197,.472,limestone);
    wall.box(0,13.547,.382,40.03,.059,.203,leaf);
    wall.box(0,15.302,.292,40.03,.061,.203,leaf);
    for(let j=-9;j<=9;j++){
       if(j%2)palmette(m,wall.p,2.041*j,13.822,.219,1.13,true);
       else rosette(m,wall.p,2.041*j,14.485,.217,.486,10,leaf);
    }
    for(const k of [-1,1]){
       // The ends of the leaves stop before the seats. Keep a clear
       // aisle at either side of the step up to the altars.
       const u=k*15.318;
       wall.box(u,.03,.084,8.927,13.287,.393,shade(limestone,.916));
       wall.box(u,1.016,.312,7.914,10.873,.116,shade(enamel,.756));
       wall.box(u,1.277,.387,7.394,10.336,.092,shade(soffit,.831));
       for(const sign of [-1,1]){
          wall.box(u+sign*3.674,1.233,.443,.094,10.426,.063,leaf);
          wall.box(u+sign*4.042,0,.344,.479,13.31,.517,limestone);
          wall.box(u+sign*4.042,0,.347,.693,.981,.761,shade(umber,.927));
          palmette(m,wall.p,u+sign*2.289,1.536,.473,1.171);
       }
       // Cut stone wreaths around the rosettes on the ends of the room.
       for(const r of [2.437,2.598]){
          m.tube(span(32,t=>wall.p(u+sin(t*TAU)*r,6.436+cos(t*TAU)*r,.544)),.084,r<2.5?leaf:limestone,5);
       }
       rosette(m,wall.p,u,6.436,.446,2.373,12,shade(chalk,1.049));
       seats.add(...wall.p(u,0,1.321),a);
       jars.add(...wall.p(u+k*2.909,0,1.866),a,.836);
       lamps.add(...wall.p(u-k*2.876,0,1.436),a,.754);
       column.add(x+s*13.921,y,z+k*aisle,0,1,.971+.037*s*k);
       lamps.add(...side.p(k*4.23,.564,5.417),yaw,.981);
       jars.add(...side.p(k*6.381,0,3.639),yaw,.914);
    }
    box(x+s*13.921,y+14.818,z,1.127,1.09,23.712,shade(cedar,.821));
    box(x+s*13.921,y+14.777,z,1.241,.102,23.713,brass);
    box(x,y+14.884,z+s*aisle,40.165,.996,.747,shade(cedar,.816));
    box(x,y+14.841,z+s*aisle,40.164,.094,.812,enamel);
 }
 const panel=W.craft(),pitch=3.992,step=3.931;
 coffer(panel,0,0,0,pitch,step,lite);
 panel.box(0,.286,0,pitch-.843,.091,step-.841,lapis);
 const down=(u,v,d)=>[u,.257-d,v];
 rosette(panel,down,0,0,0,.923,10,leaf);
 for(const s of [-1,1])for(const k of [-1,1]){
    const corner=down(s*1.462,k*1.431,.026);
    const tip=down(s*.854,k*.841,.054);
    panel.tri(corner,down(s*1.173,k*1.462,.011),tip,brass);
    panel.tri(corner,down(s*1.454,k*1.121,.011),tip,leaf);
 }
 panel.box(-pitch*.5,-.058,0,.134,.506,step,shade(cedar,.784));
 panel.box(0,-.061,-step*.5,pitch,.507,.138,shade(cedar,.784));
 const bays=W.repeats(panel,bounds);
 for(let i=-5;i<5;i++)for(let j=-3;j<3;j++){
    bays.add(x+(i+.5)*pitch,y+15.458,z+(j+.5)*step);
 }
 const parts=[m.finish({key:'mosaic',bounds}),...[column,window,lamps,seats,jars,bays].map(r=>r.finish())];
 // The enclosing walls and roof still cast exterior shadows at long range.
 for(const part of parts)part.range=226;
 return W.labelled('baal-interior',...parts);
}

W.island=field=>{
 const bounds=[1080,31,1312,314],lite=field.n===513;
 const lampModel=W.kayaLamp();
 function parts(place,make){
    const baal=make===temple,area=baal?[1190,47,1410,51]:[1110,51,1230,32];
    const m=W.craft(),pillars=W.repeats(baal?corinthian(lite):shaft(lite),area);
    const lamps=W.repeats(baal?porchLantern():lampModel,area);
    make(m,pillars,lamps,lite);
    return W.labelled(place,m.finish({key:'mosaic',bounds:area}),pillars.finish(),lamps.finish());
 }
 const m=W.craft(),lamps=W.repeats(lampModel,bounds);
 pier(m,field,lamps);
 const plants=walks(m,field,lamps,bounds);
 return [...parts('baal-temple',temple),...sunChamber(lite),...parts('starlight-pavilion',rotunda),
    m.finish({key:'mosaic',bounds}),lamps.finish(),...plants,...cape(field),...heath(field)];
};
})();
