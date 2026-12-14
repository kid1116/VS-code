# 穿越太阳系 · Solar Odyssey

60 秒的单程飞行，从日冕出发，越过八大行星，途中飞掠月球和小行星带。

[下载 1080p 影片](https://github.com/kid1116/VS-code/raw/refs/heads/video/solar/solar-odyssey-1080p.mp4) · [下载离线互动版](https://github.com/kid1116/VS-code/raw/refs/heads/video/solar/solar-odyssey.html) · [下载源码包](https://github.com/kid1116/VS-code/raw/refs/heads/video/solar/solar-source.zip)

保存 `solar-odyssey.html` 后，用现代浏览器直接打开。点击「播放短片」从头播放，或点片头下方的天体图标，直接飞到对应一站。视频版包含配乐和天体说明，画幅为 1920 × 1080，帧率为 24 fps。片头日出切换到太阳时有一次明亮的转场。

| 起点（秒） | 航段 | 画面 |
| ---: | --- | --- |
| 0 | 序幕 | 地平线日出与土星环 |
| 5 | 太阳 | 光球、日冕 |
| 9.5 | 水星 | 撞击坑 |
| 14 | 金星 | 浓厚云层 |
| 19 | 地球 | 海洋、云层、城市灯光 |
| 24.5 | 月球 | 月海与高地 |
| 29 | 火星 | 铁锈色地表 |
| 34 | 小行星带 | 掠过旋转的岩块 |
| 35.5 | 木星 | 云带与大红斑 |
| 41 | 土星 | 冰环与阴影 |
| 47 | 天王星 | 横向自转的冰巨星 |
| 52 | 海王星 | 深蓝色大气 |
| 57 | 尾声 | 回望全部天体 |

为让不同尺度的天体在一分钟内清楚可见，镜头压缩了间距和时间，改变了相对大小、朝向、自转速度与色彩。取景和小行星带密度属于艺术演绎。宇宙背景为生成的星空画稿，配乐和掠过音效为合成创作。天体纹理来自 [Solar System Scope](https://www.solarsystemscope.com/textures/)，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，详见[纹理来源](CREDITS.md)。

## 操作和开发

空格键控制播放，方向键左右各跳转 3 秒。M 控制静音，F 控制全屏，R 重新播放，Home 返回选星界面。播放器使用音轨时钟，按设备性能调整渲染分辨率。没有 WebGL 2 支持时会启用简化的 CPU 球面渲染。

在本目录运行以下命令，通过浏览器打开 http://127.0.0.1:3000/ 预览开发版。

```sh
python3 -m http.server 3000 --bind 127.0.0.1 --directory site
```

- `site/planets.js` 计算球面纹理、日夜分界、云层、散射和环面遮挡。
- `site/voyage.js` 负责运镜、星空、时间轴和文字，`site/belt.js` 生成小行星。
- `site/player.js` 和 `site/player.css` 负责播放、章节与界面。修改后运行 `node tools/pack.cjs` 即可生成新的单文件版，无需第三方打包工具。
- `python3 tools/score.py` 通过 NumPy、SciPy 和 FFmpeg 重新合成音轨。
- 安装 Node.js、Playwright、Chromium 和 FFmpeg 后，可用 `node tools/export.cjs` 逐帧输出影片。已有同名文件会被覆盖。浏览器路径默认为 `/usr/bin/chromium`，也可通过环境变量 `CHROMIUM` 指定。
- 打包后，在开发服务运行时执行 `node tools/test.cjs` 复查桌面和移动版播放。源码包包含全部开发素材，离线 HTML 与视频可以单独下载或重建。
