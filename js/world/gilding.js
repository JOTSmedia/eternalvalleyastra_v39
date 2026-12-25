'use strict';
(() => {
const W=EV.world;
(W.detailFiles??=[]).push('portal.jpg');
// Evaluate the relief in door coordinates before turning each leaf, so
// every engraved line and its normal turn with the hinge and the handle.
const vertex=`layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 surface;
uniform float gateAngle;
out vec3 world,N;
out vec4 pigment;
out vec3 plate,across;
void main(){
 float index=step(16.,surface.w);
 float s=index*2.-1.;
 float a=-s*gateAngle*1.084*(surface.w==13.?0.:1.);
 mat2 rotation=mat2(cos(a),-sin(a),sin(a),cos(a));
 vec2 pivot=vec2(-120.+s*10.94,851.47);
 pigment=vec4(surface.rgb,surface.w-16.*index);
 plate=position-vec3(-120.,18.27,851.47);
 world=position;world.xz=pivot+rotation*(position.xz-pivot);
 N=normal;N.xz=rotation*normal.xz;
 across=vec3(cos(a),0.,-sin(a));
 gl_Position=projectPoint(world);
}`;
const fs=`in vec3 world,N,plate,across;
in vec4 pigment;
out vec4 result;
float heightAt(vec2 p){
 vec3 d=texture(wallTex,p).rgb;
 return .49*d.r+.361*d.g-.612*d.b;
}
void main(){
 vec3 v=normalize(eye-world);
 vec3 n=normalize(N);
 n=dot(v,n)<0.?-n:n;
 vec3 c=pigment.rgb;
 float sh=occlusion(world,.038);
 if(pigment.w==13.){
    vec2 uv=vec2(fract(plate.x*.061+.5),.82+.17*clamp((47.237-world.y)/1.887,0.,1.));
    vec3 panel=texture(wallTex,uv).rgb;
    vec2 texel=vec2(.0039,0.);
    vec2 relief=vec2(heightAt(uv-texel)-heightAt(uv+texel),heightAt(uv+texel.yx)-heightAt(uv-texel.yx));
    n=normalize(n+vec3(relief*1.714,0.));
    float l=max(dot(n,sun),0.);
    vec3 c=panel*vec3(1.038,1.134,1.21)*(.827+.196*sh+.119*l);
    c+=warmSun*pow(max(0.,dot(normalize(sun+v),n)),37.)*.28;
    result=vec4(haze(c,world),1.);return;
 }
 // Convert the raised panel back to the fitted engraving's space.
 float x=abs(plate.x)-.023;
 float height=plate.y-clamp((plate.y-3.11)*(.115/1.115),.0,1.357);
 float top=13.075+4.23*(.5+.5*cos(x*3.14159265/10.915));
 vec2 uv=vec2(.5+plate.x*.045487,.8113*(1.-height/top));
 float dust=texture(rockTex,plate.xy*.366).r-.52;
 float grain=texture(soilTex,plate.xy*1.75).r-.44;
 float sheet=smoothstep(10.,11.,pigment.w);
 float center=length((vec2(x,height)-vec2(5.594,8.797))*vec2(1.,.918));
 float stamp=(1.-smoothstep(1.496,1.951,center))*smoothstep(.64,.917,plate.z);
 vec3 relief=texture(wallTex,uv).rgb;
 vec2 px=vec2(1./512.,0.);
 vec2 slope=vec2(heightAt(uv-px)-heightAt(uv+px),heightAt(uv+px.yx)-heightAt(uv-px.yx));
 n=normalize(n+(across*slope.x+vec3(0.,slope.y,0.))*(sheet*2.031+stamp));
 vec3 r=reflect(-v,n);
 float h=max(0.,dot(n,normalize(v+sun)));
 float gleam=pow(h,37.31)*.349+pow(h,103.)*.741;
 // Rounded unit vectors can produce a dot just above one. A negative
 // base makes fractional powers undefined and contaminates the bloom.
 float rim=pow(rimFactor(v,n),3.742);
 vec3 metal=mix(c,relief*vec3(1.436,1.428,1.249),.574*stamp);
 metal*=.799+grain*.246+dust*.177;
 vec3 env=mix(vec3(.439,.324,.194),sky(r),smoothstep(-.176,.68,r.y));
 vec3 gold=metal*vec3(.933,.932,.921)*(.414+.436*env+.196*n.y);
 gold+=metal*warmSun*sqrt(sh*max(0.,dot(n,sun)))*.726;
 gold+=warmSun*(gleam*.971*sh+.233*rim);
 vec3 patina=relief*vec3(1.039,1.131,1.226);
 patina*=.904+.186*grain+.228*dust;
 float light=max(0.,dot(n,sun));
 vec3 bronze=patina*vec3(1.08,1.038,1.021)*(.782+.351*sh+.045*light);
 bronze+=metal*vec3(.12,.142,.171)+warmSun*(.194*gleam*sh+.056*rim);
 float satin=smoothstep(.072,.109,relief.b)*smoothstep(.19,.347,relief.b);
 vec3 pale=vec3(.857,.809,.74)*(.78+.274*sh+.136*grain+.087*dust);
 bronze=mix(bronze,pale,.083+satin*.686);
 vec3 base=mix(gold,bronze,sheet);
 result=vec4(haze(base,world),1.);
}`;
W.register('gateDoor',vertex,fs);
W.register('gateDoorShadow',vertex,'void main(){}');
})();
