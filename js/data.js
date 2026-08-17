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

/** 本关及之前解锁的全部字符 */
export function charsUpTo(levelId, method) {
  const id = Number(levelId);
  const set = [];
  for (const lv of getLevels(method)) {
    if (lv.id > id) break;
    set.push(...lv.chars);
  }
  return set;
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

export function prettyMorse(code) {
  return (code || "")
    .split("")
    .map((c) => (c === "." ? "·" : c === "-" ? "−" : c))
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
