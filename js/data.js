/** Morse 码表、Koch 关卡与训练词库 */

export const MORSE = {
  A: ".-",
  B: "-...",
  C: "-.-.",
  D: "-..",
  E: ".",
  F: "..-.",
  G: "--.",
  H: "....",
  I: "..",
  J: ".---",
  K: "-.-",
  L: ".-..",
  M: "--",
  N: "-.",
  O: "---",
  P: ".--.",
  Q: "--.-",
  R: ".-.",
  S: "...",
  T: "-",
  U: "..-",
  V: "...-",
  W: ".--",
  X: "-..-",
  Y: "-.--",
  Z: "--..",
  0: "-----",
  1: ".----",
  2: "..---",
  3: "...--",
  4: "....-",
  5: ".....",
  6: "-....",
  7: "--...",
  8: "---..",
  9: "----.",
  ".": ".-.-.-",
  ",": "--..--",
  "?": "..--..",
  "/": "-..-.",
  "=": "-...-",
  "+": ".-.-.",
  ":": "---...",
  ";": "-.-.-.",
  "'": ".----.",
  '"': ".-..-.",
  "(": "-.--.",
  ")": "-.--.-",
  "@": ".--.-.",
  "-": "-....-",
  "!": "-.-.--",
  Ä: ".-.-",
  Ö: "---.",
  Ü: "..--",
  É: "..-..",
  Ñ: "--.--",
};

export const REVERSE_MORSE = Object.fromEntries(
  Object.entries(MORSE).map(([ch, code]) => [code, ch])
);

export const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
export const DIGITS = "0123456789".split("");
export const PUNCT = [".", ",", "?", "/", "=", "+", ":", ";", "'", '"', "(", ")", "@", "-", "!"];
export const EXTRAS = ["Ä", "Ö", "Ü", "É", "Ñ"];

export const KB_LETTERS = [
  "1234567890".split(""),
  "QWERTYUIOP".split(""),
  "ASDFGHJKL".split(""),
  "ZXCVBNM".split(""),
];

export const KB_SYMBOLS = [
  [".", ",", "?", "/", "=", "+"],
  [":", ";", "'", '"', "(", ")"],
  ["-", "@", "!", "Ä", "Ö", "Ü"],
  ["É", "Ñ"],
];

const NUM_STAGE = {
  id: "nums",
  title: "STAGE 2",
  subtitle: "数字与常用标点",
  levels: [
    { id: 14, chars: ["1", "2", "3"] },
    { id: 15, chars: ["4", "5", "6"] },
    { id: 16, chars: ["7", "8", "9", "0"] },
    { id: 17, chars: [".", "/", "?"] },
  ],
};

/** 程序信号：整段连发，字母间不加间隔 */
export const PROSIGN_CODES = {
  AR: ".-.-.",
  SK: "...-.-",
  BT: "-...-",
  KN: "-.--.",
  AS: ".-...",
  SN: "...-.",
};

export const PROSIGNS = Object.keys(PROSIGN_CODES);

export const ABBREVS = [
  "73",
  "88",
  "DE",
  "BK",
  "TNX",
  "PSE",
  "AGN",
  "FB",
  "OM",
  "YL",
  "UR",
  "HR",
  "HW",
  "CPY",
  "WX",
  "RIG",
  "ANT",
  "NAME",
];

export const CALLSIGNS = ["IBX", "W1AW", "K1AB", "N0AX"];

export const PHRASES = ["CQ DE", "UR RST", "TNX FER QSO", "73 ES CUL", "NAME IS", "QTH IS"];

const TRAFFIC_STAGES = [
  {
    id: "traffic",
    title: "STAGE 3",
    subtitle: "标点与扩展字母",
    levels: [
      { id: 18, chars: [",", "=", "+", ":", ";", "'"] },
      { id: 19, chars: ['"', "(", ")", "@", "-", "!"] },
      { id: 20, chars: ["Ä", "Ö", "Ü", "É", "Ñ"] },
    ],
  },
  {
    id: "onair",
    title: "STAGE 4",
    subtitle: "通联用语",
    levels: [
      { id: 21, items: ["AR", "SK", "BT", "KN", "AS", "SN"], kind: "prosign" },
      { id: 22, items: ["QRL", "QRM", "QRN", "QRO", "QRP", "QRS"], kind: "qcode" },
      { id: 23, items: ["QRT", "QRU", "QRV", "QRX", "QRZ", "QSL"], kind: "qcode" },
      { id: 24, items: ["QSO", "QSY", "QTH", "QTR", "RST", "CQ"], kind: "qcode" },
      { id: 25, items: ["73", "88", "DE", "BK", "TNX", "PSE", "FB", "OM"], kind: "abbrev" },
      { id: 26, items: ["YL", "UR", "HR", "HW", "WX", "RIG", "ANT", "NAME"], kind: "abbrev" },
      { id: 27, items: ["IBX", "W1AW", "K1AB", "N0AX", "THE", "AND"], kind: "word" },
      { id: 28, items: ["CQ DE", "UR RST", "TNX FER QSO", "73 ES CUL", "NAME IS", "QTH IS"], kind: "phrase" },
    ],
  },
];

