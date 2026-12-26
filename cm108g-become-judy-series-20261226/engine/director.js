// CM108G Hybrid 3D Drama Director & Player Orchestrator
// Combines:
// - Continuous timeline scrubber + beat duality (real MP3 durations from manifest.json or beat.duration)
// - Auto-blocking scoreShot camera (13-yaw x 3-dist, 7-ray head visibility, clearCam chair-back lift,
//   edge-cut avoidance, subtitle-safe framing, dynamic 3D board focus, safe slow push-in)
// - Bounded Free-Look Orbit (muxin style, clamped strictly to set.camBounds, smooth return on R)
// - Split-screen interactive checkpoint framing (act5 setViewOffset on desktop & mobile)
// - Full window.__THEATRE__ QA & Playwright automation surface

import { THREE, Stage } from './core.js';
import { clearSwivels } from './kit.js';
import { buildSet } from './sets-cm108g.js';
import { spawnCast } from './cast-cm108g.js';
import { AudioEngine } from './audio.js';
import { CheckpointEngine, recordEpisodeProgress } from './checkpoint.js';
import { TheatreUI } from './ui.js';
import * as qaMod from './qa.js';

const D2R = Math.PI / 180;
const _ray = new THREE.Raycaster();
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _fv = new THREE.Vector3();

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const easeInOut = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
const easeOutCubic = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);

function normalizePoseForMark(pose, isSeated) {
  const raw = String(pose || (isSeated ? 'sit' : 'idle')).trim();
  const startsSit = raw.startsWith('sit');
  if (isSeated) {
    if (startsSit) return raw;
    if (!raw || raw === 'none' || raw === 'idle') return 'sit';
    const allowed = new Set(['talk', 'type', 'think', 'listen', 'point', 'worried', 'cross', 'phone']);
    return allowed.has(raw) ? `sit_${raw}` : 'sit';
  }
  if (startsSit) {
    const stripped = raw.replace(/^sit_?/, '');
    return stripped || 'idle';
  }
  return raw || 'idle';
}

function collectEpisodeCastIds(episode) {
  const ids = new Set();
  for (const b of episode.beats || []) {
    if (Array.isArray(b.cast)) {
      for (const c of b.cast) {
        if (c && c.id) ids.add(c.id);
      }
    }
    if (b.speaker && b.speaker !== 'narrator') ids.add(b.speaker);
  }
  return [...ids];
}

export class Director {
  constructor({
    stage,
    episode,
    episodesMeta = [],
    audio,
    checkpoints,
    ui,
    mode = 'interactive',
    qaMode = false,
  }) {
    this.stage = stage;
    this.episode = episode;
    this.episodesMeta = episodesMeta;
    this.beats = episode.beats || [];
    this.audio = audio;
    this.checkpoints = checkpoints;
    this.ui = ui;

    this.mode = mode === 'continuous' ? 'continuous' : 'interactive';
    this.qaMode = !!qaMode;

    this.actors = {};
    this.set = null;
    this.currentSetId = null;
    this.currentMood = null;

    this.timeline = [];
    this.totalDuration = 0;

    // Playback state
    this.beatIndex = -1;
    this.beatTime = 0;
    this.globalTime = 0;
    this.playing = false;
    this.pausedLoop = false;
    this.ended = false;
    this.speed = 1.0;

    // Alias properties expected by qa.js (dir.i, dir.t)
    this.i = 0;
    this.t = 0;

    // Camera state
    this.cam = {
      pos: new THREE.Vector3(0, 2, 5),
      look: new THREE.Vector3(0, 1.3, 0),
      fov: 42,
    };
    this._shot = null;
    this._cheatPending = null;
    this._scratchCam = new THREE.PerspectiveCamera(42, 16 / 9, 0.05, 600);

    // Bounded Free-Look Orbit state (muxin style)
    this.freeCam = false;
    this._orbit = {
      yaw: 0,
      pitch: 0.25,
      dist: 4.5,
      tgt: new THREE.Vector3(0, 1.2, 0),
    };
    this._returnAnim = null;

    // Split-screen interactive framing state (act5 setViewOffset style)
    this._split = {
      active: false,
      panelW: 440,
      curX: 0,
      curY: 0,
      tgtX: 0,
      tgtY: 0,
    };

    // Checkpoint tracking
    this._triggeredCpBeats = new Set();
    this._navToken = 0;
    this._voiceActive = false;
    this._voiceDone = false;
    this._voiceDoneAt = null;
    this._rafId = 0;
    this._lastNow = 0;

    // Callbacks
    this.onEnd = null;
    this._bindCanvasOrbit();
    this._bindResizeSplit();
  }

  async init() {
    // Load voice manifest gracefully (zero errors if absent)
    await this.audio.init();
    this.buildTimeline();

    // Spawn all characters needed for this episode once into stage.scene
    const castIds = collectEpisodeCastIds(this.episode);
    const spawned = await spawnCast(this.stage, castIds);
    this.actors = spawned || {};
    for (const a of Object.values(this.actors)) {
      if (a?.root && a.root.parent !== this.stage.scene) {
        this.stage.scene.add(a.root);
      }
      if (a?.root) a.root.visible = false;
    }

    // Wire UI voice status badge
    const studioLoaded = this.audio.hasStudioVoiceForEpisode(this.episode.id, this.beats);
    this.ui.setVoiceStatus({ studioLoaded, webSpeechOn: this.audio.webSpeechEnabled });
    this.ui.setMode(this.mode);
    this.ui.setSoundMode(this.audio.soundMode);
    this.ui.setSpeed(this.speed);
    this.ui.setTimeline(this.timeline, this.totalDuration);

    this.audio.onChange((st) => {
      const studio = this.audio.hasStudioVoiceForEpisode(this.episode.id, this.beats);
      this.ui.setSoundMode(st.soundMode);
      this.ui.setVoiceStatus({ studioLoaded: studio, webSpeechOn: st.webSpeechEnabled });
    });

    return this;
  }

  buildTimeline() {
    let acc = 0;
    this.timeline = this.beats.map((beat, index) => {
      const hasVoice = this.audio.hasVoice(this.episode.id, beat.id);
      const mp3Dur = hasVoice ? this.audio.getVoiceDuration(this.episode.id, beat.id) : 0;
      const dur = mp3Dur > 0.2 ? mp3Dur + 0.45 : Math.max(2.0, Number(beat.duration || beat.dur) || 6.0);
      const entry = { index, beat, t0: acc, t1: acc + dur, dur, hasVoice };
      acc += dur;
      return entry;
    });
    this.totalDuration = acc;
  }

  getState() {
    const beat = this.beats[this.beatIndex] || null;
    return {
      epId: this.episode.id,
      epNumber: this.episode.number,
      beatIndex: this.beatIndex,
      beatId: beat?.id || null,
      beatCount: this.beats.length,
      beatTime: +this.beatTime.toFixed(3),
      globalTime: +this.globalTime.toFixed(3),
      totalDuration: +this.totalDuration.toFixed(3),
      playing: this.playing,
      ended: this.ended,
      mode: this.mode,
      freeCam: this.freeCam,
      checkpointOpen: this.checkpoints.isOpen,
      sceneId: this.currentSetId,
      mood: this.currentMood,
      speed: this.speed,
      soundMode: this.audio.soundMode,
      studioVoiceLoaded: this.audio.hasStudioVoiceForEpisode(this.episode.id, this.beats),
    };
  }

  setMode(mode) {
    this.mode = mode === 'continuous' ? 'continuous' : 'interactive';
    this.ui.setMode(this.mode);
  }

  toggleMode() {
    this.setMode(this.mode === 'interactive' ? 'continuous' : 'interactive');
  }

  setSpeed(rate) {
    const r = clamp(Number(rate) || 1, 0.5, 2.5);
    this.speed = r;
    this.audio.setPlaybackRate(r);
    this.ui.setSpeed(r);
  }

