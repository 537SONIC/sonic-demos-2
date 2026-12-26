// The original animation engine paints at the programme's narration time.
(()=>{
  let offset=0,at=0,running=false,raf=0,last=-1;
  function paint(){
    raf=0;
    const now=performance.now(),dt=Math.max(0,now-at)/1000;
    const t=Math.min(DUR,offset+(running?Math.min(.45,dt):0));
    if(Math.abs(last-t)>.002){render(t);last=t}
    if(running&&dt<.45&&t<DUR)raf=requestAnimationFrame(paint)
  }
  addEventListener('message',e=>{
    const m=e.data;
    if(e.source!==parent||m?.type!=='537-time'||!Number.isFinite(m.time))return;
    offset=Math.max(0,m.time);at=performance.now();running=!!m.playing;
    if(!running&&raf){cancelAnimationFrame(raf);raf=0}
    if(!raf)paint()
  });
  if(typeof render==='function'&&typeof DUR==='number')parent.postMessage({type:'537-ready'},'*');
})();