function packLevels(stages) {
  return stages.flatMap((s) =>
    s.levels.map((lv) => ({ ...lv, stageId: s.id, stageTitle: s.subtitle }))
  );
}

/** Koch：从易混码起步，强调实战听音 */
const KOCH_STAGES = [
  {
    id: "letters",
    title: "STAGE 1",
    subtitle: "基础字母",
    levels: [
      { id: 1, chars: ["K", "M"] },
      { id: 2, chars: ["R", "S"] },
      { id: 3, chars: ["U", "A"] },
      { id: 4, chars: ["P", "T"] },
      { id: 5, chars: ["L", "O"] },
      { id: 6, chars: ["W", "I"] },
      { id: 7, chars: ["N", "J"] },
      { id: 8, chars: ["E", "F"] },
      { id: 9, chars: ["Y", "V"] },
      { id: 10, chars: ["G", "Q"] },
      { id: 11, chars: ["Z", "H"] },
      { id: 12, chars: ["B", "C"] },
      { id: 13, chars: ["D", "X"] },
    ],
  },
  NUM_STAGE,
  ...TRAFFIC_STAGES,
];

/** ET / 镜像：从最短码按二叉树与反码对照往上长 */
const ET_STAGES = [
  {
    id: "letters",
    title: "STAGE 1",
    subtitle: "镜像字母",
    levels: [
      { id: 1, chars: ["E", "T"] },
      { id: 2, chars: ["A", "N"] },
      { id: 3, chars: ["I", "M"] },
      { id: 4, chars: ["S", "O"] },
      { id: 5, chars: ["U", "D"] },
      { id: 6, chars: ["R", "K"] },
      { id: 7, chars: ["W", "G"] },
      { id: 8, chars: ["V", "B"] },
      { id: 9, chars: ["F", "L"] },
      { id: 10, chars: ["P", "J"] },
      { id: 11, chars: ["Y", "Q"] },
      { id: 12, chars: ["H", "C"] },
      { id: 13, chars: ["X", "Z"] },
    ],
  },
  NUM_STAGE,
  ...TRAFFIC_STAGES,
];

export const CURRICULA = {
  koch: {
    id: "koch",
    title: "Koch",
    kicker: "KOCH",
    blurbKey: "blurbKoch",
    stages: KOCH_STAGES,
    levels: packLevels(KOCH_STAGES),
  },
  et: {
    id: "et",
    title: "ET 镜像",
    kicker: "ET · AN · IM",
    blurbKey: "blurbEt",
    stages: ET_STAGES,
    levels: packLevels(ET_STAGES),
  },
};

export function normalizeMethod(method) {
  return method === "et" ? "et" : "koch";
}

export function getCurriculum(method) {
  return CURRICULA[normalizeMethod(method)];
}

export function getStages(method) {
  return getCurriculum(method).stages;
}

export function getLevels(method) {
  return getCurriculum(method).levels;
}

export function levelCount(method) {
  return getLevels(method).length;
}

export function getLevel(id, method) {
  return getLevels(method).find((l) => l.id === Number(id));
}

export function lessonItems(level) {
  if (!level) return [];
  return (level.items || level.chars || []).slice();
}

/** 本关及之前解锁的全部练习项（含单词 / 短语） */
export function itemsUpTo(levelId, method) {
  const id = Number(levelId);
  const set = [];
  for (const lv of getLevels(method)) {
    if (lv.id > id) break;
    set.push(...lessonItems(lv));
  }
  return set;
}

