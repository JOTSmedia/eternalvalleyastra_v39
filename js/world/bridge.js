'use strict';
(() => {
const W=EV.world;
(W.detailFiles??=[]).push('jewels.jpg');
const {sin,cos,PI,pow,abs,max,min}=Math;
W.bridgeSuns=['dawn','morning','afternoon','evening','sunset','day','sunrise','moon','bay'];
W.archGrade=u=>54+8.7*(.5+.5*cos(PI*u/55));
W.rainbow=field=>{
 const {TAU,mix,span,shade,sub,unit,cross}=W;
 const {ivory,lime,white,stone,gilt,bronze,gold,clear,path}=W.palette;
 const m=W.craft();
 const {quad,tri,rod,tube,lathe,box}=m;
 const lite=field.n===513,random=W.random(1127),both=[-1,1];
 const shell=[.942,.909,.852,0],rose=[.864,.771,.708,0],cove=[.515,.492,.487,0];
 const ashlar=[.775,.761,.706,19];
 const pearl=[.691,.858,.981,12],sapphire=[.241,.696,.971,11],amber=[1.,.932,.681,10];
 const enamel=[.454,.741,.893,17],inlay=[.579,.681,.946,18];
 const glass=[[.441,.819,.931,2],[.635,.751,.98,2],[.786,.651,.891,2],[.899,.662,.687,2],
    [.952,.794,.639,2],[.941,.858,.647,2],[.569,.869,.815,2],[.446,.741,.973,2]];
 const pane=i=>shade(glass[(i+400)%8],.921+random()*.124);
 // The original 110 m crossing. The gallery curves flatten into the
 // stone rails at both ends, beyond the last open arches on the banks.
 const deck=W.archGrade;
 const bottom=u=>59.9-13.427*pow(abs(u)/39.1,2.296);
 const crest=u=>{
    const t=min(1,pow(abs(u)/52.05,1.211));
    return 55.651+17.44*pow(max(0,1-t*t*(3-2*t)),.953);
 };
 const point=(x,u,h=0)=>[x,deck(u)+h,540+u];
 const across=(x,u,y)=>[x,y,540+u];
 const gem=(x,y,z,r,h,color,q=1,n=6)=>{
    const p=k=>[x+r*cos(k*TAU/n)*q,y,z+r*sin(k*TAU/n)];
    for(let j=0;j<n;j++){
       tri([x,y+h,z],p(j),p(j+1),shade(color,.817+.061*j));
       tri([x,y-h,z],p(j+1),p(j),color);
    }
 };
 // Sweep an architectural section around a curve in the bridge elevation.
 // Shared stations give the surface a continuous normal along the moulding
 // while each arris stays sharp across the profile.
 function course(sign,line,section,normal=false){
    const dir=Math.sign(line.at(-1)[2]-line[0][2])||1;
    let last;
    for(let j=0;j<line.length;j++){
       const [x,y,z]=line[j],v=unit(sub(line[min(line.length-1,j+1)],line[max(0,j-1)]));
       const up=normal?v[2]*dir:(line[j][3]??1),forward=normal?-v[1]*dir:0;
       const first=m.count();
       for(let k=1;k<section.length;k++){
          const [d,h]=section[k-1],[e,r,col]=section[k],t=r-h;
          const n=unit(cross([sign*(e-d),up*t,forward*t],v));
          m.vertex([x+sign*d,y+up*h,z+forward*h],n,col);
          m.vertex([x+sign*e,y+up*r,z+forward*r],n,col);
          const i=first+(k-1)*2;
          if(j)m.bridge(last+(k-1)*2,i,2,false);
       }
       last=first;
    }
 }
 // Deck and intrados share stations with the arrival walk and river flight.
 for(let j=-70;j<70;j++){
    const a=j*55/70,b=(j+1)*55/70;
    quad(point(-7,a),point(-7,b),point(7,b),point(7,a),path);
    const body=(x,u)=>across(x,u,min(deck(u)-.8,max(42.3,bottom(u))));
    quad(body(-7,a),body(7,a),body(7,b),body(-7,b),ashlar);
    for(const sign of both){
       const x=sign*7;
       quad(point(x,a),point(x,b),body(x,b),body(x,a),stone);
       quad(point(x*.84,a,.036),point(x*.84,b,.036),point(x,b,.036),point(x,a,.036),ivory);
    }
 }
 // The turned balusters share the vertices of adjacent rings.
 const rings=[[0,1.018],[.113,1.076],[.194,.682],[.362,.935],[.693,.417],[.777,.387],[.873,.928],[1,1.014]];
 const sides=lite?5:6;
 const circle=Array.from({length:sides},(_,j)=>[sin(TAU*j/sides),cos(TAU*j/sides)]);
 function baluster(x,z,y,h,r){
    for(let j=0;j<rings.length;j++){
       const [v,w]=rings[j],first=m.count();
       const [y0,r0]=rings[max(0,j-1)],[y1,r1]=rings[min(rings.length-1,j+1)];
       const slope=(r0-r1)*r/((y1-y0)*h);
       const mat=j===1||j===5?lime:j<4?ivory:white;
       for(const [a,b] of circle)m.vertex([x+r*w*a,y+h*v,z+r*w*b],unit([a,slope,b]),mat);
       if(j)m.bridge(first-sides,first,sides);
    }
 }
 function parapet(sign){
    const line=span(lite?64:82,t=>point(7*sign,110*t-55));
    course(sign,line,[[-.691,.003],[-.658,.164,ivory],[-.552,.261,white],[.183,.261,ivory],
       [.342,.146,white],[.342,-.078,ivory],[.279,-.129,gilt],[.236,-.279,cove],
       [.298,-.367,white],[.298,-.547,ivory],[.177,-.684,rose],[.177,-.742,gilt],[-.203,-.742,lime]]);
    for(const side of both){
       const railing=span(lite?31:42,t=>point(sign*7,side*mix(4.149,55,t)));
       course(sign,railing,[[-.541,1.179],[-.562,1.413,ivory],[-.467,1.516,white],
          [.147,1.516,ivory],[.254,1.463,gilt],[.254,1.286,white],[.157,1.183,ivory],[-.541,1.179,lime]]);
    }
    for(const x of [5.41,5.65]){
       tube(span(lite?56:74,t=>point(sign*x,t*110-55,.034)),.061,x>5.5?bronze:gilt,5);
    }
    for(const side of both){
       // Stop the handrail and lower moulding against a solid return.
       const x=6.831*sign,z=540+54.729*side,h=deck(54.729);
       box(x,h-.771,z,1.089,1.073,.604,ivory);
       box(x,h+.279,z,.961,.972,.598,shell);
       box(x,h+1.233,z,1.023,.303,.631,white);
       for(let j=0;j<54;j++){
          const z=side*(4.294+(j+.5)*.92);
          baluster(sign*6.846,540+z,deck(z)+.168,1.089,.156);
       }
    }
 }
 function spandrel(sign,side){
    const x=7.097*sign;
    const at=(u,t,d=0)=>across(x+sign*d,side*u,mix(bottom(u)+.613,deck(u)-.703,t));
    const breaks=[0,3.891,7.822,11.88,15.73,19.47,23.531,27.69,32.297,37.681,39.337];
    for(let j=0;j<breaks.length-1;j++){
       const a=breaks[j],b=breaks[j+1],mid=(a+b)*.5;
       const center=at(mid,.49,.109),ring=[at(a,0),at(a,1),at(mid,1),at(b,1),at(b,0),at(mid,0)];
       const tint=j%3===0?[.669,.667,.844,17]:j%2?[.478,.794,.783,17]:enamel;
       for(let i=0;i<ring.length;i++)tri(ring[i],ring[(i+1)%ring.length],center,shade(tint,.889+.203*random()));
       rod(at(a,0,.071),at(a,1,.071),.047,bronze,4);
       if(j<5||j===9){
          for(const t of [0,1])for(const u of [a,b])rod(center,at(u,t,.034),.027,gilt,4);
          continue;
       }
       // Each glass light has a different height. The tracery follows
       // the curvature of the arch below it and of the deck overhead.
       const width=(b-a)*.491,high=deck(mid)-bottom(mid)-1.4;
       const circle=(t,r,d=.198)=>at(mid+width*r*sin(TAU*t),.5+.49*r*cos(TAU*t),d);
       const picot=t=>circle(t,.683+.181*cos(4*t*TAU),.222);
       tube(span(lite?16:24,t=>circle(t,.962)),.067,ivory,5);
       tube(span(lite?20:32,picot),.054,gilt,5);
       for(let i=0;i<4;i++){
          const t=(i+.5)/4;
          rod(at(mid+width*Math.sign(sin(TAU*t)),i===0||i===3?1:0,.131),circle(t,.965),.064,ivory,5);
          if(j<6||lite)continue;
          rod(picot(t),at(mid,.5,.237),.036,gilt,4);
       }
       gem(...at(mid,.5,.262),.276,min(.493,.162*high),j%2?sapphire:clear,.544);
    }
    const lower=span(lite?31:46,t=>across(x,side*t*39.431,bottom(t*39.431)));
    course(sign,lower,[[-.321,.107],[-.281,-.388,lime],[.031,-.495,ivory],[.169,-.478,gilt],
       [.235,-.361,white],[.261,.399,inlay],[.312,.476,gilt],[.312,.561,white],
       [.225,.663,ivory],[.088,.711,gilt],[-.191,.638,lime]]);
    for(let j=0;j<19;j++){
       const u=1.027+j*2.022;
       rod(across(x+sign*.247,side*u,bottom(u)-.368),across(x+sign*.267,side*u,bottom(u)+.408),.033,ivory,4);
    }
 }
 // Stone figures at the landings. Tuck the far hand into the drapery
 // and turn each head slightly towards the middle of the crossing.
 function figure(x,y,z,a,h,hand,raised){
    const c=cos(a),s=sin(a);
    const p=(u,v,d=0)=>[x+h*(c*u+s*d),y+h*v,z+h*(c*d-s*u)];
    // A single vertex at either pole keeps even the small carved beads
    // on the wreath free of collapsed triangles.
    function oval(center,w,t,r,col,n=7,steps=4){
       const [x,y,z]=center;
       const top=m.vertex([x,y+h*t,z],[0,1,0],col);
       for(let j=1;j<steps;j++){
          const b=cos(PI*j/steps),d=sin(PI*j/steps),first=m.count();
          for(let k=0;k<n;k++){
             const u=d*sin(TAU*k/n),v=d*cos(TAU*k/n);
             const point=[x+h*(c*u*w+s*v*r),y+h*b*t,z+h*(c*v*r-s*u*w)];
             m.vertex(point,unit([c*u/w+s*v/r,b/t,c*v/r-s*u/w]),col);
          }
          if(j===1)for(let k=0;k<n;k++)m.face(top,first+k,first+(k+1)%n);
          else m.bridge(first,first-n,n);
       }
       const low=m.vertex([x,y-h*t,z],[0,-1,0],col);
       for(let k=0;k<n;k++)m.face(low,low-n+(k+1)%n,low-n+k);
    }
    const over=raised?.013:-.014;
    const body=[[0,.153,.117],[.058,.15,.114],[.219,.128,.113],[.348,.118,.093],
       [.477,.109,.079],[.567,.089,.067],[.648,.084,.061],[.71,.097,.071],
       [.764,.118,.065],[.796,.106,.066],[.826,.049,.055],[.844,.034,.04]];
    const count=lite?14:20;
    const cloth=(j,k)=>{
       const [v,r,b]=body[j],t=TAU*k/count;
       const d=t+.271*v+.17*sin(2.734+v*3.6);
       const fold=1-.118*cos(t*count*.5+v*1.044);
       const bend=over*sin(v*3.867)+hand*.014*sin(v*6.804);
       return p(bend+sin(d)*fold*r,v,cos(d)*fold*b+.012*sin(v*8.7)+.017*cos(7.2*v)*sin(d*2));
    };
    for(let j=0;j<body.length;j++){
       const first=m.count();
       for(let k=0;k<count;k++){
          const right=sub(cloth(j,k+1),cloth(j,k-1)),up=sub(cloth(min(body.length-1,j+1),k),cloth(max(0,j-1),k));
          m.vertex(cloth(j,k),unit(cross(right,up)),k%2?shell:lime);
       }
       if(j)m.bridge(first-count,first,count);
    }
    // Three overlapping folds of cloth fan down from one shoulder.
    for(let j=0;j<3;j++){
       const start=j*.049;
       const line=span(9,t=>p(hand*(.077-.154*t)*(1-.089*j),
          .709-start+.085*t-.058*sin(t*PI),.012+(.058+.009*j)*sin(t*PI)));
       tube(line,t=>h*(.013+.006*sin(t*PI)),j===1?ivory:shell,5,true);
    }
    rod(p(0,.781),p(0,.903),h*.043,ivory,7,h*.034);
    // Model the chin, cheek and brow in profile with a shallower eye socket.
    const tilt=hand*(raised?.012:.008);
    const face=(u,v,d)=>p(tilt+u+.173*hand*(d-.039),v,d-.173*hand*u);
    const rows=[[.849,.009,.011,.035],[.859,.025,.035,.029],[.88,.047,.052,.014],
       [.901,.054,.061,.009],[.913,.053,.055,.009],[.925,.056,.061,.008],
       [.95,.056,.06,.006],[.966,.036,.041,.005]];
    const onFace=(j,i)=>{
       const [v,w,r,d]=rows[j];
       return face(w*sin(i*PI/5),v,d+r*cos(i*PI/5));
    };
    for(let j=0;j<rows.length;j++){
       const first=m.count();
       for(let i=0;i<10;i++){
          const right=sub(onFace(j,i+1),onFace(j,i-1));
          const up=sub(onFace(min(rows.length-1,j+1),i),onFace(max(0,j-1),i));
          m.vertex(onFace(j,i),unit(cross(right,up)),j===4?lime:ivory);
       }
       if(j)m.bridge(first-10,first,10);
    }
    oval(face(0,.949,-.012),.066,.048,.072,shell,8,5);
    oval(face(0,.929,-.068),.053,.053,.041,lime,8,5);
    for(const k of both){
       const cheek=face(k*.012,.896,.067),nose=face(0,.898,.081);
       tri(face(0,.924,.068),cheek,nose,ivory);
       tri(nose,cheek,face(0,.893,.067),lime);
       const curl=span(8,t=>face(k*(.051+.008*sin(9.171*t)),.963-.155*t,-.007-.024*t));
       tube(curl,t=>h*(.023-.014*t),shell,5,true);
       if(lite)continue;
       tri(face(k*.009,.909,.067),face(k*.022,.916,.066),face(k*.038,.91,.052),ivory);
       tri(face(k*.009,.907,.066),face(k*.022,.909,.066),face(k*.038,.91,.052),cove);
       tri(face(0,.877,.068),face(k*.017,.879,.062),face(0,.882,.069),rose);
       const lock=span(6,t=>face(k*(.012+.046*sin(2.041*t)),.987-.088*t,.034-.116*t));
       tube(lock,h*.013,ivory,5,true);
    }
    tube(span(12,t=>face(.061*cos(t*PI),.945+.014*sin(t*PI),.059*sin(t*PI))),h*.005,gilt,4);
    for(const k of both){
       const b=p(.081*k,.772,.006),e=p(.131*k,.611,.034),w=p(.051*k,.623+.038*k*hand,.132);
       if(raised&&k!==hand){
          const high=p(.178*k,.901,.092);
          tube([b,p(.121*k,.757,.012),p(.183*k,.721,.041),p(.184*k,.77,.068),high],
             [h*.044,h*.043,h*.034,h*.03,h*.016],ivory,7,true);
          oval(high,.023,.039,.022,ivory);
          rod(high,p(.178*k,.991,.092),h*.009,gilt,5);
          gem(...p(.178*k,.992,.092),h*.024,h*.042,amber);
       }else{
          tube([b,p(.107*k,.747,.008),e,p(.106*k,.607,.084),w],
             [h*.043,h*.044,h*.039,h*.034,h*.021],shell,7,true);
          const folds=span(7,t=>p(k*(.091+.036*sin(t*PI)),.774-.269*t,.021*sin(t*PI)));
          tube(folds,t=>h*(.041-.023*t),ivory,6,true);
          oval(w,.027,.027,.024,ivory);
       }
    }
    const wreathLine=span(16,t=>p(.029*hand+.078*sin(t*TAU),.59+.078*cos(t*TAU),.146));
    tube(wreathLine,h*.011,gilt,5);
    if(!lite)for(let i=0;i<16;i+=2)oval(wreathLine[i],.013,.014,.012,white,5,3);
 }
 function pinnacle(x,y,z,h,r){
    const f=(a,k,c=ivory)=>[h*a,r*k,c];
    lathe(x,y,z,[f(0,1.02),f(.071,1.07,lime),f(.122,1.14,white),f(.168,.837,rose),
       f(.449,.674),f(.504,.86,gilt),f(.541,.88,white),f(.611,.469,ivory),
       f(.697,.258,gold),f(.732,.488,gilt),f(.774,.316,gold),f(1,.012,gilt)],ivory,8);
    if(h>3.21)gem(x,y+.74*h,z,.337*r,.057*h,amber);
 }
 // Two rising curves spring from the clustered shafts. The apices stay
 // below the crown, and the outer bays step down with the deck.
 const stops=[4.417,9.084,13.541,17.761,21.494,25.274,28.891,32.377,35.746,39.366,44.21];
 const scale=u=>min(1,max(.077,(50.379-u)/13.676));
 const bed=u=>crest(u)-.884*scale(u);
 const spring=u=>deck(u)+max(1.519,(bed(u)-deck(u))*.568);
 function gallery(sign,side){
    const x=sign*7.024;
    const pos=(u,y,d=0)=>across(x+sign*d,side*u,y);
    for(let j=1;j<stops.length;j++){
       const a=stops[j-1],b=stops[j],mid=(a+b)*.5,w=(b-a)*.5;
       const first=spring(a),last=spring(b);
       const height=bed(mid)-.471*scale(mid);
       const apex=height+.033;
       const k=min(1,max(.47,(height-.5*(first+last))*.493));
       const curve=(t,d=0,dh=0)=>{
          const f=1-abs(t*2-1),u=mid+Math.sign(t-.5)*w*(1-pow(f,1.743));
          const y=mix(t<.5?first:last,apex,f);
          return pos(u,y+dh,d);
       };
       const count=lite?8:10,line=span(count,t=>curve(t));
       for(const hand of both){
          const end=hand<0?a:b;
          const inside=t=>.5+.5*hand*t;
          const upper=t=>{
             const u=mix(mid,end,t);
             return pos(u,bed(u)+.244,.026);
          };
          const focal=pos(mix(mid,end,.771),mix(bed(end),mix(hand<0?first:last,apex,.357),.476),.148);
          const paneColor=pane(3+Math.floor((mid-4.)*.177)+hand);
          let prev=curve(.5);
          for(let i=1;i<=count/2;i++){
             const cur=curve(inside(i*2/count));
             tri(prev,cur,focal,shade(paneColor,1.014-.029*i));
             prev=cur;
          }
          tri(prev,upper(1),focal,paneColor);
          tri(upper(1),upper(.45),focal,shade(paneColor,1.064));
          tri(upper(.45),upper(0),focal,shade(paneColor,.883));
          tri(upper(0),curve(.5),focal,paneColor);
          tube([upper(.45),focal,curve(inside(.748),.031)],[.042,.041,.036],gilt,4);
          if(j>8)continue;
          const tip=curve(inside(.412),.145,-.209*k);
          const q=curve(inside(.133),.14,-.058*k);
          const tail=curve(inside(.811),.132,-.061*k);
          const cusp=span(lite?4:6,t=>{
             const [x,y,z]=W.lerp(tail,tip,t);
             return [x,y+.174*k*sin(PI*t),z+hand*side*.111*k*sin(PI*t)];
          });
          tube(cusp,.058,white,4);
          rod(q,tip,.053,gilt,4);
          gem(...tip,.082,.163*k,gilt,1,4);
       }
       course(sign,line,[[-.193,.228*k],[-.244,.041*k,ivory],[-.182,-.063*k,gilt],
          [.174,-.063*k,lime],[.219,.027*k,white],[.219,.136*k,shell],
          [.151,.239*k,gilt],[.084,.272*k,ivory],[-.193,.228*k,lime]],true);
       const z=540+side*b,h=deck(b),r=last-h;
       if(j===5||j===9)continue;
       if(j===10){
          box(x,h-.127,z,.512,1.814,.568,ivory);
          continue;
       }
       const r0=min(.91,r*.401);
       lathe(x,h,z,[[0,.342],[.216,.378],[.272,.311,white],[r0,.212],
          [r0+.081,.254,gilt],[r-.368,.176],[r-.242,.257,rose],[r-.142,.314,gilt],
          [r+.038,.338,white],[r+.151,.284,ivory],[r+.166,.01,shell]],shell,lite?6:8);
       for(const d of both){
          rod(pos(b+d*.156,h+.376,.084),pos(b+d*.156,last-.174,.084),.087,ivory,5,.068);
       }
       rod(pos(b,last-.081,.179),pos(b,bed(b)+.121,.179),.067,white,5,.037);
       if(j<8&&!lite){
          for(const hand of both){
             const p=(u,v,d)=>pos(b+hand*u,last+v,d);
             const l=p(.032,-.337,.251),tip=p(.254,.289,.206);
             tri(l,tip,p(.119,.059,.363),gilt);tri(l,p(.119,.059,.363),p(.264,-.107,.193),ivory);
          }
       }
    }
    // Hammered metal seams divide the bent upper panes into short lights.
    const cap=span(lite?33:46,t=>{
       const u=mix(4.227,49.146,t);
       return [...pos(u,crest(u)),scale(u)];
    });
    const profile=[[-.318,-.761],[-.264,-.583,white],[-.274,.468,pearl],
       [-.318,.573,gilt],[-.291,.719,white],[.271,.719,ivory],[.366,.602,gilt],
       [.299,.476,white],[.313,-.462,pearl],[.372,-.561,gilt],[.372,-.69,ivory],
       [.281,-.814,rose],[.241,-.894,gold],[-.214,-.894,lime],[-.318,-.761,white]];
    course(sign,cap,profile);
    for(let j=1;j<19;j++){
       const u=mix(4.23,49.361,j/19);
       for(const d of [-.296,.324])rod(pos(u,crest(u)-.554*scale(u),d),pos(u,crest(u)+.555*scale(u),d),.037,j%2?ivory:gilt,4);
    }
 }
 function buttress(sign,side){
    const x=sign*7.032;
    for(const u of [25.274,39.366]){
       const z=540+u*side,bank=u>32.,a=deck(u),h=crest(u),b=bank?42.287:bottom(u)-1.206;
       const w=bank?1.425:1.046;
       if(bank){
          // The broad foot finishes below the downhill edge of the paving.
          const sill=deck(u+1.277)-.113;
          box(x-sign*.797,40.64,z,2.486,sill-40.64,2.511,stone);
          box(x-sign*.536,42.683,z,1.968,sill-42.639,2.247,lime);
       }else{
          lathe(x,b,z,[[0,.011],[.131,.139,gold],[.72,.431],[1.107,.661,rose],[1.222,.684,gilt],
             [a-b+.017,.641,ivory]],ivory,8);
       }
       const lower=bank?43.21:b+1.173;
       box(x,lower,z,1.174,h+.7-lower,w,ivory);
       for(const k of both){
          const u0=z+k*w*.433;
          box(x+sign*.452,lower+.034,u0,.436,h+.672-lower,w*.22,shell);
          rod([x+sign*.672,lower+.036,u0],[x+sign*.672,h+.641,u0],.071,white,6);
       }
       const seam=(y,mat)=>{
          box(x,y,z,1.454,.186,w*1.242,mat);
          box(x,y+.171,z,1.478,.096,w*1.296,white);
       };
       seam(lower,rose);seam(a-.475,rose);seam(h+.327,lime);
       for(const d of both){
          box(x+d*.601,lower+.237,z,.051,h-lower+.034,w*.602,enamel);
          for(const k of both)box(x+d*.627,lower+.238,z+k*w*.301,.049,h-lower+.089,.04,gilt);
       }
       pinnacle(x,h+.531,z,bank?4.792:3.748,bank?.551:.486);
       if(!bank)pinnacle(x-sign*.711,h+.197,z,2.946,.287);
    }
    // The dark glass is set behind a pointed archivolt and two stone jambs.
    const pillar=side*43.219;
    const p=(u,y,d=0)=>across(x+sign*d,pillar+u,y);
    const recess=[.182,.155,.128,3];
    const portal=t=>p((t<.5?-1:1)*1.413*(1-pow(1-abs(2*t-1),1.828)),50.998+1.861*(1-abs(t*2-1)),.057);
    const line=[p(-1.413,43,.057),...span(14,portal),p(1.413,43,.057)];
    for(let j=1;j<line.length;j++)tri(line[j-1],line[j],p(0,49.46,.034),recess);
    tri(line.at(-1),line[0],p(0,49.46,.034),recess);
    course(sign,line,[[0,-.068],[.143,.036,cove],[.221,.064,rose],[.303,.138,lime],
       [.296,.286,ivory],[.184,.317,white],[.113,.477,lime],[-.006,.476,rose]],true);
    for(const k of both){
       const t=2.183*k;
       box(...p(t,44.515,.142),.437,8.569,.543,ivory);
       box(...p(t,50.63,.154),.542,.398,.714,white);
    }
    for(const u of [44.214,49.157,54.12]){
       const z=540+side*u,y=deck(u),h=u>52?1.571:1.263;
       lathe(x+(u===49.157?0:sign*.417),y,z,[[0,.687],[.181,.762],[.287,.625,rose],
          [h-.199,.568],[h-.113,.692,gilt],[h,.712,white],[h,.012]],ivory,8);
       if(u===49.157)pinnacle(x,y+h,z,2.94,.486);
       else {
          const size=u>52?3.877:3.228;
          figure(x+sign*.527,y+h,z,sign*1.491+side*.42,size,side,u>52);
       }
    }
 }
 for(const sign of both){
    parapet(sign);
    for(const side of both){
       spandrel(sign,side);
       gallery(sign,side);
       buttress(sign,side);
    }
 }
 // A pair of cantilevered stone bays carries the pavilion out beyond the
 // gallery. The mouldings turn around each splayed face of the balcony.
 function balcony(sign){
    const out=u=>8.232+1.124*(1-abs(u)/4.382);
    const p=(u,y,d=0)=>across(sign*(out(u)+d),u,y);
    for(const side of both){
       const u=4.437*side,a=p(0,62.706),b=p(u,62.577);
       const lip=t=>p(u*t,59.396+1.806*pow(t,.759),.021);
       const floor=(t,d=0)=>p(u*t,62.706-.129*t,d);
       quad(a,b,across(sign*6.961,u,62.577),across(sign*6.961,0,62.706),ivory);
       const lower=(t,d)=>across(sign*d,u*t,59.396+1.806*pow(t,.759));
       for(let j=0;j<7;j++){
          const t=j/7,f=(j+1)/7;
          quad(lip(t),lip(f),floor(f),floor(t),shade(j%3?ivory:rose,.891+.079*random()));
          quad(lip(t),lower(t,6.847),lower(f,6.847),lip(f),lime);
          if(j>0)rod(lip(t),p(u*t,61.643-.124*t,.072),.037,gilt,4);
       }
       tube(span(12,lip),.174,shell,7);
       tube(span(12,t=>p(u*t,59.702+1.806*pow(t,.759),.058)),.056,gilt,5);
       course(sign,[a,b],[[-.176,-1.184],[.067,-1.149,rose],[.171,-.977,ivory],
          [.171,-.824,gilt],[.253,-.746,white],[.253,-.622,shell],[.069,-.542,cove],
          [.13,-.343,pearl],[.298,-.17,white],[.298,.148,ivory],[.167,.264,gilt],
          [-.446,.264,white],[-.462,.087,lime],[-.161,-.062,shell]]);
       course(sign,[a,b],[[-.458,1.194],[-.529,1.373,shell],[-.429,1.507,white],
          [.208,1.507,ivory],[.305,1.459,gilt],[.298,1.336,ivory],[.183,1.197,white],[-.458,1.194,lime]]);
       for(let i=1;i<=5;i++){
          const t=i/6,[x,y,z]=floor(t,-.068);
          baluster(x,z,y+.229,1.012,.153);
       }
       // The underside tapers into a central pendant, its brackets
       // returning into the two outer piers above the river.
       const corbel=span(11,t=>p(side*(4.33-1.032*t*t),59.41+1.832*t,.038));
       tube(corbel,t=>.104+.12*t,ivory,7);
       rod(p(0,59.015,.318),p(side*.978,60.222,.224),.094,gilt);
       rod(p(0,61.428,.194),p(side*.978,60.222,.212),.119,shell);
    }
    baluster(sign*out(0),540,62.864,1.174,.227);
    // A separate girdle and crown break the blue drop into smaller facets.
    const cut=(i,k,d)=>{
       const a=i*PI/4,r=k/(1.+.313*(i%2));
       return p(.929*r*sin(a),60.218+1.141*r*cos(a),d);
    };
    const center=p(0,60.218,1.012);
    for(let i=0;i<8;i++){
       const a=cut(i,1,.253),b=cut(i+1,1,.253),c=cut(i,.646,.762),d=cut(i+1,.646,.762);
       tri(a,b,c,sapphire);tri(c,b,d,shade(sapphire,.863));tri(center,c,d,sapphire);
       rod(a,b,.073,gilt,5);
    }
    gem(...p(0,58.898,.359),.147,.371,gold);
 }
 const pillar=4.428,seat=7.883;
 function clustered(sign,side){
    const x=seat*sign,z=540+side*pillar;
    lathe(x,59.01,z,[[0,.022],[.274,.271,gilt],[1.322,.657],[1.666,.801,ivory],[1.761,.849,gold],
       [2.269,.798],[2.733,.901,white],[3.17,.95,rose],[3.51,.931,gilt],
       [3.773,.863,ivory],[3.918,.706],[5.139,.611],[5.276,.772,white],[5.376,.648,gilt],
       [5.612,.498],[8.441,.433],[8.59,.621,white],[8.682,.603,gilt],
       [8.979,.79],[9.094,.812,white],[9.176,.691],[14.966,.504]],shell,10);
    for(let i=0;i<6;i++){
       const a=TAU*i/6,xx=x+.53*cos(a),zz=z+.53*sin(a);
       lathe(xx,64.189,zz,[[0,.166],[.296,.166],[.382,.129,gilt],
         [3.217,.122],[3.368,.158,gilt],[3.74,.234,white],[3.834,.138]],i%2?ivory:shell,6);
    }
    // Slender colonettes bind the springers back to a stepped buttress.
    const base=sign*(seat+.536);
    box(base,63.127,z,.431,11.049,.661,ivory);
    for(const k of both){
       const off=z+.317*k;
       rod([base+.181*sign,63.708,off],[base+.181*sign,74.738,off],.121,shell,6,.096);
       rod([base+.261*sign,64.61,off],[base+.261*sign,72.844,off],.047,gilt,5);
    }
    box(base+sign*.221,64.541,z,.054,8.634,.352,pearl);
    box(sign*7.113,63.684,z,1.116,.361,.727,shell);
    for(let j=0;j<8;j++){
       const a=TAU*(j+.5)/8,s=sin(a),c=cos(a);
       const leaf=(d,y,r)=>[x+s*r+c*d,y,z+c*r-s*d];
       const base=leaf(0,67.474,.582),tip=leaf(0,68.029,.842),mid=leaf(0,67.951,.933);
       const l=leaf(-.134,67.877,.708),r=leaf(.134,67.877,.708);
       tri(base,l,mid,shell);tri(mid,l,tip,ivory);
       tri(base,mid,r,lime);tri(mid,tip,r,white);
    }
    for(const [y,h,w,mat] of [[62.167,.249,1.683,shell],[62.407,.123,1.731,gilt],[63.963,.241,1.463,ivory],
        [64.193,.117,1.493,white],[73.21,.129,1.208,gilt],[73.328,.304,1.324,ivory],[73.623,.198,1.447,white]]){
       box(x,y,z,w,h,w,mat);
    }
    pinnacle(base,73.694,z,4.114,.435);
    pinnacle(x-sign*.541,73.684,z+side*.299,3.247,.364);
 }
 // A cusped window. Both the frame and the convex glass follow the
 // pointed outline, catching light even at a grazing angle.
 function lantern(sign,inner=false){
    const p=(t,r,d)=>across(sign*(seat+(inner?-.754*d:d)),1.532*r*sin(t*TAU)*sin(PI*t),73.796+1.516*r*cos(t*TAU));
    const n=lite||inner?20:32;
    for(const [scale,r,d,c] of [[1.154,.159,.689,shell],[1.023,.113,.829,gilt],[.914,.049,.885,gold]]){
       tube(span(n,t=>p(t,scale,d)),r,c,7);
    }
    const center=across(sign*(seat+(inner?-.913:1.229)),0,73.453);
    for(let j=0;j<n;j++){
       const a=j/n,b=(j+1)/n;
       const aa=p(a,.973,.766),bb=p(b,.973,.766);
       tri(center,aa,bb,amber);
       if(j%(n/4)===0)rod(aa,center,.019,white,4);
    }
    if(!inner)gem(sign*(seat+.871),75.58,540,.131,.291,gilt);
 }
 function gable(sign){
    const x=sign*seat,p=(u,h,d=0)=>across(x+sign*d,u,h);
    const bow=(t,d=0)=>p(Math.sign(t-.5)*3.728*(1-pow(1-abs(2*t-1),1.774)),67.903+4.256*(1-abs(2*t-1)),d);
    const ridge=(t,d=0,drop=0)=>{
       const a=abs(t*2-1);
       return p(Math.sign(t-.5)*4.546*a*(.516+.484*a),79.388-5.666*a-drop,d);
    };
    const n=lite?14:20;
    for(const s of both){
       const f=t=>.5+.5*s*t;
       const eye=p(s*2.849,73.009,.297);
       const upper=t=>ridge(f(t),.212,2.027-.949*t);
       // The cusped gable glass breaks into radiating angular lights.
       for(let j=0;j<n/2;j++){
          const a=j/(n/2),b=(j+1)/(n/2);
          tri(bow(f(a)),bow(f(b)),eye,pane(j<3?5:1));
          tri(upper(b),upper(a),eye,pane(j<5?2:0));
          quad(ridge(f(a),.141),ridge(f(b),.141),upper(b),upper(a),shade(j%3===0?clear:pearl,.941+.121*random()));
       }
       tri(bow(f(0)),upper(0),eye,clear);
       tri(bow(f(1)),upper(1),eye,clear);
       rod(eye,upper(.54),.051,gilt,5);
       rod(eye,bow(f(.589)),.054,gold,4);
       const cusp=(t,y=0)=>p(s*(.412+3.484*(1-pow(1-t,1.337))),71.923-4.093*t+y,.307);
       tube(span(13,t=>cusp(t)),.109,ivory,6);
       tube(span(13,t=>cusp(t,.191)),.058,gilt,5);
       for(const t of [.29,.625,.863]){
          const d=cusp(t),foot=bow(f(t),.288);
          rod(d,foot,.074,ivory,5);
          gem(...d,.092,.139,t===.625?gilt:white);
       }
    }
    course(sign,span(n,t=>bow(t)),[[-.584,.807],[-.616,.204,ivory],[-.548,.048,gilt],[-.363,-.081,white],
       [.316,-.081,rose],[.431,.009,ivory],[.477,.117,gold],[.477,.231,lime],[.616,.36,shell],
       [.617,.516,ivory],[.431,.624,rose],[.439,.766,gilt],[.279,.849,shell],[-.584,.807,lime]],true);
    course(sign,span(n,t=>ridge(t)),[[-.284,-.374],[-.444,-.318,shell],[-.437,.096,ivory],[-.316,.214,gilt],
       [.412,.214,shell],[.542,.177,gold],[.551,.081,gilt],[.414,.013,white],
       [.402,-.217,ivory],[.458,-.328,rose],[.313,-.414,gilt],[-.284,-.374,lime]],true);
    const inner=span(n,t=>ridge(t,.227,2.027-.949*abs(t*2-1)));
    course(sign,inner,[[-.331,-.262],[-.329,-.131,shell],[.24,-.102,rose],
       [.338,.049,ivory],[.321,.19,shell],[.197,.276,gold],[-.331,.273,lime]],true);
    lantern(sign);lantern(sign,true);
    lathe(x,79.282,540,[[0,.168],[.191,.248],[.353,.154,gold],[.652,.426,gilt],
       [.854,.333,gold],[1.093,.091],[2.871,.008,gilt]],gilt,8);
 }
 // A quadripartite glass vault spans the walk. The crossing ribs land
 // on the same four capitals that carry the two riverside gables.
 function vault(){
    const roof=(u,v)=>{
       const a=(Math.sqrt(.516*.516+1.936*abs(v))-.516)/.968;
       return [seat*u,79.388-5.666*a+2.492*abs(v)*(1-u*u),540+4.546*v];
    };
    const rib=(t,s)=>[s*seat*(1-pow(t,1.796)),68.029+8.173*t,0];
    for(const side of both){
       const frame=(t,h=0)=>{
          const [x,y]=rib(1-abs(2*t-1),Math.sign(t-.5));
          return [x,y+h,540+side*pillar];
       };
       tube(span(24,t=>frame(t)),.334,ivory,8);
       tube(span(24,t=>frame(t,.437)),.116,gilt,6);
       tube(span(24,t=>roof(2*t-1,side)),.179,shell,7);
       for(const sign of both){
          // Narrow clear panels over the gallery. Longitudinal seams
          // carry on across the ridge into the opposite pitch.
          for(let i=0;i<4;i++){
             const a=sign*i*.25,b=sign*(i+1)*.25;
             for(let j=0;j<5;j++){
                const c=side*.2*j,d=side*.2*(j+1);
                quad(roof(a,c),roof(b,c),roof(b,d),roof(a,d),pane(i+j+6));
             }
             tube(span(8,t=>roof(a,t*side)),.072,gilt,5);
          }
          const diagonal=t=>[sign*seat*(1-pow(t,1.761)),68.017+10.603*t,540+side*pillar*(1-pow(t,1.761))];
          tube(span(18,diagonal),.236,ivory,7);
          tube(span(18,t=>W.ray(diagonal(t),[0,-1,0],.221)),.067,gilt,5);
          // A quatrefoil and its two curved ties brace the open space
          // between the cross arch and the lower edge of the roof.
          const at=(u,h,d=0)=>[sign*(5.369+u),73.791+h-.371*u,540+side*(pillar+d)];
          const wheel=(t,r)=>at(r*sin(t*TAU),r*cos(t*TAU));
          const foil=t=>wheel(t,.606+.186*cos(t*4*TAU));
          tube(span(lite?16:22,t=>wheel(t,.901)),.112,ivory,6);
          tube(span(lite?16:24,foil),.069,gilt,5);
          for(const hand of both){
             const a=hand<0?.372:.863;
             const top=roof(a*sign,side),foot=frame(.5+.5*sign*a,.196);
             const b=wheel(hand*.25,.903);
             rod(b,top,.114,shell,6);rod(b,foot,.141,ivory,6);
             rod(foot,top,.089,gilt,5);
          }
       }
    }
    rod(roof(-1,0),roof(1,0),.178,gilt,8);
    lathe(0,77.747,540,[[0,.052],[.229,.221],[.313,.184],[.561,.466,ivory],[.64,.497,gilt],
       [1.313,.251,white],[1.627,.187]],gold,10);
 }
 for(const sign of both){
    balcony(sign);
    for(const side of both)clustered(sign,side);
    gable(sign);
 }
 vault();
 if(!W.programs.prism){
    W.register('prism',W.craftVertex,prismatic);
    W.register('prismShadow',W.craftVertex,'void main(){}');
 }
 return m.finish({key:'prism',detail:'jewels.jpg',bounds:[0,61,540,68]});
};
// Skip the leaded glass during the first colour pass, preserving
// depth tests, pick IDs and the single shared vertex buffer. All three
// corners of a triangle use the same material in the bridge workshop.
W.bridgeLayers=m=>{
 const data=m.vertices,ids=m.indices;
 const pane=i=>{
    const kind=data[ids[i]*10+9];
    return kind===2||kind===12;
 };
 let cut=0;
 for(let i=0;i<ids.length;i+=3)if(!pane(i))cut+=3;
 const ordered=new ids.constructor(ids.length);
 let opaque=0,glass=cut;
 for(let i=0;i<ids.length;i+=3){
    const clear=pane(i),j=clear?glass:opaque;
    if(clear)glass+=3;else opaque+=3;
    ordered[j]=ids[i];ordered[j+1]=ids[i+1];ordered[j+2]=ids[i+2];
 }
 return [{...m,indices:ordered.subarray(0,cut)},
    {...m,indices:ordered.subarray(cut),glazed:true}];
};
const prismatic=`in vec3 world,N;
in vec4 pigment;
out vec4 result;
float gritTile(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711,.00583))));}
// The same coloured facets intercept a different part of the walk at
// each sun pose. Deck coordinates are fixed to the arch, including its
// sloping approaches. Keep the eight maps and the film in one material.
vec3 leadedLight(float z){
   // Moonlight follows the morning azimuth. Share that projection
   // and use the last row for the low light crossing the bay.
   float row=moonlit()?1.:min(sunSlot,7.);
   vec2 st=vec2(z/112.+.5,.2+.1*(row+.5+world.x/16.));
   vec3 tint=texture(wallTex,st).rgb;
   return max(tint-.019,0.)*smoothstep(.03,.29,sun.y)*(moonlit()?.187:1.);
}
vec3 shoulder(vec3 c){
   return min(c,vec3(.806))+.228*(1.-exp(-4.386*max(vec3(0.),c-.806)));
}
float sheen(vec3 n,vec3 ray,float gloss){
   return pow(clamp(dot(n,ray)/max(.001,length(ray)),0.,1.),gloss);
}
// For a parallel sided panel the exiting ray returns to its original
// direction, displaced by the thickness and the angle of incidence.
// Avoid picking up the edge of the stone tracery in front of a window.
vec3 throughPanel(vec3 face,vec3 n,vec3 v,float thick,float amount){
   vec2 uv=gl_FragCoord.xy/resolution;
   float depth=dot(world-eye,front);
   vec3 bent=refract(-v,n,.658);
   vec3 hit=world-eye+bent*(thick/max(.62,-dot(bent,n)));
   vec2 st=.5+.5*vec2(dot(hit,right),dot(hit,up))/(lens*max(.011,dot(hit,front)));
   vec2 offset=st-uv;
   vec2 safe=min(st,1.-st)*resolution;
   offset*=smoothstep(.5,4.,min(safe.x,safe.y));
   float back=viewDepth(textureLod(depthTex,uv+offset,0.).r);
   vec2 target=uv+offset*smoothstep(.018,.326,back-depth);
   vec3 beyond=textureLod(sceneTex,target,0.).rgb;
   float oblique=pow(1.-clamp(dot(v,n),0.,1.),4.);
   vec3 transmission=mix(vec3(.73,.765,.85),min(face*face,1.),.488);
   vec3 tinted=beyond*sqrt(transmission)+face*.239;
   float through=amount*(1.-oblique)*(1.-smoothstep(75.,277.,depth)*.84);
   // Thin clouds and pale sky stay luminous. Dark foliage retains the
   // silhouette of its branches behind the coloured panel.
   return sqrt(mix(face*face,tinted*tinted,through));
}
void main(){
   vec3 v=normalize(eye-world);
   vec3 n=normalize(N);if(dot(n,v)<0.)n=-n;
   float z=world.z-540.,u=abs(z),x=abs(world.x);
   float deck=54.+4.35*(1.+cos(3.14159265*u/55.));
   float h=world.y-deck;
   float vis=occlusion(world,.089);
   float rim=pow(max(0.,1.-abs(dot(n,v))),3.);
   float back=clamp(dot(v,-sun),0.,1.);
   float reverse=back*back*back*back;
   float sunlit=max(0.,dot(n,sun))*vis;
   int kind=int(pigment.w+.5);
   vec3 color=pigment.rgb;
   if(kind==10){
      if(u<2.1&&world.y>71.){
         // The cut window has a honey-coloured edge and a clear centre.
         vec2 st=vec2(z*sign(world.x)/2.44,(73.553-world.y)/3.33);
         vec2 uv=clamp(st+.5,.006,.994);
         vec3 film=texture(wallTex,vec2(.5,.2)*vec2((3.+uv.x)*.125,.751+.248*uv.y)).rgb;
         float core=1.-smoothstep(.086,.598,length(st));
         float flash=sheen(n,v-sun,18.);
         color=mix(vec3(.747,.461,.131),film,.357)+vec3(.146,.293,.539)*core;
         color*=.849+.093*core;
         color+=vec3(-.055,.056,.158)*smoothstep(.37,.871,core);
         color+=vec3(.041,.054,.107)*smoothstep(.18,.912,n.y);
         color+=vec3(.072,.067,.051)*flash+vec3(.069,.116,.181)*core*core*(.313+reverse);
      }else color=vec3(1.11,.911,.649)*(.861+.217*n.y+.186*reverse);
   }else if(kind==2||kind==11||kind==12||kind==17||kind==18){
      // The same two strips of valley glass wrap the upper lights and
      // the arch below the walk. Each facet disperses the reflected sky.
      float s=min(1.,pow(u/52.05,1.211));
      float crest=55.651+17.44*pow(max(0.,1.-s*s*(3.-2.*s)),.953);
      float soffit=59.9-13.427*pow(u/39.1,2.296);
      float band=clamp(.49-(world.y-crest)*1.021,.003,.997);
      float depth=clamp((-h-.651)/max(1.,deck-soffit-1.213),.003,.997);
      float along=clamp((u-4.23)/45.99,.01,.99);
      float inclination=.773*dot(n,vec3(.16,.391,1.))+.666*v.z-.349*v.y;
      float flash=sheen(n,v-sun,21.);
      vec3 ray=reflect(-v,n);
      vec3 horizon=mix(vec3(.266,.441,.461),sky(ray),smoothstep(-.36,.376,ray.y));
      vec3 light=vec3(1.,.816,.487);
      float phase=.556*z+.238*world.y+inclination*3.38+.612*ray.z;
      vec3 fire=cos(phase+vec3(.42,2.514,4.609));
      // The coloured bands belong to the bent glass. Their edges
      // follow the stone frame as the viewing angle changes.
      float cut=dot(n,vec3(.162,.721,-.389));
      float edge=abs(dot(v,n));
      float angle=.358*z+.411*world.y+2.614*cut+.527*ray.y+.179*world.x;
      vec3 spectrum=.5+.5*cos(angle+vec3(.0,2.21,4.195));
      vec3 transmitted=mix(vec3(.242,.486,.795),vec3(.184,.847,.894),spectrum.g);
      transmitted=mix(transmitted,vec3(.867,.449,.295),.644*pow(spectrum.r,2.6));
      transmitted=mix(transmitted,vec3(.617,.375,.898),.459*pow(spectrum.b,1.87));
      float gleam=sheen(n,v+sun,41.)*vis;
      if(kind==11){
         float blue=.5+.5*n.y;
         color=mix(vec3(.079,.291,.604),vec3(.591,.89,1.146),blue);
         color+=vec3(.251,.301,.347)*sheen(n,vec3(sign(world.x),.49,.286),13.);
         color+=light*(rim*.537+1.02*gleam+.201*flash)+.093*fire;
      }else if(kind==12){
         vec3 film=texture(wallTex,vec2(.5,.2)*vec2(.041+along*.747,.032+band*.214)).rgb;
         float wave=1.-smoothstep(.117,.576,abs(band-.36));
         float prism=sin(16.26*along+1.126*inclination+band*.936);
         color=mix(film,vec3(.329,.615,.853),.39);
         color=mix(color,transmitted,.363);
         color+=fire*(.073+.024*flash)+prism*vec3(.054,.006,-.071);
         color+=vec3(.061,.085,.104)*wave;
         color=mix(color,light,.242*smoothstep(.571,.973,band));
         float goldLight=pow(max(.0,cos(23.6*along+inclination*1.247-.771)),12.);
         color+=light*(.086+.596*flash)*goldLight*(.417+.717*reverse);
      }else if(kind==17||kind==18){
         float p=clamp((u-13.7)/25.871,.119,.994);
         vec3 film=texture(wallTex,vec2(.5,.2)*vec2(p,.407+.302*depth)).rgb;
         float grain=texture(rockTex,world.zy*.169).g-.537;
         float seed=cos(.632*u+.412*world.y+inclination);
         vec3 tint=kind==17?vec3(.59,.812,.811):vec3(.573,.677,.911);
         color=.428*film+.286*pigment.rgb+.286*tint;
         color=mix(color,transmitted,kind==18?.441:.217);
         color+=.067*fire+.071*seed*vec3(.792,.364,-.286)+.166*grain;
         color*=vec3(.863,.887,.905)*(.896+.104*smoothstep(-.47,.36,ray.y));
         color+=vec3(.083,.094,.077)*flash;
         if(kind==18){
            float b=world.y-soffit;
            float bevel=1.-smoothstep(.12,.439,abs(b-.224));
            color+=.07*bevel+.014*fire+.063*light*reverse;
         }
      }else{
         vec3 film=texture(wallTex,vec2(.5,.2)*vec2(.064+along*.681,.041+band*.287)).rgb;
         color=.589*pigment.rgb+.214*film+.197*vec3(.429,.667,.761);
         color=mix(color,transmitted,.469);
         color+=.076*fire+.073*light*flash;
      }
      float caustic=pow(max(0.,cos(phase*1.782+1.122*ray.y)),11.);
      color=mix(color,horizon,.072+.252*rim);
      // Thicker, oblique facets have a deeper colour. The rim and
      // moving highlights remain almost clear.
      float l=dot(color,vec3(.229,.651,.12));
      color=mix(vec3(l),color,1.084-.247*rim);
      color*=mix(.764,1.,edge);
      vec3 raking=mix(vec3(.051,.046,.029),vec3(.131,.098,.049),smoothstep(.4,.96,ray.y));
      color+=raking*reverse;
      // The two glass ribbons catch a narrow transmitted highlight
      // where the solar ray passes through both faces of the bevel.
      // Follow each pane in the rail, not a fixed streak on the lens.
      float crown=1.-smoothstep(.423,1.219,abs(world.y-crest));
      float rail=1.-smoothstep(.264,.573,abs(world.y-soffit));
      float radius=clamp((u-3.974)/44.,0.,1.);
      float slope=sign(z)*(.026+.614*sin(radius*3.141593));
      vec3 axis=normalize(vec3(.0,slope,1.));
      float refraction=dot(v+sun,axis);
      float flare=exp(-refraction*refraction*103.);
      float scale=clamp(.21+.79*vis+.38*reverse,0.,1.);
      float silver=flare*crown+rail*.217*gleam;
      vec3 edgeLight=mix(vec3(1.243,.782,.395),vec3(.917,.941,1.04),smoothstep(.316,.883,sun.y));
      color*=vec3(.967,.93,.935)*(.862+.122*vis+.073*reverse);
      if(kind==2||kind==12){
         // Warm light along the ridge, cooler body on the cut faces.
         // The translucent inset still shows the landscape beyond.
         float top=1.-smoothstep(1.12,5.62,abs(world.y-crest));
         float pane=cos((u-4.227)*1.52+.027*u);
         vec3 stain=archStain(z);
         float window=(.306+.28*reverse+.246*scale)*(.71+.29*top);
         vec3 body=stain*(.819+.117*pane)+vec3(.187,.221,.271);
         color=mix(color,body,window*(.72+.28*edge));
         float firelight=(moonlit()?.093:.199+.397*reverse+.096*scale);
         color+=top*firelight*(.849*stain+.151*light)*(1.+.443*pane);
      }
      color+=scale*edgeLight*silver*(.171+.742*reverse+.133*flash);
      color=mix(color,horizon,.061+.149*rim);
      float gem=pow(max(0.,dot(ray,sun)),17.)*vis;
      color+=light*(.786*gleam+.028*reverse+.227*gem)+(.076+.192*reverse)*caustic*(.767+.324*fire);
      color=shoulder(color);
      if(!reflecting&&atlas.z==0.&&(kind==2||kind==12)){
         color=throughPanel(color,n,v,kind==2?.117:.185,kind==2?.53:.282);
      }
      if(reflecting)color=(color+(color-dot(color,vec3(.231,.654,.115)))*.413)*1.112;
   }else if(kind==1){
      vec3 ray=reflect(-v,n);
      vec3 env=mix(vec3(.247,.212,.166),sky(ray),smoothstep(-.317,.374,ray.y));
      float glint=sheen(n,v+sun,57.);
      float wear=texture(rockTex,world.zy*.479).r-.552;
      color*=vec3(.734,.699,.653)+env*.477+.094*wear+.281*rim;
      color*=.723+.332*sunlit+.174*reverse;
      color*=vec3(1.028,.993,.914);
      color+=vec3(1.,.842,.603)*(.117*smoothstep(.13,.641,ray.y)+2.127*glint*vis);
      color=shoulder(color);
   }else{
      vec3 q=abs(n);
      vec2 uv=q.y>.62?world.xz:vec2(q.x>q.z?world.z:world.x,world.y);
      float grain=texture(rockTex,uv*.147).r-.569;
      float dust=texture(soilTex,uv*.613).g-.422;
      vec3 bump=texture(stoneNormalTex,uv*.596).rgb-.5;
      n=normalize(n+.283*(bump-n*dot(bump,n)));
      float skyLight=n.y*.5+.5;
      float ambient=.984;
      if(kind==19){
         vec2 st=world.xz*vec2(.498,.922);
         st.x+=.5*mod(floor(st.y),2.);
         vec2 edge=.5-abs(fract(st)-.5);
         float joint=min(edge.x,edge.y);
         float fade=1.-smoothstep(.091,.496,length(fwidth(st)));
         ambient*=.839+.079*gritTile(floor(st));
         ambient-=.177*fade*(1.-smoothstep(.007,.039,joint));
         float wave=cos(.766*z+.91*world.x+1.71*grain)+sin(.62*world.x-1.216*z+.418);
         color+=vec3(.029,.16,.227)*(.321+.482*smoothstep(47.1,58.7,world.y)+wave*.157);
      }
      if(kind==3||kind==4){
         vec2 tile=uv*(kind==3?vec2(.646,1.768):vec2(2.1,3.14));
         tile.x+=.5*mod(floor(tile.y),2.);
         vec2 edge=.5-abs(fract(tile)-.5);
         float joint=min(edge.x,edge.y);
         float scale=max(fwidth(tile.y),fwidth(uv.x)*(kind==3?.646:2.1));
         float fade=1.-smoothstep(.239,.977,scale);
         ambient-=.216*fade*(1.-smoothstep(.003,.031+scale*.5,joint));
         color*=.971+fade*(.132*gritTile(floor(tile))-.058);
      }
      float clean=smoothstep(45.19,58.77,world.y);
      float salt=texture(soilTex,vec2(world.z+.49*world.x,world.y)*vec2(.311,.039)).g;
      color*=.962+.178*grain+.103*dust-.172*(1.-clean)*salt;
      // Blue bounce from the water falls off below the promenade rail.
      float edge=1.-smoothstep(.0,.51,abs(h));
      ambient*=1.-.189*edge*(1.-q.y)*smoothstep(6.,7.,x);
      float heel=length(vec2(x-7.883,u-4.428));
      float foot=1.-smoothstep(.751,1.614,heel);
      ambient*=1.-.276*edge*foot;
      ambient*=1.-.262*(1.-smoothstep(.016,.186,abs(world.y-67.856)))*foot;
      vec3 low=mix(vec3(.418,.471,.514),vec3(.571,.594,.629),clean);
      vec3 diffuse=low+vec3(.222,.243,.277)*skyLight;
      float face=smoothstep(.035,.632,q.x);
      diffuse+=vec3(.109,.059,.019)*(.38+.62*clean)*face;
      diffuse+=vec3(.121,.109,.079)*reverse;
      // Warm and cool facets send coloured light back into the
      // carved stone beneath the arch. Stop at each solid pier.
      float radius=clamp((u-4.12)/46.1,.0,1.);
      float under=1.-smoothstep(1.218,5.612,abs(h));
      float caustic=pow(max(0.,cos(.712*z+.69*h+.314*x)),3.);
      vec3 pane=.5+.5*cos(31.*radius+vec3(.116,2.142,4.325)+.277*world.y);
      diffuse+=pane*under*caustic*(.042+.134*reverse)*(.816+.321*vis);
      float lip=smoothstep(.071,.518,n.y);
      diffuse+=vec3(.084,.038,.004)*lip;
      diffuse*=.852+.148*smoothstep(-.947,.356,n.y);
      vec3 direct=warmSun*warmSun*(.819*sunlit+.111*rim);
      if(abs(h)<.062&&n.y>.84&&x<7.02){
         vec3 castLight=leadedLight(z);
         direct+=castLight*mix(vec3(1.),warmSun,.361)*(.851+.43*sun.y);
      }
      color*=sqrt(diffuse*diffuse*(.79+.21*vis)+direct)*ambient;
      color+=warmSun*sheen(n,v+sun,32.)*vis*.194;
      color=shoulder(color);
   }
   if(x>6.13&&u<4.73&&world.y>69.){
      float d=length(vec3(x-8.62,z,world.y-73.71));
      color+=vec3(.142,.074,.028)*(1.-smoothstep(.187,3.23,d));
   }
   result=vec4(kind==10?lamplight(color,world,1.):haze(color,world),1.);
}
`;
})();
