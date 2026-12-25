//! 离线节拍分析：流式读完整首，只留每帧光谱通量与能量，供可视化踩点用。
//!
//! 刻意不依赖模型。上游 Beat This 那套要 GPU 跑模型出 logits，这里用经典的光谱通量
//! 起音检测：纯 CPU、单核即可，一首四分钟歌约 0.3–0.8 秒算完，且只留每帧两个 f32，
//! 不缓存整首 PCM。

use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};

use realfft::num_complex::Complex;
use realfft::{RealFftPlanner, RealToComplex};

use crate::PlayerError;
use crate::DecodedSource;

/// 分析帧率。25fps 是一次刻意的降档：踩点精度对烟花足够，算力只有 50fps 的一半。
pub const FPS: f64 = 25.0;
/// 通量只看这个上限以下的频率，更高部分对击打判定只有噪声。
const MAX_HZ: f32 = 8_000.0;
const MIN_HZ: f32 = 30.0;
/// 峰值要超过邻域均值的这个倍数才算一次击打。
const PEAK_RATIO: f32 = 1.34;
/// 绝对下限（已按 90 分位归一）：更弱的起伏基本都是呼吸声。
const FLOOR: f32 = 0.18;
/// 两次击打的最小间隔，避免同一次击打被拆成好几个峰。
const MIN_GAP: f64 = 0.10;
/// 能量包络降到这个采样率再交给界面，省内存也够画。
const ENERGY_HZ: f64 = 10.0;
/// 计算通量时把幅度压到这个尺度再取对数差，弱拍不至于被强拍吃掉。
const LOG_SCALE: f32 = 60.0;
/// 邻域半径（帧）。
const HALF: usize = 6;

#[derive(Debug, Default, Clone)]
pub struct BeatMap {
    /// 帧率（每秒帧数）。
    pub fps: f32,
    /// 估计的主拍速；检不出时是 0。
    pub bpm: f32,
    /// 击打时间（秒），升序。
    pub onsets: Vec<f32>,
    /// 每次击打的强度 0–1，与 `onsets` 一一对应。
    pub strengths: Vec<f32>,
    /// 能量包络，按 `ENERGY_HZ` 采样，值域 0–1。
    pub energy: Vec<f32>,
}

/// 一帧的滑窗与 FFT。帧移按采样率折算成 25fps，帧长固定 2048 点。
struct FramePlan {
    ring: Vec<f32>,
    window: Vec<f32>,
    write: usize,
    since: usize,
    hop: usize,
    previous: Vec<f32>,
    plan: std::sync::Arc<dyn RealToComplex<f32>>,
    input: Vec<f32>,
    output: Vec<Complex<f32>>,
    scratch: Vec<Complex<f32>>,
    low_bin: usize,
    high_bin: usize,
}

const FFT: usize = 2048;

impl FramePlan {
    fn new(rate: u32) -> Self {
        let hop = ((f64::from(rate) / FPS).round() as usize).clamp(64, FFT);
        let mut planner = RealFftPlanner::<f32>::new();
        let plan = planner.plan_fft_forward(FFT);
        let input = plan.make_input_vec();
        let output = plan.make_output_vec();
        let scratch = vec![Complex::default(); plan.get_scratch_len()];
        let mut window = vec![0.0f32; FFT];
        for (index, sample) in window.iter_mut().enumerate() {
            let n = index as f32;
            let size = FFT as f32;
            *sample = 0.42 - 0.5 * (std::f32::consts::TAU * n / size).cos()
                + 0.08 * (2.0 * std::f32::consts::TAU * n / size).cos();
        }
        let hz_per_bin = rate as f32 / FFT as f32;
        let low_bin = ((MIN_HZ / hz_per_bin).floor() as usize).clamp(1, FFT / 2 - 2);
        let high_bin = ((MAX_HZ / hz_per_bin).floor() as usize).clamp(low_bin + 1, FFT / 2 - 1);
        Self {
            ring: vec![0.0; FFT],
            window,
            write: 0,
            since: 0,
            hop,
            previous: vec![0.0; high_bin - low_bin + 1],
            plan,
            input,
            output,
            scratch,
            low_bin,
            high_bin,
        }
    }

    /// 吃一个单声道样本；每凑满一帧移就算一次通量与 RMS。
    fn push(&mut self, sample: f32, flux: &mut Vec<f32>, rms: &mut Vec<f32>) {
        self.ring[self.write] = sample;
        self.write = (self.write + 1) % FFT;
        self.since += 1;
        if self.since < self.hop {
            return;
        }
        self.since = 0;
        self.measure();
        flux.push(self.flux());
        rms.push(self.rms());
    }

    fn measure(&mut self) {
        for index in 0..FFT {
            self.input[index] = self.ring[(self.write + index) % FFT] * self.window[index];
        }
        if self
            .plan
            .process_with_scratch(&mut self.input, &mut self.output, &mut self.scratch)
            .is_err()
        {
            // 失败就当这一帧没有能量，宁可少一次击打也不要把整首丢了。
            self.input.fill(0.0);
        }
    }