  play() {
    if (this.checkpoints.isOpen) return;
    if (this.ended) {
      this.ended = false;
      this.gotoBeat(0, { play: true });
      return;
    }
    this.audio.unlock();
    this.playing = true;
    this.audio.setBgmPaused(false);
    this.ui.setPlaying(true);

    const beat = this.beats[this.beatIndex];
    if (beat) {
      if (beat.bgm) this.audio.setBgm(beat.bgm);
      if (!this.audio.resumeVoice()) {
        this._startVoiceForBeat(beat, this.beatTime);
      }
    }
  }

  pause() {
    this.playing = false;
    this.audio.pauseVoice();
    this.audio.setBgmPaused(true);
    this.ui.setPlaying(false);
    this.ui.setSpeaking(false);
  }

  togglePlay() {
    if (this.playing) this.pause();
    else this.play();
  }

  async nextBeat() {
    if (this.checkpoints.isOpen) {
      this.checkpoints.close({ resume: false });
      this.setSplitView(false);
    }
    if (this.beatIndex + 1 < this.beats.length) {
      await this.gotoBeat(this.beatIndex + 1, { play: this.playing });
    } else {
      this._finishEpisode();
    }
  }

  async prevBeat() {
    if (this.checkpoints.isOpen) {
      this.checkpoints.close({ resume: false });
      this.setSplitView(false);
    }
    const target = this.beatTime > 2.0 ? this.beatIndex : Math.max(0, this.beatIndex - 1);
    await this.gotoBeat(target, { play: this.playing });
  }

  async seekTime(t, { play = null, scrubbing = false } = {}) {
    if (!this.timeline.length) return;
    const clampedT = clamp(Number(t) || 0, 0, Math.max(0, this.totalDuration - 0.01));
    let entry = this.timeline[this.timeline.length - 1];
    for (let i = 0; i < this.timeline.length; i++) {
      if (clampedT < this.timeline[i].t1) {
        entry = this.timeline[i];
        break;
      }
    }
    const localOffset = Math.max(0, clampedT - entry.t0);
    const shouldPlay = play !== null ? !!play : this.playing && !scrubbing;

    if (entry.index !== this.beatIndex) {
      await this.gotoBeat(entry.index, {
        play: shouldPlay,
        offsetSec: localOffset,
        scrubbing,
      });
    } else {
      this.beatTime = localOffset;
      this.t = localOffset;
      this.globalTime = clampedT;
      this.ended = false;
      if (!this.freeCam) this._evalCam(0);
      this.ui.updateTime(this.globalTime, this.totalDuration, this.beatIndex, this.beats.length);
      if (scrubbing) {
        this.audio.stopVoice();
        this._voiceActive = false;
      } else if (shouldPlay) {
        this._startVoiceForBeat(entry.beat, localOffset);
      }
    }
  }

  async _ensureSet(sceneId, mood) {
    if (sceneId && sceneId !== this.currentSetId) {
      // Clear actor chair locks so no actor references a chair from a destroyed room
      for (const a of Object.values(this.actors)) {
        if (!a) continue;
        a._chair = null;
        a._seatCache = null;
        a._sitT = null;
        a._rise = null;
        a.path = null;
      }
      this.set?.dispose?.();
      clearSwivels();
      this.stage.clearSet();

      this.set = await buildSet(this.stage, sceneId, { mood });
      this.currentSetId = sceneId;
      this.currentMood = null;

      // Ensure actors remain in stage.actorsRoot (or stage.scene) after clearSet
      const actorParent = this.stage.actorsRoot || this.stage.scene;
      for (const a of Object.values(this.actors)) {
        if (a?.root && a.root.parent !== actorParent) {
          actorParent.add(a.root);
        }
      }
    }

    if (this.set && mood && mood !== this.currentMood) {
      this.set.setMood?.(mood);
      this.currentMood = mood;
    }
  }

  _findLatestBoardForScene(beatIdx, sceneId) {
    for (let k = beatIdx; k >= 0; k--) {
      const b = this.beats[k];
      if (b.scene !== sceneId) break;
      if (b.board) return b.board;
    }
    return null;
  }

  _findLatestBgm(beatIdx) {
    for (let k = beatIdx; k >= 0; k--) {
      if (this.beats[k]?.bgm) return this.beats[k].bgm;
    }
    return 'none';
  }

  async gotoBeat(idx, { play = false, offsetSec = 0, scrubbing = false, skipCheckpoint = false } = {}) {
    if (!this.beats.length) return;
    const clampedIdx = clamp(Math.floor(Number(idx) || 0), 0, this.beats.length - 1);
    const token = ++this._navToken;

    if (this.checkpoints.isOpen) {
      this.checkpoints.close({ resume: false });
      this.setSplitView(false);
    }

    this.audio.stopVoice();
    this._voiceActive = false;
    this._voiceDone = false;
    this._voiceDoneAt = null;
    this.ended = false;
    this._returnAnim = null;

    if (!scrubbing) {
      this._triggeredCpBeats.delete(clampedIdx);
    }
    if (skipCheckpoint) {
      this._triggeredCpBeats.add(clampedIdx);
    }

    const entry = this.timeline[clampedIdx] || { t0: 0, dur: 6, beat: this.beats[clampedIdx] };
    const beat = entry.beat;

    await this._ensureSet(beat.scene, beat.mood || 'day');
    if (token !== this._navToken) return;

    this.beatIndex = clampedIdx;
    this.i = clampedIdx;
    this.beatTime = clamp(Number(offsetSec) || 0, 0, Math.max(0, entry.dur - 0.05));
    this.t = this.beatTime;
    this.globalTime = entry.t0 + this.beatTime;

    // Update dynamic 3D whiteboard if this beat (or an earlier beat in same set) defines one
    const boardSpec = beat.board || this._findLatestBoardForScene(clampedIdx, beat.scene);
    if (boardSpec && this.set?.board?.update) {
      this.set.board.update(boardSpec);
    }

    // Place & pose cast deterministically for this beat
    this._applyCast(beat);

    // Resolve camera shot & apply standing speaker cheat
    this._shot = this._resolveShot(beat.cam, beat);
    this._cheat(beat);
    this._applyCameraFacingAfterShot(beat);

    // Settle actor IK (_seatHip, _swivel, _armGuard) cleanly before rendering
    for (const a of Object.values(this.actors)) {
      if (!a?.root?.visible) continue;
      if (a.targetYaw !== null && a.targetYaw !== undefined) {
        a.root.rotation.y = a.targetYaw;
        a.targetYaw = null;
      }
      a.update?.(0.016);
      a.update?.(0.016);
    }

    // Snap camera immediately (unless user is actively orbiting in free-look)
    if (!this.freeCam) {
      this._evalCam(0, true);
    }

    // Update HUD & Subtitles
    this.ui.updateBeat(beat, clampedIdx, this.beats.length);
    this.ui.updateTime(this.globalTime, this.totalDuration, clampedIdx, this.beats.length);

    // Audio cues (BGM, SFX, Voice)
    if (play && !scrubbing) {
      this.playing = true;
      this.ui.setPlaying(true);
      this.audio.setBgmPaused(false);
      const bgmName = beat.bgm || this._findLatestBgm(clampedIdx);
      if (bgmName) this.audio.setBgm(bgmName);
      if (beat.sfx && offsetSec < 0.25 && !this.qaMode) {
        this.audio.playSfx(beat.sfx);
      }
      this._startVoiceForBeat(beat, this.beatTime);
    } else if (!scrubbing) {
      this.playing = false;
      this.ui.setPlaying(false);
    }

    if (!this.qaMode) {
      recordEpisodeProgress(this.episode.id, clampedIdx, false);
    }

    // Render immediately so QA & scrubbing see exact updated frame
    this.stage.render();
  }

  _startVoiceForBeat(beat, offsetSec = 0) {
    this._voiceActive = false;
    this._voiceDone = false;
    this._voiceDoneAt = null;
    if (!beat || !this.playing || this.qaMode) return;

    const started = this.audio.playVoice(this.episode.id, beat.id, {
      offsetSec,
      rate: this.speed,
      text: beat.ttsText || beat.line || '',
      onEnd: (err) => {
        if (err) {
          this._voiceActive = false;
          this._voiceDone = false;
          return;
        }
        this._voiceDone = true;
        this._voiceDoneAt = this.beatTime;
      },
    });
    this._voiceActive = started;
  }

