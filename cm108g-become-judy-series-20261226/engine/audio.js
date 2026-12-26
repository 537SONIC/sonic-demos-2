// CM108G Series Audio Engine
// Manages per-beat studio voiceover (assets/audio/manifest.json), 300-3400 Hz
// speech-band lip-sync energy, CC0 BGM crossfade + ducking, CC0 SFX, 3-way
// sound mode, and optional browser Web Speech preview.

const SILENT_WAV =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

const BGM_BASE_VOL = 0.24;
const BGM_DUCK_FACTOR = 0.28;
const SFX_BASE_VOL = 0.42;
const VOICE_BASE_VOL = 1.0;

const VALID_BGM = new Set(['warm-classroom', 'reflection', 'tech-focus']);
const VALID_SFX = new Set([
  'soft-click',
  'soft-pop',
  'question-rise',
  'positive-chime',
  'soft-impact',
  'clean-whoosh',
  'marker-scratch',
  'digital-glitch',
]);

export const SOUND_MODES = ['all', 'bgmsfx', 'muted'];

function cleanSpeechText(raw) {
  return String(raw || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export class AudioEngine {
  constructor({ base = './' } = {}) {
    this.base = base.endsWith('/') ? base : `${base}/`;
    const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
    this.voiceParamEnabled = params ? params.get('voice') !== '0' : true;
    this.musicParamEnabled = params ? params.get('music') !== '0' : true;

    this.manifest = null;
    this.manifestLoaded = false;

    this.soundMode = 'all'; // 'all' | 'bgmsfx' | 'muted'
    this.playbackRate = 1.0;
    this.webSpeechEnabled = false;

    // Web Audio graph
    this.ctx = null;
    this.masterGain = null;
    this.bgmMasterGain = null;
    this.bgmDuckGain = null;
    this.sfxGain = null;
    this.voiceGain = null;
    this.analyser = null;
    this._analyserBuf = null;
    this._mediaSourceConnected = false;

    // Single shared voice element (unlocked via SILENT_WAV for iOS Safari)
    this.voiceEl = typeof Audio !== 'undefined' ? new Audio() : null;
    if (this.voiceEl) {
      this.voiceEl.preload = 'auto';
      this.voiceEl.playsInline = true;
      this.voiceEl.crossOrigin = 'anonymous';
      this._applyPreservePitch(this.voiceEl);
    }

    this._voiceToken = 0;
    this._curVoiceKey = null;
    this._curVoiceDur = 0;
    this._voicePlaying = false;
    this._voiceEnded = false;
    this._voiceOnEnd = null;
    this._webSpeechSpeaking = false;
    this._ducked = false;

    // BGM state & buffer cache
    this._bgmCache = new Map();
    this._bgmFetching = new Map();
    this._bgmCurrentName = 'none';
    this._bgmCurrentNode = null;
    this._bgmCurrentGain = null;
    this._bgmPaused = false;
    this._bgmToken = 0;

    // SFX buffer cache
    this._sfxCache = new Map();
    this._sfxFetching = new Map();

    // Listeners for UI badges
    this._listeners = new Set();

    this._bindVoiceEvents();
  }

  _applyPreservePitch(el) {
    if (!el) return;
    try {
      if ('preservesPitch' in el) el.preservesPitch = true;
      if ('mozPreservesPitch' in el) el.mozPreservesPitch = true;
      if ('webkitPreservesPitch' in el) el.webkitPreservesPitch = true;
    } catch (_) {}
  }

  onChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  _emit() {
    for (const fn of this._listeners) {
      try {
        fn(this.getStatus());
      } catch (_) {}
    }
  }

  getStatus() {
    return {
      soundMode: this.soundMode,
      manifestLoaded: this.manifestLoaded,
      webSpeechEnabled: this.webSpeechEnabled,
      voicePlaying: this._voicePlaying || this._webSpeechSpeaking,
      bgm: this._bgmCurrentName,
      playbackRate: this.playbackRate,
    };
  }

  _bindVoiceEvents() {
    const a = this.voiceEl;
    if (!a) return;
    a.addEventListener('ended', () => {
      if (!this._curVoiceKey) return;
      this._voicePlaying = false;
      this._voiceEnded = true;
      this.duck(false);
      const cb = this._voiceOnEnd;
      this._voiceOnEnd = null;
      this._emit();
      if (cb) cb(false);
    });
    a.addEventListener('error', () => {
      if (!this._curVoiceKey) return;
      this._voicePlaying = false;
      this._voiceEnded = true;
      this.duck(false);
      const cb = this._voiceOnEnd;
      this._voiceOnEnd = null;
      this._emit();
      if (cb) cb(true);
    });
  }

  // Load assets/audio/manifest.json gracefully without throwing errors when absent
  async init() {
    if (!this.voiceParamEnabled) {
      this.manifest = { clips: {} };
      this.manifestLoaded = false;
      return false;
    }
    try {
      const r = await fetch(`${this.base}assets/audio/manifest.json`, { cache: 'no-cache' });
      if (!r.ok) {
        this.manifest = { clips: {} };
        this.manifestLoaded = false;
        this._emit();
        return false;
      }
      const data = await r.json();
      this.manifest = data && typeof data === 'object' ? data : { clips: {} };
      const clips = this._clipsObj();
      this.manifestLoaded = Object.keys(clips).length > 0;
      this._emit();
      return this.manifestLoaded;
    } catch (_) {
      this.manifest = { clips: {} };
      this.manifestLoaded = false;
      this._emit();
      return false;
    }
  }

  _clipsObj() {
    if (!this.manifest) return {};
    return this.manifest.clips && typeof this.manifest.clips === 'object'
      ? this.manifest.clips
      : this.manifest;
  }

  _clipEntry(epId, beatId) {
    if (!this.voiceParamEnabled || !this.manifest) return null;
    const clips = this._clipsObj();
    const k1 = `${epId}/${beatId}`;
    if (clips[k1] != null) return clips[k1];
    if (clips[beatId] != null) return clips[beatId];
    return null;
  }

  hasVoice(epId, beatId) {
    return this._clipEntry(epId, beatId) !== null;
  }

  hasStudioVoiceForEpisode(epId, beats = []) {
    if (!this.manifestLoaded) return false;
    if (beats && beats.length) {
      return beats.some((b) => this.hasVoice(epId, b.id));
    }
    const clips = this._clipsObj();
    return Object.keys(clips).some((k) => k.startsWith(`${epId}/`));
  }

  getVoiceDuration(epId, beatId) {
    const entry = this._clipEntry(epId, beatId);
    if (entry == null) return 0;
    if (typeof entry === 'number') return Number.isFinite(entry) ? entry : 0;
    const d = entry.d ?? entry.duration ?? entry.sec ?? 0;
    return Number.isFinite(+d) ? +d : 0;
  }

  _clipUrl(epId, beatId) {
    const entry = this._clipEntry(epId, beatId);
    if (entry && typeof entry === 'object' && typeof entry.file === 'string') {
      return entry.file.startsWith('http') || entry.file.startsWith('/')
        ? entry.file
        : `${this.base}assets/audio/${entry.file.replace(/^\.?\//, '')}`;
    }
    return `${this.base}assets/audio/${epId}/${beatId}.mp3`;
  }

  _ensureContext() {
    if (typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!this.ctx) {
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.soundMode === 'muted' ? 0.0001 : 1.0;
      this.masterGain.connect(this.ctx.destination);

      this.bgmMasterGain = this.ctx.createGain();
      this.bgmMasterGain.gain.value = BGM_BASE_VOL;

      this.bgmDuckGain = this.ctx.createGain();
      this.bgmDuckGain.gain.value = 1.0;

      this.bgmMasterGain.connect(this.bgmDuckGain);
      this.bgmDuckGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = SFX_BASE_VOL;
      this.sfxGain.connect(this.masterGain);

      this.voiceGain = this.ctx.createGain();
      this.voiceGain.gain.value = this.soundMode === 'all' ? VOICE_BASE_VOL : 0.0001;
      this.voiceGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      try {
        this.ctx.resume().catch(() => {});
      } catch (_) {}
    }
    this._connectVoiceAnalyser();
    return this.ctx;
  }

  _connectVoiceAnalyser() {
    if (!this.ctx || !this.voiceEl || this._mediaSourceConnected) return;
    try {
      const src = this.ctx.createMediaElementSource(this.voiceEl);
      // Dry path to output
      src.connect(this.voiceGain);

      // Speech-band tap (300-3400 Hz) for accurate lip-sync energy
      const bandpass = this.ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 1200; // geometric center ~1010 Hz, covers 300-3400 Hz cleanly
      bandpass.Q.value = 0.65;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.62;
      this._analyserBuf = new Uint8Array(this.analyser.fftSize);

      src.connect(bandpass);
      bandpass.connect(this.analyser);
      this._mediaSourceConnected = true;
    } catch (_) {
      // Fallback: let HTMLAudioElement play directly without Web Audio analyser
      this._mediaSourceConnected = false;
    }
  }

  // Must be called inside a user gesture to unlock AudioContext & iOS HTMLAudioElement
  unlock() {
    this._ensureContext();
    if (this.voiceEl && this.voiceParamEnabled) {
      try {
        if (!this.voiceEl.src || this.voiceEl.src === location.href) {
          this.voiceEl.src = SILENT_WAV;
          const p = this.voiceEl.play();
          if (p && p.catch) p.catch(() => {});
        }
      } catch (_) {}
    }
  }

  setPlaybackRate(rate) {
    const r = Math.max(0.5, Math.min(2.5, Number(rate) || 1.0));
    this.playbackRate = r;
    if (this.voiceEl) {
      this._applyPreservePitch(this.voiceEl);
      try {
        this.voiceEl.playbackRate = r;
      } catch (_) {}
    }
    this._emit();
  }

  setSoundMode(mode) {
    if (!SOUND_MODES.includes(mode)) return;
    this.soundMode = mode;
    if (this.ctx && this.masterGain && this.voiceGain) {
      const now = this.ctx.currentTime;
      const mTarget = mode === 'muted' ? 0.0001 : 1.0;
      const vTarget = mode === 'all' ? VOICE_BASE_VOL : 0.0001;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(mTarget, now + 0.18);

      this.voiceGain.gain.cancelScheduledValues(now);
      this.voiceGain.gain.setValueAtTime(Math.max(0.0001, this.voiceGain.gain.value), now);
      this.voiceGain.gain.exponentialRampToValueAtTime(vTarget, now + 0.14);
    }
    if (this.voiceEl) {
      this.voiceEl.muted = mode !== 'all';
    }
    if (mode !== 'all') {
      this.stopVoice();
    }
    this._emit();
  }

  cycleSoundMode() {
    const idx = SOUND_MODES.indexOf(this.soundMode);
    const next = SOUND_MODES[(idx + 1) % SOUND_MODES.length];
    this.setSoundMode(next);
    return next;
  }

  setWebSpeechEnabled(on) {
    this.webSpeechEnabled = !!on;
    if (!this.webSpeechEnabled) {
      this._stopWebSpeech();
    }
    this._emit();
  }

  get canPlayVoice() {
    return this.soundMode === 'all' && this.voiceParamEnabled;
  }

  get canPlayBgmSfx() {
    return this.soundMode !== 'muted';
  }

  // Play studio voiceover clip (or optional Web Speech fallback when toggled by user)
  playVoice(epId, beatId, { offsetSec = 0, rate = null, text = '', onEnd = null } = {}) {
    this.stopVoice();
    if (!this.canPlayVoice) return false;
    if (rate != null) this.setPlaybackRate(rate);

    if (this.voiceEl && this.hasVoice(epId, beatId)) {
      this._ensureContext();
      const key = `${epId}/${beatId}`;
      const tok = ++this._voiceToken;
      this._curVoiceKey = key;
      this._curVoiceDur = this.getVoiceDuration(epId, beatId);
      this._voicePlaying = true;
      this._voiceEnded = false;
      this._voiceOnEnd = onEnd || null;
      this.duck(true);

      const url = this._clipUrl(epId, beatId);
      if (this.voiceEl.src !== new URL(url, location.href).href) {
        this.voiceEl.src = url;
      }
      this.voiceEl.muted = false;
      this._applyPreservePitch(this.voiceEl);
      this.voiceEl.playbackRate = this.playbackRate;

      const seekTo = Math.max(0, Number(offsetSec) || 0);
      const startPlay = () => {
        if (tok !== this._voiceToken) return;
        if (seekTo > 0.04) {
          try {
            if (!Number.isFinite(this.voiceEl.duration) || seekTo < this.voiceEl.duration - 0.05) {
              this.voiceEl.currentTime = seekTo;
            }
          } catch (_) {}
        } else {
          try {
            this.voiceEl.currentTime = 0;
          } catch (_) {}
        }
        const p = this.voiceEl.play();
        if (p && p.catch) {
          p.catch(() => {
            if (tok !== this._voiceToken) return;
            this._voicePlaying = false;
            this._voiceEnded = true;
            this.duck(false);
            const cb = this._voiceOnEnd;
            this._voiceOnEnd = null;
            this._emit();
            if (cb) cb(true);
          });
        }
      };

      if (seekTo > 0.04 && this.voiceEl.readyState < 1) {
        const onMeta = () => {
          this.voiceEl.removeEventListener('loadedmetadata', onMeta);
          startPlay();
        };
        this.voiceEl.addEventListener('loadedmetadata', onMeta);
      } else {
        startPlay();
      }
      this._emit();
      return true;
    }

    // Optional user-toggled browser Web Speech preview when studio clip isn't loaded
    if (this.webSpeechEnabled && text && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const cleaned = cleanSpeechText(text);
      if (cleaned) {
        this._speakWebSpeech(cleaned, onEnd);
        return true;
      }
    }
    return false;
  }

  _speakWebSpeech(text, onEnd) {
    this._stopWebSpeech();
    try {
      const utt = new SpeechSynthesisUtterance(text);
      utt.lang = 'en-US';
      utt.rate = Math.max(0.75, Math.min(1.8, this.playbackRate * 1.05));
      utt.pitch = 1.02;
      const voices = window.speechSynthesis.getVoices?.() || [];
      const preferred =
        voices.find((v) => /^en[-_]US/i.test(v.lang) && /natural|google|samantha|alex/i.test(v.name)) ||
        voices.find((v) => /^en[-_]US/i.test(v.lang)) ||
        voices.find((v) => /^en/i.test(v.lang));
      if (preferred) utt.voice = preferred;
      this._webSpeechSpeaking = true;
      this.duck(true);
      utt.onend = () => {
        this._webSpeechSpeaking = false;
        this.duck(false);
        this._emit();
        if (onEnd) onEnd(false);
      };
      utt.onerror = () => {
        this._webSpeechSpeaking = false;
        this.duck(false);
        this._emit();
        if (onEnd) onEnd(true);
      };
      window.speechSynthesis.speak(utt);
      this._emit();
    } catch (_) {
      this._webSpeechSpeaking = false;
    }
  }

  _stopWebSpeech() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
    if (this._webSpeechSpeaking) {
      this._webSpeechSpeaking = false;
      this.duck(false);
    }
  }

  pauseVoice() {
    if (this.voiceEl && this._voicePlaying) {
      try {
        this.voiceEl.pause();
      } catch (_) {}
      this._voicePlaying = false;
      this.duck(false);
      this._emit();
    }
    this._stopWebSpeech();
  }

  resumeVoice() {
    if (!this.canPlayVoice) return false;
    if (this.voiceEl && this._curVoiceKey && !this._voiceEnded) {
      this._ensureContext();
      this.voiceEl.playbackRate = this.playbackRate;
      this._voicePlaying = true;
      this.duck(true);
      const p = this.voiceEl.play();
      if (p && p.catch) p.catch(() => {});
      this._emit();
      return true;
    }
    return false;
  }

  stopVoice() {
    this._voiceToken++;
    this._voiceOnEnd = null;
    this._curVoiceKey = null;
    this._voicePlaying = false;
    this._voiceEnded = false;
    if (this.voiceEl) {
      try {
        this.voiceEl.pause();
      } catch (_) {}
    }
    this._stopWebSpeech();
    this.duck(false);
  }

  voiceProgress() {
    const a = this.voiceEl;
    const dur = a && Number.isFinite(a.duration) && a.duration > 0 ? a.duration : this._curVoiceDur;
    const cur = a ? a.currentTime : 0;
    const frac = dur > 0 ? Math.max(0, Math.min(1, cur / dur)) : 0;
    return {
      cur,
      dur,
      frac,
      playing: this._voicePlaying || this._webSpeechSpeaking,
      ended: this._voiceEnded,
      studioActive: !!this._curVoiceKey && this._voicePlaying,
    };
  }

  // Returns live 300-3400 Hz speech energy in [0, 1] for puppet lip-sync
  getSpeechEnergy(nowSec = 0) {
    if (this._voicePlaying && this.analyser && this._analyserBuf && this._mediaSourceConnected) {
      this.analyser.getByteTimeDomainData(this._analyserBuf);
      let sumSq = 0;
      for (let i = 0; i < this._analyserBuf.length; i++) {
        const v = (this._analyserBuf[i] - 128) / 128;
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / this._analyserBuf.length);
      // Scale conversational speech RMS (~0.02..0.18) smoothly into [0..1]
      const norm = Math.max(0, Math.min(1, (rms - 0.012) * 7.2));
      return norm;
    }
    if (this._voicePlaying || this._webSpeechSpeaking) {
      // Smooth procedural fallback envelope when analyser isn't connected
      const s =
        0.48 +
        0.26 * Math.sin(nowSec * 14.5) +
        0.16 * Math.sin(nowSec * 23.2 + 1.3) +
        0.1 * Math.sin(nowSec * 7.1 + 0.5);
      return Math.max(0.08, Math.min(0.95, s));
    }
    return 0;
  }

  // Smoothly duck CC0 BGM to 28% during speech, ramp back in 0.6s
  duck(on) {
    this._ducked = !!on;
    if (!this.ctx || !this.bgmDuckGain) return;
    const now = this.ctx.currentTime;
    const target = this._ducked ? BGM_DUCK_FACTOR : 1.0;
    const dur = this._ducked ? 0.2 : 0.6;
    const g = this.bgmDuckGain.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(Math.max(0.0001, g.value), now);
    g.exponentialRampToValueAtTime(target, now + dur);
  }

  async _loadAudioBuffer(url, cache, fetching) {
    if (cache.has(url)) return cache.get(url);
    if (fetching.has(url)) return fetching.get(url);
    const p = (async () => {
      try {
        const ctx = this._ensureContext();
        if (!ctx) return null;
        const r = await fetch(url);
        if (!r.ok) return null;
        const arr = await r.arrayBuffer();
        const buf = await ctx.decodeAudioData(arr);
        cache.set(url, buf);
        return buf;
      } catch (_) {
        return null;
      } finally {
        fetching.delete(url);
      }
    })();
    fetching.set(url, p);
    return p;
  }

  // Play or crossfade CC0 BGM ('warm-classroom' | 'reflection' | 'tech-focus' | 'none')
  async setBgm(name, { fadeSec = 1.1 } = {}) {
    const clean = !name || name === 'none' || !VALID_BGM.has(name) ? 'none' : name;
    if (clean === this._bgmCurrentName && (clean === 'none' || this._bgmCurrentNode)) return;
    const tok = ++this._bgmToken;
    this._bgmCurrentName = clean;

    const fadeOutOld = () => {
      if (!this._bgmCurrentNode || !this._bgmCurrentGain || !this.ctx) return;
      const oldNode = this._bgmCurrentNode;
      const oldGain = this._bgmCurrentGain;
      this._bgmCurrentNode = null;
      this._bgmCurrentGain = null;
      try {
        const now = this.ctx.currentTime;
        oldGain.gain.cancelScheduledValues(now);
        oldGain.gain.setValueAtTime(Math.max(0.0001, oldGain.gain.value), now);
        oldGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
        setTimeout(() => {
          try {
            oldNode.stop();
            oldNode.disconnect();
            oldGain.disconnect();
          } catch (_) {}
        }, Math.round((fadeSec + 0.1) * 1000));
      } catch (_) {}
    };

    if (clean === 'none' || !this.musicParamEnabled) {
      fadeOutOld();
      this._emit();
      return;
    }

    const ctx = this._ensureContext();
    if (!ctx) return;
    const url = `${this.base}assets/sfx/bgm-${clean}.mp3`;
    const buf = await this._loadAudioBuffer(url, this._bgmCache, this._bgmFetching);
    if (tok !== this._bgmToken || !buf) return;

    fadeOutOld();

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(this._bgmPaused ? 0.0001 : 1.0, now + fadeSec);

    src.connect(gain);
    gain.connect(this.bgmMasterGain);
    src.start(0);

    this._bgmCurrentNode = src;
    this._bgmCurrentGain = gain;
    this._emit();
  }

  setBgmPaused(paused) {
    this._bgmPaused = !!paused;
    if (!this.ctx || !this._bgmCurrentGain) return;
    const now = this.ctx.currentTime;
    const g = this._bgmCurrentGain.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(Math.max(0.0001, g.value), now);
    g.exponentialRampToValueAtTime(this._bgmPaused ? 0.0001 : 1.0, now + 0.35);
  }

  // Play CC0 SFX ('soft-click' | 'soft-pop' | 'question-rise' | 'positive-chime' | ...)
  async playSfx(name, { vol = 1.0 } = {}) {
    if (!this.canPlayBgmSfx || !name || !VALID_SFX.has(name)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const url = `${this.base}assets/sfx/${name}.mp3`;
    const buf = await this._loadAudioBuffer(url, this._sfxCache, this._sfxFetching);
    if (!buf) {
      this._fallbackTone(name);
      return;
    }
    try {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = Math.max(0.05, Math.min(1.5, vol));
      src.connect(g);
      g.connect(this.sfxGain);
      src.start(0);
    } catch (_) {}
  }

  // Minimal clean Web Audio cue if an SFX file hasn't decoded yet
  _fallbackTone(name) {
    if (!this.ctx || !this.sfxGain) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const freqs = {
        'soft-click': [520, 440, 0.06],
        'soft-pop': [420, 620, 0.09],
        'question-rise': [390, 585, 0.22],
        'positive-chime': [523, 784, 0.28],
        'soft-impact': [180, 95, 0.16],
        'clean-whoosh': [260, 420, 0.16],
        'marker-scratch': [680, 560, 0.08],
        'digital-glitch': [320, 220, 0.12],
      }[name] || [440, 440, 0.08];
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqs[0], now);
      osc.frequency.exponentialRampToValueAtTime(freqs[1], now + freqs[2]);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.18, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + freqs[2]);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + freqs[2] + 0.02);
    } catch (_) {}
  }

  dispose() {
    this.stopVoice();
    this.setBgm('none', { fadeSec: 0.1 });
    if (this.ctx) {
      try {
        this.ctx.close();
      } catch (_) {}
      this.ctx = null;
    }
  }
}
