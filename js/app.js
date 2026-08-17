import {
  MORSE,
  CURRICULA,
  getCurriculum,
  getStages,
  getLevels,
  getLevel,
  charsUpTo,
  itemsUpTo,
  lessonItems,
  levelCount,
  QCODES,
  CW_WORDS,
  LETTERS,
  DIGITS,
  PUNCT,
  EXTRAS,
  PHRASEBOOK,
  phraseGloss,
  PROSIGN_CODES,
  KB_LETTERS,
  KB_SYMBOLS,
  prettyMorse,
  prettyItem,
  prettyItemWords,
  LETTER_GAP,
  decodeMorseText,
  isMultiItem,
  pick,
  shuffle,
  randomGroup,
} from "./data.js";
import { MorseAudio } from "./audio.js";
import { Store } from "./store.js";
import { TapEngine } from "./tap.js";
import { t as tr, LANGS } from "./i18n.js";

const store = new Store();
const audio = new MorseAudio(() => store.settings);
const root = document.getElementById("app");
const flashEl = document.createElement("div");
flashEl.id = "morse-flash";
flashEl.hidden = true;
flashEl.setAttribute("aria-hidden", "true");
const flashLamp = document.createElement("div");
flashLamp.className = "flash-lamp";
const flashPatEl = document.createElement("div");
flashPatEl.className = "flash-pat";
flashEl.append(flashLamp, flashPatEl);
document.body.append(flashEl);

let flashSession = false;
let flashClosing = false;
let flashPat = "";
let flashLeaveTimer = 0;
let wakeLock = null;

let tab = "levels";
let quiz = null;
let listenSession = null;
let tapFree = null;
let teardowns = [];

function t(key, vars) {
  return tr(store.lang(), key, vars);
}

function on(fn) {
  teardowns.push(fn);
}

function clean() {
  audio.stop();
  hideFlash();
  for (const fn of teardowns) {
    try {
      fn();
    } catch {
      /* noop */
    }
  }
  teardowns = [];
}

/* ---------------- DOM helpers ---------------- */

const SVG_NS = "http://www.w3.org/2000/svg";
const SVG_TAGS = new Set([
  "svg", "path", "circle", "rect", "line", "polyline", "polygon", "g", "use",
]);

function h(tag, attrs = {}, ...kids) {
  const el = SVG_TAGS.has(tag)
    ? document.createElementNS(SVG_NS, tag)
    : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.setAttribute("class", v);
    else if (k === "html") el.innerHTML = v;
    else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
    else if (k.startsWith("on") && typeof v === "function") {
      el.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (v === true) el.setAttribute(k, "");
    else el.setAttribute(k, String(v));
  }
  for (const c of kids.flat()) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(c));
  }
  return el;
}

