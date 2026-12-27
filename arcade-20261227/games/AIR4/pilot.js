(()=>{
 window.__airPilot=true;
 function mount(){
   const kit=window.AIRSHOT;
   if(!kit)return requestAnimationFrame(mount);
   const g=kit.game;
   if(window.__lighter)kit.set('quality','low');
   kit.setLang('zh');window.dispatchEvent(new Event('resize'));
   kit.act.play();if(kit.act.gotit&&g.state==='title')kit.act.gotit();
   if(['intro','undress'].includes(g.state))g.skipIntro();
   let started=false;
   const shot=()=>{
    if(g.event?.look)return;
    if((g.state==='intro'||g.state==='undress')&&g.st>.44){g.press(0,0);g.let_();return}
    if(g.state==='ready'&&g.st>.48&&!g.pressed)g.press(0,0);
    if(g.state==='knead'&&g.pressed&&g.st>.79)g.let_();
    if(g.state==='set'&&g.st>.37&&!g.pressed)g.press(0,0);
    if(g.state==='charge'&&g.pressed){
     const band=g.bands[0];const target=band?(band[0]+band[1])/2:.43;
     if(g.meter>=target||g.st>1.16)g.let_();
    }
    if(g.state==='end'&&g.st>1.8)kit.act.restart();
    if(g.state==='title'&&g.st>1.6)kit.act.play();
   };
   window.arcadeStats=()=>({pilot:window.__airPilot,stage:g.sc.id,state:g.state,t:g.t,power:g.meter,throws:g.shots.length,score:g.score});
   window.arcadeTake=()=>{window.__airPilot=false;return true};
   window.arcadeReturn=()=>{window.__airPilot=true;kit.act.resume();return true};
   function play(){
    if(window.__airPilot){
     shot();
     if(!started&&!['intro','title','undress'].includes(g.state)){started=true;requestAnimationFrame(()=>window.arcadeReady())}
    }
    requestAnimationFrame(play)
   }
   play()
 }
 requestAnimationFrame(mount)
})();