  _applyCast(beat) {
    const marks = this.set?.marks || {};
    const fallbackMark = Object.values(marks).find((m) => !m.seated) || Object.values(marks)[0] || { x: 0, y: 0, z: 0, facing: 0 };
    const castList = Array.isArray(beat.cast) ? beat.cast : [];
    const presentIds = new Set(castList.map((c) => c.id));

    // Hide absent actors
    for (const [id, a] of Object.entries(this.actors)) {
      if (!a?.root) continue;
      if (!presentIds.has(id)) {
        a.root.visible = false;
        a.setTalking?.(false, 0);
      }
    }

    // Pass 1: place visible actors, set pose/expr/prop
    for (const spec of castList) {
      const a = this.actors[spec.id];
      if (!a?.root) continue;
      const m = marks[spec.mark] || fallbackMark;
      const isSeated = Boolean(m.seated);
      const pose = normalizePoseForMark(spec.pose, isSeated);

      a.root.visible = true;
      a.path = null;
      a._sitT = null;
      a._rise = null;
      a._chair = null;
      a._seatCache = null;

      a.place({
        x: m.x ?? 0,
        y: m.y ?? 0,
        z: m.z ?? 0,
        facing: m.facing ?? 0,
      });

      a.setPose?.(pose);
      a.setExpr?.(spec.expr || null);
      if (typeof a.holdProp === 'function') {
        a.holdProp(spec.prop || null);
      }
    }

    // Pass 2: resolve character-to-character or board facing
    for (const spec of castList) {
      const a = this.actors[spec.id];
      if (!a?.root?.visible || !spec.face || spec.face === 'camera') continue;
      const m = marks[spec.mark] || fallbackMark;
      if (typeof spec.face === 'number') {
        a.face?.(spec.face);
      } else if (spec.face === 'board' && this.set?.board?.mesh) {
        const bp = new THREE.Vector3();
        this.set.board.mesh.getWorldPosition(bp);
        a.faceToward?.(bp);
      } else if (this.actors[spec.face]?.root?.visible) {
        a.faceToward?.(this.actors[spec.face].root.position);
      } else if (marks[spec.face]) {
        a.faceToward?.(marks[spec.face]);
      }
      // Lock seated actors on fixed seats to mark yaw (only headYaw turns)
      if (m.seated && a._onFixedSeat?.()) {
        a.targetYaw = null;
      }
    }
  }

  _applyCameraFacingAfterShot(beat) {
    if (!this._shot?.from?.pos || !Array.isArray(beat.cast)) return;
    const camPos = this._shot.from.pos;
    const marks = this.set?.marks || {};
    for (const spec of beat.cast) {
      if (spec.face !== 'camera') continue;
      const a = this.actors[spec.id];
      if (!a?.root?.visible) continue;
      const m = marks[spec.mark];
      if (m?.seated || (a.pose || '').startsWith('sit')) {
        // Turn head gently toward camera without twisting legs through furniture
        const dx = camPos.x - a.root.position.x;
        const dz = camPos.z - a.root.position.z;
        const cy = Math.atan2(dx, dz);
        const diff = Math.atan2(Math.sin(cy - a.root.rotation.y), Math.cos(cy - a.root.rotation.y));
        a.headYaw = clamp(diff, -0.68, 0.68);
        a.targetYaw = null;
      } else {
        a.faceToward?.(camPos);
      }
    }
  }

  // Turn standing speakers who face >80 deg away from camera to a 3/4 view (NEVER while seated!)
  _cheat(beat) {
    if (!beat.speaker || beat.speaker === 'narrator' || beat.cheat === false || !this._shot) return;
    const a = this.actors[beat.speaker];
    if (!a?.root?.visible) return;
    if (a.path) {
      this._cheatPending = beat;
      return;
    }
    const spec = (beat.cast || []).find((c) => c.id === beat.speaker);
    const m = spec ? this.set?.marks?.[spec.mark] : null;
    if (m?.seated || (a.pose || '').startsWith('sit') || a._sitT) return;

    this._cheatPending = null;
    const pos = this._shot.to?.pos || this._shot.from?.pos;
    if (!pos) return;
    const p = a.root.position;
    const cy = Math.atan2(pos.x - p.x, pos.z - p.z);
    const yaw = a.targetYaw ?? a.root.rotation.y;
    const diff = Math.atan2(Math.sin(cy - yaw), Math.cos(cy - yaw));
    if (Math.abs(diff) > 65 * D2R) {
      a.targetYaw = cy - Math.sign(diff || 1) * 32 * D2R;
    }
  }

  // ============================================================
  // Auto-Blocking Camera System (scoreShot + clearCam + board)
  // ============================================================
  _getCamBounds() {
    const b = this.set?.camBounds;
    if (b) {
      return {
        minX: b.minX ?? -4.5,
        maxX: b.maxX ?? 4.5,
        minY: b.minY ?? 0.65,
        maxY: b.maxY ?? 4.6,
        minZ: b.minZ ?? -3.5,
        maxZ: b.maxZ ?? 4.5,
      };
    }
    return { minX: -5, maxX: 5, minY: 0.65, maxY: 4.8, minZ: -4.5, maxZ: 5 };
  }

  _clampToBounds(pos, margin = 0.12) {
    const B = this._getCamBounds();
    return new THREE.Vector3(
      clamp(pos.x, B.minX + margin, B.maxX - margin),
      clamp(pos.y, B.minY + 0.05, B.maxY - 0.1),
      clamp(pos.z, B.minZ + margin, B.maxZ - margin)
    );
  }

  _inBounds(pos, margin = 0.08) {
    const B = this._getCamBounds();
    return (
      pos.x >= B.minX + margin &&
      pos.x <= B.maxX - margin &&
      pos.y >= B.minY &&
      pos.y <= B.maxY &&
      pos.z >= B.minZ + margin &&
      pos.z <= B.maxZ - margin
    );
  }

  // Chair-back lift (muxin clearCam): lifts camera cleanly above chair backs when hovering near seats
  _clearCam(pos, look = null) {
    const marks = this.set?.marks || {};
    let up = 0;
    for (const m of Object.values(marks)) {
      if (!m?.seated) continue;
      const d = Math.hypot(pos.x - (m.x ?? 0), pos.z - (m.z ?? 0));
      if (d < 1.05) {
        const w = clamp((1.05 - d) / 0.45, 0, 1);
        const minLiftY = (m.y ?? 0) + 1.32;
        if (pos.y < minLiftY) {
          up = Math.max(up, w * (minLiftY - pos.y));
        }
      }
    }
    if (up > 0) {
      pos.y = Math.min(this._getCamBounds().maxY - 0.1, pos.y + up);
      if (look) look.y += up * 0.25;
    }
    return pos;
  }

  cameraBlocked(pos) {
    for (const c of this.stage.colliders || []) {
      if (c.kind === 'opening' || c.kind === 'decor') continue;
      if (c.box && c.box.clone().expandByScalar(0.14).containsPoint(pos)) return true;
    }
    return false;
  }

