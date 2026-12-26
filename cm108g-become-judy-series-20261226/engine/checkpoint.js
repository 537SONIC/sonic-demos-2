// CM108G Interactive Checkpoint Engine & Learning Passport
// Supports all 4 canonical checkpoint types: choice, judyCompare, cashSim, faceOff
// Persists progress to localStorage (cm108g_series_passport_v1) and exports
// student study notes & decision logs as clean Markdown (.md).

export const PASSPORT_KEY = 'cm108g_series_passport_v1';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtNT(n) {
  const num = Number(n) || 0;
  const sign = num < 0 ? '-' : '';
  return `${sign}NT$${Math.abs(Math.round(num)).toLocaleString('en-US')}`;
}

function fmtNTShort(n) {
  const num = Number(n) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 1000 && abs % 1000 === 0) return `${sign}NT$${abs / 1000}K`;
  return fmtNT(num);
}

// Deterministic hash in [0, 99] for repeatable Face-Off outcome demonstrations
function seededPercent(key) {
  let h = 2166136261;
  const str = String(key || 'cm108g');
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % 100;
}

function normalizeProb(opt) {
  const raw = opt.probAccept ?? opt.prob ?? opt.acceptProb;
  if (Array.isArray(raw)) {
    const a = raw[0] <= 1 ? Math.round(raw[0] * 100) : Math.round(raw[0]);
    const c = raw[1] <= 1 ? Math.round(raw[1] * 100) : Math.round(raw[1]);
    const r = Math.max(0, 100 - a - c);
    return { accept: a, cond: c, reject: r };
  }
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const a = raw <= 1 ? Math.round(raw * 100) : Math.round(raw);
    const rem = Math.max(0, 100 - a);
    const c = Math.round(rem * 0.42);
    const r = Math.max(0, 100 - a - c);
    return { accept: a, cond: c, reject: r };
  }
  // Safe default based on isBest
  if (opt.isBest) return { accept: 74, cond: 18, reject: 8 };
  return { accept: 22, cond: 28, reject: 50 };
}

