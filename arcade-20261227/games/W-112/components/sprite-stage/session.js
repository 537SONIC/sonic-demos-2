import { createStackView } from "./stack.js?v=depth-4";

const TIME_STEP = 1 / 60;

async function mount() {
  const { game } = await import(new URL("./play.js?v=depth-4", document.baseURI).href);
  await game.prepare();
  const canvas = document.querySelector("canvas");
  if(window.__lighter||innerWidth<950){canvas.width=896;canvas.height=504}
  const view = createStackView(canvas);
  const status = document.querySelector("#game-status");
  const progress = document.querySelector("#stage-progress");
  const goal = document.querySelector("#stage-objective");
  const message = document.querySelector("#game-message");
  const heading = document.querySelector("#message-heading");
  const detail = document.querySelector("#message-detail");
  const primary = document.querySelector("#game-action");
  const pause = document.querySelector("#pause");
  const restart = document.querySelector("#game-restart");
  const hint = document.querySelector("#game-hint");
  const touch = document.querySelector("#touch-controls");
  const chapters = [...document.querySelectorAll("#chapters li")];
  const active = new Map();
  const pressed = new Set();

  const input = {
    down: action => [...active.values()].includes(action),
    pressed: action => pressed.has(action)
  };
  let stage;
  let index = 0;
  let mode;
  let checkpoint;
  let raf = 0;
  let accumulator = 0;
  let last = 0;

  function hold(source, action) {
    if (!input.down(action)) pressed.add(action);
    active.set(source, action);
  }

  function paint() {
    stage.render(view);
    view.flush();
    const hud = stage.hud();
    if (status.textContent !== hud) status.textContent = hud;
    const nextHint = stage.guide();
    if (hint.textContent !== nextHint) hint.textContent = nextHint;
    hint.hidden = !nextHint;
  }

  function overlay(type, title, summary, label, focus = true) {
    mode = type;
    active.clear();
    pressed.clear();
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    heading.textContent = title;
    detail.textContent = summary;
    primary.textContent = label;
    pause.disabled = type !== "paused";
    pause.textContent = type === "paused" ? "繼續" : "暫停";
    restart.hidden = type !== "paused";
    message.hidden = false;
    if (focus) primary.focus({ preventScroll: true });
  }

  function load(next, saved) {
    index = next;
    checkpoint = saved;
    stage = game.create(index, saved);
    const lesson = game.stages[index];
    progress.textContent = (index + 1) + " / " + game.stages.length + "　" + lesson.title;
    goal.textContent = lesson.objective;
    chapters.forEach((item, i) => {
      if (i === index) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    });
    paint();
  }

  function run() {
    mode = "playing";
    message.hidden = true;
    pause.disabled = false;
    pause.textContent = "暫停";
    canvas.focus({ preventScroll: true });
    last = 0;
    accumulator = 0;
    raf = requestAnimationFrame(frame);
  }

  function frame(now) {
    raf = 0;
    if (mode !== "playing") return;
    if (last > 0) accumulator += Math.min((now - last) / 1000, 0.1);
    last = now;
    while (accumulator >= TIME_STEP) {
      if(cpuPlay){
        const moves=stage.cpu();
        for(const action of active.keys())if(!moves.includes(action))active.delete(action);
        for(const action of moves)hold(action,action);
      }
      const result = stage.update(TIME_STEP, input);
      pressed.clear();
      accumulator -= TIME_STEP;
      if (!result) continue;
      paint();
      if (result.type === "fail") {
        checkpoint = result.checkpoint;
        overlay("failed", result.heading || "再挑戰一次", result.detail || "", checkpoint ? "從檢查點重來" : "從本關起點重來");
      } else if (index === game.stages.length - 1) {
        overlay("complete", "三關全數通過", result.detail || "", "從第一關再玩");
      } else {
        overlay("cleared", result.heading || "本關通過", result.detail || "", "進入下一關");
      }
      return;
    }
    paint();
    raf = requestAnimationFrame(frame);
  }

  function togglePause() {
    if (mode === "playing") overlay("paused", "遊戲暫停", game.stages[index].objective, "繼續遊戲");
    else if (mode === "paused") run();
  }

  primary.addEventListener("click", () => {
    if (mode === "failed") load(index, checkpoint);
    if (mode === "cleared") load(index + 1);
    if (mode === "complete") load(0);
    run();
  });

  restart.addEventListener("click", () => {
    if (mode !== "paused") return;
    load(index);
    run();
  });
  pause.addEventListener("click", togglePause);
  document.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.code === "Escape" && (mode === "playing" || mode === "paused")) {
      event.preventDefault();
      if (!event.repeat) togglePause();
      return;
    }
    const action = game.keys[event.code];
    if (mode !== "playing" || !action || event.target.closest?.("button, a, input")) return;
    event.preventDefault();
    if (!event.repeat) hold(event.code, action);
  });
  document.addEventListener("keyup", event => active.delete(event.code));
  window.addEventListener("blur", () => {
    if (!cpuPlay && mode === "playing") togglePause();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !cpuPlay && mode === "playing") togglePause();
  });

  for (const [action, label] of game.actions) {
    const button = document.createElement("button");
    const accessibleName = action === "left" ? "往左" : action === "right" ? "往右" : label;
    button.type = "button";
    button.textContent = label;
    button.dataset.action = action;
    button.setAttribute("aria-label", accessibleName);
    button.addEventListener("pointerdown", event => {
      if (mode !== "playing" || event.button !== 0) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      hold(event.pointerId, action);
    });
    for (const eventName of ["pointerup", "pointercancel", "lostpointercapture"]) {
      button.addEventListener(eventName, event => active.delete(event.pointerId));
    }
    touch.append(button);
  }

  load(0);
  overlay("intro", "第一關　" + game.stages[0].title, stage.guide(), "開始遊戲", false);
  primary.disabled = false;
  let cpuPlay=true;
  const toggleAI=enabled=>{
    active.clear();pressed.clear();cpuPlay=enabled;
    document.body.classList.toggle('demoStage',enabled);
    if(mode==='paused')run();
    if(!enabled)canvas.focus({preventScroll:true});
    return true;
  };
  window.arcadeStats=()=>({stage:index+1,mode,cpuPlay,...stage.snapshot()});
  window.arcadeTake=()=>toggleAI(false);
  window.arcadeReturn=()=>toggleAI(true);
  let idle=0;
  function loop(now){
    requestAnimationFrame(loop);
    if(!cpuPlay||mode==='playing'){idle=0;return;}
    if(!idle)idle=now;
    if(now-idle>1350)primary.click();
  }
  document.body.classList.add('demoStage');
  run();requestAnimationFrame(loop);
  requestAnimationFrame(()=>requestAnimationFrame(()=>window.arcadeReady()));
  
}

mount().catch(error => {
  document.querySelector("#message-heading").textContent = "新版遊戲載入失敗";
  document.querySelector("#message-detail").textContent = "重新整理頁面，或從上方連結開啟初期開發版。";
  console.error(error);
});
