# Morse Ibex

[English](README.md) · **中文**

按 Koch / ET 镜像课表拆关的 Morse 电码练习。听音辨字、看字发音、自由抄收、屏幕电报键、字典速查。纯静态 PWA，进度只存在本机，可离线使用。

**在线访问：** https://listeng.github.io/morse-ibex/

## 功能

- **关卡闯关**：接收（听音选字）和发送（敲出点划）两条线，正确率 ≥ 80% 解锁下一关，按正确率与反应速度评 1–3 星。
- **两套课表**：Koch（K、M 起手）与 ET 镜像（E/T → A/N → I/M…），进度分开记。
- **复习策略**：默认按遗忘曲线只练到期字符和错题；也可切回经典 Koch 全复习。
- **弱项强化**：正确率偏低的字符单独开一局。
- **自由听音**：随机字母、常见单词、Q 简语、数字标点；可调 WPM、Farnsworth 间隔、音调和音量。
- **模拟电报键**：Straight 直键（按时长判点划）或 Iambic 双桨（左点右划，同时按住交替）。
- **字典速查**：A–Z、0–9、常用标点与部分扩展字母，点一下听标准音。
- **中英界面**：设置里切换，本地保存。

## 本地运行

ES Module 不能直接用 `file://`，需要静态服务器：

```bash
npm start
# 或
python3 -m http.server 5173
```

打开 http://localhost:5173

手机访问同一局域网地址，浏览器里「添加到主屏幕」即可当 App 用。Service Worker 会缓存静态资源，二次打开可离线练。

## 课表

每套 17 关：前 13 关字母，后 4 关数字与标点。

| 关卡 | Koch | ET 镜像 |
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
| 14–16 | 1–0 | 同左 |
| 17 | . / ? | 同左 |

一关内部先认字母、再认电码，然后乱序测试；之后按复习策略插回旧字符，最后混合抽测。

## 电台参数

默认 20 WPM、Farnsworth 15、650 Hz。字符内部按时元 `1200 / WPM` 发声，字符间隔和词间隔用 Farnsworth 拉长，给脑子留反应时间。声音由 Web Audio 实时生成正弦波，没有音频文件。

## 项目结构

```
index.html              入口
manifest.webmanifest    PWA 清单
sw.js                   离线缓存
css/app.css             暗色电台风样式
js/app.js               路由、关卡、听音、敲击、字典、设置
js/audio.js             Morse 发声与现场音调
js/tap.js               直键 / 双桨解算
js/data.js              码表、课表、词库
js/store.js             进度、设置、SRS、错题库（localStorage）
js/i18n.js              中英文本
icons/icon.svg          图标
fonts/                  Sora + JetBrains Mono（OFL，本地 woff2）
```

无构建步骤、无框架、无 CDN。进度键名 `morse-ibex-v1`，重置学习进度会清关卡与统计，设置会保留。

73.
