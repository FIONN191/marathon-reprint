# MARATHON — 代码生成的同人动态影像

两支以 Bungie《Marathon》美术风格为灵感的原创同人短片，画面与声音全部由代码实时生成（无任何素材剪辑），1080p / 30fps。成片见本仓库 **Releases**。

| 片名 | 时长 | 说明 |
|---|---|---|
| **RE:PRINT（重印）** | 1:46 | 150 BPM。跑者 0071 在 Tau Ceti IV 阵亡 → 意识上传 → 新躯壳 0072 被重新打印 → 空降，再次奔跑。酸性绿/黑/白 + 半调、抖动、线稿雕刻、海报排版。 |
| **BOOT SEQUENCE（启动序列）** | 1:43 | 144 BPM。参考官方 Alpha Intro 的视觉语言：纯黑底、电光蓝/酸绿/警示红，分段旋转圆环、线框人体/大脑/头部扫描、像素块、轨道图、STAND BY 卡、WARNING 横幅、倒计时，最后收进 Logo。 |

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
