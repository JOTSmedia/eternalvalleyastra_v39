'use strict';
(() => {
const common=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
uniform vec3 eye,front,right,up;
uniform vec2 lens,resolution;
uniform vec4 atlas,plane,immersion;
uniform bool reflecting,seaLamp;
uniform vec4 entryPoint,entryVelocity;
uniform sampler2D mirrorTex,botanyTex;
uniform float clock,mirrorWeight,clipScale;
uniform bool shadowMode,economy;
uniform vec4 lightBox;
uniform sampler2D skyTex,groundTex,surfaceTex,rockTex,grassTex,crownsTex;
uniform sampler2D grassNormalTex,stoneNormalTex,soilTex,wallTex,stoneOrmTex,waterTex;
uniform sampler2DShadow shadows;
uniform sampler2D sceneTex,depthTex,sunTex;
uniform vec3 sun,shadowX,shadowY,warmSun;
uniform float sunSlot;
bool moonlit(){return sunSlot==7.;}
// The cut glass and the broad, rough reflection sample the same
// stained ribbon. Its position belongs to the arches, not the sun.
vec3 archStain(float z){
   float u=abs(z);
   float a=.243*u+.599*sin(.197*z+.736)+.879;
   vec3 body=.5+.5*cos(a+vec3(0.,-1.918,2.01));
   vec3 t=body*body;
   vec3 tint=vec3(1.18,.451,.163)*t.r+vec3(.234,.827,.581)*t.g+vec3(.454,.394,1.137)*t.b;
   return mix(vec3(1.,.704,.327),tint,smoothstep(.813,4.47,u));
}
// At each falls, the droplets above and broken foam below belong
// to the same outward-moving surge. Coordinates are in local metres
// at Great Cataract scale, +Z downstream, after correcting for wind.
float plumeFront(vec2 p,float seconds){
   float r=length(vec2((p.x+4.2)*.721,(p.y-7.71)*.934));
   return .192*r-1.1563*seconds+.014*p.x;
}
// Keep refraction in a common world direction in the water and light
// volume. A change of time moves the bright opening and the shaft together.
vec3 surfaceLight(){return normalize(vec3(sun.x*.486,.384+.482*sun.y,sun.z*1.545));}
vec3 shaftLight(){return normalize(vec3(sun.x*.497,.861+.124*sun.y,sun.z*.774));}
// Finite at normal incidence, including when the dot product of two
// rounded unit vectors is just outside the mathematical unit interval.
float rimFactor(vec3 a,vec3 b){return max(0.,1.-abs(dot(a,b)));}
// Atmospheric shadowing uses a wide, terrain-scale horizon map.
// Independent local depth maps provide leaf and architecture shadows.
float sunMask(vec2 uv,float afternoon){
   if(sun.z>.01&&sun.y>.24&&sun.y<.47)return afternoon;
   // The bay occupies its own half of the twilight atlas. Keep
   // bilinear filtering on the correct side at the valley boundary.
   if(sunSlot==0.||sunSlot==3.||sunSlot==6.||sunSlot==8.)
      uv.y=.5*(clamp(uv.y,.00068,.99932)+float(sunSlot==8.));
   vec3 exposure=textureLod(sunTex,uv,.0).rgb;
   // A high, cool moon uses the morning ridge direction.
   if(sunSlot==6.)return exposure.g;
   return sun.z<0.?exposure.r:(sun.y>.47?exposure.g:exposure.b);
}
vec2 coords(vec3 p){return (p.xz+vec2(2048.,1776.))/4096.;}
vec3 lightCoord(vec3 p){
 vec3 q=p-lightBox.xyz;
 return vec3(dot(q,shadowX)/lightBox.w,dot(q,shadowY)/lightBox.w,-dot(q,sun)/1640.);
}
float seaLift(vec2 p){
 return .151*sin(dot(p,vec2(.056,.121))+clock*1.148)
       +.092*sin(dot(p,vec2(-.067,.213))+clock*1.511)
       +.068*cos(dot(p,vec2(.264,.151))+clock*1.708);
}
// The capillary rise is shared with floating lily pads and their stems.
float lakeLift(vec2 p){
 return .067*sin(.043*p.x+.166*p.y+1.117*clock)
       +.036*cos(.161*p.x-.201*p.y+1.313*clock);
}
// Interpolate on the rendered triangle. Evaluating the continuous swell
// alone here would give the coarse sea and the lens two different edges.
uniform float wetStep;
float rimSwell(vec2 p,bool sea){
 vec2 f=fract(p/wetStep),a=p-f*wetStep;
 if(f.x+f.y>1.){
   a+=wetStep;f=1.-f;
   vec2 b=a-vec2(wetStep,0.),c=a-vec2(0.,wetStep);
   return dot(vec3(1.-f.x-f.y,f),sea?vec3(seaLift(a),seaLift(b),seaLift(c)):vec3(lakeLift(a),lakeLift(b),lakeLift(c)));
 }
 vec2 b=a+vec2(wetStep,0.),c=a+vec2(0.,wetStep);
 return dot(vec3(1.-f.x-f.y,f),sea?vec3(seaLift(a),seaLift(b),seaLift(c)):vec3(lakeLift(a),lakeLift(b),lakeLift(c)));
}
// Use the same sea and lake limits for the lens and the small insert.
// A stream runs along its bed. It must not acquire an ocean swell.
float poolDistance(vec2 p,float level){
 if(p.x< -850.&&p.y>88.)
    return min(abs(level-319.),min(abs(level-56.),abs(level-38.)));
 float diff=min(min(abs(level-606.),abs(level-118.)),min(abs(level-300.),abs(level-64.)));
 if(p.x>900.&&p.y< -698.)diff=min(diff,abs(level-248.));
 return diff;
}
float poolLimit(vec2 p,float level){
 return level<80.&&p.x>=-850.?smoothstep(381.,572.,p.x):1.;
}
float localSwell(vec2 p,float level){
 if(level<.031&&p.y>630.)return rimSwell(p,true);
 if(poolDistance(p,level)<.66)return rimSwell(p,false)*poolLimit(p,level);
 return 0.;
}
// Pressure from a compact entry pushes up a travelling crest. Its
// shorter trailing ripples spread more slowly and fade into the swell.
// Return surface height, radial derivative and aerated crest coverage.
uniform float entryExtent;
uniform vec2 entryGrade;
vec2 entryOffset(vec2 p){
 float t=entryPoint.w;
 // Accelerate the ripple down the channel. Drag limits the drift.
 vec2 runoff=entryGrade*(4.905*t*t/(1.+1.38*t));
 vec2 q=p-entryPoint.xz-entryVelocity.xz*(.113*t/(1.+1.63*t))+runoff;
 // An oblique entry distorts the first ring. Interference from small
 // crossing waves decays as the crest spreads. Use this identical phase
 // on the fine water mesh, shading and wet-lens depth readback.
 float r=length(q);
 if(r<6.22){
   vec2 flow=entryVelocity.xz;
   vec2 side=flow*inversesqrt(8.+dot(flow,flow));
   q-=side*dot(q,side)*(.119/(1.+1.86*t));
   float drift=dot(q,vec2(.721,.612));
   float crest=sin(7.61*drift-7.28*t+4.57*q.y)*cos(9.36*q.x+6.8*t);
   float cap=sin(14.97*q.x+12.22*q.y+4.718*t);
   float weight=1.-smoothstep(1.46,5.82,r);
   q*=1.+(.051*crest+.017*cap)*weight/(1.+1.6*t);
 }
 return q;
}
float waveMask(vec2 p){
 return 1.-smoothstep(max(.44,entryExtent-.858),entryExtent-.128,length(p-entryPoint.xz));
}
vec3 entryWave(float r){
 float t=entryPoint.w,power=abs(entryVelocity.w);
 float amp=power*(1.-smoothstep(1.68,3.02,t))*(1.-smoothstep(5.317,6.107,r));
 float width=.19+.19*t;
 float radius=.734+(2.316+.62*power)*t;
 float x=(r-radius)/width;
 float y=x+1.469;
 float outer=exp(-x*x),inner=exp(-y*y);
 float phase=10.3*(r-.517)-15.8*t;
 float d=r-.36-1.826*t;
 float train=exp(-d*d/(.109+.26*t))*smoothstep(.081,.551,t);
 float h=outer-.713*inner+.511*train*sin(phase);
 float slope=(-2.*x*outer+1.426*y*inner)/width+
             .511*train*(10.3*cos(phase)-2.*d/(.109+.26*t)*sin(phase));
 float damp=amp*smoothstep(.0,.057,t)*.142*exp(-.933*t);
 float rim=amp*smoothstep(.0,.075,t)*exp(-1.991*t)*(.912*outer+.512*inner+.219*train);
 return vec3(h*damp,slope*damp,rim);
}

// A small dimple below each falling packet, followed by a spreading
// wave. Return height, its two partial derivatives, and oxygenated foam.
uniform vec4 falling[8];
vec4 patter(vec2 p){
 float now=entryPoint.w;
 vec4 sum=vec4(0.);
 if(now<.161||now>2.352)return sum;
 float gain=abs(entryVelocity.w);
 for(int i=0;i<8;i++){
    vec4 drop=falling[i];
    float t=now-drop.z;
    if(drop.z<=0.||t<=0.||t>=1.01)continue;
    vec2 delta=p-entryPoint.xz-drop.xy+entryGrade*(2.36*t*t/(1.+1.33*t));
    float r2=dot(delta,delta);
    if(r2>3.841)continue;
    float r=sqrt(r2);
    float width=.148+.113*t;
    float u=(r-.146-t*(1.319+.173*gain))/width;
    if(abs(u)>4.1)continue;
    float peak=exp(-u*u),trough=exp(-1.14*(u+1.28)*(u+1.28));
    float k=smoothstep(0.,.037,t)*(1.-smoothstep(.41,1.01,t))*gain*exp(-2.81*t);
    float relief=.036*k;
    sum.x+=relief*(peak-.924*trough);
    sum.yz+=relief*(-2.*u*peak+2.107*(u+1.28)*trough)*delta/(width*max(.067,r));
    sum.w+=k*(.452*peak+.227*trough);
 }
 return sum;
}

float viewDepth(float z){
 return 1.5*clipScale/(2.+.00012*clipScale-2.*z);
}
vec4 projectPoint(vec3 p){
 if(shadowMode)return vec4(lightCoord(p),1.);
 if(atlas.z>0.)return vec4((p.x-atlas.x)/atlas.z,(atlas.y-p.z+.52*p.y)/atlas.w,.4-(.52*p.z+p.y)/4100.,1.);
 vec3 q=p-eye;float d=dot(q,front);
 float clip=reflecting?.48*(dot(p,plane.xyz)+plane.w+(abs(plane.w+112.454)<.014||abs(plane.w+331.205)<.014?-.025:.17))-d:d*(1.+.00012*clipScale)-1.5*clipScale;
 return vec4(dot(q,right)/lens.x,dot(q,up)/lens.y,clip,d);
}
float occlusion(vec3 p,float bias){
 vec3 q=lightCoord(p);
 float fade=smoothstep(.79,.997,max(max(abs(q.x),abs(q.y)),abs(q.z)));
 if(fade>=1.)return 1.;
 vec3 depth=q*.5+.5;
 depth.z-=bias/3280.;
 vec2 pixel=1./vec2(textureSize(shadows,0));
 float v=texture(shadows,depth);
 if(!economy){
   vec2 offset=pixel*1.95;
   v=.20*v+.20*(texture(shadows,depth+vec3(offset.x,offset.y*.4,0.))+
                texture(shadows,depth+vec3(-offset.y*.4,offset.x,0.))+
                texture(shadows,depth-vec3(offset.x,offset.y*.4,0.))+
                texture(shadows,depth-vec3(-offset.y*.4,offset.x,0.)));
 }else{
   vec3 offset=vec3(pixel*vec2(1.58,.979),0.);
   v=.38*v+.31*texture(shadows,depth+offset)+.31*texture(shadows,depth-offset);
 }
 return mix(v,1.,fade);
}
float cloud(vec2 q){
  float low=textureLod(waterTex,q*.72,.68).b;
  float mid=textureLod(waterTex,q*1.62+vec2(.4,.78),.73).b;
  float fine=textureLod(waterTex,q*4.9+vec2(.2,.1),.72).b;
  return low*.57+mid*.31+fine*.12;
}
vec3 sky(vec3 d){
 float s=max(0.,dot(d,sun));
 // Bend the high clouds down toward the horizon. Sample above the
 // photographed solar disc to leave exactly one sun in the scene.
 float u=atan(d.z,d.x)*.15915494+.23653;
 float elevation=asin(clamp(d.y,0.,1.));
 float altitude=.229+1.317*(1.-exp(-1.162*elevation));
 vec2 uv=vec2(u,.496-.31831*altitude);
 vec3 clouds=textureLod(skyTex,uv,.374).rgb;
 if(moonlit()){
    // High cirrus scatters pale light around the lunar disc. Use
    // world-space coordinates for the falloff and for its reflection.
    float altitude=smoothstep(-.026,.384,d.y);
    float streak=smoothstep(.376,.91,clouds.r);
    float rim=pow(s,11.6);
    float haze=pow(1.-max(0.,d.y),7.);
    vec3 night=mix(vec3(.342,.429,.566),vec3(.034,.083,.178),altitude);
    night+=vec3(.066,.078,.114)*streak*(.284+.716*altitude);
    night+=vec3(.196,.133,.072)*haze*pow(max(-dot(d,sun),0.),2.4);
    night+=vec3(.084,.149,.221)*(rim+1.083*pow(s,153.)+.574*pow(s,1675.));
    if(s>.9995){
       vec2 disc=vec2(dot(d,shadowX),dot(d,shadowY))/.0137;
       float r=length(disc),penumbra=max(.031,68.*lens.y/max(1.,resolution.y));
       float edge=1.-smoothstep(1.-penumbra,1.+penumbra,r);
       float material=textureLod(waterTex,disc*.0491+vec2(.321,.611),1.749).g;
       float maria=smoothstep(.241,.616,material+.073*sin(disc.x*6.31+disc.y));
       vec3 pearl=vec3(1.034,1.003,.954)*(.813+.251*maria-.047*r*r);
       night=mix(night,pearl,edge);
    }
    return night;
 }
 float day=smoothstep(.337,.76,sun.y),dusk=1.-smoothstep(.127,.298,sun.y);
 float sunward=pow(s,6.9)*(1.-.733*day);
 clouds=mix(clouds,clouds*vec3(.722,.923,1.133),day*.746);
 float opacity=smoothstep(.337,.812,clouds.r+.132*clouds.g-.08);
 vec3 blue=mix(vec3(.316,.539,.783),vec3(.834,.681,.573),pow(s,13.71));
 vec3 upper=mix(blue,clouds*vec3(.647,.816,1.043),.319);
 // A warmer western sky gives way to blue towards the zenith.
 float west=(1.-.842*day)*smoothstep(-.27,.87,-d.x)*(1.-smoothstep(.236,.727,d.y));
 upper=mix(upper,vec3(.908,.692,.479)*(.898+.354*clouds.r),west*.294);
 vec3 tint=mix(vec3(1.057,1.02,1.031),vec3(1.088,.985,.877),.21*west+.79*sunward);
 float clearEast=(1.-.511*west)*smoothstep(-1.04,-.091,d.x+.34)*smoothstep(.018,.273,d.y);
 float noonSky=smoothstep(.12,.309,sun.y)*(1.-smoothstep(.21,.77,s));
 float highAir=smoothstep(139.,512.,eye.y)*noonSky;
 blue=mix(blue,vec3(.195,.486,.768),highAir);
 upper=mix(upper,blue,highAir*.677);
 vec3 high=mix(upper,clouds*tint,opacity*(1.-.458*clearEast)*(1.-.642*highAir));
 high=mix(high,blue*(1.061+.207*clouds.r),.353*clearEast);
 vec3 horizon=mix(vec3(.744,.779,.819),vec3(.948,.786,.641),clamp(.23*west+.885*sunward,.0,1.));
 vec3 color=mix(horizon,high,smoothstep(-.019,.124+.044*sunward-.061*highAir,d.y));
 float arc=smoothstep(.081,.42,d.y)*smoothstep(.284,.805,s);
 // Frame the brightest patch with blue sky and denser clouds above.
 color=mix(color,vec3(.417,.582,.777),arc*(.622-.485*opacity));
 if(d.y>.003){
    vec2 st=d.xz*vec2(.156,.13)/(d.y+.178);
    float n=cloud(st);
    float light=cloud(st+sun.xz*.008);
    float cover=smoothstep(.476,.612,n)*smoothstep(.008,.109,d.y);
    float edge=smoothstep(.043,.137,n-light);
    vec3 vapor=mix(vec3(.796,.829,.867),vec3(.906,.796,.695),sunward);
    vapor*=.742+.211*n+.116*s;
    vapor+=vec3(1.,.865,.683)*clamp((n-light)*1.329+.27*edge,-.139,.389);
    color=mix(color,vapor,cover*(.638-.452*smoothstep(.19,.74,elevation)));
 }
 // Thin cirrus above the ridges. Keep more blue between clouds from
 // altitude, and let a clear patch follow the changing sun bearing.
 float dryAir=smoothstep(146.,632.,eye.y)*(1.-sunward);
 float height=smoothstep(.016,.319,d.y);
 vec3 vault=mix(vec3(.744,.84,.919),vec3(.174,.439,.727),smoothstep(-.018,.303,d.y));
 float diffuse=smoothstep(.25,.87,opacity)*(.19+.81*height);
 color=mix(color,vault,dryAir*(.47+.38*height)*(1.-.558*diffuse));
 // Clear air above the marine layer leaves open patches of sky.
 // Apply the same angular field to the vault and its reflection.
 float marine=noonSky*smoothstep(146.,369.-76.*smoothstep(701.,1321.,eye.z),eye.y);
 float zenith=smoothstep(-.015,.152,d.y);
 float vapor=smoothstep(.428,.83,opacity);
 vec3 azure=mix(vec3(.661,.787,.916),vec3(.208,.473,.798),zenith);
 color=mix(color,azure,marine*(.539+.228*zenith)*(1.-.759*vapor));
 // Reserve the top of the exposure curve for the sun itself.
 // Let the cold silver edges in the cloud map survive a backlit shot.
 float radiance=.068*pow(s,12.)+.179*pow(s,113.)+.624*pow(s,1526.)+5.4*pow(s,63240.);
 color*=1.-.098*pow(s,2.7);
 color=mix(color,color*vec3(1.016,1.004,.973),west);
 color*=mix(vec3(1.),vec3(1.006,.967,.943),dusk);
 color+=day*vec3(.019,.063,.069);
 color=mix(color,vec3(.807,.842,.931),.118*(1.-day)*(1.-smoothstep(.191,.414,d.y)));
 return color+mix(vec3(1.,.697,.324),vec3(1.,.897,.713),day)*radiance;
}
// Orthogonal distances across the sun's rays are stable even at
// sunset. Projecting a steep ridge all the way to the valley floor
// compressed the broken light into stripes. The mist, the mirror
// and the high view now follow a single, gently drifting cloud field.
vec2 cloudPlane(vec3 p){
 vec2 q=vec2(dot(p,shadowX),dot(p,shadowY));
 return mat2(.864,.5035,-.5035,.864)*q*vec2(.000314,.000218)
      +vec2(.616,.221)+clock*vec2(.000187,-.000081);
}
vec3 haze(vec3 col,vec3 p){
 if(atlas.z>0.)return mix(col*1.084,vec3(.79,.863,.902),.128*smoothstep(290.,760.,p.y));
 vec3 r=p-eye;float d=length(r);vec3 dir=r/max(.0001,d);
 float g=max(0.,dot(dir,sun));
 // A clear view over the low sea fog. Open sight lines to the
 // settlement as soon as the eye comes above the inversion.
 float altitude=smoothstep(112.,457.,eye.y);
 // The sea breeze clears the low haze over the estuary before it
 // reaches the foothills. Keep a distinct veil along the north ridge.
 float offshore=smoothstep(617.,1213.,eye.z)*smoothstep(119.,289.,eye.y);
 altitude=mix(altitude,max(altitude,.912),offshore*.92);
 float reverse=pow(g,6.86);
 vec3 blue=vec3(.433,.539,.666);
 float temper=mix(1.,.297,smoothstep(132.,689.,p.y));
 float dust=clamp(pow(g,3.469)+.088*max(.0,-dir.x)+.104*(1.-abs(dir.y)),0.,1.);
 vec3 hazeColor=mix(blue,vec3(1.023,.76,.546),dust*temper*(1.-.674*smoothstep(.383,.766,sun.y)));
 // Integrate a shallow aerosol layer along the ray. From high overlooks
 // the walk, trees and river stay distinct all the way to the coast.
 float a=max(0.,eye.y-65.)*.0054,b=max(0.,p.y-65.)*.0054;
 float x=b-a;
 float air=abs(x)<.035?exp(-.5*(a+b)):(exp(-a)-exp(-b))/x;
 float clearAir=altitude*(1.-smoothstep(124.,511.,p.y));
 float rate=(.000119+.000312*air)*(1.-.555*altitude)*(1.-.585*clearAir)+.000052*reverse;
 float trans=exp(-max(0.,d-34.)*rate);
 // Forest, rooftops and rock faces receive the same broken light.
 // The projected shadows stay anchored when the camera moves.
 float cloudLevel=reflecting?eye.y-2.*(dot(eye,plane.xyz)+plane.w)*plane.y:eye.y;
 float vista=smoothstep(82.,349.,cloudLevel)*(1.-smoothstep(1200.,2580.,cloudLevel));
 if(vista>.001&&p.y>0.&&d<4700.){
    vec2 cells=cloudPlane(p);
    float opening=textureLod(waterTex,cells,4.29).b;
    float clearing=smoothstep(.314,.647,opening);
    float grazing=1.-smoothstep(.26,.704,sun.y);
    float warmth=grazing*(.26+.74*smoothstep(-1134.,882.,dot(p.xz,sun.xz)));
    float sunlit=smoothstep(.163,.624,dot(col,vec3(.254,.684,.062)));
    vec3 filtered=col*mix(vec3(.738,.838,.938),vec3(1.14,1.071,1.021),clearing);
    filtered+=vec3(.087,.041,.005)*sunlit*(.42+.58*clearing)*warmth;
    float effect=vista*smoothstep(0.,14.,p.y)*(1.-smoothstep(2400.,4700.,d));
    col=mix(col,filtered,effect);
    float aerosol=smoothstep(366.,2170.,d)*(1.-smoothstep(187.,796.,p.y));
    vec3 airlight=mix(vec3(.548,.676,.79),vec3(1.076,.738,.412),warmth);
    hazeColor=mix(hazeColor,airlight,.777*effect);
    trans*=1.-effect*aerosol*(.042+.094*warmth);
 }
 // Cool skylight fills the shadowed faces of the high ridges.
 // Keep the low channel in clear air between the overlapping slopes.
 float upland=smoothstep(174.,518.,p.y)*smoothstep(423.,1855.,d);
 float shadow=1.-smoothstep(.123,.58,dot(col,vec3(.261,.682,.057)));
 vec3 skyfill=mix(vec3(.36,.48,.653),vec3(.726,.761,.801),smoothstep(2248.,5064.,d));
 hazeColor=mix(hazeColor,skyfill,upland*(.351+.563*shadow)*(1.-.572*reverse));
 trans*=1.-upland*(.081+.247*shadow)*smoothstep(1108.,4181.,d);
 vec3 c=mix(hazeColor,col,trans);
 float bands=exp(-abs(p.y-153.)*.0075)*(1.-altitude*.81);
 float separation=smoothstep(315.,1530.,d)*bands;
 vec3 mist=mix(vec3(.748,.81,.859),vec3(1.,.825,.672),smoothstep(.08,.91,g));
 c=mix(c,mist,separation*.139);
 // Wisps of low mist linger along the seams between successive
 // ridgelines. The horizon and reflections sample the same world layer.
 if(d>178.&&d<4050.&&p.y>17.&&eye.y<433.){
   float depth=smoothstep(178.,934.,d)*(1.-smoothstep(2880.,4050.,d));
   float layer=0.;
   for(int j=0;j<2;j++){
     vec3 samplePoint=eye+dir*min(d*.89,241.+float(j)*371.);
     vec2 q=samplePoint.xz*vec2(.001963,.002937)+clock*vec2(.00019,-.000225);
     float noise=textureLod(waterTex,q,1.83).b;
     float detail=textureLod(waterTex,q*2.417,2.313).b;
     float plume=147.+float(j)*47.+(noise-.537)*89.+(detail-.5)*24.;
     float v=abs(samplePoint.y-plume);
     layer+=smoothstep(.284,.674,noise*.819+detail*.263)*exp(-.031*v);
   }
   float w=min(.267,depth*layer*.284)*smoothstep(17.,156.,p.y)*(1.-smoothstep(193.,433.,eye.y))*(1.-.767*offshore);
   c=mix(c,mix(vec3(.793,.835,.856),vec3(1.,.822,.674),g),w);
 }
 // Near a tree line the light is mainly blue skylight below the
 // branches, and warm skylight from the opening across the ridge above.
 // Integrate the same low layer along normal and reflected view rays.
 float afternoon=smoothstep(.047,.294,sun.z)*(1.-smoothstep(.357,.601,sun.y));
 float opening=smoothstep(-.28,.978,dot(dir.xz,vec2(-.759,-.651)));
 float lowView=(1.-smoothstep(117.,327.,cloudLevel))*afternoon*opening*(1.-.73*offshore);
 if(lowView>.001&&d>112.&&d<4440.){
    float path=smoothstep(112.,726.,d)*(1.-smoothstep(1013.,4439.,d));
    float canopy=smoothstep(67.,171.,p.y);
    vec2 q=cloudPlane(eye+.67*r);
    float gaps=textureLod(waterTex,q,2.74).b;
    float lace=textureLod(waterTex,q*3.83,3.11).b;
    float bright=smoothstep(.279,.678,.73*gaps+.27*lace);
    float lifting=smoothstep(38.,290.,p.y)*(1.-smoothstep(303.,795.,p.y));
    float band=path*lowView;
    // From behind the trees, the higher shoulder of rock receives
    // more of this bright sky than the sheltered edge of the water.
    vec3 sky=mix(vec3(.518,.672,.828),vec3(1.261,.846,.503),.186+.782*bright);
    vec3 fill=mix(vec3(.271,.331,.391),vec3(.617,.658,.677),canopy);
    float blue=.27+.38*shadow;
    vec3 airlight=mix(sky,fill,blue*(1.-.61*bright));
    float thick=.047+.178*canopy+.062*bright+.073*lifting;
    c=mix(c,airlight,band*thick);
    c*=mix(vec3(1.),vec3(.764,.877,.941),band*canopy*(1.-.589*bright));
 }
 c+=vec3(1.,.718,.411)*reverse*(.012+.089*(1.-trans));
 if(moonlit()&&immersion.y<1.){
    // In reflected moonlight the eye sees very little chroma. Keep
    // the value contrast of red foliage without the copper glints.
    float value=dot(c,vec3(.26,.63,.11));
    c=mix(c,vec3(value)*vec3(.968,.986,1.022),.668*(1.-immersion.y));
 }
 if(d<3750.)return c;
 vec3 horizon=mix(vec3(.697,.768,.839),vec3(1.,.808,.614),pow(g,3.7));
 return mix(c,horizon,smoothstep(3750.,10460.,d));
}
// The cutouts in the lamp shades and in the timber window screens
// attenuate direct emission before it spreads in the air.
vec3 lamplight(vec3 c,vec3 p,float energy){
 vec3 diffuse=haze(c,p);
 if(!moonlit())return diffuse;
 float amount=(1.-smoothstep(82.,1466.,distance(eye,p)))*energy;
 float value=dot(c,vec3(.47,.42,.11));
 vec3 flame=vec3(1.67,.994,.391)*value;
 return mix(diffuse,flame,clamp(amount,0.,1.));
}
// Fold the brightest leaf reflections into the camera's usable range.
// Let warm light pass through thin tissue. A red maple reaches the red
// ceiling well before its other channels, so retain colour separation
// and let the outer leaves pick up more of the open sky.
vec3 leafExposure(vec3 radiance){
 if(atlas.z>0.)return radiance;
 vec3 c=max(vec3(0.),radiance);
 float bright=max(max(c.r,c.g),c.b);
 float density=1.-smoothstep(.09,.507,bright);
 float blush=smoothstep(.028,.476,c.r-c.g);
 float chlorophyll=smoothstep(.021,.193,c.g-c.b);
 float opening=smoothstep(.33,1.106,bright);
 float y=dot(c,vec3(.276,.651,.073));
 vec3 scatter=vec3(1.053,1.032,1.094)*y;
 c=mix(c,scatter,.042+.152*blush+.058*chlorophyll+.077*density);
 c*=mix(vec3(.811,.944,1.063),vec3(.997,1.013,1.002),1.-density);
 c+=vec3(.009,.014,.022)*density;
 c+=vec3(.031,.017,-.003)*chlorophyll*opening;
 vec3 p=max(c-.553,0.);
 return c-p+p*inversesqrt(1.+4.964*p*p);
}
vec3 lightSurface(vec3 p,vec3 n,vec3 albedo,float visibility,float bounce){
 vec3 hemi=mix(vec3(.49,.43,.421),vec3(.525,.60,.69),.5+.5*n.y);
 float direct=max(0.,dot(n,sun));
 vec3 incident=hemi*hemi*bounce+warmSun*warmSun*direct*visibility*2.05;
 return albedo*sqrt(incident);
}
`;
const go=`layout(location=0) in vec3 position;
layout(location=1) in float level;
out vec3 world;
out float depth;
`;
const frag=`in vec3 world;in float depth;out vec4 result;\n`;
const ground=go+`void main(){
 world=position;depth=level-position.y;
 gl_Position=projectPoint(world);
}`;
// Both ground passes borrow the leaf unit for the cliff material.
// Project along the two faces of an inclined fault, preserving the
// vertical scale of erosion even on near-vertical faces. The first
// channel holds diffuse value, the second open mineral vs cavity
// and the third distinguishes warmer veins from cold shaded stone.
const outcrop=`vec3 strata(vec3 q,vec3 n,vec2 warp,vec2 scale){
 vec2 weight=n.xz*n.xz;
 float east=(weight.x+.019)/(weight.x+weight.y+.038);
 vec3 x=texture(botanyTex,vec2(q.z-.123*q.y+.26*q.x,-q.y+.053*q.z)*scale+warp).rgb;
 vec3 z=texture(botanyTex,vec2(q.x+.183*q.y+.174*q.z,-q.y-.087*q.x)*scale-warp.yx).rgb;
 return mix(z,x,east);
}
`;
const terrain=frag+outcrop+`// Three moving outlines follow the ray school across the lit sand.
// The soft margin grows with the separation between fin and seabed.
uniform vec4 finShade[6];
uniform bool standShadow;
// Reconstruct the four neighbouring grid points at full precision.
// Falloff ends within a cell so it stays continuous across quad edges.
float treeShade(vec2 tile){
   vec2 p=(tile+vec2(2048.,1776.))*.5;
   ivec2 start=ivec2(floor(p));
   float cover=0.;
   for(int j=0;j<4;j++){
      ivec2 loc=start+ivec2(j&1,j>>1);
      vec4 block=texelFetch(crownsTex,clamp(loc>>2,ivec2(0),ivec2(511)),0);
      int packedRow=int(round(block[loc.y&3]*255.));
      int root=(packedRow>>(2*(loc.x&3)))&3;
      if(root>0){
         float size=.15+.183*float(root);
         vec2 offset=p-vec2(loc);
         float r=dot(offset,offset)/(size*size);
         cover=max(cover,.627*exp(-8.2*r)+.421*(1.-smoothstep(.0,1.86,r)));
      }
   }
   return min(cover,1.);
}
float sandShade(vec3 p){
 float tint=1.;
 if(finShade[0].w>0.&&abs(p.x-1184.)<39.&&abs(p.z-1657.)<29.){
    vec3 light=shaftLight();
    for(int i=0;i<3;i++){
       vec4 q=finShade[i*2],axis=finShade[i*2+1];
       float high=q.y-p.y;
       vec2 d=(p.xz+light.xz/light.y*high-q.xz)/q.w;
       float x=dot(d,vec2(axis.y,-axis.x))/axis.z;
       float z=dot(d,axis.xy);
       float dist=.477*abs(x)+abs(z+.076*abs(x));
       float soft=.071+.035*max(0.,high)/q.w;
       float cover=1.-smoothstep(.37-soft,.47+soft,dist);
       cover+=.316*(1.-smoothstep(.09,.274+soft,length(vec2(x,z-.292))));
       float strength=smoothstep(.06,.713,high)*(1.-smoothstep(3.1,13.4,high));
       tint*=1.-clamp(cover,0.,1.)*strength*.487;
    }
 }
 return tint;
}
void main(){
 vec2 uv=coords(world);
 vec3 nn=texture(surfaceTex,uv).rgb;
 nn.b=sunMask(uv,nn.b);
 vec2 h=nn.rg*2.-1.;
 vec3 n=normalize(vec3(h.x,sqrt(max(.0001,1.-dot(h,h))),h.y));
 vec3 base=texture(groundTex,uv).rgb;
 // The land program borrows skyTex. This field is aligned with
 // vertices in the 4 m height grid, even on the 8 m fallback.
 vec2 reliefUV=(uv*2048.+.5)/vec2(2049.,1537.);
 vec4 survey=texture(skyTex,reliefUV);
 vec3 relief=survey.rgb;
 float coat=(1.-smoothstep(1118.,1296.,world.z))*smoothstep(-1.19,2.7,world.y);
 float furrow=.783*relief.g+.329*relief.r-.284*relief.b;
 vec3 ds=dFdx(world),dt=dFdy(world);
 vec3 du=cross(dt,n),dv=cross(n,ds);
 float area=dot(du,ds);
 vec3 surfaceSlope=(du*dFdx(furrow)+dv*dFdy(furrow))*sign(area)/max(.0001,abs(area));
 float runoff=smoothstep(.135,.686,relief.b),shelter=1.-smoothstep(.133,.851,relief.r);
 vec2 tile=world.xz;
 float far=atlas.z>0.?275.:length(world-eye);
 vec3 plants=texture(grassTex,tile*.133).rgb;
 vec3 humus=texture(soilTex,tile*.087).rgb;
 vec3 grains=texture(rockTex,tile*.0123).rgb;
 float sand=smoothstep(.035,.129,base.r-base.g);
 float slope=1.-smoothstep(.57,.878,n.y);
 float steep=max(slope,smoothstep(266.,420.,world.y)*.85);
 float dry=smoothstep(.06,.235,base.r-base.g);
 vec3 projection=pow(abs(n),vec3(3.6));
 projection/=max(dot(projection,vec3(1)),.001);
 vec3 st=world*.043;
 vec3 granite=texture(rockTex,st.zy).rgb*projection.x+texture(rockTex,st.xy).rgb*projection.z+texture(rockTex,st.xz).rgb*projection.y;
 vec3 earth=texture(wallTex,vec2(st.x+st.z*.715,st.y*1.5+.1*st.z)).rgb;
 vec2 ruv=vec2(st.x+st.z*.77,st.y+.22*st.x-.23*st.z);
 float minerals=texture(stoneOrmTex,ruv).r;
 float facet=mix(granite.g/.61,earth.r/.49,dry)*minerals;
 float detail=mix(plants.g/.575,humus.r/.415,sand);
 float alpine=steep*smoothstep(105.,320.,world.y)*(1.-dry);
 vec3 smallStone=texture(rockTex,st.zy*3.3).rgb*projection.x+texture(rockTex,st.xy*3.3).rgb*projection.z+texture(rockTex,st.xz*3.3).rgb*projection.y;
 float cracks=texture(wallTex,st.xy*vec2(.7,.37)+st.z*.065).r;
 facet+=(smallStone.r-.59)*.67*alpine;
 base=mix(base,vec3(.49,.463,.412)*(.43+.97*cracks)*(.49+.83*granite.g),alpine*slope*.79);
 float near=1.-smoothstep(34.,1080.,far);
 vec3 albedo=base*(.77+(grains.g-.59)*.55+near*(mix(detail,facet,steep)-.94)*.95);
 albedo*=mix(vec3(.97,1.0,1.04),vec3(1.,.96,.94),dry);
 vec2 micro=mix(texture(grassNormalTex,tile*.133).rg,texture(stoneNormalTex,ruv).rg,steep)-.5;
 vec3 bump=vec3(micro.x,steep*micro.y,micro.y);
 n=normalize(n+(bump-n*dot(n,bump))*mix(1.05,3.,steep)*near);
 if(world.x< -515.&&world.z< -172.&&world.z> -1060.){
   float span=world.z+400.;
   float x=-900.-span*.254+sin(span*.115)*3.903-sin(span*.026)*4.524;
   float edge=abs(world.x-x)+.517*(humus.r-.47)+1.937*(grains.g-.593);
   float road=(1.-smoothstep(1.836,3.767,edge))*smoothstep(-1.,2.,span)*(1.-smoothstep(68.,117.,span));
   float rock=world.y+.262*sin(world.x*.097+world.z*.041)+.196*earth.g;
   float band=.121*sin(rock*2.36)+.067*sin(rock*5.866);
   float bore=1.-smoothstep(.01,.135,abs(fract(rock*.368)-.5));
   albedo*=1.+dry*slope*(band-.148*bore);
   albedo=mix(albedo,vec3(.764,.576,.391)*(.775+.291*grains.g+.291*humus.r),road*.878);
 }
 // On the open coast the last few metres above sea level grade
 // from shell sand to darker tidal sediment. Vary width with the
 // actual hillside. The cliffs, gate foundation and island stay stony.
 if(world.z>558.&&world.z<1060.&&world.y<10.&&world.y>-.78){
   float extent=smoothstep(558.,701.,world.z)*(1.-smoothstep(986.,1060.,world.z));
   float headland=smoothstep(38.,148.,abs(tile.x+120.));
   float cove=.5+.5*sin(tile.x*.029+tile.y*.021+1.773*grains.r);
   float shape=1.78+headland*(1.45+2.384*cove)+2.01*(grains.g-.51)+1.45*(smallStone.g-.5);
   float y=world.y;
   float fill=extent*smoothstep(.849,.974,n.y)*(1.-smoothstep(shape*.444,shape+1.16,y))*smoothstep(-.736,-.056,y);
   float scour=texture(soilTex,tile*.271+grains.gr*.132).r;
   float stain=texture(rockTex,tile*.081+humus.gb*.074).g;
   float grit=texture(soilTex,tile*1.02+stain*.09).g;
   float limit=1.063+.51*(grains.r-.54)+.424*(stain-.539)+.26*(scour-.462);
   float tide=1.-smoothstep(.13,limit,y);
   float rim=1.-smoothstep(.025,.203+.358*stain,abs(y-limit));
   float shell=.627+.242*grains.g+.218*stain+.315*(grit-.42)+.134*scour;
   float tufts=smoothstep(.31,.65,.36*humus.r+.71*grains.g+.424*stain);
   float weedy=smoothstep(1.21,3.614,y)*(.53+.792*smoothstep(.31,.572,base.g));
   fill*=1.-clamp(weedy*(.551+.92*(.83-tufts)),0.,1.);
   float ripples=tile.y*29.15+tile.x*7.14+8.914*grains.r+4.64*stain;
   shell+=.019*sin(ripples)*(1.-smoothstep(.579,2.714,fwidth(ripples)));
   vec3 strand=mix(vec3(.966,.933,.867),vec3(.735,.674,.563),tide);
   strand*=1.-.32*smoothstep(.451,.674,sun.y);
   strand*=shell*(1.-.197*rim*scour);
   albedo=mix(albedo,strand,fill);
   n=normalize(mix(n,vec3(.033*(humus.r-.41),1.,.028*(grit-.46)),fill*.612));
 }
 // Look up the real stands above this part of the valley. The fine
 // map remains responsible for nearby silhouettes. Beyond its edge,
 // the angle of the sun and the rise of the slope determine how far
 // the light travels through each of the three crown heights.
 vec2 twine=texture(soilTex,tile*.0191+grains.rb*.31).bg;
 float forest=0.;
 if(depth<.01&&world.y<524.&&n.y>.314){
    vec2 ground=vec2(uv.x,.5+.5*uv.y);
    float litter=textureLod(crownsTex,ground,.0).a;
    float shade=0.;
    if(far<941.&&atlas.z==0.)shade=treeShade(tile)*(1.-smoothstep(464.,941.,far));
    vec3 q=abs(lightCoord(world));
    float beyond=smoothstep(.74,1.,max(q.x,max(q.y,q.z)));
    vec3 slopeN=normalize(vec3(h.x,sqrt(max(.001,1.-dot(h,h))),h.y));
    float rate=max(.218,dot(slopeN,sun)/max(.41,slopeN.y));
    vec2 axis=sun.xz*vec2(1.,.5)/(4096.*rate);
    vec2 noise=(grains.rg-.51)*vec2(.00163,.000812);
    float crest=standShadow?textureLod(sceneTex,uv+noise*.082,0.).r:0.;
    if(beyond>.001){
       float a=textureLod(crownsTex,ground+axis*4.6+noise,.0).r;
       float b=textureLod(crownsTex,ground+axis*10.8+noise,.0).g;
       float c=textureLod(crownsTex,ground+axis*17.7+noise,.0).b;
       forest=1.-(1.-a)*(1.-b)*(1.-c);
       if(standShadow){
          // Preserve the soft canopy estimate beneath the branch
          // silhouettes, especially across steep breaks in the slope.
          forest=min(1.,forest*.411+crest*(.989-.417*forest));
       }
       forest*=beyond*(.825+.312*(plants.r-.476));
    }
    float coat=litter*smoothstep(.293,.698,slopeN.y);
    float shadow=1.-shade*.57;
    vec3 loam=vec3(.661,.636,.549)*(.163+humus*1.442);
    vec3 herb=vec3(.194,.351,.152)*(.312+1.117*plants.rgb);
    float greenCover=smoothstep(.357,.733,.41*grains.b+.561*plants.r+.439*coat);
    vec3 stain=mix(loam,herb,greenCover)*shadow;
    albedo=mix(albedo,stain,.58*coat);
    albedo*=1.-shade*vec3(.482,.524,.561)-.13*coat;
    // The shadow map removes direct light. Dense tree cover also
    // masks some skylight. Keep the bare strip uphill bright and let
    // soft light bleed around the outer banks of shadow.
    float distanceBand=smoothstep(83.,237.,far);
    float open=distanceBand*(1.-dry)*(1.-steep);
    float crownShade=crest*(.369+.631*beyond);
    float under=clamp(.373*coat+.717*crownShade,0.,1.);
    float tuft=smoothstep(.29,.68,twine.g*.458+humus.b*.377+.327*plants.g+.127*coat-.026);
    float thatch=(.269*(twine.r-.382)+.133*(plants.r-.59)+.361*(tuft-.35));
    vec3 weeds=mix(vec3(1.065,.972,.898),vec3(.839,1.041,.911),tuft);
    vec3 nap=weeds*(1.+thatch)*mix(vec3(1.),vec3(.669,.751,.824),under);
    albedo*=mix(vec3(1.),nap,open);
 }
 // Exposed folds of rock, ochre grass and mats of ground cover on the
 // seaward slopes. The coarse relief atlas ends north of this headland.
 if(world.z>1037.&&world.x>724.&&world.y>.27){
    float cap=smoothstep(1041.,1103.,world.z)*smoothstep(762.,846.,world.x)*smoothstep(.61,5.73,world.y);
    vec2 strandUV=vec2(dot(tile,vec2(.061,-.094)),dot(tile,vec2(.094,.061)));
    vec3 blades=texture(grassTex,strandUV*.79+.167*grains.rg).rgb;
    vec3 grain=texture(rockTex,strandUV*.372+.227*humus.rg).rgb;
    float fold=clamp(.39*(1.-n.y)+.514*slope+.239,0.,1.);
    float shoot=smoothstep(.265,.643,.69*blades.g+.677*plants.g+.693*(grain.b-.512)-.713*fold);
    float face=smoothstep(.393,.918,fold+.79*(minerals-.671)+1.36*(grains.b-.544)+.526*(humus.r-.396));
    vec3 moss=mix(vec3(.408,.364,.223),vec3(.214,.316,.116),shoot);
    vec3 under=mix(moss,vec3(.347,.327,.292)*(.314+1.086*granite.g+.678*(cracks-.5)),face);
    float weave=clamp(.859+.83*(blades.g-.582)+1.153*(plants.r-.548)+1.131*(smallStone.r-.53)+.34*(grain.g-.571),.521,1.443);
    albedo=mix(albedo,under*weave,cap*.735);
    vec3 grit=vec3(grain.g-.53,0.,blades.g-.541);
    n=normalize(n+cap*(grit-n*dot(grit,n))*.987*near);
 }
 float coverLight=mix(.18,1.,occlusion(world,.18));
 float visibility=nn.b*coverLight*(1.-.72*forest);
 // Retain geological grain on remote faces. Large fractures are
 // drawn in the slope's tangent plane so they follow the actual relief.
 if(steep>.05&&far>100.){
   vec2 crease=vec2(.72*world.x+.518*world.z,world.y+.094*world.x-.137*world.z);
   vec2 plates=texture(rockTex,crease*vec2(.0054,.0039)).rg;
   vec3 rugged=texture(stoneNormalTex,crease*vec2(.0124,.0061)+.157*plates).rgb-.5;
   vec3 wash=texture(rockTex,crease*vec2(.0192,.009)+.21*plates).rgb;
   float distanceMask=steep*smoothstep(100.,520.,far);
   n=normalize(n+(rugged-n*dot(rugged,n))*.87*distanceMask);
   albedo*=1.+distanceMask*clamp(.921*(.374*plates.x+.626*wash.r-.611),-.25,.274);
 }
 // Fold planes and eroded seams project along the strike of granite
 // rather than the horizontal ground texture. Raise snow in sheltered
 // fissures, exposing the warm faces below the more reflective caps.
 if(alpine>.001&&far>147.){
   vec2 axis=vec2(.813*world.x+.582*world.z,world.y+.122*world.x-.168*world.z);
   vec3 fold=texture(rockTex,axis*vec2(.00286,.00213)).rgb;
   vec2 bed=axis+vec2(63.,21.)*(fold.rg-.57);
   vec3 rock=texture(wallTex,bed*vec2(.0061,.00233)).rgb;
   vec2 joint=texture(stoneNormalTex,bed*vec2(.00753,.00319)).rg-.5;
   float cracks=smoothstep(.275,.654,rock.r*.663+.521*fold.g-.127);
   float carve=smoothstep(147.,599.,far)*alpine;
   float band=world.y+266.*(fold.g-.542)+153.*(rock.r-.421)-127.*slope;
   float frosted=band+143.*(runoff-.38)+56.*(relief.g-.41)+78.*shelter;
   float snow=smoothstep(512.,754.,frosted)*smoothstep(.096,.711,n.y+.231*runoff+.158*(1.-cracks));
   vec3 granite=mix(vec3(.166,.171,.188),vec3(.527,.485,.426),cracks);
   granite*=.642+.433*fold.g+.29*joint.y;
   granite*=mix(vec3(1.084,1.048,.984),vec3(.494,.578,.681),shelter*(.56+.44*runoff));
   granite=mix(granite,vec3(.107,.179,.126)*(.447+.738*relief.g),.56*runoff*(1.-smoothstep(251.,526.,world.y)));
   vec3 face=vec3(-.582*joint.x,joint.y,.813*joint.x);
   n=normalize(n+(face-n*dot(face,n))*1.32*carve);
   albedo=mix(albedo,mix(granite,vec3(.898,.941,.977),snow),(.611+.26*slope)*carve);
 }
 // Sediment darkens ribs below the little channels. Tilt their
 // shading normals using the gradient in world metres, never a fixed
 // directional shadow baked into the surface.
 // The same vein continues past the edge of each cliff mesh. Leave
 // gravel shores and the level ground below the gardens undisturbed.
 float bank=coat*slope*smoothstep(32.,96.,world.y)*(1.-dry)*smoothstep(-.6,.2,-depth);
 if(bank>.001){
   // A single projected fault tended to continue in a straight line
   // over a convex slope. Bend the primary beds with metric relief,
   // then cross them with shorter joints on another plane.
   float scale=smoothstep(271.,1698.,far);
   vec2 turn=vec2(relief.g-.489,.37*relief.r-.179*relief.b-.198);
   vec2 warp=(grains.gr-.57)*.128+turn*vec2(.091,.117);
   vec3 cleft=strata(world,n,warp,vec2(.0143,.0111));
   vec3 fleck=strata(world,n,(earth.gr-.53)*.046+(cleft.rg-.53)*.041,vec2(.0571,.0422));
   vec2 axis=vec2(world.x*.866-world.z*.51+.451*world.y,-.621*world.x-.5*world.z+world.y);
   vec3 split=texture(botanyTex,axis.yx*vec2(.0156,.0236)+fleck.rg*.069-.053*turn).rgb;
   float tint=smoothstep(.193,.721,.668*cleft.b+.377*fleck.b+.243*(grains.g-.561)+.061*split.b);
   float cavity=1.-smoothstep(.186,.631,.519*cleft.g+.292*split.g+.189*fleck.g);
   float bed=smoothstep(.207,.69,.422*cleft.r+.243*fleck.r+.335*split.r);
   float frost=smoothstep(.595,.85,dot(albedo,vec3(.25,.68,.07)));
   vec3 stone=mix(vec3(.314,.338,.381),vec3(.556,.529,.484),tint);
   stone*=(.672+.433*bed)*(1.023-.39*cavity)*(1.02+.601*(granite.r-.6)+.349*(fleck.g-.434));
   stone*=mix(vec3(1.),vec3(.713,.791,.843),shelter*.619+runoff*.247);
   float lichen=smoothstep(.418,.937,.26*grains.g+.41*relief.g+.23*fleck.g+.502*n.y-.116*cavity);
   stone=mix(stone,vec3(.143,.217,.121)*(.37+.616*bed),lichen*.69*(1.-smoothstep(246.,482.,world.y)));
   albedo=mix(albedo,stone,(.811-.356*scale)*(1.-frost)*bank);
   albedo*=1.+bank*(.186*(bed-.54)-.121*cavity+.178*(fleck.g-.53));
 }
 float ridges=coat*smoothstep(32.,165.,far)*(.103+.897*steep);
 n=normalize(n-surfaceSlope*(5.23*ridges/(1.+length(surfaceSlope)*2.37)));
 albedo*=1.+ridges*(.473*(relief.g-.538)-.182*runoff+.283*(relief.r-.504));
 float meadow=coat*smoothstep(.009,.174,base.g-base.b)*(1.-steep)*(1.-dry);
 vec3 brush=albedo*mix(vec3(1.047,.983,.961),vec3(.592,.793,.677),runoff);
 albedo=mix(albedo,brush,meadow*(.373+.564*smoothstep(21.,172.,far)));
 float occ=mix(.96,1.,coverLight)*(.88+.12*nn.b);
 occ*=1.-(.094+.358*ridges)*shelter*coat;
 // The same smooth distance is baked under the eight lowland walks.
 // The centre is trodden smooth and sun-bleached. Loose stones settle
 // into the low edges where the grass starts to grow through.
 float track=clamp((1.-survey.a)*1.279,0.,1.);
 if(track>.022&&world.y>6.){
    float range=smoothstep(96.,512.,far);
    vec2 oat=texture(soilTex,tile*.631+.132*grains.gb).rg;
    vec3 chips=texture(rockTex,tile*.412+.088*humus.rg).rgb;
    float aggregate=.41*(oat.r-.448)+.443*(chips.g-.581)+.387*(humus.g-.431);
    float grain=(grains.r-.582)*.27+.437*(oat.g-.36)+.273*(twine.r-.371);
    float stipple=clamp(.572+aggregate*2.73+.47*(plants.g-.533),0.,1.);
    float worn=texture(soilTex,tile*.049+.041*grains.rb).b;
    float wear=clamp(.636*(worn-.441)+.78*(grains.g-.631)+.371*(twine.r-.462),-.57,.59);
    float along=track+(grain*.334+aggregate*.322+wear*.218)*(1.-.644*range);
    float blur=range*.096;
    float gravel=smoothstep(.471-blur,.872+blur,along+.069*range);
    float seam=(1.-smoothstep(.028,.138,abs(track-.685-.034*wear)));
    float border=seam*(1.-range)*smoothstep(.335,.613,stipple);
    float core=smoothstep(.731,.97,along);
    float wetline=smoothstep(.469-blur,.616,along)*(1.-smoothstep(.628,.718+blur,along));
    float verge=smoothstep(.213,.556,along)*(1.-smoothstep(.587,.748,along));
    vec3 turf=mix(vec3(.271,.276,.149),vec3(.479,.481,.216),stipple);
    vec3 grit=mix(vec3(.582,.489,.367),vec3(.886,.825,.691),stipple);
    vec3 dust=vec3(.846,.751,.593)*(1.+.677*aggregate+.357*grain);
    vec3 mineral=mix(grit,dust,.407+.448*core);
    mineral*=.748+.131*core+.175*range+.061*(1.-coverLight)+.072*wear;
    mineral+=vec3(.178,.172,.168)*border;
    mineral*=1.-.068*wetline;
    mineral*=1.-.24*forest;
    float strip=smoothstep(.17,.412,along)*(1.-smoothstep(.785,.951,slope));
    vec3 margin=mix(albedo,turf,.306*verge);
    margin*=1.-.039*wetline;
    albedo=mix(albedo,mix(margin,mineral,gravel),strip*(.818+.174*range));
    vec3 bed=normalize(vec3(h.x,sqrt(max(.002,1.-dot(h,h))),h.y));
    bed.xz+=vec2(oat.r-.423,chips.g-.573)*(.631-.393*core)*(1.-range);
    n=normalize(mix(n,bed,.731*gravel*strip));
 }
 vec3 col=lightSurface(world,n,albedo,visibility,occ)*1.12;
 float wet=smoothstep(-1.05,-.03,depth);
 col*=1.-.295*wet;
 col+=vec3(.052,.079,.083)*wet;
 if(depth>.06&&(atlas.z==0.||world.y>35.)){
    vec2 floorUV=world.xz*.379+grains.r*.066;
    vec3 matte=texture(soilTex,floorUV).rgb;
    vec3 sand=vec3(1.011,.965,.868)*(.551+.981*matte.g);
    float band=tile.x*.446-tile.y*.666;
    float phase=11.42*band+8.16*smallStone.g+3.*matte.r+6.1*grains.r+1.793*sin(world.x*.781+world.z*.314);
    float ripple=sin(phase)*(1.-smoothstep(.31,2.69,fwidth(phase)));
    sand*=.892+.068*ripple+.216*(granite.g-.37);
    vec3 gravel=vec3(.621,.596,.478)*(.386+humus.g+.593*grains.g);
    vec3 bed=mix(sand,gravel,smoothstep(.11,.73,slope+depth*.0016+immersion.w*.541));
    // Deposits accumulate behind the rocky shelves. At depth use the
    // real terrain grain to break up pale sand even in a high aerial view.
    if(world.y>35.&&immersion.y<.01){
       float seams=texture(soilTex,tile*.0086+grains.gr*.144).r;
       float mineral=smoothstep(.274,.686,.38*grains.g+.619*seams+.211*earth.r);
       float grit=smoothstep(.114,.747,granite.b+.127*earth.g);
       vec3 slate=gravel*vec3(.704,.791,.656)*(.581+.684*grit);
       bed=mix(bed,slate,.244+.693*mineral);
       bed*=.836+.374*texture(soilTex,tile*.041+.062*earth.rb).g;
    }
    // Low, irregular scarps anchor patches of denser sea grass. Vary
    // the spacing and angle of the ripple trains instead of repeating
    // parallel stripes across the entire continental shelf.
    if(immersion.y>0.&&immersion.w<.5&&world.y<-.17&&world.y>-68.){
       vec2 shore=world.xz;
       vec2 meander=texture(soilTex,shore*.0167).rg-.46;
       vec3 salt=texture(rockTex,shore*.0691+meander*.141).rgb;
       float flecks=texture(soilTex,shore*.61+salt.gb*.085).g;
       float scar=smoothstep(.267,.69,salt.g*.6+grains.g*.29+humus.g*.31+meander.x*.21);
       float drift=smoothstep(-.017,.26,meander.g+.182*(grains.r-.3));
       float breakage=sin(dot(shore,vec2(1.226,1.007))+6.817*meander.r);
       float grain=clamp((flecks-.382)*.55,-.173,.166);
       float crest=sin(phase+13.*meander.r+5.27*breakage);
       float turn=1.-smoothstep(.21,2.57,fwidth(phase));
       vec3 sediment=vec3(.949,.903,.765)*(.677+grain+.081*crest*turn+.314*granite.g);
       vec3 chalk=mix(bed,sediment,.273+.563*scar);
       vec3 shell=vec3(.572,.616,.493)*(.776+flecks*.69+grain);
       vec3 worn=mix(chalk,shell,drift*scar*.671);
       worn*=1.-.146*scar+.038*turn*breakage;
       float shadow=sandShade(world);
       vec3 bedTone=mix(vec3(.967,.979,1.),vec3(1.074,1.014,.896),clamp(scar+.17,0.,1.));
       bed=mix(bed,worn*bedTone*shadow,immersion.y*(1.-smoothstep(41.,68.,-world.y)));
    }
    bed*=.44+.56*max(n.y,0.);
    col=mix(col,bed*(.701+.391*coverLight),smoothstep(.06,.856,depth));
 }
 result=vec4(haze(col,world),1.);
}
`;
const ridge=go+`out vec3 ridgeFace;
void main(){
 vec2 xz=(vec2(mod(level,4096.),floor(level/4096.))-2048.)/2047.;
 ridgeFace=normalize(vec3(xz.x,max(.00001,1.-abs(xz.x)-abs(xz.y)),xz.y));
 world=position;depth=0.;
 gl_Position=projectPoint(world);
}`;
const distant=frag+outcrop+`in vec3 ridgeFace;
void main(){
 vec3 q=world;
 float ext=max(abs(q.x)-2048.,abs(q.z-272.)-2048.);
 vec2 v=q.xz*vec2(.00063,.00071);
 vec3 rough=texture(rockTex,v*11.).rgb;
 vec3 noise=texture(waterTex,v*.61).rgb;
 vec3 normal=normalize(cross(dFdx(q),dFdy(q)));
 normal=normal.y<0.?-normal:normal;
 normal=normalize(mix(normal,normalize(ridgeFace),.884));
 float slope=1.-normal.y;
 vec3 wall=texture(wallTex,vec2(q.x+.74*q.z,q.y+.45*q.x)*.00314).rgb;
 vec3 glint=texture(stoneNormalTex,vec2(q.x+.63*q.z,q.y)*vec2(.0016,.00073)).rgb;
 float firn=rough.g*.381+wall.r*.561+noise.b*.321+.284*(glint.r-.5);
 normal=normalize(normal+.819*(glint-.5)*smoothstep(.151,.763,slope));
 vec3 ledge=strata(q,normal,(noise.gb-.49)*.263,vec2(.00293,.001556));
 vec3 fissure=strata(q,normal,(rough.rg-.51)*.031+(ledge.rg-.46)*.043,vec2(.01034,.00487));
 float fracture=1.-smoothstep(.176,.761,min(ledge.g,fissure.g+.053));
 float seam=.49*ledge.r+.25*fissure.b+.26*rough.g;
 float bed=smoothstep(.244,.682,seam);
 float ice=smoothstep(621.,923.,q.y+453.*(firn-.64)+343.*(ledge.r-.487)-slope*504.);
 ice*=smoothstep(.187,.79,normal.y+.227*(bed-.5)+.28*(1.-fracture));
 float stratum=.079*sin(.061*q.y-.018*q.x+.53*noise.r);
 vec3 rock=vec3(.354,.366,.422)*(.27+wall.r*1.073+rough.g*.202+stratum);
 rock*=max(.21,.827+.648*bed-.474*fracture+.137*(fissure.g-.56));
 rock=mix(rock,rock*vec3(1.267,1.11,.945),smoothstep(.35,.776,ledge.b));
 vec3 alpine=mix(vec3(.139,.258,.202),rock,smoothstep(117.,466.,q.y+136.*(noise.b-.5)+slope*437.));
 vec3 albedo=mix(alpine,vec3(.938,.943,.975),ice);
 vec3 closeTerrain=texture(groundTex,1.-abs(mod(coords(q),2.)-1.)).rgb;
 albedo=mix(closeTerrain,albedo,smoothstep(.0,46.,ext));
 float light=clamp(.65+dot(normal,sun)*.525, .23,1.27);
 vec3 ambient=vec3(.552,.661,.808);
 vec3 dir=warmSun*max(.0,dot(normal,sun));
 vec3 col=albedo*(.53+rough.g*.794)*sqrt(ambient*ambient*.81+dir*dir*1.56)*(.61+.413*light);
 if(q.y<.012&&(q.z>309.||q.x>2048.))discard;
 // Let the back of the coastal ridge fall into shade. A bank of
 // salt mist is thickest just under the crest of each headland.
 float coast=smoothstep(183.,821.,-q.x)*smoothstep(-534.,1837.,q.z);
 float ridges=smoothstep(30.,673.,ext);
 float cut=smoothstep(26.,231.,q.y);
 vec3 hill=mix(col*vec3(.73,.832,.821),vec3(.225,.298,.386),.233);
 float span=length(q-eye);
 float air=smoothstep(2017.,5450.,span);
 float shelf=coast*ridges*cut*(1.-.626*air);
 hill=mix(hill,vec3(.516,.552,.635),.089+.43*air);
 // Downwind slopes have a cool fill with brighter, milky highlights
 // on the snowfields and along the shoulders that face the sky.
 vec3 ambientLand=mix(col,vec3(.365,.473,.612),.128*ridges);
 ambientLand+=ridges*ice*vec3(.187,.193,.189);
 ambientLand+=ridges*bed*vec3(.073,.091,.104)*(1.-fracture);
 hill+=ridges*ice*vec3(.193,.204,.219);
 vec3 distant=haze(ambientLand,q);
 vec3 rim=mix(hill,distant,.312+.229*air);
 // Low coastal mist separates the shaded spurs from the water
 // and scatters more light at the foot of the distant cliffs.
 float eastBank=smoothstep(2048.,2204.,q.x)*smoothstep(-617.,430.,q.z);
 float lowCloud=1.-smoothstep(2.,92.,q.y-.8*stratum+13.6*(noise.g-.47));
 vec3 headland=mix(distant,vec3(.668,.727,.772),.047+.231*air+.126*lowCloud);
 headland+=vec3(.009,.014,.013)*(.529+1.71*(ledge.g-.52));
 result=vec4(mix(mix(distant,rim,shelf),headland,eastBank),1.);
}
`;
const water=go+`layout(location=2) in float localGrid;
layout(location=3) in vec3 waveA;
layout(location=4) in vec3 waveB;
layout(location=5) in vec3 waveC;
flat out float fine;
out vec3 trickle;
float weightedWave(vec3 p){
 if(p.z==0.)return 0.;
 return p.z>0.?p.z*seaLift(p.xy):-p.z*lakeLift(p.xy);
}
void main(){
 fine=localGrid;
 trickle=vec3(0.);
 world=vec3(position.x,level,position.z);depth=level-position.y;
 if(localGrid>.5){
    float swell=weightedWave(waveA)+weightedWave(waveB)+weightedWave(waveC);
    float wet=waveMask(world.xz);
    vec4 rings=patter(world.xz)*wet;
    trickle=rings.yzw;
    float lift=swell+wet*entryWave(length(entryOffset(world.xz))).x+rings.x;
    world.y+=lift;depth+=lift;
    gl_Position=projectPoint(world);
    return;
 }
 if(level<.031&&position.z>630.&&atlas.z==0.){
   vec2 p=position.xz;
   float tide=seaLift(p);
   float edge=max(abs(p.x),p.y-272.);
   float swell=tide*smoothstep(.05,4.2,depth)*(1.-smoothstep(1560.,2048.,edge));
   world.y+=swell;depth+=swell;
 }
 if(atlas.z==0.&&level>36.&&depth>.24){
   float d=poolDistance(world.xz,level);
   float pool=(1.-smoothstep(.03,.93,d))*poolLimit(world.xz,level);
   float swell=pool*lakeLift(world.xz)*smoothstep(.31,3.34,depth);
   world.y+=swell;depth+=swell;
 }
 gl_Position=projectPoint(world);
}`;
const lake=frag+`flat in float fine;
in vec3 trickle;
uniform bool waterOnly;
uniform sampler2D currentTex,mirrorDepth;
uniform vec4 priorRayX,priorRayY,priorRayZ;
uniform vec3 priorVertical;
uniform vec2 priorLens;
uniform float planeInverse;
// For short moves the last planar reflection is a colour and depth
// camera. Trace this frame's wave normal in that camera, reprojecting
// both rotation and parallax. The oblique projection in projectPoint
// stores .24 * (signed height + clip bias) / camera-space depth.
vec2 mirrorPoint(vec3 direction){
   vec3 d=vec3(dot(priorRayX.xyz,direction),dot(priorRayY.xyz,direction),dot(priorRayZ.xyz,direction));
   vec2 angular=d.xy/max(.001,d.z);
   vec2 stepUV=vec2(priorRayX.w,priorRayY.w)-priorRayZ.w*angular;
   vec2 ray=angular;
   for(int i=0;i<2;i++){
      vec2 uv=.5+.5*ray/priorLens;
      float depth=textureLod(mirrorDepth,uv,0.).r;
      float zInv=(priorVertical.z+dot(priorVertical.xy,ray)-depth/.24)*planeInverse;
      ray=angular+stepUV*max(.0,zInv);
   }
   return .5+.5*ray/priorLens;
}
// Shore and elevation in world units keep the light field attached to
// each basin as the camera changes. Ignore the spillways and the sea.
float basin(vec3 point){
   float level=poolDistance(point.xz,point.y);
   float extent=poolLimit(point.xz,point.y);
   return (1.-smoothstep(.17,1.28,level))*extent;
}
${EV.world.wind}// Refract into a bed sampled from the opaque pass. Separate extinction
// channels prevent sunlit shelves and deep water taking the same colour.
vec3 bodyOfWater(vec3 bed,float distanceUnder,float floorDepth,float light,vec2 at){
   float vein=texture(waterTex,at*.00186+.043*texture(waterTex,at*.00571).rg).b;
   float strata=texture(soilTex,at*.0067+.117*vein).g;
   float mottling=texture(rockTex,at*.0174+.071*strata).g;
   float shoal=1.-smoothstep(2.6,15.,floorDepth+5.8*(vein-.5));
   float longRay=min(distanceUnder,floorDepth*2.616+.634);
   float path=min(distanceUnder,mix(longRay,floorDepth,.187)*(.545+.587*strata+.279*vein));
   vec3 mineral=mix(vec3(.006,.048,.141),vec3(.019,.241,.327),.174+.834*vein);
   vec3 shallow=mix(vec3(.052,.239,.303),vec3(.067,.41,.438),strata);
   vec3 volume=mix(mineral,shallow,shoal)*(.531+.597*light);
   vec3 absorb=exp(-path*vec3(.19,.132,.085));
   vec3 gravel=bed*vec3(.981,.978,.941)*(.492+.641*mottling+.143*strata);
   gravel*=.691+.298*light;
   return gravel*absorb+volume*(1.-absorb);
}
vec3 glacial(vec3 color,vec2 p,float d,float light,float salt,float basin){
   // Mineral suspended in moving, shallow water and sandbars read
   // differently from an enclosed glacial lake or the deep coastal shelf.
   vec3 fold=texture(waterTex,p*.00273).rgb;
   float channel=texture(waterTex,p*.01147+fold.rg*.213).b;
   float shelf=texture(soilTex,p*.00462+fold.gb*.341).r;
   float streak=.53*channel+.277*shelf+.32*fold.b-.075;
   float deep=smoothstep(1.4,14.+19.*salt,d+8.*(streak-.5));
   vec3 blue=mix(vec3(.028,.352,.433),vec3(.019,.119,.211),deep);
   vec3 river=mix(vec3(.093,.478,.522),vec3(.037,.278,.379),smoothstep(.1,7.1,d));
   blue=mix(blue,river,(1.-salt)*(1.-basin));
   float cloud=smoothstep(.22,.78,streak);
   float reef=smoothstep(.346,.738,channel+.416*fold.b-.114)*(1.-deep);
   blue+=vec3(.021,.101,.135)*(cloud-.52);
   blue+=.117*salt*reef*vec3(.079,.794,.73);
   // Submerged sand fingers catch more sky than the old riverbed.
   // The breakup stays registered to the coast when the camera orbits.
   float reefEdge=smoothstep(.304,.711,.34*shelf+.224*channel+.573*fold.g);
   float banks=1.-smoothstep(2.711,18.174,d+9.764*(.533-streak));
   // Wind breaks over the shelf. The calmer channels between sand
   // fingers darken before the drop to open water.
   float cut=smoothstep(.298,.74,streak+.66*fold.g-.289*channel);
   float shoal=clamp(.071+1.097*reefEdge-.411*cut,0.,1.);
   blue+=salt*banks*mix(vec3(-.011,-.093,-.112),vec3(.211,.234,.252),shoal);
   // From above the coast, pick out pale submerged shoals and pockets
   // of darker rock. Warp in the plane of the bed, never screen space.
   // A longer optical path through the water hides this in the channel.
   float daylight=moonlit()?0.:smoothstep(.148,.313,sun.y);
   if(salt>.001&&d<48.&&daylight>.0){
      vec2 crossShore=mat2(.928,.373,-.373,.928)*p;
      vec2 uv=crossShore*vec2(.00781,.0137);
      vec2 seam=texture(waterTex,uv*.523+fold.rg*.174).rg-.5;
      vec3 ledge=texture(rockTex,uv+seam*.273).rgb;
      float grain=texture(soilTex,uv*2.84+.733*seam+.241*ledge.rg).g;
      float ridge=.32*ledge.g+.281*channel+.147*grain+.139*fold.b+.189*shelf;
      float hollow=smoothstep(.424,.607,ridge);
      float chalk=smoothstep(.341,.574,.411*grain+.22*ledge.b+.379*shelf);
      float column=d+12.*(streak-.51)+9.6*(ridge-.51);
      float thin=1.-smoothstep(5.,30.,column);
      float reach=1.-smoothstep(17.,47.,d);
      float bar=thin*(.888+.472*chalk-.756*hollow);
      vec3 mineral=mix(vec3(.009,.175,.263),vec3(.053,.538,.561),bar);
      mineral+=vec3(.132,.093,.065)*thin*chalk*(1.-hollow);
      mineral*=.672+.423*light;
      blue=mix(blue,mineral,daylight*salt*reach*.821);
   }
   blue*=.677+.397*light;
   float opacity=mix(.643,.376,basin)*smoothstep(.07,1.94,d);
   opacity=mix(opacity,.858*smoothstep(.076,1.626,d),salt*daylight);
   return mix(color*vec3(.749,.912,1.026),blue,opacity);
}
vec3 brokenLight(vec3 c,vec3 v,vec4 field,float light,float span,float depth,vec2 at){
   // Split a broad reflection of sky into shifting bright slivers.
   float facet=field.b;
   float exposure=smoothstep(.08,.917,light);
   vec3 pole=reflect(v,normalize(vec3(field.r,1.,field.g)));
   float direct=max(0.,dot(pole,sun));
   float skyLight=smoothstep(-.37,1.,direct);
   float skyglow=smoothstep(-.11,.73,pole.y);
   float bending=.32+.47*skyLight+.386*skyglow;
   float gust=smoothstep(.459,.774,field.a);
   float silver=facet*facet*(.314+.637*exposure)*(.04+1.07*gust);
   float dust=pow(direct,19.);
   float sweep=pow(direct,137.);
   vec3 skyTint=mix(vec3(.536,.767,.88),vec3(1.,.906,.711),.243+skyLight*.551);
   float tau=smoothstep(.15,3.1,depth);
   vec3 streak=skyTint*silver*bending*(.33+.223*span+1.28*dust);
   streak+=vec3(1.,.814,.533)*(.067*dust+.387*sweep)*exposure;
   float chop=field.g*1.271+field.r*.634;
   vec3 attenuation=vec3(.153,.286,.448)*chop*(1.16+skyLight);
   return c*(.943+.079*field.a)+tau*(attenuation+streak);
}
float distanceAt(vec2 uv){
 return viewDepth(textureLod(depthTex,uv,0.).r);
}
// Sample only points physically on the air side. A refracted lookup
// offset can otherwise reach a foreground fish on the opaque buffer
// and duplicate its silhouette inside a patch of distant sky.
vec3 viewThroughWater(vec2 uv,vec3 direction,float surface){
 vec2 p=clamp(uv,.001,.999);
 vec2 q=(p*2.-1.)*lens;
 float h=eye.y+distanceAt(p)*(front.y+q.x*right.y+q.y*up.y);
 float air=smoothstep(.01,.193,h-surface);
 return mix(sky(direction),textureLod(sceneTex,p,0.).rgb,air);
}
vec2 screen(vec3 d){return .5+.5*d.xy/(d.z*lens);}
vec3 cameraVector(vec3 d){return vec3(dot(d,right),dot(d,up),dot(d,front));}
// March reflected light through the depth captured before drawing water.
// Recheck the first crossing to recover thin silhouettes such as the torii.
vec4 reflectedScene(vec3 origin,vec3 direction,float roughness){
 vec3 stepDir=cameraVector(direction);
 float stride=clamp(origin.z*.011,1.18,6.7);
 float last=0.;
 int steps=economy?14:25;
 for(int i=1;i<=25;i++){
   if(i>steps)break;
   float k=float(i)*(economy?1.78:1.);
   float t=stride*(k+.312*k*k);
   vec3 trial=origin+t*stepDir;
   if(trial.z<=1.)break;
   vec2 st=screen(trial);
   if(any(greaterThan(abs(st-.5),vec2(.499))))break;
   float dz=trial.z-distanceAt(st);
   if(dz>=.03){
     float a=last,b=t;
     for(int j=0;j<5;j++){
       float mid=(a+b)*.5;
       vec3 q=origin+stepDir*mid;
       if(q.z>distanceAt(screen(q)))b=mid;
       else a=mid;
     }
     vec3 hit=origin+stepDir*b;
     st=screen(hit);
     float depth=distanceAt(st);
     float error=abs(hit.z-depth);
     float trust=1.-smoothstep(2.+b*.039,6.+b*.162,error);
     // Steep little wave faces can direct the reflected ray into the
     // bottom. The bed and fish belong to the refracted view only.
     vec2 offsetRay=(st*2.-1.)*lens;
     float other=eye.y+depth*(front.y+offsetRay.x*right.y+offsetRay.y*up.y);
     trust*=smoothstep(-.083,.139,other-world.y);
     trust*=1.-smoothstep(.412,.50,max(abs(st.x-.5),abs(st.y-.5)));
     trust*=smoothstep(.25,2.4,b);
     vec2 offset=vec2(1.62,.53)*roughness/resolution;
     vec3 color=textureLod(sceneTex,st,0.).rgb;
     if(!economy)color=.54*color+.23*textureLod(sceneTex,st-offset,0.).rgb+.23*textureLod(sceneTex,st+offset,0.).rgb;
     return vec4(color,trust);
   }
   last=t;
 }
 return vec4(0.);
}
void main(){
 if(depth<.002)discard;
 if(entryExtent>0.){
    float d=length(world.xz-entryPoint.xz);
    if(fine>.5?d>entryExtent:d<entryExtent-.094)discard;
 }
 if(abs(world.z-392.)<65.&&world.x> -1168.&&world.x< -1098.&&world.y>56.08)discard;
 if(abs(world.x-1104.)<37.&&world.z> -184.&&world.z< -139.&&world.y>64.08)discard;
 if(abs(world.x-304.)<39.&&world.z> -1416.&&world.z< -1346.&&world.y>300.16)discard;
 if(abs(world.x-250.)<76.&&world.z> -900.&&world.z< -848.&&world.y>118.12)discard;
 if(atlas.z>0.){
   vec3 bed=texture(sceneTex,gl_FragCoord.xy/resolution).rgb;
   float surf=sunMask(coords(world),texture(surfaceTex,coords(world)).b);
   float inland=basin(world);
   if(waterOnly){
      float shade=surf*mix(.28,1.,occlusion(world,.12));
      float wet=smoothstep(.118,.881,depth)*smoothstep(.16,2.,world.y);
      // The atlas reads elevation from the same visible fragment.
      // Premultiply by coverage to retain it across banks and mipmaps.
      float cover=wet*(.481+.519*inland);
      float light=min(1.,.4+.63*shade)*(.387+.613*smoothstep(.01,.247,ceil(depth*2.)/64.));
      result=vec4(cover*world.y/637.5,light,cover,1.);
      if(wet<=.0)result=vec4(0.);
      return;
   }
   float mask=1.-smoothstep(.2,1.,world.y);
   float f=texture(waterTex,world.xz*.015).b;
   vec3 c=mix(vec3(.295,.655,.578),vec3(.083,.354,.422),smoothstep(.1,16.,depth));
   c=mix(c,vec3(.035,.156,.198),smoothstep(15.,128.,depth));
   c+=mask*vec3(.33,.252,.198)*(1.-smoothstep(.3,2.6,depth))*(.74+f);
   c*=.75+f*.14+.22*surf;
   c*=.8+.2*occlusion(world,.17);
   if(inland>.0){
      float sunlit=surf*mix(.32,1.,occlusion(world,.104));
      vec3 through=bodyOfWater(bed,depth*1.18,depth,sunlit,world.xz);
      // The plate serves both reduced motion and live mode. Keep a
      // soft sky reflection on it, without the moving specular lobes.
      vec3 clouds=vec3(.581,.771,.86)*(.846+.413*texture(waterTex,world.xz*.0015).b);
      vec4 wind=breeze(world.xz,1.623);
      vec3 film=mix(through,clouds,.128+.129*wind.g);
      film+=vec3(.482,.603,.723)*wind.b*wind.b*.22*sunlit;
      c=mix(c,film,inland);
   }
   c=glacial(c,world.xz,depth,surf,mask,inland);
   result=vec4(mix(bed,c,smoothstep(.02,1.02,depth)),1.);
   return;
 }
 vec3 origin=cameraVector(world-eye);
 vec3 dir=normalize(world-eye);
 float dist=length(eye-world);
 float sea=1.-smoothstep(.38,2.6,world.y);
 float fresh=1.-sea;
 float lake=(1.-smoothstep(.16,2.,abs(world.y-64.)))*smoothstep(420.,585.,world.x);
 lake=max(lake,1.-smoothstep(.03,1.22,abs(world.y-300.)));
 lake=max(lake,1.-smoothstep(.03,1.18,abs(world.y-606.)));
 float garden=1.-smoothstep(24.,26.,length(world.xz-vec2(0,-70)));
 float courtyard=(abs(world.x+790.)<14.&&world.z<53.&&world.z>-115.)?1.:0.;
 lake=max(max(lake,garden),courtyard);
 float river=fresh*(1.-lake);
 vec2 down=(textureLod(currentTex,(world.xz+vec2(1536.,1776.))/vec2(2816.,2880.),0.).rg*255.-128.)/127.;
 float gradient=length(down);
 float rapids=smoothstep(.09,.33,gradient)*river;
 // The little tributary above Mirror Lake cuts across several changes
 // in grade. Filter energy downstream and across the banks. Keep the
 // terrain water height and the current used by swimmers unchanged.
 float fork=river*smoothstep(897.,996.,world.x)*smoothstep(172.,183.,world.y)*(1.-smoothstep(249.,260.,world.y));
 float strands=0.;
 if(fork>.0){
    vec2 at=world.xz+vec2(1536.,1776.);
    vec3 bars=textureLod(waterTex,world.xz*vec2(.023,.0117)+.00094*clock,.54).rgb;
    vec2 offset=vec2(2.66*(bars.r-.5),18.*(bars.b-.47)+3.78*(bars.g-.5));
    vec2 spacing=vec2(2816.,2880.);
    vec2 a=textureLod(currentTex,(at+offset-vec2(.82,11.7))/spacing,0.).rg;
    vec2 b=textureLod(currentTex,(at+offset+vec2(.82,12.7))/spacing,0.).rg;
    vec2 c=textureLod(currentTex,(at+offset)/spacing,0.).rg;
    vec2 blend=((a+b+2.*c)*63.75-128.)/127.;
    strands=smoothstep(.333,.727,.37*bars.g+.63*bars.b);
    rapids=mix(rapids,smoothstep(.068,.475,length(blend)*(.78+.37*strands)),fork);
 }
 float t=clock;
 vec2 uv=world.xz;
 vec2 stretch=(uv-vec2(-40.,448.))/vec2(320.,160.);
 float reach=river*smoothstep(43.,102.,world.x)*(1.-smoothstep(220.,268.,world.x))
     *smoothstep(464.,481.,world.z)*(1.-smoothstep(546.,560.,world.z));
 vec4 rockFlow=vec4(.5,0.,0.,0.);
 float apron=river*smoothstep(-40.,-18.,uv.x)*(1.-smoothstep(23.,95.,uv.x))
      *smoothstep(448.,482.,uv.y)*(1.-smoothstep(586.,608.,uv.y));
 if(reach+apron>0.)rockFlow=texture(wallTex,stretch);
 vec3 stones=rockFlow.rgb;
 float wake=stones.b*max(reach,.891*apron);
 vec2 vel=vec2(.042,-.138)-river*vec2(.03,.028);
 vel=mix(vel,-down/max(.02,gradient)*(.23+.42*rapids),smoothstep(.022,.095,gradient)*river);
 // The local direction is tangent to the bend and deflects around
 // exposed rock. Positive eastward texture drift flows west in the world.
 vec2 chute=normalize(vec2(.974,-.221+.46*(.5-stones.r)*wake));
 vel=mix(vel,chute*(.111+.146*wake),reach);
 mat2 rot=mat2(.68,-.733,.733,.68);
 // Alternate two current maps so particles follow bends without stretch.
 float current=fract(t*.25);
 vec3 longWave=mix(texture(waterTex,uv*.0115+vel*(current*.392)).rgb,
   texture(waterTex,uv*.0115+vel*((fract(current+.5)-.5)*.392)).rgb,abs(current*2.-1.));
 vec3 shortWave=mix(texture(waterTex,uv*.075+vel*(current*1.0)+.036*longWave.xy).rgb,
   texture(waterTex,uv*.075+vel*((fract(current+.5)-.5)*1.0)+.036*longWave.xy).rgb,abs(current*2.-1.));
 vec3 crossWave=texture(waterTex,rot*uv*.153+vec2(-.033,-.058)*t-.042*longWave.yx).rgb;
 vec2 slope=(longWave.xy-.5)*.073+(shortWave.xy-.5)*.057+(rot*(crossWave.xy-.5))*.061;
 slope*=mix(1.,.26,smoothstep(80.,690.,dist))*(.827+sea*.5-lake*.48);
 float mirrorLake=lake*(1.-smoothstep(.374,1.612,abs(world.y-64.)));
 if(mirrorLake>.01){
   float wind=texture(waterTex,uv*.0041+clock*.00074).b;
   float contour=texture(waterTex,vec2(uv.x*.145-uv.y*.042,uv.y*.011)+t*vec2(.035,.014)).r;
   slope*=1.276+.741*wind;
   slope.x+=.029*(contour-.5)*wind;
   slope.y+=.0064*sin(uv.x*1.736+longWave.b*21.14+clock*1.249);
 }
 // Gradients of crossing wave trains. Small capillary ripples follow
 // the wind along the long faces and attenuate with pixel footprint.
 if(sea>.1){
   float air=texture(waterTex,uv*.00323+vec2(-.002,.009)*t).b;
   float A=dot(uv,vec2(.056,.121))+clock*1.148+2.317*air;
   float B=dot(uv,vec2(-.067,.213))+clock*1.511+1.276*air;
   float C=dot(uv,vec2(.264,.151))+clock*1.708+3.941*longWave.g;
   vec2 swell=-vec2(.0085,.01827)*cos(A)-vec2(-.0062,.01959)*cos(B)+vec2(.01795,.01027)*sin(C);
   float crest=sin(A)+.626*sin(B)+.367*cos(C);
   vec2 wind=vec2(dot(uv,vec2(.552,-.746)),dot(uv,vec2(.746,.552)));
   vec3 line=texture(waterTex,wind*vec2(.00863,.0491)+vec2(.0062,.114)*t+.036*longWave.xy).rgb;
   vec3 ripple=texture(waterTex,wind*vec2(.0487,.2149)+vec2(.026,.078)*t-.034*shortWave.xy).rgb;
   vec2 capillary=mat2(.598,-.802,.802,.598)*((line.rg-.5)*vec2(.026,.147)+(ripple.rg-.5)*vec2(.041,.092));
   float rough=1.-smoothstep(206.,1366.,dist);
   vec2 chop=capillary*(.886+.156*crest)*rough;
   float windStrength=.71+.63*texture(waterTex,uv*.00137+vec2(-.004,.001)*t).b;
   float finalWind=(1.-smoothstep(133.,911.,dist)*.883)*windStrength;
   slope+=sea*(chop+swell*.962)*finalWind;
 }
 // Keep a fixed flow coordinate at the scale of the bend. Deflect
 // within one wake, without multiplying a change of angle by the
 // absolute world position (visible as streaks at the lips of rocks).
 vec2 alongBend=vec2(.979,-.202);
 vec2 eddy=vec2(dot(world.xz,alongBend),dot(world.xz,vec2(-alongBend.y,alongBend.x)));
 eddy+=vec2(.324*stones.g+.386*shortWave.b,1.176*(stones.r-.5)*wake+.193*crossWave.g);
 vec3 curl=vec3(.5);
 if(reach>.002){
    vec2 uv0=eddy*vec2(.157,.363)+vec2(.216*t,0.);
    vec3 p=texture(waterTex,uv0+.092*crossWave.xy).rgb;
    vec3 q=texture(waterTex,uv0*1.89+vec2(.208,.04)*t+.158*shortWave.xy).rgb;
    curl=.472*p+.528*q;
    slope+=wake*vec2(.071*stones.g,(stones.r-.5)*.218);
    slope+=(.051+.557*wake)*(p.rg*.45+q.gr*.55-.5)*reach;
 }
 // At each sill the current accelerates downstream over shallow rock.
 // Use travel time along the channel so the same eddies stretch out
 // before they leave the surface. Keep the quiet side pools reflective.
 bool highSill=world.z< -1140.,eastSill=world.x>850.;
 vec2 crestAt=eastSill?vec2(1104.,-184.):highSill?vec2(304.,-1416.):vec2(250.,-900.);
 vec2 ledge=(world.xz-crestAt)*(eastSill?2.169:highSill?1.466:1.);
 if(world.x< -950.)ledge=vec2(392.-world.z,world.x+1168.)*1.273;
 float neck=1.-smoothstep(22.,43.,abs(ledge.x));
 float runUp=neck*smoothstep(-62.,-5.,ledge.y)*(1.-smoothstep(-1.,2.,ledge.y));
 vec3 surge=vec3(0.);
 if(runUp>.002&&world.y>171.){
    float station=ledge.y*(1.-ledge.y*.013);
    float split=ledge.x*(1.+ledge.y*.0029)+2.29*sin(.097*ledge.y+.174*ledge.x);
    vec2 rivulet=vec2(split*.033,station*.018-clock*(eastSill?.284:.128));
    vec3 drift=texture(waterTex,rivulet+.063*longWave.rg).rgb;
    vec3 crest=texture(waterTex,vec2(split*.121,station*.137-clock*(eastSill?2.042:.933))+.217*drift.rg).rgb;
    float gulp=.453*drift.b+.276*drift.g+.19*crest.b+.198*shortWave.g;
    float boil=smoothstep(.341,.739,gulp);
    float rip=1.-smoothstep(.015,.094,abs(.52-crest.b+.121*(crest.r-drift.g)));
    surge.x=runUp*(.33+.67*boil);
    surge.y=runUp*boil*(.31*crest.r+.289*rip+.4*drift.g);
    surge.z=runUp*smoothstep(.469,.867,gulp+.099*rip)*(.44+.617*crest.g);
    vec2 wash=vec2(.056,-.116)+.461*(crest.gr-.5)+.298*(drift.gb-.5);
    slope+=surge.x*(world.x< -950.?vec2(wash.y,-wash.x):wash);
 }
 float openBasin=basin(world);
 float highShot=smoothstep(84.,664.,dist);
 float windMask=openBasin*(1.-smoothstep(.01,.196,immersion.y))*smoothstep(.071,1.81,depth);
 vec4 lakeWind=vec4(0.);
 if(windMask>.001){
    float footprint=length(fwidth(world.xz))*.52;
    lakeWind=breeze(world.xz,footprint);
    slope+=lakeWind.xy*windMask*(.418+.586*highShot);
 }
 // Long streaks of reflected light form on the sheltered lake.
 // The capillary train travels across each larger gust. Use its
 // projected footprint to resolve it smoothly during a low flight.
 float lee=mirrorLake*(1.-smoothstep(61.,193.,dist))*(1.-smoothstep(14.,63.,eye.y-world.y))*
       (1.-smoothstep(.01,.19,immersion.y));
 float crestLine=0.;
 if(lee>.001){
    vec2 travel=vec2(-.159,.987);
    float d=dot(world.xz,travel),k=dot(world.xz,vec2(.971,.238));
    vec2 smallWave=texture(waterTex,vec2(k*.0187,d*.0334)+.023*longWave.rg-t*vec2(-.0023,.0194)).rb-.5;
    float phase=.673*sin(k*2.623+t*.781)+.574*sin(k*4.171+t*.414)+2.673*smallWave.x;
    float sampleSize=fwidth(d);
    float still=(1.-smoothstep(.089,.426,sampleSize))*(.697+.303*smoothstep(.79,2.245,eye.y-world.y));
    float waveA=cos(d*7.32-t*4.338+phase+3.49*longWave.g+.797*sin(1.61*d+.783*k));
    float waveB=sin(d*15.418-t*6.591-.829*phase+3.42*k+2.937*shortWave.g)*(1.-smoothstep(.067,.197,sampleSize));
    float waveC=cos(27.812*d-8.972*t+phase-5.282*k+3.23*crossWave.g)*(1.-smoothstep(.036,.112,sampleSize));
    float train=(.631+.493*lakeWind.a+.367*smallWave.y)*still*(.0167*waveA+.0115*waveB+.007*waveC);
    crestLine=still*(.641*waveA+.684*waveB+.341*waveC+.513*smallWave.y);
    slope=mix(slope,slope*.52+travel*train+still*.008*smallWave,lee);
 }
 slope*=1.-.694*courtyard;
 if(courtyard>.5&&world.z> -63.){
   // Low ripples spread out from the three jets at the end of the rill.
   vec2 d=world.xz-vec2(-790.,30.772);
   float r=length(d);
   slope+=d/max(.031,r)*sin(r*13.62-clock*3.33)*(.071*exp(-r*.621));
 }
 // Wind shears the long faces across the current. Resolve the near
 // set of ripples without turning the whole channel to white noise.
 float glide=river*(1.-smoothstep(155.,395.,dist))*(1.-reach*.87);
 vec3 facet=vec3(.5);
 if(glide>.001){
    vec2 at=mat2(.972,.235,-.235,.972)*uv;
    vec2 fine=at*vec2(.219,.041)+vec2(.096,.007)*t;
    vec3 line=texture(waterTex,fine+.11*shortWave.xy).rgb;
    vec3 run=texture(waterTex,fine*vec2(2.134,1.497)-vec2(.067,.019)*t+.052*crossWave.yx).rgb;
    facet=.586*line+.414*run;
    slope+=glide*vec2(.163,.064)*(facet.rg-.5);
 }
 slope+=fork*(.168*down+.179*(shortWave.rg-.5)*rapids);
 float aeration=0.,upwelling=0.,filmEdge=0.;
 if(abs(entryVelocity.w)>.0&&abs(world.y-entryPoint.y)<(entryExtent>0.?4.45:.82)){
    vec2 q=entryOffset(world.xz);
    float r=length(q);
    if(r<6.14){
       vec3 frontWave=entryWave(r);
       if(entryExtent>0.)frontWave*=waveMask(world.xz);
       vec3 speckle=textureLod(waterTex,q*.384+vec2(.163,-.212)*entryPoint.w,1.17).rgb;
       vec2 stir=textureLod(waterTex,q*.831+speckle.xy*.296,1.7).rg;
       slope-=q/max(.082,r)*frontWave.y;
       slope+=frontWave.z*(speckle.rg-.54)*.806;
       float film=smoothstep(.419,.679,.441*speckle.g+.34*stir.r+.219*stir.g);
       aeration=clamp(frontWave.z*(.211+1.347*film),0.,.838);
       if(frontWave.z>.002&&dist<14.){
          // Smaller, faster wavelets spread outward with the foam.
          // Anchor them to the impact instead of sliding across the glass.
          vec2 wing=q/max(.069,r);
          float time=entryPoint.w;
          vec2 pool=q - wing*(.292+.167*speckle.b)*time + .036*(stir-.5);
          vec3 dimple=textureLod(waterTex,pool*1.781+speckle.gr*.069,1.871).rgb;
          vec3 bead=textureLod(waterTex,pool*4.011+.069*dimple.rg,2.31).rgb;
          vec2 rip=(dimple.rg-.5)+.712*(bead.gr-.5);
          float fizz=smoothstep(.316,.791,.39*bead.g+.39*bead.r+.22*dimple.b);
          float broken=sin(69.*r-26.*time+14.2*dimple.g+2.7*stir.r);
          upwelling=frontWave.z*(1.-smoothstep(4.,13.,dist));
          slope+=upwelling*(.651*rip+.067*wing*broken);
          float lace=1.-smoothstep(.018,.178,abs(.371*dimple.b+.338*bead.g+.291*stir.r-.526));
          float rim=clamp(.597*lace+.729*fizz+.149*broken,0.,1.);
          aeration*=.427+.771*rim;
          filmEdge=upwelling*rim*.913;
       }
    }
 }
 if(fine>.5){
    slope-=trickle.xy;
    aeration=clamp(aeration+trickle.z*.549,0.,.841);
    upwelling+=trickle.z;
 }
 vec3 n=normalize(vec3(slope.x,1.,slope.y));
 // The upper surface and the contact insert use the same winding.
 // Looking along a sloped river can reveal its underside several
 // meters above the swimmer. Choose the side of the actual triangle.
 if(immersion.y>.216&&!gl_FrontFacing){
   vec2 st=gl_FragCoord.xy/resolution;
   vec2 offset=vec2(dot(right,n),dot(up,n)-up.y);
   vec3 above=viewThroughWater(st+offset*.797,dir,world.y);
   float facing=max(0.,dot(dir,n));
   float cone=smoothstep(.613,.731,facing+.137*(shortWave.g-.5));
   vec3 tint=mix(vec3(.027,.236,.307),vec3(.052,.321,.224),immersion.w);
   vec3 reflected=reflect(dir,n);
   float pattern=texture(waterTex,world.xz*.037+reflected.xz*.158).b;
   vec3 aperture=immersion.w>.5?normalize(vec3(-.476,.457,.769)):surfaceLight();
   float facingSun=max(0.,dot(aperture,dir));
   float shine=pow(facingSun,43.74);
   vec3 underside=tint*(.416+1.068*pattern+.537*facing);
   float glints=smoothstep(.463,.664,facing+.276*crossWave.r+.16*pattern);
   underside+=vec3(.524,.608,.66)*glints*(.08+shine);
   vec3 window=mix(above*vec3(.841,1.026,1.079),sky(dir),.042);
   // Through the underside, the sky belongs inside the near-vertical
   // window. Grazing rays turn back to the water, including in a shallow
   // pond. The first few degrees of a ripple soften the boundary.
   if(immersion.w>.5){
      float shallow=1.-smoothstep(1.87,5.16,immersion.z);
      if(immersion.x>110.)shallow=.721*(1.-smoothstep(3.721,7.6,immersion.z));
      float lights=texture(waterTex,uv*vec2(.145,.261)+t*vec2(.021,.057)).b;
      float seams=smoothstep(.382,.863,lights+shortWave.g*.61+longWave.b*.219-.26);
      float flash=pow(seams,4.)*(.387+.719*shortWave.r);
      float angle=dir.y+offset.y*.117+.048*(shortWave.g-.5);
      float direct=smoothstep(.614,.735,.474*angle+.526*facing);
      vec2 lift=st+offset*(.44-.426*direct);
      lift.y-=.037*shallow*direct;
      vec3 land=viewThroughWater(lift,dir,world.y);
      vec3 shineColor=vec3(1.,.911,.643)*flash;
      vec3 slit=land*vec3(1.089,.986,.913)*(.881+flash*.521);
      float pond=(1.-smoothstep(33.,76.,length(world.xz-vec2(649.,145.))))*(1.-smoothstep(1.,3.,abs(immersion.x-64.)));
      vec3 pattern=mix(underside*vec3(.827,.92,.846),slit,.274*direct);
      pattern+=shineColor*(.664+.894*direct);
      if(pond>0.){
         // The gap between the giant lilies lets scattered skylight
         // through. Follow the water coordinates as the camera turns.
         vec2 d=world.xz-vec2(634.196,152.917);
         float side=dot(d,vec2(.447214,.894427)),along=dot(d,vec2(.894427,-.447214));
         float hole=(1.-smoothstep(1.35,6.41,abs(side+.781)))*smoothstep(3.,8.,along);
         float poolLight=.176+.93*hole+.217*shortWave.g;
         vec3 low=vec3(.042,.284,.276)*(.735+.744*glints);
         vec3 high=vec3(.918,.876,.681)*(.375+.402*lights+.087*glints+.141*flash);
         vec3 silk=mix(low,high,clamp((.45+seams*.196+.243*angle)*poolLight,0.,.87));
         silk+=vec3(.552,.477,.349)*flash*poolLight;
         silk+=vec3(.644,.57,.384)*hole*hole*(.37+.57*lights)*(.42+.647*seams);
         pattern=mix(pattern,silk,.921*pond);
      }
      pattern=mix(pattern,land*vec3(.915,.987,.991),direct*.942);
      if(immersion.x>110.)pattern=mix(underside*.71,pattern,clamp(.678+seams*.39,.48,1.));
      window=mix(window,pattern,shallow);
      cone=mix(cone,1.,shallow);
   }
   vec3 light=mix(underside,window,cone*.987);
   light+=vec3(1.,.739,.479)*shine*smoothstep(.527,.747,pattern)*1.391;
   if(immersion.w<.5){
       vec3 gold=clamp(warmSun*vec3(.945,.898,.891),vec3(.39),vec3(1.23));
       float sparkle=smoothstep(.312,.792,pattern+.216*(shortWave.b-.5));
       float lane=pow(facingSun,15.)*smoothstep(.114,.55,facing);
       light=mix(light,light*gold,lane*.827);
       light+=gold*(.112*lane+.441*shine)*(.217+.783*sparkle);
   }
   result=vec4(mix(light,vec3(.722,.882,.941),aeration),1.);
   return;
 }
 vec3 reflectDir=reflect(dir,n);
 float grazing=1.-clamp(-dot(n,dir),0.,1.);
 float fresnel=.058+.86*pow(grazing,3.8);
 float shine=sunMask(coords(world),texture(surfaceTex,coords(world)).b);
 float edge=max(abs(world.x),abs(world.z-272.));
 shine=mix(shine,1.,smoothstep(1852.,2045.,edge)*sea);
 float cover=occlusion(world,.1);
 float underSpan=(1.-smoothstep(50.,163.,length(world.xz-vec2(5.,540.))))*river;
 // Under the gallery, light travels through several metres of moving
 // water. Integrate an area around each ripple for the diffuse colour.
 // Keep a separate tight shadow for the direct solar reflection.
 float diffuse=cover;
 if(underSpan>.01){
    vec3 q=lightCoord(world);
    float footprint=.5*mix(1.13,4.96,smoothstep(.08,4.15,depth))/lightBox.w;
    vec2 slope=(longWave.rg-.5)+.766*(shortWave.rg-.5);
    vec3 p=q*.5+.5+vec3(slope*footprint,-.00004);
    vec3 a=vec3(.917,.36,0.)*footprint, b=vec3(-.32,.826,0.)*footprint;
    float ring=texture(shadows,p+a)+texture(shadows,p-a)+texture(shadows,p+b)+texture(shadows,p-b);
    if(!economy){
       vec3 c=(a+b)*.316,d=(a-b)*.372;
       ring+=texture(shadows,p+c)+texture(shadows,p-c)+texture(shadows,p+d)+texture(shadows,p-d);
       ring*=.5;
    }
    float area=mix(.212*ring+.152*cover,1.,smoothstep(.767,.996,max(max(abs(q.x),abs(q.y)),abs(q.z))));
    diffuse=mix(cover,.407+.593*area,underSpan);
 }
 float vis=shine*mix(.28,1.,diffuse);
 vec2 pix=gl_FragCoord.xy/resolution;
 float thickness=clamp((distanceAt(pix)-origin.z)*dist/max(1.,origin.z),0.,100.);
 vec2 shift=vec2(dot(right,n),dot(up,n)-up.y)*min(.48,thickness*.043);
 // Refract a common ray across the edge of a fin. If the offset
 // changes with the first opaque sample, the fish and the bottom
 // separate at the outline and it appears to float on the surface.
 if(lee>.001){
   vec2 tip=vec2(dot(right,n)-right.y,dot(up,n)-up.y);
   float pass=smoothstep(.071,.523,thickness)*(1.-smoothstep(.84,.998,grazing));
   vec2 move=tip*vec2(.106,.182)/(lens+.192);
   shift=mix(shift,move*pass,lee);
 }
 vec2 bend=clamp(pix+shift,vec2(.001),vec2(.999));
 float sampleZ=distanceAt(bend);
 if(lee>.001){
    vec2 q=(bend*2.-1.)*lens;
    float h=eye.y+sampleZ*(front.y+q.x*right.y+q.y*up.y);
    if(h<world.y-.117&&sampleZ>origin.z+.037)
       thickness=mix(thickness,clamp((sampleZ-origin.z)*dist/max(1.,origin.z),0.,100.),lee);
    else bend=pix;
 }else if(sampleZ<origin.z+.10||abs(sampleZ-origin.z)>thickness*1.43+1.5)bend=pix;
 vec3 bed=texture(sceneTex,bend).rgb;
 float caustic=1.-smoothstep(.003,.128,abs(longWave.b+shortWave.b*.68-crossWave.b*.59-.42));
 vec3 pigment=mix(vec3(.04,.245,.304),vec3(.055,.316,.308),fresh);
 pigment=mix(pigment,vec3(.019,.143,.207),sea*smoothstep(10.,64.,depth));
 if(sea>.01){
    float glade=texture(waterTex,world.xz*.00611).b;
    float shelf=1.-smoothstep(1.,20.317,depth+5.2*(glade-.5));
    vec3 turquoise=vec3(.049,.423,.457)*(.741+.347*glade+.234*caustic);
    pigment=mix(pigment,turquoise,sea*shelf);
    pigment+=vec3(.003,.033,.047)*(glade-.52)*sea;
 }
 pigment*=.69+.52*vis;
 bed*=vec3(.92,1.04,1.01)*(.93+.11*caustic*vis);
 vec3 waterColor=mix(pigment,bed,exp(-vec3(.37,.197,.175)*thickness));
 if(reach>.0){
    // Shallow pools expose the stony bed and the deeper current turns
    // blue. Use the first submerged surface along this camera ray.
    float thick=min(10.,min(thickness*.298+depth*.183,thickness));
    vec3 blue=mix(vec3(.022,.126,.192),vec3(.051,.377,.438),.31+.691*vis);
    vec3 bedTint=vec3(.617,1.031,1.052);
    vec3 clear=mix(blue,bed*bedTint,exp(-vec3(.891,.374,.298)*thick));
    float filtered=caustic*(1.-.831*smoothstep(.4,6.71,thick));
    vec3 pool=clear*(.943+.218*filtered)+vec3(.004,.023,.034)*filtered;
    waterColor=mix(waterColor,pool,.937*reach);
 }
 if(glide>.001){
    float clear=1.-smoothstep(.78,4.76,depth*.847+2.71*(longWave.b-.523)+.766*(shortWave.b-.459));
    vec3 mineral=vec3(.031,.134,.221)+vec3(.047,.101,.109)*vis;
    vec3 deep=mix(mineral,waterColor*vec3(.77,.934,1.03),.315+.505*clear);
    waterColor=mix(waterColor,deep,glide);
    // Preserve shallow warm stones at the banks. Deep water beneath
    // the arch picks up the cool sky and shadows of the spanning deck.
    float pool=underSpan*smoothstep(.936,4.758,depth+.312*(longWave.b-.55));
    waterColor*=mix(vec3(1.),vec3(.794,.791,.983),pool);
 }
 bool hall=courtyard>.5&&world.z< -83.;
 if(hall)waterColor=mix(bed,vec3(.271,.263,.211),.42);
 if(mirrorLake>.01){
   float base=exp(-.097*thickness);
   vec3 blue=mix(vec3(.031,.167,.196),vec3(.054,.323,.311),vis*.851);
   waterColor=mix(blue,bed*vec3(.791,1.,.978),base);
 }
 if(windMask>.001){
   vec3 through=bodyOfWater(bed,thickness,depth,vis,world.xz);
   waterColor=mix(waterColor,through,windMask*(.446+.554*highShot));
 }
 vec3 farSky=sky(reflectDir);
 vec3 fallback=mix(vec3(.189,.29,.306),farSky,smoothstep(-.12,.37,reflectDir.y));
 vec4 reflected=vec4(0.);
 if(dist<(economy?690.:1550.)&&thickness>.08)reflected=reflectedScene(origin,reflectDir,1.+shortWave.z);
 vec3 reflectedColor=mix(fallback,reflected.rgb,reflected.a);
 if(plane.y>.5){
   float offset=dot(world,plane.xyz)+plane.w;
   vec3 through=reflect(dir,normalize(plane.xyz+vec3(slope.x,0.,slope.y)*(.29+.12*river)));
   vec3 back=cameraVector(reflect(through,plane.xyz));
   vec2 uv=screen(back);
   float edges=max(abs(uv.x-.5),abs(uv.y-.5));
   float mask=mirrorWeight*(1.-smoothstep(.44,.5,edges))*(1.-smoothstep(.68,5.8,abs(offset)));
   if(planeInverse>0.&&mask>0.){
      uv=mirrorPoint(through);
      mask*=1.-smoothstep(.48,.50,max(abs(uv.x-.5),abs(uv.y-.5)));
   }
   vec3 color=textureLod(mirrorTex,clamp(uv,.001,.999),0.).rgb;
   color*=mix(1.,.778,smoothstep(.641,1.18,dot(color,vec3(.261,.65,.089))));
   reflectedColor=mix(reflectedColor,color,mask);
   vec3 smear=textureLod(mirrorTex,clamp(uv+vec2(.00094,.00117),.001,.999),0.).rgb;
   reflectedColor=mix(reflectedColor,smear,.25*mask);
   fresnel=mix(fresnel,.165+.764*pow(grazing,2.18),mask);
   fresnel=mix(fresnel,.48+.351*pow(grazing,2.),mask*courtyard);
   if(courtyard>.5&&!hall){
     // Slight absorption by the blue-green tiled bed. Keep warm
     // highlights in reflected windows as the sun drops.
     reflectedColor*=vec3(.827,.929,.916);
     reflectedColor+=vec3(.13,.061,.026)*smoothstep(.426,.962,color.r);
     waterColor*=vec3(.714,.93,.92);
   }
   if(mirrorLake>.5){
      float wind=texture(waterTex,uv*vec2(.87,2.071)+t*.0061).b;
      fresnel=mix(fresnel,.052+.948*pow(grazing,3.418),mask*.82);
      fresnel*=1.+mask*(.118*wind-.06);
      reflectedColor=mix(reflectedColor,reflectedColor*vec3(.921,.997,1.097),mask*.603);
   }
   if(abs(world.x-15.)<115.&&abs(world.z-540.)<85.){
     float jewel=max(.0,max(color.b,color.r)-color.g);
     reflectedColor+=color*mask*max(0.,max(max(color.b,color.r)-.49,jewel))*.83;
   }
 }
 if(hall){
   reflectedColor=mix(vec3(.609,.488,.322),reflectedColor,.73);
   fresnel=.42+.15*grazing;
 }
 if(sea>.01){
    float amount=.073+.812*pow(grazing,2.89);
    float lens=.784-.162*smoothstep(80.,732.,dist);
    fresnel=mix(fresnel,mix(amount,fresnel,lens*.43),sea);
    float scatter=sea*max(0.,reflectDir.y+dir.y);
    waterColor+=vec3(.007,.251,.287)*scatter*(.445+.595*vis);
 }
 // Fine, directional wavelets catch sunlight below the sky reflection.
 // Use their derivatives to widen sun glints at distance rather than
 // allowing single bright points to blink on and off between frames.
 float aerial=smoothstep(119.,466.,eye.y-world.y)*smoothstep(113.,1049.,dist);
 if(aerial>.01)waterColor=mix(waterColor,glacial(waterColor,world.xz,depth,vis,sea,openBasin),aerial);
 float stream=river*(1.-smoothstep(380.,1100.,dist));
 vec2 windUV=vec2(.64*world.x-.77*world.z,.77*world.x+.64*world.z);
 vec3 wavelet=texture(waterTex,windUV*vec2(.443,.118)+vec2(.064,-.057)*clock).rgb;
 vec3 riffle=texture(waterTex,windUV*vec2(.197,.093)-vec2(.032,-.073)*clock).rgb;
 vec2 microslope=(wavelet.rg-.5)*.197+(riffle.gr-.5)*.134;
 vec3 flicker=normalize(n+vec3(microslope.x,.0,microslope.y));
 vec3 wave=reflect(dir,flicker);
 float glitter=max(0.,dot(sun,wave));
 float fog=mix(.55,1.,clamp(vis,.0,1.));
 float glint=pow(glitter,162.)*.393+pow(glitter,913.)*1.471+pow(glitter,2876.)*3.1;

 vec3 flecks=vec3(1.,.729,.511)*fog*glint;
 vec3 textureColor=vec3(.906,.967,1.019)*(.909+.138*wavelet.g+.127*riffle.b);
 reflectedColor*=mix(vec3(1.),textureColor,stream);
 fresnel=mix(fresnel,.021+pow(grazing,4.12)*.647,reach*.739);
 if(glide>.001){
   float brightness=dot(reflectedColor,vec3(.22,.69,.09));
   float cloud=smoothstep(.486,.861,brightness);
   vec3 skyColour=mix(vec3(.881,.977,1.011),vec3(.639,.76,.873),cloud);
   reflectedColor=mix(reflectedColor,reflectedColor*skyColour,glide);
   fresnel*=1.-.286*glide;
 }
 fresnel=mix(fresnel,clamp(fresnel*.867+.039+.052*highShot,.0,.854),windMask);
 if(lee>.001){
    float clear=smoothstep(.107,1.24,thickness);
    float angle=smoothstep(.374,.731,grazing);
    float glancing=smoothstep(.657,.964,grazing);
    float sheen=angle*(.076+.027*crestLine)+.024*glancing;
    fresnel=mix(fresnel,min(.978,fresnel+sheen),lee*clear);
    float horizon=smoothstep(.382,.87,dot(dir,sun));
    vec3 mist=mix(vec3(.613,.792,.912),vec3(.991,.874,.793),horizon);
    reflectedColor+=lee*angle*mist*(.046+.047*crestLine+.014*glancing);
 }
 vec3 col=mix(waterColor,reflectedColor*vec3(.969,.992,1.),fresnel*(1.-.476*aerial));
 if(windMask>.001)col=mix(col,brokenLight(col,dir,lakeWind,vis,highShot,depth,world.xz),windMask*(.132+.868*highShot));
 // Keep a strip of luminous sky on the river, with the bridge
 // shadow and its reflection intact beyond the solar highlights.
 col+=flecks*stream*(1.-.903*underSpan);
 if(underSpan>.001){
   float reach=underSpan*smoothstep(1.11,5.16,thickness);
   float sheen=.319+.55*vis;
   vec3 shallow=vec3(.084,.161,.126)*(.39+.678*longWave.b+.307*wavelet.r);
   col=mix(col,col*vec3(.936,.924,.918)+shallow*sheen*.662,reach);
 }
 // A rough surface spreads a distant solar disc into a vertical path.
 // Evaluate the slope required by this ray along and across the wind.
 // The screen footprint broadens the lobe before small facets vanish.
 float outdoors=1.-max(courtyard,garden);
 // Keep individual flashes on the ripples along the shaded gallery.
 // Its golden path narrows as the view approaches the opposite bank.
 float facetPeak=smoothstep(.278,.677,.676*facet.b+.344*wavelet.r);
 vec3 gleamColor=mix(vec3(1.13,.822,.439),vec3(.937,.603,.236),underSpan);
 if(outdoors>.01&&atlas.z==0.&&dist<900.&&thickness>.035){
   vec2 axis=normalize(sun.xz);
   vec3 halfVec=normalize(sun-dir);
   vec2 tilt=halfVec.xz/max(.15,halfVec.y);
   vec2 local=tilt-(flicker.xz+.066*(facet.rg-.48));
   vec2 q=vec2(dot(local,axis),dot(local,vec2(axis.y,-axis.x)));
   float size=smoothstep(75.,485.,dist);
   float spread=.113+.043*sea+.051*size;
   float weight=(q.x*q.x*.712+q.y*q.y)/(spread*spread);
   float facets=smoothstep(.312,.696,.53*wavelet.b+.275*riffle.g+.216*facet.r);
   float light=(.18+.82*vis)*smoothstep(.035,.413,thickness)*outdoors;
   float reflection=exp(-weight*.196)*.125+exp(-weight*1.62)*.359+exp(-weight*5.66)*1.21;
   light*=.127+facets*facets*(1.84-1.059*size)+.292*size;
   light*=1.-smoothstep(351.,890.,dist);
   light*=mix(1.,.252+.789*facetPeak*facetPeak,underSpan);
   col+=gleamColor*reflection*light*(.93+.11*underSpan)*(1.-.375*glide);
 }
 if(glide>.001){
   // The short capillary train scatters the solar image over the
   // longer ripples. Both follow the selected sun direction.
   vec3 h=normalize(sun-dir);
   vec2 delta=h.xz/max(.156,h.y)-flicker.xz;
   float cap=dot(delta*vec2(1.,.73),delta);
   float halo=.082*exp(-3.112*cap)+.315*exp(-14.267*cap);
   float glints=exp(-42.671*cap);
   float ridge=facetPeak;
   float shot=pow(max(.0,dot(flicker,h)),62.);
   float ripple=smoothstep(.267,.741,facet.g*.34+wavelet.r*.481+riffle.b*.229);
   float flash=smoothstep(.498,.619,.714*wavelet.b+.529*facet.r+.047*shortWave.g);
   float shine=halo*(.259+.974*ridge)+glints*(.46+.218*ripple)+1.32*shot*ridge;
   shine*=.288+.784*ripple+.62*flash*flash;
   // Soften the shadow cast by the lattice on the water. Keep
   // individual facets bright but avoid long burned-in bars.
   float shadow=mix(.121+.879*vis,.242+.287*shine*mix(.36,1.,cover),underSpan);
   float light=smoothstep(.074,.398,thickness)*smoothstep(-.04,.487,-dir.y);
   col+=gleamColor*1.126*shine*glide*shadow*light*(1.-.599*underSpan);
   col+=vec3(.09,.137,.159)*(.61+wavelet.g)*smoothstep(.493,.812,facet.r)*glide;
 }
 if(abs(world.x)<134.&&abs(world.z-534.)<126.){
    // Follow the sunlight through the parallel faces of the glass.
    // The curved crest casts a longer bow than the lower course. Break
    // it into ripples with the same slopes that reflect the stonework.
    vec2 ray=world.xz+14.26*microslope+4.826*(shortWave.rg-.5);
    ray.y+=5.31*(riffle.g-.5)+1.43*(facet.r-.41)+.33*sin(world.x*5.23+t);
    vec2 tilt=sun.xz*vec2(.964,.728)/max(.348,sun.y+.127);
    vec3 stain=vec3(0.);
    float scatter=.206+.564*riffle.r+.698*smoothstep(.421,.811,wavelet.b+.194*shortWave.r);
    for(int k=0;k<2;k++){
       float side=float(k)*2.-1.;
       float x=ray.x-6.09*side;
       float u=ray.y-540.+(73.09-world.y)*tilt.y;
       float cap=73.09-17.31*smoothstep(0.,52.1,abs(u));
       u=ray.y-540.+(cap-world.y)*tilt.y;
       cap=73.09-17.31*smoothstep(0.,52.1,abs(u));
       float scale=1.-smoothstep(24.,43.,abs(u));
       float focus=x+tilt.x*(cap-world.y)+3.65*(longWave.b-.5)+4.21*(riffle.b-.5);
       float glow=.709*exp(-.052*focus*focus)+.291*exp(-.0064*focus*focus);
       float edge=glow*scale*(.628-.352*side*sign(tilt.x));
       // Coloured panes along the span, interrupted by narrow mullions.
       float pane=mod(u+2.9,5.8)-2.9;
       float angle=u*.367+.063*focus+.276*sin(u*.322+focus*.066);
       vec3 dispersion=.5+.5*cos(angle+vec3(.13,2.253,4.186));
       vec3 tint=vec3(1.53,.603,.15)*dispersion.r+vec3(.139,.739,.216)*dispersion.g+vec3(.176,.201,.931)*dispersion.b;
       float ripple=smoothstep(.401,.864,.713*wavelet.g+.342*riffle.r+.071*shortWave.b);
       float broken=(.086+1.013*ripple*ripple)*smoothstep(.29,.958,scatter);
       stain+=edge*(.987-.146*abs(pane))*tint*tint*broken;
    }
    float lens=smoothstep(.18,2.72,thickness)*(1.-smoothstep(124.,399.,dist));
    col+=stain*(.314+.461*shine)*scatter*lens;
    // Near the arch the current is sheltered on one side. Long
    // capillary lines widen the solar path downhill. Integrate the
    // horizon glow around the specular ray so distant ripples stay lit.
    float sunward=dot(normalize(dir.xz+vec2(.00001)),normalize(sun.xz));
    if(sunward>.692&&underSpan>.0){
       vec2 axis=normalize(sun.xz);
       vec2 crosswind=vec2(-axis.y,axis.x);
       vec2 along=normalize(dir.xz+vec2(.00001));
       float crest=dot(.618*slope+.34*microslope,crosswind);
       float pitch=sun.y+dir.y+.553*dot(slope+.742*microslope,axis);
       float side=dot(along,crosswind)+crest*(sun.y-dir.y);
       float spread=.128+.043*smoothstep(50.,176.,dist);
       float halo=side*side/(spread*spread)+pitch*pitch*7.5;
       float shaft=exp(-halo*.389)*.318+exp(-halo*1.29)*.859;
       float ridge=.489*wavelet.b+.315*facet.r+.254*riffle.r;
       float twinkle=smoothstep(.365,.694,ridge);
       float scatter=.248+.853*twinkle+.381*smoothstep(.536,.73,ridge);
       float light=underSpan*underSpan*smoothstep(.19,1.72,thickness)*(.289+.711*vis);
       light*=smoothstep(-.01,.19,-dir.y)*smoothstep(.692,.856,sunward);
       col+=vec3(1.147,.787,.413)*light*shaft*scatter;
    }
    // Catch the lower and upper glasswork even when its reflection
    // extends past the mirror buffer. Intersect the ripple's reflected
    // ray with the nearest gallery and use the same section as bridge.js.
    float toward=-sign(world.x);
    vec2 tiltN=slope*.726+microslope*.313;
    vec3 bounce=reflect(dir,normalize(vec3(tiltN.x,1.,tiltN.y)));
    float dx=abs(world.x)-7.024;
    if(dx>.0&&bounce.x*toward>.116&&bounce.y>.016){
       float along=dx/abs(bounce.x);
       vec2 hit=world.yz+along*bounce.yz;
       float z=hit.y-540.,u=abs(z);
       if(u<48.){
          float s=min(1.,pow(u/52.05,1.211));
          float crest=55.651+17.44*pow(max(0.,1.-s*s*(3.-2.*s)),.953);
          float deck=54.+4.35*(1.+cos(3.14159265*u/55.));
          float upper=hit.x-crest+.68;
          float lower=hit.x-deck+1.371;
          float limit=1.-smoothstep(35.6,48.,u);
          float sill=1.-smoothstep(.713,2.173,abs(lower));
          float crown=1.-smoothstep(.563,2.263,abs(upper));
          float intensity=max(.387*sill,1.122*crown)*limit;
          float rhythm=.427*z+.317*hit.x-1.257*toward+.797*wavelet.b;
          vec3 tones=.5+.5*cos(rhythm+vec3(0.,2.21,4.195));
          vec3 panes=mix(tones*tones*vec3(1.194,.846,.695),archStain(z),.622)+vec3(.149,.155,.142);
          float seams=smoothstep(.103,1.83,abs(mod(u+2.11,4.27)-2.135));
          float w=intensity*(.371+.612*seams)*(.183+.911*facetPeak);
          float view=smoothstep(.11,.739,bounce.x*toward)*smoothstep(.0,.24,bounce.y)*smoothstep(.0,5.,dx);
          float paneWeight=w*view*lens*(.292+.568*shine)*(.38+.462*scatter);
          col+=max(vec3(.0),panes-.441*col)*paneWeight;
       }
    }
    // A strip of bright gallery lights spans several wave faces. The
    // sharp rays above resolve its seams. Integrate the rougher slopes
    // against the arc as well, so at grazing angles its image is
    // stretched along the current instead of disappearing between pixels.
    float facing=dir.x*toward;
    if(dx>0.&&facing>.174&&dir.y<0.){
       float run=dx/facing;
       float z=world.z-540.+run*dir.z;
       z+=min(3.6,run*.042)*(.328*slope.y+3.177*microslope.y+.371*(longWave.b-.5));
       float u=abs(z);
       if(u<42.){
          float s=min(1.,pow(u/52.05,1.211));
          float crest=55.651+17.44*pow(max(0.,1.-s*s*(3.-2.*s)),.953);
          float gallery=crest-1.06*smoothstep(2.,4.,u);
          float rise=gallery-world.y;
          float error=(rise+run*dir.y)/max(1.,length(vec2(run,rise)));
          float jitter=.553*slope.x+.358*microslope.x+.043*(riffle.b-.5);
          float r=error+jitter;
          float plume=.618*exp(-r*r*59.)+.382*exp(-r*r*217.);
          float trans=smoothstep(.174,.672,facing)*smoothstep(.018,.192,-dir.y);
          trans*=smoothstep(3.7,12.,dx)*(1.-smoothstep(84.,126.,dx));
          float limit=1.-smoothstep(28.4,41.86,u);
          float joint=cos((u-4.227)*1.52+.027*u);
          float glimmer=.527+.482*smoothstep(.22,.82,.517*wavelet.b+.544*riffle.g);
          float bars=.582+.284*joint+.109*joint*joint;
          float back=clamp(dot(sun.xz,dir.xz),0.,1.);
          float energy=lens*trans*limit*plume*glimmer*(.316+.684*back*back);
          energy*=1.-.48*smoothstep(.267,.637,-dir.y);
          energy*=(moonlit()?.089:.587+.189*shine)*(.373+.627*bars);
          vec3 tint=mix(archStain(z),vec3(1.,.883,.687),.172);
          col+=max(vec3(0.),tint-.24*col)*energy;
       }
    }
    vec3 dusk=vec3(1.,.766,.427);
    float broken=smoothstep(.292,.708,abs(.415*wavelet.r+.511*riffle.r+microslope.x));
    float shaft=pow(max(0.,dot(sun,wave)),52.7);
    col+=dusk*.322*shaft*broken*fog*lens*(.417+.551*vis);
    float pigment=dot(col,vec3(.223,.641,.136));
    float glow=smoothstep(.757,1.48,pigment);
    col=mix(col,col*vec3(.871,.929,.966),underSpan*glow);
 }
 float spec=max(0.,dot(sun,reflectDir));
 float fleck=.54+.74*smoothstep(.45,.61,crossWave.b);
 col+=warmSun*vis*(.163*pow(spec,59.)+.462*pow(spec,400.)+1.825*pow(spec,2650.))*fleck*(1.-.895*stream);
 float beach=(1.-smoothstep(.03,.69+longWave.b*.75,depth))*smoothstep(.1,.69,shortWave.z+.25*crossWave.z);
 col=mix(col,vec3(.68,.802,.758)*(.74+.26*vis),beach*(.13+sea*.56));
 col=mix(bed,col,smoothstep(.0,.36,thickness));
 if(sea>.01&&dist<1801.){
   // The depth discontinuity is also present where piers and outcrops
   // meet the sea. Pool the lace of the foam around those surfaces.
   float shoal=min(depth,.603*thickness);
   float texture1=texture(waterTex,rot*world.xz*.121+vec2(.021,-.041)*t).b;
   float surface=texture(waterTex,world.xz*.393-vec2(.009,.061)*t).b;
   float noise=longWave.b*.48+shortWave.b*.381+.367*crossWave.b;
   float saltVariation=texture(waterTex,world.xz*.014+.0024*t).g;
   float tide=dot(world.xz,vec2(.074,.163))+t*1.473+1.682*noise+3.628*saltVariation;
   float sweep=sin(tide)*.59+.579*sin(tide*.728+uv.x*.61);
   float foam=1.-smoothstep(.042,1.164+.561*sweep+.539*(saltVariation-.49),shoal);
   float closeup=1.-smoothstep(34.,518.,dist);
   float margin=1.-smoothstep(1.819,5.712,shoal);
   float surf=1.-smoothstep(.086,.913,abs(shoal-.584-sweep*.877-.93*noise));
   float lace=.333*noise+.461*texture1+.367*surface+.148*sweep-.071*closeup;
   float web=clamp(smoothstep(.386,.747,lace)*foam+surf*smoothstep(.42,.792,lace)*margin,0.,1.);
   float streaks=smoothstep(.751,.899,lace)*smoothstep(.279,.914,saltVariation)*margin;
   vec3 salt=vec3(.893,.958,.971)*(.76+.293*vis);
   col=mix(col,vec3(.172,.524,.55)*(.67+.366*vis),.33*margin);
   float breakers=(.188+.269*web)*foam+.684*web+streaks*.135;
   breakers*=1.-.381*highShot*(1.-smoothstep(.382,.81,saltVariation));
   col=mix(col,salt,sea*clamp(breakers,0.,.92));
 }
 float white=smoothstep(.386,.759,.28*longWave.b+.44*shortWave.b+.39*crossWave.b);
 if(reach>.0){
    float fizz=.574*curl.b+.264*crossWave.b+.218*wavelet.b+.247*(shortWave.r-.5);
    float whiteCap=smoothstep(.544,.832,fizz+.167*wake);
    float streamers=smoothstep(.301,.997,wake*.989+.722*(curl.g-.5)+.517*(riffle.r-.5));
    vec3 bubbles=vec3(.749,.859,.922)*(.447+.692*vis);
    float roughness=1.-smoothstep(91.,277.,dist);
    float fringe=smoothstep(.361,.792,wavelet.r+.28*riffle.b-.11*wavelet.g);
    float air=whiteCap*streamers*roughness*(.283+.931*fringe);
    float swirl=smoothstep(.363,.99,wake)*(.061+.191*fizz)*fringe;
    // Separate a short collar on the upstream face from long
    // threads of aerated water that roll away into the current.
    float boil=smoothstep(.371,.753,.411*curl.g+.328*shortWave.r+.294*wavelet.b+.184*(riffle.g-.342));
    float ridge=smoothstep(.388,.947,stones.g+.473*(curl.r-.49)+.187*(crossWave.b-.49));
    float pull=smoothstep(.116,.898,wake+.53*(curl.r-.58)+.345*(longWave.b-.49));
    float threads=1.-smoothstep(.019,.239,abs(.422*curl.r+.406*crossWave.b+.185*wavelet.g-.52));
    float web=roughness*(.47*ridge*(.25+.83*boil)+pull*(.042+.318*threads*boil+.161*whiteCap));
    vec3 aerated=mix(bubbles,vec3(.975,.981,.966)*(.691+.309*vis),.601);
    // Behind a sill, entrained air loses contrast over a longer run
    // than the upstream collar. Break its leading edge into short,
    // moving filaments and let the clear bed show between crests.
    float lane=rockFlow.a;
    float knots=smoothstep(.317,.76,.269*longWave.b+.377*crossWave.g+.412*curl.r);
    float streak=exp(-9.26*abs(.42*wavelet.r+.371*curl.g+.209*shortWave.r-.47));
    float slip=lane*(.21+.49*knots+.42*streak+.111*threads)*roughness;
    float film=clamp(.436*air+.516*swirl+.739*web+.31*slip,.0,.887);
    vec3 fizzColor=mix(aerated,vec3(.214,.568,.603),.69-.539*knots);
    col=mix(col,fizzColor,reach*clamp(.293*slip+.137*pull*(.523+boil),.0,.67));
    col=mix(col,aerated*vec3(1.01,.986,.955),reach*film);
    col+=reach*warmSun*pow(max(dot(sun,wave),0.),85.)*.819*roughness*wake;
 }
 if(apron>0.&&wake>.003){
    float skirt=smoothstep(.127,.819,wake+(shortWave.b-.5)*.489+crossWave.g*.177);
    float pebbles=smoothstep(.113,.727,stones.g*.728+longWave.r*.367-.123*crossWave.r);
    float bubbles=smoothstep(.336,.841,wavelet.g*.624+crossWave.b*.517+.194*shortWave.g);
    float lace=apron*skirt*(.153+.781*pebbles)*(.237+.763*bubbles)*(1.-smoothstep(160.,321.,dist));
    vec3 foam=mix(vec3(.452,.711,.693),vec3(1.,.946,.816),.206+.577*vis);
    col=mix(col,foam,lace);
    col+=vec3(.711,.672,.513)*pow(max(0.,dot(wave,sun)),54.)*lace;
 }
 float snowFlow=smoothstep(472.,535.,world.y)*(1.-smoothstep(573.,606.,world.y));
 float splash=mix(rapids*(.164+.65*white),smoothstep(.002,.69,snowFlow)*(.14+.8*white),smoothstep(536.,566.,world.y));
 if(fork>.0){
    // Bands of broken water carry bright foam down the steep runs.
    // Let quieter channels show the gravel and sky between the bands.
    float wisps=smoothstep(.366,.789,.461*white+.324*wavelet.g+.285*riffle.b+.261*(strands-.5));
    splash=mix(splash,rapids*(.058+.726*wisps)*(.598+.412*strands),fork);
 }
 col=mix(col,vec3(.648,.796,.791)*(.77+.28*vis),splash);
 if(surge.x>.001){
    float flakes=smoothstep(.279,.792,.47*wavelet.g+.467*shortWave.b+.286*riffle.g);
    float froth=clamp(surge.y*(.187+.497*flakes)+surge.z*(.513+.676*flakes),0.,1.);
    col=mix(col,vec3(.156,.471,.523)*(.544+.551*vis),surge.x*.523);
    col=mix(col,vec3(.914,.948,.922)*(.613+.398*vis),froth);
 }
 bool upper=world.z< -1140.;
 bool mirrorDrop=world.x>850.&&world.z<0.;
 bool westernDrop=world.x< -850.;
 vec2 impact=upper?(world.xz-vec2(304.,-1347.))*vec2(1.33,1.48):(world.xz-vec2(250.,-856.))*vec2(.84,1.23);
 if(mirrorDrop)impact=(world.xz-vec2(1104.,-141.))*vec2(1.87,2.126);
 if(westernDrop)impact=vec2(392.-world.z,world.x+1099.)*vec2(1.147,1.574);
 float plunge=length(impact);
 float f=longWave.b*.55+crossWave.b*.35+shortWave.b*.27;
 float streak=texture(waterTex,vec2(impact.x*.023,plunge*.064-clock*.114)).b;
 float bubble=1.-smoothstep(16.,48.+48.*f,plunge);
 float rip=smoothstep(.60,.84,f*.63+streak*.46);
 vec3 pool=mix(vec3(.047,.382,.374),vec3(.67,.842,.793),min(1.,bubble*(f+.47)+rip));
 col=mix(col,pool,.91*(1.-smoothstep(49.,137.,plunge))*smoothstep(17.,57.,(westernDrop?213.:mirrorDrop?161.:(upper?430.:250.))-world.y));
 if(plunge<157.&&abs(world.y-(westernDrop?56.:mirrorDrop?64.:(upper?300.:118.)))<1.765){
    float distance=plunge+(shortWave.r-.446)*8.+13.*(longWave.b-.48);
    float rush=1.-smoothstep(31.,138.,distance);
    // Boiling water spreads away from each point of impact and
    // slows into curling lanes of foam. Transport two patches of the
    // same flow half a cycle apart, fading each out before it resets.
    float tide=fract(clock*.168);
    vec2 phase=vec2(tide-.5,fract(tide+.5)-.5);
    float blend=smoothstep(.0,.5,abs(phase.x));
    vec2 flow=impact/max(5.,plunge);
    vec2 eddy=vec2(-flow.y,flow.x);
    vec2 pad=impact*.0153+.046*longWave.gr;
    vec3 boil=texture(waterTex,pad*.547+vec2(.0071,-.0092)*clock).rgb;
    vec2 speed=(flow+eddy*.715*(boil.g-.5))*(.076+.253*rush);
    vec2 at=pad+.173*boil.rg+.022*crossWave.rg;
    vec3 chute=mix(texture(waterTex,at-speed*phase.x).rgb,texture(waterTex,at-speed*phase.y).rgb,blend);
    float whirl=chute.b+.146*(wavelet.r-.517)+.08*(shortWave.b-.518);
    float seam=abs(whirl-.528);
    float ring=1.-smoothstep(.006,.046,abs(seam-.102));
    float plume=1.-smoothstep(24.,69.,distance);
    float cap=distance+8.51*(boil.r-.5)+5.93*(chute.b-.58)-3.91*clock;
    float breaker=pow(.5+.5*sin(cap*.478+chute.g*3.153),5.216);
    float cell=smoothstep(.563,.769,whirl-.112*chute.r+.136*boil.b);
    float fringe=clamp(.776*ring+.99*cell,.0,1.);
    float lace=.374*plume+(.213+.579*shortWave.b+.203*breaker)*fringe;
    vec3 teal=mix(vec3(.016,.168,.217),vec3(.077,.377,.386),.263+boil.g*.707)*(.768+.422*vis);
    col=mix(col,teal,rush*(.431+.291*(1.-plume)));
    vec3 white=vec3(.699,.801,.828)*(.731+.302*vis);
    float mass=clamp(rush*(lace+.389*breaker*fringe),0.,1.);
    col=mix(col,white,mass);
    // Air pushed down by the central jets wells back up as a broad
    // collar. The trailing edge is lace, not a separate halo of dots.
    vec2 feet=upper?(world.xz-vec2(304.,-1346.))/.74:world.xz-vec2(250.,-854.);
    if(westernDrop)feet=vec2(392.-world.z,world.x+1099.)/.813;
    if(mirrorDrop)feet=(world.xz-vec2(1104.,-141.))/.487;
    float surgePhase=plumeFront(feet,clock)+.92+1.79*(boil.g-.5)+1.31*(whirl-.52);
    float roll=.5+.5*sin(surgePhase);
    float swim=clamp(roll*roll+.77*(chute.g-.51)+.369*(shortWave.b-.5),0.,1.);
    float lip=smoothstep(.626,.847,swim+.221*ring);
    float foam=smoothstep(.368,.774,whirl+.547*(chute.g-.41)+.163*boil.g);
    float rising=1.-smoothstep(43.,96.,distance+15.21*(chute.b-.5));
    float film=(.091+.721*swim+.234*cell)*foam;
    vec3 chalk=mix(vec3(.518,.657,.714),vec3(.957,.957,.932),.33+.463*foam+.137*roll);
    chalk*=.797+.216*vis;
    vec3 dark=vec3(.052,.232,.264)*(.811+.45*vis);
    col=mix(col,dark,(.263+.459*rising)*rush);
    float surf=rising*(.172+.465*foam+.294*lip)+.648*film+.456*fringe+.232*ring*breaker;
    float flecks=.141*boil.r+.482*shortWave.b+.394*wavelet.b;
    float textureScale=1.-smoothstep(6.,74.,dist);
    float bubbles=.642+.473*smoothstep(.229,.762,flecks);
    float air=1.-exp(-1.081*surf*rush);
    col=mix(col,chalk,air*mix(1.,bubbles,textureScale));
 }
 if(garden>.01){
   float r=length(world.xz-vec2(0.,-70.));
   float weir=min(abs(r-13.34),abs(r-16.29));
   float line=1.-smoothstep(.07,1.25,weir);
   float wave=cos(r*13.-clock*4.28+longWave.b*2.5);
   float disturbance=(1.-smoothstep(14.31,21.69,r))*.342;
   float sheen=.72+.371*vis;
   vec3 blue=vec3(.073,.322,.343)*sheen;
   float spray=smoothstep(.41,.713,shortWave.b*.586+wavelet.g*.56);
   col=mix(col,blue,.276+disturbance);
   col+=vec3(.683,.711,.74)*line*(.194+.539*spray+.071*wave)*sheen;
   col+=.223*flecks;
   // A curved sliver of light runs along the coping. Diffuse
   // skylight cools the middle, clear of the aerated outlets.
   float shallow=smoothstep(20.73,23.02,r);
   float sparkle=smoothstep(.57,.95,shortWave.g+.18*wavelet.r);
   col+=vec3(.069,.118,.114)*(.448+.47*wavelet.g)*(1.-line);
   col+=shallow*vec3(.086,.098,.075)*(.867+.26*vis);
   col+=warmSun*vis*sparkle*.187;
   // Fold the ring onto one eighth of a turn. The impacts are keyed
   // to the lion, paired side outlets and upper medallion on that arc.
   float angle=atan(world.x,world.z+70.)-.329;
   float delta=abs(mod(angle+.39269908,.78539816)-.39269908);
   float a=.39269908-delta;
   vec2 p=vec2(r*cos(a),r*sin(a));
   float large=length(p-vec2(18.607,0.));
   float pair=length(p-vec2(17.921,.876));
   float top=length(r*vec2(cos(delta),sin(delta))-vec2(11.387,0.));
   float radius=world.y>91.?top:min(large*.91,pair*1.194);
   float mask=1.-smoothstep(.05,1.96,radius);
   float edge=radius+.186*(wavelet.b-.51)+.077*(longWave.g-.467);
   float pitch=sin(22.863*edge-8.372*clock);
   float surge=pow(.5+.5*pitch,5.671);
   float white=smoothstep(.268,.637,spray*.332+shortWave.b*.763+.067*pitch);
   float boil=1.-smoothstep(.041,.403,edge);
   col=mix(col,vec3(.814,.911,.974)*(.79+.341*vis),boil*(.318+.691*white));
   col+=vec3(.513,.671,.694)*mask*surge*(.196+.613*white);
   col+=warmSun*mask*pow(max(.0,dot(flicker,normalize(sun-dir))),47.)*spray*.632;

 }
 if(upwelling>.001){
    // The thin lifted crest transmits some of the refracted bed. Mask sky
    // fragments above the real interface, including on sloping rivers.
    vec2 ray=(bend*2.-1.)*lens;
    float h=eye.y+sampleZ*(front.y+ray.x*right.y+ray.y*up.y);
    float opening=1.-smoothstep(-1.82,-.066,h-world.y);
    float k=clamp(upwelling*(.49+.398*opening),0.,1.);
    vec3 light=mix(reflectedColor*vec3(.839,.941,.977),bed*vec3(.587,.881,.893),opening*.638);
    col=mix(col,light,k);
    float edge=pow(max(0.,1.-abs(dot(dir,flicker))),6.);
    float glint=pow(max(dot(wave,sun),0.),47.);
    col+=warmSun*(.20*edge+.413*glint)*(.49*upwelling+.907*filmEdge);
    col+=vec3(.587,.768,.82)*filmEdge*filmEdge;
 }
 col=mix(col,vec3(.841,.938,.976)*(.792+.214*vis),aeration);
 vec3 look=haze(col,world);
 if(sea>.01&&dist>3.&&eye.y<24.){
    // At a swimmer's height, grazing rays travel a long way in sea spray.
    float veil=(1.-smoothstep(.0,.039,abs(dir.y)))*smoothstep(3.,39.,dist);
    vec3 colors=sky(normalize(vec3(dir.x,.032,dir.z)));
    look=mix(look,colors*vec3(.866,.917,.971),veil*.754*sea*(1.-smoothstep(3.,24.,eye.y)));
 }
 result=vec4(look,1.);
}
`;
// The same specimen keeps its colour when the nearby, modelled limbs
// take over. Growth varies gradually within a stand and between neighbours.
// Travelling fronts pass from the sea toward the eastern terraces. The
// swaying leader is evaluated at the tree base in both levels of detail.
// Smaller gusts sample the same field higher up, at a shorter delay.
const wind=EV.world.wind=`uniform vec2 treeLimit;
// Complementary handover for tall trees and narrow lenses. Smaller
// shoots and shadow coverage keep their actual distances in metres.
float timberRange(float reach,float height){
 return max(reach,min(treeLimit.x*height,treeLimit.y));
}
bool localBranches(vec3 p,float reach){
 // Reuse the exact same split for the near branches and the distant
 // silhouette. Both stages see the light centre in world metres.
 vec3 q=p-lightBox.xyz;
 float limit=reach<160.?35.:53.;
 return lightBox.w<=105.&&dot(q,q)<limit*limit;
}
uniform highp sampler2D windTex;
uniform bool windOn;
// Hardware filtering can quantize a steep altitude difference much
// more coarsely than a nearby leaf. Interpolate these samples in metres
// with the same fractions as the detached leaf path.
vec4 windCell(vec3 at){
 ivec2 hi=textureSize(windTex,0)-1;
 vec2 pixel=clamp(coords(at)*vec2(hi+1)-.5,vec2(0.),vec2(hi));
 ivec2 b=ivec2(pixel),d=min(b+1,hi);
 vec2 f=fract(pixel);
 vec4 x=mix(texelFetch(windTex,b,0),texelFetch(windTex,ivec2(d.x,b.y),0),f.x);
 vec4 y=mix(texelFetch(windTex,ivec2(b.x,d.y),0),texelFetch(windTex,d,0),f.x);
 return mix(x,y,f.y);
}
vec3 valleyWind(vec3 at,float lag){
 float t=clock-lag;
 vec2 dir=vec2(.806,-.592);
 float run=dot(at.xz,dir);
 float side=dot(at.xz,vec2(.592,.806));
 // Long, slower pressure pulses split into short eddies as they run
 // up the valley. Use the same travelling field for the grass and
 // the tree above it. Wind turns slightly across the leading flank.
 float seam=sin(.046*side+.213*t+.013*at.y);
 float advect=t-.157*run+.89*seam+.021*at.y;
 float envelope=.5+.5*sin(.276*advect-.016*side+.29*seam);
 float crest=sin(.814*advect+.85*envelope+.488*seam);
 float eddy=sin(1.357*advect+.089*side+.65*crest);
 float gust=.5+.5*crest;
 gust*=gust*(.589+.411*envelope);
 float bend=.146+.744*gust+.137*eddy+.091*seam;
 float lee=sin(.053*side-.488*advect+.684*crest);
 float veer=.214*seam+.126*lee+.097*eddy;
 float exposed=.903+.154*smoothstep(31.,361.,at.y);
 // Use the open wind on ridges and at the outermost leaves. Lower
 // growth is sheltered downwind of dense crowns. A small cross-flow
 // and a more uneven response remain at the edge of the windbreak.
 float energy=.187+.696*gust+.097*eddy+.037*lee;
 veer*=.41+.52*gust;
 if(windOn){
    vec4 site=windCell(at);
    float clearance=smoothstep(2.,23.,at.y-site.b*1020.);
    float trees=site.a*(1.-.93*clearance);
    float speed=site.r*1.328125*(1.-.627*trees);
    float shear=(site.g*255.-128.)/126.;
    bend*=speed;
    veer=veer*speed+bend*(.268*shear+.257*trees*lee);
    energy*=.423+.577*speed;
 }
 return vec3(exposed*(dir*bend+vec2(.592,.806)*veer),energy);
}
// Deflection in metres is attached to the shared junction, regardless
// of which level of detail carries the stem or the leaf at that point.
vec3 branchBend(vec3 p,float flex){
 if(flex<=.0001)return vec3(0.);
 vec3 impulse=valleyWind(p,.198+1.76*flex);
 float recoil=sin(2.43*clock+.197*p.z-.851*impulse.x+.296*p.x-3.1*flex);
 vec2 sway=impulse.xy+vec2(.116,.063)*impulse.z*recoil;
 return flex*vec3(sway.x,-.166*dot(sway,sway)+.088*recoil*impulse.z,sway.y);
}
// A pressure front turns each stiff evergreen shoot about its heel.
// Use the same small rotation for the painted silhouette, needle bases
// and normals. A side wind cannot make the wood longer or shorter.
vec4 pineTurn(vec3 center,vec3 direction,vec3 air,float span,float seed,float pulse){
 float carry=clock-.157*dot(center.xz,vec2(.806,-.592));
 float mass=smoothstep(.372,3.176,span);
 float sweep=sin(carry*(3.081-1.274*mass)+seed*1.731+.367*pulse);
 float sway=.044+.013*mass;
 vec3 force=vec3(air.x,0.,air.y)+air.z*(.263*pulse*vec3(.806,0.,-.592)
      +.164*sweep*vec3(.592,-.393,.806));
 float roll=(.014*pulse+.021*sweep)*(.19+.811*air.z);
 vec3 torque=sway*cross(direction,force)+direction*roll;
 return normalize(vec4(.5*torque,1.));
}
vec3 pineSweep(vec4 turn,vec3 arm){
 vec3 ortho=2.*cross(turn.xyz,arm);
 return arm+turn.w*ortho+cross(turn.xyz,ortho);
}
// A hanging branch swings from its fork. The restoring rate slows with
// length, so short new shoots turn back before their longer neighbours.
// Preserve the length of the falling tangent as the wind lifts the tip.
// Both detail levels use this same motion before any leaf-level flutter.
vec3 willowArc(vec3 anchor,vec3 down,vec3 air,float len,float seed,float phase){
 float period=sqrt(9.81/max(.86,.61*len));
 float gust=clock-.157*dot(anchor.xz,vec2(.806,-.592));
 float drift=gust*period+seed*1.312+.431*sin(phase*.21);
 float crossflow=cos(.617*drift+.273*anchor.z);
 float load=.16+.84*air.z;
 vec2 u=.117*air.xy+vec2(.031,.019)*phase*load;
 u+=load*(vec2(.041,-.025)*sin(drift)+vec2(.021,.032)*crossflow);
 vec2 slope=down.xz+u;
 return vec3(u.x,-sqrt(max(.01,1.-dot(slope,slope)))-down.y,u.y);
}
// Ambient lies between zero and two. Higher bits carry millimetres
// of tip travel without adding another stream to the instance buffer.
float sprayFlex(float tint){return floor(abs(tint)*.5)*.001;}
float sprayTint(float tint){return mod(abs(tint),2.)*sign(tint);}
// Rotate the whole blade about one stem. Applying the same rotation
// to its surface normal keeps the moving highlight on the right side.
void turnBlade(inout vec3 edge,inout vec3 normal,vec3 axis,float angle){
 float s=sin(angle),c=cos(angle);
 edge=c*edge+s*cross(axis,edge)+(1.-c)*axis*dot(axis,edge);
 normal=c*normal+s*cross(axis,normal)+(1.-c)*axis*dot(axis,normal);
}
vec2 leaderShift(vec3 base,float size,float seed,int kind){
 float lag=.12+.022*min(size,35.)+.27*seed;
 vec3 air=valleyWind(base+vec3(0.,size*.731,0.),lag);
 // Larger boles settle more slowly than light stems in a gust.
 float response=(1.383+.391*seed)+.78*(1.-smoothstep(2.,23.,size));
 float recoil=sin(response*clock+.307*base.z-.317*base.x-1.351*lag);
 float softness=kind==3?.019:kind==0?.0123:kind==4?.022:.0156;
 return softness*(.81+.28*seed)*(air.xy+vec2(.178,.083)*recoil*(.213+air.z));
}
`;
// Local pairs of secondary shoots share a moving parent. The two
// bending modes are phase-offset in the wind field by the vertex
// shader. They flutter more at the ends, never at the woody hinge.
// Use precisely the same deformation to sample visible and cast gaps.
EV.world.twigMotion=`in vec2 tremor;
vec2 twigUV(vec2 uv,int tile){
 vec2 cell=vec2(tile%4,tile/4);
 vec2 q=uv*4.-cell;
 float x=q.x-.5;
 bool willow=tile==4||tile==5;
 float hinge=willow?.077:tile>=14?.181:tile==7?.191:tile==6?.247:tile==2?.316:.228;
 float height=willow||tile==7?q.y:1.-q.y;
 // Map the planted hinge through the same margin as the leaves.
 float y=height-(.011+.978*hinge);
 float tip=clamp(1.371*y,-.35,1.);
 float lift=clamp(3.*x*x+1.68*y*y,0.,1.);
 vec2 pulse=tremor;
 if(willow){
    // Adjacent catkins hang at different lengths. An eddy travels
    // down the strand with a delay and a smaller sideways rebound.
    float sway=sin(47.77*x-5.624*y);
    float reach=sin(21.53*x+3.35*y);
    pulse=vec2(pulse.x*(.53+.66*sway)+.45*reach*pulse.y,
               pulse.y*(.466+.33*reach)-.125*pulse.x*sway);
 }else{
    float twist=sin(17.7*x-11.7*y);
    pulse=vec2(.709*pulse.x+.491*twist*pulse.y,
               .535*pulse.y-.402*twist*pulse.x);
 }
 // The displacement goes to zero outside this individual image,
 // including when the close model is replacing a receding spray.
 vec2 edge=clamp(12.7*(min(q,1.-q)-.006),0.,1.);
 vec2 bow=vec2(pulse.x*tip-.61*x*pulse.y,.412*tip*pulse.y+.916*x*pulse.x);
 return uv+(willow?.0077:tile==7||tile>=14?.0031:.0048)*lift*edge*bow;
}`;
// Convert the signed slope on each side of a midrib to the moving
// branch's actual tangent plane. The two coordinates are coverage
// weighted. Avoid dividing by a subpixel stem or a degenerate plane.
EV.world.bladeLight=`vec3 bladeSlope(vec2 pattern,vec3 dp,vec3 dq,vec2 du,vec2 dv){
 vec3 x=dp*dv.y-dq*du.y;
 vec3 y=dq*du.x-dp*dv.x;
 float face=du.x*dv.y-du.y*dv.x<0.?-1.:1.;
 vec2 peak=clamp((pattern-vec2(.703,.5))*vec2(3.367,2.012),vec2(-.94),vec2(.94));
 vec2 len=vec2(dot(x,x),dot(y,y));
 peak*=face*inversesqrt(max(vec2(1.e-19),len));
 return x*peak.x+y*peak.y;
}
float leafMaterial(float y){return smoothstep(.151,.518,y);}
`;
// Use one anchored displacement for the fountain's bark, individual
// twigs and backing crown sprays, even across separate batches.
EV.world.crownMotion=`vec3 fountainBend(vec3 p){
 vec2 offset=p.xz+vec2(0.,70.);
 float rr=dot(offset,offset);
 if(p.y<=106.5||rr>=2360.)return vec3(0.);
 // Long horizontal branches flex close to the plaza too. The centre
 // and roots stay still, even where a gust hits an exposed high tip.
 float radius=sqrt(rr);
 float height=smoothstep(107.,143.,p.y);
 float reach=smoothstep(3.,28.,radius+.237*(p.y-115.));
 float open=smoothstep(106.5,120.,p.y);
 float load=reach*open*(.437+.563*height)*(1.-smoothstep(43.,48.58,radius));
 if(load<=0.)return vec3(0.);
 // Carry a pressure front up the tree. The heavier wood responds
 // after the blades. Neighbouring tips also twist about the trunk
 // together, then relax as the crown unloads.
 vec3 wind=valleyWind(p,.722+.506*load+.156*height);
 float along=dot(offset,vec2(.806,-.592));
 float crosswind=dot(offset,vec2(.592,.806));
 float cycle=1.672*clock-.164*along-.536*height+.059*crosswind;
 float rebound=sin(cycle-.818*wind.y+.27*sin(.769*cycle));
 float turn=sin(.762*cycle-.68-.132*crosswind);
 vec2 bend=wind.xy+vec2(.096,-.162)*rebound*wind.z;
 bend+=vec2(offset.y,-offset.x)*(.0069*turn*wind.z);
 float dip=-.022*dot(bend,offset)-.107*dot(wind.xy,wind.xy)+.094*wind.z*rebound;
 return vec3(bend.x,dip,bend.y)*(.423*load);
}
`;
const treeColour=EV.world.treeColour=`// At altitude, narrow spires grow in stands, with broader specimens
// on open benches. Apply the same aspect to actual limbs and to all
// five projections, including reflected and sun-facing silhouettes.
float spreadOf(int k,float r,vec3 p){
   float span=.859+.271*fract(r*41.);
   if(k==0){
      float altitude=smoothstep(98.,289.,p.y);
      float biome=.5+.285*sin(.037*p.x+.036*p.z)+.215*sin(.071*p.z-.047*p.x);
      float narrow=clamp(.574*biome+.782*fract(r*18.139+.031*p.x),0.,1.);
      // On the valley floor, slender young stands follow the folds of
      // the slope. Isolated leaders spread wider at their outer edge.
      float spur=sin(.016*p.x+.031*p.z-.019*p.y)+.63*cos(.051*p.x-.018*p.z);
      float stand=smoothstep(-1.16,1.036,spur+1.461*(fract(r*27.43)-.5));
      float low=1.-.313*stand*(.691+.309*biome);
      span*=mix(low,.967-.403*narrow,altitude);
   }else if(k==1){
      // Stands cross the light in bands. An upright young trunk stays
      // narrow beside a spreading, solitary old tree in the same stand.
      float aspect=sin(.039*p.x+.027*p.z)+.71*cos(.082*p.z-.057*p.x);
      float spindle=smoothstep(-.714,1.094,aspect+.971*(fract(r*64.78)-.5));
      span*=1.-.291*spindle*(.653+.347*fract(71.286*r));
   }
   return span;
}
vec3 treeColour(int k,float r,vec3 p){
 float stand=sin(.021*p.x-.029*p.z+.009*p.y);
 float v=clamp(.53+.217*stand+.674*(fract(r*9.37+.047*p.x)-.5),0.,1.);
 vec3 color=mix(vec3(.177,.328,.184),vec3(.359,.442,.174),v);
 if(k==0){
    color=mix(vec3(.131,.242,.154),vec3(.261,.338,.141),v);
    float lee=smoothstep(-.914,.929,sin(.033*p.x+.017*p.z)+.471*cos(.053*p.x-.036*p.z));
    color*=mix(vec3(.804,.961,1.094),vec3(1.192,1.086,.939),lee);
    float peak=smoothstep(112.,276.,p.y);
    float bank=sin(.044*p.x-.031*p.z-.017*p.y);
    float lime=clamp(.434+.263*bank+.22*stand+.69*(fract(22.*r)-.5),0.,1.);
    vec3 glaucous=mix(vec3(.122,.209,.133),vec3(.288,.334,.113),lime);
    color=mix(color,glaucous,peak*.896);
 }
 if(k==4)color=mix(vec3(.208,.342,.159),vec3(.392,.467,.171),v);
 if(k==1){
    float shelter=sin(.032*p.x+.026*p.z)+.536*cos(.081*p.z-.039*p.x);
    float age=smoothstep(-1.143,1.171,shelter+.746*(fract(31.68*r)-.5));
    color*=mix(vec3(.911,.913,.772),vec3(1.123,1.039,1.117),age);
    color=mix(color,mix(vec3(.423,.257,.121),vec3(.591,.418,.171),v),smoothstep(.874,.992,r));
 }
 if(k==2)color=mix(vec3(.884,.494,.454),vec3(.971,.736,.661),v);
 if(k==3)color=mix(vec3(.203,.354,.167),vec3(.377,.462,.199),v);
 float vigour=.5+.5*sin(6.28*r-.31*p.x+.273*p.z);
 color*=mix(vec3(.842,.943,.973),vec3(1.041,1.057,.968),vigour);
 return color*(.842+.294*r);
}
// Project each painted crown and its modelled branches onto one
// plane through the root. A ray through both surfaces sees the same
// offset even at the edge of a wide view or in a lake reflection.
flat out vec4 treePlane;
void registerTree(vec3 root,float size,bool moving){
 vec3 c=root-eye;
 float inv=1./max(size,.01);
 treePlane=vec4(dot(c,right)*inv,dot(c,up)*inv,dot(c,front)*inv,float(moving));
}`;
const transfer=EV.world.treeCoverage=`flat in vec4 treePlane;
float crownCover(vec3 p,float seed){
 vec2 pixel=gl_FragCoord.xy;
 float jitter=fract(dot(floor(pixel*.25),vec2(.414,.683)));
 float fine=fract(52.982*fract(dot(pixel,vec2(.06711,.00583)))+seed+.702*jitter);
 if(treePlane.w==0.)return fine;
 float height=.5*resolution.y/max(.001,lens.y*treePlane.z);
 float level=smoothstep(26.,118.,height);
 if(level<=0.)return fine;
 vec3 d=p-eye;
 vec2 q=vec2(dot(d,right),dot(d,up))*(treePlane.z/max(.01,dot(d,front)))-treePlane.xy;
 // Let clusters appear and close together, keeping some fine holes
 // through each group. No time signal or frame-dependent random seed.
 vec2 a=q*vec2(48.,73.)+seed*vec2(119.271,259.337);
 vec2 b=sin(a+vec2(1.78,-1.43)*cos(a.yx*.67));
 float leaf=sin(dot(q,vec2(147.,-166.))+seed*73.41+1.173*b.x);
 float bundle=.329*b.x+.271*b.y+.184*leaf;
 float portion=.831*level;
 float value=mix(fine-.5,bundle,portion);
 // Distribute the sum across the full interval. Clipping the ends
 // would change a patch of leaves all at once at either draw limit.
 float x=value/(.5+.284*portion);
 float u=1.-x*x;
 float center=max(0.,1.-2.7*abs(level-.61));
 float lift=u*(.5+u*(.375+.3125*u*center));
 return .5+.5*x*(1.+min(1.,2.35*level)*lift);
}`;
// Project the same four elevations used across the river onto a
// terrain-aligned sheet. This distant shadow is made once per sun angle.
// Coordinates and aspect come from the immutable forest planting.
const canopyCast=`layout(location=0) in vec3 base;
layout(location=1) in vec3 tree;
uniform float forestRadius;
out vec2 st;
flat out vec4 aspect;
flat out vec4 bearing;
${treeColour}
void main(){
 int k=int(tree.y);
 float r=tree.z;
 float scale=tree.x;
 float h=scale*(k==1||k==2?1.16:k==3?1.086:k==4?1.083:1.);
 float w=scale*spreadOf(k,r,base)*(k==0?.694:k==4?1.007:k==3?.857:.93);
 if(forestRadius<160.)w*=k==0?.915:k==4?.955:.853;
 vec2 horizontal=-normalize(sun.xz);
 vec2 plane=textureLod(surfaceTex,coords(base),0.).rg*2.-1.;
 vec3 n=vec3(plane.x,sqrt(max(.016,1.-dot(plane,plane))),plane.y);
 float pitch=dot(n,sun)/max(.31,n.y);
 float ray=length(sun.xz)/max(.171,pitch);
 float weight=smoothstep(-.175,.19,pitch)*smoothstep(1.74,6.1,h);
 float phi=r*83.131+base.z*.347;
 vec2 axis=shadowX.xz;
 vec2 yaw=mat2(cos(phi),sin(phi),-sin(phi),cos(phi))*axis;
 float roll=mod(atan(yaw.y,yaw.x)*1.2732395447,8.);
 float first=floor(roll),second=mod(first+1.,8.);
 int id=k==4?6:(r>.53&&k!=2?(k==0?5:(k==1?4:7)):k);
 bearing=vec4((float(id)+.5)*.125,first,second,smoothstep(.036,.964,fract(roll)));
 float high=smoothstep(.464,1.,sun.y);
 aspect=vec4(yaw,high,weight);
 vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
 st=vec2(q.x,1.-q.y);
 float balance=k==0?.536:k==3?.729:k==4?.547:.652;
 vec2 axisLean=vec2(.021*cos(phi),.048*sin(phi*.4));
 float height=mix(q.y,balance,high);
 float span=mix(h*ray,sqrt(w*w+h*h*ray*ray),high);
 vec2 delta=(q.x-.5)*w*axis+horizontal*((q.y-.5)*span+h*ray*mix(.5,balance,high));
 vec2 p=base.xz+delta+scale*height*axisLean;
 gl_Position=vec4((p+vec2(0.,-272.))/2048.,0.,1.);
 if(weight<=.0)gl_Position=vec4(2.,2.,.0,1.);
}`;
const canopyShade=`in vec2 st;
flat in vec4 aspect;
flat in vec4 bearing;
out float shade;
float viewCover(float row){
  float flip=row<4.?1.:-1.;
  vec2 q=vec2(bearing.x,(mod(row,4.)+.5)*.2);
  vec2 limit=vec2(.14);
  vec2 tile=vec2(.125*flip,.2);
  return textureGrad(crownsTex,q+(st-.5)*tile,clamp(dFdx(st),-limit,limit)*tile,clamp(dFdy(st),-limit,limit)*tile).a;
}
void main(){
 float m=mix(viewCover(bearing.y),viewCover(bearing.z),bearing.w);
 if(aspect.z>0.){
    vec2 q=mat2(aspect.x,aspect.y,-aspect.y,aspect.x)*(st-.5);
    vec2 uv=vec2(bearing.x,.9)+clamp(q,-.473,.473)*vec2(.125,.2);
    float top=texture(crownsTex,uv).a*(1.-smoothstep(.419,.498,length(q)));
    m=mix(m,top,aspect.z);
 }
 float rim=1.-smoothstep(.423,.507,max(abs(st.x-.5),abs(st.y-.5)));
 shade=aspect.w*rim*smoothstep(.076,.866,m);
}`;
const treeVert=`layout(location=0) in vec3 base;
layout(location=1) in vec3 tree;
out vec2 leaf;
out vec3 world;
out vec3 tint;
out float shine;
out vec3 crown;
out vec3 planView;
flat out vec4 forelight;
flat out vec4 turns;
float heading(float frame){
   return (mod(frame,4.)+.5)*(frame<4.?1.:-1.);
}
flat out vec4 distantTree;
flat out vec4 frond;
out vec2 canopyLight;
// This pass borrows the same three bands of crown cover that cast
// long shadows on the ground. Follow the sun up the local slope.
float intercept(vec2 uv,float height,float stepSize,float rise){
   vec3 cover=textureLod(stoneOrmTex,uv,.0).rgb;
   float h=height+stepSize*rise;
   vec3 crossSection=1.-smoothstep(vec3(2.7,8.6,15.4),vec3(8.7,17.9,29.6),vec3(h));
   return min(1.,dot(cover,crossSection));
}
vec2 canopyOpening(vec3 surface,float y,float h,float overhead){
   vec2 side=surface.rg*2.-1.;
   float norm=sqrt(max(.057,1.-dot(side,side)));
   float sky=sun.y/max(.12,length(sun.xz));
   vec2 ray=normalize(sun.xz);
   float slope=clamp(dot(side,ray)/norm,-.8,1.28);
   float rise=max(.0,sky+slope);
   vec2 at=coords(base)*vec2(1.,.5)+vec2(0.,.5);
   vec2 field=ray*vec2(1.,.5)/4096.;
   float height=h*mix(.085+.796*y,.764,overhead);
   float first=intercept(at+field*8.,height,8.,rise);
   float second=intercept(at+field*17.,height,17.,rise);
   float third=intercept(at+field*31.,height,31.,rise);
   float shelter=textureLod(stoneOrmTex,at,1.96).a;
   float openSun=(1.-.642*first)*(1.-.527*second)*(1.-.416*third);
   return vec2(openSun,shelter);
}

flat out vec4 exposure;
uniform float forestRadius;
${treeColour}
${wind}
void main(){
 int k=int(tree.y);
 float r=tree.z;
 float dist=atlas.z>0.?303.:distance(shadowMode?lightBox.xyz:eye,base);
 float phase=fract(r*19.19+dot(base.xz,vec2(.143,.173)));
 // Turn only when the observer moves relative to this crown. A pan, a
 // change of lens or a roll with the eye held still cannot move a branch.
 // A reflected eye gets its own bearing. Map and light are orthographic.
 float pivot=k==0?.536:k==3?.729:k==4?.547:.652;
 float h=tree.x*(k==1||k==2?1.16:k==3?1.086:k==4?1.083:1.);
 vec3 toTree=base-eye+vec3(0.,h*pivot,0.);
 vec3 view=toTree/max(.001,length(toTree));
 float level=length(view.xz);
 vec3 axis=shadowMode?shadowX:atlas.z>0.?right:level>.00001?
    vec3(-view.z,0.,view.x)/level:vec3(1.,0.,0.);
 vec3 pitch=cross(axis,view);
 float overhead=shadowMode||atlas.z>0.?0.:smoothstep(.368,.931,-view.y);
 registerTree(base,tree.x,dist<timberRange(forestRadius,tree.x));
 distantTree=vec4(shadowMode||atlas.z>0.?1.:smoothstep(.624,.887,dist/timberRange(forestRadius,tree.x)-.113*phase),phase,overhead,float(k));
 // Fade out the outer edge of the forest before its draw limit.
 if(!shadowMode&&atlas.z==0.){
   float limit=k==4?670.:3450.;
   distantTree.x*=1.-smoothstep(limit*.89,limit,dist);
}
 vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));
 float spread=spreadOf(k,r,base);
 // The lite models have fewer side shoots. Use the fixed forest
 // radius to match them even as the renderer switches frame quality.
 float w=tree.x*spread*(k==0?.694:k==4?1.007:k==3?.857:.93);
 if(forestRadius<160.)w*=k==0?.915:k==4?.955:.853;
 float phi=r*83.131+base.z*.347;
 vec2 shift=leaderShift(base,tree.x,r,k);
 vec2 lean=vec2(.021*cos(phi),.048*sin(phi*.4))+shift;
 // A sunlit flank can keep its lower boughs while the shaded side
 // thins. Project the leader motion onto the same image-space axis
 // for the branch tips, including during a shadow render.
 exposure=vec4(fract(r*71.286),dot(shift,axis.xz),sin(phi),length(shift));
 // Pivot towards the actual centre of the foliage as the view climbs.
 // A high view sees the spread across the crown, not a full trunk.
 vec3 raised=vec3(0.,h*pivot,0.)+pitch*((q.y-.5)*w);
 world=base+axis*((q.x-.5)*w)+mix(vec3(0.,h*q.y,0.),raised,overhead);
 float hinge=mix(q.y,pivot*pivot,overhead);
 world.xz+=tree.x*hinge*lean;
 gl_Position=projectPoint(world);
 if(distantTree.x<=0.||(k==4&&dist>670.)||dist>3450.||shadowMode&&(dist>lightBox.w*2.+150.||localBranches(base,forestRadius)))gl_Position=vec4(2.,2.,2.,1.);
 int idx=k==4?6:(r>.53&&k!=2?(k==0?5:(k==1?4:7)):k);
 leaf=mix(vec2(.003),vec2(.997),vec2(q.x,1.-q.y));
 // Four rows of side elevations, then a plan view.
 // Follow the planted tree's yaw as the camera circles the hillside.
 vec2 yaw=mat2(cos(phi),sin(phi),-sin(phi),cos(phi))*axis.xz;
 float hub=k!=3?0.:idx==3?.0486:-.0446;
 frond=vec4(mat2(cos(phi),sin(phi),-sin(phi),cos(phi))*shift,hub*yaw.x,hub);
 float bearing=mod(atan(yaw.y,yaw.x)*1.2732395447,8.);
 float first=floor(bearing);
 turns=vec4((float(idx)+.5)*.125,heading(first),heading(mod(first+1.,8.)),smoothstep(.036,.964,fract(bearing)));
 vec2 plan=mat2(yaw.x,yaw.y,-yaw.y,yaw.x)*vec2(q.x-.5,.5-q.y);
 planView=vec3(plan,float(idx));
 vec2 solar=vec2(dot(axis,sun),dot(pitch,sun));
 vec2 glance=mat2(yaw.x,yaw.y,-yaw.y,yaw.x)*vec2(solar.x,-solar.y);
 forelight=vec4(vec2(solar.x,-sun.y),glance*vec2(.125,.2))*.036;
 tint=treeColour(k,r,base);
 vec3 surface=textureLod(surfaceTex,coords(base),1.).rgb;
 shine=sunMask(coords(base),surface.b);
 canopyLight=vec2(1.,0.);
 if(!shadowMode&&distantTree.x>0.&&windOn)canopyLight=canopyOpening(surface,q.y,h,overhead);
 vec3 surfaceUp=mix(vec3(0.,1.,0.),pitch,overhead);
 float side=(q.x-.5)*dot(axis,sun)*mix(k==0?3.32:2.12,2.,overhead);
 crown=vec3(side+(q.y-mix(.604,.5,overhead))*dot(surfaceUp,sun)*2.16,q);
}`;
const treeProfile=`flat in vec4 distantTree;
flat in vec4 frond;
in vec2 leaf;
in vec3 crown;
flat in vec4 exposure;
flat in vec4 turns;
// Interpolate between adjacent elevations of the same branches. The
// reverse bearings share the opposite silhouettes with the x axis
// reversed. The same pair also casts the directional shadow.
vec4 elevation(float yaw,vec2 q,vec2 dx,vec2 dy){
   vec2 size=vec2(sign(yaw)*.125,.2);
   vec2 st=vec2(turns.x,abs(yaw)*.2)+(q-.5)*size;
   return textureGrad(crownsTex,st,dx*size,dy*size);
}
vec4 fromAngle(vec2 q,vec2 dx,vec2 dy){
   vec4 a=elevation(turns.y,q,dx,dy);
   vec4 b=elevation(turns.z,q,dx,dy);
   // Let the tips on one branch come into view before the next.
   // Without this variation whole rows of cutouts cross the coverage
   // threshold together on the same degree of a long orbit.
   vec2 reach=q-.5;
   float arc=dot(reach,reach);
   float limb=sin(78.2*arc+16.4*q.y+distantTree.y*11.);
   float high=sin(46.33*q.y-13.71*q.x+limb*1.19);
   // A long spruce arm and the spray at its end should cross the
   // visibility threshold together. Keep the variation within a whorl.
   float variation=distantTree.w==3.?.413*limb+.554*high:.218*limb+.156*high;
   float mixAngle=turns.w+variation*turns.w*(1.-turns.w);
   return mix(a,b,mixAngle);
}
vec2 branchUV(){
 float seed=distantTree.y;
 vec2 q=crown.yz;
 vec2 envelope=q*(1.-q);
 vec2 bend=vec2((seed-.5)*(.42-q.y),(q.x-.5)*(.5-seed));
 vec2 uv=leaf+envelope*q.y*bend*vec2(.852,1.375);
 if(distantTree.w==0.){
   // Keep the shadow attached to the same gaps in the crown. Vary the
   // leader, yearly spacing and amount of droop, anchored at the bole.
   float solar=exposure.x-.5;
   float chance=fract(seed*317.131)-.5;
   float spoke=q.x-.5;
   float annual=sin(q.y*14.63+exposure.z*7.18);
   float flank=clamp(.729+solar*1.241+exposure.z*.441,0.,1.);
   float flex=exposure.y*(.639+.361*sin(clock*1.913+q.y*5.724+seed*31.4));
   float strength=spoke*(.421+flank*.34);
   float pinch=spoke*(.229*solar+.341*chance*q.y+.059*annual);
   uv.x+=4.*envelope.x*(pinch+.074*exposure.z*q.y*q.y+flex*q.y*.82);
   float shorten=(.354*solar+.342*chance+.066*annual)*.417;
   uv.y+=2.5*envelope.y*(shorten+strength*(.119*exposure.z+1.724*flex));
   return clamp(uv,.005,.995);
 }else if(distantTree.w!=3.){
   // Individual broadleaf silhouettes retain a crook below the first
   // fork. Growth at the two sides of a light gap is rarely balanced.
   // Both deflections vanish at the root. The same coordinates drive
   // the light pass, including through the handover from modelled wood.
   float x=leaf.x-.5,y=q.y;
   float age=exposure.x-.5,lean=exposure.z;
   float lift=smoothstep(.124,.562,y);
   float channel=fract(59.147*seed)-.5;
   float turn=sin(8.473*y+7.361*lean+11.74*seed);
   float tier=sin(9.19*x+1.14*turn+5.45*age);
   float gap=.313*age+.118*turn+.321*channel*y;
   float crook=lean*.122+.179*channel+.041*turn;
   // Younger flexible ends catch a crest after the supporting wood.
   // Keep the movement in proportion to the gust at this trunk.
   float wave=sin(clock*2.173-6.32*y+5.21*x+seed*53.17);
   float gust=exposure.y*(.821+.276*wave)-.29*exposure.w*wave;
   float tip=lift*(.322+1.37*abs(x));
   vec2 walk=vec2(gust*1.69,.759*exposure.w*wave-2.56*x*gust)*tip;
   vec2 width=vec2(y*crook+x*gap*lift,
                .395*channel+lift*(.344*x*lean+.067*tier+.039*turn));
   uv=mix(leaf,uv,.374)+envelope*(width+walk);
   return clamp(uv,.005,.995);
 }else{
   // The trunk already follows its leader. The feathered crown starts
   // where the bent stem ends, above the bare length of the trunk.
   // Let the outer leaflets catch the wind after the base of each rib.
   vec2 rib=q-vec2(.5+frond.z,.697);
   float reach=length(rib);
   float tip=smoothstep(.086,.405,reach)*smoothstep(.18,.496,q.y);
   float age=seed*12.05+rib.x*9.62+rib.y*6.83;
   float drift=sin(clock*1.897+age-4.632*reach);
   float ripple=sin(clock*3.726-11.13*reach+1.46*age);
   float trail=dot(rib,vec2(.59,-.78));
   vec2 sway=vec2(-exposure.y*(.72+.259*drift),.281*exposure.y*trail);
   sway+=exposure.w*vec2(rib.y,-rib.x)*(.877*drift+.428*ripple);
   uv+=sway*tip;
 }
 return clamp(uv,.003,.997);
}`;
const treeFrag=transfer+treeProfile+`
in vec3 world;
in vec3 tint;
in float shine;
in vec3 planView;
flat in vec4 forelight;
in vec2 canopyLight;
// A view from the air sees the same wind in the horizontal frame of
// each planted tree. Keep the centre and the atlas border at rest.
vec2 crownWind(vec2 p){
   float kind=distantTree.w;
   vec2 arm=p-vec2(frond.w,0.);
   float reach=length(arm);
   float lift=smoothstep(.082,.414,reach);
   float mask=1.-smoothstep(.403,.491,max(abs(p.x),abs(p.y)));
   float phase=11.91*distantTree.y+.81*exposure.x+dot(arm,vec2(8.11,4.74));
   float lag=sin(phase+clock*1.917-6.241*reach);
   float curl=sin(phase*1.774+clock*3.618-10.982*reach);
   // Soft palms rake further through a gust than compact spruce tips.
   float bend=kind==3.?.751:kind==0.?.344:.498;
   vec2 across=vec2(-arm.y,arm.x)*exposure.w;
   return p-(frond.xy*(1.+lag*.318)+across*(lag+.537*curl))*bend*lift*mask;
}
out vec4 result;
void main(){
 // Even a subpixel tree should sample a single crown. Keep several
 // samples across the atlas cell at the coarsest visible mip.
 vec2 limit=vec2(.14);
 float overhead=distantTree.z;
 vec2 q=crown.yz;
 // Vary exposed lobes between trees. The curve is zero on each atlas
 // boundary and at the base where the trunk meets its contact shadow.
 vec2 uv=branchUV();
 float pitch=max(length(dFdx(q)),length(dFdy(q)));
 // Plan projections rotate over the pixel grid. Filter these more
 // generously than the upright silhouettes on the horizon.
 float sampling=mix(.646,.812,smoothstep(.014,.093,pitch));
 vec2 dx=clamp(dFdx(uv)*sampling,-limit,limit);
 vec2 dy=clamp(dFdy(uv)*sampling,-limit,limit);
 vec4 foliage=fromAngle(uv,dx,dy);
 // Sample one branch towards the projected sun, at the same mip level
 // as the visible leaves. A deeper or more exposed fork faces the light.
 // This stays fixed to the crown during a slow pan, including reflection.
 vec2 sampleSide=clamp(uv+forelight.xy,.006,.994);
 vec4 next=fromAngle(sampleSide,dx,dy);
 if(overhead>.001){
    vec2 cell=vec2(.125,.2);
    vec2 topBranch=crownWind(planView.xy);
    vec2 uvTop=cell*(vec2(floor(planView.z+.5)+.5,4.5)+clamp(topBranch,-.484,.484));
    float planWidth=.792+.107*smoothstep(.013,.11,pitch);
    vec2 tx=cell*clamp(dFdx(topBranch)*planWidth,-.14,.14);
    vec2 ty=cell*clamp(dFdy(topBranch)*planWidth,-.14,.14);
    vec4 top=textureGrad(crownsTex,uvTop,tx,ty);
    vec2 beside=forelight.zw+cell*topBranch;
    vec4 pick=textureGrad(crownsTex,uvTop+forelight.zw,tx,ty);
    pick*=1.-smoothstep(.457,.499,max(abs(beside.x/cell.x),abs(beside.y/cell.y)));
    float mask=1.-smoothstep(.457,.503,max(abs(planView.x),abs(planView.y)));
    foliage=mix(foliage,top*mask,overhead);
    next=mix(next,pick*mask,overhead);
 }
 float relief=foliage.b/max(.251,foliage.a)-next.b/max(.17,next.a);
 float through=clamp(11.86*relief+.897*(foliage.a-next.a),-1.,1.);
 // At less than twelve pixels wide, individual forks become subpixel.
 float detail=(1.-smoothstep(.027,.142,pitch))*smoothstep(.115,.829,foliage.a);
 float edge=1.-smoothstep(.17,.826,next.a);
 // At very low resolution a partly covered corner can survive alpha
 // testing as a whole bright pixel. Round the cut ends of the canopy
 // from its own span, retaining the narrow leader of a conifer.
 float granular=smoothstep(.026,.143,pitch);
 vec2 side=q-vec2(.5,mix(distantTree.w==0.?.473:.641,.5,overhead));
 vec2 span=side*vec2(1.,mix(distantTree.w==0.?.742:1.196,.983,overhead));
 float reach=length(span);
 float crownEdge=smoothstep(.296,.497,reach)*smoothstep(.383,.853,foliage.g/max(.257,foliage.a));
 float rimFilter=granular*smoothstep(.381,.521,reach)*crownEdge;
 foliage*=1.-.912*rimFilter;
 // A two-metre arm may be much thinner than a pixel. Protect the
 // continuity of the wood without fattening the outer green sprays.
 float stem=(1.-smoothstep(.218,.879,foliage.g/max(.13,foliage.a)))*
            (1.-smoothstep(.357,.705,foliage.a));
 float fineBranch=stem*.671;
 if(distantTree.w!=3.){
    float thinGrowth=1.-smoothstep(.393,.662,foliage.a);
    fineBranch+=thinGrowth*((distantTree.w==0.?.153:.124)+.212*stem);
 }
 foliage*=1.+fineBranch*(1.-granular);
 if(foliage.a<.351)discard;
 if(distantTree.x<1.){
    float d=crownCover(world,distantTree.y);
    if(distantTree.x<=d)discard;
 }
 vec2 l=clamp(foliage.rg/foliage.a,0.,1.);
 vec3 pigment=tint;
 if(distantTree.w==2.){
    float petals=smoothstep(.29,.853,l.r);
    pigment=mix(vec3(.417,.331,.214),pigment,.234+.716*petals);
 }
 vec3 wood=vec3(.313,.243,.161)*(.772+.67*l.r+.147*exposure.x);
 vec3 albedo=mix(wood,pigment,l.g);
 float sh=(.145+.855*shine)*mix(.367,1.,occlusion(world,1.3));
 // Crossfade from the detailed local shadow to the forest horizon.
 vec3 cell=abs(lightCoord(world));
 float remote=smoothstep(.739,1.,max(cell.x,max(cell.y,cell.z)));
 float neighbours=canopyLight.y;
 sh*=mix(1.,canopyLight.x,remote);
 float facing=dot(normalize(world-eye),sun);
 float trans=pow(max(0.,facing),3.512);
 float density=smoothstep(.109,.881,mix(q.y,.902,overhead));
 float full=smoothstep(.35,.81,foliage.a);
 // Split the sunward and shaded sides in world light. Preserve the
 // fine brightness from the painted twig layers inside that envelope.
 float normalLight=clamp(crown.x-.488*facing,-1.,1.);
 normalLight*=1.-.583*granular;
 float raking=clamp(.711*through+.757*normalLight-.123*facing,-1.,1.);
 float value=(.618+.498*mix(normalLight,raking,.672*detail*l.g))*(.419+.554*density);
 float thin=smoothstep(.43,.83,l.r)*l.g;
 vec3 sky=vec3(.506,.604,.717)*(.634+.398*density)*(.631+.574*l.r);
 sky+=vec3(.041,.057,.046)*neighbours;
 vec3 direct=warmSun*value*(.123+2.271*l.r*l.r);
 // The flat upper side of a distant conifer whorl can catch
 // sunlight across the entire tier. Scatter within the needle sprays
 // before weighting the grazing rim, as individual combs would.
 float needle=distantTree.w==0.?l.g:0.;
 direct*=1.-needle*(.079+.326*smoothstep(.539,.934,l.r));
 // Break up the flat band of colour between neighbouring whorls.
 // Use the needle layers' depth rather than the shape of the cutout.
 float fringeLight=.5+.5*through;
 float sprayHigh=clamp((l.r-.574)*3.42,-.79,1.);
 float tuft=detail*needle*(.47*sprayHigh+.24*through);
 vec3 shoot=mix(vec3(.824,.94,1.082),vec3(1.138,1.057,.827),fringeLight);
 albedo*=mix(vec3(1.),shoot*(1.+.514*tuft),needle*detail);
 sky*=1.+needle*detail*(.103+.133*sprayHigh);
 vec3 c=albedo*(sky+direct*sh)*(.763+.347*l.r);
 c+=sh*thin*(1.-.293*needle)*value*warmSun*(pigment*(.104+.733*trans)+vec3(.093,.068,.028)*trans);
 c*=.752+.248*full;
 // A band of direct light catches the sunward shoulders of a crown.
 // Scatter only through the leaf mask, leaving small branches dark.
 float newGrowth=smoothstep(.379,.972,density)*smoothstep(.253,.892,l.r);
 float bough=smoothstep(-.273,.767,raking)*(.361+.639*detail);
 float late=1.-smoothstep(.32,.69,sun.y);
 float rim=thin*edge*max(bough,.41)*detail;
 c+=sh*warmSun*late*(pigment*l.g*newGrowth*(.227+.485*bough)+rim*.125);
 c*=mix(vec3(1.),vec3(.813,.893,.962),l.g*(1.-.742*newGrowth));
 c+=detail*l.g*(1.-.469*needle)*sh*warmSun*(.137*edge*thin+.039*smoothstep(.588,.911,through));
 // Below one pixel per leaf cluster, the crown gathers soft skylight
 // from its neighbours. Reserve the sharp glints for the close view.
 float remoteLeaf=smoothstep(.052,.276,pitch)*l.g;
 vec3 diffused=albedo*(vec3(.594,.714,.825)+warmSun*sh*(.412+.46*value));
 c=mix(c,diffused,remoteLeaf*(.28+.267*neighbours));
 c*=1.-(.135*granular+.139*overhead)*crownEdge;
 // The south-facing cap sees the open sky and the lower canopy
 // catches diffuse cool green from neighbouring crowns.
 float fringe=smoothstep(.131,.427,reach)*granular*l.g;
 c=mix(c,albedo*vec3(.603,.715,.767),fringe*.41);
 // Below the scale of the whorls, integrate the light falling on
 // their common outer surface. Narrow firs have a steep flank, broad
 // crowns a rounded shoulder. Let the sheltered lower shoots fall
 // into the stand's shadow without losing the open side of the tree.
 float standView=smoothstep(.029,.121,pitch)*l.g;
 float reliefLight=crown.x*(1.31+.51*needle)-.461*facing;
 float leading=smoothstep(-.31,.831,reliefLight+.249*through);
 float top=smoothstep(.16,.91,mix(q.y,.87,overhead));
 float tip=smoothstep(.32,.96,mix(q.y,.62,overhead))*needle;
 float flank=clamp(leading*(.383+.691*top)+.130*tip,.0,1.);
 vec3 fill=vec3(.457,.567,.704)*(.647+.366*top)*(1.-.193*neighbours);
 vec3 key=vec3(1.31,1.131,.827)*warmSun*(.041+1.124*flank)*sh;
 vec3 group=albedo*(fill+key)*(.719+.441*l.r+.062*through);
 group+=warmSun*(.031+.055*trans)*tip*flank*sh;
 // Read the mass of the crown behind its exposed fingertips.
 // Height, opposing clusters and the sun-facing seam all follow the
 // branch projection. The silhouette is shared with the shadow caster.
 float crownView=standView*float(distantTree.w==1.||distantTree.w==2.);
 if(crownView>.0){
    float age=exposure.x-.5;
    vec2 limb=span+vec2(.053*exposure.z,.036*age);
    float axis=dot(limb,vec2(.913,.407));
    float lobe=sin(17.43*axis+8.21*age+2.65*limb.y)*sin(limb.y*14.23+3.96*age);
    float terrace=clamp(.54+.304*lobe+.312*through,.0,1.);
    float open=smoothstep(-.437,.641,reliefLight+.379*through+.237*(terrace-.5));
    float growth=smoothstep(.126,.967,mix(q.y,.849,overhead));
    float depth=.47+.517*growth;
    float highlight=(.071+open*.969)*(.831+.419*terrace);
    vec3 scatter=vec3(.436,.562,.728)*depth*(1.-.137*neighbours);
    vec3 canopy=albedo*(scatter+warmSun*sh*highlight*vec3(1.343,1.251,.862))*depth;
    canopy+=albedo*sh*open*warmSun*(.124+.411*trans);
    group=mix(group,canopy,.822);
    group*=mix(1.067,.714,smoothstep(.201,.521,reach-.031*lobe));
    if(distantTree.w==2.)group*=mix(vec3(.623,.706,.652),vec3(1.,.968,.959),open*growth);
 }
 c=mix(c,group,standView*(.614+.247*needle));
 result=vec4(haze(leafExposure(c),world),1.);
}`;
const skyVert=`out vec2 uv;void main(){
 uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.;
 gl_Position=vec4(uv,.999999,1.);
}`;
const skyFrag=`in vec2 uv;out vec4 result;
// Project the cloud field onto a curved high layer, using the same
// axes as the reflected sky. The sun-facing cuts receive warm edge light.
vec3 vapor(vec3 dir,vec3 base){
 if(dir.y<.02||atlas.z>0.)return base;
 float forward=max(0.,dot(dir,sun));
 float daylight=pow(forward,4.2);
 float skyHeight=dir.y+.089;
 vec2 p=dir.xz*vec2(.184,.193)/skyHeight+clock*vec2(.000131,-.000083);
 mat2 wind=mat2(.762,.648,-.648,.762);
 vec2 offset=sun.xz*.016;
 float drift=textureLod(waterTex,p*.289+vec2(.083,.184),2.19).b;
 vec2 twist=textureLod(waterTex,p*.778,1.17).rg;
 p+=.076*(twist-.5)+.027*drift;
 float shape=cloud(p);
 float facing=cloud(p+offset);
 float bright=textureLod(waterTex,p*.69+offset*2.44,.91).b;
 float detail=cloud(wind*(p*2.384+.203*twist));
 float volume=.611*shape+.251*drift+.188*detail;
 float clearing=smoothstep(181.,399.,eye.y)*smoothstep(.147,.315,sun.y)*(1.-daylight)*(moonlit()?0.:1.);
 float edge=smoothstep(.491,.577,volume-clearing*.068);
 float ceiling=smoothstep(.013,.098,dir.y)*(1.-smoothstep(.291,.847,dir.y));
 float l=.63*volume+.29*facing+.12*bright;
 float light=exp(-4.7*max(.0,l-.37));
 float change=clamp(3.36*(shape-facing)+1.57*(facing-bright),-.63,.77);
 float w=pow(max(.0,1.-abs(volume-.529)*7.),2.)*daylight;
 float layer=clamp(change*.62+light*1.264,.124,1.282);
 vec3 shade=mix(vec3(.531,.584,.679),vec3(.677,.565,.547),daylight);
 vec3 warm=mix(vec3(1.064,1.009,.927),vec3(1.33,.971,.65),daylight);
 vec3 lit=mix(shade,warm,layer*.811)+vec3(.254,.219,.173)*w;
 float dusk=1.-smoothstep(.138,.317,sun.y);
 lit*=mix(vec3(1.),vec3(.954,.923,.942),dusk);
 if(moonlit()){
   vec3 cloudColor=vec3(.058,.107,.163)*(.664+.867*layer);
   cloudColor+=vec3(.161,.237,.349)*daylight*(.347+.973*layer+.237*w);
   return mix(base,cloudColor,edge*ceiling*.836);
 }
 vec3 sky=mix(base,lit,edge*ceiling*.942);
 return sky+daylight*vec3(1.,.657,.288)*(.092*layer)*ceiling;
}
void main(){
 vec3 d=normalize(front+right*uv.x*lens.x+up*uv.y*lens.y);
 vec3 rgb=sky(d);
 if(moonlit()&&d.y>.044){
    // Stereographic coordinates avoid a seam at north or at the zenith.
    // Each pin of light has a fixed position and a filtered footprint.
    vec2 plane=d.xz/(1.+d.y)*127.;
    vec3 seed=fract(floor(plane).xyx*vec3(.10317,.28433,.45761));
    seed+=dot(seed,seed.yzx+23.549);
    vec3 j=fract((seed.xxy+seed.yzz)*seed.zyx);
    vec2 offset=fract(plane)-(.152+.696*j.xy);
    float a=clamp(133.*lens.y/(max(1.,resolution.y)*(1.+d.y)),.019,.137);
    float size=.034+.052*pow(j.z,11.);
    float variance=a*a+size*size;
    float star=exp(-dot(offset,offset)/variance)*size*size/variance;
    float dark=smoothstep(.066,.284,d.y)*(1.-smoothstep(.274,.899,dot(d,sun)));
    rgb+=mix(vec3(.717,.832,1.),vec3(1.,.933,.828),j.x)*star*dark*smoothstep(.62,.998,j.z);
 }
 vec3 mixed=vapor(d,rgb);
 // Prevent the overlying cloud field from doubling the solar image.
 float disc=smoothstep(.998067,.999957,dot(d,sun));
 result=vec4(mix(mixed,rgb,disc),1.);
}
`;
// Using only the last mip biases the reading towards the middle
// of odd-sized textures. A change of render resolution could then
// cause a visible flash. Meter a regular grid of broad patches on
// the three vertices of the full-screen pass, with capped highlights.
const metering=`out vec2 uv;
flat out float meter;
void main(){
 uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.;
 gl_Position=vec4(uv,.999999,1.);
 meter=.5;
 if(atlas.z==0.){
    const int cells=8;
    float level=max(0.,log2(min(resolution.x,resolution.y)/float(cells)));
    float sum=0.;
    for(int i=0;i<cells*cells;i++){
       vec2 point=(vec2(float(i%cells),float(i/cells))+.5)/float(cells);
       vec3 c=textureLod(sceneTex,point,level).rgb;
       sum+=clamp(dot(c,vec3(.243,.671,.086)),0.,1.26);
    }
    meter=sum/float(cells*cells);
 }
}`;
const wetLens=`// A small meniscus forms on the lens as it enters or leaves the water.
// Start with the interpolated height of the real surface. Bend colour
// and depth together so the clipped edge moves with the ripples.
uniform vec4 lensPlane;
float lensWetness(){
 // A wide view can need a short near plane even when the lens is
 // already clear of the waves. Fade the film of water by immersion.
 return 1.-max(smoothstep(.626,.784,clipScale),smoothstep(.32,.792,abs(eye.y-immersion.x)));
}
// A thin film breaks into separate drops as the lens emerges. One
// column per possible drop keeps this constant-cost on a narrow screen.
// The contact line holds for a moment, then weight overcomes adhesion.
// Larger beads release sooner and accelerate toward a terminal speed.
vec4 bead(vec2 st,vec2 fit,float scale,float t,float seed){
 vec2 q=st*fit*scale;
 float column=floor(q.x);
 vec3 r=fract((column+seed)*vec3(.10312,.08127,.11947));
 r+=dot(r,r.yzx+19.19);
 r=fract((r.xxy+r.yzz)*r.zyx);
 float slip=max(0.,t-(.044+.43*(1.-r.x)+.18*r.z));
 float drain=(.42+1.33*r.x)*slip*slip/(.42+slip)*max(.16,up.y);
 float start=.085+.95*r.y;
 float bend=.036*sin(9.*drain+r.z*6.);
 vec2 at=vec2(column+.266+.467*r.z+bend,(start-drain)*fit.y*scale);
 float radius=.076+.104*r.x;
 vec2 d=(q-at)/radius;
 // A moving bead carries a slightly pointed tail above its round lip.
 float fall=smoothstep(.0,.31,slip);
 d.y/=1.+fall*(.41+.75*smoothstep(.0,1.7,d.y));
 d.x*=1.+.35*clamp(d.y,-.3,1.7)*fall;
 float size=dot(d,d);
 float cover=(1.-smoothstep(.48,1.22,size))*(1.-smoothstep(.69+.54*r.z,1.34+.54*r.z,t));
 vec2 refractUV=-d*radius/(scale*fit)*(.68+.36*size);
 vec2 light=vec2(dot(right,sun),dot(up,sun))*.29+vec2(-.15,.49);
 float highlight=1.-smoothstep(.01,.24,dot(d-light,d-light));
 float rim=smoothstep(.32,.88,size);
 return vec4(refractUV,.35*highlight+.12*rim-.076,cover);
}
vec4 runoff(vec2 st){
 float t=entryPoint.w;
 float force=-entryVelocity.w;
 float edge=max(abs(st.x-.5),abs(st.y-.5));
 float clear=smoothstep(.023,.296,eye.y-entryPoint.y+.179*(st.y-.5));
 float fade=smoothstep(.229,.416,edge)*smoothstep(.0,.128,t)*clear;
 if(force<=0.||t>1.89||fade<=0.)return vec4(st,0.,0.);
 vec2 fit=lens/min(lens.x,lens.y);
 float seed=fract(dot(entryPoint.xz,vec2(.01483,.02301)))*47.;
 vec4 a=bead(st,fit,6.84,t,seed);
 vec4 b=bead(st,fit,14.72,t,seed+23.617);
 vec4 drop=a.w>b.w?a:b;
 float weight=drop.w*fade*min(1.,.256+force*1.43);
 return vec4(clamp(st+weight*drop.xy,0.,.99999),drop.z,weight);
}
vec4 meniscus(vec2 st){
 float reach=lensWetness();
 vec3 direction=front+right*(2.*st.x-1.)*lens.x+up*(2.*st.y-1.)*lens.y;
 vec3 point=eye+direction*.75*clipScale;
 float level=immersion.x;
 if(lensPlane.w>.5)level=lensPlane.x+dot(lensPlane.yz,point.xz-eye.xz);
 else level+=localSwell(point.xz,level);
 if(entryExtent>0.)level+=waveMask(point.xz)*(entryWave(length(entryOffset(point.xz))).x+patter(point.xz).x);
 float span=level-point.y;
 float band=1.-smoothstep(.021,.127,abs(span));
 vec3 normal=vec3(-lensPlane.y,1.,-lensPlane.z);
 vec2 grade=1.5*clipScale*vec2(lens.x*dot(right,normal),lens.y*dot(up,normal));
 float key=st.x*min(1.27,lens.x)+.21*st.y;
 vec2 wave=textureLod(waterTex,vec2(key*.176+.013*clock,.093*st.y-.025*clock),2.731).rg-.5;
 float curve=.013*sin(9.1*key+clock*2.17+.77*wave.g)+.007*cos(28.*key-1.7*clock)+.021*wave.r;
 vec2 refractUV=-grade/max(.138,dot(grade,grade))*curve;
 refractUV*=band*reach;
 return vec4(clamp(st+refractUV,.0001,.9999),span-dot(grade,refractUV),level-eye.y);
}
`;
EV.world.pickLens=common+wetLens;
// The ceiling, screens and tatami use the same oblique opening as
// the illuminated haze, in metres from the centre of the lake room.
const shoji=EV.world.shoji=`vec2 latticeRay(){
 return vec2(.172+.148*sun.z,.462+.602*sun.y);
}
float paperGate(vec2 h,float blur){
 float frame=smoothstep(1.18-blur,1.42+blur,h.y)*(1.-smoothstep(10.17-blur,10.294+blur,h.y));
 frame*=1.-smoothstep(17.26-blur,18.42+blur,abs(h.x));
 float rail=smoothstep(.38-blur,.53+blur,abs(h.y-7.748));
 float join=abs(mod(h.x+1.884,3.768)-1.884);
 float post=smoothstep(.054-blur,.243+blur,join);
 vec2 slat=abs(fract((h-vec2(.0,.106))/vec2(.942,1.034)+.5)-.5);
 float lattice=smoothstep(.011-blur,.074+blur,min(slat.x,slat.y));
 float fine=1.-smoothstep(.041,.327,blur);
 return frame*(.213+.787*rail)*mix(.61,1.,post)*mix(.811,.093+.907*lattice,fine);
}
`;
const post=shoji+`in vec2 uv;
flat in float meter;
uniform float focusDistance,aperture;
uniform vec2 hoverCode;
uniform bool featurePass;
float visibleAt(ivec2 p){
  float code=texelFetch(sceneTex,clamp(p,ivec2(0),ivec2(resolution)-1),0).a*255.;
  return 1.-step(.45,abs(code-hoverCode.x));
}
vec3 outlineFeature(vec3 col){
  ivec2 p=ivec2(gl_FragCoord.xy);
  float here=visibleAt(p);
  int stepPx=max(1,int(round(hoverCode.y*1.25)));
  ivec2 dx=ivec2(stepPx,0),dy=dx.yx;
  float ax=visibleAt(p+dx)+visibleAt(p-dx)+visibleAt(p+dy)+visibleAt(p-dy);
  float diag=visibleAt(p+dx+dy)+visibleAt(p+dx-dy)+visibleAt(p-dx+dy)+visibleAt(p-dx-dy);
  float blend=(ax+diag*.579)*.15833;
  float edge=abs(here-blend);
  // Luminous inside rim, a fine dark keyline on its outside and a
  // subtle warm fill. Open arches and foreground occluders stay clear.
  bool region=hoverCode.x>=33.;
  float strength=region?.56:1.;
  vec3 light=vec3(1.,.866,.528);
  col=mix(col,vec3(1.,.718,.318),here*(region?.047:.106));
  col=mix(col,vec3(.069,.111,.088),(1.-here)*smoothstep(.04,.22,edge)*.93*strength);
  return mix(col,light,smoothstep(.017,.25,edge)*mix(.41,.99,here)*strength);
}
out vec4 result;
vec4 baseSample(sampler2D tex,vec2 p){return textureLod(tex,p,0.);}
float luma(vec3 c){return dot(c,vec3(.243,.671,.086));}
// The same point can land between pixels hundreds of times during a slow
// turn. Integrate those views in screen space. Use the old viewing depth
// to discard newly revealed surfaces and cap the contribution of
// highlights or independently moving objects.
uniform float historyWeight;
uniform vec4 oldRight,oldUp,oldFront;
float packedDepth(float z){return log2(max(1.,1.+z))/14.;}
vec3 reproject(vec3 col,vec2 p,vec3 at,float edge){
  vec4 pt=vec4(at,1.);
  float z=dot(oldFront,pt);
  vec2 st=.5+.5*vec2(dot(oldRight,pt),dot(oldUp,pt))/max(.01,z);
  if(z<.4||any(greaterThan(abs(st-.5),vec2(.499))))return col;
  vec4 prior=textureLod(mirrorTex,st,0.);
  float depth=abs(packedDepth(z)-prior.a);
  float confidence=1.-smoothstep(.0043,.021,depth);
  vec3 delta=prior.rgb-col;
  float error=dot(abs(delta),vec3(.24,.63,.13));
  float speed=length((st-p)*resolution);
  float motion=1.-.33*smoothstep(6.,23.,speed);
  float contrast=smoothstep(.045,.53,edge);
  float certainty=1.-smoothstep(.088+.039*contrast,.267+.145*contrast,error);
  // Keep thin accents legible in motion after bilinear reprojection.
  float detail=luma(baseSample(sceneTex,p).rgb-textureLod(sceneTex,p,1.).rgb);
  delta+=vec3(.103*clamp(detail,-.144,.144));
  float limit=.051+.118*contrast;
  return col+clamp(delta,-limit,limit)*(historyWeight*confidence*motion*certainty);
}
vec3 antialias(vec2 p,out float edge){
 vec2 one=1./resolution;
 vec3 m=baseSample(sceneTex,p).rgb;
 float y=luma(m);
 float nw=luma(baseSample(sceneTex,p-one*.66).rgb);
 float se=luma(baseSample(sceneTex,p+one*.66).rgb);
 float sw=luma(baseSample(sceneTex,p+vec2(-one.x,one.y)*.66).rgb);
 float ne=luma(baseSample(sceneTex,p+vec2(one.x,-one.y)*.66).rgb);
 float hi=max(max(nw,ne),max(sw,se)),lo=min(min(nw,ne),min(sw,se));
 edge=hi-lo;
 if(edge<.06)return m;
 vec2 line=vec2(sw+se-nw-ne,nw+sw-ne-se);
 vec2 d=clamp(line/(min(abs(line.x),abs(line.y))+.04),vec2(-5.),vec2(5.))*one;
 vec3 a=.5*(baseSample(sceneTex,p-d*.19).rgb+baseSample(sceneTex,p+d*.19).rgb);
 vec3 b=.5*a+.25*(baseSample(sceneTex,p-d*.5).rgb+baseSample(sceneTex,p+d*.5).rgb);
 return mix(m,luma(b)<lo||luma(b)>hi?a:b,.76);
}
vec3 cameraPoint(vec2 st){
 float z=viewDepth(textureLod(depthTex,st,0.).r);
 return vec3((st*2.-1.)*lens,1.)*z;
}
// Reconstruct the visible hemisphere from the closest neighbouring depths.
// Reject the far side of an edge rather than painting a black outline there.
vec4 contact(vec2 st,vec3 pt){
 if(pt.z>376.)return vec4(0.);
 vec2 pixel=1./resolution;
 vec3 l=pt-cameraPoint(st-vec2(pixel.x,0.)),r=cameraPoint(st+vec2(pixel.x,0.))-pt;
 vec3 b=pt-cameraPoint(st-vec2(0.,pixel.y)),t=cameraPoint(st+vec2(0.,pixel.y))-pt;
 vec3 dx=abs(l.z)<abs(r.z)?l:r;
 vec3 dy=abs(b.z)<abs(t.z)?b:t;
 vec3 n=normalize(cross(dy,dx));
 float radius=clamp(pt.z*.056,.51,6.83);
 vec2 span=min(vec2(29.)*pixel,vec2(radius)/(pt.z*2.*lens));
 float turn=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 vec2 ray=vec2(cos(turn),sin(turn));
 float dark=0.;
 int count=economy?6:12;
 for(int i=0;i<12;i++){
   if(i>=count)break;
   float step=(float(i)+.6)/float(count);
   vec2 q=st+span*ray*(.106+.894*step*step);
   vec3 v=cameraPoint(q)-pt;
   float d=length(v);
   float horizon=max(0.,dot(n,v)/max(d,.0001)-.112);
   dark+=horizon*(1.-smoothstep(radius*.26,radius*1.18,d));
   ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
 }
 // Individual tufts on the island guardian occupy less than a pixel.
 // Soften the resulting depth noise, keeping contact at the stone base.
 vec3 offset=(eye-vec3(1010.,35.62,1360.))+right*pt.x+up*pt.y+front*pt.z;
 float fur=smoothstep(.72,2.,offset.y)*(1.-smoothstep(16.3,17.4,offset.y))
          *(1.-smoothstep(126.,160.,dot(offset.xz,offset.xz)));
 float strength=min(.3,dark*(1.248/float(count)))*(1.-smoothstep(223.,376.,pt.z))*(1.-.682*fur);
 return vec4(n,strength);
}
// The closest samples on each axis already give us a normal for
// contact shading. Reuse that normal to light the visible side of
// a leaf, stone, step or railing. Fade as the lamps shrink to pixels.
uniform highp sampler2D lampTex;
float lanterns(vec3 pt,vec3 normal){
 if(pt.z>364.||immersion.y>=1.)return 0.;
 vec3 p=eye+right*pt.x+up*pt.y+front*pt.z;
 ivec2 bin=ivec2(floor(p.xz*(1./16.)))+128;
 if(any(lessThan(bin,ivec2(0)))||any(greaterThanEqual(bin,ivec2(256))))return 0.;
 ivec2 range=ivec2(texelFetch(lampTex,bin,0).xy);
 if(range.y==0)return 0.;
 vec3 face=right*normal.x+up*normal.y+front*normal.z;
 float light=0.;
 for(int j=0;j<range.y;j++){
    int idx=j+range.x;
    vec4 lamp=texelFetch(lampTex,ivec2(idx&255,idx>>8),0);
    vec3 r=lamp.xyz-p;
    float d2=dot(r,r);
    float span=d2/(lamp.w*lamp.w);
    if(span>=1.)continue;
    float inv=inversesqrt(d2+.064);
    float facing=max(0.,dot(face,r)*inv);
    float cap=smoothstep(-.997,.124,r.y*inv);
    float weight=(1.-span)*(1.-span)/(1.+span*18.);
    light+=weight*(.31+.82*facing)*(.317+.683*cap);
 }
 float reach=1.-smoothstep(193.,364.,pt.z);
 return (1.-exp(-light*2.62))*reach;
}

