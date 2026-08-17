# Morse Ibex

**English** · [中文](README.zh-CN.md)

Koch / ET-mirror Morse trainer. Hear a character and pick it, see a character and key it, free-copy CW, on-screen straight / iambic paddles, and a lookup book. After the letters come punctuation, prosigns, Q-codes, and on-air phrases.

Installable PWA: add it to the phone home screen or install it on the desktop. After the first visit the service worker caches the app, fonts, and tone engine, so it runs fully offline — no account, nothing uploaded, no network required.

**Live:** https://listeng.github.io/morse-ibex/

## Features

- **Level campaign** — Receive (hear → choose) and Send (key the pattern). Score ≥ 80% to unlock the next level. 1–3 stars from accuracy and reaction time. 28 levels per track.
- **Two curricula** — Koch (starts at K, M) and ET-mirror (E/T → A/N → I/M…). Progress is stored separately. Levels 14–28 are shared.
- **Review** — Default is classic Koch: every earlier character once per level. Optional memory curve schedules by **completed lessons**, not calendar days (1 / 3 / 7 / 16 / 35 sessions; a miss comes back next lesson). Extra hits in the same lesson do not stretch the gap.
- **Weak items** — Extra session for characters with low accuracy.
- **Free copy** — Random letters, common words, Q-codes, digits & punctuation. WPM, Farnsworth spacing, tone, and volume are adjustable. A second pane plays any text you type.
- **On-screen key** — Straight key (hold duration = dit / dah) or Iambic paddles (left dit, right dah, both = squeeze).
- **Book** — Letters, digits, punctuation, extras, on-air phrases with glosses, and a Morse-to-text box (`.-/...-/.--.`). Prosigns (AR, SK, …) play as one run-on character.
- **Output** — Sound on by default. Optional screen-flash lamp. Optional haptic on a wrong tap (Android).
- **UI language** — English / Chinese, saved locally. New installs default to English.

## Run locally

ES modules will not load from `file://`. Serve the folder:

```bash
npm start
# or
python3 -m http.server 5173
```

Open http://localhost:5173

On a phone or desktop, open the same URL and use “Add to Home Screen” / “Install app”. After that first load it is a full offline app.

## Curriculum

Each track has 28 levels. Letters split by method; from 14 on both tracks share the same set.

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
| 18 | , = + : ; ' | same |
| 19 | " ( ) @ - ! | same |
| 20 | Ä Ö Ü É Ñ | same |
| 21 | AR SK BT KN AS SN (prosigns, no letter gap) | same |
| 22–24 | Q-codes | same |
| 25–26 | Abbreviations (73 TNX PSE …) | same |
| 27 | Callsigns and words | same |
| 28 | Phrases (CQ DE, TNX FER QSO, …) | same |

Inside a character level: learn the letter, learn the code, shuffled drill, then older items come back according to the review mode, then a mixed test. Word / phrase levels use a short multiple-choice receive and keyed send of the whole item.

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
