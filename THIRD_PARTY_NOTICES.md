# 第三方组件与素材

本项目包含或依赖以下第三方内容，均保留其原始许可证与版权信息。

## 上游项目

- **Folia-rust / Folia-rust-android** — Copyright (C) Techuouo520 — AGPL-3.0
  https://github.com/Techuouo520/Folia-rust
  本仓库为其修改版本，完整许可文本见 `LICENSE`。

## 内置源码（crates/）

`crates/` 下随仓库分发的代码保留各自许可证文件，例如：

- `crates/cryoglyph/` — Apache-2.0 / MIT / Zlib（见该目录 `LICENSE-*`）
- 其余 crate 的许可与版权见各目录 `Cargo.toml` 与源文件头。

## Rust 依赖

依赖版本锁定于 `Cargo.lock`，各 crate 的许可证以其发布包内的 LICENSE 为准（常见为 MIT / Apache-2.0 / MPL-2.0）。分发二进制时请随附相应许可文本。

## Android / Kotlin 依赖

AndroidX、Jetpack Compose、Media3 等按 Apache-2.0 授权；UniFFI 生成的绑定按其上游许可（MPL-2.0）使用。

## 素材

- `assets/nebbia/` — 见目录内 `nebbiaRaindrop.LICENSE.txt`
- `app/src/main/assets/shaders/` — 本项目与上游自有着色器代码
- `docs/icon.png` — 本项目维护者提供的应用图标

如你是权利人并认为此处署名有误，请提交 Issue，我们会及时更正。