// Integrate sunlight in a thin bank of cool air. A coarse elevation
// sample under each step keeps the layer tied to the real valley floor.
// Long rays stop at the opaque depth before fog can appear in front of
// the near edge of a clearing. The underwater pass reuses this slot.
vec3 valleyMist(vec3 c,vec3 pt){
 if(pt.z<126.||immersion.y>0.||eye.y>1567.)return c;
 vec3 ray=right*pt.x+up*pt.y+front*pt.z;
 float reach=min(length(ray),2680.);
 vec3 dir=normalize(ray);
 if(dir.y>.63)return c;
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 float s=max(.0,dot(sun,dir));
 vec3 glow=mix(vec3(.771,.794,.827),vec3(1.062,.823,.616),pow(s,2.301));
 float phase=.122+.84*pow(s,5.381);
 // The west basin scatters light through a layer of fine suspended
 // dust. Measure the length of the ray through its elliptical volume,
 // clipped to the first visible surface so a close tree stays in focus.
 vec3 f=vec3(.00146,.00656,.00172);
 vec3 rel=(eye-vec3(-972.,262.,-595.))*f;
 vec3 ds=dir*f;
 float sq=dot(ds,ds);
 float mid=-dot(ds,rel)/sq;
 float b=mid*mid-(dot(rel,rel)-1.)/sq;
 if(b>0.){
    float chord=sqrt(b);
    float first=max(58.,mid-chord),last=min(reach,mid+chord);
    float span=max(.0,last-first);
    vec3 q=eye+dir*mix(first,last,.417);
    float concentration=clamp(1.-dot((q-vec3(-972.,262.,-595.))*f,(q-vec3(-972.,262.,-595.))*f),.0,1.);
    float top=1.-smoothstep(243.,451.,q.y);
    // Wisps taper into the high desert. Weight the optical depth
    // near the rim, keeping the mesa legible from the coast.
    vec2 dustUV=q.xz*.00135+clock*vec2(.0013,-.00067);
    float swath=textureLod(waterTex,dustUV,1.23).b;
    float clouds=textureLod(waterTex,dustUV*2.77+q.y*.00184,1.67).b;
    float concentrationMask=smoothstep(.006,.94,concentration);
    float density=(.018+.67*concentrationMask)*(.321+.841*top)*(.222+.845*swath+.553*clouds);
    float rim=smoothstep(-.486,.727,dot(normalize(vec3(-.756,.254,-.694)),dir));
    float lengthWeight=smoothstep(104.,836.,reach);
    float desert=1.-exp(-span*density*(.000269+.00044*rim));
    float westLight=pow(max(.0,-dir.x*.871-dir.z*.557),1.779);
    float down=1.-smoothstep(.163,.601,sun.y);
    float low=1.-smoothstep(-.044,.459,dir.y);
    float scatter=clamp((.347+westLight)*rim*low+.528*s,0.,1.);
    vec3 distant=mix(vec3(.36,.402,.529),vec3(.64,.628,.634),low*.686);
    vec3 amber=mix(vec3(.863,.837,.788),vec3(1.067,.763,.525),.33+.67*down);
    vec3 skylight=mix(distant,amber,scatter);
    float falloff=mix(1.,.152,smoothstep(.67,1.,dir.y))*smoothstep(92.,258.,reach);
    c=mix(c,skylight,desert*falloff*(.17+.83*lengthWeight)*(1.-.797*smoothstep(182.,443.,eye.y)));
 }
 int steps=economy?7:15;
 float amount=0.;
 float shade=0.;
 float cloudDepth=0.;
 float base=reach/float(steps);
 for(int i=0;i<15;i++){
    if(i>=steps)break;
    float d=(float(i)+.416+.168*jitter)*base;
    vec3 samplePt=eye+dir*d;
    vec2 uv=coords(samplePt);
    if(max(abs(uv.x-.5),abs(uv.y-.5))>.498||samplePt.y<23.||samplePt.y>532.)continue;
    vec3 ground=textureLod(wallTex,uv,1.76).rgb;
    float relief=samplePt.y-ground.r*1020.;
    float roof=1.-smoothstep(312.,477.,samplePt.y);
    float land=smoothstep(8.,61.,ground.r*1020.);
    float fog=.311+.67*ground.g;
    vec2 st=samplePt.xz*vec2(.00126,.00194)+clock*vec2(.00066,-.000377);
    float f=textureLod(waterTex,st,1.07).b;
    float v=textureLod(waterTex,st*2.81+samplePt.y*vec2(.0005,.00114),2.06).b;
    float g=.802*f+.337*v;
    float w=relief-34.-(g-.513)*118.;
    float shape=exp(-.027*abs(w))*(.22+.914*smoothstep(.424,.724,g));
    float weight=shape*roof*land*(.766+fog)*smoothstep(108.,621.,d);
    amount+=weight;
    shade+=weight*ground.b;
 }
 float l=shade/max(amount,.001);
 float veil=1.-exp(-amount*base*.001154);
 float elevation=smoothstep(169.,427.,eye.y);
 float density=min(.302,veil)*smoothstep(126.,291.,pt.z)*(1.-.827*elevation);
 float clearing=smoothstep(638.,1222.,eye.z)*smoothstep(131.,272.,eye.y);
 density*=1.-.76*clearing;
 // The upper cloud cuts across the northern shoulders. Sample just
 // the interval inside it, clipped at the first opaque surface. Keep
 // this count fixed as the moving renderer changes quality levels.
 if(pt.z>175.&&min(eye.z,eye.z+ray.z)< -493.){
   vec3 scale=1./vec3(2400.,221.,744.);
   vec3 delta=(eye-vec3(230.,397.,-1237.))*scale;
   vec3 stepDir=dir*scale;
   float a=dot(stepDir,stepDir),b=dot(delta,stepDir);
   float disc=b*b-a*(dot(delta,delta)-1.);
   if(disc>.0){
     float enter=max(0.,(-b-sqrt(disc))/a);
     float leave=min(length(ray),(-b+sqrt(disc))/a);
     if(leave>enter){
       float stride=(leave-enter)/6.;
       for(int i=0;i<6;i++){
         float t=enter+(.5+float(i))*stride;
         vec3 p=eye+dir*t;
         vec3 offset=delta+stepDir*t;
         float layer=1.-smoothstep(.33,1.,dot(offset,offset));
         vec2 uv=coords(p);
         if(max(abs(uv.x-.5),abs(uv.y-.5))>.495)continue;
         float gap=p.y-textureLod(wallTex,uv,1.49).r*1020.;
         vec2 q=p.xz*vec2(.000923,.00171)+clock*vec2(.00061,-.00032);
         float front=textureLod(waterTex,q+vec2(.552,.193),1.73).b;
         float detail=textureLod(waterTex,q*3.37+p.y*vec2(.00036,-.00113),1.21).b;
         float w=.66*front+.34*detail;
         float slope=1.-smoothstep(196.,371.,gap);
         // Layered mountain cloud, broken around the waterfall and the
         // high footpath. A narrow underside settles on shaded slopes.
         float band=textureLod(waterTex,q*.43+vec2(.377,.825),2.18).b;
         float cape=1.-smoothstep(68.,387.,abs(p.x-279.));
         float roof=381.+(band-.512)*216.+(w-.517)*193.;
         float ribbon=p.y-roof;
         float high=exp(-abs(ribbon)*.028)+.37*exp(-abs(ribbon+98.+83.*(w-.5))*.042);
         high*=smoothstep(.271,.586,band*.716+.284*detail)*(1.-.53*cape);
         cloudDepth+=high*smoothstep(.359,.686,w)*layer*slope*
                      smoothstep(-25.,67.,gap)*smoothstep(51.,298.,t);
       }
       float opacity=1.-exp(-cloudDepth*stride*.0119);
       vec3 silver=mix(vec3(.742,.828,.94),vec3(1.,.928,.837),.387+.571*s);
       c=mix(c,silver,opacity*(.55+.111*elevation)*smoothstep(175.,402.,pt.z));
     }
   }
 }
 return mix(c,glow*(.781+.137*l+phase*.228),density);
}
uniform bool enclosed;
// Integrate light through a thin layer of airborne dust. Each sample is
// tested from the same sun that lights the path, trees and shutters.
vec3 shafts(vec3 c,vec3 pt){
 if(enclosed||immersion.y>0.||pt.z<3.1)return c;
 vec3 ray=right*pt.x+up*pt.y+front*pt.z;
 float lengthToSurface=length(ray);
 vec3 direction=ray/max(.01,lengthToSurface);
 float beam=dot(direction,sun);
 float phase=smoothstep(.171,.998,beam);
 if(phase<=.001||eye.y>670.)return c;
 float extent=min(167.,lengthToSurface);
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 vec3 start=lightCoord(eye)*.5+.5;
 vec3 finish=lightCoord(eye+direction*extent)*.5+.5;
 int taps=economy?6:12;
 vec3 delta=(finish-start)/float(taps);
 float air=.0;
 float open=.0;
 for(int j=0;j<12;j++){
   if(j>=taps)break;
   float u=float(j)+.27+.46*jitter;
   vec3 q=start+delta*u;
   float inBox=max(max(abs(q.x-.5),abs(q.y-.5)),abs(q.z-.5));
   float weight=(1.-smoothstep(.373,.49,inBox))*(1.-.444*u/float(taps));
   if(weight<.006)continue;
   float sunlit=texture(shadows,q-vec3(0.,0.,.000046));
   open+=weight*sunlit;
   air+=weight;
 }
 float mass=.00071*extent*(1.-smoothstep(210.,647.,eye.y));
 float forward=pow(phase,2.)*(.49+.792*pow(phase,7.4));
 vec3 sunlight=mix(vec3(.938,.723,.516),vec3(1.21,.911,.607),phase);
 vec3 attenuation=(.437+.714*phase)*max(vec3(.0),sunlight-.809*c);
 vec3 light=attenuation*forward*(open-.125*air);
 return c+light*mass*(2.064/float(taps));
}
vec3 scatterLight(vec2 st,vec3 pt){
 float side=dot(sun,front);
 vec3 result=vec3(0.);
 if(side>.6){
   vec2 uv=.5+.5*vec2(dot(sun,right),dot(sun,up))/(side*lens);
   vec2 difference=uv-st;
   float effect=smoothstep(.62,.97,side)*exp(-length(difference*lens)*3.31);
   float jitter=fract(dot(gl_FragCoord.xy,vec2(.8127,.673)));
   float occlusion=0.;
   for(int i=0;i<11;i++){
      vec2 q=st+difference*((float(i)+jitter)*.0621);
      float d=textureLod(depthTex,clamp(q,.002,.998),0.).r;
      occlusion+=smoothstep(.99921,.99994,d);
   }
   result=vec3(1.,.643,.345)*effect*occlusion*.0146;
 }
 return result;
}
// Haze in the enclosed gallery. Integrate several short samples along
// the camera ray, stopping at the first opaque surface. Match the angled
// line of each aperture rather than drawing a stripe across the screen.
vec3 airLight(vec3 pt,vec2 uv){
 if(reflecting)return vec3(0.);
 vec3 zen=eye-vec3(1250.,70.178,170.);
 if(max(abs(zen.x),abs(zen.z))<21.23&&zen.y<11.546){
   vec3 ray=right*pt.x+up*pt.y+front*pt.z;
   float len=min(length(ray),47.);
   vec3 dir=normalize(ray);
   vec2 slope=latticeRay();
   vec2 start=zen.zy+slope*(18.769-zen.x);
   vec2 delta=dir.zy-slope*dir.x;
   // Clip against both the room and the window, then integrate along
   // this visible section. Keep the narrow top row separate from the
   // sliding panels, even as the camera walks through the threshold.
   vec3 o=vec3(start,zen.x);
   vec3 v=vec3(delta,dir.x);
   vec3 plane0=(vec3(-18.6,1.,-3.31)-o)/(v+vec3(.0000001));
   vec3 plane1=(vec3(18.6,10.53,18.79)-o)/(v+vec3(.0000001));
   vec3 mins=min(plane0,plane1),maxs=max(plane0,plane1);
   float enter=max(0.,max(max(mins.x,mins.y),mins.z));
   float last=min(len,min(min(maxs.x,maxs.y),maxs.z));
   float beam=0.;
   if(last>enter){
      float wide=length(delta)*(last-enter);
      int n=int(clamp(13.+wide*1.2,15.,economy?21.:34.));
      float stepSize=(last-enter)/float(n);
      for(int i=0;i<34;i++){
         if(i>=n)break;
         float d=enter+(float(i)+.5)*stepSize;
         vec2 hit=start+delta*d;
         float x=zen.x+dir.x*d;
         float penumbra=.041+.014*(18.77-x)+.27*wide/float(n);
         float amount=paperGate(hit,penumbra);
         float high=smoothstep(3.77,9.22,hit.y);
         float distance=smoothstep(-2.1,17.91,x);
         float leaf=.671+.221*sin(.794*hit.x-1.647*hit.y)+.105*cos(.431*hit.y+.314*hit.x);
         beam+=amount*leaf*(.132+.868*high*high)*distance;
      }
      beam*=stepSize*(.021+.019*smoothstep(.119,.471,sun.y));
   }
   // Follow the incense rising from the charcoal bowl and drifting into
   // the side light. The near and far bounds clip it at the first solid.
   vec3 censer=zen-vec3(9.18,2.676,7.36);
   vec3 bottom=(vec3(-1.,-.082,-1.327)-censer)/(dir+vec3(.000001));
   vec3 top=(vec3(5.46,6.832,2.838)-censer)/(dir+vec3(.000001));
   vec3 lo=min(bottom,top),hi=max(bottom,top);
   float first=max(0.,max(max(lo.x,lo.y),lo.z));
   float end=min(len,min(min(hi.x,hi.y),hi.z));
   float wisp=0.;
   if(end>first){
      int n=economy?15:26;
      float stepSize=(end-first)/float(n);
      for(int j=0;j<26;j++){
         if(j>=n)break;
         vec3 p=censer+dir*(first+(float(j)+.5)*stepSize);
         float y=max(.0,p.y);
         float t=y*1.15-clock*.563;
         float turn=2.82*y+.67*cos(t);
         float r=.125+.097*y;
         vec2 drift=vec2(.724,.168)*y*smoothstep(-.282,2.417,y);
         vec2 curl=vec2(cos(turn),sin(t*1.58+.9*y));
         vec2 axis=p.xz-drift-r*curl*(.143+.917*smoothstep(.0,1.274,y));
         if(dot(axis,axis)>8.*r*r)continue;
         vec2 swirl=textureLod(waterTex,vec2(.074*t,.163*axis.x+.131*axis.y)+.082*p.xz,2.817).rb;
         vec2 q=axis/r+(.31+1.071*smoothstep(.026,.921,y))*(swirl-.5);
         float d=dot(q,q);
         float thin=exp(-d*2.467)*(.57+.51*swirl.x)*(1.731-.961*smoothstep(.071,1.532,y));
         float billow=exp(-d*.783)*smoothstep(.23,.841,swirl.y)*.584;
         wisp+=smoothstep(-.017,.13,y)*(1.-smoothstep(3.873,6.334,y))*(thin+billow);
      }
      wisp=1.-exp(-wisp*stepSize*.786);
   }
   return vec3(1.,.806,.613)*(len*.000392+beam)+vec3(.756,.699,.627)*wisp;
 }
 vec3 kiva=eye-vec3(-900.,180.,-430.);
 if(dot(kiva.xz,kiva.xz)<1218.&&kiva.y<14.6){
   // Intersect the line of sight with the oblique cylinder of light
   // under the smoke hole. A short visible interval still gets all
   // twelve samples, with no screen-space dither across the beam.
   vec3 ray=right*pt.x+up*pt.y+front*pt.z;
   float len=min(length(ray),44.);
   vec3 d=normalize(ray);
   vec2 slope=vec2(-.098,.134);
   vec2 origin=kiva.xz+slope*(11.7-kiva.y);
   vec2 g=d.xz-slope*d.y;
   float a=max(dot(g,g),.0000001);
   float b=dot(origin,g);
   float disc=b*b-a*(dot(origin,origin)-13.49);
   float sy=(d.y<.0?-1.:1.)/max(abs(d.y),.00001);
   vec2 caps=(vec2(-.5,11.9)-kiva.y)*sy;
   float halfChord=sqrt(max(.0,disc));
   float begin=max(max(.0,min(caps.x,caps.y)),(-b-halfChord)/a);
   float end=min(min(len,max(caps.x,caps.y)),(-b+halfChord)/a);
   float room=1.-smoothstep(26.,34.8,length(kiva.xz));
   room*=1.-smoothstep(10.348,14.512,kiva.y);
   float beam=0.;
   if(end>begin){
      float ds=(end-begin)/12.;
      vec2 across=normalize(vec2(.794,.602));
      float strands=1.-smoothstep(.166,.619,abs(dot(g,across))*ds);
      for(int i=0;i<12;i++){
         float u=begin+(float(i)+.5)*ds;
         vec2 h=origin+g*u;
         float height=kiva.y+u*d.y;
         float radius=length(h);
         float edge=1.-smoothstep(2.395,3.665,radius);
         float grains=textureLod(waterTex,h*.127+vec2(.003,.001)*clock,2.741).r;
         float comb=dot(h,across);
         float dust=.647+.218*grains+.116*cos(3.267*comb+.239*h.x);
         dust+=strands*(.113*cos(8.719*comb+.512*grains)+.065*cos(12.711*comb-.231*h.y));
         float fill=.284+.716*smoothstep(-.3,9.27,height);
         beam+=edge*dust*fill*(1.-smoothstep(10.326,11.856,height));
      }
      beam*=ds;
   }
   vec3 sunDust=vec3(1.,.791,.547)*(.041+.039*smoothstep(.02,.71,sun.y));
   return room*(sunDust*beam+vec3(.753,.812,.922)*(.000739*len));
 }
 vec3 arch=eye-vec3(620.,331.171,-953.238);
 if(abs(arch.x)<18.9&&arch.y<29.4&&arch.y> -1.&&arch.z<18.&&arch.z> -84.){
   // The five high windows in nave.js face each other across the aisle.
   // Project a line of sight onto the sunlit clerestory. Clip its length to
   // the light volume and stop at the actual wall, floor or foreground pew.
   vec3 ray=right*pt.x+up*pt.y+front*pt.z;
   float len=min(length(ray),72.);
   vec3 dir=normalize(ray);
   vec3 origin=vec3(arch.x+11.245,arch.y+(arch.x+11.245)*.913,arch.z-(arch.x+11.245)*.593);
   vec3 gradient=vec3(dir.x,dir.y+.913*dir.x,dir.z-.593*dir.x);
   vec3 inv=mix(-vec3(1.),vec3(1.),greaterThanEqual(gradient,vec3(.0)))/max(vec3(.00001),abs(gradient));
   vec3 a=(vec3(.19,11.62,-67.383)-origin)*inv;
   vec3 b=(vec3(21.7,20.804,-1.21)-origin)*inv;
   vec3 lo=min(a,b),hi=max(a,b);
   float inRay=max(0.,max(lo.x,max(lo.y,lo.z)));
   float outRay=min(len,min(hi.x,min(hi.y,hi.z)));
   float weight=smoothstep(-84.,-69.,arch.z)*(1.-smoothstep(3.,18.,arch.z))*
                (1.-smoothstep(11.,18.9,abs(arch.x)))*(1.-smoothstep(20.,29.4,arch.y));
   float mass=0.;
   if(inRay<outRay){
     // Integrate each bay independently. This keeps the leading edge and
     // the bands cast by the metal rails stable when the camera turns.
     for(int i=0;i<5;i++){
       float center=-6.8305-13.661*float(i);
       float left=(center-5.18-origin.z)*inv.z;
       float rightEdge=(center+5.18-origin.z)*inv.z;
       float start=max(inRay,min(left,rightEdge));
       float extent=min(outRay,max(left,rightEdge))-start;
       if(extent<=.0)continue;
       vec3 ds=gradient*(extent*.166667);
       vec3 pos=origin+gradient*start;
       pos.z-=center;
       float filterY=1.-smoothstep(.071,.56,abs(ds.y));
       float filterZ=1.-smoothstep(.243,1.296,abs(ds.z));
       float haze=0.;
       for(int j=0;j<6;j++){
          vec3 q=pos+ds*(float(j)+.5);
          float top=max(.0,q.y-16.162);
          float outline=length(vec2(q.z,1.148*top));
          float light=(1.-smoothstep(4.321,5.2,outline))*smoothstep(11.63,12.04,q.y);
          float bands=.75+.175*cos((q.y-12.03)*5.756)*filterY+.129*cos(q.y*2.874-1.201)+
                       .063*cos(q.z*6.058+.14)*filterZ;
          float rail=1.-.596*(1.-smoothstep(12.787,13.241,q.y));
          float shaft=exp(-.035*q.x-.008*max(-q.z-center-26.,0.));
          haze+=light*rail*max(.05,bands)*shaft;
       }
       mass+=haze*extent*.166667;
     }
   }
   float toward=max(0.,dot(dir,normalize(vec3(-1.,.913,-.593))));
   float phase=.445+.886*pow(toward,2.)+.51*pow(toward,9.);
   vec3 amber=vec3(1.,.775,.492);
   return weight*(amber*(1.-exp(-mass*.049*phase))*.877+vec3(1.,.812,.706)*len*.000456);
 }
 vec3 o=eye-vec3(-790.,112.441,-97.375);
 if(dot(o.xz,o.xz)>686.||o.y>21.)return vec3(0.);
 vec3 line=right*pt.x+up*pt.y+front*pt.z;
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 float len=min(length(line),31.);
 vec3 stepRay=normalize(line)*len/22.;
 float beam=0.;
 for(int i=0;i<22;i++){
    vec3 p=o+stepRay*(float(i)+jitter);
    float inRoom=1.-smoothstep(12.,15.,length(p.xz));
    float spread=13.-p.x;
    vec2 hit=vec2(p.z+.291*spread,p.y+.471*spread);
    float h=hit.y;
    float x=hit.x;
    float width=abs(mod(x+1.562,3.124)-1.562);
    float slit=max(width-.904,max(abs(h-16.791)-1.637,abs(x)-4.158));
    float screen=.478+.396*sin(2.28*h+4.981*x);
    beam+=inRoom*(1.-smoothstep(-.194,.348,slit))*(.599+.44*screen);
 }
 return vec3(1.,.739,.408)*beam*len*.001948;
}
// First opaque point seen through the water. Light entering the water
// bends toward the vertical, so the glints and the light in suspension
// share the same moving field on the surface overhead.
float focusing(vec2 p){
 vec2 flow=textureLod(waterTex,p*.0261+clock*vec2(.011,-.019),.63).rg-.5;
 vec2 bend=textureLod(waterTex,p*.0613+clock*vec2(.019,.013),.24).rg-.5;
 vec2 uv=p*.041+flow*.091+bend*.043;
 float energy=textureLod(wallTex,uv+vec2(-.009,.015)*clock,.19).r;
 float crossLight=textureLod(wallTex,uv.yx*1.452+vec2(-.003,.014)*clock,.58).r;
 return energy*.81+crossLight*.379;
}
${wetLens}vec4 wetEdge(vec3 color,vec2 st,vec3 pt,vec2 surface){
 float reach=lensWetness();
 vec3 direction=front+right*(2.*st.x-1.)*lens.x+up*(2.*st.y-1.)*lens.y;
 vec2 flow=textureLod(waterTex,vec2(st.x*.384,st.y*.13)+clock*vec2(.033,.014),1.75).rg-.5;
 float offset=surface.x+.006*flow.x;
 float wet=smoothstep(-.024,.026,offset);
 float dipped=smoothstep(-.158,.204,surface.y);
 float visible=smoothstep(.063,.428,pt.z-.75*clipScale);
 vec2 turn=vec2(.023*flow.x,.068*flow.y+.022*(.5-wet));
 float rim=1.-smoothstep(.0,.031,abs(offset));
 // Blur only the close, fast moving film. A small optical footprint
 // softens high-frequency capillaries while distant rocks stay sharp.
 float contact=abs(entryVelocity.w);
 float close=1.-smoothstep(.89,2.59,pt.z);
 float speed=contact*(1.-smoothstep(.22,.691,entryPoint.w))*reach;
 float soften=close*smoothstep(.0,.381,speed);
 if(soften>.001){
    vec3 nearFilm=textureLod(sceneTex,st,1.396+.373*rim).rgb;
    color=mix(color,nearFilm,.619*soften);
 }
 vec3 bend=textureLod(sceneTex,clamp(st+turn,.0,1.),2.4+rim*1.4).rgb;
 color=mix(color,bend,(.78*rim+.113*wet)*reach);
 vec3 cool=mix(vec3(.024,.239,.322),vec3(.046,.318,.279),immersion.w);
 float grazing=1.-smoothstep(.41,.759,normalize(direction).y);
 float window=dipped*(1.-wet)*visible*reach;
 color=mix(color,cool*(.93+.21*flow.y)+.083*bend,.937*window*grazing);
 float edge=1.-smoothstep(.0,.006,abs(offset-.007));
 float gleam=.51+.72*flow.g+.44*luma(bend);
 color+=reach*(edge*gleam*vec3(.169,.223,.192)-rim*color*.161);
 // The bed is seen through water even while the top of the lens is dry.
 float occupancy=wet*visible;
 float submerged=max(immersion.y,occupancy*.941);
 return vec4(color,mix(immersion.y,submerged,reach));
}
vec3 transmission(vec3 color,vec3 pt){
 vec3 dir=front*pt.z+right*pt.x+up*pt.y;
 float len=length(dir);
 dir/=len;
 vec3 p=eye+dir*min(284.,len);
 float height=immersion.x-p.y,depth=immersion.z;
 float river=immersion.w;
 float night=smoothstep(51.,146.,depth);
 float overhead=1.-smoothstep(-.18,.89,height);
 float reach=1.-exp(-.062*len);
 float altitude=.19+.81*smoothstep(-.517,.614,dir.y);
 float pond=(1.-smoothstep(31.,75.,length(eye.xz-vec2(649.,145.))))*(1.-smoothstep(1.,3.,abs(immersion.x-64.)));
 vec3 key=river>.5?normalize(mix(vec3(-.426,.726,.449),vec3(sun.x*.383,.927,sun.z*.383),pond)):shaftLight();
 float side=max(0.,dot(river>.5?normalize(vec3(-.413,.447,.823)):surfaceLight(),dir));
 float glow=pow(side,3.41);
 float surface=smoothstep(.03,.196,dir.y)*overhead;
 vec3 deep=vec3(.006,.048,.111)+vec3(.014,.204,.394)*pow(altitude,2.317);
 vec3 tint=mix(vec3(.015,.302,.439),vec3(.019,.318,.267),river);
 // Use the same plunge locations as the spray and surface foam.
 // The last component sets the width of each falling sheet.
 vec4 jet=eye.x< -827.?vec4(-1099.,56.,392.,.89):
    (eye.x>890.?vec4(1104.,64.,-140.,.666):
    (eye.z< -1095.?vec4(304.,300.,-1346.,.73):vec4(250.,118.,-854.,1.)));
 float reachJet=1.-smoothstep(62.,99.,distance(eye.xz,jet.xz));
 bool pool=river>.5&&abs(immersion.x-jet.y)<1.&&reachJet>.0;
 if(pool)tint=mix(tint,vec3(.019,.274,.374),reachJet);
 tint=mix(tint,vec3(.028,.353,.396),pond);
 vec3 volume=mix(tint*(.416+.789*altitude),deep,night);
 volume+=vec3(.14,.277,.289)*(.199+.801*glow)*altitude*(1.-night);
 vec3 decay=mix(vec3(.0181,.0138,.0106),vec3(.051,.039,.037),river);
 decay=mix(decay,vec3(.024,.018,.015),night);
 float span=min(len,237.);
 vec3 direct=exp(-decay*span);
 vec3 haze=volume*(1.-exp(-span*(.023+.029*river+.006*night)));
 float beam=0.;
 float lilies=0.;
 if(night<.997){
    vec2 q=p.xz+height*key.xz/key.y;
    float pattern=focusing(q)*(.647+.676*textureLod(waterTex,q*.029,.5).r);
    float shaft=1.-smoothstep(31.,107.,len);
    float surf=1.-smoothstep(16.,62.,height);
    // Spread high-contrast light ribbons with depth. A sharp surface
    // reflection looked like chalk lines on a large moving animal.
    float scatter=smoothstep(3.,22.,height)*(1.-.676*river);
    float light=smoothstep(.349,1.016+scatter*.07,pattern)*(1.-scatter*.483);
    vec3 focus=vec3(1.,1.,.823)*light*mix(.603,.973,river);
    color+=color*focus*shaft*surf*(1.-night)*(1.-overhead)*(1.-.513*pond);
    if(river<.5){
       // Project the same light field at a broader scale onto shallow
       // sand. Depth and pixel footprint both soften the focusing.
       vec2 warp=textureLod(waterTex,q*.032+vec2(.01,-.013)*clock,1.31).rg-.5;
       vec2 lensUV=q*.0231+warp*.096+vec2(.004,-.006)*clock;
       float pattern2=textureLod(wallTex,lensUV,clamp(.64+len*.066,.64,4.)).r;
       float net=smoothstep(.046,.814,pattern2);
       float shelf=(1.-smoothstep(17.,46.,height))*(1.-smoothstep(26.,72.,len))*(1.-overhead);
       float glint=shelf*net*(.771+.27*pattern);
       color*=1.-.135*shelf+.529*glint;
       color+=vec3(.153,.139,.092)*glint;
    }
    if(pond>0.){
       // Wind refracts a moving field of caustics onto fins and the
       // streambed. Anchor it to surface position so it survives orbit.
       float ripple=textureLod(waterTex,q*.191+vec2(.029,.031)*clock,1.4).b;
       float stripe=focusing(q*2.38+vec2(13.17,4.612)+.286*ripple);
       float lace=smoothstep(.279,.847,stripe*(.516+ripple*.778)+.349*pattern);
       float bounce=.148+.587*smoothstep(.099,1.219,height);
       float opening=smoothstep(.372,.668,textureLod(waterTex,q*.063+clock*.007,2.).r+.143*ripple);
       float strip=dot(p.xz-vec2(634.196,152.917),vec2(.447214,.894427));
       float center=1.-smoothstep(1.223,8.93,abs(strip+1.43));
       vec3 sunray=vec3(.861,.783,.594)*bounce*(lace*lace*.674+opening*.267);
       float lightFalloff=pond*shaft*(1.-overhead);
       color*=1.-lightFalloff*(.469-.163*center);
       color+=(color+.011)*sunray*lightFalloff*(.518+.602*center);
    }
    color+=vec3(.056,.068,.064)*light*surf*shaft*(1.-overhead)*(1.-night);
    // Scatter to the refracted surface or first opaque point. A
    // direction-only sample painted parallel bars across open water.
    float distance=min(93.,len);
    if(dir.y>.01)distance=min(distance,max(.0,depth+.34)/dir.y);
    float ribbons=0.;
    int n=economy?11:23;
    // Filter one integration interval in the plane of the surface.
    // A ray along the light keeps its filaments even at a distance.
    // Across the beams, coarse far samples integrate a broader footprint.
    float stride=length(dir.xz-dir.y*key.xz/key.y)*distance/float(n);
    float broad=.5*log2(1.+.263*stride*stride);
    float fine=.5*log2(1.+3.604*stride*stride);
    float jitter=.054*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5);
    for(int i=0;i<23;i++){
       if(i>=n)break;
       float dither=fract(float(i)*.618034+.31)-.5;
       float sampleAt=(float(i)+.5+jitter+.283*dither)/float(n);
       vec3 samplePos=eye+dir*distance*sampleAt;
       float h=immersion.x-samplePos.y;
       vec2 ray=samplePos.xz+key.xz*h/key.y;
       float intensity=textureLod(wallTex,ray*.0146+clock*vec2(-.002,.0037),2.52+broad).r;
       float spread=textureLod(waterTex,ray*.0123-clock*.0021,1.61+broad).b;
       float meter=smoothstep(.239,.918,intensity)*smoothstep(.214,.694,spread);
       if(river<.5){
          // Radiance is evaluated along the entire refracted ray. The
          // moving surface breaks the broad shaft into narrow ribbons.
          float filament=textureLod(wallTex,ray*.0384+spread*.057+clock*vec2(.007,-.002),1.22+fine).r;
          ribbons+=smoothstep(.329,.856,filament*.646+intensity*.477+.183*spread)*
                   smoothstep(.016,.647,spread)*exp(-.047*max(.0,h)-.013*sampleAt*distance);
       }
       float air=exp(-.069*max(.0,h)-.017*sampleAt*distance);
       beam+=meter*air;
       if(river>.5){
          float band=smoothstep(.259,.697,spread*.53+intensity*.68);
          ribbons+=band*band*air*smoothstep(.12,1.53,h);
       }
       if(pond>0.){
          vec2 d=ray-vec2(634.196,152.917);
          vec2 st=vec2(dot(d,vec2(.447214,.894427)),dot(d,vec2(.894427,-.447214)));
          float canopy=(1.-smoothstep(1.21,5.169,abs(st.x+1.168)))*smoothstep(2.71,8.2,st.y);
          float rays=textureLod(wallTex,st*vec2(.066,.018)+clock*vec2(.008,-.003),1.96+fine).r;
          lilies+=canopy*air*(.23+1.91*smoothstep(.254,.746,rays))*smoothstep(.1,1.31,h);
       }
    }
    beam=beam/float(n)*distance*.062*(.33+glow*1.791)*(1.-night);
    beam=.28*(1.-exp(-beam*3.7));
    if(river<.5){
       float canopy=1.-exp(-.041*ribbons*distance/float(n));
       beam=beam*.893+canopy*(.029+.226*glow)*(1.-night);
    }
    if(river>.5){
       float suspended=1.-exp(-.048*distance*ribbons/float(n));
       beam=1.429*beam+suspended*.198;
    }
 }
 vec3 tintDay=mix(vec3(1.017,1.047,1.069),vec3(1.116,1.049,.96),river);
 vec3 lit=color*tintDay;
 // The shelf fades into the blue of the upper twilight zone.
 lit=mix(lit,lit*vec3(.568,.667,.715)+max(vec3(0.),color-.763)*.671,night);
 vec3 underwater=lit*direct+haze+vec3(.893,.931,.957)*beam;
 if(pond>0.){
   // Mist rises from the stone bed into a brighter shaft. The palm of
   // light is depth-limited so that foreground fins retain their colour.
   float veil=1.-exp(-lilies*(economy?.0106:.0051)*min(53.,len));
   vec3 scatter=vec3(.827,.874,.724)*veil;
   float edge=smoothstep(.061,.5,abs(dot(dir,vec3(.447214,0.,.894427))));
   float veilEdge=1.-smoothstep(.116,.783,dir.y);
   vec3 water=lit*vec3(1.09,.948,.854)*(1.-.303*edge*veilEdge)*direct+haze;
   water+=vec3(.683,.931,.91)*(beam*.793+altitude*.103*reach);
   water+=scatter*.354;
   underwater=mix(underwater,water,pond);
 }
 if(night<.99&&river<.5){
   float centerDistance=length(p.xz-vec2(1320.,1709.163));
   float center=1.-smoothstep(3.62,14.472,centerDistance);
   float top=smoothstep(-21.768,-14.778,p.y);
   underwater+=lit*vec3(.278,.167,.103)*center*(.61+.39*top)*exp(-len*.018);
   float skyRay=pow(side,41.11);
   float scatter=1.-smoothstep(12.,51.,depth);
   vec3 cream=vec3(1.,.837,.58)*(.58+.42*warmSun);
   vec3 directSun=cream*(beam*.627+skyRay*.207*reach)*(.31+.69*glow);
   float arch=1.-smoothstep(3.3,19.9,length(p.xz-vec2(1050.,1600.)));
   float approach=1.-smoothstep(11.,22.,length(p.xz-vec2(1320.,1709.163)));
   vec3 amber=vec3(1.028,.969,.941)*(.881+.119*warmSun);
   underwater=mix(underwater,underwater*amber,scatter*clamp(max(arch,approach)+.186,0.,1.));
   underwater+=scatter*(directSun+lit*vec3(.046,.008,.0)*max(arch,approach)*direct);
   underwater+=cream*skyRay*.136*reach*max(beam*3.1,.154)*(1.-night);
 }
 vec3 bright=color*exp(-vec3(.021,.014,.012)*span)+volume*reach*.579;
 if(river>.5&&overhead>.5){
    bright=mix(bright,color,(1.-smoothstep(2.,5.,depth))*.834);
 }
 underwater=mix(underwater,bright+vec3(.817,.927,1.)*beam,surface*(1.-night)*.783);
 underwater+=vec3(.037,.081,.112)*glow*(1.-night)*reach;
 if(pool){
    // Advect entrained air down and outward from the impact.
    // At glancing angles follow the reflected part of the ray down
    // into the jet. Stop at opaque rock or wildlife on the direct ray.
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    int n=economy?12:26;
    float bubbles=0.,scatter=0.;
    vec3 r1=textureLod(waterTex,p.xz*.018+clock*vec2(.009,-.016),1.762).rgb-.5;
    vec3 r2=textureLod(waterTex,p.zx*.063+clock*vec2(-.011,.027),2.438).rgb-.5;
    vec2 slant=.423*r1.rg+.187*r2.bg;
    float waterSkin=(1.-smoothstep(.171,.395,abs(height)))*smoothstep(.004,.044,dir.y);
    float grazing=1.-smoothstep(.261,.691,dir.y+slant.y*.67);
    float reflected=grazing*waterSkin*smoothstep(.43,1.64,depth);
    float limit=min(62.,len+40.*reflected);
    // The fastest strands scatter below the surface. Filter across the
    // jet at the sampling footprint so they stay coherent in motion.
    float acrossRay=jet.x<0.?-dir.z:dir.x;
    float alongRay=jet.x<0.?dir.x:dir.z;
    float footprint=length(vec2(.136*acrossRay+.042*alongRay,.039*dir.y))*limit/float(n);
    float blur=(economy?.48:.184)+.5*log2(1.+951.*footprint*footprint);
    for(int i=0;i<26;i++){
       if(i>=n)break;
       float dist=(float(i)+.49+.02*jitter)*limit/float(n);
       vec3 q=eye+dir*dist;
       float bounce=max(0.,dist-len);
       q.xz+=bounce*slant;
       q.y-=bounce*(dir.y+max(.016,dir.y+slant.y));
       float h=max(.0,jet.y-q.y);
       vec2 pivot=q.xz-jet.xz;
       if(jet.x<0.)pivot=vec2(-pivot.y,pivot.x);
       // Shape the aerated core as several overlapping plunging
       // columns. Hold their origin on the lip and carry loose pockets
       // down around the core, then outward on the return current.
       float v=h/jet.w;
       float outflow=jet.x<0.?1.:.76;
       vec2 flow=pivot/jet.w;
       flow.y-=outflow*(.853+min(6.9,v*.879));
       float d=length(flow*vec2(.598,1.));
       if(d>29.||v>24.)continue;
       float drag=v*(.113+.0049*v);
       vec2 crossSection=vec2(flow.x*.0143,drag*.108+.0113*flow.y);
       vec3 billow=textureLod(waterTex,crossSection-vec2(.0031,.0158)*clock,1.314+blur*.493).rgb-.5;
       float axis=flow.x+billow.z*3.26+.24*flow.y;
       float breakUp=sin(.337*axis+.61*billow.y+clock*.366)+.731*sin(.552*axis-.474*clock-.17*v);
       float edge=11.83-.717*v+breakUp*2.724+billow.y*11.147;
       if(d>edge+10.)continue;
       vec2 eddy=vec2(.032*flow.x+.017*flow.y,.269*drag+.016*flow.y-.044*clock);
       vec3 whirl=textureLod(waterTex,eddy+billow.xz*.166,1.286+.658*blur).rgb-.5;
       vec2 uv=vec2(.094*flow.x+.037*flow.y,.657*drag-.093*clock);
       vec3 spray=textureLod(waterTex,uv+.302*whirl.xz+billow.yx*.154,1.47+.789*blur).rgb;
       float thread=smoothstep(.381,.721,spray.r*.421+spray.b*.579+.43*whirl.r+.149*billow.y);
       float edgeNoise=edge-d+5.83*whirl.g+3.17*(spray.g-.5);
       float density=smoothstep(-4.7,3.18,edgeNoise)*(.084+.975*thread*thread);
       float lightFalloff=exp(-.081*v-.014*dist);
       lightFalloff*=mix(1.,reflected*.681,smoothstep(.0,2.13,bounce));
       float fraction=density*lightFalloff;
       bubbles+=fraction;
       scatter+=fraction*(.404+.691*thread+.121*breakUp+.616*billow.x+.481*whirl.y);
    }
    float white=1.-exp(-bubbles*limit*.376*reachJet/float(n));
    float brightness=clamp(scatter/max(bubbles,.0001),.061,1.43);
    vec3 air=mix(vec3(.101,.411,.556),vec3(.983,1.147,1.186),clamp(.807*brightness+.309*altitude-.244,0.,1.));
    vec3 skyLight=mix(vec3(.19,.612,.659),vec3(.691,.871,.901),.54+.892*r1.b);
    float lift=1.-smoothstep(12.,42.,length(p.xz-jet.xz)/jet.w+9.*r2.g+11.*r1.b);
    underwater=mix(underwater,skyLight,waterSkin*lift*(.463+.571*r2.b+.331*r1.r)*reachJet);
    underwater=mix(underwater,air,white);
 }
 if(night>.003){
    // Localized blue light spills from the niches, never from the sky.
    vec3 nearLamp=p-vec3(1504.18,-175.43,1870.19);
    vec3 farLamp=p-vec3(1510.,-171.341,1877.45);
    float bright=.717/(1.+dot(nearLamp,nearLamp)*.274)+.857/(1.+dot(farLamp,farLamp)*.113);
    underwater+=night*color*vec3(.46,.829,1.021)*bright*direct;
    vec3 cone=p-vec3(1508.,-178.,1865.72);
    float path=.645/(1.+dot(cone,cone)*.047);
    underwater+=color*night*vec3(.719,.736,.672)*path*direct;
    // Pearl light in the inlaid floor of Deep Lanterns, below the
    // observation lamp's range. Keep the glow local to the sample.
    vec3 inlay=p-vec3(1562.,-176.44,1872.);
    vec3 tint=vec3(.873,1.003,1.114);
    float pool=1./(1.+dot(inlay,inlay)*.126);
    underwater+=night*pool*color*tint*direct*.944;
 }
 if(depth>206.){
    // The last ambient colour comes from above. A broad observation
    // lamp picks out local detail without relighting the whole ocean.
    float twilight=smoothstep(206.,476.,depth);
    float midnight=smoothstep(480.,942.,depth);
    float ambient=mix(1.,.282,twilight)*(1.-.814*midnight);
    float cone=smoothstep(.472,.977,dot(dir,front));
    float light=seaLamp?twilight*cone:0.;
    float travel=min(len,366.);
    vec3 lamp=vec3(1.124,1.063,1.)*color*light/(1.+.00151*travel*travel);
    lamp*=exp(-vec3(.022,.012,.008)*travel);
    // The observation lens compensates gently for a greater standoff
    // on portrait screens. The colour still falls off with distance.
    lamp*=1.+.967*smoothstep(11.,26.,travel)*(1.-smoothstep(36.,68.,travel));
    // Backscatter peaks within the lamp's reach. The animal remains
    // visible in silhouette at its edge against the dim water column.
    float scatter=light*(1.-exp(-.057*travel));
    vec3 field=mix(vec3(.013,.084,.151),vec3(.005,.033,.065),midnight);
    float signal=smoothstep(.622,1.02,max(color.g,color.b))*smoothstep(.084,.404,color.b-color.r);
    vec3 luminous=signal*color*exp(-.043*len);
    vec3 outside=field*(.19+.82*altitude)*reach;
    underwater=underwater*ambient+outside*twilight+lamp+
         vec3(.018,.066,.101)*scatter+(.66+.11*midnight)*luminous*twilight;
 }
 if(moonlit()){
    // At depth the observation light and bioluminescence still work.
    float beams=1.-smoothstep(.19,.81,night);
    underwater*=mix(vec3(1.),vec3(.549,.669,.803),beams);
    underwater+=vec3(.016,.041,.065)*beams*smoothstep(4.,53.,len);
 }
 return underwater;
}

