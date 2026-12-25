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
    // A synchronous failure partway through a batch must roll back the
    // earlier requests just like a failed asynchronous IndexedDB add.
    try{work(store,value=>result=value,reason=>{failed=Error(reason);tx.abort()})}
    catch(error){failed=error;tx.abort()}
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
// randomUUID needs a secure origin on some phones. getRandomValues is
// also available over a local network preview. Keep the same v4 format.
function recordId(){
 if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
 const bytes=crypto.getRandomValues(new Uint8Array(16));
 bytes[6]=(bytes[6]&15)|64;
 bytes[8]=(bytes[8]&63)|128;
 return Array.from(bytes,(b,i)=>([4,6,8,10].includes(i)?'-':'')+b.toString(16).padStart(2,'0')).join('');
}
function create(scene,point=null){
 return {id:recordId(),rev:0,name:'',kind:'',years:'',story:'',portrait:'',scene:EV.place(scene)?scene:'rainbow-bridge',notes:[],point:validPoint(point)?{...point}:null};
}
// A book is an envelope of ordinary v1 copies. Never export keys,
// revision numbers, account hints or other browser state.
const bookLimit=125,bookBytes=32000000;
function portable(record){
 const {name,kind,years,story,portrait,scene}=record;
 const notes=record.notes.map(({date,text})=>({date,text}));
 const pin=record.point;
 const point=pin?{lat:pin.lat,lon:pin.lon,label:pin.label}:null;
 const data={format:'eternal-valley-39',version:1,name,kind,years,story,portrait,scene,notes,point};
 if(record.ball==='g_ball')data.ball=record.ball;
 if(record.plan){
   data.plan=EV.savedIdea(record.plan);
   if(!data.plan)throw Error('Plot idea');
 }
 return data;
}
function download(record){
 const batch=Array.isArray(record);
 if(batch&&(!record.length||record.length>bookLimit))throw Error('Book size');
 // Build a bounded list of parts instead of one giant string on mobile.
 const parts=batch?['{"format":"eternal-valley-39-book","version":1,"entries":[']:[];
 let bytes=0;
 for(const entry of batch?record:[record]){
    const part=new Blob([JSON.stringify(portable(entry))]);
    if(batch&&bytes)parts.push(',');
    bytes+=part.size;
    if(bytes>bookBytes)throw Error('Book size');
    parts.push(part);
 }
 if(batch)parts.push(']}');
 const blob=new Blob(parts,{type:'application/json'});
 if(blob.size>bookBytes)throw Error('Book size');
 const url=URL.createObjectURL(blob);
 try{
   const a=document.createElement('a');
   a.href=url;a.download=batch?'eternal-valley-book.json':'eternal-valley-remembrance.json';
   a.click();
 }finally{setTimeout(()=>URL.revokeObjectURL(url),30000)}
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
// The in-flight decode belongs to one in-memory editor object. Switching
// pages can replace the controls while the same draft is still open.
// Neither a cancelled job nor an older file may replace a newer choice.
const photoJobs=new WeakMap();
EV.draftPhoto={
 begin(target,prepare){
   const job={};
   photoJobs.set(target,job);
   job.done=(async()=>{
     try{
       const image=await prepare();
       if(photoJobs.get(target)!==job)return false;
       Object.assign(target,image);
       return true;
     }catch{return false}
   })();
 },
 observe(target,signal,start,finish){
   const job=photoJobs.get(target);
   if(!job)return;
   start();
   job.done.then(ok=>{
      if(signal.aborted||photoJobs.get(target)!==job)return;
      photoJobs.delete(target);
      finish(ok);
   });
 },
 waiting:target=>photoJobs.has(target),
 cancel:target=>photoJobs.delete(target)
};
async function restore(file,signal){
 if(!file||file.size>bookBytes)throw Error('Book size');
 const data=JSON.parse(await file.text());
 if(!data||data.format!=='eternal-valley-39-book'){
   if(file.size>6500000)throw Error('Backup size');
   return unpack(data);
 }
 if(data.version!==1||!Array.isArray(data.entries)||!data.entries.length)throw Error('Format');
 if(data.entries.length>bookLimit)throw Error('Book count');
 // Decode one image at a time to keep peak memory down on a phone.
 // Nothing enters storage until the visitor confirms the selection.
 const entries=[];
 for(const item of data.entries){
    if(signal?.aborted)throw Error('Cancelled');
    entries.push(await unpack(item));
 }
 return entries;
}
function addCopies(records){
 if(!records.length||records.length>bookLimit||records.some(x=>x.rev!==0))throw Error('Format');
 return access('readwrite',(store,done)=>{
    const now=Date.now();
    const copies=records.map((item,index)=>({...item,updated:now-index,rev:1}));
    for(const item of copies)store.add(item);
    done(copies.length);
 });
}
async function unpack(data){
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
    record.plan=EV.savedIdea(data.plan);
    if(!record.plan)throw Error('Plot idea');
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
Object.assign(EV,{memory:{list,read,change,create,download,photo,restore,addCopies,bookLimit,explain,validPoint}});
})();
