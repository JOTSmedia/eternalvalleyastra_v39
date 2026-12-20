'use strict';
(() => {
const W=EV.world,G=W.exhibit;
const {sin,cos,PI,max,min}=Math;
const {shade,TAU,span,palette:P}=W;
const {at,bounds}=G;
const iron=[.127,.174,.165,27],nickel=[.754,.831,.816,27],
 gold=[.865,.543,.206,1],brass=[.674,.409,.156,1],
 ivory=[.911,.883,.83,12],walnut=[.41,.209,.108,25];
function scroll(m,p,u,h,rad,hand,tint=iron,width=.011){
 const curve=span(22,t=>{
    const a=PI*(.49-2.68*t);
    const r=rad*(1.-.864*t);
    return p(u+hand*cos(a)*r,h+sin(a)*r);
 });
 m.tube(curve,width,tint,6);
 m.ball(...curve.at(-1),width*1.74,width*1.74,width*1.74,gold,8,5);
}
function seat(m){
 const {p,box}=W.architecture(m).plane(...at(1.654,0,-1.187),-.984);
 for(const side of [-1,1]){
   const x=.797*side;
   for(const d of [-1,1]){
      const f=(y,z)=>p(x,y,z*d);
      m.tube(W.path([f(-.053,.282),f(.123,.217),f(.271,.117),f(.406,.174)],4),.032,iron,8);
      m.lathe(...f(-.031,.282),[[0,.061],[.068,.061],[.093,.041,gold],[.122,.033]],iron,9);
      m.rod(p(x,.212,d*.124),p(-x,.212,d*.124),.0184,iron,7);
   }
   const support=W.path([p(x,.39,.254),p(x,.403,0),p(x,.399,-.228),p(x,.691,-.296),p(x,.994,-.377)],3);
   m.tube(support,.037,iron,9);
   m.ball(...support.at(-1),.046,.056,.046,brass,12,8);
   m.tube(W.path([p(x,.412,.229),p(x,.544,.257),p(x,.651,.208),p(x,.684,.053),p(x,.701,-.276)],4),.026,iron,9);
   scroll(m,(d,y)=>p(x,y,d),.082,.548,.121,1,iron,.015);
 }
 for(let i=0;i<7;i++)box(0,.418,-.207+.071*i,1.546,.046,.059,shade(walnut,.91+.131*sin(i*3.91)));
 for(let i=0;i<3;i++){
   const y=[.524,.852,.924][i];
   box(0,y,-.287-(y-.55)*.191,1.571,.058,.047,i===1?walnut:iron);
 }
 for(let i=-2;i<=2;i++){
   const center=i*.307;
   const pt=(x,y)=>p(center+x,y,-.286-(y-.55)*.191);
   for(const dir of [-1,1]){
      scroll(m,pt,dir*.073,.698,.133,-dir,iron,.0131);
      m.rod(pt(dir*.142,.531),pt(dir*.142,.883),.014,iron,6);
   }
   m.ball(...pt(0,.713),.047,.061,.027,gold,9,7);
 }
}
function well(m,water){
 const p=(y,r=0,a=0)=>at(1.693+r*sin(a),y,-1.309+r*cos(a));
 m.lathe(...p(0),[
    [-.059,.764],[.062,.764],[.091,.681],[.127,.683],
    [.167,.723,gold],[.282,.724],[.302,.763],[.363,.761],
    [.391,.743],[.394,.654],[.311,.647],[.091,.637],[.096,.063]
 ],ivory,64);
 m.lathe(...p(.039),[
    [0,.241],[.356,.225],[.394,.227,gold],[.43,.182],
    [.537,.144],[.642,.118],[.689,.134],[.719,.183,gold],
    [.766,.181],[.822,.252],[.862,.361],[.931,.402],[.976,.402],
    [.994,.363],[.927,.321],[.914,.026]
 ],P.stone,37);
 m.lathe(...p(.968),[[0,.088],[.214,.066],[.226,.093],[.283,.077],[.331,.028],[.341,.003]],brass,14);
 for(let i=0;i<15;i++){
   const a=TAU*i/15;
   m.ball(...p(.249,.721,a),.073,.063,.021,gold,10,6,a);
   m.rod(p(.552,.163,a),p(.722,.136,a),.025,ivory,6,.023);
   m.tube(span(8,t=>p(.806+.172*t,.176+.223*Math.sqrt(t),a)),.016,ivory,6);
 }
 water.basin(...p(.344),.179,.642,.177,53);
 water.basin(...p(1.021),.062,.389,.043,35);
 water.overflow(...p(1.035),.702,.389,.174,43);
 for(let i=0;i<8;i++){
    const a=i*TAU/8;
    water.arcFlow(t=>p(1.319+.38*t-.69*t*t,.042+.235*t,a),.043,[cos(a),0,-sin(a)],i*.597);
 }
}
function light(m){
 const p=(y,d=0,a=0)=>at(2.406+d*sin(a),y,.811+d*cos(a));
 const on=P.lantern;
 m.lathe(...p(-.05),[
    [0,.215],[.134,.213],[.169,.173],[.203,.172,brass],[.27,.108],
    [.472,.071],[.601,.051],[.782,.054],[.832,.089,brass],[.91,.098],[.99,.151,gold],
    [1.039,.168],[1.163,.142],[1.183,.246],[1.243,.248],[1.256,.184,gold]
 ],iron,12);
 m.lathe(...p(1.21),[[0,.127],[.074,.166],[.316,.185],[.37,.189],[.389,.148]],on,8);
 for(let j=0;j<8;j++){
   const a=j*TAU/8;
   m.rod(p(1.187,.174,a),p(1.628,.222,a),.016,iron,7);
   for(const k of [-1,1])m.rod(p(1.268,.178,a),p(1.54,.21,a+k*PI/4),.0093,brass,5);
   m.tube([p(1.636,.284,a),p(1.723,.153,a),p(1.845,.049,a)],.013,brass,6);
 }
 m.lathe(...p(1.576),[[0,.236],[.041,.241],[.061,.291,brass],[.141,.161],[.265,.063],[.279,0]],iron,8);
 m.ball(...p(1.872),.067,.078,.067,gold,10);
}

function chimes(m){
 const p=(h,x=0,d=0)=>at(2.456+x,h,.783+d);
 m.lathe(...p(-.039),[[0,.171],[.121,.174],[.216,.064],[.386,.031,gold],[2.23,.029],[2.26,.021]],iron,10);
 m.tube(W.path([p(2.202),p(2.281,-.132),p(2.233,-.307),p(2.196,-.476),p(2.262,-.589),p(2.319,-.527)],5),.024,iron,7);
 scroll(m,(u,h)=>p(h,u),-.13,2.054,.149,-1);
 const q=(h,d=0,a=0)=>p(h,d*sin(a)-.434,d*cos(a));
 const cord=P.bronze;
 m.lathe(...q(1.83),[[0,.177],[.042,.179],[.071,.159,gold],[.077,.007]],walnut,23);
 for(let i=0;i<8;i++){
    const a=i*TAU/8;
    const lo=1.133-i*.061;
    if(i%2===0)m.rod(q(2.204),q(1.896,.152,a),.0044,cord,4);
    m.rod(q(1.862,.139,a),q(1.714,.139,a),.0051,cord,5);
    m.lathe(...q(lo,.139,a),[[0,.022],[0,.031],[1.719-lo,.031],[1.719-lo,.019],[0,.019,iron]],nickel,12);
    m.loop(...q(lo+.086,.139,a),.031,.003,gold,10,4);
 }
 m.rod(q(1.865),q(.446),.006,cord,4);
 m.ball(...q(1.176),.097,.063,.097,walnut,12,8);
 m.ball(...q(.561),.086,.161,.02,brass,11,9,-.434);
}
function fence(m,lite){
 const begin=.506,end=TAU-begin;
 const p=(u,h,d=2.877)=>at(d*sin(u),h,d*cos(u));
 for(const y of [.119,.163,.551,.621]){
   m.tube(span(103,t=>p(begin+(end-begin)*t,y)),y===.621?.024:.016,iron,7);
 }
 const divisions=12;
 for(let i=0;i<=divisions;i++){
   const u=begin+(end-begin)*i/divisions;
   const high=i===0||i===divisions;
   m.lathe(...p(u,-.038),[
      [0,.068],[.176,.066],[.24,.043,brass],[.676,.041],[.705,.062,gold],[.778,.061],[.821,.033,gold]
   ],iron,9);
   m.ball(...p(u,.819),.077,high?.142:.089,.077,high?gold:brass,10,7);
   if(i===divisions)break;
   for(let j=1;j<7;j++){
      const q=u+(end-begin)/divisions*j/7;
      const y=.714-.049*sin(PI*j/7);
      m.rod(p(q,.073),p(q,y),.014,iron,7);
      m.lathe(...p(q,y-.025),[[0,.012],[.058,.032],[.142,.001]],brass,5);
      if(j%2===1){
        const line=span(lite?10:21,t=>p(q+.038*sin(t*TAU),.357+.194*cos(t*TAU)));
        m.tube(line,.012,iron,5);
        if(!lite)m.ball(...p(q,.359),.037,.044,.036,gold,8,5);
      }
   }
 }
}
function gazebo(m,lite){
 const {column,finial}=W.architecture(m);
 const p=(a,h,d=2.813)=>at(d*sin(a),h,d*cos(a));
 // Leave the first bay open across the stepping stones and beds.
 const posts=[1.261,2.231,PI,TAU-2.231,TAU-1.261];
 for(const a of posts){
   column(...p(a,-.034),3.149,.085,ivory,12);
   for(const sign of [-1,1]){
      const line=span(11,t=>p(a+sign*.277*(1.-cos(t*PI*.5)),2.412+.668*sin(t*PI/2)));
      m.tube(line,.034,ivory,8);
      for(let k=1;k<5;k++){
        const u=a+sign*.077*k;
        m.rod(p(u,3.154),p(u,.121+line[2*k+2][1]-G.y),.012,ivory,6);
      }
   }
 }
 const enamel=[.772,.839,.89,12];
 m.lathe(...at(0,3.041,0),[
    [0,2.733],[0,2.927],[.056,2.94],[.074,2.917,gold],[.145,2.932],[.177,2.987],
    [.184,3.09,brass],[.221,3.087],[.222,2.943,enamel],
    [.326,2.197,enamel],[.574,1.291,enamel],[.906,.678,enamel],
    [1.023,.557,enamel],[1.043,.58,ivory],[1.076,.578],[1.077,.419]
 ],ivory,72);
 for(let j=0;j<24;j++){
   const a=j*TAU/24;
   m.tube([p(a,3.256,3.047),p(a,3.38,2.177),p(a,3.633,1.291),p(a,3.96,.671),p(a,4.078,.559)],.019,gold,7);
   m.tube([p(a,3.094,2.853),p(a,3.314,2.158),p(a,3.535,1.277),p(a,3.907,.674),p(a,4.075,.448)],.036,ivory,6);
   m.tube(span(8,t=>p(a+t*TAU/24,3.097-.164*sin(t*PI),2.881)),.017,ivory,6);
   m.ball(...p(a,3.003,2.843),.04,.059,.04,gold,8,6);
   if(j%3===0)column(...p(a,4.096,.464),.512,.041,ivory,8);
 }
 m.lathe(...at(0,4.592,0),[[0,.613],[.041,.612],[.209,.201,enamel],[.368,.051,enamel],[.372,0]],gold,16);
 finial(...at(0,4.891,0),.362,gold);
}
function furniture(id,lite){
 const m=W.craft(),water=W.pools();
 if(id==='it_bench')seat(m);
 if(id==='it_fountain')well(m,water);
 if(id==='it_lantern')light(m);
 if(id==='it_windchime')chimes(m);
 if(id==='it_fence')fence(m,lite);
 if(id==='it_gazebo')gazebo(m,lite);
 return [m.finish({key:'mosaic',bounds}),...water.finish(bounds)];
}
G.furniture=furniture;
})();
