'use strict';
(() => {
const W=EV.world;
const {PI,sin,cos,abs,max,min}=Math;
const east=-120,center=845,threshold=18.27,hinge=851.47;
const ink=[.357,.262,.153,1],enamel=[.442,.264,.112,1];
function doors(field){
 const {TAU,palette:P,shade,span,lerp}=W;
 const {ivory,gold,gilt,bronze,white}=P;
 const m=W.craft();
 const {box,ball,rod,tube,quad,tri}=m;
 const lite=field.n===513;
 const brass=[.764,.422,.141,1],honey=[.945,.596,.217,1];
 let split=0;
 const high=u=>13.075+4.23*(.5+.5*cos(u*PI/10.915));
 for(const s of [-1,1]){
   const pt=(u,v,d=0)=>[east+s*(u+.023),threshold+v,hinge+d];
   const rail=(x,y,z,w,h,t,c)=>box(...pt(x,y,z),w,h,t,c);
   const circle=(u,v,r,k,d,w,material,segments=30)=>{
     tube(span(segments,t=>pt(u+cos(TAU*t)*r,v+sin(TAU*t)*k,d)),w,material,6);
   };
   const curl=(x,y,rx,ry,angle,dir,depth,r=.071)=>{
     const points=span(lite?13:21,t=>{
       const q=angle+dir*t*TAU*1.145;
       return pt(x+rx*cos(q)*(1.-t*.894),y+ry*sin(q)*(1.-t*.894),depth);
     });
     tube(points,t=>r*(1.-.29*t),gold,5);
     ball(...points.at(-1),r*1.27,r*1.38,r*1.27,gilt,6,4);
   };
   // A pair of convex, coffered leaves on two real hinges. Top edges are
   // arched independently of the stationary stone vault above them.
   for(let i=0;i<42;i++){
     const u=i*10.963/42,v=(i+1)*10.963/42;
     for(const q of [1,-1]){
       const d=q*.22;
       quad(pt(u,.12,d),pt(v,.12,d),pt(v,high(v),d),pt(u,high(u),d),q===1?[.876,.694,.422,12]:[.737,.557,.326,12]);
       for(const a of [0,.349,.784]){
         rod(pt(u,high(u)-a,d*1.3),pt(v,high(v)-a,d*1.3),a===.349?.142:.102,gilt,6);
       }
     }
     quad(pt(u,high(u),-.23),pt(u,high(u),.23),pt(v,high(v),.23),pt(v,high(v),-.23),gold);
   }
   for(const u of [.17,.716,10.178,10.79]){
     const h=high(u)-.037;
     rail(u,.091,0,u===.17?.287:.225,h,.668,brass);
     rod(pt(u,.113,.41),pt(u,h,.41),.099,gilt);
     for(const y of [.41,2.826,7.56,12.331]){
       rail(u,y,0,.521,.396,.758,gold);
       ball(...pt(u,y+.181,.437),.177,.179,.142,gilt,8);
     }
   }
   for(const y of [.19,.74,2.54,3.11]){
     rail(5.45,y,0,10.846,.293,.651,bronze);
     rod(pt(.16,y+.134,.414),pt(10.834,y+.134,.414),.135,gilt);
     rod(pt(.16,y+.134,-.392),pt(10.834,y+.134,-.392),.119,gold);
   }
   for(let i=0;i<9;i++){
     const x=1.32+i*1.013;
     for(const side of [-1,1]){
       curl(x,1.79,.658*side,.58,PI*.28,side,.484,.081);
       curl(x,3.94,.495*side,.69,PI*.41,-side,.413,.071);
     }
     ball(...pt(x,2.32,.56),.135,.136,.1,gilt,6);
   }
   for(let j=0;j<16;j++){
     const x=1.094+j*.589;
     const y=high(x);
     rod(pt(x,3.281,.264),pt(x,y-.789,.264),.046,brass,5);
     if(j%3===0)rod(pt(x,3.281,-.277),pt(x,y-.78,-.277),.073,gold,6);
     if(j%2===0){
       const w=.22;
       const a=pt(x,5.04,.314),b=pt(x-w,5.38,.345),c=pt(x,5.774,.314),d=pt(x+w,5.38,.345);
       tube([a,b,c,d,a],.061,gold,4);
       rod(pt(x,high(x)-.61,.346),pt(x,y+.308,.346),.078,honey,5);
       ball(...pt(x,y+.316,.34),.13,.13,.11,gilt,6,4);
     }
   }
   for(let k=0;k<8;k++){
     const u=k*1.231+1.256;
     curl(u,high(u)-1.376,.673,.717,PI*.29,1,.438,.091);
     if(k<6)curl(u,high(u)+.717,.842,.719,PI*.83,-1,.13,.084);
   }
   const cx=5.594,cy=8.797;
   for(const flank of [-1,1]){
      for(const k of [0,1]){
        const spread=k?4.5:3.06;
        const pts=[[cx+flank*spread,cy+3.66-.83*flank],[cx+flank*2.78,cy+2.681],[cx+flank*1.27,cy+3.24],
          [cx+.33*flank,cy+2.728],[cx,cy+2.381]].map(([x,y])=>pt(x,y,.48+.041*k));
        tube(W.path(pts,5),.109,gilt,6);
      }
      curl(cx+flank*2.81,cy+2.267,flank*1.248,1.137,0,flank,.545,.132);
      curl(cx+flank*2.94,cy-.721,flank*1.155,1.146,PI*.16,-flank,.596,.101);
      curl(cx+flank*2.95,cy-2.095,flank*1.474,.672,PI*.45,flank,.457,.097);
      for(let n=0;n<3;n++){
        const x=1.197+n*1.054;
        curl(x,high(x)+1.397,flank*1.014,1.539,PI*1.015,flank,.014,.134);
      }
   }
   const sprig=[[.174,17.14],[.426,18.082],[.336,20.052],[.747,20.798],[1.149,20.364],[1.048,19.917],[.774,20.048]];
   tube(W.path(sprig.map(([x,y])=>pt(x,y,.192)),5),.138,honey,7);
   const scroll=[[.18,17.608],[1.983,17.845],[2.842,18.977],[2.543,19.885],[1.671,19.67],[1.591,19.223],[1.891,19.111]];
   tube(W.path(scroll.map(([x,y])=>pt(x,y,.167)),5),.135,brass,7);
   for(let i=0;i<9;i++){
      const f=i/8;
      ball(...pt(.607+f*.39,17.485+3.011*f,.196),.178,.173,.185,i%2?gold:gilt,7,4);
   }
   // Lion medallions. A ring of tapered locks surrounds each relief.
   ball(...pt(cx,cy,.369),2.286,2.5,.399,bronze,16,10);
   for(const [r,w,c] of [[2.302,.144,gilt],[2.091,.083,honey],[1.836,.119,gold]])circle(cx,cy,r,r*1.085,.713,w,c,28);
   for(let i=0;i<24;i++){
      const a=i*TAU/24;
      const p=(r,d,u)=>pt(cx+r*sin(a+u),cy+r*1.14*cos(a+u),d);
      ball(...p(2.09,.859,0),.116,.116,.11,gilt,6,4);
      tube([p(.86,.867,0),p(1.296,1.067,.084),p(1.728,.847,-.049)],[.242,.17,.038],i%3?gold:brass,6);
   }
   ball(...pt(cx,cy,.985),1.059,1.253,.475,honey,13,9);
   for(const side of [-1,1]){
     ball(...pt(cx+side*.457,cy+.197,1.421),.216,.123,.097,ink,8,5);
     ball(...pt(cx+side*.392,cy+.425,1.378),.421,.164,.142,gilt,8,4);
     ball(...pt(cx+side*.339,cy-.421,1.35),.407,.382,.29,gold,8,6);
     ball(...pt(cx+side*.823,cy+.973,.966),.304,.361,.19,brass,8,6);
   }
   ball(...pt(cx,cy-.104,1.46),.245,.473,.17,gilt,8);
   ball(...pt(cx,cy-.359,1.595),.271,.161,.072,bronze,8);
   circle(cx,cy-1.025,.56,.669,1.623,.105,gilt,14);
   for(const y of [1.57,7.9,12.286])rail(10.711,y,.184,.685,.809,.753,gold);
   tube([pt(.52,5.512,.39),pt(.52,5.912,.82),pt(.52,7.407,.824),pt(.52,7.813,.39)],.112,gilt,7);
   for(const [h,r,c] of [[0,.187,gold],[1.11,.124,gilt],[2.49,.132,honey]]){
      const f=k=>pt(.24+k*3.486,17.133+h*(1-k)+.671*sin(k*PI)-.772*k,.048);
      tube(span(13,f),r,c,6);
   }
   circle(1.192,18.01,.743,1.418,.138,.129,gilt);
   rod(pt(.117,17.237,0),pt(.127,21.317,0),.14,gold,9,.059);
   ball(...pt(.221,20.269,.077),.247,.511,.221,gilt,9);
   if(s<0)split=m.count();
 }
 const last=m.count();
 for(const d of [-1,1]){
    const z=center+d*8.663;
    const f=(x,y)=>[east+x,y,z];
    quad(f(-19.918,45.35),f(19.918,45.35),f(19.918,47.237),f(-19.918,47.237),[1.,.836,.501,13]);
 }
 const batch=m.finish({key:'gateDoor',detail:'portal.jpg',bounds:[east,33,center,31]});
 // Store the leaf index in material bits so even the handle and scrolls
 // that cross the centre line turn with the correct hinge.
 // Heighten the main field of both panels, keeping the sill and
 // the bronze kick plates level. The crown still clears the arch.
 for(let i=1;i<last*10;i+=10){
   const y=batch.vertices[i]-threshold;
   batch.vertices[i]+=min(1.357,max(0.,(y-3.11)*.115));
 }
 for(let i=split*10+9;i<last*10;i+=10)batch.vertices[i]+=16;
 return batch;
}
function letters(m){
 // Raised bronze capitals, built from strokes so the inscription remains
 // legible from an angle without a remote font or a texture dependency.
 // Character coordinates use a common 8 x 10 grid with the baseline at 10.
 const glyphs={
 G:[[[8,1],[6,0],[2,0],[0,2],[0,8],[2,10],[6,10],[8,8],[8,6],[5,6]]],
 A:[[[0,10],[4,0],[8,10]],[[2,6],[6,6]]],T:[[[0,0],[8,0]],[[4,0],[4,10]]],
 E:[[[8,0],[0,0],[0,10],[8,10]],[[0,5],[6,5]]],
 O:[[[2,0],[6,0],[8,2],[8,8],[6,10],[2,10],[0,8],[0,2],[2,0]]],
 F:[[[0,10],[0,0],[8,0]],[[0,5],[6,5]]],
 R:[[[0,10],[0,0],[6,0],[8,2],[8,4],[6,6],[0,6]],[[4,6],[8,10]]],
 N:[[[0,10],[0,0],[8,10],[8,0]]],L:[[[0,0],[0,10],[8,10]]],
 V:[[[0,0],[4,10],[8,0]]],Y:[[[0,0],[4,5],[8,0]],[[4,5],[4,10]]]
 };
 const inscription='GATE OF ETERNAL VALLEY';
 const step=.815;
 [...inscription].forEach((letter,i)=>{
   const x=east+(i-(inscription.length-1)*.5)*step;
   for(const stroke of glyphs[letter]||[]){
     const vertices=stroke.map(([a,b])=>[x+(a-4)*.0672,53.463-b*.12,854.21]);
     for(let j=1;j<vertices.length;j++)m.rod(vertices[j-1],vertices[j],stroke[j-1][1]===stroke[j][1]?.052:.066,ink,7);
     for(const [v,y,z] of [vertices[0],vertices.at(-1)]){
       m.box(v,y-.021,z,.243,.051,.125,ink);
     }
   }
 });
}
// Two staggered rings of gilded acanthus. Each leaf bends back over
// the face of the capital, with a rib running all the way to the tip.
function capitals(lite){
 const {gold,gilt,bronze,ivory,ochre}=W.palette;
 const {TAU,shade,span}=W;
 const a=W.craft();
 const bounds=[east,43,center,27];
 for(let k=0;k<2;k++){
   const n=k?10:13,steps=lite?5:9;
   for(let i=0;i<n;i++){
     const t=(i+.53*k)*TAU/n;
     const vector=(angle,radius,h)=>[radius*sin(angle),h,radius*cos(angle)];
     const curve=(u,d)=>{
       const r=(k?.936:1.122)+u*(k?.328:.251)+u*u*u*(k?.213:.451)-(.087-.04*u)*abs(d);
       const h=(k?.356:.703)+u*(k?1.292:2.394)-.644*u*u*u*u;
       const l=(.91+.078*cos(u*PI*10))*(.013+.25*sin(u*PI*.981)**.476);
       return vector(t+d*l,r,h);
     };
     const material=i%2?gold:gilt;
     let line;
     for(let j=0;j<=steps;j++){
        const u=j/steps,mid=curve(u,0),edge=curve(u,-1),tip=curve(u,1);
        if(line){
          a.quad(line[0],line[1],mid,edge,shade(material,.878));
          a.quad(line[1],line[2],tip,mid,material);
        }
        line=[edge,mid,tip];
     }
     a.tube(span(steps,t=>curve(t,0)),.039,gilt,4);
     a.ball(...curve(1,0),.077,.078,.093,bronze,6,4);
   }
 }
 for(let j=0;j<4;j++){
    const t=j*PI*.5;
    const {p}=W.architecture(a).plane(0,0,0,t);
    for(const s of [-1,1]){
      a.tube(span(19,u=>{
        const q=u*PI*2.794+PI*1.317,r=(1.-u*.87)*.449;
        return p(s*(1.126+r*cos(q)),2.657+r*sin(q),1.349+.192*u);
      }),.102,gilt,6);
      a.tube([p(s*.12,2.06,1.404),p(s*.343,2.501,1.515),p(s*.8,2.659,1.49)],.072,gold,5);
    }
 }
 const group=W.repeats(a,bounds);
 const cameo=W.craft();
 for(let i=0;i<12;i++){
    const t=TAU*i/12;
    const at=(t,r,d)=>[r*cos(t),r*sin(t),d];
    const col=i%2?ochre:ivory;
    cameo.tube([at(t,.117,.136),at(t,.43,.18),at(t,.672,.083)],[.048,.118,.016],col,5);
    cameo.ball(...at(t,.728,.041),.059,.058,.049,gilt,5,3);
 }
 cameo.ball(0,0,.12,.239,.235,.17,gilt,8,5);
 cameo.tube(span(32,v=>[.786*cos(TAU*v),.786*sin(TAU*v),0]),.05,gold,5);
 const roses=W.repeats(cameo,bounds);
 for(const s of [-1,1]){
   for(const u of [12.162,19.108]){
     const x=east+s*u;
     for(const d of [-1,1]){
       group.add(x,40.217,center+d*8.808);
       roses.add(x,45.989,center+d*10.079,d>0?0:PI,1.097);
     }
   }
   for(let j=0;j<24;j++)roses.add(east+(j-11.5)*.872,46.269,center+s*8.701,s>0?0:PI,.457,.879);
 }
 return [group.finish(),roses.finish()];
}
function chariot(m,art){
 const {sin,cos}=Math,{gilt,gold,bronze,ivory}=W.palette;
 const {box,tube,ball,lathe,rod}=m;
 const y=58.011,center=851.26;
 // The quadriga and its driver, seen in silhouette above the entablature.
 box(east,y-.426,center,13.24,.622,5.807,bronze);
 art.cornice(east,y-.641,center,13.122,5.843,.394);
 for(const s of [-1,1]){
   for(const d of [8.74,15.228]){
     const x=east+s*d;
     lathe(x,57.283,center+1.762,[[0,.514],[.237,.583],[.496,.343],[.842,.584,gilt],[1.019,.386],[1.378,.337],[2.61,.057]],gold,9);
   }
 }
 box(east,y+.165,center,12.248,.192,5.592,gold);
 art.figure(east,y+1.548,center-.326,0,5.946,gold,true);
 rod([east-1.133,y+4.74,center],[east-1.157,y+7.734,center],.103,bronze);
 lathe(east-1.157,y+7.614,center,[[0,.287],[.152,.342],[.412,.174,gilt],[.731,.211],[.932,.067],[1.228,.022]],gold,8);
 for(const s of [-1,1]){
   m.box(east+s*.88,y+.47,center,1.98,1.42,1.596,gold);
   const wheel=W.span(22,t=>[east+s*1.996,y+1.472+1.129*cos(t*W.TAU),center+1.12*sin(t*W.TAU)]);
   tube(wheel,.117,gilt);
   for(let i=0;i<22;i+=2)rod([east+s*1.995,y+1.47,center],wheel[i],.057,gold,4);
   for(let i=0;i<2;i++){
     const dx=(2.115+i*2.228)*s;
     const angle=s*(.236+i*.417),height=y+.33;
     const v=art.plane(east+dx,height,center+.415-i*.488,angle);
     const {p}=v;
     const col=i?gold:gilt;
     ball(...p(0,2.493,0),.758,.858,1.752,col,12,8,angle);
     ball(...p(0,2.722,-1.137),.819,.818,.854,gold,11,7,angle);
     for(let k=0;k<13;k++){
       const z=.29+.093*k,t=k/12,h=3.396+1.194*t;
       tube([p(0,h,z),p(-s*.247,h+.085,z-.181),p(-s*.509,h-.381,z-.442)],[.115,.163,.042],k%3?bronze:gold,6);
     }
     ball(...p(0,2.736,1.087),.726,.93,.761,col,11,7,angle);
     tube([p(0,2.82,1.09),p(0,3.78,1.225),p(0,4.202,1.49)],[.655,.448,.357],gold,10);
     ball(...p(0,4.244,1.693),.405,.5,.678,col,11,6,angle);
     tube([p(0,4.333,1.682),p(0,4.127,2.05),p(0,3.801,2.401)],[.391,.31,.248],col,9,true);
     for(const side of [-1,1]){
       rod(p(side*.254,4.507,1.508),p(side*.23,4.994,1.529),.143,col,6,.016);
       ball(...p(side*.384,4.335,1.729),.066,.061,.074,bronze,6);
       const leg=(curve)=>{
          const line=curve.map(([z,h])=>p(side*.414,h,z));
          tube(line,[.294,.22,.135,.104,.111],col,7);
          ball(...line.at(-1),.142,.141,.232,bronze,7,4,angle);
       };
       const lift=side===s?1.131:.219;
       ball(...p(side*.486,2.361,-1.104),.286,.683,.569,col,9,7,angle);
       ball(...p(side*.501,2.579,1.035),.317,.626,.423,gold,9,6,angle);
       tube(W.path([p(side*.292,4.006,2.205),p(side*.758,3.05,.75),p(side*.889,2.773,-1.226),[east+s*.822,y+5.12,center+.519]],4),.037,bronze,4);
       ball(...p(side*.193,3.824,2.412),.071,.074,.087,bronze,6,4);
       leg([[-.81,2.713],[-1.31,1.834],[-1.66,1.09],[-1.53,.306],[-1.419,.15]]);
       leg([[1.075,2.791],[1.511,2.164+.47*lift],[1.815,1.173+lift],[1.807-lift*.27,.323+lift],[1.923-lift*.236,.151+lift]]);
       tube([p(side*.659,2.642,1.13),p(side*.427,3.939,1.492),p(side*.304,4.022,2.165)],.041,bronze,4);
     }
     tube([p(0,2.969,-1.19),p(0,2.674,-1.91),p(.21,1.732,-2.48),p(.318,.891,-2.39)],[.266,.263,.153,.045],gold);
   }
 }
}

function archway(m,art,lite){
 const {ivory,stone,white,lime,ochre,gold,gilt,bronze,path}=W.palette;
 const {box,rod,tube,lathe,disc,ball}=m;
 const {figure,column,vault,cornice,finial}=art;
 const base=threshold-.04;
 // The permanent barrel vault is wider than the two independent door leaves.
 vault(east,33.16,center,0,11.105,11.118,1.67,15.72,'round',stone,ivory,true,40);
 const arc=(v,r,z)=>[east+r*cos(v*PI),33.16+r*sin(v*PI),z];
 for(const z of [837.493,839.174,842.492,845.545,848.592,851.752,852.721]){
   tube(W.span(42,v=>arc(v,11.038,z)),.166,gold,6);
 }
 for(let i=1;i<26;i++){
   const v=i/26;
   rod(arc(v,11.056,837.37),arc(v,11.056,852.637),.073,ochre);
   for(let j=0;j<5;j++){
     const z=838.193+j*3.045;
     ball(...arc(v,11.015,z),.138,.143,.129,gilt,6,4);
   }
 }
 for(const s of [-1,1]){
   const x=east+s*15.69;
   box(x,base,center,9.09,27.836,15.748,stone);
   box(east+s*11.097,base,center,.466,14.926,15.123,lime);
   box(x,base,center,9.733,1.428,16.377,ivory);
   cornice(x,base+1.411,center,9.101,16.18,.481);
   cornice(x,32.277,center,9.134,16.275,.898);
   for(const face of [-1,1]){
     const z=center+face*7.931;
     const front=face>0,angle=front?0:PI;
     for(const u of [12.162,19.108]){
       const j=east+s*u;
       box(j,base+1.556,z,2.136,24.259,.831,ivory);
       column(j,base,z+face*.877,26.799,.912,white,16);
       box(j,44.849,z+.68*face,2.864,2.393,2.55,ivory);
       cornice(j,47.062,z+.721*face,2.768,2.67,.707);
       if(front)for(let k=0;k<13;k++){
         const a=k*2*PI/13;
         ball(j+.915*sin(a),42.253,z+.819+.915*cos(a),.198,.537,.197,k%3?gold:gilt,7,4);
         if(!lite){
           const offset=(r,y)=>[j+r*sin(a),y,z+.877+r*cos(a)];
           rod(offset(.914,21.879),offset(.763,39.838),.061,lime,5);
         }
       }
       ball(j,45.989,z+2.016*face,.643,.653,.115,lime,11,6);
       const topZ=z+face*.4;
       box(j,49.139,topZ,1.993,6.907,1.552,ivory);
       cornice(j,55.173,topZ,2.061,1.633,.944);
       figure(j,50.598,z+face*1.307,angle,3.614);
       const foot=56.879;
       box(j,foot,topZ,1.457,1.352,1.596,white);
       lathe(j,foot+1.294,topZ,[[0,.707],[.243,.756],[.473,.426],[1.186,.665,gilt],
         [1.425,.589],[1.716,.304],[1.914,.626,gilt],[2.163,.684],[2.281,.317],[4.68,.031]],gold,10);
     }
     // Recessed sculptures between the pairs of giant columns.
     const f=art.plane(x,base,z,angle);
     f.box(0,17.583,.018,4.371,6.025,.282,ochre);
     f.box(0,17.74,.173,3.751,5.132,.125,lime);
     f.box(0,16.904,.322,4.124,.696,1.312,white);
     f.box(0,23.402,.322,4.238,.41,1.198,ivory);
     f.box(0,32.082,.093,4.427,4.645,.472,stone);
     column(...f.p(0,.05,.912),16.873,.885,ivory,14);
     for(let i=-1;i<2;i++){
       figure(...f.p(i*1.171,17.594,.746),angle+i*.163,4.272-.913*abs(i));
       figure(...f.p(i*1.292,32.208,.769),angle+i*.209,3.916-.727*abs(i));
     }
     const dx=east+s*19.676;
     box(dx,base,z+2.058*face,4.273,4.973,3.554,stone);
     cornice(dx,base+4.815,z+2.34*face,4.129,3.307,.697);
     figure(dx,base+5.504,z+face*2.589,angle-s*.453,5.648);
     figure(dx+s*.983,base+5.512,z+face*2.64,angle+s*.758,3.468);
   }
 }
 // Keystone and leaf scrolls in both spandrels.
 box(east,43.934,853.042,1.473,1.929,.612,ivory);
 for(let i=-2;i<=2;i++)rod([east+i*.21,44.098,853.36],[east+i*.263,45.697,853.368],.084,lime,6);
 for(const s of [-1,1]){
   for(const [u,h,r] of [[5.13,45.14,.563],[7.882,44.09,1.217],[9.941,42.369,1.081],[10.009,44.895,.741]]){
     tube(W.span(18,t=>{
        const a=t*8.95+1.985,k=r*(1-.8*t);
        return [east+s*(u+cos(a)*k),h+k*sin(a),853.24];
     }),.135,lime,6);
     ball(east+s*u,h,853.203,.19,.19,.18,gilt,7,5);
   }
   for(const u of [12.162,19.108]){
      lathe(east+s*u,40.239,center+8.808,[[0,.835],[.264,.921],[.354,1.095,gilt],
       [.527,1.169],[.731,1.057,gilt],[2.155,1.431],[2.404,1.414,gilt],[2.687,1.493],[2.916,1.537]],gold,16);
   }
 }
 // Gilded frieze with dentils, leaf mouldings and metopes.
 box(east,46.021,center,40.483,10.417,15.789,ivory);
 for(const [y,h,d,w,col] of [[45.687,.558,16.36,40.341,lime],[46.219,.994,16.58,40.588,gold],
   [47.188,.346,16.883,41.041,gilt],[48.594,1.013,17.973,40.932,lime],
   [49.586,5.933,16.343,40.421,stone],[55.465,.409,16.698,40.738,white]]){
   box(east,y,center,w,h,d,col);
 }
 cornice(east,47.534,center,41.379,17.775,1.284);
 cornice(east,55.818,center,40.891,17.527,1.556);
 for(const s of [-1,1]){
   const z=center+s*8.89;
   box(east,49.937,z-s*.157,20.895,5.839,.716,ivory);
   for(const h of [50.624,54.965])box(east,h,z+.215*s,20.653,.172,.172,lime);
   for(let j=-35;j<=35;j++){
     const x=east+j*.559;
     box(x,47.376,z-.323*s,.316,.482,.594,white);
     if(!lite)box(x,55.615,z-.512*s,.314,.404,.617,lime);
     const a=[x-.313,46.681,z-.439*s],b=[x,47.151,z-.429*s],c=[x+.329,46.687,z-.439*s],d=[x,46.297,z-.427*s];
     tube([a,b,c,d,a],.064,gilt,4);
     if(j%2===0)ball(x,46.691,z-.421*s,.151,.24,.117,bronze,7,4);
   }
 }
 letters(m);
 chariot(m,art);
 // Twin galleries, open through to the floor of the valley.
 for(const s of [-1,1]){
   const centerX=east+45.812*s;
   const floor=18.207;
   box(centerX,floor-.135,center,52.122,.506,7.436,ivory);
   for(let j=0;j<=9;j++){
     const x=east+s*(20.113+j*5.706);
     const thick=j<3||j===9;
     if(j<3){
       const next=x+s*2.853;
       vault(next,27.942,center,0,2.115,2.215,.73,4.53,'round',ivory,stone,true,14);
       box(next,30.945,center,5.717,1.611,4.535,stone);
     }
     if(thick)box(x,floor,center,1.513,14.212,4.575,stone);
     for(const d of [-1,1]){
       column(x,floor,center+2.222*d,14.297,thick?.633:.77,ivory,12);
       if(j!==0&&j%2===1)finial(x,35.016,center+d*2.137,2.265,white);
     }
   }
   box(centerX,32.306,center,52.312,1.333,6.683,stone);
   cornice(centerX,33.488,center,52.406,6.819,.743);
   for(const d of [-1,1]){
     const z=center+d*2.72;
     box(centerX,35.068,z,52.276,.206,.671,ivory);
     for(let j=0;j<86;j++){
       const x=east+s*(20.18+j*.606);
       if(j%9===0)box(x,34.172,z,.72,1.356,.751,lime);
       else rod([x,34.223,z],[x,35.121,z],.132,ivory,6,.088);
     }
   }
 }
}


function forecourt(m,garden,field,flowers){
 const {box,rod,ball,quad,tube,lathe}=m;
 const {path,stone,ivory,lime,white,bronze,gilt,lantern,leaf}=W.palette;
 const rng=W.random(1439), between=(a,b)=>a+rng()*(b-a);
 const y=threshold-.03;
 const paving=[.908,.781,.628,14];
 box(east,4.046,844,144.05,y-4.146,22.286,stone);
 box(east,y-.133,844,144.075,.125,22.292,paving);
 // A stone terrace over the coastal incline, with a bending garden walk.
 const at=(t,s,k=0,extra=0)=>[east+sin(2*PI*t)*3.143+s*(8.412-4.733*sin(t*PI*.81)+extra),y+k,854.811+t*36.581];
 for(let i=0;i<48;i++){
   const a=i/48,b=(i+1)/48;
   quad(at(a,-1),at(a,1),at(b,1),at(b,-1),paving);
   for(const s of [-1,1]){
      const far=(t,h)=>[east+55*s,y+h,at(t,s)[2]];
      quad(at(a,s,-.048),far(a,-.048),far(b,-.048),at(b,s,-.048),[.335,.316,.178,7]);
      quad(far(a,-.05),far(b,-.05),far(b,-25),far(a,-25),stone);
      const u=at(a,s),v=at(b,s),yaw=Math.atan2(v[0]-u[0],v[2]-u[2]);
      const pos=at((a+b)*.5,s,-.209);
      box(...pos,.512,.461,Math.hypot(u[0]-v[0],u[2]-v[2])*.987,i%3?ivory:lime,yaw);
      if(i%6===1){
        const [x,h,z]=at(a,s,0,.704);
        lathe(x,h,z,[[0,.43],[.145,.446],[.212,.317],[.911,.314],[.939,.351,lime],[1.126,.347,white],
         [1.167,.398,gilt],[1.225,.407],[1.417,0]],ivory,8);
      }
   }
 }
 box(east,-6,891.331,110.019,24.224,.718,stone);
 box(east,-5,864,110,23.075,54.765,stone);
 for(const s of [-1,1]){
   // Cypress pairs and wider olive canopies at the edges frame the opening.
   for(let i=0;i<9;i++){
     const x=east+s*(13.639+i*4.179);
     garden.spire(x,y,858+between(-1.3,4.7),between(5.697,9.7),between(.085,.137));
     garden.spire(x,y,835+between(-.81,1.7),between(6.903,12.57),.082);
   }
   for(let i=0;i<10;i++){
      const x=east+s*(i%5<3?18.892+i%5*4.235+between(-1,1):42.194+(i%5===3?-1:1)*8.944+between(-.46,.46));
      garden.tree(x,863+Math.floor(i/5)*12.31+between(-3.7,3.28),between(4.027,6.394),'oak',y);
   }
   for(let j=0;j<(field.n===513?106:192);j++){
     const t=rng(),offset=between(.64,21.704);
     const [x,h,z]=at(t,s,0,offset);
     const w=between(.8,2.317)+min(offset,9)*.097;
     const col=rng()>.4?garden.olive:garden.green;
     const flowers=garden.petals[Math.floor(rng()*7)];
     garden.shrub(x,h,z,w,w*.51,col,rng()<.45?flowers:null,5);
     for(let k=0;k<5;k++){
        const size=between(.47,1.228);
        const q=between(0,6.283);
        garden.tuft(x+cos(q)*w*.45,h,z+sin(q)*w*.45,size,k%2?8:9,col,flowers);
     }
   }
   for(let j=0;j<215;j++){
      const t=rng(),[x,h,z]=at(t,s,0,between(.435,5.611));
      const idx=Math.floor(8*t+1.68*rng())%7;
      garden.tuft(x,h,z,between(.662,1.269),10+idx%4,garden.olive,garden.petals[idx]);
   }
 }

 const wave=W.random(3526);
 for(const side of [-1,1]){
    for(let i=0;i<(field.n===513?123:231);i++){
       const t=wave(),off=.423+wave()*wave()*6.469;
       const [x,h,z]=at(t,side,.029,off);
       const band=Math.floor(t*11+off*.73+3*side+7);
       flowers.grow(band,x,h,z,.634+wave()*.477+.68*t);
    }
    // Long drifts of small flowers follow both sides of the path.
    for(let j=0;j<(field.n===513?41:81);j++){
      const t=wave()*.74+.238;
      const [x,h,z]=at(t,side,.036,1.348+wave()*11.731);
      const w=1.434+wave()*1.647;
      const n=Math.floor(t*9.319+z*.126+side*.35);
      const species=[1,3,0,3,1,0,2][n%7];
      garden.shrub(x,h,z,w,w*(.27+.29*wave()),garden.olive,garden.petals[[2,3,4,3][species]],6);
      if(j%2)flowers.grow(species,x,h+.196,z,.817+wave()*.692);
    }
    for(let i=0;i<(field.n===513?49:97);i++){
       const t=.245+.755*wave(),off=5.865+10.173*wave();
       const [x,h,z]=at(t,side,0,off);
       const w=1.326+2.58*wave();
       const light=wave();
       const flower=light<.247?null:garden.petals[light<.381?4:light<.677?2:light<.849?6:3];
       garden.shrub(x,h-.264,z,w,w*(.311+.22*wave()),light<.318?garden.green:garden.olive,flower,5);
    }
    for(let i=0;i<(field.n===513?128:262);i++){
        const t=wave(),d=t*23;
        const x=east+side*(7.533+3.195*wave());
        const kind=Math.floor(d*.446)+((i%13===1)?1:0);
        flowers.grow(kind,x,y+.219,892+d,.779+wave()*.627);
    }
    for(let i=0;i<64;i++){
        const z=892+i*.351;
        garden.tuft(east+7.469*side,y+.186,z,.729+wave()*.443,10+i%4,garden.olive,garden.petals[5]);
    }
 }
 // The arrival walk ends at a stone landing on the waterfront. Staggered
 // flights and open arches support the promenade above the shallows.
 const art=W.architecture(m);
 box(east,y-1.264,903.986,57.326,1.249,25.418,paving);
 for(const s of [-1,1]){
   const x=east+31.133*s;
   box(x,y-1.378,903.983,5.388,1.785,25.407,ivory);
   for(let i=0;i<=4;i++){
     const z=891.863+i*6.04;
     box(x,-10,z,5.144,23.694,1.642,stone);
     if(i<4)art.vault(x,13.432,z+3.018,PI/2,2.211,2.604,.871,5.145,'round',stone,lime,true,10);
     lathe(x,y+.398,z,[[0,.937],[.511,.788],[.663,.436],[1.111,.427],[1.476,.918],[2.237,1.064],[2.526,1.213],[2.731,.809]],lime,9);
     garden.shrub(x,y+3.13,z,2.966,1.585,garden.olive,garden.petals[i],6);
   }
   for(let j=0;j<11;j++){
     const z=891.406+2.339*j;
     const w=between(7.124,9.252);
     box(east+10.94*s,y-.118,z,5.232,.323,2.361,stone);
     garden.shrub(east+10.682*s,y+.178,z,w,between(1.46,2.663),garden.olive,garden.petals[j%7]);
     for(let k=0;k<17;k++){
       garden.tuft(east+s*(8.124+between(-1.3,1.9)),y+.209,z+between(-1.1,1.13),between(.711,1.262),9,garden.green,garden.petals[(j+k)%7]);
     }
     if(j%4===0)garden.spire(east+13.228*s,y,z,between(5.367,8.687),.11);
     if(j%3===0)garden.tree(east+between(16.557,24.775)*s,z,between(7.6,10.11),'oak',y);
     const u=east+s*6.662;
     box(u,y-.103,z,.48,.36,2.289,ivory);
     if(j%2===0)lathe(u,y+.254,z,[[0,.283],[.871,.17],[.937,.237,bronze],[1.185,.237,lantern],[1.34,.283,gilt],[1.44,0]],lime,9);
   }
 }
 for(let i=-4;i<=4;i++){
   const x=east+i*7.168;
   box(x,-14,914.823,1.764,26.313,3.511,stone);
   if(i<4)art.vault(x+3.584,12.119,914.826,0,2.714,3.841,.871,3.505,'round',stone,lime,true,12);
 }
 for(const s of [-1,1]){
   for(let j=0;j<9;j++){
     const x=east+s*(12.175+j*4.798);
     const p=between(3.04,4.955),c=[.544,.518,.461,3];
     box(x,-4,891.444,2.471,22.514,2.306,stone);
     box(x,16.311,891.643,4.975,1.967,2.589,ivory);
     for(let k=0;k<4;k++){
       const pos=x+between(-2.743,2.643),z=between(892.636,900.949);
       ball(pos,between(-2.364,1.08),z,p*1.478,p,p*1.323,c,8,5,between(0,PI));
     }
     if(j>4)garden.shrub(x,y,890.411,4.128,1.672,garden.olive,garden.petals[j%7]);
   }
 }


}

// Give the landing and stair treads their own pick identity in both
// the live view and the atlas. They share the forecourt's materials.
function seaStairs(){
 const m=W.craft(),{box,rod,lathe}=m;
 const {path,stone,ivory,lime,bronze,gilt,lantern}=W.palette;
 const y=threshold-.03,paving=[.908,.781,.628,14];
 for(let i=0;i<76;i++){
   const z=916.887+i*.457,h=y-.209*i-.023;
   box(east,h-.844,z,16.031,.844,.531,i%9===0?ivory:path);
   for(const s of [-1,1]){
     const x=east+7.764*s;
     box(x,h-23.991,z,.817,24.632,.464,stone);
     if(i%6===0)box(x,h+.363,z,.89,1.113,.847,ivory);
   }
 }
 // The sea stair terminates at a paved landing with tide marks,
 // bronze rails and a paw set into the stone at the foot of the stair.
 box(east,-17,956.817,26.776,19.476,10.591,stone);
 const quay=956.917;
 for(const [v,w,d,h,col] of [[.211,26.979,10.827,.24,W.shade(stone,.708)],[1.804,27.092,10.918,.253,lime],
       [2.007,27.315,11.148,.196,ivory],[2.18,27.057,10.957,.289,stone]]){
    box(east,v,956.817,w,h,d,col);
 }
 box(east,2.47,956.817,26.895,.041,10.837,paving);
 for(const s of [-1,1]){
   for(const d of [4.23,4.41])box(east,2.51,956.817+s*d,25.34,.02,.091,bronze);
   for(const u of [11.991,12.17])box(east+s*u,2.51,956.817,.082,.02,8.621,bronze);
   for(const [u,v] of [[12.511,-4.752],[12.511,4.697],[7.827,-4.748],[7.827,4.722]]){
      const x=east+s*u,z=956.817+v;
      box(x,2.49,z,1.15,.306,1.15,lime);
      lathe(x,2.744,z,[[0,.514],[.186,.598],[.547,.369],[1.093,.284],[1.245,.474,gilt],
         [1.386,.56],[1.481,.456,lime],[1.719,.246,bronze],[1.753,.056]],ivory,9);
      if(u>10){
         lathe(x,4.421,z,[[0,.315],[.211,.231,gilt],[1.688,.11],[1.832,.26],[1.971,.317],
             [2.155,.394,gilt],[2.981,.484,lantern],[3.1,.518,bronze],[3.448,.133,bronze],[3.741,0,gilt]],bronze,8);
         for(let k=0;k<4;k++){
            const a=k*PI/2;
            rod([x+.369*sin(a),6.526,z+.369*cos(a)],[x+.465*sin(a),7.42,z+.465*cos(a)],.041,bronze,5);
         }
      }
   }
   for(const d of [3.21,3.96]){
      rod([east+s*12.501,d,952.066],[east+s*12.501,d,961.536],.069,bronze,6);
      for(const z of [952.066,961.536])rod([east+s*7.824,d,z],[east+s*12.501,d,z],.064,bronze,6);
   }
   for(let i=0;i<73;i+=6){
      const x=east+s*7.765,z=916.887+i*.457;
      const h=y-.209*i+.909;
      lathe(x,h,z,[[0,.327],[.149,.367],[.254,.236,gilt],[.621,.187],[.729,.254],[.86,.29,lime],[.979,.141],[1.255,0,gilt]],bronze,7);
      if(i<72)rod([x,h+.594,z],[x,h-.66,z+2.742],.084,bronze,6);
   }
 }
 for(const [r,h,col] of [[3.837,2.527,bronze],[3.719,2.535,gilt],[3.387,2.543,ivory],[3.031,2.551,W.palette.jade]]){
   m.disc(east,h-.017,quay,r,.02,col,54);
 }
 for(let i=0;i<32;i++){
   const a=i*PI/16;
   box(east+3.537*sin(a),2.54,quay+3.537*cos(a),.082,.023,.294,bronze,a);
 }
 for(const [d,v,r] of [[0,-.389,1.179],[.778,-1.095,.677],[1.617,.46,.576],[.603,1.397,.598]]){
   for(const s of (d===0?[0]:[-1,1]))m.disc(east+s*d,2.547,quay+v,r,.022,gilt,19);
 }
 return m.finish({feature:'sea-landing',bounds:[east,0,939,35]});
}

// Side paths from the sea landing to the outer ends of the gallery.
// Structure, ground cover and pavilion roofs are built in world space, so
// the same silhouette is present from the cliffs, the atlas and the sea.
function tideGardens(field){
 const lite=field.n===513,random=W.random(11402);
 const {TAU,palette:P,shade}=W;
 const {stone,ivory,lime,gilt,gold,jade,white}=P;
 const m=W.craft(),art=W.architecture(m),g=W.garden(field,781);
 const {lathe,box,disc}=m;
 const paving=[.9,.816,.705,14],umber=[.536,.421,.333,3];
 const leaf=[.197,.322,.091,7],spruce=[.098,.241,.151],lavender=g.petals[4];
 const rock=shade(stone,.68),y=threshold+.016;
 function hedge(x,z,w,d,h){
   box(x,y,z,w,h*.83,d,leaf);
   const n=Math.max(1,Math.ceil(Math.max(w,d)*.848));
   for(let i=0;i<n;i++){
      const t=(i+.5)/n-.5;
      g.shrub(x+(w>d?t*w:0),y+.018,z+(d>=w?t*d:0),1.5,h*(.938+random()*.111),g.green,null,3);
   }
 }
 for(const s of [-1,1]){
   const side=r=>east+s*r;
   const z=881.632,edge=side(62.024);
   // Quarried stone at the foot of the wall, dressed bands above.
   box(side(61.045),-2,868.41,12.38,y+1.812,41.396,rock);
   box(side(61.032),y-.211,868.409,12.503,.211,41.51,paving);
   box(side(66.764),y-2.431,870.189,1.86,2.08,37.987,stone);
   art.cornice(side(66.815),y-.81,868.511,1.615,41.92,.761);
   for(let j=0;j<6;j++){
      const station=849.41+5.589*j;
      const along=station+2.795;
      box(side(67.056),-2.1,station,1.269,y+.26,1.427,stone);
      box(side(67.247),y-2.881,station,1.689,.524,1.986,lime);
      box(side(67.3),y-2.387,station,1.782,1.76,1.773,ivory);
      art.vault(side(67.15),12.194,along,PI/2,2.031,3.043,.762,1.332,'round',stone,lime,true,9);
      // A lower arcade turns back to meet the two wings. The roof
      // lies well below the frieze and the main gate's pediment.
      for(const r of [61.83,65.67]){
         if(j>=5&&r===61.83)continue;
         art.column(side(r),y,station,6.08,.409,ivory,lite?7:10);
         if(j<5)art.vault(side(r),y+5.925,along,PI/2,2.334,2.744,.462,.977,'round',ivory,lime,true,lite?8:13);
      }
      if(j%2===0)art.finial(side(65.91),y+9.983,station,1.817);
   }
   box(side(63.754),y+9.195,862.99,5.145,.551,29.253,stone);
   art.cornice(side(63.754),y+9.672,862.99,5.3,29.483,.451);
   box(side(63.754),y+10.097,862.99,4.746,.127,29.091,jade);
   // Each low rotunda terminates a covered walk with a view to sea.
   // The visible bases and the soffit are separate from the columns.
   disc(edge,-2.43,z,6.827,19.812,rock,18,6.521);
   lathe(edge,y,z,[[-1.071,6.511],[-.759,6.874,stone],[-.526,6.88,lime],[-.448,7.007,gilt],
     [-.117,7.012,stone],[.112,7.19,white],[.112,0,paving]],stone,24);
   disc(edge,y+.11,z,5.272,.378,lime,24);
   disc(edge,y+.486,z,5.071,.223,ivory,24);
   for(let j=0;j<10;j++){
      const a=TAU*(j+.5)/10;
      art.column(edge+sin(a)*4.226,y+.695,z+cos(a)*4.226,8.548,.457,ivory,lite?8:11);
   }
   lathe(edge,y,z,[[9.242,0],[9.242,5.068,lime],[9.489,5.099],[9.626,5.236,gold],
     [10.248,5.173,ivory],[10.316,5.318,gilt],[10.741,5.504,white],[10.741,0]],stone,30);
   art.dome(edge,y+10.672,z,5.191,4.383,[.116,.291,.267,6],lite?12:20,true);
   for(let i=0;i<20;i++){
      const a=TAU*i/20;
      box(edge+sin(a)*5.21,y+9.704,z+cos(a)*5.21,.325,.358,.147,gilt,a);
   }
   // Arcades below the garden wall. Keep their feet above the
   // navigable channel and underplant the toe against the cliff.
   for(let j=0;j<=5;j++){
      const r=33.226+6.423*j,x=side(r);
      box(x,.49,891.806,1.64,14.863,2.24,rock);
      box(x,11.296,891.851,2.016,.732,2.536,ivory);
      if(j<5){
         art.vault(side(r+3.2115),11.996,891.868,0,2.473,3.215,.741,2.186,'round',stone,ivory,true,11);
         box(side(r+3.2115),15.937,891.739,6.439,1.81,2.078,stone);
         box(side(r+3.2115),y-.565,891.315,6.498,.526,3.443,lime);
      }
      const v=14.92+random()*1.32;
      g.shrub(x,11.2,893.33,2.536,1.546,g.green);
      for(let i=0;i<12;i++){
         const w=1.149+random()*1.873;
         g.shrub(x+(random()-.5)*3.176,v-i*.568,893.043+random()*1.122,w,w*1.383,g.olive,i%5===0?g.petals[5]:null,lite?2:4);
      }
   }
   for(let j=0;j<=16;j++){
      const x=side(33.66+j*1.948);
      const thick=j%4===0;
      lathe(x,y-.069,892.453,[[0,.367],[.236,.33],[.526,.19],[1.225,.216],[1.329,.39,lime],[1.452,.427]],ivory,7,thick?1.783:1,thick?1.783:1);
      if(thick){
         lathe(x,y+1.316,892.453,[[0,.418],[.296,.311],[.502,.546],[1.111,.735,lime],[1.233,.619,gilt],[1.26,0]],ivory,8);
         g.shrub(x,y+2.457,892.453,1.883,1.12,g.green,g.petals[(j/4+1)%6]);
      }
   }
   box(side(49.234),y+1.29,892.453,31.984,.215,.579,lime);
   // Cross paths and an inlaid circular walk around each flower knot.
   const X=side(41.865),Z=874.87;
   box(side(41.77),y-.128,872.637,26.466,.132,34.919,paving);
   box(side(55.584),y-.129,Z,14.812,.16,3.743,paving);
   disc(X,y-.005,Z,10.815,.045,umber,48);
   disc(X,y+.039,Z,10.497,.043,paving,48);
   disc(X,y+.08,Z,8.111,.253,lime,48);
   disc(X,y+.323,Z,7.709,.106,leaf,48);
   for(let j=0;j<4;j++){
      const a=PI*j/2;
      box(X+sin(a)*4.693,y+.428,Z+cos(a)*4.693,1.077,.079,6.536,paving,a);
      for(let i=0;i<19;i++){
         const q=a+.135+i*.072;
         g.shrub(X+sin(q)*7.372,y+.418,Z+cos(q)*7.372,1.22,.738+random()*.091,g.green,null,3);
      }
      const hue=g.petals[[2,4,3,1][(j+(s<0?1:0))%4]];
      for(let i=0;i<(lite?38:74);i++){
         const r=2.2+4.491*Math.sqrt(random()),angle=a+.174+random()*1.218;
         const style=10+Math.floor(random()*4);
         g.tuft(X+r*sin(angle),y+.404,Z+r*cos(angle),.659+random()*.762,style,g.green,i%7?hue:lavender);
      }
   }
   lathe(X,y+.473,Z,[[0,2.751],[.318,2.658],[.449,2.316,lime],[.937,2.314],[1.112,2.58,white],
     [1.269,2.501],[1.351,0,leaf]],stone,18);
   g.tree(X,Z,7.482,'oak',y+1.712,[.395,.483,.112]);
   for(const r of [30.864,52.895]){
      for(const d of [-9.29,9.29]){
         disc(side(r),y,Z+d,1.531,.256,ivory,12);
         g.spire(side(r),y+.212,Z+d,8.73+random()*2.73,.098,spruce);
      }
      for(const d of [-5.258,5.258])hedge(side(r),Z+d,1.18,6.04,1.546);
   }
   for(const h of [-1,1]){
      const outer=Z+h*11.425;
      for(const r of [35.807,47.781])hedge(side(r),outer,8.638,1.427,1.342);
      for(let j=0;j<21;j++){
         if(Math.abs(j-10)<2)continue;
         const c=g.petals[h>0?4:0],x=side(29+1.296*j);
         g.shrub(x,y+.041,outer+1.537*h,2.147,1.15+random()*.793,g.green,c,5);
      }
   }
   for(let k=0;k<8;k++){
      const z=854.364+3.22*k;
      g.shrub(side(57.294+random()),y+.127,z,3.747,1.937,g.olive,k%2?g.petals[2]:null,5);
      if(k%2)g.spire(side(58.232),y,z,6.23+3.671*random(),.136);
   }
 }
 const bounds=[east,17,873,86];
 return [m.finish({bounds}),...g.finish(bounds)];
}

W.gate=field=>{
 const masonry=W.craft(),garden=W.garden(field,376);
 const bounds=[east,32,881,99];
 archway(masonry,W.architecture(masonry),field.n===513);
 const flowers=W.flowers(field.n===513,[east,21,885,38]);
 forecourt(masonry,garden,field,flowers);
 const tips=W.arbor(field.n===513,[east,23,879,42]);
 for(const s of [-1,1]){
   for(const [d,z,h] of [[14.9,865.1,6.391],[16.83,872.23,6.633],[12.641,883.615,5.142],[24.475,888.289,7.611]]){
     garden.tree(east+d*s, z+s*.46, h,'oak',18.16,[.386,.422,.145],tips);
   }
   // Leaning olive crowns and paired spears of cypress between
   // the viewer and the side galleries. Keep the central walk open.
   garden.tree(east+s*(22.98+s*1.53),880.56+s*1.2,9.28-s*.635,'oak',18.16,[.328,.389,.112],tips);
   for(const [off,z,h,w] of [[18.81,871.73,13.021,.091],[18.127,873.16,9.381,.077],
      [10.211,876.995,6.438,.085],[23.635,867.119,10.345,.089],[28.762,870.939,12.814,.096]]){
      garden.spire(east+s*off,18.15,z,h+s*.181,w*1.446,[.232,.312,.107]);
   }
   for(const [d,z,h] of [[11.391,862.61,8.137],[14.99,876.127,8.111],[8.883,874.165,4.561],[18.714,862.142,10.29]]){
      garden.spire(east+s*d,18.12,z,h,.133,[.256,.335,.112]);
   }
 }
 return [masonry.finish({bounds}),doors(field),seaStairs(),...capitals(field.n===513),...tips.finish(),...flowers.finish(),...garden.finish(bounds),...tideGardens(field)];
};
})();

