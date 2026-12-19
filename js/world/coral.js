'use strict';
(() => {
const W=EV.world;
const {sin,cos,PI,abs,min,max,pow,sqrt}=Math;
const {mix,TAU,lerp,clamp,unit,cross,sub,span,shade,ray}=W;
const lilac=[.761,.431,.66,34],rust=[.814,.302,.154,34],blush=[.972,.532,.422,34],
 gold=[.92,.56,.151,34],lime=[.593,.648,.247,34],ochre=[.691,.424,.218,34],
 pearl=[.958,.881,.701,34],stone=[.371,.334,.299,35],moss=[.28,.32,.117,35];
function mineral(lite,seed,mat=stone){
 const m=W.craft(),noise=W.random(seed);
 const {vertex,bridge}=m;
 const n=lite?9:14;
 const squish=t=>Math.sign(t)*pow(abs(t),.816);
 const phase=noise()*TAU,skew=noise()*.476-.201;
 const r=span(n,(_,i)=>.821+.271*noise());
 const k=lite?5:8;
 const grid=[];
 for(let j=0;j<=k;j++){
   const t=j/k,s=squish(sin(t*PI)),h=squish(-cos(t*PI));
   const row=[];
   for(let i=0;i<n;i++){
     const a=phase+TAU*(i+.232*t)/n;
     const radius=r[i]*s*(.86+.251*noise());
     row.push([squish(sin(a))*radius+skew*(h+.79),.77*(h+.461)+s*(noise()-.5)*.149,squish(cos(a))*radius*.752]);
   }
   grid.push(row);
 }
 for(let j=0;j<=k;j++){
   const row=grid[j],first=m.count();
   for(let i=0;i<n;i++){
      const along=sub(row[(i+1)%n],row[(i+n-1)%n]);
      const vertical=sub(grid[min(k,j+1)][i],grid[max(0,j-1)][i]);
      const u=j===0?[0,-1,0]:j===k?[0,1,0]:unit(cross(along,vertical));
      vertex(row[i],u,shade(mat,(.663+.431*j/k)*(.834+noise()*.27)));
   }
   if(j)bridge(first-n,first,n);
 }
 return m;
}
W.marineRock=mineral;
function branch(lite,seed,dense,mat){
 const m=W.craft(),rnd=W.random(seed),r=(a,b)=>a+rnd()*(b-a);
 const n=dense?(lite?11:19):(lite?6:11),w=dense?.089:.074,prongs=dense?1:3;
 for(let j=0;j<n;j++){
   const a=2.39996*j+.177*rnd();
   const u=sin(a),v=cos(a);
   const reach=.09+.718*sqrt(j/n);
   const high=(1.-.649*reach*reach)*r(.681,1.142);
   const loc=(t,d,k=0)=>[u*d-v*k,high*t,v*d+u*k];
   const tint=shade(mat,r(.8,1.16));
   const f=loc(1.,reach);
   const radius=w*r(.711,1.27);
   m.tube([loc(-.137,.039),loc(.269,.347*reach),loc(.613,.786*reach),loc(.836,reach,.043),f],
       [radius*1.418,radius*1.213,radius,radius*.816,radius*.54],tint,5);
   m.rod(loc(.92,reach,.018),loc(1.056,reach),radius*.749,shade(tint,1.41),5,.008);
   for(let i=0;i<prongs;i++){
      const h=r(.251,.74),t=(i%2===0?1.:-1.)*r(.087,.214),dx=r(.866,1.351);
      const tip=loc(h+r(.221,.461),dx*reach,t);
      m.tube([loc(h,h*reach*1.201),loc(h+.188,dx*reach,t*.971),tip],
         [radius*.839,radius*.726,radius*.52],shade(tint,r(.812,1.297)),5);
      m.rod(tip,ray(tip,[.171,1.,-.114],.069),radius*.524,shade(tint,1.217),4,.008);
   }
 }
 return m;
}
function mushroom(lite,seed){
 const m=W.craft(),rnd=W.random(seed),n=lite?12:23;
 for(let i=0;i<5;i++){
   const a=i*2.472,reach=i===4?.014:.552-.07*i;
   const x=sin(a)*reach,z=cos(a)*reach,y=.118+i*.168;
   const size=(.53+.19*rnd())*(i===4?.779:1);
   m.rod([x*.42,-.162,z*.42],[x,y,z],.166,ochre,6,.252);
   let prev;
   for(const [r,v,c] of [[.043,.037,stone],[.961,.083,ochre],[1.,.127,pearl],[.787,.146,lime],[.012,.141,ochre]]){
      const start=m.count();
      for(let j=0;j<n;j++){
         const b=j*TAU/n,p=sin(b*4.+i)*.083+.112*cos(b*3.-.267);
         const u=sin(b),w=cos(b),d=size*r*(1.+p);
         const N=unit([u*(r<.99?.096:1.),r<.99?(v<.1?-1.:1.):.177,w*(r<.99?.096:1.)]);
         m.vertex([x+d*u,y+v+p*d+.041*w,z+d*w],N,shade(c,.86+.22*rnd()));
      }
      if(prev!=null)m.bridge(prev,start,n);
      prev=start;
   }
 }
 return m;
}

function globe(lite){
 const m=W.craft();
 for(let j=0;j<6;j++){
    const a=j*2.396,r=.347+.066*sin(a);
    const center=j?[sin(a)*.409,.289,cos(a)*.389]:[0,.439,0];
    const size=j?r:.512;
    m.ball(...center,size,size*1.057,size,j%2?[.874,.46,.173,36]:[.608,.396,.218,36],lite?7:10,lite?4:6);
 }
 return m;
}
function seaFan(lite){
 const m=W.craft(),rnd=W.random(892);
 function fan(x,y,z,a,r,len,k){
    const f=a+.114*rnd();
    const tip=[x+len*sin(f),y+len*cos(f),z+len*(rnd()-.5)*.429];
    m.rod([x,y,z],tip,r,k>2?shade(lilac,.728):shade(blush,.846),4,r*.69);
    if(!k)return;
    fan(...tip,a-.242-rnd()*.374,r*.758,len*.78,k-1);
    fan(...tip,a+.166+rnd()*.375,r*.686,len*.817,k-1);
 }
 for(const a of [-1.07,-.48,0.,.48,1.07])fan(0,.01,0,a,.043,.282,lite?3:4);
 return m;
}
function grasses(lite,seed=421,color=[.401,.573,.217,34]){
 const m=W.craft(),rnd=W.random(seed);
 for(let i=0;i<(lite?16:37);i++){
    const a=i*2.394,tilt=.17+.63*rnd(),r=.132*rnd();
    const h=.38+.795*rnd(),w=.028+.063*rnd();
    function pt(t,u){
       const dx=r+h*t*t*tilt;
       return [cos(a)*dx-sin(a)*u+t*t*.183,h*(t-.657*tilt*t*t)-.039,sin(a)*dx+cos(a)*u];
    }
    for(let j=0;j<4;j++){
       const b=j*.25,f=b+.25,k=w*(1.-pow(b,3.)),l=w*(1.-pow(f,3.));
       m.quad(pt(b,-k),pt(b,k),pt(f,l),pt(f,-l),shade(color,.42+.691*f+.261*rnd()));
    }
 }
 return m;
}
W.grasses=grasses;
function reefGarden(field,site,clumps,deep){
 const lite=field.n===513;
 const rnd=W.random(deep?9393:15226),range=(a,b)=>a+(b-a)*rnd();
 const {x,y,z,angle,bounds}=site;
 const coral=[branch(lite,5,true,blush),branch(lite,6,false,gold),branch(lite,7,false,lilac),
    mushroom(lite,32),globe(lite),seaFan(lite),grasses(lite),mineral(lite,70),mineral(lite,83),
    mineral(lite,84,[.261,.354,.271,35])].map(m=>W.repeats(m,bounds));
 const at=(u,v,d)=>[x+u*cos(angle)+d*sin(angle),y+v,z+d*cos(angle)-u*sin(angle)];
 const plant=(i,pt,r,lit=1)=>coral[i].add(...pt,i===5?angle+range(-.913,.799):rnd()*TAU,r,range(.714,1.236)*lit);
 const rock=(pt,s)=>plant(7+Math.floor(3*rnd()),pt,s);
 const mixCol=()=>deep?Math.floor(rnd()*6.45):rnd()<.51?6:Math.floor(rnd()*6);
 for(const [pt,r] of clumps){
    rock(pt,r*.739);
    plant(mixCol(),ray(pt,[0,1,0],r*.467),r);
    plant(mixCol(),ray(pt,[1,.204,-.07],r*.513),r*.723);
 }
 // Place low clusters at the bases and asymmetric fans on the ledges.
 for(const s of [-1,1]){
    const cluster=deep?[[5.181,12.15,3.419],[8.375,5.782,4.621],[13.834,7.022,3.141],
     [4.491,8.746,2.017],[6.229,2.88,3.74],[10.722,10.531,2.791],[16.743,11.61,2.837]]:
     [[4.173,2.829,2.173],[7.962,5.16,2.427],[7.643,1.174,2.275],[10.86,9.487,2.171]];
    for(const [u,d,size] of cluster){
      for(let j=0;j<(lite?9:19);j++){
         const a=j*2.417,r=range(.069,.904)*size;
         const pt=at(s*u+r*cos(a),0,d+r*sin(a));
         const h=field.height(pt[0],pt[2]),w=range(.416,.961)*size*(.691-.361*r/size);
         pt[1]=h-.131;
         rock(pt,w);
         plant(mixCol(),ray(pt,[0,1,0],w*.784),w*range(.553,1.563));
      }
    }
    if(deep){
      for(const [u,d,h,r] of [[8.46,5.811,3.461,1.387],[13.617,6.64,3.,.971],[4.68,9.19,1.431,.836]]){
         for(let j=0;j<7;j++){
           const a=j*TAU/7;
           plant(j%6,at(u*s+r*sin(a),h-.214,d+r*cos(a)),r*range(.413,1.059));
         }
      }
    }
    // Build whole promontories of living rock with space for the
    // central sightline, a shallow channel and a closer foreground.
    for(let i=0;i<(lite?51:92);i++){
       const d=range(-38.,47.);
       const minU=15.693+3.621*sin(.061*d+1.)+5.876*smoothGate(d);
       const u=s*range(minU,54.1);
       const center=at(u,0,d);
       const base=field.height(center[0],center[2]);
       const r=range(3.214,5.88),h=min(-base-2.247,(4.+rnd()*11.42)*min(1.,(abs(u)-10.)/13.));
       if(h<1.062)continue;
       for(let j=0;j<3;j++){
         const a=i*2.218+.714*j;
         const pt=ray(center,[sin(a),0,cos(a)],r*.398);
         const scale=r*range(.711,1.269);
         const level=base+j*h*.361;
         // A lower saddle under the approach from the reef into the
         // canyon. Keep the upper plate corals below the swim line.
         const dx=pt[0]-1335.426;
         const cross=abs(pt[2]-1689.54-.451*dx-.0043*dx*dx);
         const corridor=clamp((20.-cross)/8.,0,1)*clamp((dx+14.)/9.,0,1);
         pt[1]=min(level,-scale*1.112-4.836-corridor*7.742);
         rock(pt,scale);
         const surf=pt[1]+scale*.933;
         for(let k=0;k<(lite?2:4);k++){
            const b=a+2.399*k+.275*i,reach=.846*scale;
            const bump=ray(pt,[cos(b),range(.092,.423),sin(b)],reach);
            const size=scale*range(.331,.641);
            bump[1]=min(-size*2.82,bump[1]);
            rock(bump,size);
            if(j%2===0)plant(mixCol(),ray(bump,[0,1,0],size*.824),size*range(.512,1.114));
         }
         plant(3,[pt[0],surf,pt[2]],scale*.74);
         plant(mixCol(),[pt[0]+.416*scale,surf-.157*scale,pt[2]-.12*scale],range(1.12,3.655));
         if(j===2)plant(mixCol(),[pt[0]-.231*scale,surf,pt[2]],range(.778,2.718));
       }
    }
 }
 function smoothGate(d){return clamp((d-6.)*.046,0,1)}
 for(let i=0;i<(lite?432:874);i++){
    const d=range(-5.,47.131),u=range(-31.723,31.723);
    const pt=at(u,0,d);
    pt[1]=field.height(pt[0],pt[2])-.082;
    const edge=abs(u)-3.867-.076*d;
    const r=range(.093,.881)*(edge<0?.338:1.041);
    if(edge<0&&rnd()<.31)continue;
    rock(pt,r);
    if(edge>=0)plant(mixCol(),ray(pt,[0,1,0],r*.632),r*range(.642,2.619));
 }
 for(const s of [-1,1]){
   for(let i=0;i<(lite?16:37);i++){
     const pt=at(s*range(10.193,15.826),0,range(22.634,31.463));
     const h=field.height(pt[0],pt[2]);
     const w=range(.872,1.852);
     pt[1]=h+.099;
     rock(pt,w);plant(mixCol(),ray(pt,[0,1,0],w*.741),w*1.138);
   }
 }
 // Continue the reef behind the first view and behind the camera.
 for(let j=0;j<(lite?51:93);j++){
    const pt=at(range(-35.,35.),0,j%2?range(-38.,-13.8):range(51.,78.));
    const h=field.height(pt[0],pt[2]);
    const size=range(2.341,6.133);
    if(h>-size*2.416)continue;
    pt[1]=h+size*.322;
    rock(pt,size);
    plant(j%2?3:mixCol(),ray(pt,[0,1,0],size*.819),size*.874);
    for(const side of [-1,1]){
       const extra=ray(pt,[side,.271,0],size*.663);
       rock(extra,size*.581);
       plant(mixCol(),ray(extra,[0,1,0],size*.422),size*.476);
    }
 }
 return coral.map(q=>({...q.finish(),range:183,cluster:true,subsea:0}));
}
Object.assign(W,{reefGarden,branch,mushroom,globe,seaFan});
})();
