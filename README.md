# Morse Ibex

**English** · [中文](README.zh-CN.md)

Koch / ET-mirror Morse trainer. Hear a character and pick it, see a character and key it, free-copy CW, on-screen straight / iambic paddles, and a lookup book. Static PWA. Progress stays on this device. Works offline.

**Live:** https://listeng.github.io/morse-ibex/

## Features

- **Level campaign** — Receive (hear → choose) and Send (key the pattern). Score ≥ 80% to unlock the next level. 1–3 stars from accuracy and reaction time.
- **Two curricula** — Koch (starts at K, M) and ET-mirror (E/T → A/N → I/M…). Progress is stored separately.
- **Review** — Default spaced-repetition: only due characters and the miss bank. Or classic Koch full-set review of everything learned so far.
- **Weak items** — Extra session for characters with low accuracy.
- **Free copy** — Random letters, common words, Q-codes, digits & punctuation. WPM, Farnsworth spacing, tone, and volume are adjustable.
- **On-screen key** — Straight key (hold duration = dit / dah) or Iambic paddles (left dit, right dah, both = squeeze).
- **Book** — A–Z, 0–9, common punctuation, a few extras. Tap to hear the standard tone.
- **UI language** — Chinese / English, saved locally.

## Run locally

ES modules will not load from `file://`. Serve the folder:

```bash
npm start
# or
python3 -m http.server 5173
```

Open http://localhost:5173

On a phone, open the same LAN URL and “Add to Home Screen”. The service worker caches static assets so later visits work offline.

## Curriculum

Each track has 17 levels: 13 letter levels, then 4 for digits and punctuation.

| Level | Koch | ET-mirror |
| --- | --- | --- |
| 1 | K M | E T |
| 2 | R S | A N |
| 3 | U A | I M |
| 4 | P T | S O |
| 5 | L O | U D |
| 6 | W I | R K |
| 7 | N J | W G |
| 8 | E F | V B |
| 9 | Y V | F L |
| 10 | G Q | P J |
| 11 | Z H | Y Q |
| 12 | B C | H C |
| 13 | D X | X Z |
| 14–16 | 1–0 | same |
| 17 | . / ? | same |

Inside a level: learn the letter, learn the code, shuffled drill, then older characters come back according to the review mode, then a mixed test.

## Radio settings

Defaults: 20 WPM, Farnsworth 15, 650 Hz. Element timing is `1200 / WPM` ms. Character and word gaps use the Farnsworth unit so the brain has time to catch up. Tone is a live sine from the Web Audio API — no audio files.

## Layout

```
index.html              entry
manifest.webmanifest    PWA manifest
sw.js                   offline cache
css/app.css             dark radio UI
js/app.js               routes, levels, copy, key, book, settings
js/audio.js             Morse tone + live sidetone
js/tap.js               straight / iambic decoder
js/data.js              codebook, curricula, word lists
js/store.js             progress, settings, SRS, miss bank (localStorage)
js/i18n.js              zh / en strings
icons/icon.svg          icon
fonts/                  Sora + JetBrains Mono (OFL, local woff2)
```

No build step, no framework, no CDN. Storage key is `morse-ibex-v1`. Resetting progress clears levels and stats; settings stay.

73.
