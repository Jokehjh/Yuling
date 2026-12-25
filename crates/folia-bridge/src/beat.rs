//! 离线节拍分析入口。算完直接落一份小二进制给 Kotlin 读，避免 JNI 搬数组。

use std::io::Write;
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};

use jni::EnvUnowned;
use jni::errors::ThrowRuntimeExAndDefault;
use jni::objects::{JClass, JString};
use jni::sys::jint;

/// Kotlin 侧 `nativeCancel` 一置位，正在跑的分析立刻放弃（切歌、退出）。
static CANCELLED: AtomicBool = AtomicBool::new(false);

const MAGIC: &[u8; 4] = b"YLB1";

#[derive(Debug, thiserror::Error)]
enum BeatError {
    #[error("{0}")]
    Jni(#[from] jni::errors::Error),
    #[error("{0}")]
    Analysis(#[from] folia_player::PlayerError),
    #[error("{0}")]
    Io(#[from] std::io::Error),
}

#[unsafe(no_mangle)]
pub extern "system" fn Java_top_izuna_yuling_BeatAnalysis_nativeAnalyze<'local>(
    mut env: EnvUnowned<'local>,
    _class: JClass<'local>,
    path: JString<'local>,
    output: JString<'local>,
) -> jint {
    env.with_env(|env| run(env, &path, &output))
        .resolve::<ThrowRuntimeExAndDefault>()
}

#[unsafe(no_mangle)]
pub extern "system" fn Java_top_izuna_yuling_BeatAnalysis_nativeCancel(
    _env: EnvUnowned<'_>,
    _class: JClass<'_>,
) {
    CANCELLED.store(true, Ordering::Release);
}

fn run(env: &mut jni::Env<'_>, path: &JString<'_>, output: &JString<'_>) -> Result<jint, BeatError> {
    let path: String = env.get_string(path)?.into();
    let output: String = env.get_string(output)?.into();
    CANCELLED.store(false, Ordering::Release);
    let map = folia_player::beat::analyze(Path::new(&path), &CANCELLED)?;
    write(Path::new(&output), &map)?;
    Ok(0)
}

/// 小端裸数组。Kotlin 用 ByteBuffer 直接读，不经过 JSON。
fn write(path: &Path, map: &folia_player::beat::BeatMap) -> std::io::Result<()> {
    let mut bytes = Vec::with_capacity(20 + (map.onsets.len() * 2 + map.energy.len()) * 4);
    bytes.extend_from_slice(MAGIC);
    bytes.extend_from_slice(&map.fps.to_le_bytes());
    bytes.extend_from_slice(&map.bpm.to_le_bytes());
    bytes.extend_from_slice(&(map.onsets.len() as u32).to_le_bytes());
    bytes.extend_from_slice(&(map.energy.len() as u32).to_le_bytes());
    for value in &map.onsets {
        bytes.extend_from_slice(&value.to_le_bytes());
    }
    for value in &map.strengths {
        bytes.extend_from_slice(&value.to_le_bytes());
    }
    for value in &map.energy {
        bytes.extend_from_slice(&value.to_le_bytes());
    }
    let mut file = std::fs::File::create(path)?;
    file.write_all(&bytes)?;
    file.flush()
}
