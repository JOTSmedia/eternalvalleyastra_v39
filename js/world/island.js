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
// Deep-set, closed doors within a stepped limestone reveal.
function portal(m,face,lite){
 const {p,box}=face;
 const band=(u,v,d,w,h,t,c)=>box(u,v-h*.5,d,w,h,t,c);
 const ring=(u,v,d,r,t,c,n=18)=>m.tube(span(n,a=>p(u+r*sin(TAU*a),v+r*cos(TAU*a),d)),t,c,5);
 const stud=(u,v,d,r,c=brass)=>m.tube([p(u,v,d-.012),p(u,v,d+.063)],[r,r*.731],c,7,true);
 box(0,0,.198,11.89,13.334,.559,shade(cedar,.63));
 for(const sign of [-1,1]){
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
 // The enclosed chamber steps out of a low course of darker stone.
 box(cx,d,cz-1.802,42.221,17.93,25.732,blocks);
 for(const [v,w,t,r,col] of [[.0,42.961,26.445,.821,shade(blocks,.761)],
   [.82,43.061,26.557,.212,limestone],[1.025,42.716,26.225,.358,shade(blocks,.811)],
   [1.379,42.851,26.341,.137,limestone],[16.126,42.855,26.373,.264,umber],
   [16.384,43.195,26.697,.387,limestone],[16.77,43.643,27.147,.265,chalk],
   [17.012,43.923,27.447,.91,soffit]]){
    box(cx,d+v,cz-1.802,w,r,t,col);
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
    for(const i of [-3,-2,2,3])pilaster(end,i*6.751);
    portal(m,end,lite);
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
    for(let i=-25;i<=25;i++)rod(line(.073,i*1.011,.032),line(33.093,i*1.011,.032),.158,shade(terra,1.064+.159*random()),7);
    box(cx+s*32.53,base-.268,cz,1.11,.449,51.721,shade(limestone,.822));
    box(cx+s*32.641,base+.157,cz,.894,.114,51.797,brass);
 }
 rod([cx,h+16.724,cz-25.379],[cx,h+16.724,cz+25.379],.428,shade(terra,1.129),10);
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
          site.box(0,bottom,(i+at)*step,width,level-bottom,step/pieces+.002,col);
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
             lamps.add(...pt(u,deep+1.253,mid),a,.587);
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
       const u=x+sin(a)*(reach+k),v=z+cos(a)*(reach+k);
       if(W.kayaWalk(u,v)<4.717||v>1435&&abs(u-1190)<6.642)continue;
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
 const plant=W.kayaPlanting();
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
 const parts=[palm.finish(),...garden.finish(bounds)];
 for(const p of parts)p.range=554;
 return parts;
}

W.island=field=>{
 const bounds=[1080,31,1312,314],lite=field.n===513;
 const lampModel=W.kayaLamp();
 function parts(place,make){
    const baal=make===temple,area=baal?[1190,47,1410,51]:[1110,51,1230,32];
    const m=W.craft(),pillars=W.repeats(baal?corinthian(lite):shaft(lite),area),lamps=W.repeats(lampModel,area);
    make(m,pillars,lamps,lite);
    return W.labelled(place,m.finish({key:'mosaic',bounds:area}),pillars.finish(),lamps.finish());
 }
 const m=W.craft(),lamps=W.repeats(lampModel,bounds);
 pier(m,field,lamps);
 const plants=walks(m,field,lamps,bounds);
 return [...parts('baal-temple',temple),...parts('starlight-pavilion',rotunda),
    m.finish({key:'mosaic',bounds}),lamps.finish(),...plants];
};
})();