  // 7-ray head visibility test against scene occluders and other visible actors
  headVisibility(pos, id, exclude = []) {
    const a = this.actors[id];
    if (!a?.root?.visible) return 0;
    const head = a.headWorld(new THREE.Vector3());
    const r = a.headR || 0.15;
    const pts = [
      [0, 0, 0],
      [r, 0, 0],
      [-r, 0, 0],
      [0, r, 0],
      [0, -r, 0],
      [0, 0, r * 0.6],
      [0, 0, -r * 0.6],
    ];
    let ok = 0;
    const others = Object.entries(this.actors)
      .filter(([oid, o]) => oid !== id && o?.root?.visible && !exclude.includes(oid))
      .map(([, o]) => o);

    for (const p of pts) {
      const tgt = head.clone().add(new THREE.Vector3(p[0], p[1], p[2]));
      const dir = tgt.clone().sub(pos);
      const len = dir.length();
      if (len < 0.05) continue;
      dir.divideScalar(len);
      _ray.set(pos, dir);
      _ray.far = Math.max(0.05, len - 0.06);
      const hits = _ray.intersectObjects(this.stage.occluders || [], false);
      let blocked = hits.length > 0;
      if (!blocked) {
        for (const o of others) {
          const c = o.root.position.clone().add(new THREE.Vector3(0, (o.height || 1.6) * 0.55, 0));
          const sph = new THREE.Sphere(c, Math.max(o.radius || 0.28, (o.height || 1.6) * 0.3));
          const hitP = _ray.ray.intersectSphere(sph, _v1);
          if (hitP && hitP.distanceTo(pos) < len - 0.06) {
            blocked = true;
            break;
          }
        }
      }
      if (!blocked) ok++;
    }
    return ok / pts.length;
  }

  scoreShot(pos, look, targets, { exclude = [], fov = 42, isWide = false } = {}) {
    if (!this._inBounds(pos, 0.06)) return -1e6;
    if (this.cameraBlocked(pos)) return -1e6;

    const cam = this._scratchCam;
    cam.fov = fov;
    cam.aspect = this.stage.camera.aspect || 16 / 9;
    cam.near = 0.05;
    cam.far = 600;
    cam.updateProjectionMatrix();
    cam.position.copy(pos);
    cam.lookAt(look);
    cam.updateMatrixWorld(true);

    let score = 0;
    let tDist = 0;

    // Never allow camera too close to any visible non-excluded actor
    for (const [id, a] of Object.entries(this.actors)) {
      if (!a?.root?.visible || exclude.includes(id)) continue;
      const p = a.root.position;
      const horiz = Math.hypot(pos.x - p.x, pos.z - p.z);
      const inBody = pos.y > p.y - 0.1 && pos.y < p.y + (a.height || 1.65) + 0.25;
      if (inBody && horiz < 0.92) score -= 45;
    }

    // Speaker (first target) should face camera cleanly
    if (targets.length && this.actors[targets[0]]?.root?.visible) {
      const a0 = this.actors[targets[0]];
      const hw = a0.headWorld(new THREE.Vector3());
      const yaw = a0.targetYaw ?? a0.root.rotation.y;
      const dx = pos.x - hw.x;
      const dz = pos.z - hw.z;
      const dl = Math.hypot(dx, dz) || 1;
      const dot = (Math.sin(yaw) * dx + Math.cos(yaw) * dz) / dl;
      score += dot < -0.15 ? -36 : dot < 0.1 ? -6 : dot * 7;
    }

    // Target head visibility + safe framing above subtitle box (#subBox)
    for (const id of targets) {
      const a = this.actors[id];
      if (!a?.root?.visible) continue;
      const hv = this.headVisibility(pos, id, exclude);
      score += hv >= 0.9 ? 20 : hv * 8 - 22;

      const head = a.headWorld(new THREE.Vector3());
      const hp = head.clone().project(cam);
      // Keep head well inside frame AND safely above bottom subtitle box (hp.y > -0.14)
      if (hp.z >= 1 || Math.abs(hp.x) > 0.82 || hp.y > 0.80 || hp.y < -0.16) {
        score -= 55;
      } else if (hp.y >= 0.02 && hp.y <= 0.58) {
        score += 6;
      }

      const r = a.headR || 0.15;
      const pTop = head.clone().add(new THREE.Vector3(0, r, 0)).project(cam);
      const pBot = head.clone().add(new THREE.Vector3(0, -r, 0)).project(cam);
      const headFrac = Math.abs(pTop.y - pBot.y) * 0.5;
      if (headFrac < 0.055) score -= isWide ? 8 : 16;

      tDist = Math.max(tDist, pos.distanceTo(a.root.position));
    }

    // Penalize stray-big, foreground big-heads, and edge-cut bystanders ("邊緣大頭") matching qa.js
    for (const [id, a] of Object.entries(this.actors)) {
      if (targets.includes(id) || exclude.includes(id) || !a?.root?.visible) continue;
      const d = Math.hypot(pos.x - a.root.position.x, pos.z - a.root.position.z);
      if (d < 1.05) {
        score -= 40;
        continue;
      }
      const bb = a.model ? new THREE.Box3().setFromObject(a.model) : null;
      if (!bb || bb.isEmpty()) continue;
      let behind = false;
      let rawMinX = Infinity, rawMaxX = -Infinity, rawMinY = Infinity, rawMaxY = -Infinity;
      for (const x of [bb.min.x, bb.max.x]) {
        for (const y of [bb.min.y, bb.max.y]) {
          for (const z of [bb.min.z, bb.max.z]) {
            const pr = _v3.set(x, y, z).project(cam);
            if (pr.z >= 1) behind = true;
            const nx = (pr.x + 1) * 0.5;
            const ny = (1 - pr.y) * 0.5;
            if (nx < rawMinX) rawMinX = nx;
            if (nx > rawMaxX) rawMaxX = nx;
            if (ny < rawMinY) rawMinY = ny;
            if (ny > rawMaxY) rawMaxY = ny;
          }
        }
      }
      if (behind) {
        if (pos.distanceTo(a.root.position) < 1.35) score -= 32;
        continue;
      }
      const minX = Math.max(0, rawMinX);
      const maxX = Math.min(1, rawMaxX);
      const minY = Math.max(0, rawMinY);
      const maxY = Math.min(1, rawMaxY);
      if (maxX <= minX || maxY <= minY) continue;
      const share = (maxX - minX) * (maxY - minY);
      if (share > 0.20) score -= 38;
      if (d < tDist - 0.25 && share > 0.055) score -= 38;
      const fullW = rawMaxX - rawMinX;
      const cut = fullW > 0 ? 1 - (maxX - minX) / fullW : 0;
      const hp2 = a.headWorld(_v2).project(cam);
      const headIn = Math.abs(hp2.x) < 1 && Math.abs(hp2.y) < 1 && hp2.z < 1;
      if (headIn && cut > 0.20 && cut < 0.95 && (rawMaxY - rawMinY) > 0.22) score -= 32;
    }

    return score;
  }

  _resolveBoardShot(s, beat) {
    const board = this.set?.board;
    const dist = clamp(Number(s?.dist) || 2.8, 2.0, 4.2);
    let pos, look;

    if (board?.getCameraFocus) {
      const f = board.getCameraFocus(dist);
      if (f) {
        pos = new THREE.Vector3(...f.pos);
        look = new THREE.Vector3(...f.look);
      }
    }
    if (!pos && board?.mesh) {
      board.mesh.updateMatrixWorld(true);
      look = new THREE.Vector3();
      board.mesh.getWorldPosition(look);
      const normal = new THREE.Vector3(0, 0, 1).transformDirection(board.mesh.matrixWorld).normalize();
      pos = look.clone().addScaledVector(normal, dist);
    }
    if (!pos) {
      const def = this.set?.defaultCam || { pos: [0, 1.9, 3.2], look: [0, 1.5, -2.8] };
      pos = new THREE.Vector3(...def.pos);
      look = new THREE.Vector3(...def.look);
    }

    // Slight downward aim shift so board sits cleanly above #subBox
    look.y -= 0.12;
    pos.y = Math.max(pos.y, look.y + 0.08);

    // Try slight lateral offsets to avoid blocking actors standing right in front of the board
    const right = new THREE.Vector3().subVectors(look, pos).cross(new THREE.Vector3(0, 1, 0)).normalize();
    const tries = [0, 0.45, -0.45, 0.85, -0.85];
    let bestPos = this._clampToBounds(pos);
    let bestScore = -1e9;
    const spk = beat.speaker && beat.speaker !== 'narrator' && this.actors[beat.speaker]?.root?.visible ? [beat.speaker] : [];

    for (const off of tries) {
      const cand = this._clampToBounds(pos.clone().addScaledVector(right, off));
      this._clearCam(cand);
      if (this.cameraBlocked(cand)) continue;
      let sc = -Math.abs(off) * 0.4;
      // Avoid being right inside any visible actor
      for (const a of Object.values(this.actors)) {
        if (!a?.root?.visible) continue;
        const d = Math.hypot(cand.x - a.root.position.x, cand.z - a.root.position.z);
        if (d < 0.95) sc -= 30;
      }
      if (spk.length) {
        const hv = this.headVisibility(cand, spk[0]);
        sc += hv * 6;
      }
      if (sc > bestScore) {
        bestScore = sc;
        bestPos = cand;
      }
    }

    return {
      from: { pos: bestPos, look },
      to: null,
      fov: s?.fov || 42,
      drift: 0.025,
      type: 'board',
    };
  }

