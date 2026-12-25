'use strict';
(() => {
const W=EV.world;
const {cos,sin,PI,abs,pow}=Math;
function architecture(m){
 const {palette:P,span,TAU,shade,mix}=W;
 const {ivory,lime,white,stone,gilt,ochre,gold,bronze,grey}=P;
 function plane(x,y,z,a=0){
   const c=cos(a),s=sin(a);
   const p=(u,h,d=0)=>[x+u*c+d*s,y+h,z+d*c-u*s];
   const box=(u,h,d,w,r,t,col)=>m.box(...p(u,h,d),w,r,t,col,a);
   return {p,box};
 }
 function column(x,y,z,h,r,mat=lime,n=10){
   const f=(q)=>h*q;
   m.lathe(x,y,z,[[0,1.41*r],[f(.059),1.41*r],[f(.073),r*1.31,white],[f(.081),r],
    [f(.105),r*1.16,gilt],[f(.136),r,ivory],[f(.805),r*.842,mat],
    [f(.829),r,white],[f(.845),r*.968,gold],[f(.917),r*1.29,ivory],
    [f(.939),r*1.266],[f(.949),r*1.49,white],[h,r*1.49],[h,0]],lime,n);
 }
 // A dressed arch, with depth at the soffit, contrasting face courses
 // and spandrels that meet the straight spring walls.
 function vault(x,y,z,angle,r,h,t,d,style='round',color=ivory,border=lime,infill=true,n=16){
   const {p}=plane(x,y,z,angle);
   const pointed=style==='gothic'||style==='horseshoe';
   const at=(v,rise,depth)=>{
     const a=v*PI;
     const horseshoe=style==='horseshoe'?1.-.28*Math.max(0,cos(2*a))**3:1;
     const elevation=pointed?pow(Math.max(.0,1.-pow(abs(2*v-1),.834)),.517):sin(a);
     const u=pointed?(2*v-1)*(2.-abs(2*v-1)):-cos(a);
     const xx=pointed?mix(2*v-1,u,.24):u;
     return p((r+rise)*horseshoe*xx,(h+rise)*elevation,depth);
   };
   const top=(v,b)=>p((v*2-1)*(r+t),h+t+.124,b);
   const ed=(v,w,b)=>at(v,w,b);
   for(let j=0;j<n;j++){
     const u=j/n,v=(j+1)/n;
     for(const side of [-1,1]){
        const b=side*d/2;
        const outer=b+side*t*.116;
        if(infill)m.quad(ed(u,t,b),ed(v,t,b),top(v,b),top(u,b),border);
        m.quad(ed(u,0,outer),ed(v,0,outer),ed(v,t,outer),ed(u,t,outer),shade(color,j%3===0?.93:1.));
        m.quad(ed(u,t,outer),ed(v,t,outer),ed(v,t,b),ed(u,t,b),border);
     }
     const k=d/2+t*.116;
     m.quad(ed(u,0,k),ed(v,0,k),ed(v,0,-k),ed(u,0,-k),shade(color,.74));
   }
   for(const sign of [-1,1]){
     m.tube(span(n,v=>at(v,t*.97,(d*.5+t*.171)*sign)),t*.162,white,5);
     m.tube(span(n,v=>at(v,t*.217,(d*.5+t*.141)*sign)),t*.112,gilt,5);
   }
 }
 function dome(x,y,z,r,h,c=P.jade,n=20,lantern=true){
   const scale=(t,w=0)=>(r+w)*cos(PI*.5*t);
   const high=t=>y+h*sin(t*PI*.5);
   const profile=span(9,t=>[high(t),scale(t)]);
   m.lathe(x,0,z,profile,c,n);
   for(let i=0;i<n;i+=2){
      const a=i*TAU/n;
      const line=span(9,t=>[x+scale(t,.052)*sin(a),high(t)+.033,z+scale(t,.052)*cos(a)]);
      m.tube(line,Math.max(.043,r*.013),gold,5);
   }
   if(lantern){
      m.lathe(x,y+h-.05,z,[[0,r*.157],[r*.12,r*.154,gilt],[r*.356,r*.086,bronze],[r*.411,r*.096,white],[r*.624,.005,gold]],gold,9);
      m.ball(x,y+h+r*.62,z,r*.047,r*.056,r*.047,gilt,8);
   }
 }
 function finial(x,y,z,h,color=ivory){
   m.lathe(x,y,z,[[0,.18*h],[h*.07,h*.18],[h*.117,h*.136,gilt],[h*.58,h*.07],
     [h*.608,h*.127],[h*.694,h*.109,gilt],[h*.748,h*.079],[h,.002,gilt]],color,7);
 }
 function cornice(x,y,z,w,d,t,angle=0,c=ivory){
   m.box(x,y,z,w,t*.33,d,lime,angle);
   m.box(x,y+t*.32,z,w+t*.58,t*.18,d+t*.58,gilt,angle);
   m.box(x,y+t*.5,z,w+t*.84,t*.3,d+t*.84,c,angle);
   m.box(x,y+t*.8,z,w+t*1.085,t*.2,d+t*1.085,white,angle);
 }
 function figure(x,y,z,angle,h=3.2,metal=null,standard=false){
   const {ivory,lime,white}=metal?{ivory:metal,lime:shade(metal,.783),white:metal}:P;
   const a=plane(x,y,z,angle);
   const at=(u,v,d=0)=>a.p(u*h,v*h,d*h);
   const p=(t,d,v)=>at(sin(t)*d+sin(v*7.11)*.012,v,cos(t)*d*.832);
   // Folded drapery, sleeves and a small stone wreath.
   const levels=[[0,.154],[.066,.161],[.251,.139],[.437,.113],[.536,.11],[.629,.086],[.719,.112],[.787,.116],[.811,.073]];
   let previous;
   const n=18;
   for(const [v,w] of levels){
     const start=m.count();
     for(let j=0;j<n;j++){
       const a=j*TAU/n,u=a+v*.771;
       const r=w*(j%2?.817:1.029);
       m.vertex(p(u,r,v),[sin(u),.09,cos(u)],j%2?lime:white);
     }
     if(previous!==undefined)m.bridge(previous,start,n);
     previous=start;
   }
   m.rod(at(0,.77),at(0,.89),.041*h,ivory);
   m.ball(...at(0,.908,.02),.066*h,.091*h,.069*h,white,8,6,angle);
   m.ball(...at(.007,.946,-.011),.072*h,.053*h,.068*h,lime,8,5,angle);
   for(const s of [-1,1]){
      const b=at(.09*s,.761,.004),e=at(.146*s,.581,.026),w=at(.056*s,.595+s*.056,.103);
      if(standard&&s<0){
        const hand=at(-.194,.936,.055);
        m.tube([b,at(-.213,.812,.03),hand],[h*.051,h*.033,h*.022],ivory,7);
        m.ball(...hand,h*.035,h*.038,h*.031,white,8,5);
      }else m.tube([b,e,w],[h*.057,h*.039,h*.031],ivory,7);
   }
   m.tube(span(14,t=>at(sin(t*TAU)*.076,.588+cos(t*TAU)*.076,.121)),h*.012,gilt,6);
 }
 return {column,plane,vault,dome,cornice,figure,finial};
}
W.architecture=architecture;
})();