/** 本关及之前解锁的单字符（听音随机字母用） */
export function charsUpTo(levelId, method) {
  const id = Number(levelId);
  const set = [];
  for (const lv of getLevels(method)) {
    if (lv.id > id) break;
    if (lv.chars) set.push(...lv.chars);
  }
  return set;
}

export function isMultiItem(item) {
  return String(item || "").length > 1;
}

/** @deprecated 兼容旧引用，默认 Koch */
export const STAGES = KOCH_STAGES;
export const LEVELS = packLevels(KOCH_STAGES);

export const QCODES = [
  "CQ",
  "DE",
  "QRL",
  "QRM",
  "QRN",
  "QRO",
  "QRP",
  "QRQ",
  "QRS",
  "QRT",
  "QRU",
  "QRV",
  "QRX",
  "QRZ",
  "QSL",
  "QSO",
  "QSP",
  "QSY",
  "QTH",
  "QTR",
  "RST",
  "73",
  "88",
  "BK",
  "KN",
  "SK",
];

export const CW_WORDS = [
  "THE",
  "BE",
  "TO",
  "OF",
  "AND",
  "IN",
  "THAT",
  "HAVE",
  "IT",
  "FOR",
  "NOT",
  "ON",
  "WITH",
  "AS",
  "YOU",
  "DO",
  "AT",
  "THIS",
  "BUT",
  "HIS",
  "BY",
  "FROM",
  "THEY",
  "WE",
  "SAY",
  "HER",
  "SHE",
  "OR",
  "AN",
  "WILL",
  "MY",
  "ONE",
  "ALL",
  "WOULD",
  "THERE",
  "WHAT",
  "SO",
  "UP",
  "OUT",
  "IF",
  "ABOUT",
  "WHO",
  "GET",
  "WHICH",
  "GO",
  "ME",
  "WHEN",
  "MAKE",
  "CAN",
  "LIKE",
  "TIME",
  "NO",
  "JUST",
  "HIM",
  "KNOW",
  "TAKE",
  "INTO",
  "YEAR",
  "YOUR",
  "GOOD",
  "SOME",
  "COULD",
  "THEM",
  "SEE",
  "OTHER",
  "THAN",
  "THEN",
  "NOW",
  "LOOK",
  "ONLY",
  "COME",
  "ITS",
  "OVER",
  "THINK",
  "ALSO",
  "BACK",
  "AFTER",
  "USE",
  "TWO",
  "HOW",
  "OUR",
  "WORK",
  "FIRST",
  "WELL",
  "WAY",
  "EVEN",
  "NEW",
  "WANT",
  "ANY",
  "THESE",
  "GIVE",
  "DAY",
  "MOST",
  "US",
  "NAME",
  "RIG",
  "ANT",
  "WX",
  "TNX",
  "HPE",
  "FB",
  "OM",
  "YL",
  "HR",
  "PSE",
  "AGN",
  "HW",
  "CPY",
  "UR",
];