// Backlit spray occupies a volume around the foot of each fall. Intersect
// the view ray with that volume and integrate only up to the first surface.
vec3 impactMist(vec3 color,vec3 ray,vec3 origin,float scale){
 float extent=length(ray);
 vec3 d=ray/max(.01,extent);
 // The reach at West Falls runs east. Its impact updraft, eddies
 // and shadowing use the same local frame as the airborne water.
 bool east=origin.x< -950.;
 vec3 localSun=east?vec3(-sun.z,sun.y,sun.x):sun;
 vec3 span=(east?vec3(129.,176.,194.):vec3(194.,176.,129.))*scale;
 vec3 o=(eye-origin)/span;
 vec3 unit=d/span;
 float a=dot(unit,unit),b=dot(o,unit);
 float determinant=b*b-a*(dot(o,o)-1.);
 if(determinant<=0.||extent<.1)return color;
 float side=sqrt(determinant);
 float first=max(0.,(-b-side)/a),last=min(extent,(-b+side)/a);
 if(last<=first)return color;
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 float time=clock*1.197;
 float T=1.;
 vec3 integration=vec3(0.);
 int steps=economy?12:24;
 float stride=(last-first)/float(steps);
 float rosy=max(0.,dot(sun,d));
 float pulse=sin(.731*time)+.416*cos(.938*time);
 float sunlit=smoothstep(.053,.32,sun.y);
 // The spray is windblown. Its edge is most colorful seen across
 // the pool and thins out inside the drop, behind rocks or after dusk.
 float arcLight=sunlit*smoothstep(.26,.692,-d.z)*smoothstep(53.,214.,first);
 // The light is carried by the upper wind plume. Keep the visible
 // crest in the same air as the mist, not pinned to the camera.
 float oblique=dot(d,vec3(-.777,0.,-.629));
 arcLight*=smoothstep(.35,.937,oblique)*smoothstep(.02,.34,sun.z);
 for(int i=0;i<24;i++){
   if(i>=steps||T<.034)break;
   float t=first+(float(i)+.11+.781*jitter)*stride;
   vec3 point=(eye-origin+d*t)/scale;
   if(east)point.xz=vec2(-point.z,point.x);
   float y=point.y;
   if(y<0.)continue;
   vec2 p=point.xz;
   float rho=length(p*vec2(.81,1.06));
   vec3 uv=(point-vec3(.58,2.731,-.346)*time)*vec3(.0027,.0029,.0021);
   vec3 q=textureLod(waterTex,uv.xy+vec2(.314,.711)*uv.z,2.164).rgb;
   vec3 warp=textureLod(waterTex,uv.yz*1.991+uv.x*vec2(.589,.267)+.041*q.rb,1.671).rgb;
   float f=textureLod(waterTex,(uv.xy-.671*uv.yz)*5.936+warp.rg*.177,1.148).b;
   float form=.58*q.b+.331*warp.b+.189*f;
   float billow=smoothstep(.369,.783,form);
   vec3 off=vec3(-9.1,6.4,15.2);
   vec3 flow=(q-.5)*23.2+vec3(warp.zy,f)*11.835-5.671;
   vec3 a0=(point-off+flow)*vec3(.693,.827,.943);
   vec3 a1=point-vec3(-44.36,33.64+5.611*pulse,21.942)+flow;
   vec3 a2=point-vec3(22.72,21.09-5.664*pulse,14.413)+flow;
   vec3 a3=point-vec3(-21.03,43.27,8.37)+flow;
   float h0=length(a0)-26.4,h1=length(a1)-19.7,h2=length(a2)-24.1,h3=length(a3)-21.13;
   vec3 normal=normalize(a0);
   float cloud=h0;
   normal=mix(normal,normalize(a1),smoothstep(-7.,6.,cloud-h1));
   cloud=min(cloud,h1);
   normal=mix(normal,normalize(a2),smoothstep(-6.,7.,cloud-h2));
   cloud=min(cloud,h2);
   normal=mix(normal,normalize(a3),smoothstep(-6.,7.,cloud-h3));
   cloud=min(cloud,h3);
   float core=cloud+22.769*(.52-form);
   float high=1.-smoothstep(-5.,11.,core);
   float splash=high*(.217+.93*billow);
   // Wisps roll up the outer wall, well beyond the compact impact.
   // They are thinner and pick up skylight through the suspended mist.
   vec3 reach=point+flow*1.17-vec3(-49.-.183*y,41.,26.);
   float drift=length(reach*vec3(1.,.596,1.056));
   float eddy=(1.-smoothstep(12.,57.,drift))*smoothstep(.315,.693,form);
   // Drop impact pushes the mist out in a shallow, ragged collar.
   // An updraft on the western wall carries fine droplets much higher.
   float gust=4.6*pulse+10.*(warp.r-.5);
   vec3 driftAxis=point-vec3(-38.2-.281*y-.00149*y*y+gust,75.,24.8-.042*y);
   vec3 veil=(driftAxis+.67*flow)*vec3(.848,.372,1.358);
   float veilR=length(veil);
   float dust=(1.-smoothstep(13.,41.,veilR))*(.231+.769*billow);
   dust*=1.-smoothstep(.836,.989,length(point/vec3(194.,176.,129.)));
   float spray=length((point+flow*.915-vec3(3.4,9.,29.))*vec3(.59,1.01,.987));
   float collar=(1.-smoothstep(14.,33.,spray))*(.186+.74*billow);
   float aerosol=(1.-smoothstep(15.,104.,rho))*exp(-.053*y)*(.342+.679*billow);
   // Fine drops follow the fast column down and the entrained air back
   // up its cooler flank. An offset core lets the breeze carry the lightest
   // spray high enough to silhouette the chute from downstream.
   vec3 column=point+flow*.81-vec3(15.2+.113*y+gust,69.,14.9-.097*y);
   float wisp=length(column*vec3(.984,.342,1.057));
   float fluff=(1.-smoothstep(11.,34.,wisp))*(.31+.71*billow);
   float veilAlpha=smoothstep(13.,72.,y)*(1.-smoothstep(.791,.961,length(point/vec3(194.,176.,129.))));
   // The impact spreads downriver on a low, curling front. As the
   // leading bubbles slow, the fine mist rolls over them and lifts.
   // Advect the crests toward open water in the local downstream axis.
   float oval=length(vec2((p.x+4.2)*.721,(p.y-7.71)*.934));
   float phase=plumeFront(p,clock)+1.823*form;
   float heave=.5+.5*sin(phase);
   float tuft=5.69*heave+4.87*billow+.23*flow.x;
   float base=point.y+.187*flow.y-tuft;
   float shelf=1.-smoothstep(21.,62.,oval+.233*flow.z);
   float scroll=shelf*(1.-smoothstep(2.,23.,abs(base-3.54-.1*oval)));
   float plumeEdge=smoothstep(9.6,41.,oval)*scroll;
   float cresting=plumeEdge*(.3+.782*heave)*(.391+.849*billow);
   float veilTop=1.-smoothstep(28.,64.,length(vec3(.872*p.x,(y-12.)*1.226,p.y-24.)+flow*.583));
   // Separate columns rise from the flumes. Releasing them at
   // different rates keeps the rolling lip from moving as one mass.
   vec3 turn=flow*vec3(.471,.396,.637)+point;
   vec3 roundA=turn-vec3(-23.+2.1*pulse,13.+6.412*pulse,37.+gust*.731);
   vec3 roundB=turn-vec3(14.33-gust,19.-5.74*pulse,32.81+5.64*pulse);
   vec3 roundC=turn-vec3(-1.19-3.52*pulse,8.6+3.27*pulse,49.53-gust*.428);
   roundA*=vec3(.64,.781,.742);
   roundB*=vec3(.763,.571,.886);
   roundC*=vec3(.771,1.041,.824);
   float rA=dot(roundA,roundA),rB=dot(roundB,roundB),rC=dot(roundC,roundC);
   vec3 face=mix(roundA,roundB,smoothstep(-93.,93.,rA-rB));
   face=mix(face,roundC,smoothstep(-83.,83.,min(rA,rB)-rC));
   float lump=min(min(rA,rB),rC)+117.*(.58-form)+65.*(.57-f);
   float frost=1.-smoothstep(66.,263.,lump);
   float rise=frost*(.319+.713*billow)*smoothstep(-1.12,7.,y);
   float lead=cresting*.414+veilTop*.079+rise*1.871;
   float alpha=1.-exp(-max(0.,lead*.047+splash*.066+aerosol*.0063+eddy*.018+dust*.0157+
                            collar*.043+fluff*.0124*veilAlpha)*stride/scale);
   float bright=.5+.5*dot(normal,localSun);
   float shade=clamp(.25*form+.179*f+.15*warp.g+.19*billow+.536*bright+.00161*y+.00172*p.y-.218,0.,1.);
   // Thick lobes shade each other, especially in the hollow behind
   // the falling water. Leave the sun-facing spray luminous at its edge.
   float depth=smoothstep(-13.,6.,core);
   float canopy=smoothstep(4.,41.,y+.546*p.y-5.317*(flow.z*.21+form));
   float shadow=(.62+.38*depth)*(.751+.249*canopy);
   vec3 lit=mix(vec3(.214,.287,.351),vec3(.861,.839,.804),shade);
   lit*=mix(vec3(.692,.711,.787),vec3(1.04,1.044,1.071),shadow);
   float west=smoothstep(-39.,19.,p.x);
   lit*=mix(vec3(.886,.942,1.035),vec3(1.043,1.03,1.011),west);
   lit+=vec3(.138,.082,.017)*pow(rosy,5.617);
   lit+=vec3(.047,.039,.031)*collar*sunlit*(.53+.47*billow);
   lit=mix(lit,vec3(.853,.914,.951),(.29+.173*sunlit)*veilAlpha*(.31+.69*billow));
   // Light passes through the thin edge of each lobe. The hollow
   // behind it stays cooler, between the falling core and the bank.
   float under=smoothstep(-1.91,13.,base);
   float filigree=clamp(.233*warp.g+.483*billow+.427*under+.213*bright,.0,1.);
   vec3 spill=mix(vec3(.378,.433,.517),vec3(.957,.924,.886),filigree);
   float blend=clamp(.593*cresting+.208*scroll,0.,.916);
   lit=mix(lit,spill,blend);
   lit+=vec3(.094,.081,.064)*heave*plumeEdge*sunlit;
   lit*=1.-.117*veilTop*(1.-bright);
   float lighting=dot(normalize(face+vec3(0.,2.083,.041)),localSun);
   float pearl=clamp(.356+.423*lighting+.174*billow+.114*under+.259*form,0.,1.);
   vec3 curl=mix(vec3(.254,.343,.479),vec3(1.011,.951,.883),pearl);
   lit=mix(lit,curl,smoothstep(.058,.79,rise)*.92);
   // Evaluate the arc at each droplet, before the mist is integrated,
   // so a boulder can hide it and the colours vanish inside the spray.
   float across=p.x-.471*p.y;
   float circle=length(vec2(across+249.,y+6.))+.367*(warp.r-.5);
   float band=(circle-189.)*.101;
   float halo=exp(-band*band*.916)*arcLight*smoothstep(25.,62.,y);
   vec3 wave=band-vec3(.73,.07,-.681);
   vec3 spectrum=vec3(.192,.154,.218)+vec3(1.127,.851,1.023)*exp(-wave*wave*2.116);
   lit=mix(lit,spectrum,min(1.,halo*(.868+.391*dust)));
   integration+=T*lit*alpha;
   T*=1.-alpha;
 }
 return color*T+integration;
}
// Preserve small values in veining, branches and roof lines that would
// otherwise merge into the air light. Sample the current render at three
// scales, leaving high-contrast silhouettes and specular sparks alone.
vec3 localValues(vec3 c,vec2 p,vec3 pt){
 float y=luma(c);
 float level=clamp(log2(resolution.x/1060.),-.42,.62);
 float mid=luma(textureLod(sceneTex,p,1.55+level).rgb);
 float radius=luma(textureLod(sceneTex,p,3.31+level).rgb);
 float surround=luma(textureLod(sceneTex,p,5.06+level).rgb);
 float inner=y-mid,outer=mid-radius,large=radius-surround;
 float edge=.42*inner/(1.+4.6*abs(inner))+.441*outer/(1.+4.6*abs(outer))
            +.29*large/(1.+5.6*abs(large));
 float gain=smoothstep(.019,.294,y)*(1.-smoothstep(.829,1.23,y));
 float distanceFade=1.-.77*smoothstep(1352.,4300.,pt.z);
 return c*(1.+edge*(.547+.78*gain)*distanceFade/(.118+y));
}
// A small circular aperture with rejection on the near side of the
// subject. A single coarse mip bleeds a dark trunk into white petals
// and leaves a wide, bright halo around the husky's ears. Accumulate
// light in a disc in pixel space and keep each side of the focus plane
// separate. The sign selects the portrait or close-focus lens.
float circleOfConfusion(float z){
 float defocus=abs(z-focusDistance)/max(.085,z);
 return aperture>0.?smoothstep(.228,.849,defocus):smoothstep(.047,.318,defocus);
}
vec3 lensDisc(vec2 st,vec3 pt,vec3 direct){
 float amount=abs(aperture)*circleOfConfusion(pt.z);
 if(amount<.008)return direct;
 float scale=min(1.54,resolution.y/730.);
 float radius=(aperture>0.?9.28:13.37)*scale*amount;
 float level=clamp(log2(max(1.,.436*radius)),.0,2.47);
 vec2 axis=vec2(.2336,.9723);
 int count=economy?8:13;
 float ratio=pt.z-focusDistance;
 float weight=.497;
 vec3 light=weight*direct*direct;
 for(int i=0;i<13;i++){
    if(i>=count)break;
    float r=sqrt((float(i)+.51)/float(count));
    vec2 q=st+axis*(radius*r)/resolution;
    float z=viewDepth(textureLod(depthTex,q,0.).r);
    float size=circleOfConfusion(z);
    float support=smoothstep(r*.469,r*.943+.028,size);
    support*=step(0.,(z-focusDistance)*ratio);
    vec3 sampleColor=textureLod(sceneTex,q,level).rgb;
    float highlight=smoothstep(.561,.97,luma(sampleColor));
    float w=support*(1.+1.63*highlight*highlight);
    light+=w*sampleColor*sampleColor;
    weight+=w;
    axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
 }
 float softness=smoothstep(.002,.876,amount);
 vec3 blurred=sqrt(max(light/weight,vec3(0.)));
 return mix(direct,blurred,softness);
}
vec3 glow(vec2 p){
 vec3 a=textureLod(sceneTex,p,2.33).rgb;
 vec3 b=textureLod(sceneTex,p,4.13).rgb;
 vec3 c=textureLod(sceneTex,p,5.32).rgb;
 vec3 g=max(vec3(0.),a-.666)*.47+max(vec3(0.),b-.561)*.369+max(vec3(0.),c-.476)*.29;
 return g*vec3(.319,.223,.164);
}
void main(){
 if(featurePass){
    float value=texelFetch(sceneTex,ivec2(gl_FragCoord.xy),0).a;
    result=vec4(vec3(value),1.);return;
 }
 vec2 p=uv*.5+.5;
 vec4 glass=vec4(p,0.,0.);
 if(entryVelocity.w<0.&&atlas.z==0.){
    glass=runoff(p);
    p=glass.xy;
 }
 vec2 surface=vec2(0.);
 if(clipScale<.784&&atlas.z==0.){
    vec4 wet=meniscus(p);
    p=wet.xy;surface=wet.zw;
 }
 float edge;
 vec3 col=antialias(p,edge);
 if(atlas.z==0.){
   vec3 pt=cameraPoint(p);
   col=localValues(col,p,pt);
   vec4 touching=contact(p,pt);
   col*=1.-touching.w;
   if(aperture!=0.)col=lensDisc(p,pt,col);
   if(immersion.y<.487){
     vec3 air=col;
     // Bound the whole visible segment. A camera-position cutoff
     // made the falls lose all their spray on the coastal approach.
     vec3 ray=right*pt.x+up*pt.y+front*pt.z;
     vec3 lo=eye+min(ray,vec3(.0)),hi=eye+max(ray,vec3(.0));
     if(lo.z< -724.&&hi.x>55.&&lo.x<449.&&hi.y>118.&&lo.y<431.){
       if(lo.z< -1250.&&hi.z> -1442.&&hi.x>160.&&lo.y<431.)col=impactMist(col,ray,vec3(304.,300.,-1346.),.74);
       if(hi.z> -984.)col=impactMist(col,ray,vec3(250.,118.,-854.),1.);
     }
     if(lo.x< -994.&&hi.x> -1204.&&lo.z<550.&&hi.z>234.&&hi.y>56.&&lo.y<200.)
       col=impactMist(col,ray,vec3(-1099.,56.,392.),.813);
     if(hi.x>1009.&&lo.x<1199.&&lo.z< -78.&&hi.z> -204.&&hi.y>64.&&lo.y<150.)
       col=impactMist(col,ray,vec3(1104.,64.,-141.),.487);
     col=mix(col,air,smoothstep(.18,.487,immersion.y));
   }
   col=shafts(valleyMist(col,pt),pt);
   if(moonlit())col+=glow(p)*.361+scatterLight(p,pt)*vec3(.187,.331,.631)+airLight(pt,p)*.657;
   else col+=glow(p)*(.628-.348*col)+scatterLight(p,pt)*vec3(.848,.854,.926)+airLight(pt,p);
   col*=vec3(1.026,.991,.974);
   float warmth=smoothstep(.080,.229,sun.y)*(1.-smoothstep(.353,.673,sun.y));
   float remote=smoothstep(48.,419.,pt.z)*(1.-smoothstep(1530.,5600.,pt.z));
   float shade=1.-smoothstep(.169,.641,luma(col));
   float oceanAir=smoothstep(622.,1287.,eye.z);
   float aloft=smoothstep(184.-38.*oceanAir,453.-101.*oceanAir,eye.y)*(1.-immersion.y);
   float terrain=(moonlit()?0.:warmth)*(1.-immersion.y)*(enclosed?.18:1.)*(1.-.671*aloft);
   vec3 direction=normalize(front+right*uv.x*lens.x+up*uv.y*lens.y);
   float sunFacing=max(.0,dot(direction,sun));
   float region=(1.-smoothstep(.411,.912,sunFacing));
   float skyWeight=smoothstep(.644,.984,dot(sun,front));
   float iris=(.069+.124*skyWeight)*smoothstep(.441,.581,meter);
   float highlights=smoothstep(.446,.748,luma(col))*(1.-smoothstep(.886,1.497,luma(col)));
   float exposure=.012+.109*remote+.066*region-iris*(1.+.459*highlights);
   col*=1.+terrain*exposure*(.751+.249*shade);
   float rim=smoothstep(.356,.746,luma(col));
   col*=mix(vec3(1.),vec3(.917,.961,1.063),terrain*sunFacing*rim);
   col*=mix(vec3(1.),vec3(1.127,.958,.94),terrain*shade);
   float lum=luma(col);
   col+=terrain*(vec3(.033,.017,.012)*(1.-smoothstep(.097,.49,lum))*smoothstep(.012,.166,lum)-vec3(.053,.051,.043)*(1.-smoothstep(.108,.334,lum)));
   col=mix(vec3(luma(col)),col,1.+terrain*.045);
   // Meter the sky independently of the ground when the whole
   // valley is visible. Keep the cooler atmospheric light on high rock.
   float airView=smoothstep(126.,449.,eye.y)*smoothstep(377.,1867.,pt.z)*(1.-immersion.y);
   float elevation=eye.y+front.y*pt.z+right.y*pt.x+up.y*pt.y;
   float cool=airView*smoothstep(135.,484.,elevation)*(1.-smoothstep(7020.,12000.,pt.z));
   // Layers of rock receive cool skylight above the warm inversion.
   // The warmer light under the western cloud bank is diffuse, while
   // the sun, surface highlights and every cast shadow keep one bearing.
   float basin=terrain*smoothstep(47.,296.,pt.z)*(1.-smoothstep(383.,691.,eye.y));
   float western=clamp(-.774*direction.x-.633*direction.z,0.,1.);
   float rimLight=smoothstep(.348,.998,western)*(1.-smoothstep(.078,.663,sunFacing));
   float longRay=smoothstep(346.,1318.,pt.z)*(1.-smoothstep(2110.,3861.,pt.z));
   float crest=longRay*smoothstep(114.,376.,elevation);
   float openSky=smoothstep(4432.,10138.,pt.z);
   float lining=smoothstep(-.11,.18,direction.y)*(1.-smoothstep(.249,.681,direction.y));
   vec3 granite=mix(col*vec3(.632,.761,.886),vec3(.269,.352,.474),.276);
   col=mix(col,granite,basin*crest*(1.-.731*sunFacing));
   float veil=basin*rimLight;
   vec3 goldSky=mix(vec3(.901,.613,.402),vec3(1.283,.937,.597),smoothstep(.416,.871,lum));
   col=mix(col,goldSky,veil*lining*openSky*.771);
   float dust=veil*(1.-openSky)*(.247+.721*lining);
   col=mix(col,vec3(1.129,.758,.462),dust*(.058+.413*longRay));
   float bounce=terrain*rimLight*smoothstep(.06,.63,lum)*(1.-smoothstep(197.,643.,pt.z));
   col+=vec3(.073,.031,.009)*bounce;
   float side=terrain*(1.-smoothstep(.217,.673,sunFacing))*(1.-smoothstep(93.,305.,pt.z));
   col*=1.-.113*side*smoothstep(.464,.949,lum);
   vec3 alpine=mix(col*vec3(.824,.935,1.039),vec3(.354,.522,.687),.146);
   col=mix(col,alpine,cool*.853);
   // Read gaps in the high clouds as pools of light on the landscape.
   // Evaluate in world space so the shadows stay anchored through orbit,
   // with a very slow drift in the same direction as the high wind.
   if(aloft>.0&&pt.z<5160.&&elevation<1430.){
      vec3 surface=eye+front*pt.z+right*pt.x+up*pt.y;
      vec2 shadowUV=cloudPlane(surface);
      float cloud=textureLod(waterTex,shadowUV,2.77).b;
      float wisps=textureLod(waterTex,mat2(.469,.883,-.883,.469)*shadowUV*2.46+vec2(.213,.346),3.21).b;
      float dapple=smoothstep(.272,.724,.71*cloud+.29*wisps);
      float cover=aloft*(1.-smoothstep(3516.,5160.,pt.z))*(1.-smoothstep(830.,1430.,elevation));
      float valley=1.-smoothstep(151.,582.,elevation);
      float light=smoothstep(.116,.341,sun.y);
      vec3 tone=mix(vec3(.716,.803,.916),vec3(1.266,1.278,1.224),dapple);
      vec3 outcrop=mix(col,col*tone,(.292+.444*valley)*light);
      float value=luma(outcrop);
      outcrop=mix(vec3(value),outcrop,1.046+.106*valley);
      // Overhead sky fills the shadows of the broadleaf canopy.
      float canopy=valley*smoothstep(.0,.062,outcrop.g-outcrop.b);
      outcrop+=vec3(.024,.024,.029)*canopy*(1.-smoothstep(.093,.534,value));
      outcrop+=vec3(.042,.037,.029)*smoothstep(.123,.472,value)*valley*light;
      // Hold the grey values of the sky and separate the sunlit faces
      // of the ridges from their cooler, forested slopes.
      float chalk=smoothstep(.44,.768,value);
      float shadow=1.-smoothstep(.135,.492,value);
      outcrop+=light*(vec3(.044,.047,.061)*chalk-vec3(.031,.041,.033)*shadow);
      float lift=smoothstep(218.,677.,elevation);
      outcrop*=mix(vec3(.973,.994,1.048),vec3(1.009,1.,.992),lift);
      // On the brighter side of the cloud layer, bring out the honey
      // tones of the stone without bleaching foam or the snowline.
      float lit=smoothstep(.133,.429,value)*(1.-smoothstep(.601,.926,value));
      vec3 amber=vec3(.132,.082,.048)*(.71+.383*dapple)*light;
      outcrop+=amber*lit*(.329+.611*valley);
      // At altitude retain the blue cast of occluded rock, while a
      // sunlit face still carries a thin warm edge against the sky.
      float spurs=light*smoothstep(173.,482.,elevation);
      vec3 coolStone=mix(outcrop*vec3(.706,.784,.842),vec3(.317,.442,.576),.133);
      float screen=1.-smoothstep(.58,.83,luma(outcrop));
      outcrop=mix(outcrop,coolStone,spurs*(.229+.566*screen));
      outcrop*=1.-.096*spurs*smoothstep(.12,.552,value)*(1.-chalk);
      outcrop=mix(vec3(luma(outcrop)),outcrop,1.+.113*light);
      col=mix(col,outcrop,cover);
   }
   // Meter pale sand and surf independently of the evergreen forest.
   // The continental shelf stays darker where the waves meet a cliff.
   if(aloft>.0&&pt.z<4420.&&elevation<99.){
      float shore=aloft*(1.-smoothstep(7.,99.,elevation));
      float shallows=smoothstep(.042,.263,col.b-col.r);
      float white=smoothstep(.534,.949,luma(col));
      vec3 tidal=col*mix(vec3(.908,.879,.829),vec3(.939,.889,.943),shallows);
      tidal=mix(tidal,vec3(luma(tidal)),.071+.106*shallows);
      tidal*=1.-.116*white;
      float skylight=moonlit()?0.:smoothstep(.138,.32,sun.y);
      float wet=smoothstep(.032,.162,min(col.b,col.g)-col.r);
      float sand=smoothstep(.381,.689,luma(col))*(1.-wet)*(1.-smoothstep(1.,7.3,elevation));
      vec3 seabed=col*vec3(.866,1.036,1.049);
      seabed+=vec3(.007,.022,.043)*smoothstep(.061,.344,col.g);
      vec3 shoreLight=mix(tidal,mix(seabed,tidal,white),wet);
      shoreLight+=vec3(.093,.104,.117)*sand;
      tidal=mix(tidal,shoreLight,skylight*.854);
      col=mix(col,tidal,shore);
   }
   // Low-angle light through the western valley. Use the surface
   // depth to separate the near shore from the ridges and the sky.
   float westLight=smoothstep(.164,.861,-direction.x)*terrain;
   float valley=westLight*smoothstep(173.,1162.,pt.z)*(1.-smoothstep(1819.,4371.,pt.z));
   float forest=smoothstep(.114,.469,direction.y+.074);
   float crag=valley*forest*(1.-smoothstep(.656,.956,sunFacing));
   vec3 cooler=mix(col*vec3(.64,.731,.816),vec3(.254,.32,.407),.115);
   col=mix(col,cooler,crag*(1.-smoothstep(.552,.886,luma(col)))*.864);
   float radiant=pow(sunFacing,37.)*westLight;
   vec3 amber=vec3(1.124,.724,.292);
   col+=amber*radiant*(.137+.353*openSky+.182*valley);
   col+=amber*pow(sunFacing,258.)*westLight*(.212+.292*openSky);
   if(moonlit()){
      // Meter the outdoor landscape separately from the lamps and sky.
      // Cool fill makes the shaded side of the trees legible on a phone.
      float y=luma(col);
      float hot=smoothstep(.572,.913,col.r)*smoothstep(.211,.448,col.r-col.b);
      float warm=hot*smoothstep(.046,.267,col.g-col.b);
      float lunar=pow(sunFacing,733.)*openSky;
      vec3 neutral=mix(col,vec3(y),.397);
      vec3 blue=neutral*vec3(.339,.523,.746)*(.714+.467*smoothstep(.439,.986,y));
      blue+=vec3(.029,.052,.083)*(.576+.571*region);
      blue+=vec3(.034,.051,.074)*smoothstep(.627,.913,y);
      vec3 night=mix(blue,col*vec3(.966,.986,1.059),max(warm,max(.729*openSky,lunar)));
      float pool=lanterns(pt,touching.xyz)*(1.-touching.w)*(1.-warm*.853);
      vec3 tungsten=vec3(1.178,.661,.219)*(.273+.781*neutral);
      night+=tungsten*pool*(1.-.617*night);
      col=mix(col,night,(1.-immersion.y)*(enclosed?.467:1.));
   }
   float wetness=immersion.y;
   if(clipScale<.784){
      vec4 crossing=wetEdge(col,p,pt,surface);
      col=crossing.rgb;
      wetness=crossing.a;
   }
   if(wetness>0.)col=mix(col,transmission(col,pt),wetness);
   if(glass.w>0.){
      float soft=textureLod(sceneTex,p,1.24).g;
      col=mix(col,vec3(soft)*vec3(.937,1.,1.065),glass.w*.16);
      col+=glass.w*glass.z*(.52+.51*luma(col));
   }
 }
 if(atlas.z==0.){
    float dusk=(1.-smoothstep(.116,.301,sun.y))*(1.-immersion.y);
    float noon=smoothstep(.337,.715,sun.y)*(1.-immersion.y);
    float key=smoothstep(.177,.836,luma(col));
    col=mix(col,col*mix(vec3(.851,.907,.996),vec3(1.032,.966,.921),key),dusk);
    col=mix(col,col*vec3(.953,1.009,1.053),noon);
    col=max(vec3(0.),col);
    vec3 shoulder=max(vec3(0.),col-.766);
    col=min(vec3(.766),col)+.284*(1.-exp(-shoulder*3.832));
 }
 float y=luma(col);
 col=mix(vec3(y),col,.964);
 col=clamp((col-.397)*1.078+.404,0.,1.);
 if(atlas.z==0.){
   vec3 warm=vec3(.989,1.004,1.013);
   vec3 cool=vec3(.987,.989,1.039);
   col*=mix(cool,warm,smoothstep(.091,.691,y));
   col+=vec3(.009,.008,.007)*(.47-y);
 }
 col=mix(col,vec3(.028,.06,.081),.078*(1.-smoothstep(.04,.49,y)));
 col+=vec3(.05,.024,.004)*smoothstep(.35,.84,y);
 if(atlas.z==0.&&immersion.y<1.&&!enclosed){
   // Retain some cool fill in the canopy. The filtered shadow end
   // should still carry color when the sun is behind a ridge.
   float green=smoothstep(.014,.146,col.g-col.b)*smoothstep(-.099,.064,col.g-col.r);
   float leaf=green*smoothstep(.136,.682,y);
   vec3 canopy=mix(col,col*vec3(1.014,.908,1.06),leaf);
   canopy=mix(canopy,vec3(luma(canopy)),leaf*.136);
   float low=1.-smoothstep(.164,.486,y);
   canopy+=vec3(-.005,.006,.018)*low*smoothstep(.038,.126,y);
   col=mix(col,canopy,1.-immersion.y);
 }
 if(atlas.z==0.)col*=1.-.145*dot(uv,uv)*.5;
 if(atlas.z>0.){
   vec2 world=vec2(atlas.x+uv.x*atlas.z,atlas.y-uv.y*atlas.w);
   vec2 q=world*.000156;
   float f=0.,a=.535;
   for(int i=0;i<6;i++){
     f+=a*texture(waterTex,q).b;
     q=mat2(1.63,1.29,-1.29,1.63)*q+vec2(.24,.12);
     a*=.525;
   }
   float w=texture(waterTex,world*.00019).r;
   vec3 fog=mix(vec3(.089,.195,.234),vec3(.68,.755,.73),smoothstep(.24,.91,f));
   float power=smoothstep(1440.,2016.,abs(world.x)+clamp((f-.47)*693.,-28.,318.));
   float north=1.-smoothstep(245.,790.,abs(world.x-474.));
   power=max(power,smoothstep(1360.+north*694.,1910.+north*354.,-world.y+(f-.54)*394.));
   power=max(power,smoothstep(2110.,2370.,world.y));
   col=mix(col,fog,power);
   float edge=max(abs(world.x)*.00044,abs(world.y-202.)*.000435);
   col=mix(col,vec3(.028,.132,.147),smoothstep(.604,1.284,edge)*(.86-.63*north*smoothstep(1400.,1930.,-world.y)));
   col+=vec3(.093,.058,.027)*max(0.,w-.28)*smoothstep(.11,1.07,edge);
 }
 if(hoverCode.x>.5)col=outlineFeature(col);
 vec3 pt=cameraPoint(p);
 if(historyWeight>0.)col=reproject(clamp(col,0.,1.),p,pt,edge);
 result=vec4(col,historyWeight<0.?1.:packedDepth(pt.z));
}
`;
const leavesOnly=treeProfile+`void main(){
 vec2 q=branchUV();
 if(fromAngle(q,dFdx(q),dFdy(q)).a<.42)discard;
}`;
// Only the weaker half of a dissolve may reuse one frame. Undo the
// prior lens and camera motion, then refine parallax with the depth
// already packed in the full-size history. No portrait or UI planes.
const overlap=`in vec2 uv;
out vec4 viewColor;
uniform vec4 oldRight,oldUp,oldFront;
void main(){
 vec3 v=vec3(uv*lens,1.);
 float along=max(.4,dot(oldFront.xyz,v));
 vec2 ray=vec2(dot(oldRight.xyz,v),dot(oldUp.xyz,v))/along;
 vec2 origin=.5+.5*ray;
 vec2 offset=.5*(vec2(oldRight.w,oldUp.w)-ray*oldFront.w);
 vec2 sampleAt=origin;
 for(int i=0;i<2;i++){
   float z=exp2(14.*textureLod(sceneTex,sampleAt,0.).a)-1.;
   sampleAt=origin+clamp(offset/max(.5,z),vec2(-.012),vec2(.012));
 }
 viewColor=vec4(textureLod(sceneTex,sampleAt,0.).rgb,1.);
}`;
// A rim of contiguous sectors, detached ballistic droplets, then
// entrained air. The water already in the depth buffer hides spray on
// the far side of the interface. There is no overlay on the controls.
const sprayEntry=`layout(location=0) in vec4 seed;
out vec2 shape;
out vec4 optics;
out vec3 incident;
void main(){
 vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
 float a=seed.y,rate=seed.z,phase=seed.w;
 float power=abs(entryVelocity.w);
 float force=entryVelocity.w>0.?1.:.54;
 float age=entryPoint.w;
 vec3 flow=entryVelocity.xyz;
 float shade=fract(phase*47.95);
 float jitter=fract(rate*109.193+phase*31.8);
 vec3 point=entryPoint.xyz;
 float alpha=power,kind=seed.x;
 shape=q*2.-1.;
 float size=0.;
 if(seed.x<.5){
    // The lip rises faster in a few narrow jets. Both adjoining
    // sectors evaluate their common edge with the same wave phase.
    a+=q.x*rate;
    vec2 arm=vec2(cos(a),sin(a));
    float launch=a+.239*entryPoint.x-.026*entryPoint.z;
    float drift=dot(arm,flow.xz)*inversesqrt(4.+dot(flow.xz,flow.xz));
    // Lower arcs in the lee of the impact. Vary the width and
    // spacing of the fans along the lip without breaking its seam.
    float arc=a+.084*sin(3.*launch)+.043*cos(12.*a+launch);
    float lobe=.5+.5*cos(5.*arc-.109*entryPoint.z);
    float jet=pow(.5+.5*cos(19.*arc+1.417*sin(13.*a)+.867*sin(26.*a)),2.48);
    float stream=.33+.163*sin(9.*arc)+.088*cos(13.*launch)+.072*sin(31.*a)+(.222+.268*lobe)*jet;
    float v=(1.65+2.97*power)*(.372+.96*stream+.141*drift);
    float lift=age*(v-4.905*age);
    float r=.708+age*(1.61+.821*power+.207*drift)+q.y*(.086+max(0.,lift)*.326)+.067*sin(12.*arc)+.041*cos(29.*launch);
    point.xz+=arm*r+flow.xz*(.676*age/(1.+1.41*age));
    vec2 offset=point.xz-entryPoint.xz;
    float base=entryExtent>0.?entryWave(length(entryOffset(point.xz))).x:0.;
    point.y+=base+mix(-.136,lift,q.y)+dot(entryGrade,offset);
    shape=vec2(a,q.y);
    alpha*=smoothstep(-.03,.087,lift)*(1.-smoothstep(.26,.581,age));
 }else{
    bool air=seed.x<1.5;
    float mist=step(2.5,seed.x);
    float t=age-phase*phase*(air?.058:.206);
    float elapsed=max(t,0.);
    vec2 arm=vec2(cos(a),sin(a));
    vec3 tangent;
    if(air){
       float rise=(1.981+power*4.776)*(.342+.658*rate);
       float lateral=.513+1.893*power*shade;
       tangent=vec3(arm.x*lateral,rise-9.81*elapsed,arm.y*lateral);
       tangent.xz+=flow.xz*(.387+.704*jitter);
       point.xz+=arm*(.646+.359*phase)+tangent.xz*elapsed;
       point.y+=dot(entryGrade,arm)*(.646+.359*phase)+elapsed*(rise-4.905*elapsed);
       size=(.00192+.0139*pow(jitter,3.93))*(.819+.403*power);
       bool tracked=false;
       if(seed.x>1.01&&entryExtent>0.){
          int i=int(round(32.*(seed.x-1.)))-1;
          vec4 drop=falling[i];
          if(drop.z>0.){
             tracked=true;
             float birth=.024+.006*float(i);
             float duration=drop.z-birth;
             t=age-birth;
             elapsed=clamp(t,0.,duration);
             vec2 origin=.693*arm;
             float h=dot(entryGrade,origin);
             float w=elapsed/duration;
             point.xz=entryPoint.xz+mix(origin,drop.xy,w);
             point.y=entryPoint.y+mix(h,drop.w,w)+4.905*elapsed*(duration-elapsed);
             tangent.xz=(drop.xy-origin)/duration;
             tangent.y=(drop.w-h)/duration+4.905*(duration-2.*elapsed);
             size=.0133+.0087*power;
             alpha*=1.-smoothstep(drop.z-.009,drop.z,age);
          }
       }
       if(!tracked)alpha*=smoothstep(-.039,.061,point.y-entryPoint.y-dot(entryGrade,point.xz-entryPoint.xz));
    }else if(seed.x>3.5){
       // The heavier drops use the solved height and flight time.
       // Their incoming vertical speed drives a much smaller spray
       // above the contact and a short train of air beneath it.
       int i=int(round((seed.x-4.)*16.));
       vec4 drop=falling[i];
       t=age-drop.z-.012*shade;
       if(drop.z==0.||t<=0.||t>.51){
          gl_Position=vec4(2.,2.,2.,1.);
          incident=front;optics=vec4(0.);
          return;
       }
       float angle=float(i)*2.399963+.041;
       vec2 origin=.693*vec2(cos(angle),sin(angle));
       float flight=drop.z-(.024+.006*float(i));
       vec2 travel=(drop.xy-origin)/flight;
       float height=drop.w-dot(entryGrade,origin);
       float hitSpeed=4.905*flight-height/flight+dot(entryGrade,travel);
       float kick=clamp(.291*hitSpeed,.24,1.47);
       point+=vec3(drop.x,drop.w,drop.y);
       alpha*=smoothstep(0.,.012,t);
       air=phase>.36;
       kind=air?1.:2.;
       vec2 lateral=travel*.16+arm*kick*(.469+.821*rate);
       if(air){
          float rise=kick*(.527+.589*jitter);
          // Short ballistic jets with linear drag. The normal component
          // is relative to the sloping patch where the drop fell.
          float drag=1.43+1.8*shade;
          float decay=exp(-drag*t),carry=(1.-decay)/drag;
          float h=rise*carry+(9.81/drag)*(carry-t);
          point.xz+=lateral*carry;
          point.y+=h+dot(entryGrade,lateral)*carry;
          tangent.xz=lateral*decay;
          tangent.y=(rise+dot(entryGrade,lateral))*decay-9.81*carry;
          alpha*=smoothstep(-.018,.019,h);
          size=(.0018+.0053*phase)*(.759+.473*kick);
       }else{
          float drag=7.31+4.74*shade;
          float decay=exp(-drag*t),carry=(1.-decay)/drag;
          float rise=.195+.217*jitter;
          float dive=kick*(.75+.709*shade);
          float h=rise*(t-carry)-dive*carry;
          point.xz+=lateral*carry;
          point.y+=h+dot(entryGrade,lateral)*carry;
          tangent.xz=lateral*decay;
          tangent.y=rise*(1.-decay)-dive*decay;
          size=.0023+.0057*rate;
          alpha*=smoothstep(.0,.029,-h);
       }
       alpha*=1.-smoothstep(.317,.501,t);
    }else{
       // As the hollow crown closes, packets of air enter in coherent
       // lobes around the rim. Carry them along the trajectory at birth.
       // Drag and buoyancy act on each pocket separately from then on.
       float birth=.042+.263*phase*phase;
       t=age-birth;
       elapsed=max(t,0.);
       float whorl=sin(a*11.+.071*entryPoint.x-1.87*phase)+.74*cos(a*23.+phase*2.);
       float drag=1.14+1.98*rate;
       float carry=exp(-drag*elapsed);
       float coil=(1.-carry)/drag;
       float buoyancy=.125+.511*shade;
       float spread=.68+.131*whorl+.25*rate;
       float lobe=.68+.28*whorl+.137*jitter;
       float push=1.15+.173*whorl+.61*jitter;
       vec3 v=flow*push;
       v.xz+=arm*(.39+power*lobe);
       v.y=min(-.41,v.y)-power*(.046+1.482*rate);
       float path=birth+.058;
       point.xz+=arm*spread+flow.xz*path;
       point.y+=dot(entryGrade,point.xz-entryPoint.xz)-.064-.177*shade;
       point+=v*coil;
       point.y+=buoyancy*(elapsed-coil);
       float spin=elapsed*(5.37+shade*5.88)+a*3.+.5*whorl;
       point.xz+=sin(vec2(spin,spin+1.76))*(.072+.153*coil);
       tangent=v*carry+vec3(0.,buoyancy*(1.-carry),0.);
       size=(.0024+.0154*pow(shade,2.79))*(1.05+.217*power);
       if(mist>0.)size=.062+.173*shade;
       alpha*=force*(1.-smoothstep(1.12,2.516,elapsed));
       alpha*=smoothstep(-.012,.105,entryPoint.y-point.y+dot(entryGrade,point.xz-entryPoint.xz));
    }
    alpha*=smoothstep(-.041,.019,t);
    vec2 u=vec2(dot(tangent,right),dot(tangent,up));
    u=normalize(u+vec2(.00014,.00026));
    vec2 rim=vec2(-u.y,u.x)*shape.x+u*shape.y*(air?1.33+.832*rate:.833+.103*rate);
    point+=(right*rim.x+up*rim.y)*size;
 }
 incident=point-eye;
 alpha*=smoothstep(.72*clipScale,1.13*clipScale,dot(front,incident));
 optics=vec4(kind,clamp(alpha,0.,1.),size,phase);
 gl_Position=projectPoint(point);
 // Clip the intact strip. Moving a single invisible corner to
 // screen space would stretch its neighbours across the lens.
}`;
const entryFoam=`in vec2 shape;
in vec4 optics;
in vec3 incident;
out vec4 result;
void main(){
 float age=entryPoint.w;
 float a=optics.y;
 if(a<=.0005)discard;
 vec3 ray=normalize(incident);
 vec3 key=vec3(.761,.922,.997)*(.681+.321*sun.y);
 if(optics.x<.5){
    vec2 ring=vec2(cos(shape.x),sin(shape.x));
    vec2 p=vec2(shape.x*1.27324,shape.y*.213-age*.37);
    vec3 face=textureLod(waterTex,p,1.014).rgb;
    vec3 drops=textureLod(waterTex,p*vec2(3.,1.2)+.147*face.gr,1.671).rgb;
    float thickness=.242*face.b+.293*face.g+.311*drops.r+.154*drops.g;
    vec3 cell=textureLod(waterTex,p*vec2(7.5,4.31)+.087*face.rb+vec2(.0,-.216)*age,2.08).rgb;
    float edge=shape.y+.12*(face.r-.5)+.065*(drops.b-.5)+.097*(cell.b-.5);
    float fringe=smoothstep(.866,.982,edge)*(1.-smoothstep(.965,1.031,edge));
    float lace=smoothstep(.433,.68,thickness+fringe*.214);
    float cut=smoothstep(.364,.551,thickness+.073*fringe-.094*shape.y);
    float thin=1.-smoothstep(.18,.521,age);
    vec2 st=gl_FragCoord.xy/resolution;
    vec2 offset=vec2(.081,.129)*(face.rg-.5)+vec2(.034,.046)*(drops.gr-.5);
    vec3 film=textureLod(sceneTex,clamp(st+offset,.005,.995),1.63).rgb;
    float gleam=pow(max(0.,dot(normalize(vec3(ring.x,1.,ring.y)),sun)),11.);
    // The film thins from its rim and tears into small lobes before
    // falling back. Scattered light catches both sides of each breakup.
    float tear=.344*drops.g+.382*cell.b+.274*face.r;
    float intact=smoothstep(.278,.434,tear+.112-.193*shape.y-.087*smoothstep(.139,.347,age));
    float glints=pow(cell.g,3.)*smoothstep(.472,.755,drops.b);
    a*=intact*(.153*thin+cut*(.417+.315*lace)+.568*fringe+.438*glints);
    vec3 skin=mix(film,key,.233+.583*lace*lace+.091*fringe);
    vec3 sunlit=warmSun*(.263*gleam+.167*fringe+.483*glints)*(.317+.683*lace);
    result=vec4(skin+sunlit,min(.93,a));

    return;
 }
 float d=dot(shape,shape);
 if(d>=1.)discard;
 if(optics.x>2.5){
    float cloud=textureLod(waterTex,shape*.114+vec2(optics.w,age*.217),2.).g;
    result=vec4(key,a*.156*(1.-d)*(1.-d)*(.489+cloud)*(1.-smoothstep(.297,.883,age)));
    return;
 }
 float z=sqrt(max(0.,1.-d));
 vec3 axis=normalize(cross(ray,up));
 vec3 normal=normalize(axis*shape.x+cross(axis,ray)*shape.y-ray*z);
 float gleam=pow(max(0.,dot(normal,normalize(sun-ray))),27.);
 float halo=smoothstep(.431,.83,d);
 // Project highlights into the bubble's tangent plane. Keep the
 // half-vector unit length, even on very wide shots.
 vec3 light=normalize(up*.714-right*.541-ray*.442);
 float spark=pow(max(.0,dot(normal,light)),21.);
 bool flying=optics.x<1.5;
 float rim=flying?.163+.647*smoothstep(.27,.99,shape.y+z*.261):
                  (.145+.773*halo)*(.761+.308*shape.y);
 vec2 st=gl_FragCoord.xy/resolution;
 vec2 bend=shape*vec2(.041,.064)*(1.-z);
 vec3 lensColor=textureLod(sceneTex,clamp(st+bend,.002,.998),1.2).rgb;
 vec3 hue=mix(lensColor,key,rim);
 hue+=gleam*warmSun+vec3(spark*.625);
 float cover=(flying?.378+.237*rim:.202+.583*halo)+.649*spark+.719*gleam;
 a*=min(1.,cover)*(1.-smoothstep(.849,1.,d));
 result=vec4(hue,a);
}`;

const programs={canopyShade:[canopyCast,canopyShade],sprayEntry:[sprayEntry,entryFoam],overlap:[skyVert,overlap],post:[metering,post],treesShadow:[treeVert,leavesOnly],sky:[skyVert,skyFrag],land:[ground,terrain],distant:[ridge,distant],water:[water,lake],trees:[treeVert,treeFrag]};
for(const p of Object.values(programs)){p[0]=common+p[0];p[1]=common+p[1]}
EV.world.programs=programs;EV.world.register=(name,v,f)=>programs[name]=[common+v,common+f];
EV.world.textures={skyTex:'sky.jpg',groundTex:'ground.jpg',surfaceTex:'surface.jpg',rockTex:'rock.jpg',grassTex:'meadow.jpg',crownsTex:'crowns.png',grassNormalTex:'grass-n.jpg',stoneNormalTex:'stone-n.jpg',stoneOrmTex:'stone-orm.jpg',soilTex:'soil.jpg',wallTex:'cliff.jpg',waterTex:'ripples.png',botanyTex:'botany.png'};
})();
