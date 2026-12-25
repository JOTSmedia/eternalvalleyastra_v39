'use strict';
(() => {
const W=EV.world;
const {PI,cos,sin,pow,abs,max,min,sqrt}=Math;
const {TAU,span,shade}=W;
const cx=1250,cz=170,y0=70;
const cedar=[.48,.281,.143,25],wood=[.316,.169,.091,25],lacquer=[.157,.092,.071,25];
const brass=[.789,.574,.279,1],bronze=[.538,.337,.141,1],clay=[.854,.767,.569,0];
const screen=[.926,.749,.485,26],tile=[.164,.192,.193,6],ridge=[.24,.265,.257,6];
const plaster=[.937,.844,.681,0],wash=[.729,.682,.561,3],grey=[.524,.51,.461,3];
const bound=[cx,105,cz,83];
// The concave fall of each tiled face meets a continuous raised hip.
function eave(top,lite){
 const m=W.craft(),{plane}=W.architecture(m);
 const {rod,box,tube,quad,ball}=m;
 const n=lite?14:23;
 const radius=27.568;
 const slope=top?11.981:7.861;
 const side=plane(0,0,0,0);
 const at=(u,t,h=0)=>{
   const r=radius*(1-(top?.963:.581)*t);
   const high=slope*pow(t,1.643)+3.674*pow(abs(u),3.631)*pow(1.-t,1.219);
   return side.p(r*u,high+h,r);
 };
 // Narrow tile caps, rafters and a row of circular end tiles.
 for(let i=-n;i<=n;i++){
   const a=i/n;
   tube(span(8,t=>at(a,t,.011)),t=>.123*(1.-t*.761),ridge,5);
   if(i%2===0){
     tube(span(6,t=>at(a,t*.41,-.873)),.169,wood,5);
     rod(at(a,0,-.879),at(a,.017,-.852),.133,brass,6);
   }
   ball(...at(a,0,-.183),.132,.131,.121,i%2?bronze:tile,6,4);
 }
 for(let j=-16;j<16;j++){
   const a=j/16,b=(j+1)/16;
   for(let k=0;k<8;k++){
     const u=k/8,v=(k+1)/8;
     quad(at(a,u),at(a,v),at(b,v),at(b,u),tile);
     quad(at(a,u,-.763),at(a,v,-.763),at(b,v,-.763),at(b,u,-.763),cedar);
   }
   for(const [u,v,mat] of [[0,-.261,tile],[-.259,-.406,brass],[-.404,-.665,lacquer],[-.662,-.781,bronze]]){
     quad(at(a,0,u),at(a,0,v),at(b,0,v),at(b,0,u),mat);
   }
 }
 tube(span(16,t=>at(-1,t,.117)),.364,ridge,8);
 tube(span(16,t=>at(-1,t,.411)),.113,brass,6);
 // Wind bells and the crest above the four corner ribs.
 const corner=at(-1,0);
 tube([at(-1,.124,.311),at(-1,.04,.592),[corner[0]-.379,corner[1]+.866,corner[2]+.337],
       [corner[0]-.874,corner[1]+1.477,corner[2]+.867]],[.325,.269,.299,.101],bronze,8);
 const x=corner[0]+.773,z=corner[2]-.773,y=corner[1]-2.854;
 rod([x,y-.962,z],[x,y+2.119,z],.045,brass,6);
 m.lathe(x,y,z,[[-.4,.491],[-.306,.479],[.133,.294],[.208,.351],[.387,.154,bronze],[.521,0]],brass,10);
 ball(x,y-.964,z,.153,.213,.169,brass,8,5);
 return m;
}
// Stacked bracket arms carry the eaves out beyond each balcony.
function brackets(){
 const m=W.craft(),{box,rod,tube}=m;
 for(let i=0;i<4;i++){
   const f=i*.644,w=1.268+i*.809;
   box(0,f,2.047+i*.602,w,.352,1.622,wood);
   box(0,f+.343,2.362+i*.597,w+.203,.214,1.728,cedar);
   box(0,f+.516,2.534+i*.637,w-.128,.134,1.517,brass);
   box(0,f,1.174,.679,.607,2.982+i*1.157,lacquer);
   for(const s of [-1,1])box(s*w*.391,f+.004,2.916+i*.611,.419,.543,.679,cedar);
 }
 for(const s of [-1,1]){
    tube([[0,.167,.217],[s*.467,.199,1.693],[s*.612,.959,2.363],[s*1.46,1.973,4.823]],.213,cedar,7);
 }
 return m;
}
function wall(door,lite,terrace=false){
 const m=W.craft(),{rod,box}=m,w=19.872;
 for(const sign of [-1,1]){
   box(sign*19.839,.095,0,1.237,12.481,1.231,lacquer);
   for(const [h,d,q,mat] of [[0,.399,1.49,grey],[.369,.392,1.286,bronze],[10.18,.288,1.375,bronze],[10.524,.126,1.391,brass]]){
      box(sign*19.812,h,0,q,d,q,mat);
   }
   if(door){
      box(sign*14.525,.094,0,10.447,9.243,.726,wood);
      for(let i=0;i<3;i++){
        const x=sign*(10.967+3.426*i);
        for(let j=0;j<2;j++){
           box(x,.649+j*4.168,0,2.986,3.769,.819,cedar);
           box(x,.823+j*4.168,.377,2.573,3.472,.131,wood);
        }
      }
      box(sign*9.536,.071,0,.937,9.312,1.06,cedar);
      box(sign*9.524,.071,0,.973,.27,1.135,brass);
   }
 }
 for(const [y,h,d,c] of [[9.317,.823,1.18,cedar],[10.121,2.633,.486,plaster],[10.28,.138,.607,brass],[12.101,.891,1.151,wood],[12.954,.753,1.818,lacquer]]){
   box(0,y,0,2*w,h,d,c);
 }
 if(!door){
   // A second passage on the south face leads onto the lake gallery.
   const left=-17.41,right=-12.403;
   const course=(h,d,width,height,thick,c)=>{
     if(!terrace)return box(0,h,d,width,height,thick,c);
     box((left-width/2)*.5,h,d,width/2+left,height,thick,c);
     box((right+width/2)*.5,h,d,width/2-right,height,thick,c);
   };
   course(0,.041,w*2,1.887,.764,cedar);
   course(1.843,.041,w*2,.224,.891,brass);
   course(2.033,0,w*2,7.334,.131,screen);
   if(terrace){
      for(const x of [left,right]){
         box(x,.03,0,.447,9.296,1.151,cedar);
         for(const h of [.447,7.441,8.396])box(x,h,0,.528,.211,1.252,bronze);
      }
      const u=(left+right)*.5;
      box(u,7.759,0,5.187,1.648,.267,screen);
      for(const y of [7.728,8.991])box(u,y,0,5.311,.366,.931,lacquer);
      for(let i=-4;i<=4;i++)box(u+.494*i,7.883,0,.094,1.236,.487,cedar);
   }
   for(let j=-4;j<=4;j++){
     const x=j*4.422;
     if(terrace&&x>left&&x<right)continue;
     box(x,.093,0,.571,9.322,1.047,wood);
     box(x,.119,.487,.257,9.14,.169,cedar);
     for(const y of [.663,8.768])box(x,y,0,.646,.151,1.121,bronze);
   }
   for(let i=-21;i<=21;i++)if(!terrace||i*.893<left||i*.893>right)box(i*.893,2.026,0,.076,7.43,.287,wood);
   for(let j=1;j<6;j++)course(2.041+j*1.227,0,w*2,.076,.314,wood);
   box(0,0,1.48,2*w+2.97,.382,3.791,cedar);
   for(const h of [.426,1.312,2.476])course(h,2.912,42.686,.22,.32,h===2.476?brass:wood);
   for(let i=-19;i<=19;i++){
      if(terrace&&i*1.106>left&&i*1.106<right)continue;
      const w=i%3?.126:.246;
      box(i*1.106,.302,2.887,w,2.471,w,cedar);
      if(i%3===0)m.ball(i*1.106,2.814,2.887,.212,.249,.214,brass,6,4);
   }
 }
 return m;
}

function spire(m,y){
 const {lathe,disc,rod,ball,tube}=m;
 lathe(cx,y,cz,[[0,3.063],[1.659,2.186],[1.764,2.924,brass],[2.142,2.937],[2.368,1.339],[3.941,.564,bronze],[20.936,.272]],brass,14);
 for(let j=0;j<10;j++){
   const r=2.509-j*.192,h=y+4.478+1.286*j;
   lathe(cx,h,cz,[[0,.598],[.135,r],[.269,r],[.418,.761,bronze],[.716,.537]],brass,15);
 }
 ball(cx,y+18.287,cz,.625,.904,.623,brass,12,7);
 ball(cx,y+19.827,cz,.483,.742,.469,bronze,10,7);
 ball(cx,y+21.12,cz,.336,.416,.348,brass,9,6);
}
function tiers(m,lite){
 const repeats=[wall(false,lite),wall(true,lite),brackets(),eave(false,lite),eave(true,lite),wall(false,lite,true)].map(p=>W.repeats(p,bound));
 const [side,entry,carving,tiles,hip,terrace]=repeats;
 const {plane}=W.architecture(m);
 const {box}=m;
 let scale=1,base=y0;
 for(let level=0;level<5;level++){
    const top=level===4,roof=base+12.174*scale,r=19.886*scale;
    const span=scale*40.772;
    if(level){
       box(cx,base-2.572*scale,cz,span,2.663*scale,span,lacquer);
       box(cx,base-.378*scale,cz,span+4.*scale,.561*scale,span+4.*scale,wood);
       box(cx,base-.037*scale,cz,span+4.381*scale,.119*scale,span+4.381*scale,bronze);
    }
    box(cx,base+12.213*scale,cz,span+.617,1.419*scale,span+.617,level?wood:cedar);
    for(let i=0;i<4;i++){
       const a=PI/2*i,s=plane(cx,base,cz,a);
       const door=!level&&i===3;
       (door?entry:!level&&!i?terrace:side).add(...s.p(0,0,r),a,scale,.991-.027*level);
       (top?hip:tiles).add(cx,roof,cz,a,scale);
       for(let j=-4;j<=4;j++){
          const x=4.594*scale*j;
          carving.add(...s.p(x,9.352*scale,r-.547*scale),a,scale,.897+.081*cos(j));
       }
    }
    if(top)spire(m,roof+9.471*scale);
    base+=14.367*scale;scale*=.903;
 }
 return repeats.map(p=>p.finish());
}
function lantern(){
 const m=W.craft();
 const {lathe,rod,box,ball}=m;
 lathe(0,0,0,[[0,.93],[.354,.92],[.531,.581],[.718,.629],[.923,.342],
        [2.201,.31],[2.228,.547],[2.493,.754],[2.64,.897],[2.816,.911],[2.829,0]],grey,9);
 box(0,2.817,0,1.063,.921,1.063,[1.,.662,.207,9]);
 for(const s of [-1,1])for(const v of [-1,1])box(.511*s,2.768,.511*v,.185,1.09,.185,wash);
 lathe(0,3.662,0,[[0,1.397],[.195,1.473],[.293,1.16],[.759,.434],[.863,.583],[.972,.323],[1.089,0]],grey,8);
 ball(0,4.744,0,.246,.352,.246,wash,9,5);
 return m;
}
W.stoneLight=lantern;
// The lowest stair meets a level quay at the waterline. Its open centre
// gives the lake a viewing spot facing the real torii and western bank.
function lakeQuay(m,stone,field){
 const {box,lathe,disc,ball,tube}=m;
 const x=1199.61,y=65.078,z=cz,r=7.989;
 const wet=[.274,.301,.257,3],edge=[.635,.609,.557,15],trim=[.451,.404,.337,3];
 const rng=W.random(22546);
 box(x,59.843,z,15.788,4.794,15.786,wet);
 box(x,64.616,z,16.04,.132,16.039,trim);
 for(let i=-5;i<5;i++){
   for(let j=-5;j<5;j++){
     const pos=x+1.59*(i+.5),v=z+1.59*(j+.5);
     box(pos,y-.342,v,1.584,.339+.003*rng(),1.584,shade((i+j)%3?edge:grey,.873+.197*rng()));
   }
 }
 // The medallion repeats the arcs of two koi across rippling water.
 disc(x,y-.061,z,2.59,.065,trim,92);
 disc(x,y+.003,z,2.458,.013,brass,92);
 disc(x,y+.014,z,2.42,.008,wet,92);
 for(let sign of [-1,1]){
   const at=(d,a,h=.029)=>[x+sign*d*sin(a),y+h,z+sign*d*cos(a)];
   const tint=sign<0?wash:brass;
   // Flush inlay rather than a raised sculptural body in the walking line.
   const curve=(t,j)=>at(1.861+.163*sin(t*6.9)+j*(.014+.136*pow(sin(t*PI),.7)*(.73+t)),t*1.729);
   for(let i=0;i<28;i++)m.quad(curve(i/28,-1),curve((i+1)/28,-1),curve((i+1)/28,1),curve(i/28,1),tint,[0,1,0]);
   for(const side of [-1,1]){
     m.tri(at(1.89,.27),at(1.88+side*.282,-.35),at(1.836,-.164),tint,[0,1,0]);
     m.tri(at(1.891,.94),at(1.756+side*.488,.741),at(1.856,1.362),tint,[0,1,0]);
   }
   for(const d of [.43,.517,.911,1.051])tube(span(33,t=>at(d+.149*sin(t*5.3),1.93+2.97*t)),.012,bronze,5);
 }
 for(let side=1;side<=3;side++){
    const p=W.architecture(m).plane(x,y,z,side*PI*.5+PI*.5);
    for(let i=0;i<=6;i++){
       const u=(i-3)*2.491;
       const q=(v,h)=>p.p(v,h,r-.319);
       if(i<6||side===3){
         lathe(...q(u,-.062),[[0,.289],[.231,.296],[.251,.186],[1.006,.148],[1.088,.215,brass],[1.128,.201],[1.214,.123,edge],[1.324,.048]],edge,10);
       }
       if(i<6){
         p.box(u+1.245,-.053,r-.319,2.478,.237,.578,edge);
         p.box(u+1.245,.951,r-.319,2.42,.089,.132,bronze);
         tube(span(9,t=>q(u+t*2.491,.725-.284*sin(t*PI))),.035,bronze,6);
       }
    }
 }
 for(const side of [-1,1]){
    for(const end of [-1,1]){
       const u=x+end*6.766,v=z+side*6.751;
       stone.add(u,y+.021,v,0,.651);
       for(let i=0;i<14;i++){
           ball(u+end*(1.44+2.56*rng()),63.781,v+side*(1.091+2.633*rng()),.48+rng(),.371+rng(),.361+rng(),shade(wet,.78+.332*rng()),7,4,rng()*TAU);
       }
    }
    for(const u of [-3.4,3.4]){
       for(const sign of [-1,1])box(x+u+sign*.897,y-.057,z+side*6.486,.377,.584,.674,trim);
       for(let k=-1;k<=1;k++)box(x+u,y+.489,z+side*(6.486+k*.244),2.864,.141,.232,cedar);
    }
 }
 const step=field.height(1208.131,170)+.274;
 for(let j=0;j<3;j++)box(1207.478+j*.237,y-.816,z,.275,.816+(step-y)*j/3,14.932,edge);
}
function landing(m,field,g){
 const {box,disc,ball}=m;
 const stone=W.repeats(lantern(),bound);
 lakeQuay(m,stone,field);
 box(cx,66.644,cz,45.419,3.412,45.419,wash);
 box(cx,68.123,cz,45.718,.327,45.718,grey);
 box(cx,69.517,cz,46.024,.54,46.024,grey);
 box(cx,y0,cz,45.68,.178,45.68,wood);
 // A level gallery wraps around the southwest corner, joining the
 // turning court to the stair and keeping the west door accessible.
 box(1235.163,68.423,197.384,26.239,1.686,5.784,grey);
 box(1224.716,68.446,187.113,5.348,1.665,20.72,grey);
 for(let j=0;j<16;j++){
    box(1222.854+1.662*j,70.097,197.381,1.647,.117,5.548,j%3?wash:grey);
    if(j<12)box(1224.718,70.074,177.511+j*1.484,5.32,.069,1.474,j%3?grey:wash);
 }
 for(const x of [1222.272,1227.122]){
    box(x,70.027,186.679,.213,.199,16.177,wood);
    for(const z of [181.22,193.34])stone.add(x,70.218,z,0,.383);
 }
 for(const z of [194.718,200.021]){
    box(1236.027,70.097,z,17.146,.176,.207,wood);
    for(const x of [1228.243,1234.389,1241.639])stone.add(x,70.267,z,0,.481);
 }
 // Short stone stairs and an open westward path down to the lake.
 for(let j=0;j<22;j++){
   const r=j/21;
   const x=cx-23.473-j*.876;
   const y=max(field.height(x,cz)+.272,70.161-5.49*r);
   box(x,y-2.642,cz,1.049,2.644,14.477+2.674*r,j%4?wash:grey);
   for(const s of [-1,1]){
      const z=cz+s*(8.221+r*1.33);
      if(s>0&&j<=5)continue;
      box(x,y-2.414,z,1.087,2.679,1.271,grey);
      box(x,y+.178,z,1.028,.16,1.499,wash);
      if(j%5===2)stone.add(x,y+.327,z,0,.548);
      if(j%3===1){
         const d=z+s*2.041;
         const h=field.height(x,d);
         g.shrub(x,min(h,y)-.661,d,5.137,3.471,g.olive);
      }
   }
 }
 for(const s of [-1,1]){
    stone.add(1228.79,70.139,cz+s*11.224,0,.873);
    for(let i=0;i<7;i++){
       const u=cz+s*(10.071+i*2.036);
       box(1227.845,70.073,u,.467,1.534,.448,wood);
       ball(1227.845,71.657,u,.339,.352,.318,brass,8);
    }
    for(const y of [70.659,71.467])box(1227.857,y,cz+s*16.284,.316,.173,12.851,wood);
 }
 return stone.finish();
}
function grove(field,g){
 const {olive,petals,green,shrub,tuft}=g;
 const rng=W.random(61467),range=(a,b)=>a+(b-a)*rng();
 const autumn=[[.529,.101,.048],[.712,.215,.081],[.696,.394,.125],[.817,.736,.429]];
 const juniper=[.134,.314,.161],pine=[.074,.182,.117];
 // A denser tree line on this shore, with the entrance kept clear.
 for(const [x,z,h,kind] of [
    [1215,147,17,'cherry'],[1215,187,17,'cherry'],[1192,109,26,'cherry'],
    [1213,234,18,'cherry'],[1227,263,21,'cherry'],[1188,322,21,'cherry'],
    [1168,76,16,'cherry'],[1227,87,13,'willow'],[1164,299,16,'willow'],
    [1221,126,22,'oak'],[1214,198,16,'oak'],[1219,214,19,'oak'],[1211,108,26,'oak'],
    [1206,248,17,'oak'],[1177,267,14,'oak'],[1173,89,24,'oak'],[1280,191,26,'oak']]){
    if(field.height(x,z)<63.69||W.nearLakePath(x,z,9.27))continue;
    g.tree(x,z,h,kind==='oak'?'maple':kind,field.height(x,z)-.677,kind==='oak'?autumn[Math.floor(range(0,3))]:null);
 }
 for(let j=0;j<101;j++){
    const x=range(1182,1368),z=range(-21,348),y=field.height(x,z);
    if(x<1283&&abs(z-170)<33||y<64.74||W.nearLakePath(x,z,10.63))continue;
    g.spire(x,y-1.24,z,range(13.44,33.259),range(.113,.236),j%2?juniper:pine);
 }
 for(let j=0;j<1348;j++){
    const x=range(1131,1294),z=range(14,335),h=field.height(x,z);
    const clear=abs(z-cz);
    if(h<63.814||clear<10||x>1219&&x<1254&&z<202&&z>170||x>1225&&clear<25||W.nearLakePath(x,z,j%8===0?9.51:5.31))continue;
    const scale=range(.61,2.316);
    if(j%8===0)shrub(x,h-.572,z,5.376*scale,2.781*scale,j%5?green:olive,j%3?null:petals[j%2]);
    else tuft(x,h-.16,z,scale,8,olive,petals[1]);
 }
}
// Reed beds give way to flowering ground cover where the bank rises.
// Seed in small overlapping patches. Follow the rendered triangle under
// each stem, leaving open shingle in the gaps and at the temple steps.
function shallows(field,g){
 const roll=W.random(639832),r=(a,b)=>a+(b-a)*roll(),cover=[];
 const lite=field.n===513;
 const colour=[[.121,.215,.087],[.211,.303,.103],[.223,.328,.113],[.299,.371,.112]];
 const flowers=[[.919,.566,.703],[.894,.795,.577],[.846,.851,.689],[.678,.583,.912]];
 const sample=(x,z)=>W.surveyPair?.(field,x,z)||[field.height(x,z),field.height(x,z,true)];
 for(let j=0;j<614;j++){
    const phase=r(0,TAU),z=r(39,326),x=r(1138,1214);
    const y=field.height(x,z);
    if(abs(z-170)<13.12||y<62.41||y>78.18||W.nearLakePath(x,z,8.99))continue;
    const heat=.5+.21*sin(.076*x+.124*z)+.249*cos(.132*x-.412*z);
    const wet=y<65.67;
    const shadeIndex=Math.floor(roll()*colour.length);
    const petal=flowers[Math.floor(roll()*flowers.length)];
    const rich=roll()<.068+.13*heat;
    const bushes=y>65&&roll()<.276;
    const count=wet?54:26;
    for(let i=0;i<count;i++){
       const a=i*2.4+phase,radius=r(2.83,5.86)*sqrt(i/count);
       const u=x+cos(a)*radius,v=z+sin(a)*radius*1.38;
       if(abs(v-170)<11.24||u>1198&&v<215&&v>120)continue;
       const [h,w]=sample(u,v);
       if(h<63.974||h<w+.042||h>77.49||W.nearLakePath(u,v,6.22))continue;
       const margin=h-64;
       if(margin<.31&&.243*sin(u*.386+v*.791)+.083*cos(v*1.55)>margin-.142)continue;
       const reed=margin<.882;
       const tone=shade(colour[shadeIndex],r(.826,1.117)+.189*heat);
       const bloom=rich&&roll()<.297;
       const scale=(.562+.49*heat)*r(.416,.978)*(reed?1.24:.862);
       const m=sin(u*7.763+v*3.419);
       if(!lite||i%2===0)cover.push(u,h,v,scale*(reed?1.689:1.963),reed||m<.36?1:m<.69?0:2,heat);
       if(i===0&&bushes&&!reed)g.shrub(u,h-.119,v,scale*2.614,scale*1.721,tone,rich?petal:null,5);
       else if(!lite||i%2===0)g.tuft(u,h-.084*scale,v,scale*(bloom?.718:.694),
          bloom?(j%2?10:13):reed&&rich?9:8,tone,petal);
    }
 }
 return new Float32Array(cover);
}
// Root shade, open shingle, then taller grasses in the wet fringe.
// Generate a few drifts per tree with their own seed. A change to a
// sedge bed must not move any of the trees or their branch geometry.
function lakeside(field,g,rows,shore){
 const rng=W.random(14337),r=(a,b)=>a+(b-a)*rng();
 const lite=field.n===513,walk=W.walkMargins(field),cover=[];
 const shadePlants=[[.137,.247,.126],[.235,.331,.125],[.295,.371,.131]];
 const reeds=[[.311,.383,.131],[.438,.475,.137],[.282,.415,.155]];
 const azalea=[[.887,.532,.498],[.912,.824,.696],[.783,.255,.316]];
 const sample=(x,z)=>W.surveyPair?.(field,x,z)||[field.height(x,z),field.height(x,z,true)];
 for(let j=0;j<rows.length;j+=6){
    const x=rows[j],z=rows[j+2],h=rows[j+3];
    if(rows[j+4]===0||x>1198&&abs(z-cz)<42)continue;
    for(let k=0;k<9;k++){
       const turn=k*2.399963+rows[j+5]*TAU;
       const d=r(.134,.876)*h,u=x+d*sin(turn),v=z+d*cos(turn);
       const bloom=rng()>.759,flower=azalea[Math.floor(r(0,3))];
       const yellow=Math.floor(r(0,3));
       const spread=r(1.484,4.531),p=r(-PI,PI),light=r(.779,1.172);
       const slope=.5+.499*cos(.347*u+.087*v);
       for(let i=0;i<18;i++){
          const a=i*2.4,radius=spread*sqrt(i/18);
          const l=radius*sin(a)*1.271,b=radius*cos(a)*.589;
          const X=u+l*cos(p)-b*sin(p),Z=v+b*cos(p)+l*sin(p);
          const [y,water]=sample(X,Z);
          if(y<64.084||y<water+.105||y>77.78||walk(X,Z)||W.nearLakePath(X,Z,7.621)||
             (X-x)**2+(Z-z)**2<(.064*h)**2||X>1194&&abs(Z-cz)<32)continue;
          const wet=y<64.96,near=Math.hypot(X-x,Z-z)<h*.283;
          const tint=shade((wet?reeds:shadePlants)[yellow],light*(near?.86:1));
          const s=(1-.411*i/18)*r(.598,1.44)*(wet?1.23:1);
          if(i<2&&!wet&&y>water+.431&&slope>.37){
             const scale=s*(near?.85:1.14);
             g.shrub(X,y-scale*.241,Z,3.912*scale,(bloom?1.464:2.313)*scale,tint,bloom&&i===1?flower:null,lite?5:7);
          }else if(!lite||i%2===0){
             cover.push(X,y,Z,s*1.718,wet?1:near?2:i%3,slope);
             g.tuft(X,y-.069*s,Z,s,wet?i%3?8:9:bloom?10+i%4:8,tint,flower);
          }
       }
    }
 }
 // The wet fringe follows the same shoreline crossings as the stone
 // bars. Leave quiet openings along the rim and at the cascade mouth.
 for(const [x,z,s,c,water] of shore){
    if(z< -84||z>78||x<912||x>1169||(x>1062&&(x<1102||z<46))||abs(water-64)>.14)continue;
    const clump=.496+.281*cos(.147*x+.079*z)+.211*sin(.299*x-.251*z);
    if(clump<.38)continue;
    const hue=reeds[Math.floor(r(0,3))],leaf=shade(hue,.749+.313*clump);
    const extent=r(4.86,10.32),spread=r(1.68,3.52);
    for(let j=0;j<(lite?29:47);j++){
       const a=j*2.39996,t=sqrt(j/(lite?29:47)),offset=r(-.37,.37);
       const along=extent*t*sin(a)+offset,land=spread*(.841+t*cos(a))+.893*sin(.384*along)-offset;
       const X=x+along*c+land*s,Z=z-along*s+land*c;
       const [y,w]=sample(X,Z);
       if(y<64.034||y<w+.042||y>66.091||walk(X,Z)||W.nearLakePath(X,Z,5.71))continue;
       const height=r(.417,1.27)*(.737+.732*clump)*(1-.384*t);
       cover.push(X,y,Z,height*1.471,1,clump);
       g.tuft(X,y-.06*height,Z,height,j%4?8:9,leaf);
    }
 }
 return new Float32Array(cover);
}
// The outer bank is part of the eastern woods. Start the flowering
// trees on real dry ground so a dive never sees a trunk hanging in air.
function waterGardens(field,shore){
 const g=W.garden(field,87102),walk=W.walkMargins(field);
 const leaves=[[.353,.448,.113],[.37,.447,.126],[.287,.382,.131]];
 const blooms=[[.636,.441,.337],[.719,.537,.433],[.42,.374,.117]];
 for(const [x,z,h,v] of [
    [942,-85,28,0],[962,-78,35,1],[988,-78,27,4],[1004,-56,21,3],
    [1017,-44,26,5],[1044,-17,17,4],[1030,-27,19,0],
    [1120,42,17,5],[1149,34,19,4],[1166,48,16,1],
    [1181,62,18,3],[1203,83,24,0],[1199,124,24,1],[1207,143,16,4],
    [1207,192,17,3],[1164,261,14,3],[1169,272,11,4],
    [1173,285,12,3],[1170,302,13,5],[1157,310,8,4]
 ]){
    const y=field.height(x,z);
    if(y<64.28||y<field.height(x,z,true)+.28||W.nearLakePath(x,z,.46*h)||walk(x,z))continue;
    g.tree(x,z,h,v<3?'willow':'cherry',y-.23,v<3?leaves[v]:blooms[v-3]);
 }
 // Windswept fir groups step down from the ledge to the blossom layer.
 // Stagger the leaders. Keep the lower edge open above the torii beam.
 for(const [x,z,h,r] of [
   [958,-109,36,.199],[966,-112,47,.161],[976,-111,49,.182],
   [985,-99,40,.247],[998,-111,29,.161],[1004,-89,42,.172],[1012,-70,38,.179],
   [1033,-56,33,.236],[1178,18,46,.168],[1194,52,39,.196],[1172,33,28,.226],
   [1208,87,43,.177],[1216,91,31,.158],[1236,109,36,.21],[1242,97,42,.186],
   [1303,89,45,.172],[1307,123,39,.224],[1331,155,46,.194],
   [1232,259,38,.183],[1223,236,37,.167],[1224,253,31,.206],
   [1208,247,27,.227],[1211,244,32,.157],[1214,261,34,.166],
   [1187,276,27,.161],[1183,276,20,.216],[1181,289,22,.21]
 ]){
    const y=field.height(x,z);
    if(y<field.height(x,z,true)+1.04||W.nearLakePath(x,z,13)||walk(x,z))continue;
    g.spire(x,y-.92,z,h,r,r>.19?[.152,.262,.117]:[.137,.211,.143]);
 }
 const bounds=[1117,103,97,361];
 const group=g.finish(bounds),bed=W.garden(field,712823);
 group[0].groundCover=lakeside(field,bed,group[0].rootSites,shore);
 return W.labelled('eastern-woods',...group,...bed.finish(bounds));
}
W.pagoda=(field,shore=[])=>{
 const m=W.craft(),lite=field.n===513;
 const g=W.garden(field,51417);
 const parts=tiers(m,lite);
 // The boulders are part of the same mineral and collision pass as
 // the shore. A low evergreen skirt overhangs the drier shelves.
 for(const [x,y,z,s] of W.lakeBorder(field)){
    if(y>=63.537)g.shrub(x,y-.081,z,s*2.818,s*1.27,g.olive);
 }
 parts.push(landing(m,field,g));
 grove(field,g);
 const groundCover=shallows(field,g);
 return [m.finish({key:'mosaic',bounds:bound,groundCover}),...parts,...g.finish([1237,97,168,274],true),...waterGardens(field,shore)];
};
})();
