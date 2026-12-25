'use strict';
(() => {
const W=EV.world;
const {clamp,TAU}=W;
const {max,min,abs,PI,atan2,sin,cos,hypot}=Math;
const step=(a,b,k)=>{const v=clamp((k-a)/(b-a),0,1);return v*v*(3-2*v)};
function fromFountain(key,field){
 const east=key==='east',sign=east?1:-1;
 const at=(d,z)=>[sign*d,88.177,z-70];
 const apron=W.path([
    at(0,29),at(0,41),at(0,49.1),at(1.512,53.216),at(5.574,54.661),
    ...W.span(15,t=>{
       const a=.177+1.216*t;
       return at(54.801*sin(a),54.801*cos(a));
    }),
    at(54.661,5.594),at(53.912,2.392),at(56.173,.133),at(61.6,0),at(71.,0),
    EV.walks[key][0]
 ],8);
 const base=W.trail(key),routePoints=base.road.map(p=>[p.x,p.y,p.z]);
 const points=[...apron.slice(0,-1),...routePoints];
 // Stay on the marble edge of the garden beyond the outer arch.
 if(!east)points.push(...W.path([points.at(-1),[-790.28,112.508,66.7],[-794.082,112.512,56],[-795.59,112.512,41],[-795.302,112.512,33.659]],12).slice(1));
 let threshold=0;
 if(east){
    const landing=W.path([points.at(-1),[1250.716,70.226,199.914],[1246.54,70.22,197.391],[1234,70.211,197.415],
       [1225.738,70.218,196.249],[1224.847,70.18,188.455],[1224.657,70.161,179.386],
       [1224.527,70.076,173.53],[1222.197,69.591,170.218]],10);
    points.push(...landing.slice(1));threshold=points.length-1;
    for(let j=6;j<22;j++){
       const x=1226.527-j*.876;
       points.push([x,max(field.height(x,170)+.272,70.161-5.49*j/21),170]);
    }
    points.push([1207.471,65.078,170],[1199.61,65.078,170]);
 }
 const route=W.pavement(points,1);
 const start=route.road[apron.length-1].s;
 const plaza=[0,'Tree Fountain','central-plaza'];
 const stations=east?[
    plaza,[start,'East gardens','lake-walk'],[start+249.2,'Woodland path','lake-walk'],
    [start+base.road[244].s,'Lake lookout','lake-walk'],
    [start+896,'Mirror Lake','waterfall-lake'],[start+1271,'Eastern shore','waterfall-lake'],
    [start+base.arc,'Pagoda terrace','zen-pagoda'],
    [route.road[threshold].s,'Pagoda steps','zen-pagoda'],
    [route.arc,'Lake landing','waterfall-lake']
 ]:[
    plaza,[start,'West gardens','west-garden-walk'],
    [start+259,'West garden walk','west-garden-walk'],
    [start+535,'Garden arcade','west-garden-walk'],
    [start+base.road[13*16].s,'Plateau junction','moorish-oasis'],
    [start+base.arc,'Moorish Oasis','moorish-oasis'],
    [route.arc,'Reflecting pool','moorish-oasis']
 ];
 return {...route,stations,limit:s=>s<start?.784:1.194,
   pitch:s=>east?-.511*step(start+base.arc-97,start+base.arc-13,s)*(1-step(start+base.arc,start+base.arc+12,s))-.041*step(route.arc-19,route.arc,s):-.113*step(route.arc-43,route.arc,s)};
}
// Shorter walks continue through actual thresholds. Local step heights
// mirror the floor and stair geometry at the current terrain resolution.
function lakeRoom(field){
 const points=[[1199.61,65.078,170],[1207.471,65.078,170]];
 for(let j=21;j>=0;j--){
    const x=1226.527-j*.876;
    points.push([x,max(field.height(x,170)+.272,70.161-5.49*j/21),170]);
 }
 const tail=W.path([points.at(-1),[1230.277,70.231,170],[1236.57,70.238,169.876],
    [1240.522,70.238,167.598],[1247.536,70.238,167.456],[1251.056,70.238,167.867],
    [1251.751,70.238,169.41]],10);
 points.push(...tail.slice(1));
 const route=W.pavement(points,1);
 const {arc,road}=route;
 const at=x=>road.find(p=>p.x>=x).s;
 const door=at(1230);
 return {...route,stations:[
     [0,'Lake landing','waterfall-lake'],
     [at(1210),'Pagoda steps','zen-pagoda'],
     [at(1226),'West threshold','zen-pagoda'],
     [at(1236),'Lake room','pagoda-interior'],
     [arc,'Meditation space','pagoda-interior']
 ],pitch:s=>-.171*(1-step(0,25,s))-.194*step(arc-11,arc,s),
    inside:s=>s>door?W.rooms['pagoda-interior']:null,
    aim:(s,rev)=>rev?null:s>arc-7?[1251.742,183.53,step(arc-7,arc,s)]:null};
}
function sanctuary(){
 const x=-814.971,y=112.472;
 const p=(x,z)=>[x,y,z];
 const pts=[[-795.302,112.512,33.659],p(-798,35.444),p(-807.431,36.954),p(-812.756,35.637),p(x,31.93),
    p(x,17),p(x,-8),p(x,-42),p(x,-60),p(-813.97,-64.771),p(-811.486,-67.31),
    p(-805.247,-68.132),p(-795.166,-68.221),p(-791.199,-69.67),p(-790,-73.82),p(-790,-79.364),
    p(-790,-86.972),p(-790,-90.362)];
 const route=W.pavement(pts,11);
 const at=i=>route.road[i*11].s;
 const door=at(15);
 return {...route,stations:[
    [0,'Reflecting pool','moorish-oasis'],
    [at(4),'West arcade','moorish-oasis'],
    [at(7),'Palm garden','moorish-oasis'],
    [at(13),'Horseshoe arch','moorish-oasis'],
    [at(16),'Vaulted sanctuary','moorish-interior'],
    [route.arc,'Fountain court','moorish-interior']
 ],limit:s=>s>at(3)&&s<at(9)?.716:.892,
    pitch:s=>-.184*step(at(11),at(14),s)+.073*step(at(15),route.arc,s),
    inside:s=>s>door?W.rooms['moorish-interior']:null};
}
// Follow the temple court and the existing coastal road. At the
// water the path uses the same 96 panels as the crossing mesh.
function seaRoad(){
 const road=W.trail('coast');
 const points=road.road.map(({x,y,z})=>[x,y,z]);
 points.push([850,11.738,660.71],[850,11.843,661.95],[850,11.997,662.31]);
 const gate=points.length;
 points.push([850,11.997,688],[850,11.997,713.65],[850,11.968,716.19]);
 const crossing=points.length;
 for(let i=0;i<=96;i++)points.push(W.crossing(i/48));
 const path=W.pavement(points,1);
 const {arc}=path,entrance=path.road[gate].s,span=path.road[crossing].s;
 return {...path,stations:[
   [0,'Pagoda terrace','zen-pagoda'],
   [154.719,'Eastern grove','zen-pagoda'],
   [422.331,'Coastal descent','kaya-causeway'],
   [609.421,'Sea lookout','kaya-causeway'],
   [792.127,'Coast road','kaya-causeway'],
   [entrance-28.177,'Sea gate','kaya-causeway'],
   [span,'Kaya Causeway','kaya-causeway'],
   [path.road[crossing+48].s,'Open water','kaya-causeway'],
   [arc,'Kaya landing','kaya-island']
 ],pitch:s=>-.363*step(entrance-88,entrance-29,s)*(1.-step(entrance-27,entrance+1,s))
      -.048*step(span,span+34,s)-.168*step(arc-97,arc,s),
    aim:(s,rev)=>rev?null:s>arc-32?[969.,1141.,step(arc-32,arc,s)]:null};
}
function stairPath(field,k){
 const {pt,n,levels}=W.islandStairs(field,k);
 return levels.map((level,i)=>pt(0,level,i));
}
function starWalk(field){
 const pts=stairPath(field,0),next=stairPath(field,1);
 const ring=(r,a,h)=>[1110+r*sin(a),36+h,1230+r*cos(a)];
 const nw=PI*1.25,sw=PI*1.75;
 const a=pts.length-1;
 // The star and its plinth stay to the inside of the bend. Neither
 // the west parapet nor the bases of the fluted columns are shortcuts.
 const indoor=[pts.at(-1),[1096.312,36.115,1219.842],ring(16.37,nw+.021,.211),ring(15.59,nw,.615),
   ring(13.659,nw,.671),ring(11.291,nw,.683),ring(9.681,nw+.047,.677),
   ring(8.592,nw+.323,.675),ring(8.416,PI*1.5,.683),
   ring(8.642,sw-.381,.694),ring(9.716,sw-.109,.671),ring(11.632,sw,.681),
   ring(13.527,sw,.67),ring(15.712,sw+.019,.588),ring(16.471,sw+.049,.175),
   [1098.911,36.153,1243.744],next[0]];
 pts.push(...W.path(indoor,6).slice(1));
 const b=pts.length-1;
 pts.push(...next.slice(1));
 const c=pts.length-1;
 pts.push(...W.kayaCourt().slice(1));
 const route=W.pavement(pts,1),{arc,road}=route;
 const inAt=road[a].s,outAt=road[b].s,stairs=road[c].s;
 const star=road[a+8*6].s;
 return {...route,stations:[
    [0,'Kaya landing','kaya-island'],
    [63.,'Palm walk','starlight-pavilion'],
    [inAt-57.3,'Pavilion stairs','starlight-pavilion'],
    [inAt-5.379,'Starlight Pavilion','starlight-pavilion'],
    [star,'Beneath the star','starlight-pavilion'],
    [outAt+4.431,'South steps','starlight-pavilion'],
    [outAt+68.25,'Guardian walk','kaya-island'],
    [stairs-16.27,'Island gardens','kaya-island'],
    [arc,'Guardian lookout','kaya-island']
 ],limit:s=>s>inAt-3&&s<outAt+3?.472:s>stairs?.727:1.134,
    pitch:s=>-.227*step(31,inAt-25,s)*(1.-step(inAt-21,inAt+2,s))
       -.571*step(inAt,star,s)*(1.-step(star,star+10.5,s))-.622*step(stairs-28,stairs+2,s)+.172*step(stairs+5,arc,s),
    aim:(s,reversed)=>{
       if(reversed)return null;
       if(s>stairs-20)return [1010,1360,step(stairs-20,stairs-2,s)];
       if(s>inAt-8&&s<star+10.5)return [1110,1230,step(inAt-8,star-4,s)*(1.-step(star,star+10.5,s))];
       return null;
    }};
}
const portico=[1190,32.148,1428.121];
function sunroom(){
 const p=(x,z)=>[x,32.19,z];
 const route=W.pavement([portico,[1190,32.148,1424.16],p(1190,1421.12),
   p(1188.86,1416.49),p(1188.22,1413.62),p(1189.947,1410.82),p(1193.04,1408.2),
   p(1193.69,1405.53),p(1192.43,1402.6),p(1190.59,1399.62),p(1190,1395.306),
   [1190,32.148,1391.36]],10);
 const at=i=>route.road[i*10].s;
 const focus=s=>step(at(3),at(5),s)*(1-step(at(6),at(8),s));
 return {...route,stations:[
   [0,'Temple portico','baal-temple'],
   [at(2),'Cedar doors','baal-interior'],
   [at(5),'Winged sun','baal-interior'],
   [at(7),'Temple mosaic','baal-interior'],
   [at(10),'North doorway','baal-interior'],
   [route.arc,'North porch','baal-temple']
 ],pitch:s=>-.267-.079*focus(s)+.249*step(at(7),route.arc,s),
    inside:s=>s>=at(2)&&s<=at(10)?W.rooms['baal-interior']:null,
    aim:(s,rev)=>rev||s<at(3)||s>=at(8)?null:[1206.5,1408.198,focus(s)]};
}
// The south approach meets the cedar doors from the tidal shelf.
function templeWalk(field){
 const pts=W.kayaCourt().reverse();
 const turn=pts.length-1;
 pts.push(...W.kayaReturn(field).slice(1));
 const first=pts.length-1;
 pts.push(...stairPath(field,2).slice(9));
 const last=pts.length-1;
 for(let i=0;i<12;i++)pts.push([1156.768+.2505*i,30.138+.182*i,1421.038-i*.024]);
 pts.push(...W.path([pts.at(-1),[1161.942,32.148,1420.75],[1164.118,32.148,1421.081],
    [1165.222,32.148,1423.077],[1166.726,32.148,1425.427],[1170.301,32.148,1426.7],
    [1176.122,32.148,1426.838],[1185.36,32.148,1427.991],portico],9).slice(1));
 const route=W.pavement(pts,1);
 const crossing=route.road[turn].s,stair=route.road[first].s,base=route.road[last].s;
 const {arc}=route;
 return {...route,stations:[
   [0,'Guardian lookout','kaya-island'],[crossing,'Island fork','kaya-island'],
   [stair,'East garden steps','kaya-island'],[stair+67.,'Palm valley','baal-temple'],
   [base-29.,'West approach','baal-temple'],[base+4.5,'Temple colonnade','baal-temple'],
   [arc,'Temple portico','baal-temple']
 ],limit:s=>s<stair+.4?.75:s>base-3?.731:1.143,
   pitch:s=>-.159*step(stair+40,base-26,s)*(1.-step(base-26,base+13,s))-.531*step(arc-12,arc,s),
   aim:(s,rev)=>!rev&&s>arc-13?[1190,1421.311,step(arc-13,arc,s)]:null};
}
function shoreSteps(field){
 const stairs=stairPath(field,3);
 const pier=W.kayaPier(field,stairs.at(-1)[1]);
 const pts=[...stairs,...pier.slice(1,-6)].reverse();
 const beach=pier.at(-7)[2]-pier[0][2];
 const at=pts.length-1;
 for(let i=0;i<12;i++)pts.push([1190,30.138+i*.182,1436.167-i*.254]);
 pts.push([1190,32.148,1432.22],portico);
 const route=W.pavement(pts,1),steps=route.road[at].s;
 return {...route,stations:[
   [0,'South shore','baal-temple'],[beach,'Beach landing','baal-temple'],[beach+23.139,'Temple stair','baal-temple'],
   [steps-10.37,'South entrance','baal-temple'],
   [route.arc,'Temple portico','baal-temple']
 ],pitch:s=>-.232-.218*step(beach+14.,steps-2.,s)-.099*step(steps+3,route.arc,s)};
}
// One surveyed centre line per path serves both the landscape and the
// walker. At the rear court continue on the same stone stair into Sun Kiva.
function mesaRoad(){
 const road=W.trail('ascent'),at=i=>road.road[i*16].s;
 return {...road,stations:[
    [0,'Plateau junction','moorish-oasis'],
    [at(2),'East loggia','moorish-oasis'],
    [at(6),'North court','moorish-oasis'],
    [at(8),'Plateau ascent','sun-kiva-exterior'],
    [at(11),'Sandstone trail','sun-kiva-exterior'],
    [at(15),'Above the gardens','sun-kiva-exterior'],
    [at(18),'High bend','sun-kiva-exterior'],
    [at(20),'Mesa rim','sun-kiva-exterior'],
    [at(22),'Canyon junction','sun-kiva-exterior'],
    [road.arc,'Sun Kiva steps','sun-kiva-exterior']
 ],pitch:s=>-.147*step(at(17),at(20),s)*(1.-step(at(21),at(22),s))-.173*step(at(23),road.arc,s)};
}
function hearthPath(){
 const door=W.trail('ascent').sample(Infinity);
 const floor=180.079;
 const points=[door,[-900,180.036,-397.318],[-900,180.145,-399.029],[-900,180.15,-401.482],
   [-900,180.15,-403.431],[-900,floor,-405.471],[-900.3,floor,-410.212],
   [-902.484,floor,-415.826],[-907.028,floor,-418.949],[-911.656,floor,-422.778],
   [-913.089,floor,-428.671],[-912.212,floor,-434.752],[-908.274,floor,-439.864],
   [-906.917,floor,-441.892]];
 const route=W.pavement(points,10),at=i=>route.road[i*10].s;
 return {...route,stations:[
    [0,'Sun Kiva steps','sun-kiva-exterior'],
    [at(4),'South doorway','sun-kiva-exterior'],
    [at(7),'Kiva interior','kiva-interior'],
    [at(10),'Fire circle','kiva-interior'],
    [route.arc,'Hearth','kiva-interior']
 ],pitch:s=>-.158*(1.-step(0,at(4),s))-.221*step(at(9),route.arc,s),
 inside:s=>s>=at(3)?W.rooms['kiva-interior']:null,
 aim:(s,rev)=>rev?null:[-899.17,-427.58,step(at(4),at(10),s)]};
}
function canyonRoad(){
 const initial=W.trail('wash'),points=initial.road.map(p=>[p.x,p.y,p.z]);
 const a=2.654;
 const local=(u,v)=>[-960+u*cos(a)+v*sin(a),210.111,-750+v*cos(a)-u*sin(a)];
 const back=points.length-1;
 const tail=[points.at(-1),local(0,-30.732),local(0,-26.372),local(-1.571,-20.662),
    local(-6.422,-15.662),local(-11.364,-9.426),local(-12.429,-.759),local(-10.541,8.199),
    local(-6.937,13.517),local(-1.626,17.814),local(4.969,19.937),local(6.321,21.764)];
 points.push(...W.path(tail,10).slice(1));
 const route=W.pavement(points,1),at=i=>route.road[i*16].s,inside=i=>route.road[back+i*10].s;
 const tree=local(8.21,-28.);
 return {...route,stations:[
    [0,'Canyon junction','sun-kiva-exterior'],
    [at(2),'Kiva wall','sun-kiva-exterior'],
    [at(4),'Dry wash','desert-canyon'],
    [at(6),'Sandstone bend','desert-canyon'],
    [at(9),'Canyon rise','desert-canyon'],
    [at(12),'High trail','desert-canyon'],
    [at(14),'South approach','desert-canyon'],
    [inside(0),'Canyon gate','desert-canyon'],
    [inside(4),'Under the roots','desert-canyon'],
    [inside(7),'Stone circle','desert-canyon'],
    [route.arc,'Canyon tree','desert-canyon']
 ],pitch:s=>-.327*step(at(11),at(14),s)*(1.-step(at(14),inside(0),s))
       -.321*step(inside(4),route.arc,s),
    aim:(s,rev)=>rev?null:[tree[0],tree[2],step(inside(4),inside(9),s)]};
}

function ridgeWalk(){
 const route=W.ridgeRoute(),{arc,at,land}=route;
 const falls=s=>step(land-32,land-1,s)*(1.-step(land,land+24,s));
 return {...route,stations:[
    [0,'East terrace','fern-crossing'],
    [at(5),'Cedar stairs','fern-crossing'],
    [land,'Cataract lookout','plunge-pool'],
    [at(17),'Stream bend','plunge-pool'],
    [at(21),'Pilgrim steps','cathedral'],
    [at(25),'Stone arcade','cathedral'],
    [at(29),'High bend','cathedral'],
    [at(34),'Upper landing','cathedral'],
    [at(38),'Citadel viaduct','cathedral'],
    [arc,'Citadel terrace','cathedral']
 ],limit:()=>1.086,
    pitch:s=>-.324*falls(s)-.117*step(at(36),at(39),s)-.081*step(arc-12,arc,s),
    aim:(s,reverse)=>reverse?null:[250,-857,falls(s)]};
}
function cathedralWalk(){
 // Follow the centre of both existing stair flights, then the open
 // south door and central aisle. Keep the eye steady over the risers.
 const path=W.pavement([[603.22,290.462,-869.53],[602.651,290.462,-871.601],
    [602.745,290.462,-873.639],[603.732,291.945,-875.931],
    [610.71,299.19,-884.82],[618.179,306.886,-894.305],
    [619.619,308.801,-897.176],[620,308.801,-900.064],[620,308.801,-905.76],
    [620,311.742,-909.42],[620,327.283,-927.871],[620,330.39,-931.56],
    [620,330.39,-934.082],[620,330.39,-939.21],[620,331.181,-943.432],
    [620,331.205,-948.937],[620,331.205,-961.22],[620,331.205,-982.113],
    [620,331.205,-1006.638]],8);
 // Keep the horizontal curve through the landings. Measure height along
 // the stair axis, so the turns cannot dip through an outer tread.
 const grade=path.road.map(({x,y,z})=>{
    const d=((x-601.986)*18.014-(z+873.719)*22.905)/(18.014**2+22.905**2);
    const lower=290.218+18.526*clamp(d,0,1);
    const upper=308.66+21.735*clamp((-z-905.754)/25.804,0,1);
    const bias=(a,b)=>.148*step(a,a+2,-z)*(1-step(b-2,b,-z));
    const treads=z> -901?max(lower,z> -887?290.462:290.22)+bias(871.4,899.1):
       max(308.801,upper)+bias(904.1,933.5);
    const landing=308.801-1.181*max(0,z+895.781);
    const level=z> -934?max(treads,landing):y;
    return [x,level,z];
 });
 const adjusted=W.pavement(grade,1);
 const {arc}=adjusted,at=i=>adjusted.road[8*i].s,door=at(14);
 return {...adjusted,stations:[
    [0,'Citadel terrace','cathedral'],[at(4),'Outer stair','cathedral'],
    [at(7),'Lower court','cathedral'],[at(10),'Cathedral steps','cathedral'],
    [at(13),'South door','cathedral'],[at(16),'Cathedral nave','cathedral-interior'],
    [at(17),'Transept','cathedral-interior'],[arc,'Choir approach','cathedral-interior']
 ],limit:s=>s<at(7)?.476+.533*step(at(2),at(4),s)*(1-step(at(4),at(6),s)):s<door?1.138:.819,
    inside:s=>s>door?W.rooms['cathedral-interior']:null,
    pitch:s=>-.119*step(at(6),at(9),s)-.206*step(at(11),at(14),s)+.159*step(at(17),arc,s)};
}

// The secondary gravel walks wind past three display courts. Share
// the two ends with the original arrival path and keep the bends
// clear of the raised flower beds. The terrain bake reads these same
// east and south coordinates when laying the intervening gravel.
const terraceLine=[
 [-99.31,736.24],[-101.88,735.37],[-104.17,735.03],[-109.66,735.81],[-124.67,736],
 [-152,732],[-193,717],[-220,717],[-235,716],[-247,717],
 [-257,720],[-266,724],[-278,722],[-288,717],[-344,679],
 [-422,662],[-486,623],[-522,598],[-529,589],[-527,566],
 [-518,548],[-507,543],[-494,542],[-484,535],[-478,524],
 [-473,516],[-452,508],[-412,504],[-333,505],[-303,512],
 [-282,521],[-270,517],[-263,508],[-250,503],[-238,507],
 [-228,518],[-218,533],[-206,539],[-192,541],[-139,526],
 [-84,477],[-49,457],[-24,458],[-16,461.3],[-10,463.14],
 [-4.03,463.66],[-0.824,466.36],[0,471],[0,480]
];
function terraceWalk(field){
 const main=routeFor('arrival',field);
 const leave=main.stations[2][0];
 const lead=W.span(87,t=>main.sample(leave-42.32*t));
 const samples=32;
 const nodes=W.path(terraceLine,samples).map(([x,z],i)=>{
    const ground=field.top(x,z);
    if(i<4*samples){
       const t=i/samples;
       const y=38.836-.406*min(t,1)-.462*clamp(t-1,0,1);
       return [x,W.mix(y,ground,step(1.61,3.19,t)),z];
    }
    if(x> -15)return [x,W.mix(ground,W.grade(z),step(-12.1,-6.42,x)),z];
    return [x,ground,z];
 });
 const raw=W.pavement([...lead,...nodes],1);
 // Average the ground across each stride. The walking camera still
 // enforces standing height against the actual ground under its feet.
 const track=raw.road.map(({x,y,z,s},i)=>{
    if(i<=lead.length||s>raw.arc-9)return [x,y,z];
    const near=(raw.sample(s-.71)[1]+raw.sample(s+.71)[1])*.5;
    const far=(raw.sample(s-1.44)[1]+raw.sample(s+1.44)[1])*.5;
    return [x,max(field.top(x,z)+.043,.42*y+.41*near+.17*far+.115),z];
 });
 const path=W.pavement(track,1);
 const at=i=>path.road[lead.length+samples*i].s;
 // Frame Birch at the bend, where both walking directions can look
 // towards the steps without having to turn through the back of the shot.
 const stops=[[10,'garden-laurel'],[23,'garden-sundial'],[31,'garden-birch',2.72]].map(([k,id,shift=0])=>{
    const g=EV.gardens.find(p=>p.id===id);
    return {s:at(k)+shift,name:g.name,id,x:g.position[0],z:g.position[2]};
 });
 const aim=(s,back)=>{
    for(const court of stops){
       const d=abs(court.s-s);
       if(d>30)continue;
       const pos=path.sample(s),front=path.sample(s+(back?-3:3));
       const u=front[0]-pos[0],v=front[2]-pos[2];
       const dx=court.x-pos[0],dz=court.z-pos[2];
       const facing=(u*dx+v*dz)/max(.01,hypot(u,v)*hypot(dx,dz));
       const track=step(-.952,-.603,facing);
       return [court.x,court.z,.972*track*(1-step(1.,30,d))];
    }
 };
 return {...path,stations:[
    [0,'River walk','rainbow-river'],
    ...stops.map(p=>[p.s,p.name,p.id]),
    [path.arc,'Garden avenue','rainbow-bridge']
 ],aim,limit:s=>.677+.37*step(50,69,s)*(1-step(path.arc-36,path.arc-20,s))};
}

const guides={
 landing:['Sea Landing','Grand Gate'],
 arrival:['Grand Gate','Tree Fountain'],
 terraces:['Terrace gardens','Garden avenue'],
 west:['Tree Fountain','Moorish Oasis'],
 east:['Tree Fountain','Lake landing'],
 fern:['East gardens','East terrace'],
 ridge:['East terrace','Citadel terrace'],
 nave:['Citadel terrace','Cathedral nave'],
 zen:['Lake landing','Lake room'],
 hall:['Reflecting pool','Vaulted sanctuary'],
 ascent:['Plateau junction','Sun Kiva steps'],
 hearth:['Sun Kiva steps','Hearth'],
 canyon:['Canyon junction','Canyon tree'],
 coast:['Pagoda terrace','Kaya landing'],
 island:['Kaya landing','Guardian lookout'],
 temple:['Guardian lookout','Temple portico'],
 shore:['South shore','Temple portico'],sunroom:['Temple portico','North porch']
};
const providers={
 terraces:terraceWalk,
 ridge:ridgeWalk,nave:cathedralWalk,
 ascent:mesaRoad,hearth:hearthPath,canyon:canyonRoad,
 zen:lakeRoom,hall:sanctuary,coast:seaRoad,island:starWalk,temple:templeWalk,shore:shoreSteps,sunroom,
 west:f=>fromFountain('west',f),
 east:f=>fromFountain('east',f),
 fern(){
   const route=W.fernRoute();
   const {arc,arch,terrace}=route;
   const gaze=s=>step(arch-44,arch-3,s)*(1.-step(arch+3,arch+44,s));
   return {...route,stations:[
     [0,'East gardens','lake-walk'],[125,'Garden bend','fern-crossing'],
     [274,'Lower meadow','fern-crossing'],[354,'Fern stairs','fern-crossing'],
     [terrace,'West terrace','fern-crossing'],[arch-79,'Bell towers','fern-crossing'],
     [arch,'Fern Crossing','fern-crossing'],[arc,'East terrace','fern-crossing']
   ],limit:s=>s<20?.773:1.143,
    aim:(s,reverse)=>[250,-880,gaze(s)+(reverse?0:step(arc-12,arc,s))],
    pitch:s=>-.162*gaze(s)-.237*step(arc-17,arc,s)};
 },
 landing(field){
   // Use the tread centres for the incline, and share the exact position
   // of the existing departure for the walk through the doors.
   const join=routeFor('arrival',field).sample(0);
   const path=W.pavement([
      [-120,2.511,956.817],[-120,2.511,951.162],[-120,18.217,916.887],
      [-120,18.24,916.59],[-120,18.24,906],join
   ],1);
   return {...path,stations:[
     [0,'Sea Landing','sea-landing'],
     [path.road[2].s,'Lantern steps','sea-landing'],
     [path.arc,'Grand Gate','grand-gate-closed']
   ],gate:()=>0,pitch:s=>-.14-.285*step(38,path.arc,s)};
 },
 arrival(){
   // Reuse the rendered centre lines and measure horizontal arc length.
   // The ramp, covered span and avenue meet at the original abutments.
   const points=[];
   for(let z=890;z>834;z-=.5){
      const t=clamp((z-854.811)/36.581,0,1);
      points.push([-120+sin(TAU*t)*2.193*step(854,865,z),18.24,z]);
   }
   points.push(...W.arrivalPath());
   for(let u=54.5;u>=-55;u-=.5)points.push([0,W.archGrade(u),540+u]);
   for(let z=484.5;z>=-41;z-=.5)points.push([0,W.grade(z),z]);
   const route=W.pavement(points,1);
   const at=z=>route.road.find(p=>p.z<=z)?.s??route.arc;
   const ramp=at(578),garden=at(7);
   return {...route,stations:[
     [0,'Grand Gate','grand-gate-closed'],
     [at(838),'Arrival promenade','grand-gate-open'],
     [at(705),'River walk','rainbow-river'],
     [at(601),'Rainbow Bridge','rainbow-bridge'],
     [at(540),'Glass pavilion','rainbow-bridge'],
     [at(480),'Garden avenue','rainbow-bridge'],
     [at(48),'Plaza entrance','central-plaza'],
     [route.arc,'Tree Fountain','central-plaza']
   ],gate:s=>step(9,31,s),pitch:s=>-.425*(1.-step(5,42,s))-.128*(1-step(21,72,abs(s-ramp)))-.412*step(garden,route.arc,s)};
 }
};
const walks={
 'garden-laurel':['terraces',1], 'garden-sundial':['terraces',2], 'garden-birch':['terraces',3],
 'sea-landing':['landing',0],
 'grand-gate-closed':['arrival',0], 'grand-gate-open':['arrival',1],
 'rainbow-river':['arrival',2], 'rainbow-bridge':['arrival',3],
 'central-plaza':['arrival',7],
 'pagoda-interior':['zen',4],'moorish-interior':['hall',5],
 'west-garden-walk':['west',2],'moorish-oasis':['west',6],
 'fern-crossing':['fern',5],
 'plunge-pool':['ridge',2],'cathedral':['nave',2],'cathedral-interior':['nave',5],
 'lake-walk':['east',3],'waterfall-lake':['east',8],'zen-pagoda':['east',6],
 'kaya-causeway':['coast',5],'kaya-island':['island',8],'starlight-pavilion':['island',3],
 'baal-temple':['shore',2],'baal-interior':['sunroom',2],
 'sun-kiva-exterior':['ascent',7],'kiva-interior':['hearth',4],'desert-canyon':['canyon',6]
};
const routes=new WeakMap();
function routeFor(key,field){
 const options=routes.get(field)||{};
 if(!routes.has(field))routes.set(field,options);
 return options[key]??=providers[key](field);
}
function pathOptions(field,foot){
 const {key:active}=foot.report();
 const eye=foot.snapshot().eye;
 return Object.keys(guides).map(key=>{
    const path=routeFor(key,field);
    // Switch in place if the footpaths meet at this station. A remote
    // choice is always labelled as a jump to a named starting point.
    const choices=path.stations.map(([d,label,id])=>{
       const [x,,z]=path.sample(d);
       return {distance:hypot(eye[0]-x,eye[2]-z),s:d,label,id};
    });
    const nearest=choices.reduce((a,b)=>a.distance<=b.distance?a:b);
    const same=active===key;
    const joins=!same&&nearest.distance<2.;
    const start=joins?nearest:choices[0],back=joins&&start.s>path.arc-.1;
    return {key,same,joins,label:start.label,id:start.id,arc:path.arc,
       state:{key,s:start.s,origin:start.s,direction:back?-1:1},ends:guides[key]};
 });
}
// Camera tracking and the pace calculation use the same centre line.
// Work in radians per metre so faster walks can slow before a tight
// turn without changing the pace of the water, wildlife or planting.
function follow(path,s,direction,eye){
 const aimLine=path.sightline||path.sample;
 const a=aimLine(s-3.03*direction),b=aimLine(s+5.27*direction);
 const slope=atan2(a[1]-b[1],hypot(a[2]-b[2],a[0]-b[0]));
 let angle=atan2(a[0]-b[0],a[2]-b[2]);
 const aim=path.aim?.(s,direction===-1);
 if(aim){
    const pos=eye||path.sample(s);
    const d=atan2(pos[0]-aim[0],pos[2]-aim[1])-angle;
    angle+=aim[2]*(d-Math.round(d/TAU)*TAU);
 }
 return [angle,slope*.786-.011+(direction===1?(path.pitch?.(s)??0):0)];
}
function paceProfile(path,direction){
 const size=Math.ceil(path.arc/.38),ds=path.arc/size;
 const cap=new Float32Array(size+1).fill(13.265);
 let [a,b]=follow(path,0,direction);
 for(let j=1;j<=size;j++){
    const [x,y]=follow(path,j*ds,direction);
    const yaw=x-a;
    const turn=hypot(yaw-TAU*Math.round(yaw/TAU),y-b);
    const speed=.726*ds/max(.00001,turn);
    cap[j-1]=min(speed,cap[j-1]);cap[j]=min(speed,cap[j]);
    a=x;b=y;
 }
 const braking=ds*5.114;
 for(let i=size;i>0;i--)cap[i-1]=min(cap[i-1],Math.sqrt(cap[i]*cap[i]+braking));
 for(let i=0;i<size;i++)cap[i+1]=min(cap[i+1],Math.sqrt(cap[i]*cap[i]+braking));
 return s=>{
   const k=clamp(s/ds,0,size),i=min(Math.floor(k),size-1);
   return W.mix(cap[i],cap[i+1],k-i);
 };
}
// References identify authored stops only. Never put the position of a
// visitor, a remembrance or a proposed plot in a walking link.
const tag=station=>station[1].toLowerCase().replace(/[^a-z0-9]+/g,'-');
function walkDetail({key,near,stations}){
 const [normal,i]=walks[near[2]];
 const primary=normal===key;
 const standard=primary?stations[i]:stations.find(row=>row[2]===near[2]);
 if(near===standard)return primary?'walk':'walk-'+key;
 return 'walk-'+key+'.'+tag(near);
}
function walkRequest(detail){
 const [,key,stop]=/^walk-([a-z]+)(?:\.([a-z0-9-]+))?$/.exec(detail)||[];
 return Object.hasOwn(guides,key)?{key,stop}:null;
}
function walker(id,field,state=null){
 const [primary,station]=walks[id];
 const alternate=Object.hasOwn(providers,state?.key)&&state.key!==primary;
 const key=alternate&&routeFor(state.key,field).stations.some(st=>st[2]===id)?state.key:primary;
 const path=routeFor(key,field),{sample,arc,stations}=path;
 const fallback=(key===primary?stations[station]:stations.find(st=>st[2]===id))||stations[0];
 const entry=state?.key===key&&state.stop?stations.find(row=>row[2]===id&&tag(row)===state.stop):null;
 const origin=state?.origin??(entry||fallback)[0],clampS=s=>clamp(s,0,arc);
 let s=origin,lane=0,yaw=0,tilt=0,zoom=1,direction=1,go=false,pace=1;
 let latest=-1;
 const still=()=>EV.still()||EV.saver();
 function restore(loc){
    s=clampS(loc?.s??origin);
    lane=loc?.lane||0;
    yaw=loc?.yaw||0;
    tilt=loc?.tilt||0;
    zoom=loc?.zoom||1;
    direction=loc?.direction||1;
    pace=loc?.pace||1;
    go=false;latest=-1;
 }
 restore(state?.key===key?state:null);
 function position(){
    const h=path.eyeLevel?path.eyeLevel(s):(sample(s-1.211)[1]+sample(s+1.211)[1])*.108+
       .217*(sample(s-.546)[1]+sample(s+.546)[1])+.35*sample(s)[1];
    const margin=path.limit?.(s)??1.192;
    const [x,,z]=sample(s,-clamp(lane,-margin,margin));
    return [x,max(h,field.top(x,z))+1.678,z];
 }
 function snapshot(){
    return {s,key,origin,lane,yaw,tilt,zoom,direction,pace,eye:position()};
 }
 function camera(aspect){
    const eye=position();
    const [azimuth,pitch]=follow(path,s,direction,eye);
    const heading=azimuth+yaw,rise=clamp(tilt+pitch,-1.394,1.344);
    const front=[-sin(heading)*cos(rise),-sin(rise),-cos(heading)*cos(rise)];
    const right=W.unit(W.cross(front,[0,1,0])),up=W.cross(right,front);
    const lens=zoom*max(.598,min(1.247,.683/aspect));
    return {eye,right,up,front,inside:path.inside?.(s),target:W.ray(eye,front,11),distance:18,lens:[aspect*lens,lens],gate:path.gate?.(s)??1,shadowRadius:49};
 }
 function report(){
    const i=stations.findLastIndex(r=>s>=r[0]-.001);
    const near=stations.reduce((a,b)=>abs(a[0]-s)<abs(b[0]-s)?a:b);
    return {key,arc,s,i,stations,near,go,direction,pace,id:stations[i][2]};
 }
 function shift(d){
    s=clampS(s+d);
    if(direction<0?s<=0:s>=arc)go=false;
 }
 function tick(now,hold=false){
    if(go&&hold)go=false;
    if(go&&latest>=0){
       const key=direction>0?'outward':'inward';
       const profile=path[key]??=paceProfile(path,direction);
       const speed=min(pace*1.895,profile(s));
       shift(direction*min(.111,(now-latest)*.001)*speed);
    }
    latest=now;return go;
 }
 function action(k,amount=1){
    if(k==='r'||k==='Home'){restore();return}
    if(k==='stop'){go=false;return}
    if(k==='speed'){pace=pace===1?3:pace===3?7:1;return}
    if(k==='reverse'){direction*=-1;yaw=tilt=0;return}
    if(k==='ahead'){yaw=tilt=0;zoom=1;lane=0;return}
    if(k==='toggle'){
       if(direction===1&&s>=arc||direction===-1&&s<=0){direction*=-1;yaw=tilt=0}
       if(still())shift(direction*1.28);
       else{go=!go;latest=-1}
       return;
    }
    if(k==='seek'||k==='prev'||k==='next'){
       go=false;
       if(k==='seek')s=clampS(amount);
       else{
          const next=k==='prev'?stations.findLast(row=>row[0]<s-.1):stations.find(row=>row[0]>s+.1);
          s=next?next[0]:k==='prev'?0:arc;
          yaw=tilt=0;lane=0;zoom=1;direction=1;
       }
       return;
    }
    if(k==='w'||k==='s'){go=false;shift((k==='w'?1:-1)*direction*.844*amount)}
    if(k==='a'||k==='d')lane=clamp(lane+(k==='d'?1:-1)*direction*.276*amount,-1.192,1.192);
    if(k==='ArrowLeft'||k==='ArrowRight')yaw+=(k==='ArrowLeft'?1:-1)*.124*amount;
    if(k==='ArrowUp'||k==='ArrowDown')tilt=clamp(tilt+(k==='ArrowUp'?-1:1)*.096*amount,-1.3,1.32);
    if(['+','-','=','_','zoom'].includes(k))zoom=clamp(zoom*(k==='zoom'?amount:k==='+'||k==='='?.855:1.174),.446,1.42);
 }
 return {camera,tick,action,snapshot,report,drag(dx,dy,translate){
   if(translate){go=false;shift(direction*dy*.042);lane=clamp(lane-direction*.0121*dx,-1.192,1.192)}
   else{yaw+=dx*.0047*zoom;tilt=clamp(tilt-dy*.0045*zoom,-1.3,1.32)}
 }};
}
// Paths include ramps and steps which a terrain height alone cannot
// distinguish. Share the same walking line with the understory survey.
// Three vegetation passes share this read-only map on each terrain.
const margins=new WeakMap();
function walkMargins(field){
 if(margins.has(field))return margins.get(field);
 const cells=new Set();
 const key=(x,z)=>Math.round(x/2)*4096+Math.round(z/2);
 for(const k of Object.keys(guides)){
    const path=routeFor(k,field),b=k==='arrival'?4:2;
    let last=null;
    for(let d=0;d<path.arc+1.25;d+=1.25){
       const [x,,z]=path.sample(min(d,path.arc)),id=key(x,z);
       if(id===last)continue;
       last=id;
       for(let i=-b;i<=b;i++)for(let j=-b;j<=b;j++)cells.add(id+i*4096+j);
    }
 }
 const near=(x,z)=>cells.has(key(x,z));
 margins.set(field,near);
 return near;
}
Object.assign(W,{walks,walker,guides,pathOptions,walkDetail,walkRequest,walkMargins});
})();
