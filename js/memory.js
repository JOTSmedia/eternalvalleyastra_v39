'use strict';
// A separate local database. No other origin stores are queried or migrated.
(() => {
let opening;
function database(){
 if(!opening)opening=new Promise((resolve,reject)=>{
   const request=indexedDB.open('eternal-valley-39.remembrance',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('book',{keyPath:'id'});
   request.onerror=()=>reject(request.error);
   request.onblocked=()=>reject(Error('Blocked'));
   request.onsuccess=()=>{
     const db=request.result;
     db.onversionchange=()=>{db.close();opening=null};
     db.onclose=()=>{opening=null};
     resolve(db);
   };
 }).catch(err=>{opening=null;throw err});
 return opening;
}
async function access(mode,work){
 const db=await database();
 return new Promise((resolve,reject)=>{
    const tx=db.transaction('book',mode),store=tx.objectStore('book');
    let result,failed;
    tx.oncomplete=()=>resolve(result);
    tx.onabort=()=>reject(failed||tx.error||Error('Storage'));
    work(store,value=>result=value,reason=>{failed=Error(reason);tx.abort()});
 });
}
const read=id=>access('readonly',(store,done)=>{store.get(id).onsuccess=e=>done(e.target.result)});
const list=()=>access('readonly',(store,done)=>{store.getAll().onsuccess=e=>done(e.target.result.sort((a,b)=>b.updated-a.updated))});
function change(record,remove=false){
 return access('readwrite',(store,done,fail)=>{
   store.get(record.id).onsuccess=e=>{
     const current=e.target.result;
     if((current?.rev??0)!==record.rev||(!current&&remove))return fail('Changed');
     if(remove){store.delete(record.id);return}
     const item={...record,rev:record.rev+1,updated:Date.now()};
     if(!current)store.add(item);else store.put(item);
     done(item);
   };
 });
}
const validPoint=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180&&typeof p.label==='string'&&p.label.length<=90;
function create(scene,point=null){
 return {id:crypto.randomUUID(),rev:0,name:'',kind:'',years:'',story:'',portrait:'',scene:EV.place(scene)?scene:'rainbow-bridge',notes:[],point:validPoint(point)?{...point}:null};
}
function download(record){
 const {name,kind,years,story,portrait,scene,notes,point}=record;
 const data={format:'eternal-valley-39',version:1,name,kind,years,story,portrait,scene,notes,point};
 if(record.ball==='g_ball')data.ball=record.ball;
 if(EV.lookupPlan(record.plan))data.plan=EV.copyPlan(record.plan);
 const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
 const a=document.createElement('a');
 a.href=url;a.download='eternal-valley-remembrance.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function photo(file,edge=1350){
 if(!file||file.size>12*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Image');
 const img=await createImageBitmap(file);
 try{
   if(!img.width||!img.height||img.width*img.height>50000000)throw Error('Dimensions');
   const canvas=document.createElement('canvas');
   const scale=Math.min(1,edge/Math.max(img.width,img.height));
   canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
   const ctx=canvas.getContext('2d',{alpha:false});
   ctx.fillStyle='#f8f8f3';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const result=canvas.toDataURL('image/jpeg',.86);
   if(!result.startsWith('data:image/jpeg;base64,'))throw Error('Encoding');
   return result;
 }finally{img.close()}
}
async function restore(file){
 if(!file||file.size>6500000)throw Error('Backup size');
 const data=JSON.parse(await file.text());
 if(data?.format!=='eternal-valley-39'||data.version!==1||!EV.place(data.scene))throw Error('Format');
 const record=create(data.scene);
 for(const [key,n] of [['name',80],['kind',64],['years',64],['story',5000]]){
   if(typeof data[key]!=='string'||data[key].length>n)throw Error('Field');
   record[key]=data[key].trim();
 }
 if(!record.name)throw Error('Name');
 if(data.ball!=null){
    if(data.ball!=='g_ball')throw Error('Tribute');
    record.ball='g_ball';
 }
 if(data.plan!=null){
    if(!EV.lookupPlan(data.plan))throw Error('Plot idea');
    record.plan=EV.copyPlan(data.plan);
 }
 if(data.point!==null){
    if(!validPoint(data.point))throw Error('Location');
    const {lat,lon,label}=data.point;
    record.point={lat,lon,label};
 }
 if(!Array.isArray(data.notes)||data.notes.length>500)throw Error('Notes');
 record.notes=data.notes.map(({date,text})=>{
    if(!Number.isSafeInteger(date)||date<0||date>8640000000000000||typeof text!=='string'||!text.trim()||text.length>1250)throw Error('Note');
    return {date,text};
 });
 if(data.portrait){
   if(typeof data.portrait!=='string'||!data.portrait.startsWith('data:image/jpeg;base64,'))throw Error('Portrait');
   const raw=atob(data.portrait.slice(23));
   const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
   if(bytes[0]!==255||bytes[1]!==216)throw Error('Portrait');
   record.portrait=await photo(new Blob([bytes],{type:'image/jpeg'}));
 }
 return record;
}
const explain=error=>error?.message==='Changed'?'This entry changed in another tab. Reopen the book to see the latest version.':'This browser couldn’t save the entry. Check available space and site storage, or download a copy.';
Object.assign(EV,{memory:{list,read,change,create,download,photo,restore,explain,validPoint}});
})();
