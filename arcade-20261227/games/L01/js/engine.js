window.TurtleApp = window.TurtleApp || { scenes: [], audio: null, turtle: null, epilogueMap: null };

(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  var viewportEl = document.getElementById('sketchbook-viewport');
  var stripEl = document.getElementById('sketchbook-strip');
  var coverSheetEl = document.getElementById('sheet-cover');
  var panoramaEl = document.getElementById('scenes-panorama');
  var sheetsRowEl = document.getElementById('scenes-sheets-row');
  var seamsLayerEl = document.getElementById('paper-seams-layer');
  var turtleLayerEl = document.getElementById('turtle-actor-layer');
  var epilogueSheetEl = document.getElementById('sheet-epilogue');
  var epilogueCanvasEl = document.getElementById('epilogue-canvas');

  var noteEl = document.getElementById('observation-note');
  var noteTitleEl = document.getElementById('note-title');
  var noteBodyEl = document.getElementById('note-body');
  var btnCloseNote = document.getElementById('btn-close-note');

  var btnOpenBook = document.getElementById('btn-open-book');
  var bookmarkTabsEl = document.getElementById('bookmark-tabs');
  var btnAutoRoam = document.getElementById('btn-auto-roam');
  var labelAutoRoam = document.getElementById('label-auto-roam');
  var iconRoamPath = document.getElementById('icon-roam-path');
  var btnAudioToggle = document.getElementById('btn-audio-toggle');
  var labelAudioToggle = document.getElementById('label-audio-toggle');
  var iconSoundWaves = document.getElementById('icon-sound-waves');
  var iconSoundMute = document.getElementById('icon-sound-mute');

  var reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  var sceneRecords = [];
  var activePageIndex = -1; // -1: 封面, 0..4: 五景, 5: 封底地圖
  var activeSceneIndex = 0;
  var currentLocalT = 0.05;
  var turtleFacing = 1;
  var dirAccumX = 0;
  var lastWorldTurtleX = null;
  var smoothedMoveSpeed = 0;
  var lastStepAudioMs = 0;
  var audioInitialized = false;

  /* ---------- 快取版面量測資料（避免每幀讀取 DOM 造成強制同步排版） ---------- */
  var layout = {
    vw: 1280,
    vh: 720,
    stripWidth: 1280,
    maxScrollX: 0,
    coverCenter: 0,
    epilogueCenter: 0,
    panoLeft: 0,
    panoWidth: 0,
    panoHeight: 0,
    sceneCount: 0,
    sceneW: 0,
    bookmarkBarWidth: 0,
    bookmarkScrollMax: 0,
    bookmarkTabs: []
  };
  var bookmarkBarScrollX = 0;
  var pendingBookmarkRaf = 0;

  /* ---------- 64 位元浮點數次像素捲動與慣性物理狀態 ---------- */
  var currentScrollX = 0;
  var targetScrollX = 0;
  var lastRenderedScrollX = null;

  var autoRoamActive = false;
  var autoRoamTargetSpeed = 122;
  var roamVelocity = 0;

  var tweenActive = false;
  var tweenStartScroll = 0;
  var tweenTargetScroll = 0;
  var tweenStartTime = 0;
  var tweenDurationMs = 560;

  var heldKeyDir = 0; // -1: 左, 0: 無, 1: 右
  var keyHoldVelocity = 0;
  var keyMaxSpeedPxPerSec = 640;

  // 滑鼠抓握與觸控滑動慣性狀態
  var isPointerDown = false;
  var activeTouchId = null;
  var isDragging = false;
  var dragStartX = 0;
  var dragStartScroll = 0;
  var lastDragX = 0;
  var lastDragSampleMs = 0;
  var dragVelocityPxPerSec = 0;
  var momentumVelocity = 0;
  var suppressNextClick = false;
  var noteOpenedAtScroll = null;

  function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }

  function isReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function easeInOutCubic(t) {
    return t < 0.5
      ? 4 * t * t * t
      : 1 - Math.pow(-2 * t + 2, 3) * 0.5;
  }

  /* ---------- 套用 GPU 次像素合成層位移 ---------- */
  function applyStripTransform(force) {
    if (!stripEl) {
      return;
    }
    if (!force && lastRenderedScrollX !== null && Math.abs(currentScrollX - lastRenderedScrollX) < 0.004) {
      return;
    }
    lastRenderedScrollX = currentScrollX;
    stripEl.style.transform = 'translate3d(' + (-currentScrollX).toFixed(3) + 'px, 0, 0)';
  }

  /* ---------- 一次性量測並快取所有畫頁與書籤幾何尺寸 ---------- */
  function measureLayout() {
    var vw = viewportEl ? viewportEl.clientWidth : (window.innerWidth || 1280);
    var vh = viewportEl ? viewportEl.clientHeight : (window.innerHeight || 720);
    var stripW = stripEl
      ? Math.max(stripEl.offsetWidth || 0, stripEl.scrollWidth || 0)
      : vw;
    var maxScroll = Math.max(0, stripW - vw);

    var covCenter = coverSheetEl
      ? (coverSheetEl.offsetLeft + coverSheetEl.offsetWidth * 0.5)
      : vw * 0.5;
    var epVisible = epilogueSheetEl && epilogueSheetEl.style.display !== 'none';
    var epCenter = epVisible
      ? (epilogueSheetEl.offsetLeft + epilogueSheetEl.offsetWidth * 0.5)
      : stripW - vw * 0.5;

    var pLeft = panoramaEl ? panoramaEl.offsetLeft : 0;
    var pWidth = panoramaEl ? panoramaEl.offsetWidth : 0;
    var pHeight = panoramaEl ? panoramaEl.offsetHeight : 0;
    var sCount = sceneRecords.length;
    var sWidth = sCount > 0 ? (pWidth / sCount) : 0;

    for (var i = 0; i < sCount; i += 1) {
      var rec = sceneRecords[i];
      if (rec.sheetEl) {
        rec.sheetLeft = pLeft + rec.sheetEl.offsetLeft;
        rec.sheetWidth = rec.sheetEl.offsetWidth || sWidth;
      } else {
        rec.sheetLeft = pLeft + i * sWidth;
        rec.sheetWidth = sWidth;
      }
    }

    var tabItems = [];
    var bBarW = 0;
    var bScrollMax = 0;
    if (bookmarkTabsEl) {
      bBarW = bookmarkTabsEl.clientWidth || 0;
      bScrollMax = Math.max(0, (bookmarkTabsEl.scrollWidth || 0) - bBarW);
      bookmarkBarScrollX = bookmarkTabsEl.scrollLeft || 0;
      var tabNodes = bookmarkTabsEl.querySelectorAll('.bookmark-tab');
      for (var j = 0; j < tabNodes.length; j += 1) {
        var tNode = tabNodes[j];
        tabItems.push({
          el: tNode,
          pageIdx: parseInt(tNode.getAttribute('data-target-page'), 10),
          left: tNode.offsetLeft || 0,
          width: tNode.offsetWidth || 0
        });
      }
    }

    layout.vw = vw > 0 ? vw : 1280;
    layout.vh = vh > 0 ? vh : 720;
    layout.stripWidth = stripW;
    layout.maxScrollX = maxScroll;
    layout.coverCenter = covCenter;
    layout.epilogueCenter = epCenter;
    layout.panoLeft = pLeft;
    layout.panoWidth = pWidth;
    layout.panoHeight = pHeight;
    layout.sceneCount = sCount;
    layout.sceneW = sWidth;
    layout.bookmarkBarWidth = bBarW;
    layout.bookmarkScrollMax = bScrollMax;
    layout.bookmarkTabs = tabItems;

    targetScrollX = clamp(targetScrollX, 0, maxScroll);
    currentScrollX = clamp(currentScrollX, 0, maxScroll);
    applyStripTransform(true);
  }

  /* ---------- 吸收鍵盤 Tab 焦點或外部對 viewport.scrollLeft 產生的偏移 ---------- */
  function absorbNativeViewportScroll() {
    if (!viewportEl) {
      return;
    }
    var leaked = viewportEl.scrollLeft;
    if (leaked !== 0) {
      viewportEl.scrollLeft = 0;
      targetScrollX = clamp(targetScrollX + leaked, 0, layout.maxScrollX);
      currentScrollX = clamp(currentScrollX + leaked, 0, layout.maxScrollX);
      tweenActive = false;
      momentumVelocity = 0;
      applyStripTransform(true);
    }
  }

  /* ---------- 建立手作紙膠帶與黃銅迴紋針銜接細節 ---------- */
  function buildSeamFastenerMarkup(seamIdx) {
    if (seamIdx === 1) {
      return [
        '<svg class="seam-top-fastener" viewBox="0 0 64 76">',
        '  <g transform="rotate(-5, 32, 28)">',
        '    <path d="M12,6 L52,8 L50,52 L14,50 Z" fill="#7EA896" fill-opacity="0.68" stroke="#5B8271" stroke-width="0.8" stroke-dasharray="3 2" />',
        '    <path d="M16,18 H48 M16,30 H48 M16,42 H48" stroke="#F8F5EC" stroke-width="1.2" stroke-opacity="0.55" />',
        '  </g>',
        '</svg>',
        '<svg class="seam-bottom-fastener" viewBox="0 0 64 64">',
        '  <g transform="rotate(4, 32, 34)">',
        '    <path d="M14,14 L50,12 L52,54 L12,52 Z" fill="#D5BE97" fill-opacity="0.76" />',
        '  </g>',
        '</svg>'
      ].join('');
    }
    if (seamIdx === 2) {
      return [
        '<svg class="seam-top-fastener" viewBox="0 0 64 76">',
        '  <!-- 手繪黃銅迴紋針 -->',
        '  <path d="M27,8 V50 C27,58 39,58 39,50 V14 C39,8 22,8 22,16 V56 C22,65 43,65 43,55 V22" fill="none" stroke="#B68B40" stroke-width="2.6" stroke-linecap="round" />',
        '  <path d="M28,9 V49 C28,56 38,56 38,49 V15" fill="none" stroke="#F4DC9C" stroke-width="0.9" stroke-linecap="round" stroke-opacity="0.75" />',
        '</svg>',
        '<svg class="seam-bottom-fastener" viewBox="0 0 64 64">',
        '  <g transform="rotate(-3, 32, 34)">',
        '    <path d="M13,14 L51,16 L49,54 L15,52 Z" fill="#C8B496" fill-opacity="0.72" />',
        '  </g>',
        '</svg>'
      ].join('');
    }
    if (seamIdx === 3) {
      return [
        '<svg class="seam-top-fastener" viewBox="0 0 64 76">',
        '  <g transform="rotate(3.5, 32, 28)">',
        '    <path d="M13,7 L51,9 L49,53 L15,51 Z" fill="#D46A50" fill-opacity="0.62" />',
        '    <circle cx="25" cy="22" r="2.2" fill="#FFF8EB" fill-opacity="0.65" />',
        '    <circle cx="39" cy="30" r="2.2" fill="#FFF8EB" fill-opacity="0.65" />',
        '    <circle cx="27" cy="40" r="2.2" fill="#FFF8EB" fill-opacity="0.65" />',
        '</g>',
        '</svg>',
        '<svg class="seam-bottom-fastener" viewBox="0 0 64 64">',
        '  <g transform="rotate(-4, 32, 32)">',
        '    <path d="M14,12 L50,14 L48,54 L16,52 Z" fill="#82B1E0" fill-opacity="0.62" />',
        '  </g>',
        '</svg>'
      ].join('');
    }
    return [
      '<svg class="seam-top-fastener" viewBox="0 0 64 76">',
      '  <g transform="rotate(-4, 32, 28)">',
      '    <path d="M13,7 L51,9 L49,53 L15,51 Z" fill="#F0B849" fill-opacity="0.72" />',
      '    <path d="M16,18 L48,14 M16,30 L48,26 M16,42 L48,38" stroke="#FFF9E6" stroke-width="1.5" stroke-opacity="0.65" />',
      '  </g>',
      '</svg>',
      '<svg class="seam-bottom-fastener" viewBox="0 0 64 64">',
      '  <g transform="rotate(3, 32, 32)">',
      '    <path d="M14,12 L50,14 L48,54 L16,52 Z" fill="#E89D42" fill-opacity="0.68" />',
      '  </g>',
      '</svg>'
    ].join('');
  }

  /* ---------- 掛載五張手繪場景與封底地圖 ---------- */
  function mountScenesAndMap() {
    var rawScenes = (window.TurtleApp && Array.isArray(window.TurtleApp.scenes))
      ? window.TurtleApp.scenes
      : [];

    sheetsRowEl.innerHTML = '';
    seamsLayerEl.innerHTML = '';
    sceneRecords = [];

    var validScenes = [];
    for (var i = 0; i < rawScenes.length; i += 1) {
      if (rawScenes[i] && typeof rawScenes[i].renderSVG === 'function') {
        validScenes.push(rawScenes[i]);
      }
    }

    for (var idx = 0; idx < validScenes.length; idx += 1) {
      var scene = validScenes[idx];
      var sheetEl = document.createElement('section');
      sheetEl.className = 'scene-sheet';
      sheetEl.id = 'scene-sheet-' + idx;
      sheetEl.setAttribute('data-scene-index', String(idx));
      sheetEl.setAttribute('data-medium', scene.medium || 'watercolor');
      sheetEl.setAttribute('aria-label', (scene.place || scene.title || ('寫生畫頁 ' + (idx + 1))));
      sheetEl.style.backgroundColor = scene.paperBg || '#FBF9F2';
      sheetEl.style.setProperty('--scene-accent', scene.accentColor || '#4E8C7B');

      var canvasEl = document.createElement('div');
      canvasEl.className = 'sheet-canvas';

      var svgEl = document.createElementNS(SVG_NS, 'svg');
      svgEl.setAttribute('class', 'scene-svg');
      svgEl.setAttribute('viewBox', '0 0 1600 900');
      svgEl.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      svgEl.innerHTML = scene.renderSVG();

      setupSceneHotspots(svgEl, scene);

      // 將視差圖層轉換為外層無濾鏡的 GPU translate3d 合成群組，內層保留原始靜態 transform 與 filter
      var parallaxNodes = svgEl.querySelectorAll('[data-parallax]');
      var parallaxItems = [];
      for (var p = 0; p < parallaxNodes.length; p += 1) {
        var pNode = parallaxNodes[p];
        var factor = parseFloat(pNode.getAttribute('data-parallax'));
        if (!Number.isFinite(factor)) {
          continue;
        }

        var targetNode = pNode;
        var tagName = (pNode.tagName || '').toLowerCase();
        var origTransform = pNode.getAttribute('transform') || '';
        var origFilter = pNode.getAttribute('filter') || '';

        if (tagName === 'g') {
          if (origTransform || origFilter) {
            var staticInnerG = document.createElementNS(SVG_NS, 'g');
            if (origTransform) {
              staticInnerG.setAttribute('transform', origTransform);
              pNode.removeAttribute('transform');
            }
            if (origFilter) {
              staticInnerG.setAttribute('filter', origFilter);
              pNode.removeAttribute('filter');
            }
            while (pNode.firstChild) {
              staticInnerG.appendChild(pNode.firstChild);
            }
            pNode.appendChild(staticInnerG);
          }
        } else if (pNode.parentNode) {
          var outerWrapG = document.createElementNS(SVG_NS, 'g');
          outerWrapG.setAttribute('data-parallax', String(factor));
          pNode.removeAttribute('data-parallax');
          pNode.parentNode.insertBefore(outerWrapG, pNode);
          outerWrapG.appendChild(pNode);
          targetNode = outerWrapG;
        }

        targetNode.style.transformBox = 'view-box';
        targetNode.style.willChange = 'transform';
        targetNode.style.transform = 'translate3d(0px, 0, 0)';

        parallaxItems.push({
          el: targetNode,
          factor: factor,
          lastShiftX: 0
        });
      }

      canvasEl.appendChild(svgEl);
      sheetEl.appendChild(canvasEl);

      // 左上角手寫故事便箋
      if (scene.title || scene.story) {
        var cardEl = document.createElement('article');
        cardEl.className = 'scene-story-card';
        cardEl.innerHTML = [
          '<span class="story-card-tape" aria-hidden="true"></span>',
          '<div class="story-card-head">',
          '  <h2 class="story-card-title">' + escapeHtml(scene.title || scene.place) + '</h2>',
          '  <button type="button" class="btn-tuck-story" aria-expanded="true">收起題記</button>',
          '</div>',
          scene.place ? '<p class="story-card-place">' + escapeHtml(scene.place) + '</p>' : '',
          scene.story ? '<p class="story-card-text">' + escapeHtml(scene.story) + '</p>' : ''
        ].join('');

        var tuckBtn = cardEl.querySelector('.btn-tuck-story');
        if (tuckBtn) {
          (function (card, btn) {
            btn.addEventListener('click', function (ev) {
              ev.stopPropagation();
              var tucked = card.classList.toggle('is-tucked');
              btn.setAttribute('aria-expanded', tucked ? 'false' : 'true');
              btn.textContent = tucked ? '展開題記' : '收起題記';
              window.requestAnimationFrame(measureLayout);
            });
          })(cardEl, tuckBtn);
        }

        sheetEl.appendChild(cardEl);
      }

      sheetsRowEl.appendChild(sheetEl);

      // 同步書籤色帶顏色
      var tabBtn = bookmarkTabsEl
        ? bookmarkTabsEl.querySelector('[data-target-page="' + idx + '"]')
        : null;
      if (tabBtn && scene.accentColor) {
        tabBtn.style.setProperty('--tab-accent', scene.accentColor);
      }

      sceneRecords.push({
        index: idx,
        scene: scene,
        sheetEl: sheetEl,
        svgEl: svgEl,
        parallaxItems: parallaxItems,
        sheetLeft: 0,
        sheetWidth: 0
      });

      // 畫紙交界處加上手作紙膠帶或迴紋針
      if (idx > 0) {
        var seamEl = document.createElement('div');
        seamEl.className = 'seam-connector';
        seamEl.style.left = ((idx / validScenes.length) * 100).toFixed(4) + '%';
        seamEl.innerHTML = buildSeamFastenerMarkup(idx);
        seamsLayerEl.appendChild(seamEl);
      }
    }

    // 掛載封底色鉛筆台北漫遊足跡地圖
    var epilogue = window.TurtleApp ? window.TurtleApp.epilogueMap : null;
    if (epilogue && typeof epilogue.renderSVG === 'function' && epilogueCanvasEl) {
      epilogueCanvasEl.innerHTML = '';
      var epSvg = document.createElementNS(SVG_NS, 'svg');
      epSvg.setAttribute('class', 'epilogue-svg');
      epSvg.setAttribute('viewBox', '0 0 1200 900');
      epSvg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      epSvg.innerHTML = epilogue.renderSVG();
      epilogueCanvasEl.appendChild(epSvg);

      // 若地圖 SVG 內部未繪製標題文字，補上手寫風標題紙籤
      var existingText = (epSvg.textContent || '').replace(/\s+/g, '');
      if (epilogue.title && existingText.indexOf('漫遊足跡') === -1) {
        var bannerEl = document.createElement('div');
        bannerEl.className = 'epilogue-header-banner';
        bannerEl.innerHTML =
          '<h2 class="epilogue-header-title">' + escapeHtml(epilogue.title) + '</h2>' +
          (epilogue.subtitle
            ? '<p class="epilogue-header-sub">' + escapeHtml(epilogue.subtitle) + '</p>'
            : '');
        epilogueCanvasEl.appendChild(bannerEl);
      }

      bindEpilogueStamps(epSvg);
    } else if (epilogueSheetEl) {
      epilogueSheetEl.style.display = 'none';
    }
  }

  /* ---------- 綁定場景互動熱點與無障礙手繪微光圈 ---------- */
  function setupSceneHotspots(svgEl, scene) {
    var hotspots = Array.isArray(scene.hotspots) ? scene.hotspots : [];
    var hotspotMap = {};
    var hasArtistNode = {};
    var i;

    for (i = 0; i < hotspots.length; i += 1) {
      if (hotspots[i] && hotspots[i].id) {
        hotspotMap[hotspots[i].id] = hotspots[i];
      }
    }

    var existingNodes = svgEl.querySelectorAll('[data-hotspot]');
    for (i = 0; i < existingNodes.length; i += 1) {
      var existId = existingNodes[i].getAttribute('data-hotspot');
      if (existId) {
        hasArtistNode[existId] = true;
      }
    }

    var isDarkPaper = scene.medium === 'crayon';
    var ringStroke = isDarkPaper ? '#FFE599' : (scene.accentColor || '#4E8C7B');
    var ringFill = isDarkPaper ? 'rgba(255, 229, 153, 0.10)' : 'rgba(255, 252, 240, 0.24)';

    var beaconLayer = document.createElementNS(SVG_NS, 'g');
    beaconLayer.setAttribute('class', 'scene-hotspot-beacons');

    for (i = 0; i < hotspots.length; i += 1) {
      var hs = hotspots[i];
      if (!hs || !hs.id) {
        continue;
      }
      if (Number.isFinite(hs.x) && Number.isFinite(hs.y)) {
        var ringG = document.createElementNS(SVG_NS, 'g');
        if (hasArtistNode[hs.id]) {
          ringG.setAttribute('class', 'hotspot-beacon-ring');
          ringG.setAttribute('aria-hidden', 'true');
        } else {
          ringG.setAttribute('class', 'scene-hotspot hotspot-beacon-ring');
          ringG.setAttribute('data-hotspot', hs.id);
        }
        ringG.setAttribute('transform', 'translate(' + hs.x + ', ' + hs.y + ')');

        var outerCircle = document.createElementNS(SVG_NS, 'circle');
        outerCircle.setAttribute('cx', '0');
        outerCircle.setAttribute('cy', '0');
        outerCircle.setAttribute('r', '21');
        outerCircle.setAttribute('fill', ringFill);
        outerCircle.setAttribute('stroke', ringStroke);
        outerCircle.setAttribute('stroke-width', '2');
        outerCircle.setAttribute('stroke-dasharray', '5 4');

        var innerDot = document.createElementNS(SVG_NS, 'circle');
        innerDot.setAttribute('cx', '0');
        innerDot.setAttribute('cy', '0');
        innerDot.setAttribute('r', '3.5');
        innerDot.setAttribute('fill', ringStroke);
        innerDot.setAttribute('fill-opacity', '0.78');

        ringG.appendChild(outerCircle);
        ringG.appendChild(innerDot);
        beaconLayer.appendChild(ringG);
      }
    }

    svgEl.appendChild(beaconLayer);

    var clickableNodes = svgEl.querySelectorAll('[data-hotspot]');
    for (i = 0; i < clickableNodes.length; i += 1) {
      var el = clickableNodes[i];
      var hsId = el.getAttribute('data-hotspot');
      var hsData = hotspotMap[hsId];
      if (!hsData) {
        continue;
      }
      el.classList.add('scene-hotspot');
      if (!el.classList.contains('hotspot-beacon-ring') || !hasArtistNode[hsId]) {
        el.setAttribute('tabindex', '0');
        el.setAttribute('role', 'button');
        el.setAttribute('aria-label', hsData.label || '觀察筆記');
      }

      (function (targetEl, data, ownerScene) {
        targetEl.addEventListener('click', function (ev) {
          if (suppressNextClick) {
            return;
          }
          ev.stopPropagation();
          activateHotspot(targetEl, data, ownerScene);
        });

        targetEl.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            ev.stopPropagation();
            activateHotspot(targetEl, data, ownerScene);
          }
        });
      })(el, hsData, scene);
    }
  }

  function activateHotspot(targetEl, hsData, ownerScene) {
    if (autoRoamActive) {
      setAutoRoam(false, true);
    }

    var audio = window.TurtleApp ? window.TurtleApp.audio : null;
    if (audio && typeof audio.playSFX === 'function' && hsData.sfx) {
      try {
        audio.playSFX(hsData.sfx);
      } catch (err) {
        // 防呆：未解鎖音訊時不拋錯
      }
    }

    var anchorRect = targetEl.getBoundingClientRect();
    showObservationNote({
      label: hsData.label || '寫生觀察筆記',
      fact: hsData.fact || '',
      accentColor: ownerScene && ownerScene.accentColor ? ownerScene.accentColor : '#C84B31',
      anchorRect: anchorRect
    });
  }

  /* ---------- 綁定封底地圖紀念印章跳轉 ---------- */
  function bindEpilogueStamps(epSvg) {
    var stamps = epSvg.querySelectorAll('[data-goto-scene]');
    for (var i = 0; i < stamps.length; i += 1) {
      var stampEl = stamps[i];
      var targetAttr = stampEl.getAttribute('data-goto-scene');
      var sceneIdx = parseInt(targetAttr, 10);
      if (!Number.isFinite(sceneIdx)) {
        continue;
      }
      stampEl.setAttribute('tabindex', '0');
      stampEl.setAttribute('role', 'button');
      if (!stampEl.getAttribute('aria-label') && sceneRecords[sceneIdx]) {
        stampEl.setAttribute(
          'aria-label',
          '翻回' + (sceneRecords[sceneIdx].scene.place || sceneRecords[sceneIdx].scene.title || '畫頁')
        );
      }

      (function (idx) {
        stampEl.addEventListener('click', function (ev) {
          if (suppressNextClick) {
            return;
          }
          ev.stopPropagation();
          triggerStampGoto(idx);
        });

        stampEl.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            ev.stopPropagation();
            triggerStampGoto(idx);
          }
        });
      })(sceneIdx);
    }
  }

  function triggerStampGoto(sceneIdx) {
    hideObservationNote();
    if (autoRoamActive) {
      setAutoRoam(false, true);
    }
    var audio = window.TurtleApp ? window.TurtleApp.audio : null;
    if (audio && typeof audio.playSFX === 'function') {
      try {
        audio.playSFX('stamp');
      } catch (err) {
        // 忽略未解鎖音訊例外
      }
    }
    scrollToPage(sceneIdx);
  }

  /* ---------- 手寫觀察筆記便條顯示與定位（僅於點擊當下執行） ---------- */
  function showObservationNote(opts) {
    if (!noteEl || !opts) {
      return;
    }
    noteTitleEl.textContent = opts.label || '';
    noteBodyEl.textContent = opts.fact || '';
    noteEl.style.setProperty('--note-accent', opts.accentColor || '#C84B31');
    noteEl.hidden = false;
    noteOpenedAtScroll = currentScrollX;

    // 量測尺寸後將便條固定在點擊目標上方或下方，且保證不超出視窗邊界
    var noteW = noteEl.offsetWidth || 320;
    var noteH = noteEl.offsetHeight || 130;
    var vw = layout.vw;
    var vh = layout.vh;

    var anchorX = vw * 0.5;
    var anchorTop = vh * 0.42;
    var anchorBottom = vh * 0.52;

    if (opts.anchorRect && opts.anchorRect.width >= 0) {
      anchorX = opts.anchorRect.left + opts.anchorRect.width * 0.5;
      anchorTop = opts.anchorRect.top;
      anchorBottom = opts.anchorRect.bottom;
    }

    var left = clamp(anchorX - noteW * 0.5, 14, Math.max(14, vw - noteW - 14));
    var top = anchorTop - noteH - 16;
    if (top < 16) {
      top = Math.min(vh - noteH - 68, anchorBottom + 16);
    }
    top = clamp(top, 14, Math.max(14, vh - noteH - 64));

    noteEl.style.left = left.toFixed(1) + 'px';
    noteEl.style.top = top.toFixed(1) + 'px';
  }

  function hideObservationNote() {
    if (noteEl && !noteEl.hidden) {
      noteEl.hidden = true;
      noteOpenedAtScroll = null;
    }
  }

  /* ---------- 音訊控制與狀態同步 ---------- */
  function syncAudioButtonUI() {
    var audio = window.TurtleApp ? window.TurtleApp.audio : null;
    var isPlaying = false;
    if (audio && audioInitialized) {
      if (typeof audio.isMuted === 'function') {
        isPlaying = !audio.isMuted();
      } else {
        isPlaying = true;
      }
    }

    if (btnAudioToggle) {
      btnAudioToggle.setAttribute('aria-pressed', isPlaying ? 'true' : 'false');
    }
    if (labelAudioToggle) {
      labelAudioToggle.textContent = isPlaying ? '關閉聲音' : '開啟聲音';
    }
    if (iconSoundWaves && iconSoundMute) {
      iconSoundWaves.style.opacity = isPlaying ? '1' : '0.22';
      iconSoundMute.style.display = isPlaying ? 'none' : 'block';
    }
  }

  function unlockAndEnableAudio(pageIdx, localT, turnMedium) {
    var audio = window.TurtleApp ? window.TurtleApp.audio : null;
    if (!audio) {
      return;
    }
    try {
      var initResult = typeof audio.init === 'function' ? audio.init() : null;
      audioInitialized = true;

      var onReady = function () {
        try {
          if (typeof audio.setMuted === 'function') {
            audio.setMuted(false);
          }
          syncAudioButtonUI();
          if (typeof audio.setScene === 'function') {
            audio.setScene(pageIdx, localT || 0);
          }
          if (turnMedium && typeof audio.playPageTurn === 'function') {
            audio.playPageTurn(turnMedium);
          }
        } catch (innerErr) {
          syncAudioButtonUI();
        }
      };

      if (initResult && typeof initResult.then === 'function') {
        initResult.then(onReady).catch(function () {
          syncAudioButtonUI();
        });
      } else {
        onReady();
      }
    } catch (err) {
      syncAudioButtonUI();
    }
  }

  function handleAudioToggleClick() {
    var audio = window.TurtleApp ? window.TurtleApp.audio : null;
    if (!audio) {
      return;
    }
    if (!audioInitialized) {
      var med = sceneRecords[activeSceneIndex]
        ? sceneRecords[activeSceneIndex].scene.medium
        : 'watercolor';
      unlockAndEnableAudio(activePageIndex, currentLocalT, med);
      return;
    }

    try {
      var enabled = true;
      if (typeof audio.toggle === 'function') {
        enabled = Boolean(audio.toggle());
      } else if (typeof audio.isMuted === 'function' && typeof audio.setMuted === 'function') {
        var nextMuted = !audio.isMuted();
        audio.setMuted(nextMuted);
        enabled = !nextMuted;
      }
      syncAudioButtonUI();
      if (enabled && typeof audio.setScene === 'function') {
        audio.setScene(activePageIndex, currentLocalT);
      }
    } catch (err) {
      syncAudioButtonUI();
    }
  }

  /* ---------- 自動漫遊控制（具平滑加減速包絡） ---------- */
  function setAutoRoam(active, instantStop) {
    autoRoamActive = Boolean(active);
    if (autoRoamActive) {
      tweenActive = false;
      momentumVelocity = 0;
      targetScrollX = currentScrollX;
    } else if (instantStop) {
      roamVelocity = 0;
    }

    if (btnAutoRoam) {
      btnAutoRoam.setAttribute('aria-pressed', autoRoamActive ? 'true' : 'false');
    }
    if (labelAutoRoam) {
      labelAutoRoam.textContent = autoRoamActive ? '暫停漫遊' : '自動漫遊';
    }
    if (iconRoamPath) {
      iconRoamPath.setAttribute(
        'd',
        autoRoamActive
          ? 'M5,4 H8.5 V16 H5 Z M11.5,4 H15 V16 H11.5 Z'
          : 'M6,4 L16,10 L6,16 Z'
      );
    }
  }

  /* ---------- 書籤切換與快取座標定位 ---------- */
  function computeTargetScrollForPage(pageIdx) {
    var vw = layout.vw;
    var maxScroll = layout.maxScrollX;

    if (pageIdx === -1) {
      return clamp(layout.coverCenter - vw * 0.5, 0, maxScroll);
    }

    if (pageIdx === 5) {
      return clamp(layout.epilogueCenter - vw * 0.5, 0, maxScroll);
    }

    if (pageIdx >= 0 && pageIdx < sceneRecords.length) {
      var rec = sceneRecords[pageIdx];
      var sheetLeft = rec.sheetLeft;
      var sheetW = rec.sheetWidth || layout.sceneW;
      if (vw >= sheetW) {
        return clamp(sheetLeft - (vw - sheetW) * 0.5, 0, maxScroll);
      }
      return clamp(sheetLeft - 16, 0, maxScroll);
    }

    return 0;
  }

  function scrollToPage(pageIdx) {
    var target = computeTargetScrollForPage(pageIdx);
    startSmoothScrollTo(target);
  }

  function startSmoothScrollTo(targetLeft) {
    var clamped = clamp(targetLeft, 0, layout.maxScrollX);
    momentumVelocity = 0;
    roamVelocity = 0;

    if (isReducedMotion() || Math.abs(clamped - currentScrollX) < 1.5) {
      tweenActive = false;
      currentScrollX = clamped;
      targetScrollX = clamped;
      applyStripTransform(false);
      return;
    }

    tweenStartScroll = currentScrollX;
    tweenTargetScroll = clamped;
    targetScrollX = clamped;
    tweenStartTime = performance.now();
    var dist = Math.abs(tweenTargetScroll - tweenStartScroll);
    tweenDurationMs = clamp(420 + dist * 0.13, 420, 860);
    tweenActive = true;
  }

  function scrollToPosition(x, immediate) {
    if (immediate || isReducedMotion()) {
      tweenActive = false;
      momentumVelocity = 0;
      roamVelocity = 0;
      var clamped = clamp(x, 0, layout.maxScrollX);
      currentScrollX = clamped;
      targetScrollX = clamped;
      applyStripTransform(false);
    } else {
      startSmoothScrollTo(x);
    }
  }

  function updateActiveBookmarkUI(pageIdx) {
    var tabs = layout.bookmarkTabs;
    var matchedTab = null;
    for (var i = 0; i < tabs.length; i += 1) {
      var item = tabs[i];
      var isMatch = item.pageIdx === pageIdx;
      item.el.classList.toggle('is-active', isMatch);
      item.el.setAttribute('aria-selected', isMatch ? 'true' : 'false');
      if (isMatch) {
        matchedTab = item;
      }
    }

    // 窄視窗下使用快取座標排程更新書籤列橫向捲動，不在跨頁當下讀取版面觸發同步排版
    if (matchedTab && bookmarkTabsEl && layout.bookmarkScrollMax > 0) {
      var barW = layout.bookmarkBarWidth;
      var tabLeft = matchedTab.left;
      var tabRight = tabLeft + matchedTab.width;
      if (tabLeft < bookmarkBarScrollX + 12 || tabRight > bookmarkBarScrollX + barW - 12) {
        var nextBarScroll = clamp(tabLeft - 24, 0, layout.bookmarkScrollMax);
        if (pendingBookmarkRaf) {
          window.cancelAnimationFrame(pendingBookmarkRaf);
        }
        pendingBookmarkRaf = window.requestAnimationFrame(function () {
          pendingBookmarkRaf = 0;
          bookmarkBarScrollX = nextBarScroll;
          bookmarkTabsEl.scrollLeft = nextBarScroll;
        });
      }
    }
  }

  /* ---------- 連續取樣跨畫紙美娜路徑高度（確保紙張交界處斜率連續） ---------- */
  function sampleContinuousPathY(u) {
    var count = layout.sceneCount;
    if (count <= 0) {
      return 700;
    }
    var clampedU = clamp(u, 0, count - 0.00001);
    var idx = clamp(Math.floor(clampedU), 0, count - 1);
    var lt = clamp(clampedU - idx, 0, 1);
    var sc = sceneRecords[idx] ? sceneRecords[idx].scene : null;
    if (sc && typeof sc.turtlePathY === 'function') {
      var y = sc.turtlePathY(lt);
      if (Number.isFinite(y)) {
        return y;
      }
    }
    return 700;
  }

  /* ---------- 核心捲動與美娜路徑／視差／媒材即時同步（零版面讀取） ---------- */
  function evaluateSceneAndTurtle(timeSec, dt) {
    var sceneCount = layout.sceneCount;
    var sceneW = layout.sceneW;
    var panoHeight = layout.panoHeight;
    if (sceneCount === 0 || sceneW <= 0 || panoHeight <= 0) {
      return;
    }

    var scrollX = currentScrollX;
    var vw = layout.vw;
    var panoLeft = layout.panoLeft;
    var panoWidth = layout.panoWidth;

    // 若使用者明顯捲動畫面，自動收起浮動觀察便條
    if (noteOpenedAtScroll !== null && Math.abs(scrollX - noteOpenedAtScroll) > 95) {
      hideObservationNote();
    }

    // 計算美娜在畫卷全景座標中的浮點 X 位置
    var padX = sceneW * 0.048;
    var rawWorldX = scrollX + vw * 0.47;
    var clampedWorldX = clamp(rawWorldX, panoLeft + padX, panoLeft + panoWidth - padX);
    var panoLocalX = clampedWorldX - panoLeft;

    // 累積方向位移與幀率無關的速度平滑（在高更新率螢幕慢速滑動時依然靈敏轉向）
    if (lastWorldTurtleX === null) {
      lastWorldTurtleX = clampedWorldX;
    }
    var deltaX = clampedWorldX - lastWorldTurtleX;
    lastWorldTurtleX = clampedWorldX;

    if ((deltaX > 0 && dirAccumX < 0) || (deltaX < 0 && dirAccumX > 0)) {
      dirAccumX = 0;
    }
    dirAccumX = clamp(dirAccumX + deltaX, -14, 14);
    if (dirAccumX > 1.4) {
      turtleFacing = 1;
    } else if (dirAccumX < -1.4) {
      turtleFacing = -1;
    }

    var instantSpeed = dt > 0.0005 ? Math.abs(deltaX) / (dt * 260) : 0;
    var speedAlpha = 1 - Math.exp(-dt * 11.5);
    smoothedMoveSpeed += (instantSpeed - smoothedMoveSpeed) * speedAlpha;

    // 計算當前所處畫紙索引與單景進度 localT (0..1)
    var continuousU = clamp(panoLocalX / sceneW, 0, sceneCount - 0.00001);
    var sIdx = clamp(Math.floor(continuousU), 0, sceneCount - 1);
    var localT = clamp(continuousU - sIdx, 0, 1);

    var rec = sceneRecords[sIdx];
    var sceneObj = rec.scene;

    // 以跨景連續差分計算美娜 Y 座標與路徑斜率俯仰角
    var ySvg = sampleContinuousPathY(continuousU);
    var uPrev = Math.max(0, continuousU - 0.014);
    var uNext = Math.min(sceneCount - 0.00001, continuousU + 0.014);
    var pitchDeg = 0;
    if (uNext > uPrev) {
      var dy = sampleContinuousPathY(uNext) - sampleContinuousPathY(uPrev);
      var dx = (uNext - uPrev) * 1600;
      pitchDeg = clamp(Math.atan2(dy, dx) * (180 / Math.PI), -14, 14);
    }

    var pixelX = panoLocalX;
    var pixelY = (ySvg / 900) * panoHeight;
    var turtleScale = clamp(panoHeight / 700, 0.45, 1.25);

    var locomotion = 'swim';
    if (typeof sceneObj.turtleLocomotion === 'function') {
      locomotion = sceneObj.turtleLocomotion(localT) === 'walk' ? 'walk' : 'swim';
    } else if (sceneObj.turtleLocomotion === 'walk') {
      locomotion = 'walk';
    }

    // 判斷視窗目前主頁籤（封面 -1、五景 0..4、封底地圖 5）
    var viewCenter = scrollX + vw * 0.5;
    var nextPageIdx = sIdx;
    if (viewCenter < panoLeft - 8) {
      nextPageIdx = -1;
    } else if (viewCenter > panoLeft + panoWidth + 8) {
      nextPageIdx = 5;
    }

    activeSceneIndex = sIdx;
    currentLocalT = localT;

    // 切換畫紙媒材與觸發翻頁／配樂交叉淡化
    var turtleMod = window.TurtleApp ? window.TurtleApp.turtle : null;
    if (turtleMod && turtleMod.getMedium() !== sceneObj.medium) {
      turtleMod.setMedium(sceneObj.medium);
    }

    if (nextPageIdx !== activePageIndex) {
      var prevPageIdx = activePageIndex;
      activePageIndex = nextPageIdx;
      updateActiveBookmarkUI(activePageIndex);

      var audio = window.TurtleApp ? window.TurtleApp.audio : null;
      if (audio && audioInitialized) {
        try {
          if (typeof audio.setScene === 'function') {
            audio.setScene(activePageIndex, localT);
          }
          if (prevPageIdx !== null && typeof audio.playPageTurn === 'function') {
            var turnMed = activePageIndex >= 0 && activePageIndex < sceneCount
              ? sceneRecords[activePageIndex].scene.medium
              : (sceneObj.medium || 'watercolor');
            audio.playPageTurn(turnMed);
          }
        } catch (err) {
          // 防呆忽略音訊例外
        }
      }
    }

    // 美娜移動時以幀率無關門檻觸發輕柔划水或踏步音效
    if (smoothedMoveSpeed > 0.14 && audioInitialized) {
      var nowMs = performance.now();
      if (nowMs - lastStepAudioMs > 290) {
        lastStepAudioMs = nowMs;
        var stepAudio = window.TurtleApp ? window.TurtleApp.audio : null;
        if (stepAudio && typeof stepAudio.playStep === 'function') {
          try {
            stepAudio.playStep(locomotion);
          } catch (err) {
            // 忽略單次音效錯誤
          }
        }
      }
    }

    // 更新美娜位置與步態動畫
    if (turtleMod) {
      turtleMod.setTransform({
        x: pixelX,
        y: pixelY,
        pitchDeg: pitchDeg,
        facing: turtleFacing,
        scale: turtleScale
      });
      turtleMod.update(timeSec, dt, smoothedMoveSpeed, locomotion, isReducedMotion());
    }

    // 更新可見場景的 GPU 微視差位移與每幀動態 onTick
    var reduced = isReducedMotion();
    var viewLeft = scrollX - sceneW * 0.35;
    var viewRight = scrollX + vw + sceneW * 0.35;
    var denom = Math.max(vw, sceneW);

    for (var k = 0; k < sceneCount; k += 1) {
      var item = sceneRecords[k];
      var sLeft = panoLeft + k * sceneW;
      var sRight = sLeft + sceneW;
      if (sRight < viewLeft || sLeft > viewRight) {
        continue;
      }

      var sheetCenter = sLeft + sceneW * 0.5;
      var relOffset = clamp((viewCenter - sheetCenter) / denom, -1.2, 1.2);

      for (var m = 0; m < item.parallaxItems.length; m += 1) {
        var pItem = item.parallaxItems[m];
        var shiftX = reduced ? 0 : (relOffset * pItem.factor * 135);
        if (Math.abs(shiftX - pItem.lastShiftX) >= 0.02) {
          pItem.lastShiftX = shiftX;
          pItem.el.style.transform = 'translate3d(' + shiftX.toFixed(2) + 'px, 0, 0)';
        }
      }

      if (!reduced && typeof item.scene.onTick === 'function') {
        var sceneT = k < sIdx ? 1 : (k > sIdx ? 0 : localT);
        try {
          item.scene.onTick(item.svgEl, timeSec, sceneT);
        } catch (tickErr) {
          // 單景動畫防呆，避免中斷主迴圈
        }
      }
    }
  }

  /* ---------- 主動畫迴圈（次像素平滑阻尼與連續速度包絡） ---------- */
  var lastFrameMs = performance.now();

  function tickFrame(nowMs) {
    var dt = Math.min(Math.max((nowMs - lastFrameMs) * 0.001, 0.0005), 0.064);
    lastFrameMs = nowMs;
    var timeSec = nowMs * 0.001;
    var maxScroll = layout.maxScrollX;

    if (tweenActive) {
      var elapsed = nowMs - tweenStartTime;
      var p = clamp(elapsed / tweenDurationMs, 0, 1);
      var eased = easeInOutCubic(p);
      currentScrollX = tweenStartScroll + (tweenTargetScroll - tweenStartScroll) * eased;
      targetScrollX = currentScrollX;
      if (p >= 1) {
        currentScrollX = tweenTargetScroll;
        targetScrollX = tweenTargetScroll;
        tweenActive = false;
      }
    } else if (!isPointerDown) {
      // 1. 自動漫遊平滑加減速包絡（約 0.35s 平滑起停，跨畫紙交界絕對等速）
      if (autoRoamActive) {
        var remainToEnd = maxScroll - targetScrollX;
        var desiredRoamV = autoRoamTargetSpeed;
        if (remainToEnd < 96) {
          desiredRoamV *= clamp(remainToEnd / 96, 0.08, 1);
        }
        var roamRamp = isReducedMotion() ? 1 : (1 - Math.exp(-dt * 8.5));
        roamVelocity += (desiredRoamV - roamVelocity) * roamRamp;
        targetScrollX = clamp(targetScrollX + roamVelocity * dt, 0, maxScroll);
        if (maxScroll > 0 && maxScroll - currentScrollX < 0.45 && remainToEnd < 0.45) {
          currentScrollX = maxScroll;
          targetScrollX = maxScroll;
          window.dispatchEvent(new Event('lesson-ended'));
          roamVelocity = 0;
          setAutoRoam(false, true);
        }
      } else if (roamVelocity > 0.12) {
        roamVelocity *= isReducedMotion() ? 0 : Math.exp(-dt * 8.5);
        targetScrollX = clamp(targetScrollX + roamVelocity * dt, 0, maxScroll);
        if (roamVelocity <= 0.12) {
          roamVelocity = 0;
        }
      }

      // 2. 方向鍵長按平滑推進速度
      if (heldKeyDir !== 0) {
        var desiredKeyV = heldKeyDir * keyMaxSpeedPxPerSec;
        var keyRamp = isReducedMotion() ? 1 : (1 - Math.exp(-dt * 9.0));
        keyHoldVelocity += (desiredKeyV - keyHoldVelocity) * keyRamp;
        targetScrollX = clamp(targetScrollX + keyHoldVelocity * dt, 0, maxScroll);
      } else if (Math.abs(keyHoldVelocity) > 0.5) {
        keyHoldVelocity *= isReducedMotion() ? 0 : Math.exp(-dt * 11.0);
        targetScrollX = clamp(targetScrollX + keyHoldVelocity * dt, 0, maxScroll);
        if (Math.abs(keyHoldVelocity) <= 0.5) {
          keyHoldVelocity = 0;
        }
      }

      // 3. 拖曳／觸控放開後的平滑慣性滑行（保持放手瞬間速度連續）
      if (Math.abs(momentumVelocity) > 0.35) {
        var prevTarget = targetScrollX;
        targetScrollX = clamp(targetScrollX + momentumVelocity * dt, 0, maxScroll);
        currentScrollX = targetScrollX;
        if (Math.abs(targetScrollX - prevTarget) < 0.0001) {
          momentumVelocity = 0;
        } else {
          momentumVelocity *= Math.exp(-dt * 4.2);
          if (Math.abs(momentumVelocity) <= 0.35) {
            momentumVelocity = 0;
          }
        }
      }

      // 4. 時間無關指數阻尼追隨 targetScrollX（收斂至次像素精度 0.004px，全程零分段跳變）
      var diff = targetScrollX - currentScrollX;
      if (Math.abs(diff) > 0.00005) {
        if (
          isReducedMotion() ||
          (Math.abs(diff) < 0.004 && roamVelocity === 0 && keyHoldVelocity === 0 && heldKeyDir === 0)
        ) {
          currentScrollX = targetScrollX;
        } else {
          var dampAlpha = 1 - Math.exp(-dt * 10.5);
          currentScrollX = clamp(currentScrollX + diff * dampAlpha, 0, maxScroll);
        }
      }
    }

    applyStripTransform(false);
    evaluateSceneAndTurtle(timeSec, dt);
    window.requestAnimationFrame(tickFrame);
  }

  /* ---------- 共用指標與觸控拖曳處理 ---------- */
  function beginPointerGesture(clientX) {
    isPointerDown = true;
    isDragging = false;
    dragStartX = clientX;
    dragStartScroll = currentScrollX;
    lastDragX = clientX;
    lastDragSampleMs = performance.now();
    dragVelocityPxPerSec = 0;
    momentumVelocity = 0;
    tweenActive = false;
  }

  function movePointerGesture(clientX, ev) {
    if (!isPointerDown) {
      return;
    }
    var dx = clientX - dragStartX;
    if (!isDragging && Math.abs(dx) > 6) {
      isDragging = true;
      suppressNextClick = true;
      if (viewportEl) {
        viewportEl.classList.add('is-dragging');
      }
      if (autoRoamActive) {
        setAutoRoam(false, true);
      } else {
        roamVelocity = 0;
      }
    }

    if (isDragging) {
      if (ev && ev.cancelable) {
        ev.preventDefault();
      }
      var nowMs = performance.now();
      var dtSample = (nowMs - lastDragSampleMs) * 0.001;
      if (dtSample > 0.001) {
        var instVel = clamp((lastDragX - clientX) / dtSample, -2800, 2800);
        dragVelocityPxPerSec = dragVelocityPxPerSec * 0.42 + instVel * 0.58;
        lastDragX = clientX;
        lastDragSampleMs = nowMs;
      }

      var dragged = clamp(dragStartScroll - dx, 0, layout.maxScrollX);
      currentScrollX = dragged;
      targetScrollX = dragged;
      applyStripTransform(false);
    }
  }

  function endPointerGesture() {
    if (!isPointerDown) {
      return;
    }
    isPointerDown = false;
    activeTouchId = null;

    if (isDragging) {
      if (viewportEl) {
        viewportEl.classList.remove('is-dragging');
      }
      isDragging = false;
      var idleSinceMoveMs = performance.now() - lastDragSampleMs;
      if (!isReducedMotion() && idleSinceMoveMs < 95 && Math.abs(dragVelocityPxPerSec) > 42) {
        momentumVelocity = dragVelocityPxPerSec;
      }
      window.setTimeout(function () {
        suppressNextClick = false;
      }, 45);
    }
  }

  /* ---------- 綁定滑鼠滾輪、觸控板、拖曳、鍵盤與按鈕事件 ---------- */
  function bindInteractions() {
    if (btnOpenBook) {
      btnOpenBook.addEventListener('click', function () {
        hideObservationNote();
        var firstMed = sceneRecords[0] ? sceneRecords[0].scene.medium : 'watercolor';
        unlockAndEnableAudio(0, 0.1, firstMed);
        scrollToPage(0);
      });
    }

    if (bookmarkTabsEl) {
      bookmarkTabsEl.addEventListener('click', function (ev) {
        var tab = ev.target.closest('.bookmark-tab');
        if (!tab) {
          return;
        }
        hideObservationNote();
        if (autoRoamActive) {
          setAutoRoam(false, true);
        }
        var targetPage = parseInt(tab.getAttribute('data-target-page'), 10);
        if (Number.isFinite(targetPage)) {
          scrollToPage(targetPage);
        }
      });

      bookmarkTabsEl.addEventListener('scroll', function () {
        bookmarkBarScrollX = bookmarkTabsEl.scrollLeft;
      }, { passive: true });
    }

    if (btnAutoRoam) {
      btnAutoRoam.addEventListener('click', function () {
        hideObservationNote();
        if (!autoRoamActive && currentScrollX >= layout.maxScrollX - 12) {
          var restartScroll = computeTargetScrollForPage(0);
          currentScrollX = restartScroll;
          targetScrollX = restartScroll;
          roamVelocity = 0;
          applyStripTransform(true);
        }
        setAutoRoam(!autoRoamActive, false);
      });
    }

    if (btnAudioToggle) {
      btnAudioToggle.addEventListener('click', function () {
        handleAudioToggleClick();
      });
    }

    if (btnCloseNote) {
      btnCloseNote.addEventListener('click', function (ev) {
        ev.stopPropagation();
        hideObservationNote();
      });
    }

    // 點擊空白處關閉觀察筆記
    document.addEventListener('click', function (ev) {
      if (!noteEl || noteEl.hidden) {
        return;
      }
      if (noteEl.contains(ev.target)) {
        return;
      }
      hideObservationNote();
    });

    // 鍵盤左右方向鍵（支援單擊步進與長按連續平滑推進，不重置補間曲線）
    window.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        hideObservationNote();
        return;
      }
      if (ev.altKey || ev.ctrlKey || ev.metaKey) {
        return;
      }
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
        ev.preventDefault();
        var dir = ev.key === 'ArrowRight' ? 1 : -1;
        if (autoRoamActive) {
          setAutoRoam(false, true);
        } else {
          roamVelocity = 0;
        }
        tweenActive = false;
        momentumVelocity = 0;
        heldKeyDir = dir;

        if (!ev.repeat) {
          var singleTapStep = Math.max(130, layout.vw * 0.14) * dir;
          targetScrollX = clamp(targetScrollX + singleTapStep, 0, layout.maxScrollX);
          if (isReducedMotion()) {
            currentScrollX = targetScrollX;
            applyStripTransform(false);
          }
        }
      } else if (ev.key === 'Home') {
        ev.preventDefault();
        if (autoRoamActive) {
          setAutoRoam(false, true);
        }
        heldKeyDir = 0;
        keyHoldVelocity = 0;
        scrollToPage(-1);
      } else if (ev.key === 'End') {
        ev.preventDefault();
        if (autoRoamActive) {
          setAutoRoam(false, true);
        }
        heldKeyDir = 0;
        keyHoldVelocity = 0;
        scrollToPage(5);
      }
    });

    window.addEventListener('keyup', function (ev) {
      if (ev.key === 'ArrowRight' && heldKeyDir === 1) {
        heldKeyDir = 0;
      } else if (ev.key === 'ArrowLeft' && heldKeyDir === -1) {
        heldKeyDir = 0;
      }
    });

    window.addEventListener('blur', function () {
      heldKeyDir = 0;
      keyHoldVelocity = 0;
      if (isPointerDown) {
        endPointerGesture();
      }
    });

    if (viewportEl) {
      // 滑鼠垂直滾輪與觸控板水平／垂直雙指滑動統一平滑阻尼滑行
      viewportEl.addEventListener(
        'wheel',
        function (ev) {
          if (ev.ctrlKey) {
            return;
          }
          var dx = ev.deltaX || 0;
          var dy = ev.deltaY || 0;
          var delta = Math.abs(dx) >= Math.abs(dy) * 0.8 ? dx : dy;
          if (Math.abs(delta) < 0.01) {
            return;
          }

          ev.preventDefault();
          if (autoRoamActive) {
            setAutoRoam(false, true);
          } else {
            roamVelocity = 0;
          }
          tweenActive = false;
          momentumVelocity = 0;

          if (ev.deltaMode === 1) {
            delta *= 34;
          } else if (ev.deltaMode === 2) {
            delta *= layout.vw * 0.85;
          }

          targetScrollX = clamp(targetScrollX + delta, 0, layout.maxScrollX);
          if (isReducedMotion()) {
            currentScrollX = targetScrollX;
            applyStripTransform(false);
          }
        },
        { passive: false }
      );

      // 滑鼠抓握橫向拖曳畫冊（附放開慣性滑行）
      viewportEl.addEventListener('mousedown', function (ev) {
        if (ev.button !== 0) {
          return;
        }
        if (ev.target.closest('button, a, .scene-story-card')) {
          return;
        }
        beginPointerGesture(ev.clientX);
      });

      window.addEventListener('mousemove', function (ev) {
        if (!isPointerDown || activeTouchId !== null) {
          return;
        }
        movePointerGesture(ev.clientX, ev);
      });

      window.addEventListener('mouseup', function () {
        if (!isPointerDown || activeTouchId !== null) {
          return;
        }
        endPointerGesture();
      });

      // 觸控螢幕單指橫向滑動與放手慣性滑行（保留熱點與按鈕輕觸點擊）
      viewportEl.addEventListener(
        'touchstart',
        function (ev) {
          if (ev.touches.length !== 1) {
            return;
          }
          if (ev.target.closest('button, a')) {
            return;
          }
          var t = ev.touches[0];
          activeTouchId = t.identifier;
          beginPointerGesture(t.clientX);
        },
        { passive: true }
      );

      viewportEl.addEventListener(
        'touchmove',
        function (ev) {
          if (!isPointerDown || activeTouchId === null) {
            return;
          }
          var matchedTouch = null;
          for (var i = 0; i < ev.changedTouches.length; i += 1) {
            if (ev.changedTouches[i].identifier === activeTouchId) {
              matchedTouch = ev.changedTouches[i];
              break;
            }
          }
          if (matchedTouch) {
            movePointerGesture(matchedTouch.clientX, ev);
          }
        },
        { passive: false }
      );

      viewportEl.addEventListener('touchend', function () {
        if (activeTouchId !== null) {
          endPointerGesture();
        }
      }, { passive: true });

      viewportEl.addEventListener('touchcancel', function () {
        if (activeTouchId !== null) {
          dragVelocityPxPerSec = 0;
          endPointerGesture();
        }
      }, { passive: true });

      // 若鍵盤 Tab 聚焦或外部腳本改變了原生 scrollLeft，立即吸收進浮點狀態並歸零
      viewportEl.addEventListener('scroll', absorbNativeViewportScroll, { passive: true });
      viewportEl.addEventListener('focusin', function () {
        absorbNativeViewportScroll();
        window.requestAnimationFrame(absorbNativeViewportScroll);
      });
    }

    // 視窗或畫卷尺寸變更時更新快取量測
    if (typeof window.ResizeObserver === 'function') {
      var ro = new window.ResizeObserver(function () {
        measureLayout();
      });
      if (viewportEl) {
        ro.observe(viewportEl);
      }
      if (stripEl) {
        ro.observe(stripEl);
      }
    } else {
      window.addEventListener('resize', measureLayout);
    }
  }

  /* ---------- 啟動初始化 ---------- */
  function initApp() {
    mountScenesAndMap();

    var turtleMod = window.TurtleApp ? window.TurtleApp.turtle : null;
    if (turtleMod && turtleLayerEl) {
      turtleMod.mount(turtleLayerEl);
      if (sceneRecords[0] && sceneRecords[0].scene.medium) {
        turtleMod.setMedium(sceneRecords[0].scene.medium);
      }
      turtleMod.onTap(function (info) {
        var curAccent = sceneRecords[activeSceneIndex]
          ? sceneRecords[activeSceneIndex].scene.accentColor
          : '#4E8C7B';
        showObservationNote({
          label: info.label,
          fact: info.fact,
          accentColor: curAccent,
          anchorRect: info.rect
        });
      });
    }

    measureLayout();
    syncAudioButtonUI();
    bindInteractions();

    // 初始計算第一幀定位
    applyStripTransform(true);
    evaluateSceneAndTurtle(performance.now() * 0.001, 0.016);
    updateActiveBookmarkUI(activePageIndex);
    lastFrameMs = performance.now();
    window.requestAnimationFrame(tickFrame);
    let arcadePilot=true;
    scrollToPosition(computeTargetScrollForPage(0),true);
    setAutoRoam(true,true);
    window.arcadeStats=()=>({x:currentScrollX,page:activePageIndex,arcadePilot});
    window.arcadeTake=()=>{arcadePilot=false;setAutoRoam(false,true);return true};
    window.arcadeReturn=()=>{arcadePilot=true;setAutoRoam(true,true);return true};
    window.addEventListener('lesson-ended',()=>{if(arcadePilot){scrollToPosition(computeTargetScrollForPage(0),true);setAutoRoam(true,true)}});
    requestAnimationFrame(()=>requestAnimationFrame(()=>window.arcadeReady()));
  }

  window.TurtleApp.engine = {
    getScrollX: function () {
      return currentScrollX;
    },
    getTargetScrollX: function () {
      return targetScrollX;
    },
    getMaxScrollX: function () {
      return layout.maxScrollX;
    },
    getActivePageIndex: function () {
      return activePageIndex;
    },
    scrollTo: scrollToPosition,
    scrollToPage: scrollToPage,
    setAutoRoam: setAutoRoam,
    measureLayout: measureLayout
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})();