export function loadPassport() {
  const empty = { version: 1, episodes: {}, checkpoints: {}, lastEpisodeId: null };
  try {
    const raw = localStorage.getItem(PASSPORT_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return empty;
    return {
      version: 1,
      episodes: parsed.episodes && typeof parsed.episodes === 'object' ? parsed.episodes : {},
      checkpoints:
        parsed.checkpoints && typeof parsed.checkpoints === 'object' ? parsed.checkpoints : {},
      lastEpisodeId: parsed.lastEpisodeId || null,
    };
  } catch (_) {
    return empty;
  }
}

export function savePassport(p) {
  try {
    localStorage.setItem(PASSPORT_KEY, JSON.stringify(p));
  } catch (_) {}
}

export function resetPassport() {
  try {
    localStorage.removeItem(PASSPORT_KEY);
  } catch (_) {}
}

export function recordEpisodeProgress(epId, beatIndex = 0, completed = false) {
  if (!epId) return loadPassport();
  const p = loadPassport();
  const prev = p.episodes[epId] || {};
  p.episodes[epId] = {
    completed: Boolean(prev.completed || completed),
    lastBeat: Math.max(0, Number(beatIndex) || 0),
    updatedAt: new Date().toISOString(),
  };
  p.lastEpisodeId = epId;
  savePassport(p);
  return p;
}

export function recordCheckpointAnswer(epMeta, cp, opt) {
  if (!cp?.id) return loadPassport();
  const p = loadPassport();
  p.checkpoints[cp.id] = {
    epId: epMeta?.id || '',
    epNumber: epMeta?.number || 0,
    epTitle: epMeta?.title || '',
    weeks: epMeta?.weeks || '',
    badge: cp.badge || '',
    title: cp.title || '',
    kind: cp.kind || 'choice',
    prompt: cp.prompt || '',
    chosenId: opt?.id || '',
    chosenLabel: opt?.label || '',
    isBest: Boolean(opt?.isBest),
    outcomeTag: opt?.outcomeTag || '',
    takeaway: cp.takeaway || '',
    updatedAt: new Date().toISOString(),
  };
  savePassport(p);
  return p;
}

export function exportStudyNotesMarkdown(episodesMeta = []) {
  const p = loadPassport();
  const dateStr = new Date().toISOString().slice(0, 10);
  const doneEps = Object.values(p.episodes).filter((e) => e.completed).length;
  const cpEntries = Object.values(p.checkpoints);
  const totalEps = episodesMeta.length || 8;

  const lines = [
    '# CM108G Study Notes & Decision Log',
    '## Become Judy: From One Person to a Company (Weeks 1–18)',
    '',
    `- **Exported:** ${dateStr}`,
    `- **Episodes Completed:** ${doneEps} / ${totalEps}`,
    `- **Decision Checkpoints Completed:** ${cpEntries.length}`,
    '',
    '> **Case Boundary Note:** Public background facts (YouTube channel and Taiwan MOEA company filings) are separated from the invented 12-week practice scenario (the 12-week trial of Option A · Expansion) and the December 7 branching side story.',
    '',
    '---',
    '',
  ];

  const byEp = new Map();
  for (const cp of cpEntries) {
    const key = cp.epId || 'general';
    if (!byEp.has(key)) byEp.set(key, []);
    byEp.get(key).push(cp);
  }

  const orderedEps = episodesMeta.length
    ? episodesMeta
    : [...byEp.keys()].sort().map((id) => ({ id, title: byEp.get(id)[0]?.epTitle || id }));

  for (const ep of orderedEps) {
    const epState = p.episodes[ep.id];
    const epCps = byEp.get(ep.id) || [];
    const status = epState?.completed ? 'Completed' : epState ? 'In Progress' : 'Not Started';
    const numLabel = ep.number ? `Episode ${ep.number}` : ep.id.toUpperCase();
    lines.push(`### ${numLabel}: ${ep.title || ep.id}${ep.weeks ? ` (${ep.weeks})` : ''}`);
    lines.push(`- **Status:** ${status}`);
    if (ep.learningGoals && ep.learningGoals.length) {
      lines.push('- **Key Learning Goals:**');
      for (const g of ep.learningGoals) lines.push(`  - ${g}`);
    }
    if (epCps.length) {
      lines.push('');
      lines.push('#### My Checkpoint Decisions');
      for (const cp of epCps) {
        lines.push(`- **${cp.title}** (${cp.badge || cp.kind})`);
        if (cp.prompt) lines.push(`  - *Question:* ${cp.prompt}`);
        lines.push(
          `  - *My Choice:* ${cp.chosenLabel}${cp.outcomeTag ? ` — **${cp.outcomeTag}**` : ''}`
        );
        if (cp.takeaway) lines.push(`  - *Key Takeaway:* ${cp.takeaway}`);
      }
    } else {
      lines.push('- *No checkpoints recorded yet for this episode.*');
    }
    if (ep.realWorldMirror?.title) {
      lines.push('');
      lines.push(`> **Real-World Mirror — ${ep.realWorldMirror.title}:** ${ep.realWorldMirror.body || ''}`);
    }
    lines.push('');
  }

  lines.push('---');
  lines.push('## Reflection Question for Class Discussion');
  lines.push(
    '1. Looking across Weeks 1–18, which management rule or red line would have changed Judy’s outcome earliest if it had been enforced under pressure?'
  );
  lines.push(
    '2. If another manager inherited your own project or student organization tomorrow morning, which single hidden dependency would break first?'
  );
  lines.push('');

  return lines.join('\n');
}

export function downloadStudyNotes(episodesMeta = [], { filename = 'CM108G-Study-Notes.md' } = {}) {
  const md = exportStudyNotesMarkdown(episodesMeta);
  try {
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 250);
    return { ok: true, markdown: md };
  } catch (_) {
    return { ok: false, markdown: md };
  }
}

export class CheckpointEngine {
  constructor({ container, audio = null, onOpen = null, onClose = null, onAnswered = null, qaMode = false } = {}) {
    this.container = container;
    this.audio = audio;
    this.onOpen = onOpen;
    this.onClose = onClose;
    this.onAnswered = onAnswered;
    this.qaMode = !!qaMode;

    this.isOpen = false;
    this._activeCp = null;
    this._activeEp = null;
    this._selectedId = null;
    this._committed = false;
    this._continueCb = null;
    this._rollTimer = null;

    this.el = document.createElement('aside');
    this.el.id = 'cpPanel';
    this.el.className = 'cp-panel';
    this.el.setAttribute('aria-live', 'polite');
    this.el.setAttribute('aria-label', 'Interactive Decision Checkpoint');
    this.el.hidden = true;
    this.container.appendChild(this.el);
  }

