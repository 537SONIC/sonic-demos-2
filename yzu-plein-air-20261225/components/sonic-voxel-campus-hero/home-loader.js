(() => {
  const hero = document.querySelector('#home.hero');
  const frame = document.querySelector('#sonic-voxel-hero-frame');
  const status = document.querySelector('#hero-mode-status');
  const try3DButton = document.querySelector('#hero-try-3d');
  if (!hero || !frame) return;

  const mobileQuery = window.matchMedia('(max-width: 860px)');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const localPreview = ['localhost', '127.0.0.1'].includes(window.location.hostname) || window.location.protocol === 'file:';
  const previewOverride = localPreview ? new URLSearchParams(window.location.search).get('hero') : null;
  let loadTimer = 0;
  let enabledByUser = false;
  let activeMode = '';

  function setStatus(message) {
    if (status) status.textContent = message;
  }

  function isPhoneLayout() {
    const uaMobile = navigator.userAgentData?.mobile === true || /Android.*Mobile|iPhone|iPod|Windows Phone/i.test(navigator.userAgent);
    return mobileQuery.matches || uaMobile;
  }

  function getWebGLStatus() {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2', { powerPreference: 'high-performance' }) || canvas.getContext('webgl');
      if (!gl) return { supported: false, software: false };
      const extension = gl.getExtension('WEBGL_debug_renderer_info');
      const renderer = extension ? String(gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) || '') : '';
      const software = /swiftshader|llvmpipe|software rasterizer/i.test(renderer);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return { supported: true, software };
    } catch {
      return { supported: false, software: false };
    }
  }

  // 2026-10-18：3D 是首頁預設畫面。減少動態偏好不再改用照片（3D 內會改為靜止）；
  // 只有在明確跑不動（無 WebGL、軟體繪圖、極弱裝置、省流量或極慢網路）或 3D 降畫質後仍回報效能不足時才改用照片。
  function insufficientHardwareReason() {
    if (navigator.connection?.saveData) return '裝置已開啟數據節省模式';
    if (/^(slow-2g|2g)$/.test(navigator.connection?.effectiveType || '')) return '目前網路連線速度較慢';
    if (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory < 2) return '可用裝置記憶體低於 2 GB';
    if (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency < 2) return '處理器可用核心數不足';
    const webgl = getWebGLStatus();
    if (!webgl.supported) return '瀏覽器無法使用 WebGL';
    if (webgl.software) return '瀏覽器目前使用軟體繪圖';
    return '';
  }

  function stop3DFrame() {
    window.clearTimeout(loadTimer);
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    if (frame.hasAttribute('src')) frame.removeAttribute('src');
  }

  function applyMode(mode, reason = '') {
    activeMode = mode;
    hero.dataset.heroMode = mode;
    hero.dataset.heroReason = reason;
    if (try3DButton) {
      const isLoading = mode === 'loading';
      try3DButton.disabled = isLoading;
      try3DButton.toggleAttribute('aria-busy', isLoading);
    }
    if (mode === '3d') {
      frame.tabIndex = 0;
      frame.removeAttribute('aria-hidden');
      setStatus('已啟用互動式 3D 校園首頁。');
      return;
    }
    if (mode !== 'loading') stop3DFrame();
    setStatus(mode === 'mobile' ? '手機版使用純文字首屏。' : `已使用圖片首屏${reason ? `：${reason}` : '。'}`);
  }

  function start3D(reason = '正在載入 3D 校園') {
    if (activeMode === 'loading' || activeMode === '3d') return;
    applyMode('loading', reason);
    frame.setAttribute('src', frame.dataset.src);
    loadTimer = window.setTimeout(() => applyMode('image', '3D 場景載入逾時'), 20000);
  }

  function evaluateHeroMode() {
    if (isPhoneLayout()) {
      applyMode('mobile', '手機版維持無圖首屏');
      return;
    }
    if (previewOverride === 'image') {
      applyMode('image', '本機預覽指定圖片模式');
      return;
    }
    const reason = previewOverride === '3d' ? '' : insufficientHardwareReason();
    if (reason) {
      applyMode('image', reason);
      return;
    }
    start3D();
  }

  window.addEventListener('message', (event) => {
    if (event.source !== frame.contentWindow || !event.data || event.data.source !== 'sonic-voxel-campus') return;
    if (event.data.type === 'ready') {
      window.clearTimeout(loadTimer);
      applyMode('3d');
    }
    if (event.data.type === 'performance' && event.data.low && !enabledByUser && previewOverride !== '3d') {
      applyMode('image', `目前約 ${Math.round(event.data.fps)} FPS`);
    }
    if (event.data.type === 'failure') {
      applyMode('image', event.data.reason || '3D 場景無法使用');
    }
  });

  frame.addEventListener('error', () => applyMode('image', '3D 場景載入失敗'));
  try3DButton?.addEventListener('click', () => { enabledByUser=true; start3D('使用者手動切換至 3D 校園'); });
  mobileQuery.addEventListener?.('change', evaluateHeroMode);
  reducedMotionQuery.addEventListener?.('change', evaluateHeroMode);
  window.addEventListener('pageshow', evaluateHeroMode);
  evaluateHeroMode();

  window.__SONIC_HERO_MODE__ = {
    get mode() { return hero.dataset.heroMode || ''; },
    reevaluate: evaluateHeroMode,
  };
})();
