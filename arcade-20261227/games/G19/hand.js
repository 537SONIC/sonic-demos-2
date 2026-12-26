// Control the running pair. Never substitute a second game for the demo.
(()=>{
 let app,manual=false,speed=1,button;
 const rates=[.65,1.15,1.85],labels=['慢走','散步','快走'];
 const sound=on=>{app.sound.deck=on?1:0;app.sound._levels()};
 const setSpeed=n=>{
  speed=n;app.tape.w.pace=rates[n];
  button.textContent=labels[n];button.setAttribute('aria-label','步速：'+labels[n]+'，點選切換');
 };
 window.arcadeStats=()=>app?.tape&&({x:app.tape.lead.x,z:app.tape.lead.z,time:app.tape.t,
  lens:app.tape.lens.mode,pace:app.tape.w.pace,pilot:!manual});
 window.arcadeTake=()=>{if(!app?.face?.on)return false;manual=true;document.body.classList.remove("arcadePilot");sound(true);app.face.wake();return true};
 window.arcadeReturn=()=>{
  if(!app?.face?.on)return false;
  manual=false;document.body.classList.add("arcadePilot");sound(false);
  if(app.face.open)app.face.read(false);
  app.face.pick('wander',true);app.face._sleep();setSpeed(1);return true
 };
 const wait=setInterval(()=>{
  app=window.__GAME__?._app?.();
  if(!app?.face?.on||document.querySelector('#curtain'))return;
  clearInterval(wait);sound(false);
  button=document.createElement('button');button.type='button';button.dataset.pace='1';
  button.title='切換兩隻貓的步速';
  button.onclick=()=>{if(manual){setSpeed((speed+1)%rates.length);app.face.wake();button.blur()}};
  app.face.bar.insertBefore(button,app.face.lookBtn);
  setSpeed(1);window.arcadeReady()
 },140);
})();
