'use strict';
(() => {
const W=EV.world,G=W.exhibit;
const {at,bounds}=G;
const {sin,cos,PI,max,min,abs}=Math;
const {shade,ray,lerp,unit,TAU,span,palette:P}=W;
const green=[.363,.469,.151,7],jade=[.196,.341,.132,7];
const pollen=[.971,.546,.103,7],red=[.871,.134,.214,7],blush=[1.,.628,.712,7];
// Curved, folded petals and leaves. A local stem joins the flower head at
// its base, so every bloom keeps its form when viewed in the round.
function petal(m,p,angle,length,width,lift,tone,cup=.012){
 const u=sin(angle),v=cos(angle);
 const pt=(t,x,y)=>[p[0]+length*t*u+x*v,p[1]+y,p[2]+length*t*v-x*u];
 const n=unit([-lift*u,length,-lift*v]);
 const a=m.vertex(p,n,shade(tone,.649));
 for(let i=0;i<4;i++){
    const t=[.394,.73,.92,1][i],w=[.68,1,.774,.341][i]*width;
    const y=lift*t+cup*sin(t*PI)*.91;
    for(const s of [-1,0,1]){
      const f=shade(tone,(.79+.28*t)*(s===0?.933:1.072));
      const k=unit([n[0]+v*s*.42,n[1]+.104*t,n[2]-u*s*.42]);
      m.vertex(pt(t,s*w,y+abs(s)*cup*.615),k,f);
    }
    if(!i){m.face(a,a+1,a+2);m.face(a,a+2,a+3)}
    else m.bridge(a+3*i-2,a+3*i+1,3,false);
 }
}
function head(m,p,r,tone,concentric=false,seed=0){
 const factor=concentric?3:1;
 for(let row=0;row<factor;row++){
   const count=concentric?7-row:5;
   for(let j=0;j<count;j++){
      const a=seed+.619*row+j*TAU/count;
      const q=ray(p,[sin(a),0,cos(a)],r*.091);
      const lift=concentric?.582+.271*row+.132*sin(a*3.):.273+.273*cos(7*a);
      petal(m,q,a,(1.-row*.297)*r,(.522-row*.118)*r,r*lift,shade(tone,1.286-row*.197),-r*.226);
   }
 }
 m.ball(...ray(p,[0,1,0],r*(concentric?.818:.164)),r*.247,r*.303,r*.247,concentric?tone:pollen,7,4);
}
function blossom(lite){
 const m=W.craft();
 const rng=W.random(83329),r=(a,b)=>a+(b-a)*rng();
 for(let i=0;i<(lite?3:5);i++){
   const a=TAU*i/5;
   const p=[sin(a)*.046,r(-.021,.055),cos(a)*.046];
   m.rod([0,-.087,0],p,.003,P.bark,4,.002);
   head(m,p,r(.029,.042),shade(i%2===0?blush:[1.,.857,.854,7],r(.918,1.23)),false,a);
 }
 return W.repeats(m,bounds);
}
function saguaro(m,lite,r){
 const skin=[.231,.448,.246,7],rib=[.443,.579,.303,7];
 const sand=[.768,.633,.396,3];
 const x=-1.342,z=-1.456;
 m.ball(...at(x,-.042,z),.734,.139,.671,sand,27,8);
 for(let j=0;j<55;j++){
    const a=j*2.39996,d=r(.173,.703),s=r(.043,.163);
    m.ball(...at(x+d*sin(a),.032+.078*(1-d),z+d*cos(a)),s,s*r(.49,.88),s*.784,shade(sand,r(.433,1.177)),6,4,a);
 }
 function branch(q,thick){
   m.tube(q,t=>thick*(.773+.148*sin(t*PI)),skin,18,true);
   const last=q.at(-1);
   m.ball(...last,thick*.812,thick*.991,thick*.812,rib,20,9);
   for(let i=0;i<(lite?10:15);i++){
      const a=i*TAU/(lite?10:15);
      let n=[0,0,1];
      const line=q.map((p,k)=>{
         const direction=unit(W.sub(q[min(k+1,q.length-1)],q[max(0,k-1)]));
         if(abs(W.dot(direction,n))>.941)n=[1,0,0];
         const right=unit(W.cross(direction,n));
         n=W.cross(right,direction);
         const offset=ray(n.map(c=>c*cos(a)),right,sin(a));
         return ray(p,offset,thick*(.766+.173*sin(PI*k/(q.length-1))));
      });
      m.tube(line,.079*thick,shade(rib,r(.77,1.073)),5);
      for(let k=1;k<line.length;k+=lite?3:2){
        const dir=unit(W.sub(line[k],q[k]));
        m.rod(line[k],ray(line[k],dir,.026),.007,P.ivory,3,.001);
      }
   }
   for(let i=0;i<4;i++){
      const a=i*2.4;
      head(m,ray(last,[sin(a)*.624,.82,cos(a)*.624],thick),r(.044,.073),i%2?P.ivory:blush,false,a);
   }
 }
 branch(span(31,t=>at(x+.031*sin(t*3.1),-.027+2.464*t,z)),.204);
 for(const [a,y,d,h] of [[1.602,1.128,.484,.756],[-1.171,.731,.476,.662],[.392,1.617,.399,.466]]){
    const p=(u,j)=>at(x+sin(a)*u,y+j,z+cos(a)*u);
    branch(W.path([p(.121,0),p(d*.704,.061),p(d,.215),p(d*1.05,h)],6),.129);
 }
}

function roses(lite,seed,tone){
 const m=W.craft();
 const rnd=W.random(seed),r=(a,b)=>a+(b-a)*rnd();
 for(let j=0;j<(lite?3:5);j++){
   const a=j*2.4,d=r(.047,.163);
   const top=[sin(a)*d,r(.252,.548),cos(a)*d];
   const root=[sin(a)*d*.14,-.037,cos(a)*d*.14];
   m.rod(root,top,.0071,jade,5,.0041);
   for(let i=0;i<7;i++){
      const p=lerp(root,top,.037+.117*i),f=i*2.39997+a;
      petal(m,p,f,r(.051,.123),r(.018,.04),r(-.004,.097),shade(i%2?jade:green,r(.69,1.26)));
   }
   head(m,top,r(.048,.081),shade(tone,r(.767,1.167)),true,a);
 }
 return W.repeats(m,bounds);
}
function border(m,lite,r,rose){
 const variants=rose?[roses(lite,7242,red),roses(lite,3171,[.976,.394,.395,7])]:null;
 const flora=rose?null:W.flowers(lite,bounds);
 const loam=[.203,.136,.087,3],curb=[.541,.463,.339,3];
 for(const sign of [-1,1]){
   const pos=(t,u=0,h=0)=>at(sign*(1.119+.184*sin(t*3.127)+u),h,.043+1.916*t);
   const left=span(18,t=>pos(t,-.336,.053));
   const right=span(18,t=>pos(t,.336,.053));
   m.tube([...left,...right.reverse(),left[0]],.054,curb,8);
   for(let j=0;j<18;j++){
     const a=j/18,b=(j+1)/18;
     m.quad(pos(a,.34,.071),pos(a,-.34,.071),pos(b,-.34,.071),pos(b,.34,.071),loam,[0,1,0]);
   }
   for(let j=0;j<(rose?17:44);j++){
     const f=(j+r(.377,.671))/(rose?17:44),d=rose?.137*(j%2?1:-1):r(-.254,.254);
     const pt=pos(f,d,.068);
     if(rose)variants[j%4===1?1:0].add(...pt,r(-PI,PI),r(.728,1.117),r(.866,1.182));
     else flora.grow(j%4,...pt,r(.272,.486)+.104*(1-f));
   }
 }
 return rose?variants.map(g=>g.finish()):flora.finish();
}
function plants(id,field){
 const forest=W.garden(field,688319),m=W.craft(),rng=W.random(929),r=(a,b)=>a+(b-a)*rng();
 const lite=field.n===513;
 const pieces=[];
 if(id==='it_cactus')saguaro(m,lite,r);
 else if(id==='it_rosebed'||id==='it_wildflow')pieces.push(...border(m,lite,r,id==='it_rosebed'));
 else{
   const kind=id.slice(3),cherry=kind==='cherry',willow=kind==='willow';
   const tips=W.arbor(lite,bounds),petals=cherry?blossom(lite):null;
   // The miniature has separate rigid flower mounts.
   const crown={fixed:true,bud(p,s){
       tips.bud(p,s*(willow?.692:cherry?.416:.892));
       if(petals)for(let i=0;i<(lite?8:17);i++){
          const a=i*2.39996,d=s*r(.013,.375);
          petals.add(...ray(p,[sin(a),r(-.716,.679),cos(a)],d),a,r(.771,1.282),r(.827,1.376));
       }
   }};
   forest.tree(-1.458,G.z-1.476,willow?3.286:cherry?2.812:3.141,kind,G.y-.015,cherry?[.501,.279,.167]:null,crown);
   pieces.push(...tips.finish());
   if(cherry)pieces.push(petals.finish());
 }
 if(m.count())pieces.push(m.finish({key:'mosaic',bounds}));
 return pieces.concat(forest.finish(bounds));
}
G.plants=plants;
})();
