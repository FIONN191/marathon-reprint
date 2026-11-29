<h1 align="center">MARATHON · 代码生成的同人动态影像</h1>

<p align="center">
  <img src="media/reprint_poster.jpg" width="420" alt="RE:PRINT">
  <img src="media/boot_poster.jpg" width="420" alt="BOOT SEQUENCE">
</p>

<p align="center">
两支以 Bungie《Marathon》美术风格为灵感的原创同人短片，<b>1920×1080 · 30 fps</b>，<br>
画面与配乐全部由代码实时生成（无任何素材剪辑），附全部源码：three.js / GLSL 逐帧渲染引擎与合成器配乐。<br>
<sub>Two code-generated Marathon fan films + the frame-accurate WebGL renderer and synthesized soundtracks behind them.</sub>
</p>

## ▶ 视频

### RE:PRINT（重印）· 1:46 · 150 BPM

https://github.com/user-attachments/assets/8866bac2-fadf-42e7-baeb-795e8734a7d0

[⬇ 1080p 高清版（mp4，268 MB）](https://github.com/FIONN191/marathon-reprint/releases/download/v1.0/MARATHON_REPRINT_1080p.mp4)

跑者 0071 在 Tau Ceti IV 阵亡 → 意识上传 → 新躯壳 0072 被重新打印 → 空降，再次奔跑。开机终端 → 抖动网点星球 → 生物凝胶舱打印躯壳 → 神经线稿头像 → MARATHON 标题重击 → 色带分屏 → 隧道追逐 → 半调海报 → ACCESS DENIED → 慢动作倒下、粒子消散 → 粒子重组、头盔上电 → 轨道空降、大气层再入 → 文字风暴 → 像素块组装 Logo。酸性绿 / 黑 / 白，半调、抖动、线稿雕刻与海报排版，每一次闪白、切镜都落在鼓点上。

### BOOT SEQUENCE（启动序列）· 1:43 · 144 BPM

https://github.com/user-attachments/assets/f7abf15d-7ddd-48cf-9e47-8e84d17ed83a

[⬇ 1080p 高清版（mp4，262 MB）](https://github.com/FIONN191/marathon-reprint/releases/download/v1.0/MARATHON_BOOT_SEQUENCE_1080p.mp4)

参考官方 Alpha Intro 的视觉语言：纯黑底配电光蓝、酸绿、警示红与黄。INITIATING 像素块 → 分段旋转的 DEFRAG 圆环 → 手部 / X 光人体扫描 → 线框大脑与 LINK → LOADING MEMORY → BUFFER 计数环 → SHELL 竖排大字 → PSYCHE 连线 → STAND BY → TAU_CETI (4) 轨道与点云星球 → UESC → DROPZONE 地图 → WARNING / ERROR 横幅 → 头部线框倒数 3·2·1 → 绿色圆环收进 Logo。

> 上面的播放器用的是网页版（1280×720，每支 ≤ 10 MB，GitHub 免费账号的附件视频上限）；"高清版"链接是 1920×1080 原片（约 20 Mbps），也可在 [Releases](https://github.com/FIONN191/marathon-reprint/releases/tag/v1.0) 下载。

## 技术
- **画面**：three.js + 自写 GLSL（线稿雕刻、半调、抖动、打印切片、X 光、拖影、万花筒、像素化等）+ Canvas 排版；Headless Chrome（Metal GPU）逐帧精确渲染，直接推流给 ffmpeg。
- **声音**：Python（numpy / numba / pedalboard）合成——鼓组、303 Acid、Reese、808、Pad、FM 音色、音效与 macOS TTS 处理人声；与画面共用同一份节拍谱（`web/score.js`、`web2/score.js`），逐拍同步。
- 目录：`web/` = RE:PRINT，`web2/` = BOOT SEQUENCE，`audio/music.py` / `audio/music2.py` 分别为两支片的配乐。

## 重新渲染
需要 Node 20+、Python 3.12、Google Chrome（macOS）、`imageio-ffmpeg`（提供 ffmpeg）。

```bash
npm install
./scripts/fetch_assets.sh                      # 下载 3D 模型与字体（不随仓库分发）
cd audio && uv venv -p 3.12 .venv && uv pip install -p .venv/bin/python -r requirements.txt && cd ..

# RE:PRINT
node export_score.mjs && audio/.venv/bin/python audio/music.py
node render.mjs --from 0 --to 3180 --out out/reprint_video.mp4
./mux.sh out/reprint_video.mp4 out/MARATHON_REPRINT_1080p.mp4

# BOOT SEQUENCE
node export_score2.mjs && audio/.venv/bin/python audio/music2.py
node render.mjs --app web2 --from 0 --to 3090 --out out/boot_video.mp4
# 用 audio/out/soundtrack2.wav 合成音轨（同 mux.sh）
```

预览单帧：`APP=web2 ./sheet.sh 100,500,900 3 640`（生成 `out/sheet.jpg`）。

## 素材与授权
- X Bot / Soldier / Michelle：Mixamo（Adobe），经 three.js 示例获取
- Sci-Fi Helmet：Khronos glTF Sample Assets（CC0）
- 头部扫描 “Infinite” by Lee Perry-Smith（CC BY 3.0）
- 字体：Google Fonts（SIL OFL）

同人作品，与 Bungie, Inc. 无关；Marathon 为 Bungie, Inc. 的商标。
