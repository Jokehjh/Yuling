# 屿灵（Yuling）

<div align="center">
<img src="docs/icon.png" width="120" alt="屿灵">
</div>

屿灵是一款 Android 本地/在线音乐播放器，基于开源项目 **Folia-rust-android**（作者 Techuouo520，AGPL-3.0）二次开发，界面与交互在原版基础上做了品牌化与精简。

> 本项目是**第三方修改版**，与上游 Folia-rust / Folia-rust-android 的作者无隶属关系，也未获得其官方背书。上游名称与标识归上游作者所有，本项目不使用其名称、图标作为自身品牌。

- 许可证：**AGPL-3.0**（见 [LICENSE](LICENSE)）
- 上游仓库：https://github.com/Techuouo520/Folia-rust
- 修改说明与声明：[NOTICE](NOTICE)
- 第三方组件：[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)

## 与上游的差异

本仓库基于 Folia-rust-android 的 v0.1.2 源码快照（对应原版 0.1.0.24 功能面）修改，主要变更：

1. **品牌**：应用名改为「屿灵」，applicationId 改为 `top.izuna.Yuling`，图标替换为自有设计；Kotlin 包命名空间（含 uniffi 绑定）统一改为 `top.izuna.yuling`，不再使用上游命名空间；码内可见文案统一为屿灵。
2. **移除两个在线音源**：波点音乐、汽水音乐在 Rust 内核层不再注册（删除 provider 与 feature），不是界面隐藏；曲库来源仅保留网易云、酷狗、QQ 音乐。
3. **移除赞助条**：歌词页赞助卡片、多语言赞助文案、`sponsors.json` 全部删除。
4. **关于页重做**：版本卡、`android-arm64` / 正式版标签、检查更新、更新源、包名与来源说明。
5. **应用内更新**：读取构建参数 `YULING_UPDATE_SOURCE` 指定的清单页（默认空，未配置时不联网检查），下载 APK 后交系统安装器；包含进度显示、重定向跟随、失败重试、包名/版本校验与缓存复用。同时移除上游的签名自动更新通道（`UpdateManager`），不再请求上游更新域名。
6. **下载目录**：默认 `Music/Yuling`。
7. **性能**：封面解码上限 768、主页目录刷新降频、封面等待超时收敛；动画效果未删减。

因为基于 0.1.2 内核，原版 beta 线中的**评论、黑胶唱片、杜比音效、臻品母带、下载中心**等能力不在本版本内。

## 功能

- 本地音乐扫描与播放、播放队列、后台播放与通知栏控制
- 网易云 / 酷狗 / QQ 音乐扫码登录、搜索、歌单与在线播放
- 空间封面墙、合集与专辑页、莫奈歌词页、悬浮歌词、横屏歌词
- 音效与均衡器、深浅色与外观设置、歌词导入导出
- 应用内检查更新（更新源由构建参数指定）

## 构建

环境要求：

- JDK 17
- Android SDK：platform 37、build-tools 36.0.0、NDK `29.0.14206865`
- Rust `1.99.1`（见 `rust-toolchain.toml`）与 `cargo-ndk`
- `LIBCLANG_PATH` 指向 NDK 自带 libclang

```bash
cp local.properties.example local.properties   # 填入 sdk.dir
export JAVA_HOME=/path/to/jdk-17
export ANDROID_HOME=/path/to/android-sdk
export LIBCLANG_PATH=$ANDROID_HOME/ndk/29.0.14206865/toolchains/llvm/prebuilt/linux-x86_64/lib
./gradlew :app:assembleRelease -PYULING_UPDATE_SOURCE=https://example.com/your-manifest
```

`YULING_UPDATE_SOURCE` 指向你的更新清单页（本项目的清单格式见 `YulingUpdater`，需含 `@@MANIFEST@@` JSON 块）；不传则应用内不检查更新。

签名通过环境变量或 `local.properties` 提供，**不要把 keystore 与口令提交到仓库**：

```
RELEASE_STORE_FILE=/absolute/path/release.jks
RELEASE_STORE_PASSWORD=...
RELEASE_KEY_ALIAS=...
RELEASE_KEY_PASSWORD=...
```

未提供签名配置时，Release 变体回落到 debug 签名，仅适合本地调试。

## 更新源

更新地址不再硬编码，而是由构建参数 `YULING_UPDATE_SOURCE` 注入 `BuildConfig.UPDATE_SOURCE`；仓库默认值为空，克隆后构建不会连到任何人的更新通道。发布时请填写自己的清单地址并使用自己的签名。

## 许可证与义务（重要）

本项目沿用上游的 **GNU Affero General Public License v3.0**：

- 你可以复制、修改、分发本项目，但分发（包括以网络服务方式提供）时必须同样以 AGPL-3.0 提供完整对应源码，并保留版权与修改声明。
- 本仓库即为对应源码；若你分发 APK，请同时给出本仓库地址。
- 请勿移除源码文件头部的上游版权信息。

## 商标与第三方

- 「屿灵」名称与图标由本项目维护者提供。
- 「Folia」「Folia-rust」等名称与标识归上游作者所有；本项目仅作事实性来源说明，不主张任何关联或授权。
- 内置的在线音乐接口来自第三方平台，本项目不托管任何音乐内容；使用时请遵守各平台服务条款与当地法律。
- 第三方库与素材的许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 免责声明

本项目按“现状”提供，不附带任何担保。在线接口可能随平台策略变化而失效；请自行承担使用风险，并仅用于个人学习与研究。