  get panelWidth() {
    if (!this.isOpen) return 0;
    const rect = this.el.getBoundingClientRect();
    return rect.width || Math.min(440, window.innerWidth * 0.42);
  }

  open(cp, { episode = null, onContinue = null } = {}) {
    if (!cp) return;
    if (this._rollTimer) {
      clearTimeout(this._rollTimer);
      this._rollTimer = null;
    }

    this._activeCp = cp;
    this._activeEp = episode;
    this._continueCb = onContinue || null;
    this._selectedId = null;
    this._committed = false;
    this.isOpen = true;

    this.el.hidden = false;
    this.el.classList.remove('cp-closing');
    // Force layout before adding open class for crisp CSS transition
    void this.el.offsetWidth;
    this.el.classList.add('cp-open');

    this._renderQuestion();
    this.audio?.playSfx?.('question-rise');
    this.onOpen?.(this.panelWidth, cp);
  }

  close({ resume = false } = {}) {
    if (!this.isOpen) return;
    if (this._rollTimer) {
      clearTimeout(this._rollTimer);
      this._rollTimer = null;
    }
    this.isOpen = false;
    this.el.classList.remove('cp-open');
    this.el.hidden = true;
    const cb = this._continueCb;
    this._activeCp = null;
    this._continueCb = null;
    this.onClose?.();
    if (resume && cb) cb();
  }

  _kindLabel(kind) {
    switch (kind) {
      case 'judyCompare':
        return 'Your Choice vs. Judy’s Choice';
      case 'cashSim':
        return 'Cash Calendar Simulator';
      case 'faceOff':
        return 'The Face-Off Table';
      default:
        return 'Decision Checkpoint';
    }
  }

  _defaultCashBaseline(cp) {
    const first = (cp.options || []).find((o) => o.cashResult)?.cashResult;
    return {
      label: 'Before your choice (End of Test Week 8)',
      opening: first?.opening ?? 130000,
      lowPoint: first?.opening ?? 130000,
      floor: first?.floor ?? 100000,
      profit: 2000,
      status: 'READY',
    };
  }

  _renderCashGauge(res, isPreview = false) {
    const opening = Number(res.opening ?? 130000);
    const lowPoint = Number(res.lowPoint ?? opening);
    const floor = Number(res.floor ?? 100000);
    const profit = Number(res.profit ?? 2000);
    const maxScale = Math.max(180000, opening * 1.25, lowPoint * 1.15, floor * 1.6);

    const floorPct = Math.max(8, Math.min(92, (floor / maxScale) * 100));
    const lowPct = Math.max(2, Math.min(100, (Math.max(0, lowPoint) / maxScale) * 100));
    const openPct = Math.max(2, Math.min(100, (Math.max(0, opening) / maxScale) * 100));

    const breach = res.status === 'BREACH' || lowPoint < floor;
    const headroom = lowPoint - floor;
    const statusText = isPreview
      ? 'Select an option below to run the 4-week cash check'
      : breach
        ? `RED-LINE BREACH (${fmtNTShort(Math.abs(headroom))} below floor)`
        : headroom === 0
          ? 'SAFE (right on floor)'
          : `SAFE (+${fmtNTShort(headroom)} above floor)`;
    const statusCls = isPreview ? 'neutral' : breach ? 'breach' : 'safe';

    return `
      <div class="cp-cash-sim" aria-label="Cash Calendar Gauge">
        <div class="cp-cash-head">
          <span class="cp-cash-title">${esc(res.label || '4-Week Cash Calendar')}</span>
          <span class="cp-cash-status ${statusCls}">${esc(statusText)}</span>
        </div>
        <div class="cp-cash-metrics">
          <div class="cp-cash-metric">
            <span class="k">Opening Cash</span>
            <strong>${fmtNTShort(opening)}</strong>
          </div>
          <div class="cp-cash-metric ${statusCls}">
            <span class="k">Lowest Cash Point</span>
            <strong>${fmtNTShort(lowPoint)}</strong>
          </div>
          <div class="cp-cash-metric">
            <span class="k">Net Profit (Paper)</span>
            <strong>${fmtNTShort(profit)}</strong>
          </div>
        </div>
        <div class="cp-cash-bar-wrap">
          <div class="cp-cash-bar-track">
            <div class="cp-cash-bar-open" style="width:${openPct.toFixed(1)}%" title="Opening Cash"></div>
            <div class="cp-cash-bar-low ${statusCls}" style="width:${lowPct.toFixed(1)}%"></div>
            <div class="cp-cash-floor-line" style="left:${floorPct.toFixed(1)}%">
              <span class="cp-cash-floor-tag">Red Line ${fmtNTShort(floor)}</span>
            </div>
          </div>
          <div class="cp-cash-scale">
            <span>NT$0</span>
            <span>${fmtNTShort(Math.round(maxScale / 2))}</span>
            <span>${fmtNTShort(maxScale)}</span>
          </div>
        </div>
      </div>
    `;
  }

