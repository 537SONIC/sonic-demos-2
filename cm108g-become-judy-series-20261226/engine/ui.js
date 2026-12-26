// CM108G Theatre UI Controller
// Renders & coordinates the Start Gate, Course Context Strip ("Where Are We?"),
// Subtitle Box (#subBox), auto-hiding Cinema Control Bar with Continuous Timeline
// Scrubber + Chapter Ticks + Checkpoint Diamonds, Chapters Drawer, Notes Modal,
// and Episode End Card. Android-stylus safe touch detection.

import {
  loadPassport,
  downloadStudyNotes,
  exportStudyNotesMarkdown,
} from './checkpoint.js';

export const SPEAKER_COLORS = {
  narrator: '#083f4b',
  profWu: '#075f70',
  judy: '#2f3f5c',
  mina: '#2c826e',
  performer: '#b8324a',
  liaison: '#2c7694',
  interpreter: '#5a7a4b',
  bookkeeper: '#8a6b42',
  kao: '#6b427a',
  manager: '#3b4a62',
  gm: '#374252',
  sponsor: '#1f7b9e',
  finance2: '#7a2e42',
  floorStaff: '#9c7216',
  fanBlue: '#2864a8',
  fanPink: '#b84b7a',
  fanGrey: '#5a6368',
  newMgr: '#8e653a',
};

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatTime(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export class TheatreUI {
  constructor({ app, episode, episodesMeta = [], callbacks = {}, qaMode = false } = {}) {
    this.app = app;
    this.episode = episode;
    this.episodesMeta = episodesMeta;
    this.cb = callbacks;
    this.qaMode = !!qaMode;

    this.subsEnabled = true;
    this.isTouchPrimary =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches;
    this.lastPointerType = this.isTouchPrimary ? 'touch' : 'mouse';

    this._idleTimer = null;
    this._scrubbing = false;
    this._playing = false;
    this._chaptersOpen = false;
    this._timeline = [];
    this._totalDur = 0;

    this._buildDOM();
    this._bindGlobalInput();
  }

  _buildDOM() {
    // 1. Top Course Context Strip
    this.ctxStrip = document.createElement('header');
    this.ctxStrip.id = 'ctxStrip';
    this.ctxStrip.className = 'ctx-strip';
    this.ctxStrip.innerHTML = `
      <div class="ctx-left">
        <a class="hud-pill" href="./index.html" title="Back to all episodes">← Episodes</a>
        <span class="hud-pill hud-ep-title" id="hudEpTitle">Ep ${this.episode.number} · ${esc(this.episode.title)}</span>
        <button type="button" class="hud-pill ctx-mobile-toggle" id="btnCtxToggle" aria-expanded="false">Status ▾</button>
      </div>
      <div class="ctx-center is-collapsed" id="hudBadges" aria-label="Where Are We status">
        <span class="hud-badge" id="hudWeek"><span>Week</span> <b>—</b></span>
        <span class="hud-badge" id="hudCash"><span>Cash</span> <b>—</b></span>
        <span class="hud-badge" id="hudMina"><span>Mina</span> <b>—</b></span>
        <span class="hud-badge is-concept" id="hudConcept"><span>Focus</span> <b>—</b></span>
      </div>
      <div class="ctx-right">
        <button type="button" class="hud-pill free-cam-pill" id="btnReturnCam" hidden title="Return to scripted camera (R)">
          Return to Director Cam (R)
        </button>
        <button type="button" class="hud-pill mode-pill is-interactive" id="btnModeToggle" title="Switch between Interactive Checkpoints and Continuous Movie">
          Interactive
        </button>
        <button type="button" class="hud-pill voice-badge" id="btnVoiceBadge" title="Voice status">
          Guided Text
        </button>
      </div>
    `;
    this.app.appendChild(this.ctxStrip);

    // 2. Bottom-Center Subtitle Box (#subBox — inspected by qa.js)
    this.subBox = document.createElement('section');
    this.subBox.id = 'subBox';
    this.subBox.className = 'sub-box';
    this.subBox.setAttribute('aria-live', 'polite');
    this.subBox.hidden = true;
    this.subBox.innerHTML = `
      <div class="sub-head">
        <span class="sub-speaker" id="subSpeaker">
          <i class="sub-speaker-dot" aria-hidden="true"></i>
          <span id="subSpeakerText">Narrator</span>
        </span>
        <span class="sub-meta" id="subMeta"></span>
      </div>
      <p class="sub-text" id="subText"></p>
    `;
    this.app.appendChild(this.subBox);

    // 3. Chapters Drawer
    this.chaptersDrawer = document.createElement('div');
    this.chaptersDrawer.id = 'chaptersDrawer';
    this.chaptersDrawer.className = 'chapters-drawer';
    this.chaptersDrawer.hidden = true;
    this.chaptersDrawer.innerHTML = `
      <div class="chapters-head">
        <span>Episode ${this.episode.number} Chapters</span>
        <button type="button" class="chapters-close" id="btnChaptersClose" aria-label="Close chapters">×</button>
      </div>
      <div class="chapters-list" id="chaptersList"></div>
    `;
    this.app.appendChild(this.chaptersDrawer);

    // 4. Auto-Hiding Cinema Control Bar
    this.ctrlBar = document.createElement('nav');
    this.ctrlBar.id = 'ctrlBar';
    this.ctrlBar.className = 'ctrl-bar';
    this.ctrlBar.setAttribute('aria-label', 'Episode playback controls');
    this.ctrlBar.innerHTML = `
      <div class="scrubber-wrap" id="scrubber" role="slider" aria-label="Episode timeline" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">
        <div class="scrubber-track">
          <div class="scrubber-fill" id="scrubFill"></div>
          <div class="scrubber-ticks" id="scrubTicks"></div>
          <div class="scrubber-markers" id="scrubMarkers"></div>
          <div class="scrubber-thumb" id="scrubThumb"></div>
        </div>
        <div class="scrubber-tip" id="scrubTip" hidden>00:00</div>
      </div>
      <div class="ctrl-row">
        <div class="ctrl-group">
          <button type="button" class="ctrl-btn is-primary" id="btnPlay" title="Play / Pause (Space)">▶ <span class="btn-lbl">Play</span></button>
          <button type="button" class="ctrl-btn" id="btnPrev" title="Previous beat (Left arrow)">⏮</button>
          <button type="button" class="ctrl-btn" id="btnNext" title="Next beat (Right arrow)">⏭</button>
          <span class="ctrl-time" id="ctrlTime">00:00 / 00:00 <span class="beat-tag">· 1/1</span></span>
        </div>
        <div class="ctrl-group">
          <button type="button" class="ctrl-btn" id="btnChapters" title="Episode chapters">☰ <span class="btn-lbl">Chapters</span></button>
          <button type="button" class="ctrl-btn" id="btnSpeed" title="Playback speed">1×</button>
          <button type="button" class="ctrl-btn" id="btnSound" title="Sound mode (M)">🔊 <span class="btn-lbl">All Sound</span></button>
          <button type="button" class="ctrl-btn is-active" id="btnSubs" title="Toggle subtitles (C)">CC</button>
          <button type="button" class="ctrl-btn" id="btnNotes" title="Study notes & export">Notes</button>
          <button type="button" class="ctrl-btn" id="btnFull" title="Fullscreen (F)">⛶</button>
        </div>
      </div>
    `;
    this.app.appendChild(this.ctrlBar);

    // 5. Study Notes Modal
    this.notesModal = document.createElement('div');
    this.notesModal.id = 'notesModal';
    this.notesModal.className = 'notes-modal';
    this.notesModal.hidden = true;
    this.notesModal.innerHTML = `
      <div class="notes-modal-in">
        <div class="end-kicker">CM108G LEARNING PASSPORT</div>
        <h2>My Study Notes &amp; Decision Log</h2>
        <p style="margin:6px 0 12px;font-size:14.5px;color:#4a5450;">
          Every checkpoint choice you make across Episodes 1–8 is saved privately in this browser so you can export clean Markdown study notes anytime.
        </p>
        <textarea class="notes-preview" id="notesPreview" readonly></textarea>
        <div class="end-actions">
          <button type="button" class="end-btn primary" id="btnDownloadNotes">Download .md File</button>
          <button type="button" class="end-btn" id="btnCopyNotes">Copy Text</button>
          <button type="button" class="end-btn" id="btnCloseNotes">Close</button>
        </div>
        <p id="notesFeedback" style="margin:8px 0 0;font-size:13.5px;font-weight:700;color:#075f70;"></p>
      </div>
    `;
    this.app.appendChild(this.notesModal);

    // Cache element refs
    this.els = {
      hudBadges: this.ctxStrip.querySelector('#hudBadges'),
      hudWeek: this.ctxStrip.querySelector('#hudWeek b'),
      hudCash: this.ctxStrip.querySelector('#hudCash b'),
      hudMina: this.ctxStrip.querySelector('#hudMina b'),
      hudConcept: this.ctxStrip.querySelector('#hudConcept b'),
      btnCtxToggle: this.ctxStrip.querySelector('#btnCtxToggle'),
      btnReturnCam: this.ctxStrip.querySelector('#btnReturnCam'),
      btnModeToggle: this.ctxStrip.querySelector('#btnModeToggle'),
      btnVoiceBadge: this.ctxStrip.querySelector('#btnVoiceBadge'),
      subSpeaker: this.subBox.querySelector('#subSpeaker'),
      subSpeakerText: this.subBox.querySelector('#subSpeakerText'),
      subMeta: this.subBox.querySelector('#subMeta'),
      subText: this.subBox.querySelector('#subText'),
      scrubber: this.ctrlBar.querySelector('#scrubber'),
      scrubFill: this.ctrlBar.querySelector('#scrubFill'),
      scrubTicks: this.ctrlBar.querySelector('#scrubTicks'),
      scrubMarkers: this.ctrlBar.querySelector('#scrubMarkers'),
      scrubThumb: this.ctrlBar.querySelector('#scrubThumb'),
      scrubTip: this.ctrlBar.querySelector('#scrubTip'),
      btnPlay: this.ctrlBar.querySelector('#btnPlay'),
      btnPrev: this.ctrlBar.querySelector('#btnPrev'),
      btnNext: this.ctrlBar.querySelector('#btnNext'),
      ctrlTime: this.ctrlBar.querySelector('#ctrlTime'),
      btnChapters: this.ctrlBar.querySelector('#btnChapters'),
      btnChaptersClose: this.chaptersDrawer.querySelector('#btnChaptersClose'),
      chaptersList: this.chaptersDrawer.querySelector('#chaptersList'),
      btnSpeed: this.ctrlBar.querySelector('#btnSpeed'),
      btnSound: this.ctrlBar.querySelector('#btnSound'),
      btnSubs: this.ctrlBar.querySelector('#btnSubs'),
      btnNotes: this.ctrlBar.querySelector('#btnNotes'),
      btnFull: this.ctrlBar.querySelector('#btnFull'),
      notesPreview: this.notesModal.querySelector('#notesPreview'),
      btnDownloadNotes: this.notesModal.querySelector('#btnDownloadNotes'),
      btnCopyNotes: this.notesModal.querySelector('#btnCopyNotes'),
      btnCloseNotes: this.notesModal.querySelector('#btnCloseNotes'),
      notesFeedback: this.notesModal.querySelector('#notesFeedback'),
    };

    this._wireControls();
  }

  _wireControls() {
    const E = this.els;

    E.btnCtxToggle.addEventListener('click', () => {
      const collapsed = E.hudBadges.classList.toggle('is-collapsed');
      E.btnCtxToggle.setAttribute('aria-expanded', String(!collapsed));
      E.btnCtxToggle.textContent = collapsed ? 'Status ▾' : 'Status ▴';
    });

    E.btnReturnCam.addEventListener('click', () => this.cb.onReturnDirectorCam?.());
    E.btnModeToggle.addEventListener('click', () => this.cb.onToggleMode?.());
    E.btnVoiceBadge.addEventListener('click', () => this.cb.onVoiceBadgeClick?.());

    E.btnPlay.addEventListener('click', () => this.cb.onTogglePlay?.());
    E.btnPrev.addEventListener('click', () => this.cb.onPrevBeat?.());
    E.btnNext.addEventListener('click', () => this.cb.onNextBeat?.());
    E.btnChapters.addEventListener('click', () => this.toggleChapters());
    E.btnChaptersClose.addEventListener('click', () => this.toggleChapters(false));
    E.btnSpeed.addEventListener('click', () => {
      const cur = Number(E.btnSpeed.dataset.speed || 1);
      const idx = SPEEDS.indexOf(cur);
      const next = SPEEDS[(idx + 1) % SPEEDS.length];
      this.cb.onSetSpeed?.(next);
    });
    E.btnSound.addEventListener('click', () => this.cb.onCycleSound?.());
    E.btnSubs.addEventListener('click', () => this.toggleSubtitles());
    E.btnNotes.addEventListener('click', () => this.openNotesModal());
    E.btnFull.addEventListener('click', () => this.toggleFullscreen());

    E.btnDownloadNotes.addEventListener('click', () => {
      const res = downloadStudyNotes(this.episodesMeta);
      E.notesFeedback.textContent = res.ok
        ? 'Downloaded CM108G-Study-Notes.md!'
        : 'Could not start file download—use Copy Text to save your notes.';
    });
    E.btnCopyNotes.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(E.notesPreview.value);
        E.notesFeedback.textContent = 'Copied study notes to clipboard!';
      } catch (_) {
        E.notesPreview.select();
        E.notesFeedback.textContent = 'Text selected—press Ctrl+C / Cmd+C to copy.';
      }
    });
    E.btnCloseNotes.addEventListener('click', () => {
      this.notesModal.hidden = true;
    });
    this.notesModal.addEventListener('click', (e) => {
      if (e.target === this.notesModal) this.notesModal.hidden = true;
    });

    // Continuous Scrubber with Pointer Capture (mouse + touch + Android stylus safe)
    const scrubFracFromEvent = (e) => {
      const r = E.scrubber.getBoundingClientRect();
      return Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
    };

    const showTip = (frac) => {
      if (!this._totalDur) return;
      const t = frac * this._totalDur;
      const entry = this._findEntryAtTime(t);
      const ch = this._findChapterForBeat(entry?.index ?? 0);
      const label = entry?.beat?.speakerLabel ? ` · ${entry.beat.speakerLabel}` : '';
      const chTxt = ch ? ` · ${ch.title}` : '';
      E.scrubTip.textContent = `${formatTime(t)}${chTxt}${label}`;
      E.scrubTip.style.left = `${Math.max(8, Math.min(92, frac * 100))}%`;
      E.scrubTip.hidden = false;
    };

    E.scrubber.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.cp-diamond')) return;
      e.preventDefault();
      this._scrubbing = true;
      E.scrubber.classList.add('is-scrubbing');
      try {
        E.scrubber.setPointerCapture(e.pointerId);
      } catch (_) {}
      const f = scrubFracFromEvent(e);
      showTip(f);
      this.cb.onSeekTime?.(f * this._totalDur, { scrubbing: true });
    });

    E.scrubber.addEventListener('pointermove', (e) => {
      const f = scrubFracFromEvent(e);
      if (this._scrubbing) {
        showTip(f);
        this.cb.onSeekTime?.(f * this._totalDur, { scrubbing: true });
      } else if (e.pointerType !== 'touch') {
        showTip(f);
      }
    });

    const endScrub = (e) => {
      if (!this._scrubbing) return;
      this._scrubbing = false;
      E.scrubber.classList.remove('is-scrubbing');
      E.scrubTip.hidden = true;
      try {
        E.scrubber.releasePointerCapture(e.pointerId);
      } catch (_) {}
      const f = scrubFracFromEvent(e);
      this.cb.onSeekTime?.(f * this._totalDur, { scrubbing: false });
    };

    E.scrubber.addEventListener('pointerup', endScrub);
    E.scrubber.addEventListener('pointercancel', endScrub);
    E.scrubber.addEventListener('pointerleave', () => {
      if (!this._scrubbing) E.scrubTip.hidden = true;
    });

    E.scrubber.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.cb.onNextBeat?.();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.cb.onPrevBeat?.();
      }
    });
  }

  _bindGlobalInput() {
    // Dynamic pointer detection (Android stylus safe: never freezes on touch-only!)
    window.addEventListener(
      'pointerdown',
      (e) => {
        this.lastPointerType = e.pointerType || 'mouse';
        if (e.pointerType === 'touch') this.isTouchPrimary = true;
        else if (e.pointerType === 'mouse' || e.pointerType === 'pen') this.isTouchPrimary = false;
        this.bumpActivity();
      },
      { passive: true }
    );

    window.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'touch') this.bumpActivity();
      },
      { passive: true }
    );

    window.addEventListener('keydown', (e) => {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/i.test(e.target.tagName)) return;
      if (!this.notesModal.hidden) {
        if (e.key === 'Escape') this.notesModal.hidden = true;
        return;
      }
      if (document.body.classList.contains('cp-active')) return;
      this.bumpActivity();

      if (e.key === ' ') {
        e.preventDefault();
        this.cb.onTogglePlay?.();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.cb.onNextBeat?.();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.cb.onPrevBeat?.();
      } else if (e.key === 'r' || e.key === 'R') {
        this.cb.onReturnDirectorCam?.();
      } else if (e.key === 'm' || e.key === 'M') {
        this.cb.onCycleSound?.();
      } else if (e.key === 'c' || e.key === 'C') {
        this.toggleSubtitles();
      } else if (e.key === 'f' || e.key === 'F') {
        this.toggleFullscreen();
      } else if (e.key === 'Escape' && this._chaptersOpen) {
        this.toggleChapters(false);
      }
    });
  }

  bumpActivity() {
    document.body.classList.remove('ctrl-hidden');
    if (this._idleTimer) clearTimeout(this._idleTimer);
    if (this.qaMode) return;
    if (this._playing && !this._scrubbing && !this._chaptersOpen) {
      this._idleTimer = setTimeout(() => {
        if (
          this._playing &&
          !this._scrubbing &&
          !this._chaptersOpen &&
          !document.body.classList.contains('cp-active')
        ) {
          document.body.classList.add('ctrl-hidden');
        }
      }, 4200);
    }
  }

  setTimeline(timeline, totalDur) {
    this._timeline = timeline || [];
    this._totalDur = Math.max(0.1, Number(totalDur) || 1);
    this._renderScrubberAnnotations();
    this._renderChaptersDrawer();
  }

  _findEntryAtTime(t) {
    for (let i = 0; i < this._timeline.length; i++) {
      const e = this._timeline[i];
      if (t < e.t1 || i === this._timeline.length - 1) return e;
    }
    return this._timeline[0] || null;
  }

  _findChapterForBeat(beatIdx) {
    const chs = this.episode.chapters || [];
    let cur = null;
    for (const c of chs) {
      if ((c.beatIndex ?? 0) <= beatIdx) cur = c;
    }
    return cur;
  }

  _renderScrubberAnnotations() {
    const E = this.els;
    const chs = this.episode.chapters || [];
    const passport = loadPassport();

    // Chapter ticks
    E.scrubTicks.innerHTML = chs
      .filter((c) => (c.beatIndex ?? 0) > 0 && this._timeline[c.beatIndex])
      .map((c) => {
        const pct = (this._timeline[c.beatIndex].t0 / this._totalDur) * 100;
        return `<i class="ch-tick" style="left:${pct.toFixed(2)}%" title="${esc(c.title)}"></i>`;
      })
      .join('');

    // Checkpoint diamond markers
    E.scrubMarkers.innerHTML = this._timeline
      .filter((entry) => entry.beat?.checkpoint)
      .map((entry) => {
        const cp = entry.beat.checkpoint;
        const pct = (entry.t1 / this._totalDur) * 100;
        const done = Boolean(passport.checkpoints[cp.id]);
        return `<button type="button" class="cp-diamond${done ? ' is-done' : ''}" data-beat="${entry.index}" style="left:${Math.min(99, pct).toFixed(2)}%" title="Checkpoint: ${esc(cp.title)}" aria-label="Jump to checkpoint ${esc(cp.title)}"></button>`;
      })
      .join('');

    E.scrubMarkers.querySelectorAll('.cp-diamond').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.beat);
        this.cb.onJumpToCheckpoint?.(idx);
      });
    });
  }

  refreshCheckpointMarkers() {
    this._renderScrubberAnnotations();
  }

  _renderChaptersDrawer(activeBeatIdx = 0) {
    const chs = this.episode.chapters || [];
    const activeCh = this._findChapterForBeat(activeBeatIdx);
    this.els.chaptersList.innerHTML = chs
      .map((c) => {
        const entry = this._timeline[c.beatIndex ?? 0];
        const t0 = entry ? entry.t0 : 0;
        const isCur = activeCh && activeCh.id === c.id;
        return `
          <button type="button" class="chapter-item${isCur ? ' is-current' : ''}" data-beat="${c.beatIndex ?? 0}">
            <span>${esc(c.title)}</span>
            <span class="chapter-item-time">${formatTime(t0)}</span>
          </button>
        `;
      })
      .join('');

    this.els.chaptersList.querySelectorAll('.chapter-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.toggleChapters(false);
        this.cb.onGotoBeat?.(Number(btn.dataset.beat));
      });
    });
  }

  toggleChapters(force) {
    this._chaptersOpen = typeof force === 'boolean' ? force : !this._chaptersOpen;
    this.chaptersDrawer.hidden = !this._chaptersOpen;
    this.els.btnChapters.classList.toggle('is-active', this._chaptersOpen);
    this.bumpActivity();
  }

  updateBeat(beat, beatIdx, totalBeats) {
    if (!beat) return;
    const E = this.els;
    const hud = beat.hud || {};
    if (hud.week) E.hudWeek.textContent = hud.week;
    if (hud.cash) E.hudCash.textContent = hud.cash;
    if (hud.minaHours) E.hudMina.textContent = hud.minaHours;
    if (hud.concept) E.hudConcept.textContent = hud.concept;

    // Subtitle box
    if (beat.line && this.subsEnabled) {
      const col = SPEAKER_COLORS[beat.speaker] || SPEAKER_COLORS.narrator;
      E.subSpeaker.style.setProperty('--speaker-col', col);
      E.subSpeakerText.textContent = beat.speakerLabel || beat.speaker || 'Narrator';
      const ch = this._findChapterForBeat(beatIdx);
      E.subMeta.textContent = ch ? ch.title : `Beat ${beatIdx + 1} / ${totalBeats}`;
      E.subText.textContent = beat.line;
      this.subBox.hidden = false;
    } else {
      this.subBox.hidden = true;
    }

    this._renderChaptersDrawer(beatIdx);
  }

  setSpeaking(isSpeaking) {
    this.subBox.classList.toggle('is-speaking', !!isSpeaking);
  }

  updateTime(globalTime, totalDur, beatIdx, totalBeats) {
    const E = this.els;
    const dur = Math.max(0.1, totalDur || this._totalDur || 1);
    const t = Math.max(0, Math.min(dur, globalTime || 0));
    const pct = (t / dur) * 100;

    E.scrubFill.style.width = `${pct.toFixed(2)}%`;
    E.scrubThumb.style.left = `${pct.toFixed(2)}%`;
    E.scrubber.setAttribute('aria-valuenow', String(Math.round(pct)));
    E.ctrlTime.innerHTML = `${formatTime(t)} / ${formatTime(dur)} <span class="beat-tag">· ${beatIdx + 1}/${totalBeats}</span>`;
  }

  setPlaying(playing) {
    this._playing = !!playing;
    this.els.btnPlay.innerHTML = this._playing
      ? '⏸ <span class="btn-lbl">Pause</span>'
      : '▶ <span class="btn-lbl">Play</span>';
    this.bumpActivity();
  }

  setSpeed(rate) {
    this.els.btnSpeed.dataset.speed = String(rate);
    this.els.btnSpeed.textContent = `${rate}×`;
  }

  setMode(mode) {
    const interactive = mode === 'interactive';
    this.els.btnModeToggle.classList.toggle('is-interactive', interactive);
    this.els.btnModeToggle.textContent = interactive ? 'Interactive' : 'Continuous';
    this.els.btnModeToggle.title = interactive
      ? 'Interactive Mode: pauses at decision checkpoints (click to switch)'
      : 'Continuous Movie Mode: plays straight through without pauses (click to switch)';
  }

  setFreeCam(active) {
    this.els.btnReturnCam.hidden = !active;
  }

  setSoundMode(mode) {
    const btn = this.els.btnSound;
    btn.classList.toggle('is-muted', mode === 'muted');
    if (mode === 'all') {
      btn.innerHTML = '🔊 <span class="btn-lbl">All Sound</span>';
    } else if (mode === 'bgmsfx') {
      btn.innerHTML = '🎵 <span class="btn-lbl">BGM &amp; SFX</span>';
    } else {
      btn.innerHTML = '🔇 <span class="btn-lbl">Muted</span>';
    }
  }

  setVoiceStatus({ studioLoaded, webSpeechOn }) {
    const b = this.els.btnVoiceBadge;
    b.classList.toggle('is-studio', !!studioLoaded);
    b.classList.toggle('is-speech-on', !studioLoaded && !!webSpeechOn);
    if (studioLoaded) {
      b.textContent = '🎙 Studio Voice';
      b.title = 'Studio English narration is loaded for this episode';
    } else if (webSpeechOn) {
      b.textContent = '🗣 Read-Aloud On';
      b.title = 'Browser read-aloud preview is active (click to turn off)';
    } else {
      b.textContent = '💬 Guided Text';
      b.title = 'Text-guided mode with BGM & SFX (click to try browser read-aloud preview)';
    }
  }

  toggleSubtitles(force) {
    this.subsEnabled = typeof force === 'boolean' ? force : !this.subsEnabled;
    this.els.btnSubs.classList.toggle('is-active', this.subsEnabled);
    if (!this.subsEnabled) {
      this.subBox.hidden = true;
    } else if (this.els.subText.textContent) {
      this.subBox.hidden = false;
    }
  }

  setCheckpointActive(active) {
    document.body.classList.toggle('cp-active', !!active);
    if (active) {
      this.toggleChapters(false);
    }
  }

  toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    } catch (_) {}
  }

  openNotesModal() {
    this.els.notesPreview.value = exportStudyNotesMarkdown(this.episodesMeta);
    this.els.notesFeedback.textContent = '';
    this.notesModal.hidden = false;
  }

  populateGate(gateEl, { initialMode = 'interactive', onStart }) {
    if (!gateEl) return;
    const ep = this.episode;
    const goalsHtml = (ep.learningGoals || []).map((g) => `<li>${esc(g)}</li>`).join('');
    let chosenMode = initialMode;

    gateEl.innerHTML = `
      <div class="gate-card">
        <div class="gate-kicker-row">
          <span class="gate-kicker">Episode ${ep.number} of 8 · Become Judy</span>
          <span class="gate-weeks">${esc(ep.weeks || '')}${ep.pdca ? ` · ${esc(ep.pdca)}` : ''}</span>
        </div>
        <h1>${esc(ep.title)}</h1>
        <p class="gate-summary">${esc(ep.summary || '')}</p>
        ${
          goalsHtml
            ? `<div class="gate-goals"><div class="gate-goals-label">What You’ll Practice</div><ul>${goalsHtml}</ul></div>`
            : ''
        }
        <div class="gate-mode-row" role="group" aria-label="Playback style">
          <button type="button" class="gate-mode-btn${chosenMode === 'interactive' ? ' is-active' : ''}" data-mode="interactive">
            <strong>Interactive Drama</strong>
            <span>Pause at key crossroads to make your own call</span>
          </button>
          <button type="button" class="gate-mode-btn${chosenMode === 'continuous' ? ' is-active' : ''}" data-mode="continuous">
            <strong>Continuous Movie</strong>
            <span>Watch straight through without stopping</span>
          </button>
        </div>
        <div class="gate-actions">
          <button type="button" class="gate-start-btn" id="gateStartBtn">Start Episode ${ep.number} ▶</button>
          <a class="gate-back-link" href="./index.html">All Episodes</a>
        </div>
        <p class="gate-hint">Tip: Drag the 3D scene anytime to look around in Free-Look Orbit, press <b>R</b> to return to Director Cam, or press <b>Space</b> to pause.</p>
      </div>
    `;

    const modeBtns = [...gateEl.querySelectorAll('.gate-mode-btn')];
    modeBtns.forEach((b) => {
      b.addEventListener('click', () => {
        chosenMode = b.dataset.mode;
        modeBtns.forEach((x) => x.classList.toggle('is-active', x === b));
      });
    });

    gateEl.querySelector('#gateStartBtn').addEventListener('click', () => {
      gateEl.classList.add('gone');
      onStart?.(chosenMode);
    });
  }

  showEndCard(endEl, { nextEpisode = null, onReplay }) {
    if (!endEl) return;
    const ep = this.episode;
    const passport = loadPassport();
    const cpTotal = (ep.beats || []).filter((b) => b.checkpoint).length;
    const cpDone = (ep.beats || []).filter((b) => b.checkpoint && passport.checkpoints[b.checkpoint.id]).length;

    const mirrorHtml = ep.realWorldMirror?.title
      ? `<div class="end-mirror"><strong>Real-World Mirror · ${esc(ep.realWorldMirror.title)}</strong><p>${esc(ep.realWorldMirror.body || '')}</p></div>`
      : '';

    const goalsHtml = (ep.learningGoals || []).map((g) => `<li>${esc(g)}</li>`).join('');
    const nextHtml = nextEpisode
      ? `<a class="end-btn primary" href="./watch.html?ep=${nextEpisode.number}">Next: Ep ${nextEpisode.number} · ${esc(nextEpisode.title)} ▶</a>`
      : `<a class="end-btn primary" href="./index.html">Back to Series Hub &amp; Complete Passport ▶</a>`;

    endEl.innerHTML = `
      <div class="end-card-in">
        <div class="end-kicker">Episode ${ep.number} Complete${cpTotal ? ` · ${cpDone}/${cpTotal} Checkpoints Logged` : ''}</div>
        <h2>${esc(ep.title)}</h2>
        ${goalsHtml ? `<div class="gate-goals"><div class="gate-goals-label">Key Takeaways</div><ul>${goalsHtml}</ul></div>` : ''}
        ${mirrorHtml}
        <div class="end-actions">
          ${nextHtml}
          <button type="button" class="end-btn" id="endNotesBtn">Download Study Notes (.md)</button>
          <button type="button" class="end-btn" id="endReplayBtn">Watch Again</button>
          <a class="end-btn" href="./index.html">All Episodes</a>
        </div>
      </div>
    `;
    endEl.hidden = false;

    endEl.querySelector('#endNotesBtn').addEventListener('click', () => {
      this.openNotesModal();
    });
    endEl.querySelector('#endReplayBtn').addEventListener('click', () => {
      endEl.hidden = true;
      onReplay?.();
    });
  }
}
