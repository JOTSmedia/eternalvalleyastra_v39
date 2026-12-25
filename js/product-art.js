'use strict';
(() => {
// The same cut silhouette is used for the landscape print, engraving
// and embroidery. The portrait can be substituted independently.
const marks={
 dog:[
  'M57 174Q34 182 16 173Q4 168 6 163Q7 159 15 162Q34 170 44 161C35 150 38 130 52 115Q65 103 70 79L67 83 71 67Q64 68 58 61L65 51Q68 30 82 26Q91 13 108 14Q128 13 138 25L144 33 170 34Q179 35 177 42L173 51Q170 56 159 57L153 64Q149 69 132 68L124 71Q127 78 137 88L131 87Q139 98 135 113L138 119 132 118Q126 135 128 158Q129 166 144 166Q151 168 149 176H112L104 145 100 167Q109 171 107 179H65Q60 179 57 174Z',
  'M91 29Q83 33 79 53Q75 67 86 69Q102 69 105 40 M118 34Q123 29 128 34 M146 51Q156 55 170 49 M71 77Q91 93 124 79 M78 83L84 92 91 90 M60 121Q85 109 93 134Q95 142 80 161L95 166 M107 115L113 161 M134 170L137 176 M125 171L128 176'
 ],
 cat:[
  'M75 176C58 184 36 181 23 168C9 154 12 127 22 118Q28 111 30 120Q20 146 33 157Q44 166 56 161C44 144 52 121 69 107Q81 93 84 69Q72 58 76 44L69 11Q86 17 98 29L116 26 140 9 136 41Q145 49 145 57L156 64Q158 70 151 73L145 81 131 85Q126 105 121 122L123 161Q124 167 135 167Q143 169 139 178H112L105 162Q108 169 104 177Z',
  'M79 23L94 37 M119 38L133 24 131 43 M119 55Q126 49 133 54Q126 60 119 55 M139 70L174 63 M139 73L176 77 M137 76L167 87 M83 77Q92 90 119 89 M71 121Q92 108 99 135Q101 143 90 164L102 170 M109 115L111 162'
 ],
 rabbit:[
  'M48 159C28 162 22 144 35 134Q42 130 49 133C51 108 73 100 82 95Q79 80 96 64C90 58 55 24 69 10Q78 2 96 28L111 57Q109 37 119 17Q129 1 137 10Q145 21 135 45L125 65Q141 68 148 83L155 95Q163 102 149 109L131 112 123 130 128 160Q146 162 143 173H116L109 166Q113 176 105 178H68Q51 177 48 159Z',
  'M76 20Q88 32 99 57 M128 21Q126 33 117 58 M130 85Q135 81 139 87Q134 91 130 85 M144 100L171 97 M144 104L168 110 M68 119Q91 112 96 135Q98 146 87 161L105 169 M111 133L117 161'
 ],
 bird:[
  'M71 117L17 160 46 148 24 168 87 142Q103 146 114 143L122 155 53 170 25 162 50 175 36 180Q82 174 127 159L162 158 149 153 184 141 141 150 133 135Q162 117 150 80L147 62 164 53 146 47C139 25 111 22 94 38Q87 45 81 68L49 104 57 102 48 112Z M120 141L129 137 136 151 128 154Z',
  'M115 70Q89 75 67 113Q89 117 110 101Q122 89 115 70Z M110 79L78 108 M115 85L94 104 M128 47A3 3 0 1 0 129 47 M136 71Q147 94 136 111'
 ],
 paw:[
  'M100 81C79 79 65 102 55 112C38 128 25 137 37 156C53 179 79 162 100 162C120 162 147 181 163 154C175 134 158 126 142 110C129 96 124 80 100 81Z M66 22C38 29 55 80 76 73C96 66 88 18 66 22Z M134 22C162 29 145 80 124 73C104 66 112 18 134 22Z M26 62C1 75 37 119 50 102C60 89 41 55 26 62Z M174 62C199 75 163 119 150 102C140 89 159 55 174 62Z',
  'M100 141L78 119C68 106 89 95 100 110C111 95 132 106 122 119Z'
 ]
};
const families={pk_print_framed:3,pk_crystal_block:2,pk_hardcover_book:3,pk_ceramic_mug:2,
 pk_custom_plush:2,pk_suncatcher:2,pk_sticker_pack:1,'concept-bandana':3,'concept-tee':3};
const portraits=['pk_print_framed','pk_crystal_block','pk_hardcover_book','pk_ceramic_mug','pk_sticker_pack'];
const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const jpeg='data:image/jpeg;base64,';
// Reject paths and remote sources before either the canvas or the SVG
// sees a portrait. Supported photos were re-encoded locally on import.
EV.artPhoto=data=>typeof data==='string'&&data.startsWith(jpeg)&&(data.length-jpeg.length)%4===0&&
  /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(data);
let serial=0;
EV.productArt=(id,{option=0,name='',animal='dog',photo=null}={})=>{
 if(typeof id!=='string'||!Object.hasOwn(families,id))return '';
 const opt=Number.isInteger(option)&&option>=0&&option<families[id]?option:0;
 const pet=typeof animal==='string'&&Object.hasOwn(marks,animal)?animal:'dog';
 const label=typeof name==='string'?name.replace(/[\u0000-\u001f\u007f\ud800-\udfff\ufffe\uffff]/gu,' ').trim().toUpperCase():'';
 const prefix='evKeepsake'+(++serial)+'-';
 const defs=[];
 const url=k=>`url(#${prefix}${k})`;
 const use=(k,attrs='')=>`<use href="#${prefix}${k}" ${attrs}/>`;
 const group=(k,content)=>defs.push(`<g id="${prefix}${k}">${content}</g>`);
 const clip=(k,shape)=>{defs.push(`<clipPath id="${prefix}${k}">${shape}</clipPath>`);return url(k)};
 function ramp(k,list,axis='h'){
    const radial=axis.startsWith('r');
    const tag=radial?'radialGradient':'linearGradient';
    const direction={h:'',v:'x2="0" y2="1"',d:'x2="1" y2="1"',u:'x1="0" x2="1" y1="1" y2="0"',
       r:'cx=".31" cy=".23" r=".83"',rc:'cx=".5" cy=".5" r=".5"'}[axis];
    const colors=list.split(' ');
    defs.push(`<${tag} id="${prefix}${k}" ${direction}>${colors.map((entry,i)=>{
       const [c,o,f]=entry.split('/');
       return `<stop offset="${f??(i/(colors.length-1)).toFixed(3)}" stop-color="${c}"${o?' stop-opacity="'+o+'"':''}/>`;
    }).join('')}</${tag}>`);
    return url(k);
 }
 const rect=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
 const oval=(x,y,a,b,c)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"/>`;
 const path=(d,c,extra='')=>`<path d="${d}" fill="${c}" ${extra}/>`;
 const line=(d,c,w=1,o=1,dash='')=>path(d,'none',`stroke="${c}" stroke-width="${w}" opacity="${o}"${dash?' stroke-dasharray="'+dash+'"':''}`);
 const transform=(t,content)=>`<g transform="${t}">${content}</g>`;
 function textile(){
    defs.push(`<pattern id="${prefix}weave" patternUnits="userSpaceOnUse" width="3.1" height="3.1">
    ${line('M0 .5H3.1 M.5 0V3.1','#fffbeb',.52,.21)}${line('M0 2H3.1 M2 0V3.1','#211a10',.46,.26)}</pattern>`);
    return url('weave');
 }
 const gold=ramp('gold','#87612e #c69c53 #f3d98f #b68843 #f7e4ad #ab803e','d');
 const wash=ramp('wash','#fffdf6/.65 #fffef9/.12 #b1a491/.21','r');
 const light=ramp('light','#ffffff/.56 #ffffff/.08/.46 #ffffff/0/.48 #fcf7ea/.09/.91 #ffffff/.36','d');
 const shade=ramp('shade','#382719/.49 #4e3f2f/.23 #624f37/0','rc');
 const shadow=(x,y,w,h,opacity=1)=>`<g opacity="${opacity}">${oval(x,y,w,h,shade)}</g>`;
 function blurred(content,alpha=.2){
    if(!defs.some(s=>s.startsWith('<filter')))defs.push(`<filter id="${prefix}soft" x="-35%" y="-40%" width="170%" height="185%"><feGaussianBlur stdDeviation="6"/></filter>`);
    return `<g filter="${url('soft')}" opacity="${alpha}">${content}</g>`;
 }
 const seal=(x,y,size,ink)=>use('pet',`fill="${ink}" transform="translate(${x-size/2} ${y-size/2}) scale(${size/200})"`);
 const [outline,engraving]=marks[pet];
 group('pet',path(outline,'inherit','fill-rule="evenodd"')+line(engraving,'#f9ebc9',2.64,.62));
 function signed(x,y,w,c,size){
    if(!label)return transform(`translate(${x} ${y-size*.3})`,
       line('M-29 0H-10M10 0H29',c,.83,.72)+path('M0-5Q.7-.8 5 0Q.7.8 0 5Q-.7.8-5 0Q-.7-.8 0-5Z',c));
    let em=0;
    for(const ch of label){
       if(/[MWmw]|[^\x00-\u02ff]/u.test(ch))em+=1.1;
       else em+=/[ilI .']/u.test(ch) ? .4 : .77;
    }
    const fit=em*size>w?` textLength="${w}" lengthAdjust="spacingAndGlyphs"`:'';
    return `<text x="${x}" y="${y}" text-anchor="middle" style="font-family:Georgia,serif;font-size:${size}px;letter-spacing:.045em;text-transform:none" fill="${c}"${fit}>${escape(label)}</text>`;
 }
 // All local portraits stay in this one SVG. Check the entire data
 // URI and base64 padding before binding it to an image element.
 let personal=false;
 function portraitSource(){
    if(EV.artPhoto(photo)){
       personal=true;
       defs.push(`<image id="${prefix}art" width="200" height="200" preserveAspectRatio="xMidYMid slice" href="${photo}"/>`);
       return;
    }
    const sky=ramp('sky','#87aead #f8e5bc #e5aa7c','v');
    const hills=ramp('hills','#5e8d88 #2c5c57','d');
    group('fir',path('M0 0L-6 23 -3 21 -10 36 -5 34 -14 52 -8 50 -17 68 -2 63 -2 78 2 78 2 63 16 68 8 51 13 53 6 34 10 36 3 20 6 23Z','inherit'));
    group('art',rect(0,0,200,200,sky)+oval(128,62,38,38,'#fff3ce')+
       line('M17 43Q41 40 62 44 M48 46H92 M151 33H193','#fff5d8',2,.51)+
       path('M0 70L26 54 42 60 58 51 93 76 123 66 143 80 182 52 200 63V159H0Z','#8ea49a')+
       path('M0 89Q48 64 92 95Q143 110 200 75V173H0Z',hills)+
       path('M0 119Q48 107 90 111T200 103V200H0Z','#d7d4aa')+
       line('M26 119H113 M137 118H171 M123 123H152 M58 130H111 M115 138H176','#ffefc0',1.7,.74)+
       path('M0 97Q24 123 82 131L0 139Z M200 122L161 125 200 105Z','#265450')+
       [[15,47,1.09],[33,78,.72],[4,81,.61],[185,68,.717],[196,61,.735]].map(([x,y,s])=>
          use('fir',`fill="#254d46" transform="translate(${x} ${y}) scale(${s})"`)).join('')+
       path('M0 148Q37 132 91 151T200 153V200H0Z','#c49554')+
       path('M0 163Q97 140 200 170V200H0Z','#25443b')+
       seal(95,113,122,'#182f2c')+
       line('M19 180L11 145M19 176L26 152M19 175L8 160M41 172L33 153M41 179L48 157M157 178L166 146M158 173L146 155M183 177L177 133M181 165L191 144','#c8b47b',1.5,.87));
 }
 if(portraits.includes(id)||(photo&&(id==='concept-tee'||id==='concept-bandana')))portraitSource();
 const portrait=(x,y,w)=>use('art',`transform="translate(${x} ${y}) scale(${w/200})"`);
 function roundPrint(x,y,r){
    return `<g clip-path="${clip('print',oval(x,y,r,r,'#fff'))}">${portrait(x-r,y-r,r*2)}</g>`;
 }
 const through=(key,shape,content)=>`<g clip-path="${clip(key,shape)}">${content}</g>`;
 const fade=(alpha,content)=>`<g opacity="${alpha}">${content}</g>`;
 const star=(x,y,s,c)=>transform(`translate(${x} ${y}) scale(${s})`,path('M0-9Q.6-.8 7 0Q.6.8 0 9Q-.6.8-7 0Q-.6-.8 0-9Z',c));
 const sprig=(x,y,s,c)=>transform(`translate(${x} ${y}) scale(${s} ${Math.abs(s)})`,
   line('M0 0Q-31-6-46-34',c,1.2)+path('M-8-2Q-16-3-15-15Q-7-10-8-2 M-11-3Q-23 3-29-2Q-19-6-11-3 M-24-10Q-31-15-26-26Q-20-20-24-10 M-27-12Q-38-8-44-17Q-34-19-27-12 M-36-21Q-40-32-35-37Q-30-30-36-21 M-42-28Q-52-31-53-44Q-43-39-42-28',c));
 const laurels=(x,y,w,s,c)=>sprig(x-w,y,s,c)+sprig(x+w,y,-s,c);
 const iridescent=()=>ramp('prism','#9ec5ce #dce8e8 #faf6ca #f2c1ac #dbc7ec #9fcad7 #ebf8db #fcebb6','d');
 // The studio floor runs right to the edges, including on narrow cards.
 const studio=rect(0,0,500,400,'#f1eee6')+rect(0,0,500,400,wash)+
   rect(0,0,500,400,ramp('window','#ece4d4/0 #fffdfa/.6/.18 #fffefa/.05/.27 #f6f2ec/.01/.55 #d7cdbb/.17/.65 #fffffa/.28/.86 #fffef5/0','d'));

 function framed(){
   const [face,edge,depth,glint]=[
     ['#bf9954 #f1cd87 #cfaa63 #ae8743 #e4c07b','#89622e','#644421','#ffefbf'],
     ['#875439 #ae7853 #794326 #5e321d #925831','#583321','#412415','#e4b786'],
     ['#353532 #56544d #272927 #151916 #31312e','#111410','#0e110f','#b3ac9c']
   ][opt];
   const timber=ramp('wood',face,'d');
   const mat=ramp('mat','#d8cbb5 #fcf9ee/.98/.09 #fffdf6 #efe9db','d');
   const grain=(length,t)=>transform(t,[
     [1.3,glint,1,.9],[3,depth,.7,.57],[5,glint,.6,.38],[7,depth,.45,.36],
     [8.5,glint,.75,.4],[11,depth,1.5,.43],[12,glint,.7,.9],[14,depth,1,.6]
   ].map(([y,color,width,alpha],i)=>line(`M${y} ${y} q${length*.24} ${i%3-1} ${length*.47-y} 0 T${length-y} ${y}`,color,width,alpha)).join(''));
   const frame=path('M372 38L383 44V350L372 353Z',depth)+rect(120,38,252,315,timber,1)+
     grain(252,'translate(120 38)')+grain(315,'translate(372 38) rotate(90)')+
     grain(252,'translate(372 353) rotate(180)')+grain(315,'translate(120 353) rotate(270)')+
     line('M120 38L138 56 M372 38L354 56 M120 353L138 335 M372 353L354 335',depth,1,.7)+
     rect(135,53,222,285,edge)+rect(137,55,218,281,depth)+rect(138,56,218,281,mat)+
     line('M137 336H355V56',glint,1.5)+line('M139 335V57H355',depth,2.4,.33)+
     rect(157,78,180,180,'#bdb3a1')+path('M157 258L159 255H335V80L337 78V258Z','#fff')+
     portrait(159,80,176)+signed(247,299,175,'#4a483a',24)+
     (label?star(247,316,.6,gold):'')+fade(.35,rect(138,56,218,281,light));
   return shadow(273,357,186,20)+blurred(path('M120 352L417 333 453 351 375 363Z','#57442a'),.3)+
     transform('matrix(1 .038 0 1 0 -9)',frame);
 }

 function crystal(){
   const w=opt?225:210, h=opt?300:294;
   const edge=ramp('cut','#edf7f1 #acd0cd #fff #c5d5d3 #739898 #dceced','v');
   const glass=ramp('glass','#fff/.93 #cbe1d9/.32 #fff/.46 #a1c0b9/.32','d');
   const joint=ramp('joint','#fff #8babad #f8ffff #c3d0c7 #8fa7a5','h');
   const p=w-32;
   const body=path(`M${w} 0l19 10v${h-17}l-19 7Z`,edge)+
     path(`M0 ${h}l20-12h${w-1}l-19 12Z`,joint)+
     path(`M0 0l19 10h${w}l-19-10Z`,'#fff')+
     line(`M${w+18} 12V${h-9} M${w+3} 5V${h-4}`,'#fff',1.3,.9)+
     rect(0,0,w,h,'#91aaa9',2)+rect(1,1,w-2,h-2,edge,2)+rect(4,4,w-8,h-8,glass,1)+
     rect(7,7,w-14,h-15,'#f5f3e9',1)+portrait(16,16,p)+
     signed(w/2,(p+h)/2+14,w-48,'#34504e',23)+
     (label?laurels(w/2,h-19,5,.34,'#b38b4d'):'')+
     rect(2,2,w-4,h-4,light,2)+
     line(`M3 ${h-4}V3H${w-3} M${w-5} 5V${h-5}H4`,'#fff',2,.87)+
     path(`M${w} 0l9 5-8 122Z M3 ${h-2}l92-1-86-4Z`,'#fff')+
     star(w-1,9,1.65,'#fff')+star(4,h-3,1,'#fff');
   return shadow(266,352,161,24,.95)+blurred(path('M151 343L395 321 447 338 362 359Z','#87755f'),.25)+
     transform(`matrix(1 .05 0 1 ${240-w/2} ${194-h/2-w*.025})`,body);
 }

 function book(){
   const cloth=ramp('cloth',[
     '#e8d3aa #f6e7c4 #dcc291 #bea371','#204741 #37635a #244b48 #152f31','#c8948d #e9b9ab #cb948d #9c6864'
   ][opt],'d');
   const [binding,ink]=[['#7f5b2c','#765222'],['#162d2c','#fae4ac'],['#804842','#663d35']][opt];
   const spine=ramp('spine','#190f03/.35 #fffbdd/.42 #c3955e/.02 #261909/.28 #150d04/.4 #fdf2c5/.22 #e8c998/0');
   const pages=ramp('paper','#9d8e73 #fffbed #ebdfc1 #b8a98a','v');
   const weave=textile();
   const cover=rect(-3,16,249,309,binding,4)+
     path('M-5 4H12V325Q-7 324-6 306Z',binding)+
     path('M7 301H241L238 321H7Q0 317 7 301',pages)+
     line('M5 312H240 M6 315H239 M6 319H239','#82664c',.7,.54)+
     path('M48 316H62L57 341 51 336 43 339Z',binding)+
     rect(-5,0,252,310,binding,5)+rect(-5,0,252,307,cloth,5)+rect(-5,0,252,307,weave,5)+
     rect(-5,0,31,307,spine,4)+line('M11 0H242Q246 0 246 5','#ffefcd',2,.58)+
     line('M31 17H231V290H31ZM36 22H226V285H36Z',gold,1.25)+
     star(131,43,.9,gold)+laurels(131,50,14,.45,gold)+
     oval(131,137,76,76,gold)+oval(131,137,73,73,binding)+roundPrint(131,137,71)+
     fade(.45,oval(131,137,71,71,light))+signed(131,251,172,ink,26)+
     (label?star(131,269,.65,gold):'')+line('M36 42Q52 41 54 22 M208 22Q210 41 226 42 M36 265Q54 266 54 285 M208 285Q210 266 226 265',gold,1.6);
   return shadow(251,350,192,26,.56)+
     transform('matrix(1 .105 -.16 .968 154 22)',blurred(rect(5,21,255,313,'#432e17',6),.31)+cover);
 }

 function mug(){
   const glaze=ramp('glaze',opt?
     '#142d2a #3a655b #527e6c #396354 #1c433c #102d29 #2f514a':
     '#bbafa0 #eeeae0 #fffef9 #faf9f3 #ece8dd #cbc3b6 #ded7cb');
   const handle=ramp('handle',opt?'#31514a #55816f #1b3a34 #142c28':'#d4c9b9 #fffdf8 #d3cdc0 #aaa094','d');
   const inside=ramp('inside',opt?'#0f2625 #1b3f37 #527a68':'#968c80 #beb6ab #efe8db','u');
   const rim=opt?'#749689':'#fffdf8';
   const outer=opt?'#16332e':'#a9a091';
   const bowl='M88 82C89 147 94 258 99 302C102 349 314 349 317 302Q326 172 328 82Z';
   const ear='M312 123C448 48 465 268 311 284L310 253C414 245 421 100 315 156Z';
   const foot=ramp('foot','#271d13/.3 #332516/0/.09 #392b20/0/.79 #2b2215/.19','v');
   const shine=ramp('shine','#fff/0 #fff/.21 #fff/.02 #fff/0');
   return shadow(240,335,181,30)+shadow(207,332,119,12)+
     path(ear,handle,`stroke="${outer}" stroke-width="1.4"`)+
     line('M316 130C438 66 454 259 318 279',rim,4,.51)+line('M322 253C401 242 421 142 365 142',outer,5,.64)+
     oval(208,315,102,23,outer)+path(bowl,glaze)+path(bowl,foot)+
     oval(208,82,120,25,rim)+oval(208,82,113,19,inside)+
     line('M91 83C101 113 315 114 325 82',rim,2.4,.88)+
     path('M107 98L117 293Q136 316 164 316L158 108Z',shine)+
     oval(208,193,72,71,gold)+oval(208,193,69.8,68.8,rim)+roundPrint(208,193,67)+
     fade(.4,oval(208,193,67,67,light))+laurels(208,265,46,.69,gold)+
     (label?signed(208,288,166,opt?'#fae5b2':'#69502f',20):'')+
     `<text x="208" y="${label?309:292}" text-anchor="middle" style="font-family:Georgia,serif;font-style:italic;font-size:16px;text-transform:none;letter-spacing:0" fill="${opt?'#e3c684':'#987535'}">ALWAYS IN MY HEART</text>`+
     line('M102 110L108 242 M318 109L315 175',rim,2,.28);
 }
 function suncatcher(){
   const prism=iridescent();
   const pane=ramp('pane','#fff/.84 #c2d9d6/.81 #e8f2eb/.45 #aecbce/.82 #fff/.9','d');
   const face=ramp('inner','#e6efe6 #abc5c5 #f4f3db','u');
   const glimmer=ramp('beam','#edafa4/0 #edafae/.6 #fad67b/.48 #a9e8c6/.7 #95c9ea/.68 #d5b0dd/.54 #e9b5ce/0','v');
   const points=opt?
     [[250,122],[286,95],[329,91],[365,109],[390,150],[391,194],[372,236],[323,287],[250,350],[177,287],[128,236],[109,194],[110,150],[135,109],[171,91],[214,95]]:
     [[250,79],[278,113],[306,155],[338,213],[352,257],[344,298],[322,328],[287,346],[250,353],[213,346],[178,328],[156,298],[148,257],[162,213],[194,155],[222,113]];
   const center=opt?208:230;
   const inset=points.map(([x,y])=>[Math.round(250+(x-250)*.72),Math.round(center+(y-center)*.71)]);
   const facets=['#688d97','#fff','#b5d3db','#f8dbab','#fff','#6c959e','#e0f4f3','#efb6a5','#fff','#a4d0b4','#87a1be','#fffbf0','#89acaf','#fff','#e8c764','#d5deeb'];
   const poly=(p,c)=>path('M'+p.join(' ')+'Z',c,'stroke="#fff" stroke-width=".8"');
   const jewel=poly(points,prism)+points.map((p,i)=>{
     const n=(i+1)%points.length;
     return fade(.76,poly([p,points[n],inset[n]],facets[i]))+
       fade(.62,poly([inset[i],p,inset[n]],facets[(i+5)%16]));
   }).join('')+poly(inset,face)+poly(inset,pane)+
     line('M'+points.join(' ')+'Z','#64939c',1.1,.71)+
     line('M'+inset.join(' ')+'Z','#fff',2.4,.8);
   const hole=points[0][1]+14;
   const necklace=Array.from({length:Math.floor((hole-35)/9)},(_,i)=>
     `<ellipse cx="250" cy="${i*9}" rx="${i%2?1.8:4}" ry="6" stroke="${gold}" stroke-width="2" fill="none"/>`).join('')+
     transform(`translate(250 ${hole-36})`,path('M0-17L14-6 13 5 0 18 -13 5 -14-6Z',prism,'stroke="#cba766"')+
       path('M0-17L7 0 0 18 -7 0Z',pane)+line('M0-17L7 0 0 18 -7 0Z M-14-6L-7 0H7L14-6','#fff',1.2)+
       oval(0,-16,5,3,gold)+oval(0,17,6,4,gold));
   const y=opt?201:231;
   const glints=opt?[[137,112,1.8],[388,194,1.2],[268,329,.8]]:[[172,200,1.9],[344,295,1.3],[213,344,.8]];
   return blurred(transform('rotate(-27 250 220)',rect(-60,174,640,77,glimmer)),.74)+
     blurred(transform('translate(24 17)',poly(points,'#8d9c98')),.21)+
     necklace+jewel+oval(250,hole,6,6,'#7d9690')+oval(250,hole,4,4,'#f9f4e3')+
     line(`M246 ${hole}c-6-14-2-22 4-22s9 15 3 22`,gold,4)+
     fade(.87,seal(251,y+1,104,'#fff'))+fade(.73,seal(249,y,104,'#496a68'))+
     signed(250,y+60,opt?106:116,'#466461',17)+
     fade(.69,poly(inset,light))+glints.map(([x,y,s])=>star(x,y,s,'#fff')).join('');
 }

 function stickers(){
   const foil=iridescent();
   const evergreen='#28524b';
   const cream='#f6ecd4';
   const paper='#fffefa';
   function sticker(key,x,y,angle,shape,art){
     group(key,path(shape,'inherit','stroke="currentColor" stroke-width="9"'));
     return transform(`translate(${x} ${y}) rotate(${angle})`,
       blurred(use(key,'fill="#41372b" color="#493d31" x="4" y="6"'),.23)+
       fade(.22,use(key,'fill="#594938" color="#594938" x=".5" y="2"'))+
       use(key,`fill="${paper}" color="${paper}"`)+path(shape,foil)+art);
   }
   const arch='M-62 74V-12A62 62 0 0 1 62-12V74Z';
   const heart='M0 58C-28 33-83-7-60-41Q-38-73 0-42Q38-73 60-41C83-7 28 33 0 58Z';
   const sun='M0-61L12-46 30-52 34-34 53-30 46-12 61 0 46 12 53 30 34 34 30 53 12 46 0 61-12 46-30 53-34 34-53 30-46 12-61 0-46-12-53-30-34-34-30-52-12-46Z';
   const disk='M-62 0A62 62 0 1 0 62 0A62 62 0 1 0-62 0Z';
   const ovalCut='M-57 0A57 74 0 1 0 57 0A57 74 0 1 0-57 0Z';
   const homage=transform('translate(250 275) rotate(7) scale(.82) translate(-95 -95)',
     blurred(path(outline,'#483723','stroke="#483723" stroke-width="17" transform="translate(5 6)"'),.25)+
     path(outline,foil,'stroke="#fff" stroke-width="16"')+
     path(outline,foil,`stroke="${evergreen}" stroke-width="3"`)+line(engraving,evergreen,3,.82));
   return sticker('arch',118,117,-10,arch,
       path('M-58 70V-12A58 58 0 0 1 58-12V70Z',evergreen)+
       through('archprint',path('M-52 37V-12A52 52 0 0 1 52-12V37Z','#fff'),portrait(-52,-66,104))+
       signed(0,60,97,cream,16)+path(arch,light))+
     sticker('heart',267,96,7,heart,
       transform('scale(.92)',path(heart,'#b56650'))+seal(0,-4,67,cream)+star(-41,-19,.82,cream)+star(43,-24,.52,cream))+
     sticker('sun',393,137,12,sun,oval(0,0,43,43,cream)+oval(0,0,39,39,evergreen)+
       path('M7-28A28 28 0 1 0 27 14Q-14 11 7-28Z',gold)+star(14,-13,1.13,cream)+star(29,-3,.56,cream))+
     sticker('disk',110,285,8,disk,oval(0,0,57,57,evergreen)+roundPrint(0,0,52)+
       oval(0,0,61,61,light)+path('M20 58Q42 43 55 27Q48 56 20 58Z','#d3d1c6'))+
     homage+sticker('ovalCut',389,285,-12,ovalCut,oval(0,0,53,70,cream)+
       oval(0,0,49,66,evergreen)+seal(0,-1,76,foil)+star(0,-47,.95,gold)+laurels(0,46,3,.69,gold));
 }

 function clothPalette(){
   const [tones,dark,pale,ink]=[
     ['#1b3a35 #3f6857 #254e42 #12322e','#0c2824','#a8c4a8','#f8e6b8'],
     ['#c6b99d #fff7e6 #ebe0c8 #caba9a','#796044','#fffdf7','#365749'],
     ['#18273e #344963 #23344e #132136','#0d1827','#859bb1','#f1e3c5']
   ][opt];
   return {base:ramp('fabric',tones,'d'),dark,pale,ink,weave:textile(),
     fold:ramp('fold',`${dark}/0 ${dark}/.51 ${pale}/.14 ${pale}/0`),
     hem:ramp('hem',`${dark}/.44 ${pale}/.24 ${dark}/.13 ${dark}/.56`,'v')};
 }

 // Place the same portrait in a stitched medallion on both garments.
 function medallion(x,y,r,ink,base,weave){
    const seam=(radius,color,width,dash='')=>`<circle cx="${x}" cy="${y}" r="${radius}" fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash||'none'}"/>`;
    return oval(x,y,r+4,r+4,ink)+seam(r+2,base,1.4,'1.1 2.2')+
       roundPrint(x,y,r)+fade(.31,oval(x,y,r,r,weave))+seam(r,ink,.69);
 }
 function tee(){
   const {base,dark,pale,ink,weave,fold,hem}=clothPalette();
   const tshirt='M193 41Q247 54 302 41L365 65Q384 69 395 86L454 173Q419 203 382 215L364 184Q361 242 370 347Q335 355 281 351Q231 349 206 353Q153 356 126 347Q134 249 133 184L114 215Q80 202 42 173L104 86Q114 71 131 65Z';
   const back='M189 44Q248 55 306 43Q294 99 248 98Q204 98 189 44Z';
   const collar='M183 46L195 40Q248 49 301 40L313 46Q305 104 248 105Q194 105 183 46Z';
   const sleeves='M111 79Q146 118 133 184 M385 79Q350 118 364 184';
   const seams='M53 160Q87 187 122 201 M443 160Q410 187 375 201 M128 329Q153 340 206 336Q248 332 281 335Q335 339 368 330';
   const creases=[
     'M131 153Q183 231 153 332Q146 241 131 153Z',
     'M366 147Q321 195 339 349Q367 327 366 147Z',
     'M303 337Q306 292 329 270Q321 307 323 342Z',
     'M160 63Q189 88 197 142Q161 112 160 63Z',
     'M366 67Q307 113 294 175Q349 135 366 67Z',
     'M132 181Q113 116 86 122L109 212Z',
     'M365 186Q394 115 423 133L386 208Z'
   ].map(d=>path(d,fold)).join('');
   const sewing=line(seams,dark,2.4,.68)+line(seams,pale,1.1,.73,'2 3')+
     transform('translate(0 4)',line(seams,dark,1.5,.4)+line(seams,pale,.9,.58,'2 3'))+
     line(sleeves,dark,3,.64)+line(sleeves,pale,1.2,.52,'2 3');
   return transform('rotate(-3 250 200)',blurred(transform('translate(8 9)',path(tshirt,'#493c2d')),.27)+
     transform('translate(0 2)',path(tshirt,dark))+path(tshirt,base)+
     through('shirt',path(tshirt,'#fff'),creases+path(tshirt,weave)+sewing)+
     path(collar,base)+path(collar,hem)+path(collar,weave)+path(back,dark)+
     fade(.56,path(back,base))+line('M196 46Q249 58 300 46',dark,4,.88)+
     rect(236,52,24,15,'#ded8c6',1)+line('M238 55H258','#b1a58c',1,.75,'1 2')+
     line('M190 45Q202 101 248 99Q297 100 306 45',pale,1.2,.72,'1 2')+
     line('M181 48Q191 107 248 108Q306 106 315 48',dark,1.6,.64)+
     (personal?medallion(248,177,46,ink,dark,weave):seal(248,184,93,ink))+laurels(248,229,20,1.02,ink)+
     star(200,167,.84,ink)+star(298,157,.73,ink)+star(311,171,.46,ink)+
     signed(248,261,163,ink,23));
 }

 function bandana(){
   const {base,dark,pale,ink,weave,fold,hem}=clothPalette();
   const left='M120 110Q72 99 51 49Q24 74 39 113Q46 137 101 149Z';
   const right='M368 105Q414 92 449 51Q478 95 452 119Q426 142 379 147Z';
   const front='M80 101Q230 135 420 101L400 144C361 210 296 285 256 343Q250 351 243 343C194 283 128 211 100 145Z';
   const top='M84 94Q235 126 415 94Q430 111 400 147Q263 183 100 147Q78 120 84 94Z';
   const stitch='M109 149C140 211 198 271 250 334C296 271 352 210 391 149';
   const braid='M100 161C135 232 194 282 246 342 M254 342C310 272 355 227 397 161';
   const hemline='M92 105Q230 134 408 105 M99 137Q242 172 406 137';
   const tails=[left,right].map(d=>path(d,base)+path(d,hem)+path(d,weave)).join('')+
     line('M46 65Q57 104 104 113 M45 70Q30 125 93 135 M449 65Q423 106 383 115 M453 67Q470 118 407 130',pale,1,.72,'3 3');
   const ends=[[91,117,-18],[408,118,21]].map(([x,y,a])=>transform(`translate(${x} ${y}) rotate(${a})`,
     rect(-19,-29,38,58,base,11)+rect(-19,-29,38,58,fold,11)+rect(-19,-29,38,58,weave,11)+
     line('M-13-25V25 M13-25V25',pale,1.1,.6,'2 2'))).join('');
   return transform('rotate(4 250 200)',
     blurred(transform('translate(8 11)',path(left,'#48341f')+path(right,'#48341f')+path(front,'#48341f')),.28)+
     tails+transform('translate(1 3)',path(front,dark))+path(front,base)+
     through('bib',path(front,'#fff'),
       path('M92 131Q172 184 231 323Q130 232 92 131Z',fold)+
       path('M399 130Q293 177 265 337Q333 247 399 130Z',fold)+
       path(front,weave)+line(braid,dark,2,.64)+line(stitch,ink,1.3,.83,'3 3')+
       transform('translate(0 -6)',line(stitch,ink,1.1,.68)))+
     transform('translate(0 4)',fade(.47,path(top,dark)))+path(top,base)+path(top,hem)+path(top,weave)+
     line(hemline,dark,2,.43)+line(hemline,pale,1,.75,'2 3')+ends+
     (personal?medallion(250,205,34,ink,dark,weave):seal(250,209,82,ink))+laurels(250,247,21,.81,ink)+signed(250,273,96,ink,18)+
     star(190,192,.69,ink)+star(308,188,.93,ink)+star(250,297,.56,ink));
 }

 function plush(){
   const [coat,trim, thread]=({
     dog:['#f2ce95 #d3a164 #996334','#b97940 #975126 #67371e','#784324'],
     cat:['#d4ccbe #aaa397 #736e69','#9b9184 #6f685f #47423d','#514c46'],
     rabbit:['#fff9ed #eadbc0 #b59a7b','#efa896 #d79582 #a96456','#977257'],
     bird:['#7fb6ac #457f7d #274c4f','#f9bf77 #df9247 #b06a32','#1f464b'],
     paw:['#f7d7a4 #d09e70 #a06f44','#d79577 #aa654d #794130','#805033']
   })[pet];
   const fur=ramp('fur',coat,'r');
   const accent=ramp('trim',trim,'r');
   const vanilla=ramp('vanilla','#fffdf3 #f6e6c5 #c6aa80','r');
   const bead=ramp('bead','#807261 #362a23 #130f0d #39261c','r');
   const ribbon=ramp('ribbon','#162e2b #3f7264 #163a35 #112622');
   const fuzz=url('fuzz');
   defs.push(`<pattern id="${prefix}fuzz" patternUnits="userSpaceOnUse" width="9" height="11">
     ${line('M1 2l2-1 M5 6l1-2 M3 9l-2-2 M7 10l1-2','#fffaf0',1.1,.31)}
     ${line('M4 4l1 1 M6 2l2-1 M1 6l2-2 M4 10l1-2','#53331a',.75,.19)}</pattern>`);
   const flannel=(d,c)=>path(d,c)+path(d,fuzz);
   const puff=(x,y,w,h,c,angle=0)=>transform(`rotate(${angle} ${x} ${y})`,oval(x,y,w,h,c)+oval(x,y,w,h,fuzz));
   const sewn=(d,c=thread)=>line(d,c,1.4,.72,'2 3.7');
   const eye=(x,y)=>oval(x,y+1,12,13,thread)+oval(x,y,10.8,11.6,bead)+
     oval(x-3.8,y-4,3.2,3.2,'#fffefa')+oval(x+4,y+4,1.4,1.4,'#e7d2b8');
   const tag='M0 24C-11 16-31 4-28-10Q-25-26-10-22Q-4-21 0-14Q10-29 23-20C38-7 20 12 0 24Z';
   const heart=(x,y)=>transform(`translate(${x} ${y})`,
     oval(0,-17,7,12,gold)+oval(0,-17,4,8,'#33534a')+transform('translate(1 2)',path(tag,'#80592f'))+
     path(tag,gold)+transform('scale(.86)',line(tag,'#fff4b8',1,.84))+
     (label?signed(0,3,40,'#503419',11):star(0,0,1.1,'#784524')));
   const kitty=pet==='cat', bunny=pet==='rabbit', bird=pet==='bird';
   function ears(){
     const pair=content=>content+transform('translate(500 0) scale(-1 1)',content);
     if(kitty)return pair(flannel('M161 118Q147 66 161 34Q168 27 225 78Z',fur)+
       flannel('M171 100L170 49Q185 53 208 80Z','#d89781')+sewn('M165 96V42L205 70'));
     if(bunny)return pair(flannel('M195 129Q132 41 177 18C204 5 221 77 223 118Z',fur)+
       flannel('M201 111Q154 51 180 33Q198 30 211 106Z',accent)+sewn('M193 106Q151 46 178 29Q199 21 216 96'));
     if(bird)return flannel('M210 95Q199 40 173 43Q212 31 234 61Q231 38 212 29Q249 26 263 74Z',fur);
     return pair(flannel('M203 85C156 28 90 142 124 199C141 224 172 184 179 143Z',accent)+
       sewn('M192 81C149 60 113 150 130 192Q147 217 170 150','#f5cc95'));
   }
   function face(){
     const y=bunny?159:145;
     const brow=kitty?flannel('M214 69Q220 99 236 104L235 65 M242 65Q248 108 254 113Q265 99 263 65 M274 68L269 104Q284 95 290 70Z',accent):
       pet==='dog'?puff(203,128,36,46,accent,18):'';
     const muzzle=bird?
       flannel('M225 163Q250 145 275 163L250 190Z',accent)+line('M228 164Q250 172 272 164',thread,1.7,.86):
       puff(250,y+32,50,35,vanilla)+
       line(`M250 ${y+23}v15q-8 12-21 1 M250 ${y+38}q8 12 21 1`,'#4c3225',2.6)+
       transform(`translate(250 ${y+22})`,path('M-16-3Q-14-13 0-11Q17-13 16-3Q11 8 0 10Q-13 7-16-3Z',kitty||bunny?'#ba7362':bead)+
         line('M-10-5Q-7-8 0-7','#fff9ef',1.7,.63))+
       (kitty?line('M214 171L169 162 M213 179L168 183 M286 171L331 162 M287 179L332 183',thread,1.4,.94):'');
     return ears()+puff(250,y-1,bunny?89:98,bunny?71:84,fur)+
       (bird?puff(250,161,82,61,vanilla):'')+brow+
       sewn(`M250 ${y-(bunny?68:81)}Q242 ${y-40} 250 ${y+9}`)+
       eye(206,y-6)+eye(294,y-6)+muzzle;
   }
   function pawCushion(){
     const toe=(x,y,a)=>transform(`translate(${x} ${y}) rotate(${a})`,
       puff(0,0,42,59,fur)+puff(0,-1,27,37,accent)+
       sewn('M-29 0A29 40 0 1 0 29 0A29 40 0 1 0-29 0Z'));
     const pad='M250 169C214 169 206 204 179 231C135 275 181 325 225 305Q250 296 275 305C319 325 365 275 321 231C294 204 286 169 250 169Z';
     return puff(250,247,141,102,fur)+toe(126,159,-28)+toe(205,97,-12)+toe(295,97,12)+toe(374,159,28)+
       flannel(pad,accent)+sewn(pad,'#ffebcc')+
       path('M219 285H281L265 308 278 333 250 325 223 333 235 308Z',ribbon)+heart(250,302);
   }
   const foot=(x,a)=>transform(`rotate(${a} ${x} 310)`,puff(x,310,43,48,fur)+
     puff(x,315,31,33,vanilla)+sewn(`M${x-32} 314a32 35 0 1 0 64 0a32 35 0 1 0-64 0Z`)+
     [x-13,x,x+13].map(xx=>oval(xx,303,4.4,6,thread)).join('')+oval(x,323,12,10,thread));
   const tail=kitty?flannel('M318 302C387 332 375 248 392 242C416 222 421 364 318 336Z',accent):'';
   const body=()=>{
     const arms=bird?puff(171,260,27,67,fur,26)+puff(329,260,27,67,fur,-26):
       puff(186,262,34,59,fur,-18)+puff(314,262,34,59,fur,18)+
       sewn('M164 264Q170 284 199 284 M336 264Q330 284 301 284');
     return tail+puff(250,265,98,90,fur)+puff(250,279,65,72,bird?accent:vanilla)+
       sewn('M250 241V342')+arms+
       (bird?puff(201,337,38,19,accent,-13)+puff(299,337,38,19,accent,13):foot(161,-24)+foot(339,24))+
       path('M177 200Q250 228 323 200L317 226Q250 257 183 226Z',ribbon)+
       sewn('M185 223Q250 249 315 223','#f8dc9f')+face()+heart(250,245);
   };
   const scale=opt?1:.9;
   return shadow(267,353,164*scale,22)+shadow(249,351,116*scale,12,.94)+
     transform(`translate(250 352) scale(${scale}) translate(-250 -352)`,pet==='paw'?pawCushion():body());
 }

 const models={pk_print_framed:framed,pk_crystal_block:crystal,pk_hardcover_book:book,pk_ceramic_mug:mug,
   pk_suncatcher:suncatcher,pk_sticker_pack:stickers,pk_custom_plush:plush,
   'concept-bandana':bandana,'concept-tee':tee};
 const render=models[id];
 if(!render)return '';
 const subject=render();
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 400" width="100%" style="display:block;height:auto" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round"><defs>${defs.join('')}</defs><g class="art-paper">${studio}</g>${subject}</svg>`;
};
})();

