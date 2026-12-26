/* IKEA 3D 語音導覽：依旁白時間軸驅動模型鏡頭、字幕、學習重點與服務藍圖面板。資料在 tour-data.js（window.TOUR）。 */
(function () {
  'use strict';
  var D = window.TOUR, SEGS = D.segs, LANGS = ['zh', 'en', 'vi'];
  var $ = function (id) { return document.getElementById(id); };
  var q = new URLSearchParams("lang=zh");
  var LANG = LANGS.indexOf(q.get('lang')) >= 0 ? q.get('lang') : (/^vi/i.test(navigator.language) ? 'vi' : (/^zh/i.test(navigator.language) ? 'zh' : 'en'));
  var audio = new Audio(), app = null, cur = -1, curStep = null, started = false, explore = false, ccOn = true, sheet = false;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function T(k) { var o = D.ui[k]; return o ? (o[LANG] || o.en) : ''; }
  function tr(o) { return o ? (o[LANG] || o.en) : ''; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(t) { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); }
  function segAt(t) { var tl = D.time[LANG], i; for (i = SEGS.length - 1; i > 0; i--) if (t >= tl[i][0] - 0.05) return i; return 0; }

  /* ---------- 模型版面：導覽模式讓出右側面板與下方控制列 ---------- */
  function viewOffset(w, h) {
    if (explore) return [w > 980 ? 112 : 0, w > 980 ? -6 : -(h * .16)];
    if (w > 900) return [196, -58];
    return [0, -(h * .17)];
  }
  window.__viewOffset = viewOffset;

  /* ---------- 文字 ---------- */
  function texts() {
    document.documentElement.lang = LANG === 'zh' ? 'zh-Hant-TW' : LANG;
    [].forEach.call(document.querySelectorAll('[data-u]'), function (el) { el.textContent = T(el.getAttribute('data-u')); });
    [].forEach.call(document.querySelectorAll('[data-ul]'), function (el) { el.setAttribute('aria-label', T(el.getAttribute('data-ul'))); el.title = T(el.getAttribute('data-ul')); });
    [].forEach.call(document.querySelectorAll('[data-tl]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-tl') === LANG); });
    [].forEach.call(document.querySelectorAll('[data-dur]'), function (el) { el.textContent = fmt(D.dur[el.getAttribute('data-dur')]); });
    $('tGoals').innerHTML = [1, 2, 3, 4].map(function (g) { return '<li data-g="' + g + '"><b>' + g + '</b><span>' + esc(T('g' + g)) + '</span></li>'; }).join('');
    $('sGoals').innerHTML = [1, 2, 3, 4].map(function (g) { return '<li><b>' + g + '</b>' + esc(T('g' + g)) + '</li>'; }).join('');
    $('eTake').innerHTML = [1, 2, 3].map(function (g) { return '<li><b>' + g + '</b><div><h4>' + esc(T('g' + g)) + '</h4><p>' + esc(T('k' + g)) + '</p></div></li>'; }).join('') +
      '<li><b>4</b><div><h4>' + esc(T('g4')) + '</h4><ol class="qs">' + [1, 2, 3].map(function (k) { return '<li>' + esc(T('q' + k)) + '</li>'; }).join('') + '</ol></div></li>';
    $('eRefs').innerHTML = D.refs.map(function (r) { return '<li>' + (r[1] ? '<a href="' + esc(r[1]) + '" target="_blank" rel="noopener">' + esc(r[0]) + '</a>' : esc(r[0])) + '</li>'; }).join('');
    document.title = T('title') + '｜吳相勲';
    ticks(); panel(); sub(audio.currentTime);
    if (app) app.setLang(LANG === 'zh' ? 'zh' : 'en');
  }
  function ticks() {
    var tot = D.dur[LANG], tl = D.time[LANG];
    $('tTicks').innerHTML = SEGS.map(function (s, i) { return i ? '<i style="left:' + (tl[i][0] / tot * 100).toFixed(2) + '%"></i>' : ''; }).join('');
    $('tTot').textContent = fmt(tot);
  }

  /* ---------- 右側面板：學習重點、本段重點、服務藍圖 ---------- */
  function panel() {
    var i = Math.max(cur, 0), s = SEGS[i];
    [].forEach.call(document.querySelectorAll('#tGoals li'), function (li) { li.classList.toggle('on', +li.getAttribute('data-g') === s.goal); li.classList.toggle('done', +li.getAttribute('data-g') < s.goal); });
    $('tKey').textContent = tr(s.key);
    $('tSeg').textContent = (i + 1) + ' / ' + SEGS.length;
    var bp = s.cue.bp, st = s.cue.step != null ? s.cue.step : (typeof bp === 'number' ? bp : null), h = '';
    if (st != null) $('tStop').innerHTML = '<span class="no">' + ('0' + (st + 1)).slice(-2) + '</span><span>' + esc(tr(D.stops[st])) + '</span><span class="stg">' + esc(tr(D.stage[st])) + '</span>';
    else $('tStop').innerHTML = '';
    $('tStop').hidden = st == null;
    $('tNotes').innerHTML = (s.notes || []).map(function (n, k) { return '<li style="animation-delay:' + (k * .15) + 's">' + esc(tr(n)) + '</li>'; }).join('');
    $('tNotes').hidden = !s.notes;
    if (bp != null) {
      var rows = [['l_ev', 0], ['l_cust', 1], ['L', 'li'], ['l_front', 2], ['L', 'lv'], ['l_back', 3], ['L', 'ln'], ['l_sup', 4]];
      var col = typeof bp === 'number' ? D.bp[bp] : null;
      h = '<h3 class="bph">' + esc(T('bp')) + '</h3><div class="bpg">' + rows.map(function (r) {
        if (r[0] === 'L') return '<div class="ln ' + r[1] + '"><span>' + esc(T(r[1])) + '</span></div>';
        return '<div class="ly' + (col ? '' : ' gen') + '"><b>' + esc(T(r[0])) + '</b><span>' + esc(col ? tr(col[r[1]]) : T('d' + r[0].slice(1))) + '</span></div>';
      }).join('') + '</div>';
    }
    $('tBp').innerHTML = h; $('tBp').hidden = bp == null;
    $('tp').classList.toggle('hasbp', bp != null);
  }

  /* ---------- 字幕 ---------- */
  var lastSub = '';
  function sub(t) {
    var i = segAt(t), list = D.subs[LANG][i] || [], txt = '';
    for (var k = 0; k < list.length; k++) if (t >= list[k][0] - 0.05 && t < list[k][1] + 0.35) { txt = list[k][2]; break; }
    if (!started) txt = '';
    if (txt !== lastSub) { lastSub = txt; $('sub').innerHTML = txt ? '<span>' + esc(txt) + '</span>' : ''; }
    $('sub').hidden = !ccOn || !txt;
  }

  /* ---------- 鏡頭提示 ---------- */
  function cue(i) {
    if (!app) return;
    var c = SEGS[i].cue, A = app, st = A.st;
    A.setPlay(false);
    if (c.btab != null) {
      if (st.tab !== 'B') A.setTab('B');
      setTimeout(function () { A.go(c.btab, true); }, st.tab === 'B' ? 0 : 400);
      curStep = null;
    } else if (c.step != null) {
      if (st.tab !== 'J') { A.setTab('J'); curStep = null; }
      var walk = curStep != null && c.step === curStep + 1;
      if (c.step !== curStep || st.step !== c.step) A.go(c.step, !walk);
      curStep = c.step;
    } else if (c.view === 'over') {
      A.setTab('J'); curStep = null;
      if (c.explode) A.setE(1);
      if (c.top) setTimeout(function () { var v = A.curView(); v.el = A.deg(62); v.zoom = v.zoom * 1.05; A.flyTo(v, 1600); }, 1300);
    }
    A.controls.autoRotate = !!c.orbit && !reduce;
    A.controls.autoRotateSpeed = (c.orbit || 0) * 1.6;
  }
  function enter(i) {
    if (i === cur) return;
    cur = i; panel(); cue(i);
    [].forEach.call(document.querySelectorAll('#tTicks i'), function (el, k) { el.classList.toggle('past', k + 1 <= i); });
  }

  /* ---------- 播放控制 ---------- */
  function setSrc(keepSeg) {
    var t = keepSeg != null ? D.time[LANG][keepSeg][0] : 0, play = !audio.paused;
    audio.src = 'audio/tour-' + LANG + '.mp3';
    audio.addEventListener('loadedmetadata', function f() { audio.removeEventListener('loadedmetadata', f); try { audio.currentTime = t; } catch (e) { } if (play) audio.play().catch(function () { }); }, { once: true });
    audio.load();
  }
  function seekSeg(i) {
    i = Math.max(0, Math.min(SEGS.length - 1, i));
    audio.currentTime = D.time[LANG][i][0] + 0.01; cur = -1; enter(i); sub(audio.currentTime);
    if (!explore && audio.paused && started) audio.play().catch(function () { });
  }
  function playBtn() { var p = audio.paused; $('tPlay').setAttribute('aria-pressed', !p); $('tPlay').setAttribute('aria-label', T(p ? 'play' : 'pause')); $('tPlay').title = T(p ? 'play' : 'pause'); }
  function start() {
    started = true; $('start').hidden = true; document.body.classList.add('touring');
    audio.play().then(function () { $('tapPlay').hidden = true; }).catch(function () { $('tapPlay').hidden = false; });
    enter(segAt(audio.currentTime));
  }
  function setLang(l) {
    if (l === LANG) return;
    var seg = Math.max(cur, 0); LANG = l; texts();
    try { localStorage.setItem('ikeaTourLang', l); } catch (e) { }
    if (started) setSrc(seg); else { audio.src = 'audio/tour-' + LANG + '.mp3'; audio.load(); }
    var u = new URL(location.href); u.searchParams.set('lang', l); history.replaceState(null, '', u);
  }
  function setExplore(on) {
    explore = on; document.body.classList.toggle('explore', on);
    if (on) { audio.pause(); app && (app.controls.autoRotate = false); $('end').hidden = true; $('start').hidden = true; }
    $('tExplore').textContent = T(on ? 'back' : 'explore');
    app && app.resize();
    if (!on && !started) $('start').hidden = false;
  }

  /* ---------- 事件 ---------- */
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.tl) setLang(b.dataset.tl);
    else if (b.id === 'sGo') start();
    else if (b.id === 'tPlay') { if (audio.paused) { if (!started) start(); else audio.play(); } else audio.pause(); }
    else if (b.id === 'tPrev') seekSeg((audio.currentTime - D.time[LANG][Math.max(cur, 0)][0] > 3) ? cur : cur - 1);
    else if (b.id === 'tNext') seekSeg(cur + 1);
    else if (b.id === 'tCC') { ccOn = !ccOn; b.setAttribute('aria-pressed', ccOn); sub(audio.currentTime); }
    else if (b.id === 'tExplore') setExplore(!explore);
    else if (b.id === 'tSheet') { sheet = !sheet; document.body.classList.toggle('sheet', sheet); b.setAttribute('aria-pressed', sheet); }
    else if (b.id === 'eAgain') { $('end').hidden = true; seekSeg(0); audio.play(); }
    else if (b.id === 'eExplore') setExplore(true);
    else if (b.id === 'tapPlay') { audio.play(); b.hidden = true; }
  });
  var bar = $('tBar'), drag = false;
  function seekX(e) { var r = bar.getBoundingClientRect(), x = Math.max(0, Math.min(1, ((e.touches ? e.touches[0].clientX : e.clientX) - r.left) / r.width)); audio.currentTime = x * D.dur[LANG]; if (!started) start(); }
  bar.addEventListener('pointerdown', function (e) { drag = true; bar.setPointerCapture(e.pointerId); seekX(e); });
  bar.addEventListener('pointermove', function (e) { if (drag) seekX(e); });
  bar.addEventListener('pointerup', function () { drag = false; });
  bar.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { audio.currentTime += 5; e.preventDefault(); } if (e.key === 'ArrowLeft') { audio.currentTime -= 5; e.preventDefault(); } });
  document.addEventListener('keydown', function (e) {
    if (e.target.closest('input,textarea') || explore) return;
    if (e.code === 'Space' && started && e.target === document.body) { e.preventDefault(); $('tPlay').click(); }
  });
  audio.addEventListener('play', playBtn); audio.addEventListener('pause', playBtn);
  audio.addEventListener('ended', function () { if (app) app.controls.autoRotate = !reduce; $('end').hidden = false; });
  function loop() {
    var t = audio.currentTime || 0, tot = D.dur[LANG];
    $('tFill').style.width = (t / tot * 100).toFixed(3) + '%'; $('tNow').textContent = fmt(t);
    bar.setAttribute('aria-valuenow', Math.round(t)); bar.setAttribute('aria-valuetext', fmt(t) + ' / ' + fmt(tot));
    if (started && !explore) { enter(segAt(t)); sub(t); }
    requestAnimationFrame(loop);
  }

  /* ---------- 啟動 ---------- */
  function ready() {
    app = window.__app; if (!app) return;
    app.setLang(LANG === 'zh' ? 'zh' : 'en'); app.resize();
    app.controls.autoRotate = !reduce; app.controls.autoRotateSpeed = .5;
  }
  try { var sv = localStorage.getItem('ikeaTourLang'); if (!q.get('lang') && LANGS.indexOf(sv) >= 0) LANG = sv; } catch (e) { }
  texts();playBtn();ready();
    started=true;document.body.classList.add('touring');$('start').hidden=true;
    follow537(t=>{enter(segAt(t));sub(t);});
  })();