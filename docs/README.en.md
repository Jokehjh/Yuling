# Yuling

An Android music player forked from **Folia-rust-android** by Techuouo520 (AGPL-3.0). This is an unofficial, rebranded build maintained independently; it is not affiliated with or endorsed by the upstream author, and it does not use the upstream name or icon as its own brand.

- License: **AGPL-3.0** (see `LICENSE`)
- Upstream: https://github.com/Techuouo520/Folia-rust
- Modification notice: `NOTICE`
- Third-party components: `THIRD_PARTY_NOTICES.md`

## Changes from upstream

- Rebranded as 屿灵 (Yuling), applicationId `top.izuna.Yuling`, new icon; the Kotlin namespace (including the uniffi bindings) is now `top.izuna.yuling` instead of the upstream namespace.
- Removed the Bodian and Qishui providers at the Rust level (features and platform registry), not just hidden in the UI.
- Removed the lyrics-page sponsor card, its localized strings and `sponsors.json`.
- Rebuilt Settings → About and added an in-app updater with progress, redirect handling, retry and package verification. The manifest URL comes from the build flag `YULING_UPDATE_SOURCE` (empty by default) and the upstream signed auto-update channel was removed, so the app never contacts upstream update hosts.
- Default download folder is `Music/Yuling`.
- Tuned cover decode size and home refresh cadence; no animations were removed.

Features from the upstream beta line such as comments, vinyl disc, Dolby audio and master-quality downloads are **not** part of this variant.

## Build

JDK 17, Android SDK platform 37 / build-tools 36.0.0 / NDK 29.0.14206865, Rust 1.99.1 and cargo-ndk. Provide signing via `RELEASE_STORE_FILE`, `RELEASE_STORE_PASSWORD`, `RELEASE_KEY_ALIAS`, `RELEASE_KEY_PASSWORD`; never commit a keystore.

```bash
./gradlew :app:assembleRelease -PYULING_UPDATE_SOURCE=https://example.com/your-manifest
```

Leave the flag unset to build without any update channel.

## License obligations

AGPL-3.0 applies to this modified version. If you distribute the APK or run it as a network service, you must offer the complete corresponding source (this repository) under the same license and keep the copyright and modification notices intact.
