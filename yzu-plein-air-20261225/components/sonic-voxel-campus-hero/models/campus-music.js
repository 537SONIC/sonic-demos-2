// 3D 校園背景音樂（2026-10-18 17:21 Sonic 指示：五首無歌詞純音樂，依時點推送，可自選，預設關閉）。
// 曲子以 Google Gemini API（lyria-3.5）預先生成，放在 SONIC-downloads Release，網頁只播放檔案、不呼叫任何 API，也不含金鑰。
// 檔案清單與 SHA-256：campus-music-audio-v1.0.0.manifest.json（同一個 Release）。
const RELEASE = 'https://github.com/537SONIC/SONIC-downloads/releases/download/campus-music-audio-v1.0.0/';

export const MUSIC_TRACKS = [
  { id: 'dawn', title: '晨光', note: '阿卡貝拉哼唱', from: 5, to: 8 },
  { id: 'morning', title: '上課鐘聲', note: '鋼琴與木琴', from: 8, to: 12 },
  { id: 'lunch', title: '午休廣場', note: '烏克麗麗與拍手', from: 12, to: 13.5 },
  { id: 'evening', title: '林蔭夕照', note: '爵士吉他', from: 13.5, to: 19 },
  { id: 'night', title: '夜讀燈光', note: '鋼琴與遠方哼唱', from: 19, to: 29 },
].map((track) => ({ ...track, url: `${RELEASE}campus-music-${track.id}.mp3` }));

export function trackForHours(hours) {
  const h = ((hours % 24) + 24) % 24;
  const shifted = h < 5 ? h + 24 : h;
  return MUSIC_TRACKS.find((track) => shifted >= track.from && shifted < track.to) ?? MUSIC_TRACKS[4];
}

const VOLUME = .42;
const FADE = 2.4;

// extraTracks：其他可選的曲目（3D 校園實驗室的節日曲）；override：「依時段自動」時優先播放的曲目（例如今天的節日曲）。
export function createCampusMusic({ onChange = () => {}, extraTracks = [] } = {}) {
  let override = null;
  let mode = 'off'; // off | auto | 曲目 id
  let hours = 12;
  let current = null; // { track, audio }
  let blocked = false;
  const fading = new Set();

  function makeAudio(track) {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.loop = true;
    audio.volume = 0;
    audio.src = track.url;
    audio.addEventListener('error', () => onChange({ type: 'error', track }));
    return audio;
  }

  function fadeTo(audio, target, seconds, done) {
    const start = audio.volume;
    const t0 = performance.now();
    const item = { audio };
    fading.add(item);
    const step = () => {
      if (!fading.has(item)) return;
      const k = Math.min(1, (performance.now() - t0) / (seconds * 1000));
      audio.volume = Math.max(0, Math.min(1, start + (target - start) * k));
      if (k < 1) requestAnimationFrame(step);
      else { fading.delete(item); done?.(); }
    };
    // 背景分頁時 requestAnimationFrame 會暫停，以計時器補一次
    window.setTimeout(() => { if (fading.has(item)) { audio.volume = target; fading.delete(item); done?.(); } }, seconds * 1000 + 400);
    requestAnimationFrame(step);
  }

  function stopCurrent() {
    if (!current) return;
    const { audio } = current;
    current = null;
    fadeTo(audio, 0, FADE * .6, () => { audio.pause(); audio.removeAttribute('src'); audio.load(); });
  }

  function wantedTrack() {
    if (mode === 'off') return null;
    if (mode === 'auto') return override ?? trackForHours(hours);
    return [...MUSIC_TRACKS, ...extraTracks].find((track) => track.id === mode) ?? null;
  }

  function sync() {
    const track = wantedTrack();
    if (!track) {
      stopCurrent();
      return;
    }
    if (current?.track === track) {
      if (current.audio.paused && !document.hidden) play(current);
      return;
    }
    stopCurrent();
    current = { track, audio: makeAudio(track) };
    play(current);
    onChange({ type: 'track', track, mode });
  }

  function play(entry) {
    entry.audio.play().then(() => {
      blocked = false;
      fadeTo(entry.audio, VOLUME, FADE);
    }).catch(() => {
      // 瀏覽器要求使用者先互動才能出聲：下一次點擊畫面時再試
      blocked = true;
      onChange({ type: 'blocked', track: entry.track });
    });
  }

  function retryAfterGesture() {
    if (blocked && current) play(current);
  }
  window.addEventListener('pointerdown', retryAfterGesture, true);
  window.addEventListener('keydown', retryAfterGesture, true);

  document.addEventListener('visibilitychange', () => {
    if (!current) return;
    if (document.hidden) current.audio.pause();
    else play(current);
  });

  return {
    get mode() { return mode; },
    get track() { return current?.track ?? null; },
    get audio() { return current?.audio ?? null; },
    setMode(next) {
      mode = next;
      sync();
    },
    setOverride(track) {
      override = track ?? null;
      if (mode === 'auto') sync();
    },
    setHours(next) {
      hours = next;
      if (mode === 'auto') sync();
    },
  };
}
