/** 进度、设置与字符统计（localStorage） */

import { levelCount, normalizeMethod } from "./data.js";
import { normalizeLang } from "./i18n.js";

const KEY = "morse-ibex-v1";

const DEFAULT_SETTINGS = {
  wpm: 20,
  farnsworth: 15,
  freq: 650,
  volume: 0.72,
  keyMode: "straight", // straight | iambic
  ditMs: 0, // 0 = 跟随 WPM
  curriculum: "koch", // koch | et
  lang: "en",
  reviewMode: "koch", // koch | srs
  errorVibrate: false,
  outputSound: true,
  outputFlash: false,
};

function emptyTrack() {
  return { unlocked: 1, levels: {} };
}

/** Old max was 17; passing it now unlocks the new traffic stages. */
function promoteUnlock(track) {
  if (!track || track.unlocked !== 17) return track;
  const keys = ["17-receive", "17-send", "17-listen", "17-tap"];
  const passed = keys.some((k) => {
    const rec = track.levels?.[k];
    return rec && ((rec.stars || 0) > 0 || (rec.accuracy || 0) >= 0.8);
  });
  if (passed) track.unlocked = 18;
  return track;
}

/** Old builds stored `due` as a Date.now() timestamp (~1.7e12). */
function migrateSrs(srs, sessions) {
  const out = {};
  for (const [ch, row] of Object.entries(srs)) {
    if (!row || typeof row !== "object") continue;
    out[ch] = (row.due || 0) > 1e10 ? { ...row, due: sessions } : row;
  }
  return out;
}

function emptyState() {
  return {
    settings: { ...DEFAULT_SETTINGS },
    progress: {
      koch: emptyTrack(),
      et: emptyTrack(),
    },
    charStats: {},
    srs: {},
    missBank: {},
    sessions: 0,
  };
}

