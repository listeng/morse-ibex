/** Web Audio Morse 引擎：正弦波实时发声，支持 Farnsworth 间隔 */

import { MORSE } from "./data.js";

export class MorseAudio {
  constructor(getSettings) {
    this.getSettings = getSettings;
    this.ctx = null;
    this.master = null;
    this.abort = false;
    this.playing = false;
    this._live = null;
    this.onPlayChange = null;
  }

  async ensure() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.7;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") await this.ctx.resume();
    this.applyVolume();
  }

  applyVolume() {
    if (!this.master) return;
    const { volume = 0.7 } = this.getSettings();
    this.master.gain.value = Math.max(0, Math.min(1, volume));
  }

  settings() {
    const s = this.getSettings();
    return {
      wpm: Number(s.wpm) || 20,
      farnsworth: Number(s.farnsworth) || 15,
      freq: Number(s.freq) || 650,
      volume: Number(s.volume) ?? 0.7,
    };
  }

  /** 字符内部时元（ms） */
  unitMs() {
    return 1200 / this.settings().wpm;
  }

  /** 字符间隔 / 词间隔用的时元（Farnsworth） */
  spaceUnitMs() {
    const { wpm, farnsworth } = this.settings();
    const fw = Math.min(farnsworth, wpm);
    return 1200 / fw;
  }

  charGapMs() {
    return 3 * this.spaceUnitMs();
  }

  wordGapMs() {
    return 7 * this.spaceUnitMs();
  }

  ditThresholdMs() {
    const s = this.getSettings();
    if (s.ditMs) return Number(s.ditMs);
    return Math.max(120, this.unitMs() * 2);
  }

  _setPlaying(v) {
    this.playing = v;
    if (this.onPlayChange) this.onPlayChange(v);
  }

  stop() {
    this.abort = true;
    this.stopLiveTone();
    if (this.master && this.ctx) {
      const now = this.ctx.currentTime;
      try {
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setValueAtTime(0.0001, now);
      } catch {
        /* noop */
      }
      setTimeout(() => this.applyVolume(), 40);
    }
    this._setPlaying(false);
  }

  /**
   * 按住发声（电报键）。用指数包络避免爆音。
   */
  startLiveTone() {
    if (this._live) return;
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.7;
      this.master.connect(this.ctx.destination);
      this.applyVolume();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    const { freq } = this.settings();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(1, now + 0.004);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    this._live = { osc, gain };
  }

  stopLiveTone() {
    if (!this._live || !this.ctx) {
      this._live = null;
      return;
    }
    const { osc, gain } = this._live;
    this._live = null;
    const now = this.ctx.currentTime;
    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);
      osc.stop(now + 0.02);
    } catch {
      try {
        osc.stop();
      } catch {
        /* already stopped */
      }
    }
    setTimeout(() => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        /* noop */
      }
    }, 40);
  }

  async playTone(durationMs) {
    await this.ensure();
    if (this.abort) return;
    const { freq } = this.settings();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    const now = this.ctx.currentTime;
    const dur = Math.max(durationMs, 20) / 1000;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(1, now + 0.004);
    gain.gain.setValueAtTime(1, now + Math.max(dur - 0.01, 0.006));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.01);
    await sleep(durationMs, () => this.abort);
    try {
      osc.disconnect();
      gain.disconnect();
    } catch {
      /* noop */
    }
  }

  async playPattern(pattern) {
    await this.ensure();
    this.abort = false;
    this._setPlaying(true);
    const u = this.unitMs();
    try {
      for (let i = 0; i < pattern.length; i++) {
        if (this.abort) return;
        const el = pattern[i];
        if (el === ".") await this.playTone(u);
        else if (el === "-") await this.playTone(u * 3);
        if (i < pattern.length - 1 && !this.abort) await sleep(u, () => this.abort);
      }
    } finally {
      if (!this.abort) this._setPlaying(false);
    }
  }

  async playText(text, onChar) {
    await this.ensure();
    this.abort = false;
    this._setPlaying(true);
    const u = this.unitMs();
    const chars = String(text).toUpperCase().split("");
    try {
      for (let i = 0; i < chars.length; i++) {
        if (this.abort) return;
        const ch = chars[i];
        if (typeof onChar === "function") onChar(i, ch);
        if (ch === " " || ch === "\n" || ch === "\t") {
          await sleep(this.wordGapMs(), () => this.abort);
          continue;
        }
        const code = MORSE[ch];
        if (!code) continue;
        for (let j = 0; j < code.length; j++) {
          if (this.abort) return;
          await this.playTone(code[j] === "." ? u : u * 3);
          if (j < code.length - 1) await sleep(u, () => this.abort);
        }
        const next = chars[i + 1];
        if (next && next !== " " && next !== "\n" && next !== "\t") {
          await sleep(this.charGapMs(), () => this.abort);
        }
      }
    } finally {
      this._setPlaying(false);
    }
  }
}

function sleep(ms, isAbort) {
  return new Promise((resolve) => {
    const t = setTimeout(resolve, ms);
    if (!isAbort) return;
    const iv = setInterval(() => {
      if (isAbort()) {
        clearTimeout(t);
        clearInterval(iv);
        resolve();
      }
    }, 16);
    setTimeout(() => clearInterval(iv), ms + 20);
  });
}
