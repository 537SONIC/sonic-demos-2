// Control the running pair. Never substitute a second game for the demo.
// Every edition of the walk uses this one file: what is asked for with ?. is only there from version 4 on.
(()=>{
 let app,manual=false,speed=1,button,own;
 const rates=[.65,1.15,1.85],labels=['慢走','散步','快走'];
 const sound=on=>{app.sound.deck=on?1:0;app.sound._levels()};
 const setSpeed=n=>{
  speed=n;app.tape.w.pace=rates[n];
  button.textContent=labels[n];button.setAttribute('aria-label','步速：'+labels[n]+'，點選切換');
 };
 // The journey takes pictures by itself. While it only runs as a film nobody has an album for them.
 const photos=on=>{const p=app.tape.photo;if(!p)return;if(on)p.on=own;else{own=p.on;p.on=false}};
 // Only the person who took over keeps the screen lit, not a film on the shelf. A request may still be on its way when the film begins.
 const lit=on=>{
  const f=app.face;if(!f._awake)return;
  if(on){delete f._awake;f._awake();return}
  f._awake=async()=>{f.lit?.release?.().catch(()=>{});f.lit=null};f._awake();setTimeout(()=>{if(!manual)f._awake()},1500)
 };
 const shut=()=>{const f=app.face;if(!f.open)return;if(f.sheet)f.sheet('');else f.read(false)};
 window.arcadeStats=()=>app?.tape&&({x:app.tape.lead.x,z:app.tape.lead.z,time:app.tape.t,
  lens:app.tape.lens.mode,pace:app.tape.w.pace,pilot:!manual});
 window.arcadeTake=()=>{
  if(!app?.face?.on)return false;
  if(!manual){photos(true);lit(true)}
  manual=true;document.body.classList.remove("arcadePilot");sound(true);app.face.wake();return true
 };
 window.arcadeReturn=()=>{
  if(!app?.face?.on)return false;
  if(manual){photos(false);lit(false)}
  manual=false;document.body.classList.add("arcadePilot");sound(false);
  shut();app.face.pick('wander',true);app.face._sleep();setSpeed(1);return true
 };
 const wait=setInterval(()=>{
  app=window.__GAME__?._app?.();
  if(!app?.face?.on||document.querySelector('#curtain'))return;
  clearInterval(wait);sound(false);photos(false);lit(false);
  button=document.createElement('button');button.type='button';button.dataset.pace='1';
  button.title='切換兩隻貓的步速';
  button.onclick=()=>{if(manual){setSpeed((speed+1)%rates.length);app.face.wake();button.blur()}};
  app.face.lookBtn.parentElement.insertBefore(button,app.face.lookBtn);
  setSpeed(1);window.arcadeReady()
 },140);
})();