function icon(name) {
  const paths = {
    levels:
      '<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    listen:
      '<path d="M4 10v4h3l5 4V6L7 10H4z"/><path d="M16 9a4 4 0 010 6"/><path d="M18.5 7a7 7 0 010 10"/>',
    key: '<path d="M4 13h10l2-3 2 6 2-3h0"/><circle cx="7" cy="13" r="2.2"/>',
    dict: '<path d="M5 4h10a2 2 0 012 2v14l-4-2-4 2-4-2-4 2V6a2 2 0 012-2z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    play: '<path d="M8 6.5v11l10-5.5L8 6.5z" fill="currentColor" stroke="none"/>',
    hint: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 00-3.2 11c.5.4.8 1 .9 1.6h4.6c.1-.6.4-1.2.9-1.6A6 6 0 0012 3z"/>',
    lock: '<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  };
  const box = document.createElement("div");
  box.innerHTML = `<svg xmlns="${SVG_NS}" class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ""}</svg>`;
  return box.firstElementChild;
}

function starsRow(n, max = 3) {
  const wrap = h("span", { class: "stars" });
  for (let i = 1; i <= max; i++) {
    wrap.append(h("span", { class: `star ${i <= n ? "on" : ""}`, html: "★" }));
  }
  return wrap;
}

function pct(n) {
  return `${Math.round(n * 100)}%`;
}

function normalizeMode(mode) {
  if (mode === "listen" || mode === "receive") return "receive";
  if (mode === "tap" || mode === "send") return "send";
  return mode;
}

function stageSubtitle(stage) {
  if (stage.id === "nums") return t("stageNums");
  if (stage.id === "traffic") return t("stageTraffic");
  if (stage.id === "onair") return t("stageOnAir");
  if (store.method() === "et") return t("stageMirror");
  return t("stageLetters");
}

/* ---------------- Router ---------------- */

function route() {
  document.documentElement.lang = store.lang() === "en" ? "en" : "zh-CN";
  const hash = location.hash.replace(/^#\/?/, "");
  const parts = hash.split("/").filter(Boolean);
  clean();
  root.innerHTML = "";

  if (parts[0] === "play" && parts[1] && parts[2]) {
    renderShell(root, renderQuiz(Number(parts[1]), parts[2]));
    return;
  }
  if (parts[0] === "result") {
    renderShell(root, renderResult());
    return;
  }
  if (parts[0] === "settings") {
    renderShell(root, renderSettings(), { tab });
    return;
  }
  if (parts[0] === "weak") {
    renderShell(root, renderQuiz("weak", "receive"));
    return;
  }

  const map = { listen: "listen", key: "key", dict: "dict" };
  tab = map[parts[0]] || "levels";
  const body =
    tab === "listen"
      ? renderListen()
      : tab === "key"
        ? renderKey()
        : tab === "dict"
          ? renderDict()
          : renderLevels();
  renderShell(root, body, { tab });
}

function go(path) {
  location.hash = path;
}

function renderShell(host, body, opts = {}) {
  const current = opts.tab;
  const app = h("div", { class: "app" });
  app.append(body);
  if (current) app.append(renderNav(current));
  host.append(app);
}

function renderNav(current) {
  const items = [
    { id: "levels", href: "#/", label: t("levels"), ico: "levels" },
    { id: "listen", href: "#/listen", label: t("listen"), ico: "listen" },
    { id: "key", href: "#/key", label: t("key"), ico: "key" },
    { id: "dict", href: "#/dict", label: t("dict"), ico: "dict" },
  ];
  return h(
    "nav",
    { class: "tabbar" },
    items.map((it) =>
      h(
        "a",
        { class: `tab ${it.id === current ? "active" : ""}`, href: it.href },
        icon(it.ico),
        h("span", {}, it.label)
      )
    )
  );
}

function topbar({ title, sub, back, action }) {
  return h(
    "header",
    { class: "topbar" },
    back
      ? h(
          "button",
          { class: "icon-btn", type: "button", onclick: back, "aria-label": t("back") },
          icon("close")
        )
      : h(
          "div",
          { class: "brand" },
          h(
            "span",
            { class: "brand-mark" },
            h("span", {}, prettyMorse(MORSE.M)),
            h("span", { class: "brand-sep" }, "/"),
            h("span", {}, prettyMorse(MORSE.I))
          ),
          h("span", {}, "Morse Ibex")
        ),
    h(
      "div",
      { class: "topbar-mid" },
      h("div", { class: "topbar-title" }, title || ""),
      sub ? h("div", { class: "topbar-sub" }, sub) : null
    ),
    action ||
      h("a", { class: "icon-btn", href: "#/settings", "aria-label": t("settings") }, icon("gear"))
  );
}

/* ---------------- Levels ---------------- */

function renderLevels() {
  const acc = store.overallAccuracy();
  const weak = store.weakChars(4);
  const unlocked = store.unlocked;
  const cur = getCurriculum(store.method());
  const levels = getLevels(store.method());
  const learned = charsUpTo(unlocked, store.method());
  const due = store.dueCount(learned);

  const page = h("div", { class: "page" });
  page.append(
    topbar({ title: "", sub: "" }),
    h(
      "section",
      { class: "hero" },
      h("p", { class: "kicker" }, cur.kicker),
      h("h1", {}, t("heroTitle")),
      h("p", { class: "lede" }, t(cur.blurbKey)),
      h(
        "div",
        { class: "stat-row" },
        statTile(t("unlocked"), `${unlocked} / ${levels.length}`),
        statTile(t("accuracy"), acc == null ? "—" : pct(acc)),
        statTile(t("sessions"), String(store.state.sessions))
      ),
      h(
        "p",
        { class: "srs-line" },
        store.settings.reviewMode === "koch"
          ? t("kochReviewOn")
          : t("srsMix", { due: store.dueCount(learned), miss: store.missBankCount(learned) })
      ),
      weak.length
        ? h(
            "button",
            { class: "btn ghost weak-btn", type: "button", onclick: () => go("/weak") },
            t("weakDrill") + "  ",
            weak
              .map((w) => h("b", {}, w.ch))
              .reduce((accu, n, i) => {
                if (i) accu.push(document.createTextNode(" · "));
                accu.push(n);
                return accu;
              }, [])
          )
        : null
    )
  );

  for (const stage of getStages(store.method())) {
    page.append(h("h2", { class: "stage-h" }, h("span", {}, stage.title), stageSubtitle(stage)));
    const list = h("div", { class: "level-list" });
    for (const lv of stage.levels) {
      const open = store.isUnlocked(lv.id);
      const stars = store.bestStars(lv.id);
      const recR = store.getLevelRecord(lv.id, "receive") || store.getLevelRecord(lv.id, "listen");
      const recS = store.getLevelRecord(lv.id, "send") || store.getLevelRecord(lv.id, "tap");
      const card = h(
        "article",
        { class: `level-card ${open ? "" : "locked"}` },
        h(
          "div",
          { class: "level-main" },
          open ? starsRow(stars) : h("span", { class: "lock-badge" }, icon("lock"), t("locked")),
          h("div", { class: "level-name" }, `Level ${lv.id}`),
          h("div", { class: "level-chars" }, lessonItems(lv).join("  ·  "))
        ),
        open
          ? h(
              "div",
              { class: "level-actions" },
              modeBtn(t("receive"), recR, () => go(`/play/${lv.id}/receive`)),
              modeBtn(t("send"), recS, () => go(`/play/${lv.id}/send`))
            )
          : h("div", { class: "level-hint" }, t("unlockHint"))
      );
      list.append(card);
    }
    page.append(list);
  }

  page.append(h("p", { class: "foot-note" }, t("footer")));
  return page;
}

function statTile(label, value) {
  return h("div", { class: "stat" }, h("div", { class: "stat-v" }, value), h("div", { class: "stat-l" }, label));
}

function modeBtn(label, rec, onclick) {
  return h(
    "button",
    { class: "mini-btn", type: "button", onclick },
    h("span", {}, label),
    rec ? starsRow(rec.stars) : h("span", { class: "mini-muted" }, t("notCleared"))
  );
}

/* ---------------- Lesson builder (Koch + session SRS) ---------------- */

function buildLesson(levelId) {
  if (levelId === "weak") {
    const w = store.weakChars(12).map((x) => x.ch);
    const due = store.dueChars(null, 12);
    const pool = [...new Set([...w, ...due])];
    const chars = pool.length ? pool : itemsUpTo(store.unlocked, store.method());
    return attachChoices(
      shuffle(chars.flatMap((ch) => [
        { kind: "test", ch, scored: true, phase: "mix" },
        { kind: "test", ch, scored: true, phase: "mix" },
      ])),
      chars
    );
  }

  const method = store.method();
  const level = getLevel(levelId, method);
  const newest = lessonItems(level);
  const pool = itemsUpTo(levelId, method);
  const old = pool.filter((c) => !newest.includes(c));
  const itemLevel = Boolean(level?.items);
  const steps = [];

  for (const ch of newest) {
    steps.push({ kind: "intro-letter", ch, scored: false, phase: "introLetter" });
    steps.push({ kind: "intro-code", ch, scored: false, phase: "introCode" });
  }

  const review = [];
  for (const ch of newest) {
    review.push({ kind: "test", ch, scored: true, phase: "review" });
    review.push({ kind: "test", ch, scored: true, phase: "review" });
  }
  steps.push(...shuffle(review));

  if (old.length) {
    const due = store.dueChars(old, 4);
    const misses = store.missBankChars(old, 4).filter((c) => !due.includes(c));
    const reviewSet = [...due, ...misses].slice(0, 5);

    if (store.settings.reviewMode === "koch" && !itemLevel) {
      steps.push(
        ...shuffle(old.map((ch) => ({ kind: "test", ch, scored: true, phase: "reviewPrev" })))
      );
    } else if (store.settings.reviewMode === "koch" && itemLevel) {
      const bag = [...new Set([...reviewSet, ...shuffle(old)])].slice(0, 8);
      steps.push(
        ...shuffle(bag.map((ch) => ({ kind: "test", ch, scored: true, phase: "reviewPrev" })))
      );
    } else if (reviewSet.length) {
      steps.push(
        ...shuffle(
          reviewSet.map((ch) => ({
            kind: "test",
            ch,
            scored: true,
            phase: due.includes(ch) ? "dueReview" : "missBank",
          }))
        )
      );
    }

    const mixBag =
      store.settings.reviewMode === "koch" && !itemLevel
        ? [...newest, ...old]
        : [...new Set([...newest, ...(itemLevel && store.settings.reviewMode === "koch"
            ? [...reviewSet, ...shuffle(old)].slice(0, 8)
            : reviewSet)])];
    let last = null;
    for (let i = 0; i < 6; i++) {
      const bag = newest.length && Math.random() < 0.5 ? newest : mixBag.length ? mixBag : newest;
      let ch = pick(bag);
      if (bag.length > 1 && ch === last) ch = pick(bag.filter((c) => c !== last));
      last = ch;
      steps.push({ kind: "test", ch, scored: true, phase: "mix" });
    }
  }
  return attachChoices(steps, pool);
}

function attachChoices(steps, pool) {
  const multi = (pool || []).filter((c) => isMultiItem(c));
  for (const step of steps) {
    if (!isMultiItem(step.ch)) continue;
    const others = shuffle(multi.filter((c) => c !== step.ch)).slice(0, 3);
    step.choices = shuffle([step.ch, ...others]);
  }
  return steps;
}

function computeStars(accuracy, avgMs) {
  if (accuracy < 0.8) return 0;
  if (accuracy >= 1 && avgMs <= 3200) return 3;
  if (accuracy >= 0.95 && avgMs <= 2500) return 3;
  if (accuracy >= 0.9) return 2;
  return 1;
}

/* ---------------- Quiz ---------------- */

function renderQuiz(levelId, rawMode) {
  const mode = normalizeMode(rawMode);
  const isWeak = levelId === "weak";
  const level = isWeak
    ? { id: "weak", chars: store.weakChars().map((w) => w.ch) }
    : getLevel(levelId, store.method());
  if (!level || (mode !== "receive" && mode !== "send")) {
    return h("div", { class: "page" }, topbar({ title: t("notFound"), back: () => go("/") }));
  }
  if (!isWeak && !store.isUnlocked(level.id)) {
    return h("div", { class: "page" }, topbar({ title: t("lockedLevel"), back: () => go("/") }));
  }

  const steps = buildLesson(levelId);
  quiz = {
    levelId,
    mode,
    title: isWeak ? t("weakDrill") : `Level ${level.id}`,
    steps,
    i: 0,
    answers: [],
    locked: false,
    kbPage: "letters",
    hinted: false,
    pool: isWeak ? level.chars : itemsUpTo(levelId, store.method()),
    sendBuf: "",
  };

  const page = h("div", { class: "page quiz-page" });
  page.append(
    topbar({
      title: quiz.title,
      sub: mode === "receive" ? t("receive") : t("send"),
      back: () => confirmExit(),
      action: h("div", { class: "counter", id: "q-counter" }, "01"),
    }),
    h("div", { class: "progress" }, h("div", { class: "progress-bar", id: "q-bar" })),
    h("div", { class: "phase-tag", id: "phase-tag" }),
    h("div", { class: "letter-stage", id: "q-stage" }),
    h("div", { class: "tool-row" },
      h("button", { class: "btn tool", type: "button", onclick: onHint }, icon("hint"), t("hint")),
      h("button", { class: "btn tool primary", type: "button", onclick: replayStep }, icon("play"), t("play"))
    ),
    h("div", { class: "live-line send-live", id: "send-live", hidden: mode !== "send" },
      t("currentInput"), " ", h("b", { id: "live-pat" }, t("waiting"))
    ),
    h("div", { class: "input-dock", id: "input-dock" })
  );

  const onKey = (e) => {
    if (quiz?.mode !== "receive" || quiz.locked) return;
    if (e.target.closest("input, textarea")) return;
    const step = quiz.steps[quiz.i];
    if (step && isMultiItem(step.ch)) return;
    const ch = eventToChar(e);
    if (!ch) return;
    e.preventDefault();
    answerReceive(ch);
  };
  window.addEventListener("keydown", onKey);
  on(() => window.removeEventListener("keydown", onKey));

  queueMicrotask(() => showStep());
  return page;
}

function eventToChar(e) {
  if (!e.key || e.metaKey || e.ctrlKey || e.altKey) return null;
  if (e.key.length === 1) {
    const up = e.key.toUpperCase();
    if (MORSE[up]) return up;
    if (MORSE[e.key]) return e.key;
  }
  return null;
}

function confirmExit() {
  if (quiz && quiz.answers.length && !confirm(t("exitConfirm"))) return;
  quiz = null;
  go("/");
}

function showStep() {
  if (!quiz) return;
  const step = quiz.steps[quiz.i];
  const n = quiz.steps.length;
  const counter = document.getElementById("q-counter");
  const bar = document.getElementById("q-bar");
  const tag = document.getElementById("phase-tag");
  if (counter) counter.textContent = `${String(quiz.i + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}`;
  if (bar) bar.style.width = `${(quiz.i / n) * 100}%`;
  if (tag) tag.textContent = t(step.phase || "review");

  quiz.locked = false;
  quiz.hinted = false;
  quiz.misses = 0;
  quiz.recorded = false;
  quiz.sendBuf = "";
  quiz.qStart = performance.now();

  paintFace(step);
  mountInput(step);
  replayStep();
}

function faceText(step) {
  if (quiz.hinted) {
    return { main: step.ch, sub: prettyItem(step.ch), dim: false };
  }
  if (step.kind === "intro-letter") {
    return { main: step.ch, sub: "", dim: false };
  }
  if (step.kind === "intro-code") {
    return { main: prettyItem(step.ch), sub: step.ch, dim: false, asCode: true };
  }
  if (quiz.mode === "send") {
    return { main: step.ch, sub: "", dim: false };
  }
  return { main: "?", sub: "", dim: true };
}

function morseLine(item) {
  const words = prettyItemWords(item);
  const nodes = [];
  words.forEach((word, i) => {
    if (i) nodes.push(h("span", { class: "morse-sep" }, "/"));
    const bits = [];
    String(word).split(LETTER_GAP).forEach((part, j) => {
      if (j) bits.push(h("span", { class: "morse-gap" }, LETTER_GAP));
      if (part) bits.push(part);
    });
    nodes.push(h("span", { class: "morse-word" }, ...bits));
  });
  return nodes;
}

function paintFace(step) {
  const stage = document.getElementById("q-stage");
  if (!stage) return;
  const face = faceText(step);
  stage.classList.remove("flash-ok", "flash-bad");
  stage.innerHTML = "";
  const prompt =
    quiz.mode === "send" ? t("sendHint") : step.kind === "test" ? t("hearHint") : t("tapHint");
  const long = String(face.main || "").length > 4;
  const main = face.asCode ? morseLine(step.ch) : [face.main || " "];
  const sub = quiz.hinted ? morseLine(step.ch) : [face.sub || " "];
  stage.append(
    h(
      "div",
      {
        class: `face-ch ${face.dim ? "dim" : ""} ${face.asCode ? "as-code morse-line" : ""} ${long ? "long" : ""}`,
      },
      ...main
    ),
    h("div", { class: `face-code${quiz.hinted ? " morse-line" : ""}` }, ...sub),
    h("p", { class: "prompt" }, prompt)
  );
}

function onHint() {
  if (!quiz) return;
  quiz.hinted = true;
  paintFace(quiz.steps[quiz.i]);
}

async function playItem(item) {
  audio.stop();
  await audio.ensure();
  audio.abort = false;
  const fused = PROSIGN_CODES[item];
  if (fused) await audio.playPattern(fused);
  else if (isMultiItem(item)) await audio.playText(item);
  else await audio.playPattern(MORSE[item] || "");
}

async function replayStep() {
  if (!quiz) return;
  await playItem(quiz.steps[quiz.i].ch);
}

function mountInput(step) {
  const dock = document.getElementById("input-dock");
  const live = document.getElementById("send-live");
  if (!dock) return;
  dock.innerHTML = "";
  if (live) {
    live.hidden = quiz.mode !== "send";
    live.classList.remove("ok", "bad");
    const b = document.getElementById("live-pat");
    if (b) b.textContent = t("waiting");
  }
  if (quiz.mode === "receive") {
    if (isMultiItem(step.ch)) {
      dock.append(renderChoicePad(step));
      return;
    }
    dock.append(
      renderKeyboard({
        page: quiz.kbPage,
        pool: quiz.pool || [],
        onKey: answerReceive,
        onTogglePage: () => {
          quiz.kbPage = quiz.kbPage === "symbols" ? "letters" : "symbols";
          mountInput(step);
        },
      })
    );
    return;
  }
  const padWrap = h("div", { class: "pad-wrap", id: "pad-wrap" });
  dock.append(padWrap);
  mountKeyPad(padWrap, {
    onChar: (decoded, pattern) => answerSend(decoded, pattern),
    onLive: (buf) => {
      const el = document.getElementById("live-pat");
      if (el) el.textContent = buf ? prettyMorse(buf) : t("waiting");
    },
  });
}

function renderChoicePad(step) {
  const opts = step.choices?.length ? step.choices : [step.ch];
  return h(
    "div",
    { class: "choice-pad" },
    opts.map((ch) =>
      h(
        "button",
        {
          class: "choice-btn",
          type: "button",
          "data-ch": ch,
          onclick: () => answerReceive(ch),
        },
        ch
      )
    )
  );
}

function renderKeyboard({
  page = "letters",
  pool = [],
  extras = false,
  onKey,
  onTogglePage,
}) {
  const rows = page === "symbols" ? KB_SYMBOLS : KB_LETTERS;
  const set = new Set(pool);
  const wrap = h("div", { class: "kb" });
  for (const row of rows) {
    wrap.append(
      h(
        "div",
        { class: "kb-row" },
        row.map((ch) =>
          h(
            "button",
            {
              class: `kb-key ${set.has(ch) ? "in-set" : ""}`,
              type: "button",
              "data-ch": ch,
              onclick: () => onKey(ch),
            },
            ch
          )
        )
      )
    );
  }
  const tools = [
    h(
      "button",
      { class: "kb-key kb-wide", type: "button", onclick: onTogglePage },
      page === "symbols" ? t("kbLetters") : t("kbSymbols")
    ),
  ];
  if (extras) {
    tools.push(
      h("button", { class: "kb-key kb-wide", type: "button", onclick: () => onKey(" ") }, t("space")),
      h("button", { class: "kb-key kb-wide", type: "button", onclick: () => onKey("⌫") }, t("backspace"))
    );
  }
  wrap.append(h("div", { class: "kb-row" }, tools));
  return wrap;
}

function flashKey(ch, cls) {
  const btn = document.querySelector(
    `.kb-key[data-ch="${cssEscape(ch)}"], .choice-btn[data-ch="${cssEscape(ch)}"]`
  );
  if (btn) {
    btn.classList.add(cls);
    setTimeout(() => btn.classList.remove(cls), 450);
  }
}

function cssEscape(ch) {
  return window.CSS?.escape?.(ch) || ch.replace(/"/g, '\\"');
}

function vibrateError() {
  if (!store.settings.errorVibrate) return;
  try {
    navigator.vibrate?.(50);
  } catch {
    /* ignore */
  }
}

function handleAnswer(ok, pickVal) {
  const step = quiz.steps[quiz.i];
  if (ok) {
    quiz.locked = true;
    audio.stop();
    if (step.scored && !quiz.recorded) {
      settleStep(true, pickVal);
      return;
    }
    document.getElementById("q-stage")?.classList.add("flash-ok");
    setTimeout(() => nextStep(), 420);
    return;
  }

  quiz.misses = (quiz.misses || 0) + 1;
  vibrateError();
  if (step.scored && !quiz.recorded) {
    const ms = performance.now() - quiz.qStart;
    store.recordChar(step.ch, false, ms);
    store.reviewChar(step.ch, false);
    quiz.answers.push({ ch: step.ch, pick: pickVal, ok: false, ms });
    quiz.recorded = true;
  }

  if (quiz.misses === 1) {
    replayStep();
    return;
  }

  quiz.hinted = true;
  paintFace(step);
  flashKey(step.ch, "ok");
}

function answerReceive(ch) {
  if (!quiz || quiz.locked || quiz.mode !== "receive") return;
  const step = quiz.steps[quiz.i];
  const ok = String(ch).toUpperCase() === String(step.ch).toUpperCase();
  flashKey(ch, ok ? "ok" : "bad");
  handleAnswer(ok, ch);
}

function answerSend(decoded, pattern) {
  if (!quiz || quiz.locked || quiz.mode !== "send") return;
  const step = quiz.steps[quiz.i];
  const live = document.getElementById("live-pat");
  const fused = PROSIGN_CODES[step.ch];
  if (fused) {
    const ok = String(pattern || "").replace(/\s+/g, "") === fused;
    if (live) {
      live.parentElement.classList.remove("ok", "bad");
      live.parentElement.classList.add(ok ? "ok" : "bad");
      live.textContent = ok ? `${prettyMorse(pattern)}  →  ${step.ch}` : prettyMorse(pattern);
    }
    handleAnswer(ok, decoded || pattern);
    return;
  }
  if (isMultiItem(step.ch)) {
    if (!decoded) {
      handleAnswer(false, pattern);
      return;
    }
    quiz.sendBuf = (quiz.sendBuf || "") + decoded;
    const target = String(step.ch).toUpperCase().replace(/\s+/g, "");
    const got = quiz.sendBuf.replace(/\s+/g, "");
    if (live) {
      live.parentElement.classList.remove("ok", "bad");
      live.textContent = quiz.sendBuf;
    }
    if (got === target) {
      if (live) live.parentElement.classList.add("ok");
      handleAnswer(true, quiz.sendBuf);
    } else if (!target.startsWith(got)) {
      if (live) live.parentElement.classList.add("bad");
      handleAnswer(false, quiz.sendBuf);
    }
    return;
  }
  const ok = decoded === step.ch;
  if (live) {
    live.parentElement.classList.remove("ok", "bad");
    live.parentElement.classList.add(ok ? "ok" : "bad");
    live.textContent = ok ? `${prettyMorse(pattern)}  →  ${decoded}` : prettyMorse(pattern);
  }
  handleAnswer(ok, decoded || pattern);
}

function settleStep(ok, pickVal) {
  const step = quiz.steps[quiz.i];
  const ms = performance.now() - quiz.qStart;
  if (step.scored) {
    store.recordChar(step.ch, ok, ms);
    store.reviewChar(step.ch, ok);
    quiz.answers.push({ ch: step.ch, pick: pickVal, ok, ms });
  }
  document.getElementById("q-stage")?.classList.add(ok ? "flash-ok" : "flash-bad");
  setTimeout(() => nextStep(), ok ? 420 : 900);
}

function nextStep() {
  if (!quiz) return;
  quiz.i += 1;
  const bar = document.getElementById("q-bar");
  if (bar) bar.style.width = `${(quiz.i / quiz.steps.length) * 100}%`;
  if (quiz.i >= quiz.steps.length) finishQuiz();
  else showStep();
}

function finishQuiz() {
  const qz = quiz;
  const scored = qz.answers;
  const correct = scored.filter((a) => a.ok).length;
  const total = scored.length || 1;
  const avgMs = scored.length ? scored.reduce((s, a) => s + a.ms, 0) / scored.length : 0;
  const accuracy = scored.length ? correct / scored.length : 1;
  const stars = computeStars(accuracy, avgMs);
  if (qz.levelId !== "weak") {
    store.recordSession(qz.levelId, qz.mode, { correct, total: scored.length, avgMs, stars });
  }
  sessionStorage.setItem(
    "mm-result",
    JSON.stringify({
      levelId: qz.levelId,
      mode: qz.mode,
      title: qz.title,
      correct,
      total: scored.length,
      avgMs,
      stars,
      answers: scored,
    })
  );
  quiz = null;
  go("/result");
}

function renderResult() {
  let data = null;
  try {
    data = JSON.parse(sessionStorage.getItem("mm-result") || "null");
  } catch {
    data = null;
  }
  if (!data) {
    return h("div", { class: "page" }, topbar({ title: t("noResult"), back: () => go("/") }));
  }
  const miss = data.answers.filter((a) => !a.ok);
  const nextId = data.levelId === "weak" ? null : Number(data.levelId) + 1;
  const canNext = nextId && nextId <= levelCount(store.method()) && store.isUnlocked(nextId);
  const copyKey = data.stars === 3 ? "copy3" : data.stars === 2 ? "copy2" : data.stars === 1 ? "copy1" : "copy0";

  return h(
    "div",
    { class: "page result-page" },
    topbar({
      title: t("resultTitle"),
      sub: data.title,
      back: () => go("/"),
      action: h("span", { class: "counter" }, `${data.correct}/${data.total}`),
    }),
    h(
      "div",
      { class: "result-hero" },
      h("div", { class: "big-stars" }, starsRow(data.stars)),
      h("p", { class: "result-msg" }, t(copyKey)),
      h(
        "div",
        { class: "stat-row" },
        statTile(t("resultAcc"), data.total ? pct(data.correct / data.total) : "—"),
        statTile(t("resultAvg"), `${Math.round(data.avgMs)} ms`),
        statTile(t("resultStars"), `${data.stars} / 3`)
      )
    ),
    miss.length
      ? h(
          "div",
          { class: "miss-box" },
          h("h3", {}, t("misses")),
          h(
            "ul",
            {},
            miss.map((a) =>
              h(
                "li",
                {},
                h("b", {}, a.ch),
                h("span", { class: "morse-line" }, ...morseLine(a.ch)),
                h("em", {}, `${t("yourAnswer")} ${a.pick || "—"}`)
              )
            )
          )
        )
      : h("div", { class: "miss-box ok" }, t("allCorrect")),
    h(
      "div",
      { class: "result-actions" },
      h(
        "button",
        {
          class: "btn",
          type: "button",
          onclick: () => go(data.levelId === "weak" ? "/weak" : `/play/${data.levelId}/${data.mode}`),
        },
        t("again")
      ),
      canNext
        ? h(
            "button",
            { class: "btn primary", type: "button", onclick: () => go(`/play/${nextId}/${data.mode}`) },
            t("nextLevel", { n: nextId })
          )
        : h("a", { class: "btn primary", href: "#/" }, t("backLevels"))
    )
  );
}

/* ---------------- Free listen ---------------- */

function renderListen() {
  const s = store.settings;
  listenSession = listenSession || {
    mode: "letters",
    group: 5,
    text: "",
    revealed: false,
    kbPage: "letters",
    typed: "",
    paramsOpen: false,
    tx: "CQ DE IBX",
    kind: "copy",
  };
  if (listenSession.typed == null) listenSession.typed = "";
  if (!listenSession.kbPage) listenSession.kbPage = "letters";
  if (listenSession.tx == null) listenSession.tx = "CQ DE IBX";
  if (listenSession.kind !== "text") listenSession.kind = "copy";

  const page = h("div", { class: "page listen-page" });
  const fold = h("details", { class: "panel fold" });
  if (listenSession.paramsOpen) fold.open = true;
  fold.addEventListener("toggle", () => {
    listenSession.paramsOpen = fold.open;
  });
  fold.append(
    h(
      "summary",
      {},
      t("params"),
      h("span", { class: "fold-meta" }, `${s.wpm} WPM · ${s.freq} Hz`)
    ),
    slider(t("wpm"), "wpm", 8, 40, s.wpm, (v) => {
      store.updateSettings({ wpm: v });
      const meta = fold.querySelector(".fold-meta");
      if (meta) meta.textContent = `${v} WPM · ${store.settings.freq} Hz`;
    }),
    slider(t("farnsworth"), "fw", 5, 40, s.farnsworth, (v) => store.updateSettings({ farnsworth: v })),
    slider(t("toneHz"), "hz", 400, 900, s.freq, (v) => {
      store.updateSettings({ freq: v });
      const meta = fold.querySelector(".fold-meta");
      if (meta) meta.textContent = `${store.settings.wpm} WPM · ${v} Hz`;
    })
  );

  const kindSeg = h(
    "div",
    { class: "seg listen-kind" },
    [
      ["copy", t("listenCopy")],
      ["text", t("textPlay")],
    ].map(([id, label]) =>
      h(
        "button",
        {
          class: `seg-btn ${listenSession.kind === id ? "on" : ""}`,
          type: "button",
          "data-kind": id,
          onclick: () => setListenKind(id),
        },
        label
      )
    )
  );

  const sourceSeg = h(
    "div",
    { class: "seg" },
    [
      ["letters", t("randLetters")],
      ["words", t("commonWords")],
      ["q", t("qCodes")],
      ["digits", t("digitsPunct")],
    ].map(([id, label]) =>
      h(
        "button",
        {
          class: `seg-btn listen-mode ${listenSession.mode === id ? "on" : ""}`,
          type: "button",
          "data-mode": id,
          onclick: () => {
            listenSession.mode = id;
            for (const b of sourceSeg.querySelectorAll(".listen-mode")) {
              b.classList.toggle("on", b.getAttribute("data-mode") === id);
            }
          },
        },
        label
      )
    )
  );

  const copyPane = h(
    "div",
    { class: "listen-pane", id: "listen-copy" },
    h(
      "section",
      { class: "panel listen-board" },
      sourceSeg,
      h("div", { class: "copy-target", id: "copy-face" }, listenSession.revealed ? listenSession.text || "—" : "····"),
      h("div", { class: `copy-input ${listenSession.typed ? "" : "placeholder"}`, id: "copy-in" }, listenSession.typed || t("typeWhat")),
      h(
        "div",
        { class: "row-btns" },
        h("button", { class: "btn primary", type: "button", onclick: playCopy }, t("playGroup")),
        h("button", { class: "btn", type: "button", onclick: replayCopy }, t("replay")),
        h("button", { class: "btn", type: "button", onclick: checkCopy }, t("check"))
      )
    )
  );

  const textPane = h(
    "div",
    { class: "listen-pane", id: "listen-text" },
    h(
      "section",
      { class: "panel text-play" },
      h(
        "textarea",
        {
          class: "text-play-in",
          id: "text-play-in",
          rows: "4",
          placeholder: t("textPlayPh"),
          spellcheck: "false",
          autocapitalize: "characters",
          autocomplete: "off",
          oninput: (e) => {
            listenSession.tx = e.target.value;
            paintTxPreview();
          },
        },
        listenSession.tx || ""
      ),
      h("div", { class: "text-play-code", id: "text-play-code" }),
      h(
        "div",
        { class: "row-btns" },
        h(
          "button",
          { class: "btn primary", type: "button", id: "text-play-btn", onclick: toggleTypedText },
          t("play")
        )
      )
    )
  );

  const kbHost = h("div", { class: "listen-kb", id: "listen-kb" });

  function setListenKind(id) {
    listenSession.kind = id === "text" ? "text" : "copy";
    audio.stop();
    const isCopy = listenSession.kind === "copy";
    copyPane.hidden = !isCopy;
    textPane.hidden = isCopy;
    kbHost.hidden = !isCopy;
    for (const b of kindSeg.querySelectorAll(".seg-btn")) {
      b.classList.toggle("on", b.getAttribute("data-kind") === listenSession.kind);
    }
    if (!isCopy) paintTxPreview();
  }

  page.append(
    topbar({ title: t("freeListen"), sub: t("cwCopy") }),
    kindSeg,
    fold,
    copyPane,
    textPane,
    kbHost
  );
  setListenKind(listenSession.kind);

  const paintKb = () => {
    kbHost.innerHTML = "";
    kbHost.append(
      renderKeyboard({
        page: listenSession.kbPage,
        extras: true,
        onKey: typeCopy,
        onTogglePage: () => {
          listenSession.kbPage = listenSession.kbPage === "symbols" ? "letters" : "symbols";
          paintKb();
        },
      })
    );
  };
  paintKb();
  queueMicrotask(() => paintTxPreview());
  audio.onPlayChange = (v) => {
    const btn = document.getElementById("text-play-btn");
    if (btn) btn.textContent = v ? t("stop") : t("play");
    if (!v) paintTxPreview(-1);
  };
  on(() => {
    audio.onPlayChange = null;
  });

  const onKey = (e) => {
    if (listenSession.kind === "text") return;
    if (e.target.closest("input, textarea")) return;
    if (e.key === "Backspace") {
      e.preventDefault();
      typeCopy("⌫");
      return;
    }
    if (e.key === " ") {
      e.preventDefault();
      typeCopy(" ");
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      checkCopy();
      return;
    }
    const ch = eventToChar(e);
    if (ch) {
      e.preventDefault();
      typeCopy(ch);
    }
  };
  window.addEventListener("keydown", onKey);
  on(() => window.removeEventListener("keydown", onKey));
  return page;
}

function nextCopyText() {
  const unlocked = charsUpTo(store.unlocked, store.method());
  const letters = unlocked.filter((c) => /[A-Z]/.test(c));
  const pool = letters.length ? letters : LETTERS;
  switch (listenSession.mode) {
    case "words":
      return pick(CW_WORDS);
    case "q":
      return pick(QCODES);
    case "digits":
      return randomGroup([...DIGITS, ".", "/", "?"], 5);
    default:
      return randomGroup(pool, 5);
  }
}

function paintCopyIn() {
  const el = document.getElementById("copy-in");
  if (!el) return;
  const empty = !listenSession.typed;
  el.textContent = empty ? t("typeWhat") : listenSession.typed;
  el.classList.toggle("placeholder", empty);
}

function typeCopy(ch) {
  if (!listenSession) return;
  if (ch === "⌫") listenSession.typed = (listenSession.typed || "").slice(0, -1);
  else listenSession.typed = (listenSession.typed || "") + ch;
  paintCopyIn();
}

async function playCopy() {
  listenSession.text = nextCopyText();
  listenSession.revealed = false;
  listenSession.typed = "";
  const face = document.getElementById("copy-face");
  if (face) {
    face.textContent = t("playing");
    face.classList.remove("ok", "bad");
  }
  paintCopyIn();
  audio.stop();
  await audio.ensure();
  audio.abort = false;
  await audio.playText(listenSession.text);
  if (face && !listenSession.revealed) face.textContent = "····";
}

async function replayCopy() {
  if (!listenSession.text) return playCopy();
  audio.stop();
  await audio.ensure();
  audio.abort = false;
  await audio.playText(listenSession.text);
}

function txChars() {
  return String(listenSession?.tx || document.getElementById("text-play-in")?.value || "").toUpperCase();
}

function paintTxPreview(activeIdx = -1) {
  const el = document.getElementById("text-play-code");
  if (!el) return;
  el.innerHTML = "";
  const chars = txChars().split("");
  if (!chars.some((ch) => ch.trim())) {
    el.append(h("span", { class: "faint" }, "—"));
    return;
  }
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const prev = chars[i - 1];
    const isSep = ch === " " || ch === "\n" || ch === "\t";
    const prevSep = !prev || prev === " " || prev === "\n" || prev === "\t";
    if (i && !isSep && !prevSep) {
      el.append(h("span", { class: "tx-gap" }, LETTER_GAP));
    }
    const code = isSep ? "/" : prettyMorse(MORSE[ch] || "");
    el.append(
      h(
        "span",
        { class: `tx-ch${i === activeIdx ? " on" : ""}${code ? "" : " miss"}` },
        code || "¿"
      )
    );
  }
}

async function toggleTypedText() {
  const btn = document.getElementById("text-play-btn");
  if (audio.playing) {
    audio.stop();
    if (btn) btn.textContent = t("play");
    paintTxPreview(-1);
    return;
  }
  const raw = txChars();
  if (!raw.trim()) return;
  listenSession.tx = document.getElementById("text-play-in")?.value || raw;
  audio.stop();
  await audio.ensure();
  audio.abort = false;
  if (btn) btn.textContent = t("stop");
  await audio.playText(raw, (i) => paintTxPreview(i));
  if (btn) btn.textContent = t("play");
  if (!audio.abort) paintTxPreview(-1);
}

function checkCopy() {
  const face = document.getElementById("copy-face");
  if (!listenSession.text) return;
  const guess = (listenSession.typed || "").toUpperCase().replace(/\s+/g, "");
  const truth = listenSession.text.toUpperCase().replace(/\s+/g, "");
  listenSession.revealed = true;
  if (face) {
    face.textContent = listenSession.text;
    face.classList.toggle("ok", guess === truth);
    face.classList.toggle("bad", guess !== truth);
  }
  for (let i = 0; i < truth.length; i++) {
    store.recordChar(truth[i], guess[i] === truth[i], 0);
    if (guess[i] === truth[i]) store.reviewChar(truth[i], true);
  }
}

/* ---------------- Free tap ---------------- */

function renderKey() {
  const s = store.settings;
  const page = h("div", { class: "page" });
  const out = h("div", { class: "decode-out", id: "decode-out" });
  const live = h("div", { class: "live-line" }, t("now"), "：", h("b", { id: "free-live" }, "—"));

  page.append(
    topbar({ title: t("freeKey"), sub: s.keyMode === "iambic" ? t("iambic") : t("straight") }),
    h(
      "section",
      { class: "panel" },
      h(
        "div",
        { class: "seg" },
        h(
          "button",
          {
            class: `seg-btn ${s.keyMode === "straight" ? "on" : ""}`,
            type: "button",
            onclick: () => {
              store.updateSettings({ keyMode: "straight" });
              route();
            },
          },
          t("straight")
        ),
        h(
          "button",
          {
            class: `seg-btn ${s.keyMode === "iambic" ? "on" : ""}`,
            type: "button",
            onclick: () => {
              store.updateSettings({ keyMode: "iambic" });
              route();
            },
          },
          t("iambic")
        )
      ),
      h(
        "p",
        { class: "hint" },
        s.keyMode === "straight" ? t("straightHelp", { n: Math.round(audio.ditThresholdMs()) }) : t("iambicHelp")
      )
    ),
    h(
      "section",
      { class: "panel decode-panel" },
      live,
      out,
      h(
        "div",
        { class: "row-btns" },
        h("button", { class: "btn", type: "button", onclick: () => clearDecode() }, t("clear")),
        h("button", { class: "btn", type: "button", onclick: () => backspaceDecode() }, t("delChar"))
      )
    ),
    h("div", { class: "pad-wrap", id: "pad-wrap" })
  );

  queueMicrotask(() => {
    tapFree = { text: "" };
    mountKeyPad(document.getElementById("pad-wrap"), {
      onChar: (ch, pattern) => {
        tapFree.text += ch || `‹${prettyMorse(pattern)}›`;
        paintDecode();
      },
      onSpace: () => {
        if (tapFree.text && !tapFree.text.endsWith(" ")) tapFree.text += " ";
        paintDecode();
      },
      onLive: (buf) => {
        const el = document.getElementById("free-live");
        if (el) el.textContent = buf ? prettyMorse(buf) : "—";
      },
    });
  });
  return page;
}

function paintDecode() {
  const el = document.getElementById("decode-out");
  if (el) el.textContent = tapFree?.text || "";
}

function clearDecode() {
  if (tapFree) tapFree.text = "";
  paintDecode();
}

function backspaceDecode() {
  if (!tapFree) return;
  tapFree.text = tapFree.text.replace(/‹[^›]*›$|.$/, "");
  paintDecode();
}

function mountKeyPad(host, { onChar, onSpace, onLive }) {
  if (!host) return;
  audio.abort = false;
  const engine = new TapEngine(audio, { onChar, onSpace, onLive });
  engine.setMode(store.settings.keyMode);
  on(() => engine.reset());

  if (store.settings.keyMode === "iambic") {
    const row = h("div", { class: "paddles" });
    const left = h("div", { class: "pad paddle", role: "button", tabindex: "0" }, h("b", {}, "·"), h("span", {}, t("ditLeft")));
    const right = h("div", { class: "pad paddle", role: "button", tabindex: "0" }, h("b", {}, "−"), h("span", {}, t("dahRight")));
    row.append(left, right);
    host.append(row);
    engine.bindPaddle(left, "dit");
    engine.bindPaddle(right, "dah");
  } else {
    const pad = h(
      "div",
      { class: "pad straight", role: "button", tabindex: "-1" },
      h("div", { class: "pad-title" }, t("tapHere")),
      h("div", { class: "pad-sub" }, t("holdToKey"))
    );
    host.append(pad);
    engine.bindStraight(pad);
    const down = (e) => {
      if (e.code !== "Space" || e.repeat) return;
      if (e.target.closest("input, textarea")) return;
      e.preventDefault();
      engine.straightDown();
      pad.classList.add("is-down");
    };
    const up = (e) => {
      if (e.code !== "Space") return;
      e.preventDefault();
      engine.straightUp();
      pad.classList.remove("is-down");
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    on(() => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    });
  }
}

/* ---------------- Dictionary ---------------- */

function renderDict() {
  const filter = renderDict._filter || "letter";
  const groups = { letter: LETTERS, digit: DIGITS, punct: PUNCT, extras: EXTRAS };
  const list = groups[filter] || LETTERS;
  const page = h("div", { class: "page" });
  page.append(
    topbar({ title: t("dictTitle"), sub: t("dictSub") }),
    h(
      "div",
      { class: "seg sticky" },
      [
        ["letter", t("letters")],
        ["digit", t("digits")],
        ["punct", t("punct")],
        ["extras", t("extras")],
        ["phrase", t("phrases")],
        ["free", t("freeText")],
      ].map(([id, label]) =>
        h(
          "button",
          {
            class: `seg-btn ${filter === id ? "on" : ""}`,
            type: "button",
            onclick: () => {
              renderDict._filter = id;
              route();
            },
          },
          label
        )
      )
    )
  );
  if (filter === "free") {
    page.append(renderDictFree());
    return page;
  }
  if (filter === "phrase") {
    const lang = store.lang();
    page.append(
      h(
        "div",
        { class: "dict-grid phrases" },
        PHRASEBOOK.map((item) => {
          const fused = Boolean(PROSIGN_CODES[item]);
          const mean = phraseGloss(item, lang);
          return h(
            "button",
            {
              class: `dict-tile phrase ${fused ? "fused" : ""}`,
              type: "button",
              onclick: () => playItem(item),
            },
            h(
              "span",
              { class: "dict-head" },
              h("span", { class: "dict-ch" }, item),
              fused ? h("span", { class: "dict-tag" }, t("prosignFused")) : null
            ),
            h("span", { class: "dict-code morse-line" }, ...morseLine(item)),
            mean ? h("span", { class: "dict-mean" }, mean) : null
          );
        })
      )
    );
    return page;
  }
  page.append(
    h(
      "div",
      { class: "dict-grid" },
      list.map((ch) => {
        const acc = store.charAccuracy(ch);
        return h(
          "button",
          {
            class: `dict-tile ${acc != null && acc < 0.75 ? "weak" : ""}`,
            type: "button",
            onclick: () => playItem(ch),
          },
          h("span", { class: "dict-ch" }, ch),
          h("span", { class: "dict-code" }, prettyMorse(MORSE[ch])),
          acc != null ? h("span", { class: "dict-acc" }, pct(acc)) : null
        );
      })
    )
  );
  return page;
}

function renderDictFree() {
  const draft = renderDict._morse || "";
  const out = renderDict._decoded || "";
  const box = h("section", { class: "panel dict-free" });
  const input = h("textarea", {
    class: "text-play-in",
    id: "morse-in",
    rows: "4",
    placeholder: t("freeTextPh"),
    spellcheck: "false",
    autocapitalize: "off",
    autocomplete: "off",
    oninput: (e) => {
      renderDict._morse = e.target.value;
    },
  });
  input.value = draft;
  const result = h(
    "div",
    { class: `dict-decode ${out ? "" : "empty"}`, id: "morse-out" },
    out || t("freeTextEmpty")
  );
  const translate = () => {
    const raw = document.getElementById("morse-in")?.value || "";
    renderDict._morse = raw;
    const text = decodeMorseText(raw);
    renderDict._decoded = text;
    const el = document.getElementById("morse-out");
    if (el) {
      el.textContent = text || t("freeTextEmpty");
      el.classList.toggle("empty", !text);
    }
  };
  box.append(
    h("p", { class: "hint" }, t("freeTextHint")),
    input,
    h(
      "div",
      { class: "row-btns" },
      h("button", { class: "btn primary", type: "button", onclick: translate }, t("translate")),
      h(
        "button",
        {
          class: "btn",
          type: "button",
          onclick: async () => {
            translate();
            const text = renderDict._decoded;
            if (text) await playItem(text);
          },
        },
        t("play")
      )
    ),
    result
  );
  return box;
}

/* ---------------- Settings ---------------- */

function renderSettings() {
  const s = store.settings;
  const method = store.method();
  const lang = store.lang();
  const page = h("div", { class: "page" });
  page.append(
    topbar({
      title: t("settings"),
      sub: t("local"),
      back: () => go("/"),
      action: h("span", { class: "topbar-spacer", "aria-hidden": "true" }),
    }),
    h(
      "section",
      { class: "panel" },
      h("h3", {}, t("language")),
      h(
        "div",
        { class: "seg" },
        Object.entries(LANGS).map(([id, label]) =>
          h(
            "button",
            {
              class: `seg-btn ${lang === id ? "on" : ""}`,
              type: "button",
              onclick: () => {
                store.updateSettings({ lang: id });
                route();
              },
            },
            label
          )
        )
      )
    ),
    h(
      "section",
      { class: "panel" },
      h("h3", {}, t("curriculum")),
      h(
        "div",
        { class: "seg" },
        Object.values(CURRICULA).map((c) =>
          h(
            "button",
            {
              class: `seg-btn ${method === c.id ? "on" : ""}`,
              type: "button",
              onclick: () => {
                if (c.id === method) return;
                store.updateSettings({ curriculum: c.id });
                route();
              },
            },
            c.id === "et" ? (lang === "en" ? "ET mirrors" : "ET 镜像") : "Koch"
          )
        )
      ),
      h("p", { class: "hint" }, method === "et" ? t("curriculumEt") : t("curriculumKoch"))
    ),
    h(
      "section",
      { class: "panel" },
      h("h3", {}, t("reviewMode")),
      h(
        "div",
        { class: "seg" },
        [
          ["koch", t("reviewKoch")],
          ["srs", t("reviewSrs")],
        ].map(([id, label]) =>
          h(
            "button",
            {
              class: `seg-btn ${s.reviewMode === id ? "on" : ""}`,
              type: "button",
              onclick: () => {
                store.updateSettings({ reviewMode: id });
                route();
              },
            },
            label
          )
        )
      ),
      h("p", { class: "hint" }, s.reviewMode === "koch" ? t("reviewKochHint") : t("reviewSrsHint"))
    ),
    h(
      "section",
      { class: "panel" },
      h("h3", {}, t("errorVibrate")),
      h(
        "div",
        { class: "seg" },
        [
          [true, t("errorVibrateOn")],
          [false, t("errorVibrateOff")],
        ].map(([on, label]) =>
          h(
            "button",
            {
              class: `seg-btn ${s.errorVibrate === on ? "on" : ""}`,
              type: "button",
              onclick: () => {
                store.updateSettings({ errorVibrate: on });
                if (on) vibrateError();
                route();
              },
            },
            label
          )
        )
      ),
      h("p", { class: "hint" }, t("errorVibrateHint"))
    ),
    h(
      "section",
      { class: "panel" },
      h("h3", {}, t("radio")),
      slider("WPM", "s-wpm", 8, 40, s.wpm, (v) => store.updateSettings({ wpm: v })),
      slider("Farnsworth", "s-fw", 5, 40, s.farnsworth, (v) => store.updateSettings({ farnsworth: v })),
      slider(t("toneHz"), "s-hz", 400, 900, s.freq, (v) => store.updateSettings({ freq: v })),
      slider(t("volume"), "s-vol", 0, 100, Math.round(s.volume * 100), (v) =>
        store.updateSettings({ volume: v / 100 })
      ),
      h("div", { class: "output-field" },
        h("span", { class: "output-label" }, t("output")),
        h(
          "div",
          { class: "seg" },
          [
            ["outputSound", t("outputSound")],
            ["outputFlash", t("outputFlash")],
          ].map(([key, label]) =>
            h(
              "button",
              {
                class: `seg-btn ${s[key] ? "on" : ""}`,
                type: "button",
                "aria-pressed": s[key] ? "true" : "false",
                onclick: () => {
                  const next = !s[key];
                  store.updateSettings({ [key]: next });
                  if (key === "outputFlash" && store.settings.outputFlash) previewFlash();
                  if (!store.settings.outputFlash) hideFlash();
                  route();
                },
              },
              label
            )
          )
        ),
        h("p", { class: "hint" }, t("outputHint"))
      ),
      h("button", { class: "btn", type: "button", onclick: testTone }, t("testCq"))
    ),
    h(
      "section",
      { class: "panel" },
      h("h3", {}, t("about")),
      h("p", { class: "hint" }, t("aboutBody")),
      h(
        "button",
        {
          class: "btn danger",
          type: "button",
          onclick: () => {
            if (confirm(t("resetConfirm"))) {
              store.reset();
              go("/");
            }
          },
        },
        t("reset")
      )
    )
  );
  return page;
}

function slider(label, id, min, max, value, onChange) {
  const val = h("b", { class: "sl-val" }, String(value));
  const input = h("input", {
    id,
    type: "range",
    min,
    max,
    value,
    oninput: (e) => {
      const v = Number(e.target.value);
      val.textContent = String(v);
      onChange(v);
    },
  });
  return h("label", { class: "sl" }, h("span", {}, label, val), input);
}

async function testTone() {
  audio.stop();
  await audio.ensure();
  audio.abort = false;
  await audio.playText("CQ DE IBX");
}

function hideFlash() {
  clearTimeout(flashLeaveTimer);
  flashLeaveTimer = 0;
  flashSession = false;
  flashClosing = false;
  flashPat = "";
  flashPatEl.textContent = "";
  flashEl.hidden = true;
  flashEl.classList.remove("lit", "can-close");
  releaseWakeLock();
}

function enterFlash() {
  if (!flashClosing) {
    clearTimeout(flashLeaveTimer);
    flashLeaveTimer = 0;
  }
  flashEl.hidden = false;
  acquireWakeLock();
}

function scheduleLeaveFlash(ms = 200) {
  clearTimeout(flashLeaveTimer);
  flashEl.classList.add("can-close");
  flashLeaveTimer = setTimeout(() => {
    flashLeaveTimer = 0;
    if (!audio.playing) hideFlash();
  }, ms);
}

function setFlashMark(el) {
  if (!el) flashPat = "";
  else flashPat += el;
  flashPatEl.textContent = prettyMorse(flashPat);
}

function setFlashSession(playing) {
  if (!store.settings.outputFlash) {
    hideFlash();
    return;
  }
  if (playing) {
    flashClosing = false;
    flashSession = true;
    flashEl.classList.remove("can-close");
    enterFlash();
    flashEl.classList.remove("lit");
    return;
  }
  flashSession = false;
  flashClosing = true;
  flashEl.classList.remove("lit");
  scheduleLeaveFlash(200);
}

function setFlashGate(on) {
  if (!store.settings.outputFlash) {
    hideFlash();
    return;
  }
  if (on) {
    if (flashClosing && !audio.playing) return;
    enterFlash();
    flashEl.classList.add("lit");
    return;
  }
  flashEl.classList.remove("lit");
  if (!flashSession && !audio.playing && !flashClosing) {
    scheduleLeaveFlash(Math.max(400, audio.charGapMs()));
  }
}

function previewFlash() {
  enterFlash();
  flashEl.classList.add("lit");
  scheduleLeaveFlash(220);
}

async function acquireWakeLock() {
  if (wakeLock || !navigator.wakeLock?.request) return;
  try {
    wakeLock = await navigator.wakeLock.request("screen");
    wakeLock.addEventListener("release", () => {
      wakeLock = null;
    });
  } catch {
    wakeLock = null;
  }
}

function releaseWakeLock() {
  if (!wakeLock) return;
  wakeLock.release().catch(() => {});
  wakeLock = null;
}

/* ---------------- boot ---------------- */

audio.onPlayChange = setFlashSession;
audio.onGate = setFlashGate;
audio.onMark = setFlashMark;

flashEl.addEventListener("click", () => {
  if (!audio.playing) hideFlash();
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) releaseWakeLock();
  else if (flashSession) acquireWakeLock();
});

window.addEventListener("hashchange", route);
window.addEventListener("pointerdown", () => audio.ensure(), { once: true });

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

route();
