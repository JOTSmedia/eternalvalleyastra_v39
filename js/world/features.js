'use strict';
(() => {
const W=EV.world;
// Pick codes are for the render targets only. These are not plot IDs.
// The atlas uses the same codes as the world. Append new entries, or
// bake a new mask if their order or geography changes.
const names=[null,
 'grand-gate-closed','rainbow-bridge','central-plaza','tree','gate-walk',
 'avenue','west-garden-walk','lake-walk','moorish-oasis','moorish-interior',
 'cathedral','cathedral-interior','canyon-path','sun-kiva-exterior','kiva-interior',
 'desert-canyon','zen-pagoda','pagoda-interior','torii','kaya-island',
 'guardian','kaya-causeway','starlight-pavilion','baal-temple','waterfall',
 'upper-falls','underwater-plunge-pool','underwater-koi','underwater-bathymetric',
 'underwater-coral-reef','underwater-abyss','sample',
 'headwater-reservoir','alpine-spring','rainbow-river','estuary','waterfall-lake',
 'sea','lower-basin','north-channel','upper-channel',
 'ridge','canyon','coast','eastern-woods','west-slope','headland','valley-floor',
 'isle','shelf-bed','deep-bed','lake-bed','springs-bed','river-bed','reef-bed',
 ...(EV.gardens||[]).map(g=>g.id),...W.inletSites.map(s=>s.id),'sea-landing','baal-interior','fern-crossing'
];
const ids=Object.fromEntries(names.map((s,i)=>[s,i]));
const tag=(v,t,d)=>({tag:v,title:t,detail:d});
const overrides={
 tree:tag('Tree Fountain','Tree of Life','The great tree rises from a tiered fountain at the meeting of the garden paths.'),
 torii:tag('Mirror Lake','Torii gate','A vermilion gateway in the water west of the pagoda.'),
 guardian:tag('Kaya Island','Island guardian','The husky on the overlook faces the open sea.'),
 'gate-walk':tag('Garden walk','Gate promenade','A rising stone path joins the entrance to Rainbow Bridge.'),
 avenue:tag('Garden walk','Avenue to the fountain','Follow the paved path north from the bridge to the Tree of Life.'),
 'canyon-path':tag('Desert Canyon','Western plateau','Weathered sandstone and trails lead toward Sun-Kiva and the Phantasm Tree.'),
 'lower-basin':tag('Fresh water','Plunge Pool','Water gathers below the Great Cataract before flowing into the valley.'),
 'upper-channel':tag('Fresh water','Mountain river','The mountain stream feeds the upper falls.'),
 'north-channel':tag('Fresh water','Upper river','Water from the foot of the falls travels south through the valley.'),
 sea:tag('Salt water','Open sea','Explore the coast and dive off Kaya Island.'),
 ridge:tag('Landscape','Mountain ridge','High ground around the northern lakes and falls.'),
 canyon:tag('Landscape','Desert Canyon','A sweep of sandstone outcrops on the western slopes.'),
 coast:tag('Landscape','Valley coast','Follow the shore to the mouth of Rainbow River.'),
 'eastern-woods':tag('Landscape','Eastern slopes','Woodlands surround Mirror Lake and the pagoda.'),
 'west-slope':tag('Landscape','Western slopes','Garden paths lead west from the fountain toward the oasis.'),
 headland:tag('Landscape','Outer ridges','The mountains at the edge of the valley.'),
 'valley-floor':tag('Landscape','Valley floor','Explore the gardens between the main entrance and the falls.'),
 isle:tag('Landscape','Kaya Island','A stone causeway leads to the island gardens.'),
 'shelf-bed':tag('Underwater','Coastal shelf','A shallow seabed off the coast.'),
 'deep-bed':tag('Underwater','Deep seabed','The seabed descends into the dark water beyond the reef.'),
 'lake-bed':tag('Underwater','Lake bed','The shallows and deeper floor of Mirror Lake.'),
 'springs-bed':tag('Underwater','Mountain basin','The bed of the high mountain waters.'),
 'river-bed':tag('Underwater','Riverbed','Stones and sediment below the current.'),
 'reef-bed':tag('Underwater','Reef slope','The seabed below the coral gardens.'),
 sample:tag('Example only','Sample garden','A demonstration layout. No verified parcel is placed here.')
};
const routes={tree:'central-plaza',torii:'waterfall-lake',guardian:'kaya-island'};
// Hover describes a broad part of the valley. The fine, per-mesh ID
// stays available to a deliberate tap without flashing every tree or wall.
function direction(x,z){
 if(!Number.isFinite(x+z)||Math.abs(x)>2039||z< -1767||z>2311)return null;
 if(z>1570||z>960&&(x<748||x>1380))return ['South','Open sea'];
 if(z>948&&x>=748&&x<=1380)return ['Southeast','Kaya Island'];
 if(z< -1052)return ['North','Highlands'];
 if(x< -512&&z< -235)return ['Northwest','Desert Canyon'];
 if(W.westernSite(x,z))return ['West',z<508?'Western headwaters':'Willow Gorge'];
 if(W.inletSite(x,z))return ['Northeast','Mirror Lake headwaters'];
 if(x>429&&z< -488)return ['Northeast','Cathedral heights'];
 if(z< -493)return ['North','The falls'];
 if(x>451&&z<531)return ['East','Mirror Lake'];
 if(z>692)return ['South','Coast'];
 if(x< -431)return ['West','Oasis gardens'];
 if(z>312&&Math.abs(x)<415)return ['South','Rainbow River'];
 return ['Central','Valley gardens'];
}
function hover(feature,x,z){
 if(feature?.plot)return feature;
 const region=direction(x,z);
 if(!region)return null;
 const [tag,heading]=region;
 return {id:heading,quiet:true,information:{tag,heading}};
}
function feature(code,cam){
 const key=names[code];
 if(!key)return null;
 const name=key==='grand-gate-closed'&&cam?.gate>.63?'grand-gate-open':routes[key]||key;
 const p=EV.place(name);
 const config=overrides[key];
 const information=config&&!p?{...config,heading:config.title}:EV.inspect.landmark(p,config);
 const landing=key==='sea-landing'||key==='baal-interior'||key==='fern-crossing';
 const inlet=W.inletSites.some(site=>site.id===key);
 return {key,id:code,place:p,information,
    water:(code>=33&&code<=41)||inlet||p?.garden?.water!=null,region:code>=42&&!p?.garden&&!inlet&&!landing,building:landing||code<27||!!p?.garden,plot:key==='sample'||!!p?.garden};
}
// The alpha channel is originally opaque here. Retain its normal
// coverage on mirrors and transparent effects. Downstream lighting,
// refraction and bloom use RGB and the original depth texture.
function encode(key,src){
 if(key==='post'||key==='sky'||!src.includes('out vec4 result;'))return src;
 let code='featureCode';
 const id=name=>ids[name]+'.';
 if(key==='cascade')code='world.x< -950.?'+id('west-falls')+':world.x>896.?'+id('mirror-cascade')+':world.z < -1130. ? '+id('upper-falls')+':'+id('waterfall');
 if(key==='inlay')code=`featureCode>254.&&world.x>98.&&world.x<266.&&abs(world.z+480.)<20.?${id('fern-crossing')}:featureCode`;
 if(key==='water')code=`surfaceTag(world)`;
 const landscape=['trees','grove','boulder','outcrop','crag','garden','sprig','thicket'].includes(key);
 if(key==='land')code='groundTag(world,depth)';
 else if(landscape)code='featureCode<254.?featureCode:groundTag(world,0.)';
 const surface=`float surfaceTag(vec3 p){
   if(p.x< -827.&&p.x> -1533.&&p.z>88.&&p.z<964.)
      return p.x< -1224.?${id('western-spring')}:p.x< -1014.&&p.z<508.?${id('west-falls')}:${id('willow-gorge')};
   if(p.x>896.&&p.z< -59.&&p.z> -925.)return p.z< -480.?${id('high-tarn')}:${id('mirror-cascade')};
   if(p.z< -1397.)return p.x<399.?${id('upper-channel')}:${id('alpine-spring')};
   if(p.z< -913.)return ${id('headwater-reservoir')};
   if(p.z< -596.)return ${id('lower-basin')};
   if(p.y>80.)return ${id('north-channel')};
   if(p.x>434.&&p.y>53.&&p.z<505.)return ${id('waterfall-lake')};
   if(p.y<.22&&p.z>724.){
      if(p.z<1061.&&abs(p.x-185.)<106.)return ${id('estuary')};
      return ${id('sea')};
   }
   return ${id('rainbow-river')};
 }`;
 const ground=`float groundTag(vec3 p,float wet){
   if(wet>.21){
      if(p.z< -913.)return ${id('springs-bed')};
      if(p.y+wet>.75)return p.x>434.?${id('lake-bed')}:${id('river-bed')};
      if(p.y< -74.)return ${id('deep-bed')};
      return p.z>1500.&&p.x>1200.?${id('reef-bed')}:${id('shelf-bed')};
   }
   if(p.z>1070.&&p.z<1620.&&p.x>752.&&p.x<1380.)return ${id('isle')};
   if(p.z>805.)return ${id('coast')};
   if(p.z< -818.&&abs(p.x)<1278.)return ${id('ridge')};
   if(p.x< -568.&&p.z< -232.&&p.x> -1369.&&p.z> -1084.)return ${id('canyon')};
   if(p.y>353.||abs(p.x)>1560.)return ${id('headland')};
   if(p.x>375.)return ${id('eastern-woods')};
   if(p.x< -243.)return ${id('west-slope')};
   return ${id('valley-floor')};
 }`;
 return src.replace(/void\s+main\s*\(\s*\)/,'void paintScene()')+`
 uniform float featureCode;
 ${key==='water'?surface:key==='land'||landscape?ground:''}
 void main(){
   paintScene();
   if(!reflecting&&featureCode>0.)result.a=(${code})/255.;
 }`;
}
W.features={names,ids,feature,encode,direction,hover};
})();
