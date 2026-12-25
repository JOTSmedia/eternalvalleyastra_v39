'use strict';
(() => {
const W=EV.world;
const {min,max,abs,PI,sin,cos}=Math;
// The graded centre line and terrain shoulders share this curve with
// tools/landscape.py. Both ends run into the existing paving at grade.
function grade(z){
 const t=W.clamp((z-20)/465,0,1);
 return 88.156-34.156*t+.971*sin(t*W.TAU);
}
function width(z){
 const state=(z-20)/465;
 return 4.813+2.178*(1.-W.clamp(min(z-20,485-z)/71,0,1))
    +1.714*Math.pow(abs(sin(state*3*PI)),12);
}
function lamps(){
 const m=W.craft(),{gold,bronze,ivory,gilt,iron,lantern}=W.palette;
 const {rod,ball,lathe,loop}=m;
 lathe(0,0,0,[[-1,.379],[.216,.367],[.233,.301,gilt],[.285,.309],[.316,.191,bronze],[1.014,.114],[1.18,.176,gilt],[1.249,.136],[3.701,.08,bronze],[3.876,.139],[3.974,.118,gilt],[4.085,.306],[4.184,.311,iron],[4.236,.276]],bronze,9);
 lathe(0,4.214,0,[[0,.245],[.599,.358],[.673,.342,iron],[.804,.163,bronze],[.887,.116,gilt],[1.063,.012]],lantern,8);
 for(let i=0;i<8;i++){
   const q=i*PI/4;
   rod([sin(q)*.25,4.18,cos(q)*.25],[sin(q)*.376,4.839,cos(q)*.376],.039,iron,5);
 }
 ball(0,5.185,0,.087,.127,.087,gilt,8,5);
 loop(0,4.845,0,.367,.036,bronze,14,5);
 return m;
}
function avenue(field){
 const bounds=[0,70,248,246];
 const {white,ivory,lime,grey,ochre,stone,path,leaf,gilt,bronze}=W.palette;
 const {span,shade,mix}=W;
 const lite=field.n===513,m=W.craft(),garden=W.garden(field,783100);
 const lamp=W.repeats(lamps(),bounds);
 const random=W.random(1014872),rnd=(a,b)=>a+(b-a)*random();
 const {tube,rod,box,quad}=m;
 const walk=[.748,.667,.585,4];
 function at(z,side,y=0){return [side*width(z),grade(z)+y,z]}
 for(let j=0;j<233;j++){
   const a=19.09+j*2,b=min(a+2,485.015);
   function span(u,v,lift,mat,d=lift){
     quad(at(a,u,lift),at(b,u,lift),at(b,v,d),at(a,v,d),mat);
   }
   span(-1,1,0,walk);
   for(const s of [-1,1]){
     span(s,s,.012,stone,-1.39);
     span(s*.809,s*.957,.043,ivory);
     span(s*.739,s*.817,.029,grey);
     span(s*.663,s*.748,.02,lime);
     span(s*.781,s*.789,.044,gilt);
     span(s*.949,s,.061,lime);
   }
 }
 // Three broad treads join the cypress walk. Match the grade of
 // the avenue at both edges and bury the last nosing in the gravel.
 for(let j=0;j<6;j++){
    const p=(z,d=0,h=0)=>[-width(z)-j*.931-d,grade(z)-.088*j+h,z];
    const a=460.912,b=465.976,d=.934;
    quad(p(a),p(b),p(b,d),p(a,d),j%2?stone:lime,[0,1,0]);
    quad(p(a,d),p(b,d),p(b,d,-1.91),p(a,d,-1.91),stone);
    for(const z of [a,b])quad(p(z),p(z,d),p(z,d,-1.91),p(z,0,-1.91),stone);
    quad(p(a,d-.117,.006),p(b,d-.117,.006),p(b,d,.006),p(a,d,.006),ivory,[0,1,0]);
 }
 for(const s of [-1,1]){
   for(let i=0;i<23;i++){
      const z=31.249+19.937*i;
      lamp.add(...at(z,s*.932,.054),s*PI*.5,rnd(.981,1.033));
      if(i%4===1){
        const [x,y]=at(z+6.671,s*1.153,-.212);
        box(x,y-.781,z+6.671,2.256,1.003,4.921,stone);
        box(x,y+.178,z+6.671,2.318,.121,5.142,ivory);
        for(const end of [-1,1])box(x,y+.269,z+6.671+end*1.186,.821,.474,.363,lime);
        box(x,y+.742,z+6.671,.773,.168,3.297,white);
      }
   }
   // Breaks between plantings frame views out into the meadows.
   for(let i=0;i<42;i++){
      const row=34.182+i*10.427+rnd(-2,2);
      const z=s===-1&&abs(row-463)<5?row+7.6:row;
      const d=rnd(3.6,6.16)+1.71*sin(z*.031);
      const x=s*(width(z)+d);
      const ground=field.height(x,z);
      if(i%5===0)garden.tree(x+s*1.76,z,rnd(5.4,9.784),i%10?'cherry':'oak');
      else if(i%9!==4)garden.spire(x,ground,z,rnd(5.39,8.611),rnd(.143,.193));
   }
   for(let i=0;i<(lite?577:1097);i++){
      const row=rnd(23,477);
      const z=s===-1&&abs(row-463)<4.37?463+(row<463?-1:1)*(4.37+abs(row-463)*.61):row;
      const inset=rnd(.83,5.77);
      const x=s*(width(z)+inset);
      if(inset<2.81&&abs((z-57.857+797.48)%79.748-39.874)>36.)continue;
      const y=field.height(x,z);
      const k=Math.floor(1.734+sin(z*.131)*1.5+inset*.55);
      const petals=garden.petals[(k+(s+1))%7];
      if(i%7===0)garden.shrub(x,y-.147,z,rnd(.879,2.76),rnd(.719,1.642),garden.green,i%3?petals:null,4);
      else garden.tuft(x,y,z,rnd(.384,1.317),i%4===1?8:10+(i%4),garden.olive,petals);
   }
 }
 return [m.finish({bounds}),lamp.finish(),...garden.finish(bounds)];
}
Object.assign(W,{avenue,grade,lamps});
})();
