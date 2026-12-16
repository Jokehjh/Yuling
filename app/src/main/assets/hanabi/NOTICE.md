# 烟花（花火 / Hanabi）第三方声明

- 渲染引擎与场景、时间轴、拼贴、贴纸、片尾卡等实现来自 **folia-android** 的 `hanabi` 歌词样式：
  https://github.com/whycfawa/folia-android （分支 `android-0.7.22`，路径 `src/components/visualizer/hanabi/`）
- 版权：Copyright (c) 2026 chthollyphile
- 许可：**AGPL-3.0**（全文见同目录 `LICENSE-AGPL-3.0.txt`）
- 图形运行时：**PixiJS 8.20.1**，MIT 许可（https://github.com/pixijs/pixijs）
- `hanabi.mjs` 用 esbuild 把上述花火样式与其运行时打成单文件；`hanabi-host.html` 由屿灵编写，
  只负责把歌词、时钟与参数喂给引擎。
- 屿灵侧的改动：入口 `entry.tsx` 为屿灵自写（歌词/时钟/参数协议，不搬运原 React 外壳），
  并把上游 `services/beatFx/beatFxLive` 的节拍输入改为**屿灵自己的实时 onset 检测**
  （Rust 侧 FFT 的 bass/lowMid/power 每 50ms 推一次，命中即追加节拍事件），
  因此「随拍开花」「随拍推镜」跟随真实音频，不依赖上游的 `beat_this` 离线节拍表。
  该入口与上述改动同样以 AGPL-3.0 发布，完整源码随本应用公开仓库一并提供。
