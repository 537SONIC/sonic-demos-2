(function () {
  "use strict";

  window.BlankieApp = window.BlankieApp || {};

  var SECONDS_PER_SCENE = 13.0;
  var AUDIO_SYNC_INTERVAL_MS = 100;

  function clamp(v, lo, hi) {
    if (!Number.isFinite(v)) return lo;
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpAngle(degA, degB, t) {
    var diff = ((degB - degA + 540) % 360) - 180;
    return degA + diff * t;
  }

  // Monotone cubic Hermite (Fritsch-Carlson) evaluator for smooth waypoint trajectories without overshoot
  function prepareWaypointSpline(waypoints) {
    var pts = Array.isArray(waypoints) && waypoints.length > 0
      ? waypoints.slice().sort(function (a, b) { return a.t - b.t; })
      : [{ t: 0, x: 600, y: 375, scale: 1, rot: 0, pose: "gliding" }];

    var n = pts.length;
    var mx = new Array(n).fill(0);
    var my = new Array(n).fill(0);

    if (n >= 2) {
      var dx = new Array(n - 1);
      var dy = new Array(n - 1);
      for (var i = 0; i < n - 1; i++) {
        var dt = Math.max(0.0001, pts[i + 1].t - pts[i].t);
        dx[i] = (pts[i + 1].x - pts[i].x) / dt;
        dy[i] = (pts[i + 1].y - pts[i].y) / dt;
      }

      mx[0] = dx[0];
      my[0] = dy[0];
      mx[n - 1] = dx[n - 2];
      my[n - 1] = dy[n - 2];

      for (var j = 1; j < n - 1; j++) {
        mx[j] = dx[j - 1] * dx[j] <= 0 ? 0 : (dx[j - 1] + dx[j]) * 0.5;
        my[j] = dy[j - 1] * dy[j] <= 0 ? 0 : (dy[j - 1] + dy[j]) * 0.5;
      }

      for (var k = 0; k < n - 1; k++) {
        if (Math.abs(dx[k]) < 1e-5) {
          mx[k] = 0;
          mx[k + 1] = 0;
        } else {
          var ax = mx[k] / dx[k];
          var bx = mx[k + 1] / dx[k];
          var sx = ax * ax + bx * bx;
          if (sx > 9) {
            var tx = 3 / Math.sqrt(sx);
            mx[k] = tx * ax * dx[k];
            mx[k + 1] = tx * bx * dx[k];
          }
        }

        if (Math.abs(dy[k]) < 1e-5) {
          my[k] = 0;
          my[k + 1] = 0;
        } else {
          var ay = my[k] / dy[k];
          var by = my[k + 1] / dy[k];
          var sy = ay * ay + by * by;
          if (sy > 9) {
            var ty = 3 / Math.sqrt(sy);
            my[k] = ty * ay * dy[k];
            my[k + 1] = ty * by * dy[k];
          }
        }
      }
    }

    return { pts: pts, mx: mx, my: my };
  }

  function sampleSpline(spline, rawT) {
    var pts = spline.pts;
    var n = pts.length;
    var t = clamp(rawT, 0, 1);

    if (n === 1 || t <= pts[0].t) {
      var first = pts[0];
      return {
        x: first.x,
        y: first.y,
        scale: first.scale || 1,
        rot: first.rot || 0,
        pose: first.pose || "gliding"
      };
    }

    if (t >= pts[n - 1].t) {
      var last = pts[n - 1];
      return {
        x: last.x,
        y: last.y,
        scale: last.scale || 1,
        rot: last.rot || 0,
        pose: last.pose || "gliding"
      };
    }

    var idx = 0;
    for (var i = 0; i < n - 1; i++) {
      if (t >= pts[i].t && t <= pts[i + 1].t) {
        idx = i;
        break;
      }
    }

    var p0 = pts[idx];
    var p1 = pts[idx + 1];
    var span = Math.max(0.0001, p1.t - p0.t);
    var u = clamp((t - p0.t) / span, 0, 1);
    var u2 = u * u;
    var u3 = u2 * u;

    var h00 = 2 * u3 - 3 * u2 + 1;
    var h10 = u3 - 2 * u2 + u;
    var h01 = -2 * u3 + 3 * u2;
    var h11 = u3 - u2;

    var x = h00 * p0.x + h10 * span * spline.mx[idx] + h01 * p1.x + h11 * span * spline.mx[idx + 1];
    var y = h00 * p0.y + h10 * span * spline.my[idx] + h01 * p1.y + h11 * span * spline.my[idx + 1];

    // Playful scooter-cushion hop arc when hopping between waypoints
    if (p0.pose === "hopping" && p1.pose === "hopping") {
      y -= Math.sin(Math.PI * u) * 26;
    }

    var su = u2 * (3 - 2 * u);
    var scale = lerp(p0.scale || 1, p1.scale || 1, su);
    var rot = lerpAngle(p0.rot || 0, p1.rot || 0, su);
    var pose = u < 0.5 ? (p0.pose || "gliding") : (p1.pose || "gliding");

    return {
      x: x,
      y: y,
      scale: scale,
      rot: rot,
      pose: pose
    };
  }

  function initStage() {
    var Craft = window.BlankieApp.Craft;
    var rawScenes = window.BlankieApp.Scenes || [];
    var Blankie = window.BlankieApp.Blankie;
    var Audio = window.BlankieApp.Audio;

    var defsSvg = document.getElementById("shared-svg-defs");
    var scroller = document.getElementById("desk-scroller");
    var sheetsTrack = document.getElementById("sheets-track");
    var blankieStage = document.getElementById("blankie-stage");
    var coverBand = document.getElementById("cover-band");
    var btnOpenBook = document.getElementById("btn-open-book");
    var btnMuteRead = document.getElementById("btn-mute-read");
    var btnStroll = document.getElementById("btn-stroll");
    var strollLabel = document.getElementById("stroll-label");
    var strollIcon = document.getElementById("stroll-icon");
    var btnSound = document.getElementById("btn-sound");
    var soundLabel = document.getElementById("sound-label");
    var swatchList = document.getElementById("swatch-list");

    if (!Craft || !scroller || !sheetsTrack || !blankieStage) {
      return;
    }

    // 1. Install shared SVG filters and paper patterns once
    Craft.installDefs(defsSvg);

    // 2. Collect ordered scenes 0..6
    var scenes = [];
    for (var sIdx = 0; sIdx < 7; sIdx++) {
      if (rawScenes[sIdx]) {
        scenes.push(rawScenes[sIdx]);
      }
    }
    if (scenes.length === 0) {
      return;
    }

    var reducedMotionQuery = window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : { matches: false };

    // State variables
    var sheetEntries = [];
    var swatchButtons = [];
    var coverDismissed = false;
    var explicitMuted = false;
    var optimisticSoundOn = false;

    var isAutoStrolling = false;
    var isRewinding = false;
    var rewindStartScroll = 0;
    var rewindElapsed = 0;
    var autoG = 0;

    var glideActive = false;
    var glideTargetScroll = 0;
    var virtualScrollLeft = 0;

    var dragState = {
      pointerId: null,
      startX: 0,
      startScroll: 0,
      lastX: 0,
      lastTime: 0,
      velocityPxPerSec: 0,
      moved: false
    };
    var suppressClickUntil = 0;

    var layout = {
      vw: window.innerWidth || 1280,
      scrollerLeft: 0,
      scrollerTop: 0,
      maxScroll: 0,
      sheetLefts: [],
      sheetTops: [],
      sheetWidths: [],
      sheetHeights: [],
      anchors: []
    };

    var activeSceneIndex = 0;
    var activeLocalProgress = 0;
    var overallProgress = 0;
    var lastSceneIndex = -1;
    var lastAudioSyncMs = 0;
    var lastFrameMs = performance.now();

    function playSfxWithUnlock(sfxId) {
      if (!Audio) return;
      var st = Audio.getState ? Audio.getState() : null;
      if (explicitMuted || (st && st.muted)) {
        return;
      }
      if (st && st.unlocked) {
        if (Audio.playSFX) Audio.playSFX(sfxId);
      } else if (Audio.unlock) {
        optimisticSoundOn = true;
        syncSoundUI();
        Audio.unlock().then(function () {
          syncSoundUI();
          if (Audio.playSFX) Audio.playSFX(sfxId);
        });
      }
    }

    // 3. Build each scene sheet container + SVG + interactive delegation + swatch dot
    scenes.forEach(function (scene, idx) {
      var card = document.createElement("article");
      card.className = "sheet-card";
      card.setAttribute("data-scene-index", String(idx));
      card.setAttribute("data-medium", scene.mediumKey || "watercolor");

      var frame = document.createElement("div");
      frame.className = "sheet-frame";

      var tapeTl = document.createElement("span");
      tapeTl.className = "washi-tape washi-tl";
      tapeTl.setAttribute("aria-hidden", "true");

      var tapeTr = document.createElement("span");
      tapeTr.className = "washi-tape washi-tr";
      tapeTr.setAttribute("aria-hidden", "true");

      var svgEl = document.createElementNS(Craft.SVG_NS, "svg");
      svgEl.setAttribute("class", "scene-svg");
      svgEl.setAttribute("viewBox", "0 0 " + (scene.width || 1200) + " " + (scene.height || 750));
      svgEl.setAttribute("role", "img");
      svgEl.setAttribute("aria-label", scene.title + "・" + scene.mediumLabel);

      frame.appendChild(svgEl);

      var margin = document.createElement("footer");
      margin.className = "sheet-margin";

      var titleEl = document.createElement("h2");
      titleEl.className = "sheet-title";
      titleEl.textContent = scene.title || "";

      var mediumEl = document.createElement("span");
      mediumEl.className = "sheet-medium";
      mediumEl.textContent = scene.mediumLabel || "";

      var captionEl = document.createElement("p");
      captionEl.className = "sheet-caption";
      captionEl.textContent = scene.caption || "";

      margin.appendChild(titleEl);
      margin.appendChild(mediumEl);
      margin.appendChild(captionEl);

      card.appendChild(tapeTl);
      card.appendChild(tapeTr);
      card.appendChild(frame);
      card.appendChild(margin);
      sheetsTrack.appendChild(card);

      var ctrl = scene.render(svgEl, Craft) || {
        update: function () {},
        trigger: function () {}
      };
      ctrl.update(0, 0);

      svgEl.addEventListener("click", function (e) {
        if (performance.now() < suppressClickUntil) {
          return;
        }
        var target = e.target && e.target.closest ? e.target.closest("[data-interactive]") : null;
        if (!target || !svgEl.contains(target)) {
          return;
        }
        var id = target.getAttribute("data-interactive");
        if (!id) {
          return;
        }
        dismissCover();
        if (typeof ctrl.trigger === "function") {
          ctrl.trigger(id);
        }
        playSfxWithUnlock(id);
      });

      sheetEntries.push({
        index: idx,
        scene: scene,
        card: card,
        frame: frame,
        svgEl: svgEl,
        ctrl: ctrl,
        visible: true,
        spline: prepareWaypointSpline(scene.blankieWaypoints)
      });

      if (swatchList) {
        var dot = document.createElement("button");
        dot.type = "button";
        dot.className = "swatch-dot" + (idx === 0 ? " is-active" : "");
        dot.style.setProperty("--swatch-color", scene.swatchColor || "#6FA8DC");
        dot.setAttribute("title", scene.title || "");
        dot.setAttribute("aria-label", scene.title || "");
        if (idx === 0) {
          dot.setAttribute("aria-current", "true");
        }
        dot.addEventListener("click", function () {
          dismissCover();
          stopAutoStroll();
          scrollToSceneIndex(idx);
        });
        swatchList.appendChild(dot);
        swatchButtons.push(dot);
      }
    });

    // 4. Instantiate Blue Blankie on fixed full-viewport stage
    var blankie = Blankie && typeof Blankie.create === "function"
      ? Blankie.create(blankieStage, Craft, {
          onPoke: function () {
            dismissCover();
            playSfxWithUnlock("blankie-puff");
          }
        })
      : { update: function () {}, poke: function () {}, setVisible: function () {} };

    // 5. Measure horizontal sheet geometry & build anchor curve A[0..N]
    function measureLayout() {
      var vw = scroller.clientWidth || window.innerWidth || 1280;
      var scrollerRect = scroller.getBoundingClientRect();
      var currentScroll = scroller.scrollLeft;

      var lefts = [];
      var tops = [];
      var widths = [];
      var heights = [];
      for (var i = 0; i < sheetEntries.length; i++) {
        var r = sheetEntries[i].svgEl.getBoundingClientRect();
        var leftInContent = r.left - scrollerRect.left + currentScroll;
        var topInScroller = r.top - scrollerRect.top;
        lefts.push(leftInContent);
        tops.push(topInScroller);
        widths.push(Math.max(1, r.width));
        heights.push(Math.max(1, r.height));
      }

      var maxScroll = Math.max(0, scroller.scrollWidth - vw);
      var anchors = new Array(sheetEntries.length + 1);
      anchors[0] = vw * 0.5;
      for (var k = 0; k < sheetEntries.length - 1; k++) {
        var rightEdge = lefts[k] + widths[k];
        var nextLeft = lefts[k + 1];
        var midGap = (rightEdge + nextLeft) * 0.5;
        anchors[k + 1] = Math.max(anchors[k] + 1, midGap);
      }
      anchors[sheetEntries.length] = Math.max(anchors[sheetEntries.length - 1] + 1, maxScroll + vw * 0.5);

      layout.vw = vw;
      layout.scrollerLeft = scrollerRect.left;
      layout.scrollerTop = scrollerRect.top;
      layout.maxScroll = maxScroll;
      layout.sheetLefts = lefts;
      layout.sheetTops = tops;
      layout.sheetWidths = widths;
      layout.sheetHeights = heights;
      layout.anchors = anchors;
    }

    function scrollLeftToGlobalG(scrollX) {
      var n = sheetEntries.length;
      if (layout.maxScroll <= 1 || n === 0) {
        return 0;
      }
      if (scrollX <= 0.5) {
        return 0;
      }
      if (scrollX >= layout.maxScroll - 0.5) {
        return n;
      }
      var focalX = scrollX + layout.vw * 0.5;
      var anchors = layout.anchors;
      if (focalX <= anchors[0]) return 0;
      if (focalX >= anchors[n]) return n;

      for (var i = 0; i < n; i++) {
        if (focalX >= anchors[i] && focalX <= anchors[i + 1]) {
          var seg = Math.max(1, anchors[i + 1] - anchors[i]);
          return i + clamp((focalX - anchors[i]) / seg, 0, 1);
        }
      }
      return n;
    }

    function globalGToScrollLeft(gVal) {
      var n = sheetEntries.length;
      if (layout.maxScroll <= 1 || n === 0) {
        return 0;
      }
      var g = clamp(gVal, 0, n);
      if (g <= 0) return 0;
      if (g >= n) return layout.maxScroll;

      var idx = Math.min(n - 1, Math.floor(g));
      var frac = g - idx;
      var focalX = lerp(layout.anchors[idx], layout.anchors[idx + 1], frac);
      return clamp(focalX - layout.vw * 0.5, 0, layout.maxScroll);
    }

    function scrollToSceneIndex(idx) {
      measureLayout();
      var target = 0;
      var lastIdx = sheetEntries.length - 1;
      if (idx <= 0) {
        target = 0;
      } else if (idx >= lastIdx) {
        target = layout.maxScroll;
      } else {
        var center = layout.sheetLefts[idx] + layout.sheetWidths[idx] * 0.5;
        target = clamp(center - layout.vw * 0.5, 0, layout.maxScroll);
      }

      if (reducedMotionQuery.matches) {
        glideActive = false;
        virtualScrollLeft = target;
        scroller.scrollLeft = target;
      } else {
        glideTargetScroll = target;
        glideActive = true;
      }
    }

    // 6. UI state synchronizers (Cover, Stroll Button, Sound Button, Swatches)
    function dismissCover() {
      if (coverDismissed || !coverBand) return;
      coverDismissed = true;
      coverBand.classList.add("is-dismissed");
      coverBand.setAttribute("aria-hidden", "true");
      coverBand.setAttribute("inert", "");
    }

    function setStrollIconMode(mode) {
      if (!strollIcon) return;
      if (mode === "pause") {
        strollIcon.innerHTML =
          '<rect x="4.5" y="3.8" width="3.2" height="10.4" rx="0.8" fill="currentColor"/>' +
          '<rect x="10.3" y="3.8" width="3.2" height="10.4" rx="0.8" fill="currentColor"/>';
      } else if (mode === "replay") {
        strollIcon.innerHTML =
          '<path d="M4.2,9 A4.8,4.8 0 1,1 5.8,12.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' +
          '<path d="M3.8,5.6 L4.1,9.3 L7.7,8.7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>';
      } else {
        strollIcon.innerHTML =
          '<path d="M5,3.8 L14.2,9 L5,14.2 Z" fill="currentColor" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/>';
      }
    }

    function syncStrollUI() {
      if (!btnStroll || !strollLabel) return;
      if (isAutoStrolling || isRewinding) {
        strollLabel.textContent = "暫停";
        btnStroll.setAttribute("aria-label", "暫停");
        setStrollIconMode("pause");
      } else if (overallProgress >= 0.995) {
        strollLabel.textContent = "重溫漫遊";
        btnStroll.setAttribute("aria-label", "重溫漫遊");
        setStrollIconMode("replay");
      } else {
        strollLabel.textContent = "漫遊";
        btnStroll.setAttribute("aria-label", "自動漫遊");
        setStrollIconMode("play");
      }
    }

    function syncSoundUI() {
      if (!btnSound || !soundLabel || !Audio) return;
      var st = Audio.getState ? Audio.getState() : { unlocked: false, muted: true };
      var soundOn = !explicitMuted && !st.muted && (st.unlocked || optimisticSoundOn);
      btnSound.setAttribute("aria-pressed", soundOn ? "true" : "false");
      soundLabel.textContent = soundOn ? "聲音" : "靜音";
      btnSound.setAttribute("aria-label", soundOn ? "聲音" : "靜音");
    }

    function syncSwatchUI(sceneIdx) {
      for (var i = 0; i < swatchButtons.length; i++) {
        var active = i === sceneIdx;
        swatchButtons[i].classList.toggle("is-active", active);
        if (active) {
          swatchButtons[i].setAttribute("aria-current", "true");
        } else {
          swatchButtons[i].removeAttribute("aria-current");
        }
      }
    }

    function startAutoStroll() {
      measureLayout();
      virtualScrollLeft = scroller.scrollLeft;
      autoG = scrollLeftToGlobalG(virtualScrollLeft);
      if (autoG >= sheetEntries.length - 0.005) {
        startReplayStroll();
        return;
      }
      glideActive = false;
      isRewinding = false;
      isAutoStrolling = true;
      syncStrollUI();
    }

    function startReplayStroll() {
      measureLayout();
      virtualScrollLeft = scroller.scrollLeft;
      glideActive = false;
      if (reducedMotionQuery.matches || virtualScrollLeft <= 2) {
        virtualScrollLeft = 0;
        scroller.scrollLeft = 0;
        autoG = 0;
        isRewinding = false;
        isAutoStrolling = true;
      } else {
        rewindStartScroll = virtualScrollLeft;
        rewindElapsed = 0;
        isRewinding = true;
        isAutoStrolling = false;
      }
      syncStrollUI();
    }

    function stopAutoStroll() {
      if (!isAutoStrolling && !isRewinding) return;
      isAutoStrolling = false;
      isRewinding = false;
      syncStrollUI();
    }

    // 7. Wire Opening Cover & Corner Control Bar Buttons
    if (btnOpenBook) {
      btnOpenBook.addEventListener("click", function () {
        explicitMuted = false;
        optimisticSoundOn = true;
        if (Audio) {
          Audio.setMuted(false);
          Audio.setPlaying(true);
          Audio.setScene(activeSceneIndex, activeLocalProgress);
          Audio.unlock().then(function () {
            Audio.setPlaying(true);
            Audio.setScene(activeSceneIndex, activeLocalProgress);
            syncSoundUI();
          });
        }
        syncSoundUI();
        dismissCover();
        startAutoStroll();
      });
    }

    if (btnMuteRead) {
      btnMuteRead.addEventListener("click", function () {
        explicitMuted = true;
        optimisticSoundOn = false;
        if (Audio) {
          Audio.setMuted(true);
          Audio.setPlaying(false);
        }
        syncSoundUI();
        dismissCover();
      });
    }

    if (btnStroll) {
      btnStroll.addEventListener("click", function () {
        dismissCover();
        if (isAutoStrolling || isRewinding) {
          stopAutoStroll();
        } else if (overallProgress >= 0.995) {
          startReplayStroll();
        } else {
          startAutoStroll();
        }
      });
    }

    if (btnSound) {
      btnSound.addEventListener("click", function () {
        if (!Audio) return;
        var st = Audio.getState ? Audio.getState() : { unlocked: false, muted: true };
        var currentlyOn = !explicitMuted && !st.muted && (st.unlocked || optimisticSoundOn);

        if (currentlyOn) {
          explicitMuted = true;
          optimisticSoundOn = false;
          Audio.setMuted(true);
          syncSoundUI();
        } else {
          explicitMuted = false;
          optimisticSoundOn = true;
          Audio.setMuted(false);
          Audio.setPlaying(true);
          Audio.setScene(activeSceneIndex, activeLocalProgress);
          syncSoundUI();
          Audio.unlock().then(function () {
            Audio.setPlaying(true);
            Audio.setScene(activeSceneIndex, activeLocalProgress);
            syncSoundUI();
          });
        }
      });
    }

    // 8. Vertical Wheel -> Horizontal Scroll, Pointer Drag-to-Scroll, Touch & Keyboard
    scroller.addEventListener(
      "wheel",
      function (e) {
        if (e.ctrlKey) return;
        dismissCover();
        stopAutoStroll();

        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.preventDefault();
          var factor = e.deltaMode === 1 ? 38 : e.deltaMode === 2 ? layout.vw * 0.8 : 1;
          var dy = e.deltaY * factor;
          if (!glideActive) {
            virtualScrollLeft = scroller.scrollLeft;
            glideTargetScroll = virtualScrollLeft;
          }
          glideTargetScroll = clamp(glideTargetScroll + dy, 0, layout.maxScroll);
          if (reducedMotionQuery.matches) {
            glideActive = false;
            virtualScrollLeft = glideTargetScroll;
            scroller.scrollLeft = glideTargetScroll;
          } else {
            glideActive = true;
          }
        } else {
          glideActive = false;
          virtualScrollLeft = scroller.scrollLeft;
        }
      },
      { passive: false }
    );

    scroller.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 || e.pointerType === "touch") return;
      if (e.target && e.target.closest && e.target.closest("[data-interactive], button, a, [data-blankie]")) {
        return;
      }
      dragState.pointerId = e.pointerId;
      dragState.startX = e.clientX;
      dragState.lastX = e.clientX;
      dragState.startScroll = scroller.scrollLeft;
      dragState.lastTime = performance.now();
      dragState.velocityPxPerSec = 0;
      dragState.moved = false;
    });

    window.addEventListener("pointermove", function (e) {
      if (dragState.pointerId === null || e.pointerId !== dragState.pointerId) return;
      var dx = e.clientX - dragState.startX;
      if (!dragState.moved && Math.abs(dx) > 5) {
        dragState.moved = true;
        scroller.classList.add("is-dragging");
        dismissCover();
        stopAutoStroll();
        glideActive = false;
      }
      if (dragState.moved) {
        var now = performance.now();
        var dtMs = Math.max(4, now - dragState.lastTime);
        var instVel = ((dragState.lastX - e.clientX) / dtMs) * 1000;
        dragState.velocityPxPerSec = lerp(dragState.velocityPxPerSec, instVel, 0.45);
        dragState.lastX = e.clientX;
        dragState.lastTime = now;

        virtualScrollLeft = clamp(dragState.startScroll - dx, 0, layout.maxScroll);
        scroller.scrollLeft = virtualScrollLeft;
      }
    });

    function finishPointerDrag(e) {
      if (dragState.pointerId === null) return;
      if (e && e.pointerId !== undefined && e.pointerId !== dragState.pointerId) return;

      var wasMoved = dragState.moved;
      var releaseVel = dragState.velocityPxPerSec;
      dragState.pointerId = null;
      dragState.moved = false;
      scroller.classList.remove("is-dragging");

      if (wasMoved) {
        suppressClickUntil = performance.now() + 140;
        if (!reducedMotionQuery.matches && Math.abs(releaseVel) > 60) {
          glideTargetScroll = clamp(scroller.scrollLeft + releaseVel * 0.24, 0, layout.maxScroll);
          glideActive = true;
        }
      }
    }

    window.addEventListener("pointerup", finishPointerDrag);
    window.addEventListener("pointercancel", finishPointerDrag);

    scroller.addEventListener(
      "touchmove",
      function () {
        dismissCover();
        stopAutoStroll();
        glideActive = false;
      },
      { passive: true }
    );

    scroller.addEventListener(
      "scroll",
      function () {
        if (!isAutoStrolling && !isRewinding && !glideActive && dragState.pointerId === null) {
          virtualScrollLeft = scroller.scrollLeft;
          if (virtualScrollLeft > 12) {
            dismissCover();
          }
        }
      },
      { passive: true }
    );

    window.addEventListener("keydown", function (e) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      var activeTag = document.activeElement ? document.activeElement.tagName : "";

      if (e.code === "Space") {
        if (activeTag === "BUTTON" || activeTag === "A" || activeTag === "INPUT") {
          return;
        }
        e.preventDefault();
        dismissCover();
        if (isAutoStrolling || isRewinding) {
          stopAutoStroll();
        } else if (overallProgress >= 0.995) {
          startReplayStroll();
        } else {
          startAutoStroll();
        }
        return;
      }

      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        dismissCover();
        stopAutoStroll();
        var dir = e.key === "ArrowRight" ? 1 : -1;
        var step = Math.max(220, (layout.sheetWidths[activeSceneIndex] || 760) * 0.36);
        var base = glideActive ? glideTargetScroll : scroller.scrollLeft;
        var next = clamp(base + dir * step, 0, layout.maxScroll);
        if (reducedMotionQuery.matches) {
          glideActive = false;
          virtualScrollLeft = next;
          scroller.scrollLeft = next;
        } else {
          virtualScrollLeft = scroller.scrollLeft;
          glideTargetScroll = next;
          glideActive = true;
        }
      }
    });

    // 9. Main 60fps Animation, Viewport Culling & Cross-Sheet Blankie Trajectory Loop
    function tick(nowMs) {
      var dt = clamp((nowMs - lastFrameMs) / 1000, 0.001, 0.05);
      lastFrameMs = nowMs;
      var timeSec = nowMs / 1000;

      // Advance active camera motion mode
      if (isRewinding) {
        rewindElapsed += dt;
        var rewDur = 1.25;
        var ru = clamp(rewindElapsed / rewDur, 0, 1);
        var rease = ru < 0.5 ? 4 * ru * ru * ru : 1 - Math.pow(-2 * ru + 2, 3) / 2;
        virtualScrollLeft = lerp(rewindStartScroll, 0, rease);
        scroller.scrollLeft = virtualScrollLeft;
        if (ru >= 1) {
          virtualScrollLeft = 0;
          scroller.scrollLeft = 0;
          autoG = 0;
          isRewinding = false;
          isAutoStrolling = true;
          syncStrollUI();
        }
      } else if (isAutoStrolling) {
        autoG = Math.min(sheetEntries.length, autoG + dt / SECONDS_PER_SCENE);
        var targetScroll = globalGToScrollLeft(autoG);
        var follow = 1 - Math.exp(-dt * 8.5);
        virtualScrollLeft = lerp(virtualScrollLeft, targetScroll, follow);
        if (Math.abs(targetScroll - virtualScrollLeft) < 0.35) {
          virtualScrollLeft = targetScroll;
        }
        scroller.scrollLeft = virtualScrollLeft;
      } else if (glideActive) {
        var gFollow = 1 - Math.exp(-dt * 11.5);
        virtualScrollLeft = lerp(virtualScrollLeft, glideTargetScroll, gFollow);
        if (Math.abs(glideTargetScroll - virtualScrollLeft) < 0.5) {
          virtualScrollLeft = glideTargetScroll;
          glideActive = false;
        }
        scroller.scrollLeft = virtualScrollLeft;
      } else {
        virtualScrollLeft = scroller.scrollLeft;
      }

      var scrollX = clamp(virtualScrollLeft, 0, layout.maxScroll);
      var prevOverall = overallProgress;
      overallProgress = layout.maxScroll > 1 ? clamp(scrollX / layout.maxScroll, 0, 1) : 0;

      if (isAutoStrolling && overallProgress >= 0.995 && autoG >= sheetEntries.length - 0.03) {
        window.dispatchEvent(new Event('lesson-ended'));
        virtualScrollLeft = layout.maxScroll;
        scroller.scrollLeft = layout.maxScroll;
        scrollX = layout.maxScroll;
        overallProgress = 1;
        isAutoStrolling = false;
        syncStrollUI();
      } else if (!isAutoStrolling && !isRewinding) {
        if ((prevOverall < 0.995 && overallProgress >= 0.995) || (prevOverall >= 0.995 && overallProgress < 0.985)) {
          syncStrollUI();
        }
      }

      // Compute continuous narrative progress g in [0..7]
      var g = scrollLeftToGlobalG(scrollX);
      var n = sheetEntries.length;
      var sIdx = clamp(Math.floor(g), 0, n - 1);
      var localP = g >= n ? 1 : clamp(g - sIdx, 0, 1);

      activeSceneIndex = sIdx;
      activeLocalProgress = localP;

      // Viewport culling: hide offscreen sheets (> 1.35 * vw from viewport) & update only visible sheets
      var cullMargin = layout.vw * 1.35;
      var cullMin = scrollX - cullMargin;
      var cullMax = scrollX + layout.vw + cullMargin;
      for (var i = 0; i < n; i++) {
        var entry = sheetEntries[i];
        var sLeft = layout.sheetLefts[i];
        var sRight = sLeft + layout.sheetWidths[i];
        var shouldShow = (sRight >= cullMin && sLeft <= cullMax) || Math.abs(i - sIdx) <= 1;
        if (entry.visible !== shouldShow) {
          entry.visible = shouldShow;
          entry.card.style.visibility = shouldShow ? "visible" : "hidden";
        }
        if (shouldShow) {
          var sheetP = i < sIdx ? 1 : i > sIdx ? 0 : localP;
          entry.ctrl.update(sheetP, timeSec);
        }
      }

      // Pure cached-geometry Blankie trajectory mapping (zero getBoundingClientRect calls in tick)
      var activeEntry = sheetEntries[sIdx];
      var activeW = layout.sheetWidths[sIdx] || 960;
      var activeH = layout.sheetHeights[sIdx] || 600;
      var activeScreenLeft = layout.scrollerLeft + layout.sheetLefts[sIdx] - scrollX;
      var activeScreenTop = layout.scrollerTop + layout.sheetTops[sIdx];
      var activeSceneW = activeEntry.scene.width || 1200;
      var activeSceneH = activeEntry.scene.height || 750;
      var wp = sampleSpline(activeEntry.spline, localP);

      var scaleRatio = activeW / activeSceneW;
      var screenX = activeScreenLeft + (wp.x / activeSceneW) * activeW;
      var screenY = activeScreenTop + (wp.y / activeSceneH) * activeH;
      var screenScale = clamp(wp.scale * scaleRatio, 0.5, 1.45);
      var screenRot = wp.rot;
      var pose = wp.pose;
      var mediumKey = activeEntry.scene.mediumKey;

      // Cross-sheet flight across the studio desk gap (localProgress > 0.90 -> next sheet t = 0)
      if (localP > 0.9 && sIdx < n - 1) {
        var nextIdx = sIdx + 1;
        var nextEntry = sheetEntries[nextIdx];
        var nextW = layout.sheetWidths[nextIdx] || activeW;
        var nextH = layout.sheetHeights[nextIdx] || activeH;
        var nextScreenLeft = layout.scrollerLeft + layout.sheetLefts[nextIdx] - scrollX;
        var nextScreenTop = layout.scrollerTop + layout.sheetTops[nextIdx];
        var nextSceneW = nextEntry.scene.width || 1200;
        var nextSceneH = nextEntry.scene.height || 750;
        var nextWp = sampleSpline(nextEntry.spline, 0);
        var nextRatio = nextW / nextSceneW;

        var nextX = nextScreenLeft + (nextWp.x / nextSceneW) * nextW;
        var nextY = nextScreenTop + (nextWp.y / nextSceneH) * nextH;
        var nextScale = clamp(nextWp.scale * nextRatio, 0.5, 1.45);

        var gapU = clamp((localP - 0.9) / 0.1, 0, 1);
        var gapEase = gapU * gapU * (3 - 2 * gapU);

        screenX = lerp(screenX, nextX, gapEase);
        screenY = lerp(screenY, nextY, gapEase) - Math.sin(Math.PI * gapEase) * (18 * scaleRatio);
        screenScale = lerp(screenScale, nextScale, gapEase);
        screenRot = lerpAngle(screenRot, nextWp.rot, gapEase);
        pose = gapU > 0.15 ? "gliding" : pose;
        mediumKey = gapU > 0.55 ? nextEntry.scene.mediumKey : mediumKey;
      }

      blankie.update({
        x: screenX,
        y: screenY,
        scale: screenScale,
        rot: screenRot,
        pose: pose,
        mediumKey: mediumKey,
        timeSec: timeSec
      });

      // Audio scene crossfade, page-turn foley & ~10Hz localProgress dynamics sync
      if (sIdx !== lastSceneIndex) {
        var isFirstBoot = lastSceneIndex === -1;
        lastSceneIndex = sIdx;
        syncSwatchUI(sIdx);
        if (Audio && Audio.setScene) {
          Audio.setScene(sIdx, localP);
        }
        lastAudioSyncMs = nowMs;
        if (!isFirstBoot && Audio && Audio.playSFX) {
          Audio.playSFX("page-turn");
        }
      } else if (nowMs - lastAudioSyncMs >= AUDIO_SYNC_INTERVAL_MS) {
        lastAudioSyncMs = nowMs;
        if (Audio && Audio.setScene) {
          Audio.setScene(sIdx, localP);
        }
      }

      window.requestAnimationFrame(tick);
    }

    // Initial layout & resize observers
    measureLayout();
    syncStrollUI();
    syncSoundUI();

    window.addEventListener("resize", function () {
      measureLayout();
    });

    if (typeof ResizeObserver === "function") {
      var ro = new ResizeObserver(function () {
        measureLayout();
      });
      ro.observe(scroller);
      ro.observe(sheetsTrack);
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        measureLayout();
      });
    }

    let arcadePilot=true;
    btnMuteRead.click();startAutoStroll();
    window.arcadeStats=()=>({scene:activeSceneIndex,overallProgress,arcadePilot});
    window.arcadeTake=()=>{arcadePilot=false;stopAutoStroll();return true};
    window.arcadeReturn=()=>{arcadePilot=true;startAutoStroll();return true};
    window.addEventListener("lesson-ended",()=>{if(arcadePilot)startReplayStroll()});
    requestAnimationFrame(()=>requestAnimationFrame(()=>window.arcadeReady()));
    window.BlankieApp.Stage = {
      scrollToScene: scrollToSceneIndex,
      startAutoStroll: startAutoStroll,
      stopAutoStroll: stopAutoStroll,
      getState: function () {
        return {
          activeSceneIndex: activeSceneIndex,
          localProgress: activeLocalProgress,
          overallProgress: overallProgress,
          autoStrolling: isAutoStrolling,
          coverDismissed: coverDismissed
        };
      }
    };

    window.requestAnimationFrame(tick);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initStage);
  } else {
    initStage();
  }
})();
