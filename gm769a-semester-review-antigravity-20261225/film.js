/* ==========================================================================
 * 影片時間軸與雙層策展播放引擎 film.js (V2 Museum Edition)
 * - 精準對齊 Gemini Lyria 4 實測音軌（237.995s）每一個快慢節奏轉折
 * - 支援階梯式敘事節拍（策略叩問 → 個案處境 → 核心洞察 → 選配課堂實境記憶）
 * - 雙欄式全學期個案深度檔案館（商管個案精要 × 1151 課堂實戰記憶）
 * ========================================================================== */
(function () {
  'use strict';

  const DUR = (window.AUDIO_ENV && window.AUDIO_ENV.duration) || 238.0;
  const DATA = window.COURSE_DATA;
  const ART = window.ArtEngine;

  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (a, b, x) => {
    const t = clamp((x - a) / (b - a || 1e-6), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const fmt = s => {
    s = Math.max(0, Math.floor(s));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  const fmtDur = s => {
    s = Math.max(0, Math.round(s));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };

  /* ------------------------------------------------------------------------
   * 精準對齊 Lyria 4 實測樂段之 23 段鏡頭腳本（0.0s → 238.0s）
   * ------------------------------------------------------------------------ */
  const SCENES = [
    // Act I [0:00 - 0:25] 慢板序幕：蒙德里安厚塗油畫 → 元智五館日入夜跨界換色
    {
      id: 'intro', act: 1, actLabel: '序幕・方塊', t0: 0.0, t1: 25.0,
      morph0: 0.00, morph1: 0.05, tempo: '慢板・建築序曲', artTag: '幾何色塊建築畫 × 蒙德里安 · 元智五館',
      type: 'title',
      eyebrow: '元智大學管理學院 EMBA ｜ 1151 學期 GM769-A',
      headline: '從方塊，到流動，\n回到圓滑運轉的組織',
      question: '《新商業模式研究與實戰》全學期策展回顧 ｜ 2026.09.10 — 2026.12.24',
      context: '科技應用、資料演算法與商業框架，看似是一個個稜角分明的堅硬方塊；但走過九國視野與十九個真實個案之後，我們終究看見——唯有讓技術穿過制度與人心的張力，才能回到一個圓滑運轉的活組織。',
      insight: '這是一趟從「拆解硬結構」出發，最終走向「人本組織治理」的十六週思辨旅程。',
      stats: ['16 週週四夜', '19 個真實個案', '9 國跨界視野', '14 種產業', '100% 全新出發']
    },

    // Act II [0:25 - 0:54] 忽然加速！W01–W04 拆解商業硬磚（層與影 3D 浮雕＋異材質絹印拼貼）
    { id: 'w01', act: 2, actLabel: '硬磚・拆解', t0: 25.0, t1: 32.0, morph0: 0.05, morph1: 0.11, tempo: '加速・清脆節奏', artTag: '層與影 3D 雕塑浮雕 · 出航', type: 'week', weekIdx: 0 },
    { id: 'w02', act: 2, actLabel: '硬磚・拆解', t0: 32.0, t1: 39.0, morph0: 0.11, morph1: 0.17, tempo: '加速・撥奏推進', artTag: '層與影 3D 雕塑浮雕 · 街角', type: 'week', weekIdx: 1 },
    { id: 'w03', act: 2, actLabel: '硬磚・拆解', t0: 39.0, t1: 46.5, morph0: 0.17, morph1: 0.23, tempo: '快板・弦樂疾行', artTag: '絹印拼貼風 · 異材質網點版畫', type: 'week', weekIdx: 2 },
    { id: 'w04', act: 2, actLabel: '硬磚・拆解', t0: 46.5, t1: 54.0, morph0: 0.23, morph1: 0.28, tempo: '快板・張力收束', artTag: '層與影 3D 雕塑浮雕 · 對望', type: 'week', weekIdx: 3 },

    // Act III [0:54 - 1:36] 放緩呼吸：W05–W07 規模與綜效叩問 → W08 保樂力加馬格利特靜思
    { id: 'w05', act: 3, actLabel: '融化・叩問', t0: 54.0, t1: 64.5, morph0: 0.28, morph1: 0.35, tempo: '中板・大提琴對話', artTag: '絹印拼貼風 · 淺色亞麻街區版畫', type: 'week', weekIdx: 4, scrimMode: 'linen' },
    { id: 'w06', act: 3, actLabel: '融化・叩問', t0: 64.5, t1: 75.5, morph0: 0.35, morph1: 0.42, tempo: '柔緩・方塊初融', artTag: '超現實主義油畫 · 加泰隆尼亞暮光', type: 'week', weekIdx: 5 },
    { id: 'w07', act: 3, actLabel: '融化・叩問', t0: 75.5, t1: 83.5, morph0: 0.42, morph1: 0.48, tempo: '微揚・生態系碰撞', artTag: '絹印拼貼風 · 多層建築稜鏡疊印', type: 'week', weekIdx: 6 },
    { id: 'w08', act: 3, actLabel: '融化・叩問', t0: 83.5, t1: 96.0, morph0: 0.48, morph1: 0.54, tempo: '極緩・第一次深呼吸', artTag: '超現實主義油畫 · 暮光畫架與雲空', type: 'week', weekIdx: 7, heroPause: true },

    // Act IV [1:36 - 1:51] 驟然加速！W09 期中極限實戰：構成主義朱紅斜刃破框
    { id: 'w09', act: 4, actLabel: '期中・破框', t0: 96.0, t1: 111.0, morph0: 0.54, morph1: 0.60, tempo: '驟然加速・銳利切入', artTag: '構成主義 × 絹印拼貼 · 朱紅破框', type: 'week', weekIdx: 8 },

    // Act V [1:51 - 2:48] 流動深水區：W10 北齋大浪 → W11 包浩斯流體 → W12 馬格利特 X 光 → W13 靜水極靜 → W14 電網弧光
    { id: 'w10', act: 5, actLabel: '流動・跨界', t0: 111.0, t1: 121.0, morph0: 0.60, morph1: 0.66, tempo: '流動・長笛跨越國界', artTag: '浮世繪木刻大浪 × 九國金箔航線', type: 'week', weekIdx: 9 },
    { id: 'w11', act: 5, actLabel: '流動・跨界', t0: 121.0, t1: 131.0, morph0: 0.66, morph1: 0.71, tempo: '流動・剛柔轉化', artTag: '包浩斯幾何 × 流體油彩重構', type: 'week', weekIdx: 10 },
    { id: 'w12', act: 5, actLabel: '流動・跨界', t0: 131.0, t1: 141.0, morph0: 0.71, morph1: 0.75, tempo: '流動・透視供應鏈', artTag: '超現實主義油畫 · 夜港 X 光畫框', type: 'week', weekIdx: 11 },
    { id: 'w13', act: 5, actLabel: '靜水・邊界', t0: 141.0, t1: 155.0, morph0: 0.75, morph1: 0.79, tempo: '極靜・靜水深谷', artTag: '靜水畫法 · 孤帆與湖畔微光倒影', type: 'week', weekIdx: 12, heroPause: true, scrimMode: 'softdark' },
    { id: 'w14', act: 5, actLabel: '流動・跨界', t0: 155.0, t1: 168.0, morph0: 0.79, morph1: 0.83, tempo: '轉強・長局博弈', artTag: '浮世繪和紙油彩 · 加州暮光電網', type: 'week', weekIdx: 13 },

    // Act VI [2:48 - 3:20] 印象派綻放：W15 點描校園湖景 → W16 平安夜梵谷星夜 × 莫內睡蓮元智五六館
    { id: 'w15', act: 6, actLabel: '點描・星夜', t0: 168.0, t1: 181.0, morph0: 0.83, morph1: 0.89, tempo: '漸暖・印象派綻放', artTag: '點描筆觸油畫 · 元智校園湖景', type: 'week', weekIdx: 14, scrimMode: 'softdark' },
    { id: 'w16', act: 6, actLabel: '點描・星夜', t0: 181.0, t1: 200.0, morph0: 0.89, morph1: 0.94, tempo: '豐盈・平安夜燈火', artTag: '梵谷星夜厚塗 × 莫內睡蓮 · 元智五六館', type: 'week', weekIdx: 15 },

    // Act VII [3:20 - 3:58] 終章：四大核心論點 → 莫內元智圓弧塔樓晨光與圓滑組織之輪
    { id: 'p1', act: 7, actLabel: '終章・圓滑', t0: 200.0, t1: 206.5, morph0: 0.94, morph1: 0.96, tempo: '柔緩・小提琴凝望', artTag: '印象派晨霧油畫 · 元智圓弧塔樓', type: 'pillar', pillarIdx: 0, scrimMode: 'softdark' },
    { id: 'p2', act: 7, actLabel: '終章・圓滑', t0: 206.5, t1: 213.0, morph0: 0.96, morph1: 0.98, tempo: '柔緩・人機協作', artTag: '印象派晨霧油畫 · 元智圓弧塔樓', type: 'pillar', pillarIdx: 1, scrimMode: 'softdark' },
    { id: 'p3', act: 7, actLabel: '終章・圓滑', t0: 213.0, t1: 219.5, morph0: 0.98, morph1: 0.99, tempo: '柔緩・制度人心', artTag: '印象派晨霧油畫 · 元智圓弧塔樓', type: 'pillar', pillarIdx: 2, scrimMode: 'softdark' },
    { id: 'p4', act: 7, actLabel: '終章・圓滑', t0: 219.5, t1: 226.0, morph0: 0.99, morph1: 1.00, tempo: '圓融・組織歸位', artTag: '印象派晨霧油畫 · 元智圓弧塔樓', type: 'pillar', pillarIdx: 3, scrimMode: 'softdark' },
    {
      id: 'outro', act: 7, actLabel: '終章・圓滑', t0: 226.0, t1: DUR,
      morph0: 1.00, morph1: 1.00, tempo: '尾聲・靜水餘韻', artTag: '元智大學 · 圓融運轉',
      type: 'outro', scrimMode: 'outro-veil',
      eyebrow: '2026.09.10 — 2026.12.24 · 十六週完整旅程',
      headline: '從方塊，走過流動，\n回到圓滑運轉的組織',
      question: '元智大學管理學院 EMBA ｜ 1151 學期 GM769-A《新商業模式研究與實戰》',
      context: '願這十六個週四夜晚的深度思辨，成為您面對每一波科技浪潮與組織變革時，最溫潤而清晰的羅盤。',
      insight: '16 週 · 9 國視野 · 14 種產業 · 19 個全新個案 · 圓滿收官'
    }
  ];

  const CHAPTERS = [
    { act: 1, label: '序幕・方塊', t: 0.0 },
    { act: 2, label: 'W01–04 硬磚', t: 25.0 },
    { act: 3, label: 'W05–08 融化', t: 54.0 },
    { act: 4, label: 'W09 期中破框', t: 96.0 },
    { act: 5, label: 'W10–14 流動靜水', t: 111.0 },
    { act: 6, label: 'W15–16 星夜平安夜', t: 168.0 },
    { act: 7, label: '終章・圓滑組織', t: 200.0 }
  ];

  function sampleAudio(nowT) {
    const E = window.AUDIO_ENV;
    if (!E || !E.rms || !E.rms.length) return { rms: 0.35, flux: 0.3 };
    const idx = clamp(Math.floor(nowT * E.hz), 0, E.rms.length - 1);
    return { rms: E.rms[idx], flux: E.flux[idx] };
  }

  function findScene(nowT) {
    for (let i = 0; i < SCENES.length; i++) {
      if (nowT < SCENES[i].t1 || i === SCENES.length - 1) return { sc: SCENES[i], idx: i };
    }
    return { sc: SCENES[0], idx: 0 };
  }

  const $ = q => document.querySelector(q);
  const cv = $('#stage');
  const ctx = cv.getContext('2d');
  const morphCv = $('#morph-icon');
  const morphCtx = morphCv.getContext('2d');
  const waveCv = $('#wave-cv');
  const waveCtx = waveCv.getContext('2d');

  const els = {
    cover: $('#cover'),
    startBtn: $('#start-btn'),
    startClassBtn: $('#start-class-btn'),
    playBtn: $('#play-btn'),
    classBtn: $('#class-btn'),
    sndBtn: $('#snd-btn'),
    spdBtn: $('#spd-btn'),
    atlasBtn: $('#atlas-btn'),
    fsBtn: $('#fs-btn'),
    scrim: $('#scrim'),
    weekSpine: $('#week-spine'),
    cardWrap: $('#card-wrap'),
    eyebrow: $('#c-eyebrow'),
    headline: $('#c-headline'),
    question: $('#c-question'),
    beatContext: $('#beat-context'),
    kContext: $('#k-context'),
    context: $('#c-context'),
    beatInsight: $('#beat-insight'),
    kInsight: $('#k-insight'),
    insight: $('#c-insight'),
    lens: $('#c-lens'),
    beatClass: $('#beat-class'),
    classHead: $('#c-class-head'),
    classBody: $('#c-class-body'),
    statsRow: $('#c-stats'),
    morphLabel: $('#morph-label'),
    artTag: $('#art-tag'),
    tempoTag: $('#tempo-tag'),
    timeText: $('#time-text'),
    progFill: $('#prog-fill'),
    knob: $('#prog-knob'),
    track: $('#track'),
    chapters: $('#chapters'),
    atlasModal: $('#atlas-modal'),
    atlasNav: $('#atlas-nav'),
    atlasDetail: $('#atlas-detail'),
    atlasClose: $('#atlas-close'),
    uiBar: $('#ui-bar')
  };

  let W = 1280, H = 720, dpr = 1;
  let t = 0, playing = false, speedIdx = 1, muted = false, dragging = false, showClassMode = false;
  const SPEEDS = [0.75, 1.0, 1.25, 1.5];
  let lastSceneId = '', lastMs = 0, idleTimer = 0, selectedAtlasIdx = 0;

  const audio = new Audio();
  audio.preload = 'auto';
  audio.src = window.EMBEDDED_AUDIO_URI || 'audio/score.mp3';
  let audioReady = false;
  audio.addEventListener('canplay', () => { audioReady = true; });
  audio.addEventListener('error', () => { audioReady = false; });

  function syncAudio(forceSeek = false) {
    if (muted || !playing || dragging) {
      if (!audio.paused) audio.pause();
      return;
    }
    if (audio.playbackRate !== SPEEDS[speedIdx]) audio.playbackRate = SPEEDS[speedIdx];
    const diff = Math.abs((audio.currentTime || 0) - t);
    if (forceSeek || diff > 0.35) {
      try { audio.currentTime = clamp(t, 0, Math.max(0.1, (audio.duration || DUR) - 0.1)); } catch (_) {}
    }
    if (audio.paused && t < DUR - 0.15) {
      audio.play().catch(() => {});
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    drawWaveformRail();
    renderFrame(t);
  }

  function drawWaveformRail() {
    const rect = els.track.getBoundingClientRect();
    const rw = Math.max(200, Math.round(rect.width)), rh = 26;
    waveCv.width = rw * 2; waveCv.height = rh * 2;
    waveCtx.setTransform(2, 0, 0, 2, 0, 0);
    waveCtx.clearRect(0, 0, rw, rh);
    const E = window.AUDIO_ENV;
    if (!E || !E.rms) return;
    const bars = Math.min(180, Math.floor(rw / 4));
    for (let i = 0; i < bars; i++) {
      const f = i / bars;
      const idx = Math.floor(f * (E.rms.length - 1));
      const v = E.rms[idx];
      const bh = Math.max(2, v * (rh - 6));
      const x = f * rw;
      const col = f < 0.28 ? 'rgba(222,107,100,0.46)' : (f < 0.72 ? 'rgba(140,216,212,0.48)' : 'rgba(244,205,125,0.54)');
      waveCtx.fillStyle = col;
      waveCtx.fillRect(x, rh - 5 - bh, Math.max(1.5, rw / bars - 1.5), bh);
    }
  }

  function drawMorphIcon(morph, timeNow) {
    const s = 56;
    morphCtx.clearRect(0, 0, s, s);
    morphCtx.save();
    morphCtx.translate(s * 0.5, s * 0.5);
    const rot = morph < 0.25 ? 0 : (morph < 0.75 ? Math.sin(timeNow * 0.7) * 0.25 : timeNow * 0.32);
    ART.drawMorphShape(morphCtx, 0, 0, 28, 28, morph, rot);
    morphCtx.strokeStyle = morph < 0.3 ? '#e87d76' : (morph < 0.75 ? '#8cd8d4' : '#f5d27e');
    morphCtx.lineWidth = 2.5;
    morphCtx.stroke();
    if (morph > 0.35) {
      morphCtx.globalAlpha = smoothstep(0.35, 0.9, morph);
      morphCtx.fillStyle = '#f5d27e';
      morphCtx.beginPath();
      morphCtx.arc(0, 0, 4.4 * smoothstep(0.35, 1, morph), 0, Math.PI * 2);
      morphCtx.fill();
    }
    morphCtx.restore();
  }

  function setClassMode(on) {
    showClassMode = !!on;
    document.body.classList.toggle('show-class', showClassMode);
    els.classBtn.classList.toggle('active', showClassMode);
    els.classBtn.textContent = showClassMode ? '課堂記憶：開' : '課堂記憶';
    renderFrame(t);
  }

  function updateCardDOM(sc) {
    if (lastSceneId === sc.id) return;
    lastSceneId = sc.id;
    const cw = els.cardWrap;
    cw.className = 'card-wrap';

    // Adaptive scrim + linen ink treatment
    const mode = sc.scrimMode || 'dark';
    els.scrim.className = mode === 'dark' ? 'scrim' : `scrim mode-${mode}`;
    els.weekSpine.classList.toggle('on-linen', mode === 'linen');
    if (mode === 'linen') cw.classList.add('on-linen');

    if (sc.type === 'title') {
      cw.classList.add('mode-title');
      els.eyebrow.textContent = sc.eyebrow;
      els.headline.textContent = sc.headline;
      els.question.textContent = sc.question;
      els.kContext.textContent = '策展主軸';
      els.context.textContent = sc.context;
      els.beatContext.classList.remove('empty');
      els.kInsight.textContent = '全學期視角';
      els.insight.textContent = sc.insight;
      els.lens.textContent = '';
      els.beatInsight.classList.remove('empty');
      els.beatClass.classList.remove('has-data');
      els.statsRow.innerHTML = sc.stats.map(s => `<span>${s}</span>`).join('');
    } else if (sc.type === 'week') {
      const wk = DATA.weeks[sc.weekIdx];
      cw.classList.add('mode-week');
      els.eyebrow.textContent = `${wk.w} · 2026.${wk.date} · ${wk.country} · ${wk.industry}`;
      els.headline.textContent = wk.title;
      els.question.textContent = wk.question;
      els.kContext.textContent = '個案處境';
      els.context.textContent = wk.context;
      els.beatContext.classList.remove('empty');
      els.kInsight.textContent = '核心洞察';
      els.insight.textContent = wk.insight;
      els.lens.textContent = `${wk.code} ｜ ${wk.lens}`;
      els.beatInsight.classList.remove('empty');
      els.classHead.textContent = `1151 週四夜實錄 · ${wk.classHeadline}`;
      els.classBody.textContent = wk.classMemory;
      els.beatClass.classList.add('has-data');
      els.statsRow.innerHTML = '';
    } else if (sc.type === 'pillar') {
      const pil = DATA.pillars[sc.pillarIdx];
      cw.classList.add('mode-pillar');
      els.eyebrow.textContent = `核心視角 ${pil.num} / 04 ｜ 從這學期淬鍊出的管理羅盤`;
      els.headline.textContent = pil.title;
      els.question.textContent = '';
      els.kContext.textContent = '策略歸納';
      els.context.textContent = pil.body;
      els.beatContext.classList.remove('empty');
      els.beatInsight.classList.add('empty');
      els.beatClass.classList.remove('has-data');
      els.statsRow.innerHTML = '';
    } else if (sc.type === 'outro') {
      cw.classList.add('mode-outro');
      els.eyebrow.textContent = sc.eyebrow;
      els.headline.textContent = sc.headline;
      els.question.textContent = sc.question;
      els.context.textContent = sc.context;
      els.beatContext.classList.remove('empty');
      els.kInsight.textContent = '';
      els.insight.textContent = sc.insight;
      els.lens.textContent = '';
      els.beatInsight.classList.remove('empty');
      els.beatClass.classList.remove('has-data');
      els.statsRow.innerHTML = '';
    }

    document.querySelectorAll('#chapters button').forEach(b => {
      b.classList.toggle('active', Number(b.dataset.act) === sc.act);
    });

    const curWk = sc.type === 'week' ? sc.weekIdx : (sc.act >= 7 ? 16 : -1);
    els.weekSpine.querySelectorAll('button').forEach((b, i) => {
      b.classList.toggle('active', i === curWk);
      b.classList.toggle('passed', curWk > i);
    });
  }

  function renderFrame(nowT) {
    const { sc, idx } = findScene(nowT);
    const dur = Math.max(0.1, sc.t1 - sc.t0);
    const localT = clamp(nowT - sc.t0, 0, dur);
    const p = localT / dur;
    const morph = lerp(sc.morph0, sc.morph1, p);
    const { rms } = sampleAudio(nowT);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (sc.type === 'title') {
      const isCover = !els.cover.classList.contains('hidden') && !els.cover.classList.contains('instant-hide');
      ART.drawAct1Intro(ctx, W, H, localT, dur, rms, isCover);
    } else if (sc.type === 'pillar' || sc.type === 'outro') {
      ART.drawAct7Finale(ctx, W, H, nowT - 200.0, DUR - 200.0, rms);
    } else {
      const wk = DATA.weeks[sc.weekIdx];
      ART.drawWeekPlate(ctx, W, H, wk, sc, localT, dur, morph, rms, nowT);
    }

    // Subtle cinematic dissolve across distinct artworks (never flashing inside Act VII)
    const fadeIn = smoothstep(0.0, Math.min(0.55, dur * 0.16), localT);
    const fadeOut = idx < SCENES.length - 1 ? smoothstep(0.0, Math.min(0.48, dur * 0.14), dur - localT) : 1;
    const sameBackdrop = (sc.type === 'pillar' || sc.type === 'outro') && idx > 0 && (SCENES[idx - 1].type === 'pillar' || SCENES[idx - 1].type === 'outro');
    const edgeBlack = sameBackdrop ? 0 : (1 - Math.min(fadeIn, fadeOut)) * 0.48;
    if (edgeBlack > 0.01) {
      ctx.fillStyle = `rgba(8, 12, 20, ${edgeBlack.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }

    if (nowT > DUR - 2.6) {
      const endFade = smoothstep(DUR - 2.6, DUR, nowT) * 0.46;
      ctx.fillStyle = `rgba(8, 12, 20, ${endFade.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Choreographed editorial reveal ("話跟話之間自然帶出": 叩問 -> 處境 -> 洞察 -> 課堂記憶)
    updateCardDOM(sc);
    const cardAlpha = smoothstep(0.0, Math.min(0.65, dur * 0.16), localT) *
                      (idx < SCENES.length - 1 ? smoothstep(0.0, Math.min(0.45, dur * 0.12), dur - localT) : 1);
    const liftY = (1 - smoothstep(0.0, Math.min(0.75, dur * 0.18), localT)) * 16;
    els.cardWrap.style.opacity = cardAlpha.toFixed(3);
    els.cardWrap.style.transform = `translate3d(0, ${liftY.toFixed(1)}px, 0)`;

    const ctxBeat = smoothstep(0.35, 1.05, localT);
    const insBeat = smoothstep(1.05, 1.80, localT);
    const clsBeat = smoothstep(1.65, 2.35, localT);
    els.beatContext.style.opacity = ctxBeat.toFixed(3);
    els.beatContext.style.transform = `translate3d(0, ${((1 - ctxBeat) * 10).toFixed(1)}px, 0)`;
    els.beatInsight.style.opacity = insBeat.toFixed(3);
    els.beatInsight.style.transform = `translate3d(0, ${((1 - insBeat) * 12).toFixed(1)}px, 0)`;
    els.beatClass.style.opacity = clsBeat.toFixed(3);
    els.beatClass.style.transform = `translate3d(0, ${((1 - clsBeat) * 10).toFixed(1)}px, 0)`;

    // Morph Compass HUD
    const phaseTxt = morph < 0.30 ? '方塊・結構' : (morph < 0.78 ? '流動・思辨' : '圓滑・運轉');
    els.morphLabel.textContent = `${phaseTxt}  ${Math.round(morph * 100)}%`;
    els.artTag.textContent = sc.artTag;
    els.tempoTag.textContent = sc.tempo;
    drawMorphIcon(morph, nowT);

    // Timeline UI
    const frac = clamp(nowT / DUR);
    els.progFill.style.transform = `scaleX(${frac})`;
    els.knob.style.left = (frac * 100).toFixed(3) + '%';
    els.timeText.textContent = `${fmt(nowT)} / ${fmtDur(DUR)}`;
  }

  function setPlay(on) {
    playing = on;
    els.playBtn.classList.toggle('playing', on);
    els.playBtn.setAttribute('aria-label', on ? '暫停' : '播放');
    if (on) {
      els.cover.classList.add('hidden');
      if (t >= DUR - 0.15) t = 0;
    }
    syncAudio(true);
  }

  function seekTo(sec, keepPlay = null) {
    t = clamp(sec, 0, DUR);
    if (keepPlay !== null) setPlay(keepPlay);
    else syncAudio(true);
    renderFrame(t);
  }

  function renderAtlasDetail(wkIdx) {
    selectedAtlasIdx = wkIdx;
    els.atlasNav.querySelectorAll('.atlas-nav-item').forEach((b, i) => {
      b.classList.toggle('selected', i === wkIdx);
    });
    const wk = DATA.weeks[wkIdx];
    const sc = SCENES.find(s => s.weekIdx === wkIdx);
    const jumpT = sc ? sc.t0 + 2.5 : 0;
    const thumbSrc = (window.EMBEDDED_PLATES && window.EMBEDDED_PLATES[wk.plate]) || `plates/${wk.plate}`;

    els.atlasDetail.innerHTML = `
      <div class="ad-hero">
        <div>
          <div class="ad-meta">${wk.w} · 2026.${wk.date} · ${wk.country} · ${wk.industry}</div>
          <h3 class="ad-title">${wk.title}</h3>
          <p class="ad-q">${wk.question}</p>
          <button type="button" class="ad-jump" data-t="${jumpT}">▶ 跳轉至影片 ${wk.w} 畫面</button>
        </div>
        <img class="ad-thumb" src="${thumbSrc}" alt="${wk.title} 藝術視覺預覽">
      </div>
      <div class="ad-cols">
        <article class="ad-panel">
          <h4>商管個案精要 · CASE BRIEF</h4>
          <p>${wk.context}</p>
          <div class="ad-insight-quote">${wk.insight}</div>
          <p><strong>核心分析透鏡：</strong>${wk.code} ｜ ${wk.lens}</p>
        </article>
        <article class="ad-panel class-panel">
          <h4>1151 週四夜實錄 · CLASSROOM DEBRIEF</h4>
          <p class="ad-class-title">${wk.classHeadline}</p>
          <p>${wk.classMemory}</p>
          <p class="ad-quote">「${wk.classQuote}」</p>
        </article>
      </div>
      <div class="ad-pillars-bar">
        <h5>終章歸納：這門課留下的四個核心管理視角（點擊跳轉終章）</h5>
        <div class="ad-pillars-grid">
          ${DATA.pillars.map((p, pi) => {
            const psc = SCENES.find(s => s.pillarIdx === pi);
            return `<button type="button" class="pillar-chip" data-t="${psc ? psc.t0 + 2.0 : 202}"><strong>${p.num} · ${p.title}</strong><span>${p.body}</span></button>`;
          }).join('')}
        </div>
      </div>
    `;
  }

  function buildChaptersAndAtlas() {
    els.chapters.innerHTML = CHAPTERS.map(ch =>
      `<button type="button" data-act="${ch.act}" data-t="${ch.t}">${ch.label}</button>`
    ).join('');
    els.chapters.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      els.cover.classList.add('hidden');
      seekTo(Number(btn.dataset.t));
    });

    // Left 16-week morphing spine
    els.weekSpine.innerHTML = DATA.weeks.map((wk, idx) => {
      const sc = SCENES.find(s => s.weekIdx === idx);
      const radPct = Math.round((idx / 15) * 50);
      return `<button type="button" data-t="${sc ? sc.t0 : 0}" title="${wk.w} · ${wk.title}" aria-label="跳轉至 ${wk.w} ${wk.title}" style="border-radius:${radPct}%"></button>`;
    }).join('');
    els.weekSpine.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      els.cover.classList.add('hidden');
      seekTo(Number(btn.dataset.t));
    });

    // Two-column Executive Case & Classroom Debrief Archive
    els.atlasNav.innerHTML = DATA.weeks.map((wk, idx) => `
      <button type="button" class="atlas-nav-item" data-idx="${idx}">
        <div class="ani-top"><span>${wk.w} · ${wk.date}</span><span>${wk.country}</span></div>
        <strong>${wk.title}</strong>
        <small>${wk.industry}</small>
      </button>
    `).join('');
    els.atlasNav.addEventListener('click', e => {
      const item = e.target.closest('.atlas-nav-item');
      if (!item) return;
      renderAtlasDetail(Number(item.dataset.idx));
    });
    els.atlasDetail.addEventListener('click', e => {
      const jumper = e.target.closest('[data-t]');
      if (!jumper) return;
      els.atlasModal.close();
      els.cover.classList.add('hidden');
      seekTo(Number(jumper.dataset.t), true);
    });
    renderAtlasDetail(0);
  }

  function bindEvents() {
    els.startBtn.addEventListener('click', () => {
      setClassMode(false);
      els.cover.classList.add('hidden');
      muted = false;
      els.sndBtn.classList.remove('muted');
      setPlay(true);
    });
    els.startClassBtn.addEventListener('click', () => {
      setClassMode(true);
      els.cover.classList.add('hidden');
      muted = false;
      els.sndBtn.classList.remove('muted');
      setPlay(true);
    });
    els.playBtn.addEventListener('click', () => setPlay(!playing));
    els.classBtn.addEventListener('click', () => setClassMode(!showClassMode));
    els.sndBtn.addEventListener('click', () => {
      muted = !muted;
      els.sndBtn.classList.toggle('muted', muted);
      els.sndBtn.querySelector('span').textContent = muted ? '靜音' : '配樂';
      syncAudio(true);
    });
    els.spdBtn.addEventListener('click', () => {
      speedIdx = (speedIdx + 1) % SPEEDS.length;
      els.spdBtn.textContent = SPEEDS[speedIdx] + '×';
      syncAudio(false);
    });
    els.atlasBtn.addEventListener('click', () => {
      if (playing) setPlay(false);
      const { sc } = findScene(t);
      if (sc.type === 'week') renderAtlasDetail(sc.weekIdx);
      els.atlasModal.showModal();
    });
    els.atlasClose.addEventListener('click', () => els.atlasModal.close());
    els.atlasModal.addEventListener('click', e => { if (e.target === els.atlasModal) els.atlasModal.close(); });
    els.fsBtn.addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
      else document.exitFullscreen().catch(() => {});
    });

    const posToT = clientX => {
      const r = els.track.getBoundingClientRect();
      return clamp((clientX - r.left) / Math.max(1, r.width)) * DUR;
    };
    els.track.addEventListener('pointerdown', e => {
      dragging = true;
      els.track.setPointerCapture(e.pointerId);
      els.cover.classList.add('hidden');
      seekTo(posToT(e.clientX));
    });
    els.track.addEventListener('pointermove', e => { if (dragging) seekTo(posToT(e.clientX)); });
    els.track.addEventListener('pointerup', () => { dragging = false; syncAudio(true); });

    window.addEventListener('keydown', e => {
      if (els.atlasModal.open) return;
      if (e.code === 'Space') { e.preventDefault(); setPlay(!playing); }
      else if (e.code === 'ArrowRight') seekTo(t + 5);
      else if (e.code === 'ArrowLeft') seekTo(t - 5);
      else if (e.key === 'c' || e.key === 'C') setClassMode(!showClassMode);
      else if (e.key === 'm' || e.key === 'M') els.sndBtn.click();
      else if (e.key === 'a' || e.key === 'A') els.atlasBtn.click();
      else if (e.key === 'f' || e.key === 'F') els.fsBtn.click();
    });

    const wakeUI = () => { idleTimer = 0; els.uiBar.classList.remove('dim'); };
    window.addEventListener('pointermove', wakeUI);
    window.addEventListener('pointerdown', wakeUI);
    window.addEventListener('resize', resize);
  }

  function loop(ms) {
    requestAnimationFrame(loop);
    const dt = lastMs ? Math.min(0.06, (ms - lastMs) / 1000) : 0;
    lastMs = ms;
    if (playing && !dragging && !document.hidden) {
      t += dt * SPEEDS[speedIdx];
      if (!muted && !audio.paused && audio.readyState >= 3 && !audio.seeking) {
        const diff = audio.currentTime - t;
        if (Math.abs(diff) < 0.8) t += diff * 0.12;
      }
      if (t >= DUR) { t = DUR; setPlay(false); }
      idleTimer += dt;
      if (idleTimer > 4.2 && !els.atlasModal.open) els.uiBar.classList.add('dim');
    } else {
      els.uiBar.classList.remove('dim');
    }
    syncAudio(false);
    renderFrame(t);
  }

  async function boot() {
    ART.init();
    buildChaptersAndAtlas();
    bindEvents();
    resize();

    await ART.preloadAll();

    const Q = new URLSearchParams(location.search);
    if (Q.has('class')) setClassMode(true);
    if (Q.has('t')) {
      t = clamp(parseFloat(Q.get('t')) || 0, 0, DUR);
      els.cover.classList.add('instant-hide');
    }
    if (Q.has('atlas')) {
      els.cover.classList.add('instant-hide');
      els.atlasModal.showModal();
    }
    renderFrame(t);

    window.__film = {
      duration: DUR,
      scenes: SCENES,
      setClassMode,
      openAtlas: (idx = 0) => {
        els.cover.classList.add('instant-hide');
        renderAtlasDetail(idx);
        els.atlasModal.showModal();
      },
      seek: (sec) => {
        els.cover.classList.add('instant-hide');
        playing = false;
        t = clamp(sec, 0, DUR);
        renderFrame(t);
      },
      getState: () => {
        const { sc } = findScene(t);
        return {
          t, scene: sc.id, act: sc.act, playing, muted, showClassMode,
          audioReady, audioDur: audio.duration || 0, platesReady: ART.isReady()
        };
      }
    };

    document.body.classList.add('ready');
    if (!Q.has('pause')) requestAnimationFrame(loop);
  }

  window.addEventListener('DOMContentLoaded', boot);
})();