export class Store {
  constructor() {
    this.state = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return emptyState();
      const data = JSON.parse(raw);
      const settings = { ...DEFAULT_SETTINGS, ...(data.settings || {}) };
      settings.curriculum = normalizeMethod(settings.curriculum);
      settings.lang = normalizeLang(settings.lang);

      let progress = data.progress;
      if (!progress) {
        progress = {
          koch: {
            unlocked: data.unlocked || 1,
            levels: data.levels || {},
          },
          et: emptyTrack(),
        };
      } else {
        progress = {
          koch: { ...emptyTrack(), ...(progress.koch || {}) },
          et: { ...emptyTrack(), ...(progress.et || {}) },
        };
      }
      progress.koch = promoteUnlock(progress.koch);
      progress.et = promoteUnlock(progress.et);

      const sessions = data.sessions || 0;
      const srs = migrateSrs(data.srs || {}, sessions);
      return {
        ...emptyState(),
        ...data,
        settings,
        progress,
        charStats: data.charStats || {},
        srs,
        missBank: data.missBank || {},
        sessions,
      };
    } catch {
      return emptyState();
    }
  }

  save() {
    localStorage.setItem(KEY, JSON.stringify(this.state));
  }

  get settings() {
    return this.state.settings;
  }

  method() {
    return normalizeMethod(this.state.settings.curriculum);
  }

  track() {
    return this.state.progress[this.method()];
  }

  updateSettings(patch) {
    if (patch.curriculum) patch.curriculum = normalizeMethod(patch.curriculum);
    Object.assign(this.state.settings, patch);
    if (!this.state.settings.outputSound && !this.state.settings.outputFlash) {
      this.state.settings.outputSound = true;
    }
    this.save();
  }

  isUnlocked(levelId) {
    return Number(levelId) <= this.track().unlocked;
  }

  get unlocked() {
    return this.track().unlocked;
  }

  getLevelRecord(levelId, mode) {
    return this.track().levels[`${levelId}-${mode}`] || null;
  }

  bestStars(levelId) {
    return Math.max(
      this.getLevelRecord(levelId, "receive")?.stars || 0,
      this.getLevelRecord(levelId, "send")?.stars || 0,
      this.getLevelRecord(levelId, "listen")?.stars || 0,
      this.getLevelRecord(levelId, "tap")?.stars || 0
    );
  }

  lang() {
    return normalizeLang(this.state.settings.lang);
  }

  /* Leitner boxes in completed lessons: 1, 3, 7, 16, 35 */
  _intervals() {
    return [0, 1, 3, 7, 16, 35];
  }

  _clock() {
    return this.state.sessions || 0;
  }

  getSrs(ch) {
    const k = String(ch).toUpperCase();
    return this.state.srs[k] || { box: 0, due: 0, streak: 0, lapses: 0, seen: -1 };
  }

  reviewChar(ch, ok) {
    const k = String(ch).toUpperCase();
    const clock = this._clock();
    const cur = this.getSrs(k);
    const iv = this._intervals();
    let box = cur.box || 0;
    if (ok) {
      if (cur.seen === clock && box > 0) {
        this.state.srs[k] = {
          ...cur,
          streak: (cur.streak || 0) + 1,
          seen: clock,
        };
      } else {
        box = Math.min(iv.length - 1, box + 1);
        this.state.srs[k] = {
          box,
          due: clock + iv[box],
          streak: (cur.streak || 0) + 1,
          lapses: cur.lapses || 0,
          seen: clock,
        };
      }
    } else {
      this.state.srs[k] = {
        box: 0,
        due: clock + 1,
        streak: 0,
        lapses: (cur.lapses || 0) + 1,
        seen: clock,
      };
    }
    this.save();
    return this.state.srs[k];
  }

  dueChars(pool, limit = 6) {
    const clock = this._clock();
    const rows = (pool || Object.keys(this.state.srs))
      .map((ch) => {
        const s = this.getSrs(ch);
        return { ch, due: s.due || 0, box: s.box || 0 };
      })
      .filter((r) => r.due <= clock)
      .sort((a, b) => a.due - b.due || a.box - b.box);
    return rows.slice(0, limit).map((r) => r.ch);
  }

  dueCount(pool) {
    return this.dueChars(pool, 99).length;
  }

  noteMiss(ch) {
    const k = String(ch).toUpperCase();
    const row = this.state.missBank[k] || { n: 0, last: 0, streak: 0 };
    row.n += 1;
    row.last = Date.now();
    row.streak = 0;
    this.state.missBank[k] = row;
    this.save();
  }

  noteHit(ch) {
    const k = String(ch).toUpperCase();
    const row = this.state.missBank[k];
    if (!row) return;
    row.streak = (row.streak || 0) + 1;
    if (row.streak >= 2) delete this.state.missBank[k];
    else this.state.missBank[k] = row;
    this.save();
  }

  missBankChars(pool, limit = 4) {
    const allow = pool ? new Set(pool) : null;
    return Object.entries(this.state.missBank || {})
      .filter(([ch]) => !allow || allow.has(ch))
      .sort((a, b) => b[1].n - a[1].n || b[1].last - a[1].last)
      .slice(0, limit)
      .map(([ch]) => ch);
  }

  missBankCount(pool) {
    return this.missBankChars(pool, 99).length;
  }

  recordSession(levelId, mode, { correct, total, avgMs, stars }) {
    const key = `${levelId}-${mode}`;
    const accuracy = total ? correct / total : 0;
    const track = this.track();
    const prev = track.levels[key];
    const next = {
      stars: Math.max(prev?.stars || 0, stars),
      accuracy: Math.max(prev?.accuracy || 0, accuracy),
      avgMs: prev ? Math.min(prev.avgMs || 1e9, avgMs) : avgMs,
      at: Date.now(),
    };
    track.levels[key] = next;
    this.state.sessions += 1;
    const max = levelCount(this.method());
    if (accuracy >= 0.8 && Number(levelId) >= track.unlocked) {
      track.unlocked = Math.min(max, Number(levelId) + 1);
    }
    this.save();
    return next;
  }

  recordChar(ch, ok, ms) {
    const k = String(ch).toUpperCase();
    const s = this.state.charStats[k] || { correct: 0, wrong: 0, totalMs: 0 };
    if (ok) {
      s.correct += 1;
      s.totalMs += ms || 0;
      this.noteHit(k);
    } else {
      s.wrong += 1;
      this.noteMiss(k);
    }
    this.state.charStats[k] = s;
    this.save();
  }

  charAccuracy(ch) {
    const s = this.state.charStats[String(ch).toUpperCase()];
    if (!s) return null;
    const n = s.correct + s.wrong;
    if (!n) return null;
    return s.correct / n;
  }

  charAvgMs(ch) {
    const s = this.state.charStats[String(ch).toUpperCase()];
    if (!s || !s.correct) return null;
    return s.totalMs / s.correct;
  }

  weakChars(limit = 6) {
    const rows = Object.entries(this.state.charStats)
      .map(([ch, s]) => {
        const n = s.correct + s.wrong;
        return { ch, n, acc: n ? s.correct / n : 0 };
      })
      .filter((r) => r.n >= 3 && r.acc < 0.8)
      .sort((a, b) => a.acc - b.acc || b.n - a.n);
    return rows.slice(0, limit);
  }

  overallAccuracy() {
    let c = 0;
    let w = 0;
    for (const s of Object.values(this.state.charStats)) {
      c += s.correct;
      w += s.wrong;
    }
    const n = c + w;
    return n ? c / n : null;
  }

  reset() {
    const settings = { ...this.state.settings };
    this.state = emptyState();
    this.state.settings = settings;
    this.save();
  }
}