  _resolveWideShot(s, beat) {
    const vis = Object.entries(this.actors).filter(([, a]) => a?.root?.visible);
    const def = this.set?.defaultCam || { pos: [0, 2.3, 4.0], look: [0, 1.2, -0.4], fov: 44 };
    const defPos = this._clampToBounds(new THREE.Vector3(...def.pos));
    const defLook = new THREE.Vector3(...def.look);
    const fov = s?.fov || def.fov || 44;

    const spkId =
      (beat.speaker && beat.speaker !== 'narrator' && this.actors[beat.speaker]?.root?.visible && beat.speaker) ||
      (s?.target && this.actors[s.target]?.root?.visible && s.target) ||
      null;

    // Blend look toward visible cast centroid (biasing toward active speaker) so room feels inhabited & faces sit above subtitle bar
    const centroid = new THREE.Vector3();
    if (vis.length) {
      for (const [, a] of vis) {
        centroid.add(a.headWorld(new THREE.Vector3()));
      }
      centroid.divideScalar(vis.length);
      if (spkId && this.actors[spkId]) {
        centroid.lerp(this.actors[spkId].headWorld(new THREE.Vector3()), 0.35);
      }
      centroid.y -= 0.36;
      defLook.lerp(centroid, 0.55);
    }

    const targets = spkId ? [spkId] : vis.slice(0, 2).map(([id]) => id);
    const baseDist = clamp(Number(s?.dist) || defPos.distanceTo(defLook), 2.8, 7.2);
    const baseYaw = Math.atan2(defPos.x - defLook.x, defPos.z - defLook.z);
    const tries = [0, 15, -15, 30, -30, 48, -48, 70, -70, 95, -95];
    const dists = [baseDist, baseDist * 1.18, baseDist * 0.85];

    let bestPos = defPos;
    let bestScore = this.scoreShot(defPos, defLook, targets, { fov, isWide: true }) + 1;

    for (const dd of tries) {
      for (const ds of dists) {
        const yaw = baseYaw + dd * D2R;
        const cand = this._clampToBounds(
          new THREE.Vector3(defLook.x + Math.sin(yaw) * ds, Math.max(defPos.y, 1.75), defLook.z + Math.cos(yaw) * ds)
        );
        this._clearCam(cand);
        const sc = this.scoreShot(cand, defLook, targets, { fov, isWide: true }) - Math.abs(dd) * 0.03;
        if (sc > bestScore) {
          bestScore = sc;
          bestPos = cand;
        }
      }
    }

    return {
      from: { pos: bestPos, look: defLook },
      to: null,
      fov,
      drift: s?.drift ?? 0.045,
      type: s?.type || 'wide',
    };
  }

  _resolveShot(s, beat) {
    const type = s?.type || 'medium';
    if (type === 'board') return this._resolveBoardShot(s, beat);
    if (type === 'wide' || type === 'establishing') return this._resolveWideShot(s, beat);

    const beatSpeaker =
      beat.speaker && beat.speaker !== 'narrator' && this.actors[beat.speaker]?.root?.visible
        ? beat.speaker
        : null;
    const who =
      (s?.target && this.actors[s.target]?.root?.visible && s.target) ||
      beatSpeaker ||
      Object.keys(this.actors).find((id) => this.actors[id]?.root?.visible);

    if (!who || !this.actors[who]) {
      return this._resolveWideShot(s, beat);
    }

    const a = this.actors[who];
    const head = a.headWorld(new THREE.Vector3());
    let otherId = s?.other && this.actors[s.other]?.root?.visible ? s.other : null;
    // If beat.speaker is visible on set and distinct from camera target, auto-frame both in a clean two-shot!
    let effType = type;
    if (beatSpeaker && beatSpeaker !== who && otherId !== beatSpeaker) {
      otherId = beatSpeaker;
      if (effType !== 'ots') effType = 'two';
    }
    const sideSign = s?.side === -1 || s?.side === 'left' ? -1 : 1;
    const fov = s?.fov || 42;

    // Aim slightly below head so speaker's face rests cleanly in upper-middle frame above #subBox
    let lookP = head.clone().add(new THREE.Vector3(0, effType === 'close' ? -0.14 : -0.34, 0));
    let dist = Number(s?.dist) || (effType === 'close' ? 1.65 : effType === 'medium' ? 2.45 : 2.8);
    let h = effType === 'close' ? 0.02 : 0.16;
    let baseYaw = (a.targetYaw ?? a.root.rotation.y) + sideSign * 22 * D2R;
    let targets = beatSpeaker && beatSpeaker !== who ? [beatSpeaker, who] : [who];
    let exclude = [];

    if (effType === 'two' && otherId) {
      const bHead = this.actors[otherId].headWorld(new THREE.Vector3());
      lookP = head.clone().add(bHead).multiplyScalar(0.5).add(new THREE.Vector3(0, -0.3, 0));
      const dx = bHead.x - head.x;
      const dz = bHead.z - head.z;
      const sep = Math.hypot(dx, dz);
      dist = Math.max(Number(s?.dist) || 0, Math.max(2.35, sep * 1.45 + 1.25));
      baseYaw = Math.atan2(dx, dz) + sideSign * (Math.PI / 2);
      targets = beatSpeaker === otherId ? [otherId, who] : [who, otherId];
    } else if (effType === 'ots' && otherId) {
      const fHead = this.actors[otherId].headWorld(new THREE.Vector3());
      const dir = new THREE.Vector3(head.x - fHead.x, 0, head.z - fHead.z);
      if (dir.lengthSq() > 0.04) {
        dir.normalize();
        const sideVec = new THREE.Vector3(dir.z, 0, -dir.x).multiplyScalar(sideSign * 0.56);
        const otsPos = this._clampToBounds(
          fHead.clone().sub(dir.clone().multiplyScalar(1.1)).add(sideVec).add(new THREE.Vector3(0, 0.18, 0))
        );
        this._clearCam(otsPos, lookP);
        if (!this.cameraBlocked(otsPos) && this.headVisibility(otsPos, who, [otherId]) >= 0.85) {
          return {
            from: { pos: otsPos, look: lookP },
            to: null,
            fov,
            drift: 0.03,
            type: 'ots',
            auto: { who, exclude: [otherId] },
          };
        }
      }
      // If OTS is blocked by wall/furniture, smoothly fall through into 13-yaw x 3-dist auto-blocking!
      exclude = [otherId];
      baseYaw = Math.atan2(fHead.x - head.x, fHead.z - head.z) + sideSign * 24 * D2R;
    }

    // 13-yaw x 4-dist auto-blocking search (atari-moment-theatre proven pattern)
    const tries = [0, 15, -15, 30, -30, 45, -45, 60, -60, 80, -80, 100, -100, 130, -130];
    const dists = [dist, dist * 1.25, Math.max(1.25, dist * 0.85), dist * 1.45];
    let bestPos = null;
    let bestScore = -1e9;

    for (const dd of tries) {
      for (const ds of dists) {
        const yaw = baseYaw + dd * D2R;
        const cand = new THREE.Vector3(
          lookP.x + Math.sin(yaw) * ds,
          clamp(head.y + h, this._getCamBounds().minY + 0.1, this._getCamBounds().maxY - 0.15),
          lookP.z + Math.cos(yaw) * ds
        );
        this._clearCam(cand);
        const sc =
          this.scoreShot(cand, lookP, targets, { exclude, fov }) -
          Math.abs(dd) * 0.015 -
          Math.abs(ds - dist) * 0.12;
        if (sc > bestScore) {
          bestScore = sc;
          bestPos = cand;
        }
      }
    }

    if (!bestPos || bestScore < -5e5) {
      bestPos = this._clampToBounds(
        new THREE.Vector3(lookP.x + Math.sin(baseYaw) * dist, head.y + h, lookP.z + Math.cos(baseYaw) * dist)
      );
      this._clearCam(bestPos);
    }

    return {
      from: { pos: bestPos, look: lookP },
      to: null,
      fov,
      drift: type === 'close' ? 0.025 : 0.04,
      type,
      auto: { who, exclude },
    };
  }

