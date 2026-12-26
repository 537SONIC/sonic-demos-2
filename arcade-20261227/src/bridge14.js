// Host and guest communicate through a distinct MessageChannel for each run.
(()=>{
 const w=window, raf=w.requestAnimationFrame.bind(w),cancel=w.cancelAnimationFrame.bind(w);
 const queue=new Map();let port,hand=false,ready=false,waiting=false,hold=false,seq=0;
 w.__lighter=new URLSearchParams(location.search).has('lighter');
 for(const kind of ['localStorage','sessionStorage']){
  const box=new Map();
  try{Object.defineProperty(w,kind,{configurable:true,value:{getItem(k){return box.get(String(k))??null},setItem(k,v){box.set(String(k),String(v))},removeItem(k){box.delete(String(k))},get length(){return box.size},key(i){return Array.from(box.keys())[i]??null},clear(){box.clear()}}})}catch{}
 }
 function start(i,e){e.anim=raf(t=>{e.anim=0;if(!hold){queue.delete(i);e.fn(t)}})}
 w.requestAnimationFrame=fn=>{const i=++seq,e={fn,anim:0};queue.set(i,e);if(!hold)start(i,e);return i};
 w.cancelAnimationFrame=i=>{const e=queue.get(i);if(e?.anim)cancel(e.anim);queue.delete(i)};
 function pause(value){if(value===hold)return;hold=value;if(!hold)for(const [i,e] of queue)if(!e.anim)start(i,e)}
 function stats(){try{return w.arcadeStats?.()??null}catch{return null}}
 function send(type,details={}){port?.postMessage({type,...details})}
 w.arcadeReady=()=>{
  if(ready||waiting)return;
  waiting=true;
  raf(()=>raf(()=>{ready=true;send('ready',{stats:stats()})}))
 };
 function command({data:m}){
  try{
   if(m.type==='pause')pause(m.value);
   if(m.type==='probe')send('probe',{stats:stats()});
   if(m.type==='take'&&ready&&!hand){
    pause(false);let before=stats();
    if(w.arcadeTake()===false){send('unavailable');return}
    hand=true;document.body.classList.remove('arcadePilot');w.focus();
    send('taken',{before,stats:stats()});
   }
   if(m.type==='yield'){
    hand=false;
    if(w.arcadeReturn?.()!==true){send('reset');return}
    document.body.classList.add('arcadePilot');send('pilot',{stats:stats()});
   }
  }catch(e){send('notice',{message:String(e)});send('reset')}
 }
 w.addEventListener('message',function bind(e){
  if(e.source!==parent||e.data?.type!=='537-connect'||!e.ports[0]||port)return;
  port=e.ports[0];port.onmessage=command;w.removeEventListener('message',bind);
  if(ready)send('ready',{stats:stats()});
 });
 w.addEventListener('keydown',e=>{if(e.key==='Escape'&&port){e.preventDefault();e.stopImmediatePropagation();send('exit')}},true);
 w.addEventListener('error',e=>{if(e.message&&!e.message.includes('ResizeObserver'))send('notice',{message:e.message.slice(0,180)})});
 document.addEventListener('DOMContentLoaded',()=>{if(!hand)document.body.classList.add('arcadePilot')},{once:true});
 if(parent!==w)parent.postMessage({type:'537-bridge',nonce:new URLSearchParams(location.search).get('instance')},'*');
})();
