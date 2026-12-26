(()=>{
 let at=0,anchor=0,live=false,last=-1,frame=-1,render;
 function paint(now){
  if(!render)return;
  const t=at+(live?Math.min(.6,Math.max(0,(now-anchor)/1000)):0);
  if(frame<0||t!==last&&(!live||now-frame>=41)){
   render(t,live);last=t;frame=now;
  }
  requestAnimationFrame(paint);
 }
 window.follow537=fn=>{
  render=fn;
  parent.postMessage({type:'537-ready'},'*');
  requestAnimationFrame(paint);
 };
 addEventListener('message',e=>{
  const d=e.data;
  if(e.source!==parent||d?.type!=='537-time'||!Number.isFinite(d.time))return;
  at=Math.max(0,d.time);anchor=performance.now();
  if(live!==!!d.playing){frame=-1;live=!!d.playing;document.body?.classList.toggle('paused',!live)}
 });
})();