  _evalCam(dt, snap = false) {
    const S = this._shot;
    if (!S?.from) return;

    const entry = this.timeline[this.beatIndex];
    const dur = Math.max(1, entry?.dur || 6);
    const pos = this.cam.pos.copy(S.from.pos);
    const look = this.cam.look.copy(S.from.look);

    // Safe slow push-in drift (only when midpoint & endpoint are clear & inside bounds!)
    const drift = S.drift ?? 0;
    if (drift > 0) {
      const delta = _v1.copy(look).sub(pos);
      const amt = Math.min(0.45, delta.length() * drift);
      delta.normalize().multiplyScalar(amt);
      if (S._driftOk === undefined) {
        const mid = pos.clone().addScaledVector(delta, 0.5);
        const end = pos.clone().add(delta);
        S._driftOk =
          this._inBounds(mid) &&
          this._inBounds(end) &&
          !this.cameraBlocked(mid) &&
          !this.cameraBlocked(end);
      }
      if (S._driftOk) {
        const kl = clamp(this.beatTime / dur, 0, 1);
        pos.addScaledVector(delta, kl * kl * (3 - 2 * kl));
      }
    }

    const cam = this.stage.camera;

    // Handle smooth return from Free-Look Orbit back to Director shot
    if (this._returnAnim) {
      this._returnAnim.t += dt;
      const k = easeOutCubic(this._returnAnim.t / this._returnAnim.dur);
      cam.position.lerpVectors(this._returnAnim.fromPos, pos, k);
      const curLook = _v2.lerpVectors(this._returnAnim.fromLook, look, k);
      cam.lookAt(curLook);
      if (this._returnAnim.t >= this._returnAnim.dur) {
        this._returnAnim = null;
      }
    } else {
      cam.position.copy(pos);
      cam.lookAt(look);
    }

    const targetFov = S.fov || 42;
    if (cam.fov !== targetFov) {
      cam.fov = targetFov;
      cam.updateProjectionMatrix();
    }

    this._updateDepthOfField(snap);
  }

  _updateDepthOfField(snap = false) {
    const fx = this.stage.fx;
    if (!fx?.focus) return;
    const beat = this.beats[this.beatIndex];
    const type = beat?.cam?.type || 'medium';
    const cam = this.stage.camera;

    let p = this.cam.look;
    const personStrength = { close: 1.4, ots: 1.15, medium: 0.9, two: 0.7 }[type];
    const focusId = beat?.cam?.target || (beat?.speaker !== 'narrator' ? beat?.speaker : null);
    if (personStrength && focusId && this.actors[focusId]?.root?.visible) {
      p = this.actors[focusId].headWorld(_fv);
    }
    const dist = Math.max(0.7, cam.position.distanceTo(p));
    const base = type === 'board' ? 0 : personStrength ?? 0.3;
    fx.focus.dist = dist;
    fx.focus.aperture = base * 0.0009 * Math.min(1, 3 / dist);
    if (snap || this.beatTime < 0.05) fx.focus.snap = true;
  }

  // ============================================================
  // Bounded Free-Look Orbit (muxin style, clamped to set.camBounds)
  // ============================================================
  _roomReach(origin, dir) {
    const B = this._getCamBounds();
    const lo = [B.minX + 0.12, B.minY + 0.05, B.minZ + 0.12];
    const hi = [B.maxX - 0.12, B.maxY - 0.1, B.maxZ - 0.12];
    const o = [origin.x, origin.y, origin.z];
    const d = [dir.x, dir.y, dir.z];
    let m = 1e9;
    for (let i = 0; i < 3; i++) {
      if (d[i] > 1e-6) m = Math.min(m, (hi[i] - o[i]) / d[i]);
      else if (d[i] < -1e-6) m = Math.min(m, (lo[i] - o[i]) / d[i]);
    }
    return Math.max(0.35, m);
  }

  _clampOrbitPivot(v) {
    const B = this._getCamBounds();
    const padX = Math.min(0.65, (B.maxX - B.minX) * 0.18);
    const padZ = Math.min(0.65, (B.maxZ - B.minZ) * 0.18);
    v.x = clamp(v.x, B.minX + padX, B.maxX - padX);
    v.y = clamp(v.y, Math.max(0.5, B.minY), Math.min(3.2, B.maxY - 0.4));
    v.z = clamp(v.z, B.minZ + padZ, B.maxZ - padZ);
    return v;
  }

  _applyOrbitCam() {
    const o = this._orbit;
    this._clampOrbitPivot(o.tgt);
    let pitch = clamp(o.pitch, -0.25, 1.32);
    const dirOf = (pt) =>
      new THREE.Vector3(Math.sin(o.yaw) * Math.cos(pt), Math.sin(pt), Math.cos(o.yaw) * Math.cos(pt));

    let dir = dirOf(pitch);
    let reach = this._roomReach(o.tgt, dir);
    const want = Math.min(o.dist, 2.4);
    while (reach < want && pitch < 1.32) {
      pitch = Math.min(1.32, pitch + 0.05);
      dir = dirOf(pitch);
      reach = this._roomReach(o.tgt, dir);
    }

    const d = clamp(Math.min(o.dist, reach - 0.05), 0.9, 12.0);
    const pos = this._clampToBounds(o.tgt.clone().addScaledVector(dir, d), 0.1);
    this._clearCam(pos);

    this.stage.camera.position.copy(pos);
    this.stage.camera.lookAt(o.tgt);
  }

  setFreeCam(enabled, override = null) {
    const on = !!enabled;
    if (on) {
      this._returnAnim = null;
      if (!this.freeCam) {
        // Seed orbit cleanly from current camera pose
        const camPos = this.stage.camera.position.clone();
        const tgt = this._clampOrbitPivot(this.cam.look.clone());
        const diff = camPos.clone().sub(tgt);
        const dist = clamp(diff.length(), 1.2, 11.0);
        this._orbit.tgt.copy(tgt);
        this._orbit.dist = dist;
        this._orbit.yaw = Math.atan2(diff.x, diff.z);
        this._orbit.pitch = clamp(Math.asin(clamp(diff.y / dist, -0.95, 0.95)), -0.2, 1.3);
      }
      if (override && typeof override === 'object') {
        if (typeof override.yaw === 'number') this._orbit.yaw = override.yaw;
        if (typeof override.pitch === 'number') this._orbit.pitch = override.pitch;
        if (typeof override.dist === 'number') this._orbit.dist = clamp(override.dist, 1.0, 12.0);
        if (Array.isArray(override.tgt)) this._orbit.tgt.set(...override.tgt);
      }
      this.freeCam = true;
      this.ui.setFreeCam(true);
      this._applyOrbitCam();
      this.stage.render();
    } else if (this.freeCam) {
      this.returnToDirectorCam();
    }
  }

  returnToDirectorCam() {
    if (!this.freeCam) return;
    this._returnAnim = {
      fromPos: this.stage.camera.position.clone(),
      fromLook: this._orbit.tgt.clone(),
      t: 0,
      dur: 0.55,
    };
    this.freeCam = false;
    this.ui.setFreeCam(false);
    this.audio.playSfx('clean-whoosh', { vol: 0.55 });
  }

