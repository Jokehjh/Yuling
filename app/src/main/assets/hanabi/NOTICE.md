# 烟花（花火 / Hanabi）第三方声明

- 渲染引擎与场景、时间轴、拼贴、贴纸、片尾卡等实现来自 **folia-android** 的 `hanabi` 歌词样式：
  https://github.com/whycfawa/folia-android （分支 `android-0.7.22`，路径 `src/components/visualizer/hanabi/`）
- 版权：Copyright (c) 2026 chthollyphile
- 许可：**AGPL-3.0**（全文见同目录 `LICENSE-AGPL-3.0.txt`）
- 图形运行时：**PixiJS 8.20.1**，MIT 许可（https://github.com/pixijs/pixijs）
- `hanabi.mjs` 用 esbuild 把上述花火样式与其运行时打成单文件；`hanabi-host.html` 由屿灵编写，
  只负责把歌词、时钟与参数喂给引擎。