    /// 正向差分的对数幅度之和：只在变响的地方计分，这正是「起音」的定义。
    fn flux(&mut self) -> f32 {
        let mut total = 0.0f32;
        for index in self.low_bin..=self.high_bin {
            let magnitude = self.output[index].norm();
            let value = (magnitude * LOG_SCALE).ln_1p();
            let slot = index - self.low_bin;
            let rise = value - self.previous[slot];
            if rise > 0.0 {
                total += rise;
            }
            self.previous[slot] = value;
        }
        total / (self.high_bin - self.low_bin + 1) as f32
    }

    fn rms(&self) -> f32 {
        let mut sum = 0.0f32;
        for step in 0..self.hop {
            let sample = self.ring[(self.write + FFT - self.hop + step) % FFT];
            sum += sample * sample;
        }
        (sum / self.hop as f32).sqrt()
    }
}

/// 流式分析一首歌。`cancelled` 一置位就立刻放弃（切歌 / 退出时用）。
pub fn analyze(path: &Path, cancelled: &AtomicBool) -> Result<BeatMap, PlayerError> {
    let mut source = DecodedSource::open(path)?;
    let mut frame: Option<FramePlan> = None;
    let mut flux: Vec<f32> = Vec::new();
    let mut rms: Vec<f32> = Vec::new();
    while let Some(block) = source.next_packet()? {
        if cancelled.load(Ordering::Acquire) {
            return Err(PlayerError::Cancelled);
        }
        let plan = frame.get_or_insert_with(|| FramePlan::new(block.rate));
        let channels = block.channels.max(1);
        let mono_scale = 1.0 / channels as f32;
        for index in 0..block.samples.len() / channels {
            let mut mono = 0.0f32;
            for channel in 0..channels {
                mono += block.samples[index * channels + channel];
            }
            plan.push(mono * mono_scale, &mut flux, &mut rms);
        }
    }
    Ok(finish(flux, rms))
}

fn finish(flux: Vec<f32>, rms: Vec<f32>) -> BeatMap {
    let frames = flux.len();
    if frames < 8 {
        return BeatMap {
            fps: FPS as f32,
            energy: envelope(&rms),
            ..BeatMap::default()
        };
    }
    // 用 90 分位做尺度：整首安静或整首爆响都不影响判定。
    let mut sorted = flux.clone();
    sorted.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));
    let percentile = sorted[(frames as f64 * 0.90) as usize].max(1e-6);

    let mut candidates: Vec<(f64, f32)> = Vec::new();
    for index in 0..frames {
        let value = flux[index] / percentile;
        if value < FLOOR {
            continue;
        }
        let from = index.saturating_sub(HALF);
        let to = (index + HALF + 1).min(frames);
        let mean = flux[from..to].iter().sum::<f32>() / (to - from) as f32 / percentile;
        if value < mean * PEAK_RATIO {
            continue;
        }
        if !(from..to).all(|other| other == index || flux[other] <= flux[index]) {
            continue;
        }
        candidates.push((index as f64 / FPS, value.min(1.0)));
    }

    // 先挑最强的，再压最小间隔：同一次击打被拆出来的弱峰自然被挤掉。
    candidates.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap_or(std::cmp::Ordering::Equal));
    let mut picked: Vec<(f64, f32)> = Vec::new();
    for candidate in candidates {
        if picked.iter().all(|other| (other.0 - candidate.0).abs() >= MIN_GAP) {
            picked.push(candidate);
        }
    }
    picked.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal));

    BeatMap {
        fps: FPS as f32,
        bpm: tempo(&picked),
        onsets: picked.iter().map(|entry| entry.0 as f32).collect(),
        strengths: picked.iter().map(|entry| entry.1).collect(),
        energy: envelope(&rms),
    }
}

/// 主拍速：对击打间隔做直方图，取落在常见拍长区间里的众数。
fn tempo(onsets: &[(f64, f32)]) -> f32 {
    if onsets.len() < 4 {
        return 0.0;
    }
    const BIN: f64 = 0.01;
    let mut histogram = vec![0u32; 81];
    for pair in onsets.windows(2) {
        let gap = pair[1].0 - pair[0].0;
        if !(0.30..=1.10).contains(&gap) {
            continue;
        }
        let slot = ((gap / BIN).round() as usize).saturating_sub(30).min(80);
        histogram[slot] += 1;
    }
    let Some((slot, count)) = histogram.iter().enumerate().max_by_key(|(_, hits)| **hits) else {
        return 0.0;
    };
    if *count < 3 {
        return 0.0;
    }
    let gap = (slot + 30) as f64 * BIN;
    (60.0 / gap) as f32
}

/// RMS 降到 10Hz 并归一，直接给界面画。
fn envelope(rms: &[f32]) -> Vec<f32> {
    if rms.is_empty() {
        return Vec::new();
    }
    let step = (FPS / ENERGY_HZ).max(1.0) as usize;
    let mut values: Vec<f32> = rms
        .chunks(step)
        .map(|chunk| chunk.iter().copied().fold(0.0f32, f32::max))
        .collect();
    let mut sorted = values.clone();
    sorted.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));
    let scale = sorted[((sorted.len() as f64 * 0.95) as usize).min(sorted.len() - 1)].max(1e-6);
    for value in values.iter_mut() {
        *value = (*value / scale).clamp(0.0, 1.0);
    }
    values
}