  _bindCanvasOrbit() {
    const cv = this.stage.canvas;
    const pts = new Map();
    let drag = null;
    let pinch = null;

    cv.addEventListener('contextmenu', (e) => e.preventDefault());

    cv.addEventListener('pointerdown', (e) => {
      if (e.button === 1) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        if (!this.freeCam) this.setFreeCam(true);
        pinch = { d0: Math.hypot(a[0] - b[0], a[1] - b[1]), dist0: this._orbit.dist };
        drag = null;
        return;
      }
      const isPan = e.button === 2 || e.shiftKey;
      drag = {
        id: e.pointerId,
        x0: e.clientX,
        y0: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        moved: false,
        isPan,
      };
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (_) {}
    });

    cv.addEventListener('pointermove', (e) => {
      if (pts.has(e.pointerId)) {
        pts.set(e.pointerId, [e.clientX, e.clientY]);
      }
      if (pinch && pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        this._orbit.dist = clamp((pinch.dist0 * pinch.d0) / Math.max(12, d), 1.1, 11.5);
        this._applyOrbitCam();
        return;
      }
      if (!drag || drag.id !== e.pointerId) return;

      const totalMove = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0);
      if (!drag.moved && totalMove < 6) return;
      if (!drag.moved) {
        drag.moved = true;
        cv.classList.add('is-dragging');
        if (!this.freeCam) this.setFreeCam(true);
      }

      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;

      if (drag.isPan) {
        const panScale = 0.003 * Math.max(1.5, this._orbit.dist);
        const right = new THREE.Vector3(Math.cos(this._orbit.yaw), 0, -Math.sin(this._orbit.yaw));
        const forward = new THREE.Vector3(-Math.sin(this._orbit.yaw), 0, -Math.cos(this._orbit.yaw));
        this._orbit.tgt.addScaledVector(right, -dx * panScale);
        this._orbit.tgt.addScaledVector(forward, dy * panScale);
        this._clampOrbitPivot(this._orbit.tgt);
      } else {
        this._orbit.yaw -= dx * 0.0065;
        this._orbit.pitch = clamp(this._orbit.pitch + dy * 0.005, -0.22, 1.32);
      }
      this._applyOrbitCam();
    });

    const endPtr = (e) => {
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch = null;
      if (drag && drag.id === e.pointerId) {
        cv.classList.remove('is-dragging');
        try {
          cv.releasePointerCapture(e.pointerId);
        } catch (_) {}
        drag = null;
      }
    };

    cv.addEventListener('pointerup', endPtr);
    cv.addEventListener('pointercancel', endPtr);

    cv.addEventListener(
      'wheel',
      (e) => {
        if (this.checkpoints.isOpen) return;
        e.preventDefault();
        if (!this.freeCam) this.setFreeCam(true);
        this._orbit.dist = clamp(this._orbit.dist * Math.exp(e.deltaY * 0.0012), 1.1, 11.5);
        this._applyOrbitCam();
      },
      { passive: false }
    );
  }

  // ============================================================
  // Split-Screen Interactive Framing (act5 setViewOffset)
  // ============================================================
  setSplitView(active, panelW = 440) {
    this._split.active = !!active;
    this._split.panelW = panelW || 440;
    this._recomputeSplitTarget();
    this.ui.setCheckpointActive(this._split.active);
  }

  _recomputeSplitTarget() {
    const W = Math.max(1, window.innerWidth);
    const H = Math.max(1, window.innerHeight);
    if (!this._split.active) {
      this._split.tgtX = 0;
      this._split.tgtY = 0;
      return;
    }
    if (W <= 760) {
      // Mobile bottom sheet occupies bottom ~54%: shift 3D viewport focus upward cleanly
      this._split.tgtX = 0;
      this._split.tgtY = H * 0.22;
    } else {
      // Desktop right panel: shift 3D viewport focus cleanly to the unobstructed left half
      const pw = Math.min(this._split.panelW || 440, W * 0.48);
      this._split.tgtX = pw / 2;
      this._split.tgtY = 0;
    }
  }

  _applySplitView(dt) {
    const sp = this._split;
    const k = dt > 0 ? 1 - Math.exp(-dt * 10) : 1;
    sp.curX += (sp.tgtX - sp.curX) * k;
    sp.curY += (sp.tgtY - sp.curY) * k;

    const cam = this.stage.camera;
    const W = Math.max(1, this.stage.canvas.clientWidth || window.innerWidth);
    const H = Math.max(1, this.stage.canvas.clientHeight || window.innerHeight);

    if (Math.abs(sp.curX) > 0.5 || Math.abs(sp.curY) > 0.5) {
      cam.setViewOffset(W, H, sp.curX, sp.curY, W, H);
      cam.updateProjectionMatrix();
    } else if (cam.view && cam.view.enabled) {
      sp.curX = 0;
      sp.curY = 0;
      cam.clearViewOffset();
      cam.updateProjectionMatrix();
    }
  }

  _bindResizeSplit() {
    window.addEventListener('resize', () => {
      this._recomputeSplitTarget();
      this._applySplitView(0);
    });
  }

  // ============================================================
  // Interactive Checkpoints & Episode Completion
  // ============================================================
  openCheckpoint(beatIdxOrCp = null) {
    let cp = null;
    if (beatIdxOrCp && typeof beatIdxOrCp === 'object') {
      cp = beatIdxOrCp;
    } else if (typeof beatIdxOrCp === 'number') {
      cp = this.beats[beatIdxOrCp]?.checkpoint || null;
    } else {
      cp = this.beats[this.beatIndex]?.checkpoint || null;
    }
    if (!cp) return false;

    this.pause();
    this.checkpoints.open(cp, {
      episode: this.episode,
      onContinue: () => {
        this.setSplitView(false);
        this.ui.refreshCheckpointMarkers();
        if (this.beatIndex + 1 < this.beats.length) {
          this.gotoBeat(this.beatIndex + 1, { play: true });
        } else {
          this._finishEpisode();
        }
      },
    });
    this.setSplitView(true, this.checkpoints.panelWidth);
    this._applySplitView(0);
    this.stage.render();
    return true;
  }

  closeCheckpoint({ resume = false } = {}) {
    this.checkpoints.close({ resume });
    this.setSplitView(false);
  }

  _finishEpisode() {
    this.pause();
    this.ended = true;
    this.audio.setBgm('none');
    recordEpisodeProgress(this.episode.id, this.beats.length - 1, true);
    this.onEnd?.();
  }

  // ============================================================
  // Frame Update Loop & Deterministic frameData(t)
  // ============================================================
  update(rawDt) {
    const dt = Math.min(0.05, Math.max(0, rawDt));
    const entry = this.timeline[this.beatIndex];
    const beat = entry?.beat;

    // Advance beat clock when playing
    if (this.playing && !this.checkpoints.isOpen && !this.ended && entry) {
      const scaledDt = dt * this.speed;
      this.beatTime += scaledDt;
      this.t = this.beatTime;

      // Gentle drift sync when studio voiceover is active
      if (this._voiceActive && !this._voiceDone) {
        const vp = this.audio.voiceProgress();
        if (vp.studioActive && vp.dur > 0.2) {
          const drift = vp.cur - this.beatTime;
          if (Math.abs(drift) > 0.35) this.beatTime = vp.cur;
          else this.beatTime += drift * 0.08;
          this.t = this.beatTime;
        }
      }

      this.globalTime = clamp(entry.t0 + this.beatTime, 0, this.totalDuration);
      this.ui.updateTime(this.globalTime, this.totalDuration, this.beatIndex, this.beats.length);

      // Determine whether this beat is done
      const voiceFinished = !this._voiceActive || (this._voiceDone && this.beatTime - (this._voiceDoneAt ?? 0) >= 0.35);
      const timeFinished = this.beatTime >= entry.dur;
      if (timeFinished && voiceFinished) {
        if (
          this.mode === 'interactive' &&
          beat?.checkpoint &&
          !this._triggeredCpBeats.has(this.beatIndex)
        ) {
          this._triggeredCpBeats.add(this.beatIndex);
          this.openCheckpoint(beat.checkpoint);
        } else if (this.beatIndex + 1 < this.beats.length) {
          this.gotoBeat(this.beatIndex + 1, { play: true });
        } else {
          this._finishEpisode();
        }
      }
    }

    // Drive live lip-sync energy (300-3400 Hz audio analyser or gentle guided-text modulation)
    const nowSec = performance.now() / 1000;
    const spk = beat?.speaker;
    let energy = 0;
    if (this.playing && !this.checkpoints.isOpen && beat?.line) {
      const liveE = this.audio.getSpeechEnergy(nowSec);
      if (liveE > 0.02) {
        energy = liveE;
      } else if (!this._voiceActive) {
        // Gentle conversational rhythm during guided-text playback
        const talkWindow = this.beatTime < (entry?.dur || 5) - 0.55;
        energy = talkWindow ? 0.35 + 0.32 * Math.abs(Math.sin(nowSec * 9.5)) : 0;
      }
    }
    this.ui.setSpeaking(energy > 0.05);

    for (const [id, a] of Object.entries(this.actors)) {
      if (!a?.root?.visible) continue;
      const isSpk = id === spk && energy > 0.05;
      if (typeof a.setTalking === 'function') {
        a.setTalking(isSpk, isSpk ? energy : 0);
      } else {
        a.talking = isSpk;
      }
      a.update?.(dt);
    }

    // Per-frame set animations (blinking clock, gentle ambient props)
    if (Array.isArray(this.set?.anim)) {
      for (const fn of this.set.anim) {
        try {
          fn(this.beatTime, dt, this);
        } catch (_) {}
      }
    }

    // Camera update
    if (this.freeCam) {
      this._applyOrbitCam();
    } else {
      this._evalCam(dt);
    }

    // Split-screen view offset interpolation
    this._applySplitView(dt);
  }

  startLoop() {
    if (this._rafId) return;
    this._lastNow = performance.now();
    const tick = (now) => {
      this._rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0, (now - this._lastNow) / 1000));
      this._lastNow = now;
      if (!this.pausedLoop) {
        this.update(dt);
      }
      this.stage.render();
    };
    this._rafId = requestAnimationFrame(tick);
  }

  stopLoop() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
  }

  async frameData(t) {
    const prevPaused = this.pausedLoop;
    this.pausedLoop = true;
    await this.seekTime(t, { play: false, scrubbing: true });
    this.update(0.016);
    this.stage.render();
    const dataUrl = this.stage.canvas.toDataURL('image/png');
    this.pausedLoop = prevPaused;
    return dataUrl;
  }
}

