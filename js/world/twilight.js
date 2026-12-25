'use strict';
(() => {
const W=EV.world;
const {sin,cos,PI,abs,max,min,pow,sqrt,hypot}=Math;
const {TAU,span,shade,clamp}=W;
// Two overlapping volumes of sinking organic particles. Positions wrap
// only beyond the falloff, so orbit, swim and pause share one current.
W.register('marineSnow',`
layout(location=0) in vec4 seed;
out vec2 local;
out float energy;
out float focus;
void main(){
 float s=seed.w;
 float radius=s>.62?8.4:20.6;
 float flow=clock*(.013+.041*s);
 vec3 position=seed.xyz*radius*2.;
 float phase=seed.x*31.4+seed.y*11.73;
 position+=vec3(.29*sin(phase+clock*.156)+flow,-flow*.612-.05*cos(phase+clock*.21),.28*cos(phase+flow*.719));
 vec3 rel=mod(position-eye+radius,radius*2.)-radius;
 float d=length(rel);
 float depth=dot(rel,front);
 float incidence=depth/max(.01,d);
 float away=smoothstep(.712,1.94,d)*(1.-smoothstep(.71,1.,d/radius));
 float dusk=smoothstep(78.,182.,immersion.z);
 float sunlit=(1.-smoothstep(173.,646.,immersion.z))*.433;
 float lamplit=seaLamp?smoothstep(205.,364.,immersion.z)*smoothstep(.472,.977,incidence):0.;
 float glint=.65+.35*sin(phase*1.37+clock*.464);
 energy=away*glint*dusk*(sunlit+lamplit)*(.21+.55*fract(119.*seed.z))*(.653+.32*fract(332.*seed.y));
 if(depth<.71||energy<.002){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec4 clip=projectPoint(eye+rel);
 local=vec2(float(gl_VertexID%2),float(gl_VertexID/2))*2.-1.;
 focus=smoothstep(.93,3.21,d);
 float size=mix(3.7,1.64,focus)*(.41+fract(seed.x*61.1)*.916);
 size*=clamp(resolution.y/709.,.86,1.91);
 clip.xy+=local*size*2.*clip.w/resolution;
 gl_Position=clip;
}`,`
in vec2 local;
in float energy,focus;
uniform float snowWeight;
out vec4 fragColor;
void main(){
 if(gl_FragCoord.z>texelFetch(depthTex,ivec2(gl_FragCoord.xy),0).r)discard;
 float radius=dot(local,local);
 float halo=max(.0,1.-radius);
 float coverage=halo*(.37+.63*halo)*(.34+.66*focus);
 fragColor=vec4(.804,.924,.971,coverage*energy*snowWeight);
}`);
function marineSnow(lite){
 const random=W.random(5622320);
 const count=lite?3162:5497;
 return {key:'marineSnow',layout:[4],vertices:Float32Array.from({length:count*4},random),
    instances:count,transparent:true};
}
W.twilight=field=>[marineSnow(field.n===513)];
})();