  _renderQuestion() {
    const cp = this._activeCp;
    const kind = cp.kind || 'choice';
    const opts = cp.options || [];

    const introHint =
      kind === 'judyCompare'
        ? 'Lock in your own instinct first—then compare your choice side-by-side with what Judy did under pressure.'
        : kind === 'cashSim'
          ? 'Compare paper profit against the NT$100K bank red line. You can test multiple options before continuing.'
          : kind === 'faceOff'
            ? 'Choose the exact line Judy should say. Acceptance odds stay hidden until you commit.'
            : 'Choose the best management response, then review why it works—or try another option.';

    const cashPreviewHtml =
      kind === 'cashSim' ? this._renderCashGauge(this._defaultCashBaseline(cp), true) : '';

    this.el.innerHTML = `
      <div class="cp-inner">
        <header class="cp-header">
          <div class="cp-badges">
            <span class="cp-badge">${esc(cp.badge || 'CHECKPOINT')}</span>
            <span class="cp-kind-pill">${esc(this._kindLabel(kind))}</span>
          </div>
          <h2 class="cp-title">${esc(cp.title)}</h2>
        </header>

        <div class="cp-body">
          <p class="cp-prompt">${esc(cp.prompt)}</p>
          <p class="cp-hint">${esc(introHint)}</p>
          ${cashPreviewHtml}
          <div class="cp-options" role="radiogroup" aria-label="Decision options">
            ${opts
              .map(
                (o, idx) => `
              <button type="button" class="cp-opt" data-opt-id="${esc(o.id)}" aria-checked="false" role="radio">
                <span class="cp-opt-key">${LETTERS[idx] || idx + 1}</span>
                <span class="cp-opt-text">${esc(o.label)}</span>
              </button>
            `
              )
              .join('')}
          </div>
          <p class="cp-msg" id="cpMsg" aria-live="polite"></p>
        </div>

        <footer class="cp-footer">
          <button type="button" class="cp-btn primary" id="cpCommitBtn" disabled>
            ${kind === 'faceOff' ? 'Say This Line' : kind === 'cashSim' ? 'Run Cash Check' : 'Lock In My Choice'}
          </button>
          <button type="button" class="cp-btn ghost" id="cpSkipBtn" title="Skip for now and keep watching">
            Skip
          </button>
        </footer>
      </div>
    `;

    const optBtns = [...this.el.querySelectorAll('.cp-opt')];
    const commitBtn = this.el.querySelector('#cpCommitBtn');
    const skipBtn = this.el.querySelector('#cpSkipBtn');
    const msgEl = this.el.querySelector('#cpMsg');

    optBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this._selectedId = btn.dataset.optId;
        this.audio?.playSfx?.('soft-click');
        optBtns.forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-selected', on);
          b.setAttribute('aria-checked', String(on));
        });
        commitBtn.disabled = false;
        msgEl.textContent = '';
      });
    });

    commitBtn.addEventListener('click', () => {
      if (!this._selectedId) {
        msgEl.textContent = 'Please select one option first.';
        return;
      }
      this._commitChoice(this._selectedId);
    });

    skipBtn.addEventListener('click', () => {
      this.audio?.playSfx?.('soft-click');
      this.close({ resume: true });
    });
  }

  _commitChoice(optId) {
    const cp = this._activeCp;
    if (!cp) return;
    const opts = cp.options || [];
    const chosen = opts.find((o) => String(o.id) === String(optId)) || opts[0];
    if (!chosen) return;

    this._committed = true;
    recordCheckpointAnswer(this._activeEp, cp, chosen);
    this.onAnswered?.(cp, chosen);

    const kind = cp.kind || 'choice';
    if (kind === 'faceOff' && !this.qaMode) {
      // Dramatic tension beat before revealing hidden odds
      const body = this.el.querySelector('.cp-body');
      const footer = this.el.querySelector('.cp-footer');
      if (body) {
        body.innerHTML = `
          <div class="cp-thinking-card">
            <div class="cp-spoken-quote">“${esc(chosen.label)}”</div>
            <div class="cp-thinking-dots">
              <span></span><span></span><span></span>
              <em>Your colleague is weighing your words…</em>
            </div>
          </div>
        `;
      }
      if (footer) footer.innerHTML = '';
      this._rollTimer = setTimeout(() => {
        this._rollTimer = null;
        this._renderOutcome(chosen);
      }, 460);
      return;
    }

    this._renderOutcome(chosen);
  }

  _renderOutcome(chosen) {
    const cp = this._activeCp;
    if (!cp) return;
    const kind = cp.kind || 'choice';
    const opts = cp.options || [];

    // Audio cue matched to outcome
    if (kind === 'cashSim' && chosen.cashResult) {
      const breach = chosen.cashResult.status === 'BREACH' || chosen.cashResult.lowPoint < (chosen.cashResult.floor ?? 100000);
      this.audio?.playSfx?.(breach ? 'soft-impact' : 'positive-chime');
    } else if (chosen.isBest) {
      this.audio?.playSfx?.('positive-chime');
    } else {
      this.audio?.playSfx?.('soft-pop');
    }

    let detailHtml = '';

    if (kind === 'judyCompare') {
      const judyOpt =
        opts.find((o) => String(o.id) === String(cp.judyChoiceId)) ||
        opts.find((o) => !o.isBest) ||
        opts[0];
      const sameAsJudy = judyOpt && String(judyOpt.id) === String(chosen.id);

      detailHtml = `
        <div class="cp-compare-grid">
          <div class="cp-compare-card you">
            <div class="cp-compare-kicker">Your Choice</div>
            <p>${esc(chosen.label)}</p>
            ${chosen.outcomeTag ? `<span class="cp-outcome-tag ${chosen.isBest ? 'best' : 'warn'}">${esc(chosen.outcomeTag)}</span>` : ''}
          </div>
          <div class="cp-compare-card judy">
            <div class="cp-compare-kicker">In the Story, Judy Chose</div>
            <p>${esc(judyOpt ? judyOpt.label : '')}</p>
            <span class="cp-outcome-tag story">${sameAsJudy ? 'Same Instinct' : 'Pressure Choice'}</span>
          </div>
        </div>
        ${
          cp.judyWhy
            ? `<div class="cp-why-box"><strong>Why Judy chose this under pressure:</strong><p>${esc(cp.judyWhy)}</p></div>`
            : ''
        }
        <div class="cp-feedback ${chosen.isBest ? 'is-best' : 'is-alt'}">
          <strong>About your choice:</strong>
          <p>${esc(chosen.feedback || '')}</p>
        </div>
        <p class="cp-story-note">Next, the drama continues with Judy’s path so you can watch how that decision ripples across the team.</p>
      `;
    } else if (kind === 'cashSim') {
      const res = chosen.cashResult || {
        label: chosen.label,
        opening: 130000,
        lowPoint: chosen.isBest ? 115000 : 85000,
        floor: 100000,
        profit: 27000,
        status: chosen.isBest ? 'SAFE' : 'BREACH',
      };
      detailHtml = `
        ${this._renderCashGauge(res, false)}
        <div class="cp-feedback ${chosen.isBest ? 'is-best' : 'is-alt'}">
          <div class="cp-fb-head">
            <span class="cp-outcome-tag ${chosen.isBest ? 'best' : 'warn'}">${esc(chosen.outcomeTag || (chosen.isBest ? 'Cash Safe' : 'Cash Risk'))}</span>
            <strong>${esc(chosen.label)}</strong>
          </div>
          <p>${esc(chosen.feedback || '')}</p>
        </div>
      `;
    } else if (kind === 'faceOff') {
      const prob = normalizeProb(chosen);
      const roll = seededPercent(`${cp.id}|${chosen.id}`);
      const resCode = roll < prob.accept ? 'accept' : roll < prob.accept + prob.cond ? 'cond' : 'reject';
      const resLabel =
        resCode === 'accept'
          ? 'Accepted'
          : resCode === 'cond'
            ? 'Accepted With Conditions'
            : 'Pushed Back / Not Accepted';
      const biasNote =
        chosen.outcomeBiasNote ||
        'Watch out for Outcome Bias: a low-odds line that happens to get a lucky pass does not make it good leadership—and a fair line that meets pushback can still be the right call.';

      const tableRows = opts
        .map((o, idx) => {
          const op = normalizeProb(o);
          const isMine = String(o.id) === String(chosen.id);
          const styleHint = o.styleTag ? `<div style="font-size:11.5px;color:#5d605b;font-weight:700;margin-top:2px;">Style: ${esc(o.styleTag)}</div>` : '';
          return `
            <tr class="${isMine ? 'is-mine' : ''}">
              <td><strong>${LETTERS[idx] || idx + 1}</strong> ${isMine ? '◀ You' : ''}</td>
              <td>${esc(o.label)}${styleHint}</td>
              <td class="num"><strong>${op.accept}%</strong></td>
            </tr>
          `;
        })
        .join('');

      detailHtml = `
        <div class="cp-faceoff-result ${resCode}">
          <span class="cp-faceoff-kicker">Colleague’s Reaction</span>
          <strong>${esc(resLabel)}</strong>
          <span class="cp-faceoff-odds">Hidden Acceptance Odds Revealed: <b>${prob.accept}%</b></span>
        </div>

        <div class="cp-prob-bar" aria-label="Revealed probability distribution">
          <div class="seg accept" style="width:${prob.accept}%">${prob.accept >= 14 ? `Accept ${prob.accept}%` : `${prob.accept}%`}</div>
          <div class="seg cond" style="width:${prob.cond}%">${prob.cond >= 16 ? `Cond. ${prob.cond}%` : ''}</div>
          <div class="seg reject" style="width:${prob.reject}%">${prob.reject >= 16 ? `Reject ${prob.reject}%` : ''}</div>
          <i class="cp-prob-needle" style="left:${roll}%"></i>
        </div>

        <div class="cp-feedback ${chosen.isBest ? 'is-best' : 'is-alt'}">
          ${chosen.outcomeTag ? `<span class="cp-outcome-tag ${chosen.isBest ? 'best' : 'warn'}">${esc(chosen.outcomeTag)}</span>` : ''}
          <p>${esc(chosen.feedback || '')}</p>
        </div>

        <div class="cp-bias-box">
          <strong>Outcome Bias Check</strong>
          <p>${esc(biasNote)}</p>
        </div>

        <details class="cp-odds-details" open>
          <summary>Compare Revealed Acceptance Odds Across All Lines</summary>
          <table class="cp-odds-table">
            <thead>
              <tr><th>Opt</th><th>What Judy Could Say</th><th class="num">Accept</th></tr>
            </thead>
            <tbody>${tableRows}</tbody>
          </table>
        </details>
      `;
    } else {
      detailHtml = `
        <div class="cp-chosen-recap">
          <span class="cp-outcome-tag ${chosen.isBest ? 'best' : 'warn'}">${esc(chosen.outcomeTag || (chosen.isBest ? 'Framework Fit' : 'Reconsider'))}</span>
          <p class="cp-chosen-line">${esc(chosen.label)}</p>
        </div>
        <div class="cp-feedback ${chosen.isBest ? 'is-best' : 'is-alt'}">
          <p>${esc(chosen.feedback || '')}</p>
        </div>
      `;
    }

    const takeawayHtml = cp.takeaway
      ? `<div class="cp-takeaway"><strong>Key Takeaway</strong><p>${esc(cp.takeaway)}</p></div>`
      : '';

    this.el.innerHTML = `
      <div class="cp-inner">
        <header class="cp-header">
          <div class="cp-badges">
            <span class="cp-badge">${esc(cp.badge || 'CHECKPOINT')}</span>
            <span class="cp-kind-pill">${esc(this._kindLabel(kind))}</span>
          </div>
          <h2 class="cp-title">${esc(cp.title)}</h2>
        </header>

        <div class="cp-body">
          ${detailHtml}
          ${takeawayHtml}
        </div>

        <footer class="cp-footer">
          <button type="button" class="cp-btn secondary" id="cpRetryBtn">
            Try Another Option
          </button>
          <button type="button" class="cp-btn primary" id="cpContinueBtn">
            Continue Story ▶
          </button>
        </footer>
      </div>
    `;

    const retryBtn = this.el.querySelector('#cpRetryBtn');
    const contBtn = this.el.querySelector('#cpContinueBtn');

    retryBtn.addEventListener('click', () => {
      this.audio?.playSfx?.('soft-click');
      this._selectedId = null;
      this._committed = false;
      this._renderQuestion();
    });

    contBtn.addEventListener('click', () => {
      this.audio?.playSfx?.('soft-click');
      this.close({ resume: true });
    });
  }
}
