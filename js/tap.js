/** 电报键引擎：直键按时长判点划；双桨自动发点/划 */

import { decodePattern } from "./data.js";

export class TapEngine {
  constructor(audio, handlers = {}) {
    this.audio = audio;
    this.onElement = handlers.onElement || (() => {});
    this.onChar = handlers.onChar || (() => {});
    this.onSpace = handlers.onSpace || (() => {});
    this.onLive = handlers.onLive || (() => {});

    this.mode = "straight";
    this.buffer = "";
    this.downAt = 0;
    this.charTimer = 0;
    this.wordTimer = 0;
    this.armed = false;

    this.ditDown = false;
    this.dahDown = false;
    this.iambicBusy = false;
    this.iambicNext = null;
  }

  setMode(mode) {
    this.mode = mode === "iambic" ? "iambic" : "straight";
    this.reset();
  }

  reset() {
    this.buffer = "";
    this.downAt = 0;
    this.clearTimers();
    this.ditDown = false;
    this.dahDown = false;
    this.iambicBusy = false;
    this.iambicNext = null;
    this.audio.stopLiveTone();
    this.onLive("");
  }

  clearTimers() {
    clearTimeout(this.charTimer);
    clearTimeout(this.wordTimer);
    this.charTimer = 0;
    this.wordTimer = 0;
  }

  vibrate(ms = 8) {
    try {
      navigator.vibrate?.(ms);
    } catch {
      /* ignore */
    }
  }

  /* ---------- Straight key ---------- */

  straightDown() {
    this.clearTimers();
    this.downAt = performance.now();
    this.audio.startLiveTone();
    this.onLive("hold");
    this.vibrate(6);
  }

  straightUp() {
    this.audio.stopLiveTone();
    if (!this.downAt) return;
    const dt = performance.now() - this.downAt;
    this.downAt = 0;
    const th = this.audio.ditThresholdMs();
    this.pushElement(dt < th ? "." : "-");
  }

  /* ---------- Iambic paddles ---------- */

  paddle(side, down) {
    if (side === "dit") this.ditDown = down;
    else this.dahDown = down;
    if (down) this.queueIambic(side === "dit" ? "." : "-");
    if (!down && !this.ditDown && !this.dahDown && !this.iambicBusy) {
      this.armCharGap();
    }
  }

  queueIambic(el) {
    this.clearTimers();
    if (this.iambicBusy) {
      this.iambicNext = el;
      return;
    }
    this.runIambic(el);
  }

  async runIambic(el) {
    this.iambicBusy = true;
    this.audio.abort = false;
    const u = this.audio.unitMs();
    const dur = el === "." ? u : u * 3;
    this.onElement(el);
    this.buffer += el;
    this.onLive(this.buffer);
    this.vibrate(el === "." ? 8 : 16);
    await this.audio.ensure();
    if (this.audio.abort) {
      this.iambicBusy = false;
      return;
    }
    this.audio.startLiveTone();
    await sleep(dur);
    this.audio.stopLiveTone();
    await sleep(u);

    let next = null;
    if (this.ditDown && this.dahDown) {
      next = el === "." ? "-" : ".";
    } else if (this.ditDown) {
      next = ".";
    } else if (this.dahDown) {
      next = "-";
    } else if (this.iambicNext) {
      next = this.iambicNext;
    }
    this.iambicNext = null;
    this.iambicBusy = false;
    if (next) this.runIambic(next);
    else this.armCharGap();
  }

  /* ---------- Shared ---------- */

  pushElement(el) {
    this.buffer += el;
    this.onElement(el);
    this.onLive(this.buffer);
    this.armCharGap();
  }

  armCharGap() {
    this.clearTimers();
    const charMs = Math.max(280, this.audio.charGapMs() * 1.15);
    const wordMs = Math.max(700, this.audio.wordGapMs() * 1.1);
    this.charTimer = setTimeout(() => this.flushChar(), charMs);
    this.wordTimer = setTimeout(() => this.flushSpace(), wordMs);
  }

  flushChar() {
    if (!this.buffer) return;
    const ch = decodePattern(this.buffer);
    const pattern = this.buffer;
    this.buffer = "";
    this.onLive("");
    this.onChar(ch, pattern);
  }

  flushSpace() {
    this.onSpace();
  }

  /* pointer helpers for UI */

  bindStraight(el) {
    return this._bindHold(el, () => this.straightDown(), () => this.straightUp());
  }

  bindPaddle(el, side) {
    return this._bindHold(
      el,
      () => {
        this.audio.ensure();
        this.paddle(side, true);
      },
      () => this.paddle(side, false)
    );
  }

  /** 按住发码：挡住系统长按选字 / 呼出菜单，避免 pointer 被取消。 */
  _bindHold(el, onDown, onUp) {
    const down = (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      onDown(e);
      el.classList.add("is-down");
    };
    const finish = (e) => {
      e?.preventDefault?.();
      onUp(e);
      el.classList.remove("is-down");
    };
    const block = (e) => e.preventDefault();
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", finish);
    el.addEventListener("pointercancel", finish);
    el.addEventListener("lostpointercapture", finish);
    el.addEventListener("contextmenu", block);
    el.addEventListener("selectstart", block);
    el.addEventListener("dragstart", block);
    el.addEventListener("touchstart", block, { passive: false });
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointerup", finish);
      el.removeEventListener("pointercancel", finish);
      el.removeEventListener("lostpointercapture", finish);
      el.removeEventListener("contextmenu", block);
      el.removeEventListener("selectstart", block);
      el.removeEventListener("dragstart", block);
      el.removeEventListener("touchstart", block);
    };
  }
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