// High-level episode boot helper used by watch.html
export async function bootEpisode({
  episode,
  episodesMeta = [],
  canvas,
  app,
  gateEl,
  endCardEl,
  startBeat = 0,
  mode = 'interactive',
  qaMode = false,
  base = './',
}) {
  const stage = new Stage(canvas);
  const audio = new AudioEngine({ base });

  let dir = null;

  const checkpoints = new CheckpointEngine({
    container: app,
    audio,
    qaMode,
    onOpen: (panelW) => dir?.setSplitView(true, panelW),
    onClose: () => dir?.setSplitView(false),
    onAnswered: () => ui.refreshCheckpointMarkers(),
  });

  const ui = new TheatreUI({
    app,
    episode,
    episodesMeta,
    qaMode,
    callbacks: {
      onTogglePlay: () => dir?.togglePlay(),
      onPrevBeat: () => dir?.prevBeat(),
      onNextBeat: () => dir?.nextBeat(),
      onGotoBeat: (idx) => dir?.gotoBeat(idx, { play: dir.playing }),
      onSeekTime: (t, opts) => dir?.seekTime(t, opts),
      onSetSpeed: (rate) => dir?.setSpeed(rate),
      onCycleSound: () => audio.cycleSoundMode(),
      onToggleMode: () => dir?.toggleMode(),
      onReturnDirectorCam: () => dir?.returnToDirectorCam(),
      onJumpToCheckpoint: async (idx) => {
        await dir?.gotoBeat(idx, { play: false });
        dir?.openCheckpoint(idx);
      },
      onVoiceBadgeClick: () => {
        const studioLoaded = audio.hasStudioVoiceForEpisode(episode.id, episode.beats);
        if (studioLoaded) return;
        audio.setWebSpeechEnabled(!audio.webSpeechEnabled);
        if (audio.webSpeechEnabled && dir?.playing) {
          const b = dir.beats[dir.beatIndex];
          if (b) dir._startVoiceForBeat(b, 0);
        }
      },
    },
  });

  dir = new Director({
    stage,
    episode,
    episodesMeta,
    audio,
    checkpoints,
    ui,
    mode,
    qaMode,
  });

  await dir.init();

  // Wire episode completion card
  const nextEpisode = episodesMeta.find((e) => Number(e.number) === Number(episode.number) + 1) || null;
  dir.onEnd = () => {
    ui.showEndCard(endCardEl, {
      nextEpisode,
      onReplay: () => dir.gotoBeat(0, { play: true }),
    });
  };

  // Load opening beat immediately behind the start gate so canvas looks alive!
  await dir.gotoBeat(startBeat, { play: false });
  dir.startLoop();

  // Build window.__THEATRE__ QA & automation API
  const theatreHandle = {
    THREE,
    stage,
    get set() {
      return dir.set;
    },
    get actors() {
      return dir.actors;
    },
    dir,
    episode,
    audio,
    checkpoints,
    ui,
    ready: true,
    gotoBeat: async (idx, opts = {}) => {
      if (gateEl) gateEl.classList.add('gone');
      await dir.gotoBeat(idx, opts);
      return dir.getState();
    },
    goto: async (idx, opts = {}) => {
      if (gateEl) gateEl.classList.add('gone');
      await dir.gotoBeat(idx, opts);
      return dir.getState();
    },
    seekTime: async (t, opts = {}) => {
      if (gateEl) gateEl.classList.add('gone');
      await dir.seekTime(t, opts);
      return dir.getState();
    },
    step: (sec = 0.5, n = 10) => {
      const steps = Math.max(1, Number(n) || 1);
      const dt = (Number(sec) || 0.016) / steps;
      for (let k = 0; k < steps; k++) dir.update(dt);
      stage.render();
      return dir.getState();
    },
    pause: (v = true) => {
      dir.pausedLoop = !!v;
      if (v) dir.pause();
    },
    getState: () => dir.getState(),
    metrics: () => (qaMod.metrics ? qaMod.metrics(theatreHandle) : { beat: dir.beats[dir.i]?.id, i: dir.i, issues: [] }),
    clipScan: (opt) => (qaMod.clipScan ? qaMod.clipScan(theatreHandle, opt) : []),
    seatScan: () => (qaMod.seatScan ? qaMod.seatScan(theatreHandle) : []),
    frameData: (t) => dir.frameData(t),
    setFreeCam: (on, override) => {
      dir.setFreeCam(on, override);
      return dir.getState();
    },
    openCheckpoint: (arg) => dir.openCheckpoint(arg),
    closeCheckpoint: (opts) => dir.closeCheckpoint(opts),
  };

  window.__THEATRE__ = theatreHandle;
  if (typeof qaMod.attachQA === 'function') {
    qaMod.attachQA(() => ({ stage, set: dir.set, actors: dir.actors, dir }));
  }

  // Gate handling (?qa=1 skips gate cleanly for automated Playwright verification)
  if (qaMode) {
    if (gateEl) {
      gateEl.classList.add('gone');
      gateEl.hidden = true;
    }
    dir.pause();
  } else if (gateEl) {
    ui.populateGate(gateEl, {
      initialMode: mode,
      onStart: (chosenMode) => {
        audio.unlock();
        dir.setMode(chosenMode);
        dir.gotoBeat(startBeat, { play: true });
      },
    });
  }

  document.body.classList.add('loaded');
  return theatreHandle;
}