export const PHRASE_GLOSS = {
  AR: { zh: "报文结束", en: "End of message" },
  SK: { zh: "通信结束", en: "End of work" },
  BT: { zh: "分段 / 分隔", en: "Break / separator" },
  KN: { zh: "请指定台回复", en: "Invite named station only" },
  AS: { zh: "请稍等", en: "Wait" },
  SN: { zh: "明白 / 抄到", en: "Understood" },
  CQ: { zh: "呼叫任意台", en: "Calling any station" },
  DE: { zh: "这是 / 来自", en: "From / this is" },
  QRL: { zh: "此频率有人用吗？", en: "Is this frequency busy?" },
  QRM: { zh: "人为干扰", en: "Man-made interference" },
  QRN: { zh: "天电干扰", en: "Atmospheric noise" },
  QRO: { zh: "加大功率", en: "Increase power" },
  QRP: { zh: "减小功率", en: "Decrease power" },
  QRQ: { zh: "请发快一点", en: "Send faster" },
  QRS: { zh: "请发慢一点", en: "Send slower" },
  QRT: { zh: "停止发射", en: "Stop sending" },
  QRU: { zh: "我没有给你的事", en: "I have nothing for you" },
  QRV: { zh: "我准备好了", en: "I am ready" },
  QRX: { zh: "请稍候", en: "Stand by" },
  QRZ: { zh: "谁在呼叫我？", en: "Who is calling me?" },
  QSL: { zh: "确认收到", en: "Acknowledge receipt" },
  QSO: { zh: "通联", en: "A contact" },
  QSP: { zh: "代为转发", en: "Relay" },
  QSY: { zh: "改到另一频率", en: "Change frequency" },
  QTH: { zh: "所在地", en: "Location" },
  QTR: { zh: "现在时刻", en: "Exact time" },
  RST: { zh: "可读性·信号·音调", en: "Readability-strength-tone" },
  73: { zh: "再见 / 致意", en: "Best regards" },
  88: { zh: "亲爱的问候", en: "Love and kisses" },
  BK: { zh: "插入", en: "Break-in" },
  TNX: { zh: "谢谢", en: "Thanks" },
  PSE: { zh: "请", en: "Please" },
  AGN: { zh: "再来一次", en: "Again" },
  FB: { zh: "很好", en: "Fine business" },
  OM: { zh: "老兄（男操作员）", en: "Old man" },
  YL: { zh: "女操作员", en: "Young lady" },
  UR: { zh: "你的", en: "Your" },
  HR: { zh: "这里", en: "Here" },
  HW: { zh: "如何 / 怎样", en: "How" },
  CPY: { zh: "抄收", en: "Copy" },
  WX: { zh: "天气", en: "Weather" },
  RIG: { zh: "电台设备", en: "Radio set" },
  ANT: { zh: "天线", en: "Antenna" },
  NAME: { zh: "姓名", en: "Name" },
  "CQ DE": { zh: "某某呼叫，这是…", en: "Calling, this is…" },
  "UR RST": { zh: "你的信号报告是", en: "Your RST is" },
  "TNX FER QSO": { zh: "谢谢这次通联", en: "Thanks for the QSO" },
  "73 ES CUL": { zh: "再见，下次见", en: "73 and see you later" },
  "NAME IS": { zh: "我的名字是", en: "Name is" },
  "QTH IS": { zh: "我的所在地是", en: "QTH is" },
};

export function phraseGloss(item, lang) {
  const row = PHRASE_GLOSS[item];
  if (!row) return "";
  return lang === "en" ? row.en : row.zh;
}

export const PHRASEBOOK = [
  ...PROSIGNS,
  ...QCODES,
  "TNX",
  "PSE",
  "AGN",
  "FB",
  "OM",
  "YL",
  "UR",
  "HR",
  "HW",
  "CPY",
  "WX",
  "RIG",
  "ANT",
  "NAME",
  ...PHRASES,
].filter((item, i, arr) => arr.indexOf(item) === i);

export function prettyMorse(code) {
  return (code || "")
    .split("")
    .map((c) => (c === "." ? "·" : c === "-" ? "−" : c))
    .join(" ");
}

/** Visible letter-space (U+2423 OPEN BOX). Bundled in JetBrains Mono latin. */
export const LETTER_GAP = "␣";

export function prettyItemWords(item) {
  const key = String(item || "");
  if (PROSIGN_CODES[key]) return [prettyMorse(PROSIGN_CODES[key])];
  return key
    .toUpperCase()
    .split(/\s+/)
    .map((word) =>
      word
        .split("")
        .map((ch) => prettyMorse(MORSE[ch] || ""))
        .filter(Boolean)
        .join(` ${LETTER_GAP} `)
    )
    .filter(Boolean);
}

export function prettyItem(item) {
  return prettyItemWords(item).join(" / ");
}

/** `.-/...-/.--.` 或 `.- ...- .--.` → AVP；`//` 或连续空格分词 */
export function decodeMorseText(raw) {
  const norm = String(raw || "")
    .replace(/[·•]/g, ".")
    .replace(/[−–—_]/g, "-")
    .trim();
  if (!norm) return "";
  return norm
    .split(/\/{2,}|\s{2,}/)
    .map((word) =>
      word
        .split(/[/\s]+/)
        .filter(Boolean)
        .map((tok) => REVERSE_MORSE[tok.replace(/[^.-]/g, "")] || "?")
        .join("")
    )
    .join(" ");
}

export function encodeText(text) {
  return String(text)
    .toUpperCase()
    .split("")
    .map((ch) => {
      if (ch === " ") return "/";
      return MORSE[ch] || "";
    })
    .filter(Boolean)
    .join(" ");
}

export function decodePattern(pattern) {
  const key = (pattern || "").replace(/\s+/g, "");
  return REVERSE_MORSE[key] || null;
}

export function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function randomGroup(chars, n = 5) {
  return Array.from({ length: n }, () => pick(chars)).join("");
}
