//! Native shared AAudio session at normal level: no attenuation, no DynamicsProcessing make-up.
use crate::{
    PlayerError,
    analyser::push_samples,
    bass::{self, Bass},
    shared::{PlayerState, Shared},
};
use rtrb::{Consumer, Producer, RingBuffer};
use std::{
    ffi::c_void,
    sync::{
        Arc, Mutex, OnceLock,
        atomic::{AtomicU32, AtomicUsize, Ordering},
    },
};
unsafe extern "C" {
    fn folia_output_open(
        owner: *mut c_void,
        render: unsafe extern "C" fn(*mut c_void, *mut f32, i32, i32, i64),
        error: unsafe extern "C" fn(*mut c_void, i32),
        session: *mut i32,
    ) -> *mut c_void;
    fn folia_output_start(p: *mut c_void) -> i32;
    fn folia_output_pause(p: *mut c_void) -> i32;
    fn folia_output_maintain(p: *mut c_void);
    fn folia_output_set_power_save(p: *mut c_void, enable: i32);
    fn folia_output_close(p: *mut c_void);
}
/// 智能过渡窗口（毫秒）。0 = 关闭。由 Kotlin 侧在设置变化时下发一次，
/// 音频线程每个回调读一下，不经过命令队列、不写设置、不动系统音量。
static CROSSFADE_MS: AtomicU32 = AtomicU32::new(0);

/// 交接窗口（毫秒）。切歌后主路要跳到叠过的位置，解码器重定位会有几百毫秒没有输出，
/// 这段时间前奏继续顶着，等主路真的出声了再由前奏淡出、主路淡入。
static HANDOFF_MS: AtomicU32 = AtomicU32::new(0);
/// 交接剩余毫秒，音频线程每块自己减，减到 0 就回到普通输出。
static HANDOFF_LEFT: AtomicU32 = AtomicU32::new(0);

/// 交接窗口总长。前 58% 前奏满音量顶着，后 42% 两路等功率交叉。
pub const HANDOFF_WINDOW_MS: u32 = 1_200;
/// 前奏满音量顶住的占比：主路 seek 通常 300–400 ms，留一点余量。
const HANDOFF_HOLD: f32 = 0.58;

/// 开始一次交接。`ms = 0` 立即结束。
pub fn begin_handoff(ms: u32) {
    let ms = ms.min(3_000);
    HANDOFF_MS.store(ms, Ordering::Release);
    HANDOFF_LEFT.store(ms, Ordering::Release);
}

/// 缓冲里还没播出去的音频还剩多少秒。负数 = 不知道（还没有回调跑过）。
/// 它是判断「这首歌播完了没有」唯一可靠的量。
pub fn buffered_seconds() -> f64 {
    f32::from_bits(QUEUED_MS.load(Ordering::Acquire)) as f64
}

/// 交接是否还在进行。
pub fn handoff_active() -> bool {
    HANDOFF_LEFT.load(Ordering::Acquire) > 0
}

/// 下发过渡窗口。`ms = 0` 关掉。
pub fn set_crossfade(ms: u32) {
    CROSSFADE_MS.store(ms.min(30_000), Ordering::Release);
}

/// 交叉过渡要叠进来的「下一首前奏」。控制线程装一次，音频线程只读：
/// 样本写死在 OnceLock 里，游标是原子的，音频线程不加锁、不分配。
pub struct Ghost {
    samples: OnceLock<Vec<f32>>,
    cursor: AtomicUsize,
    /// 这一段要在多少毫秒内交叉完。
    window_ms: u32,
}

impl Ghost {
    pub fn new(samples: Vec<f32>, window_ms: u32) -> Self {
        let ghost = Self { samples: OnceLock::new(), cursor: AtomicUsize::new(0), window_ms: window_ms.min(30_000) };
        let _ = ghost.samples.set(samples);
        ghost
    }
}

static GHOST: Mutex<Option<Arc<Ghost>>> = Mutex::new(None);
/// 缓冲里还没播出去的音频还剩多少秒（f32 bits）。负数 = 不知道。
/// 判断「这首歌到底播完没有」只能看它：容器上报的时长并不可靠。
static QUEUED_MS: AtomicU32 = AtomicU32::new(0);

// ===== 交融过渡：整套曲线照搬 candy-engine 的 AM_A_POINTS / AM_B_POINTS =====
//
// 幻湖那套「交融」不是单纯调音量：A 出去时低通从 20 kHz 一路扫到 2.3 kHz（把高频让给 B，
// 自己只剩中频），B 进来时高通从 10 kHz 落到 20 Hz（从「隔壁房间」走到满频），
// 75% 处把 120 Hz 低频架从 A 抽走、B 早在 25% 就开始回正。合起来才有「接歌」的感觉，
// 光调音量只能听出两首在打架。

/// A 的低频在 75% 处让给 B（QQ 曲线里标的「低频切换」）。
const AM_BASS_HANDOFF_P: f64 = 0.75;
/// 最后 4% 把 A 从 −25 dB 再压到 −60 dB，收尾不留台阶。
const AM_A_TAIL_P: f64 = 0.96;
const AM_A_TAIL_DB: f64 = -60.;

/// {进度, dB}
const AM_A_DB: &[(f64, f64)] = &[
    (0., 0.), (0.1, 0.), (0.15, 0.), (0.25, 0.), (0.35, 0.), (0.4, 0.), (0.55, -8.), (1., -25.),
];
/// {进度, 低通截止 Hz}
const AM_A_LPF: &[(f64, f64)] = &[
    (0., 20000.), (0.1, 10000.), (0.15, 6500.), (0.25, 6000.), (0.35, 4800.), (0.4, 3000.), (0.55, 2300.),
];
/// {进度, dB}  B 从 −60 dB 起步，不是从 0，听起来才是「飘进来」
const AM_B_DB: &[(f64, f64)] = &[
    (0., -60.), (0.12, -45.), (0.25, -30.), (0.4, -18.), (0.45, -12.), (0.55, -5.), (0.7, -2.), (0.9, 0.), (1., 0.),
];
/// {进度, 高通截止 Hz}
const AM_B_HPF: &[(f64, f64)] = &[
    (0., 10000.), (0.12, 10000.), (0.25, 8000.), (0.4, 1800.), (0.45, 500.), (0.55, 120.), (0.7, 60.), (0.9, 30.), (1., 20.),
];
/// {进度, 低频架 dB}
const AM_B_BASS: &[(f64, f64)] = &[
    (0., -15.), (0.12, -15.), (0.25, -12.), (0.4, -8.), (0.45, -4.), (0.55, 0.), (0.7, 0.),
];

/// 音量按 dB 线性插值（听感均匀），频率按对数插值（跟 exponentialRamp 一致）。
fn am_curve(curve: &[(f64, f64)], p: f64) -> f64 {
    if p <= curve[0].0 {
        return curve[0].1;
    }
    for pair in curve.windows(2) {
        let (p0, v0) = pair[0];
        let (p1, v1) = pair[1];
        if p <= p1 {
            let t = (p - p0) / (p1 - p0);
            return v0 + (v1 - v0) * t;
        }
    }
    curve[curve.len() - 1].1
}

fn am_curve_log(curve: &[(f64, f64)], p: f64) -> f64 {
    if p <= curve[0].0 {
        return curve[0].1;
    }
    for pair in curve.windows(2) {
        let (p0, v0) = pair[0];
        let (p1, v1) = pair[1];
        if p <= p1 {
            let t = (p - p0) / (p1 - p0);
            if v0 > 0. && v1 > 0. {
                return (v0.ln() + (v1.ln() - v0.ln()) * t).exp();
            }
            return v0 + (v1 - v0) * t;
        }
    }
    curve[curve.len() - 1].1
}

/// A 的增益：0 dB 一直撑到 40%，之后按 dB 收到 −25，最后 4% 再收到 −60。
fn am_a_gain(p: f64) -> f64 {
    if p >= 1. {
        return 0.;
    }
    let db = am_curve(AM_A_DB, p);
    let tail = if p <= AM_A_TAIL_P { 0. } else { (p - AM_A_TAIL_P) / (1. - AM_A_TAIL_P) };
    let faded = db + (AM_A_TAIL_DB - db) * tail;
    10f64.powf(faded / 20.)
}

fn am_b_gain(p: f64) -> f64 {
    10f64.powf(am_curve(AM_B_DB, p) / 20.)
}

/// A 的低频架：交接点前后一小段从 0 掉到 −15 dB，避免底鼓被瞬间抽走。
fn am_a_bass_db(p: f64, window_secs: f64) -> f64 {
    let half = (0.12 / window_secs.max(0.1)).min(0.08);
    let from = AM_BASS_HANDOFF_P - half;
    let to = AM_BASS_HANDOFF_P + half;
    if p <= from {
        0.
    } else if p >= to {
        -15.
    } else {
        -15. * (p - from) / (to - from)
    }
}

/// 直接型 II 转置二阶段，左右声道各一套状态。系数每块算一次，逐采样只做乘加。
#[derive(Clone, Copy)]
struct Biquad {
    b0: f64,
    b1: f64,
    b2: f64,
    a1: f64,
    a2: f64,
    z1: [f64; 2],
    z2: [f64; 2],
}

impl Biquad {
    const fn new() -> Self {
        Self { b0: 1., b1: 0., b2: 0., a1: 0., a2: 0., z1: [0.; 2], z2: [0.; 2] }
    }

    fn set(&mut self, b0: f64, b1: f64, b2: f64, a0: f64, a1: f64, a2: f64) {
        if a0.abs() < 1e-12 {
            return;
        }
        self.b0 = b0 / a0;
        self.b1 = b1 / a0;
        self.b2 = b2 / a0;
        self.a1 = a1 / a0;
        self.a2 = a2 / a0;
    }

    fn lowpass(&mut self, hz: f64, q: f64) {
        let w = std::f64::consts::TAU * hz.clamp(20., 20000.) / 48000.;
        let (sn, cs) = w.sin_cos();
        let alpha = sn / (2. * q);
        let b1 = 1. - cs;
        self.set(b1 / 2., b1, b1 / 2., 1. + alpha, -2. * cs, 1. - alpha);
    }

    fn highpass(&mut self, hz: f64, q: f64) {
        let w = std::f64::consts::TAU * hz.clamp(20., 20000.) / 48000.;
        let (sn, cs) = w.sin_cos();
        let alpha = sn / (2. * q);
        let b0 = (1. + cs) / 2.;
        self.set(b0, -(1. + cs), b0, 1. + alpha, -2. * cs, 1. - alpha);
    }

    fn lowshelf(&mut self, hz: f64, db: f64) {
        let amp = 10f64.powf(db / 40.);
        let w = std::f64::consts::TAU * hz.clamp(20., 20000.) / 48000.;
        let (sn, cs) = w.sin_cos();
        // S = 1：斜率固定，搬幻湖那条 120 Hz 架就是这一档。
        let alpha = sn / 2. * std::f64::consts::SQRT_2;
        let beta = 2. * amp.sqrt() * alpha;
        let b0 = amp * ((amp + 1.) - (amp - 1.) * cs + beta);
        let b1 = 2. * amp * ((amp - 1.) - (amp + 1.) * cs);
        let b2 = amp * ((amp + 1.) - (amp - 1.) * cs - beta);
        let a0 = (amp + 1.) + (amp - 1.) * cs + beta;
        let a1 = -2. * ((amp - 1.) + (amp + 1.) * cs);
        let a2 = (amp + 1.) + (amp - 1.) * cs - beta;
        self.set(b0, b1, b2, a0, a1, a2);
    }

    #[inline]
    fn run(&mut self, channel: usize, x: f64) -> f64 {
        let y = self.b0 * x + self.z1[channel];
        self.z1[channel] = self.b1 * x - self.a1 * y + self.z2[channel];
        self.z2[channel] = self.b2 * x - self.a2 * y;
        y
    }
}

/// 过渡期间两路各自的滤波链。窗口外完全旁路，不进采样。
struct MixFilters {
    a_lpf: Biquad,
    a_bass: Biquad,
    b_hpf: Biquad,
    b_bass: Biquad,
    tuned: f64,
}

impl MixFilters {
    const fn new() -> Self {
        Self { a_lpf: Biquad::new(), a_bass: Biquad::new(), b_hpf: Biquad::new(), b_bass: Biquad::new(), tuned: -1. }
    }

    /// 进度每推进一点重算一次系数；同一块内系数不变，逐采样只做乘加。
    fn tune(&mut self, p: f64, window_secs: f64) {
        if (p - self.tuned).abs() < 1e-4 {
            return;
        }
        self.tuned = p;
        self.a_lpf.lowpass(am_curve_log(AM_A_LPF, p), 0.707);
        self.a_bass.lowshelf(120., am_a_bass_db(p, window_secs));
        self.b_hpf.highpass(am_curve_log(AM_B_HPF, p), 0.707);
        self.b_bass.lowshelf(120., am_curve(AM_B_BASS, p));
    }
}


pub fn set_ghost(ghost: Option<Ghost>) {
    if let Ok(mut slot) = GHOST.lock() {
        *slot = ghost.map(Arc::new);
    }
}

/// 软限幅拐点：以下完全不动，越过后渐近 1.0。
/// 低音合成开着时才用它 —— 那一层会把低频抬起来，峰值本来就容易越界。
const SOFT_KNEE_BASS: f32 = 0.94;
/// 低音合成关着时的拐点：只守住 0 dBFS，正常素材一个采样都不动。
const SOFT_KNEE_DRY: f32 = 0.9995;

struct Callback {
    consumer: Consumer<f32>,
    tap: Producer<f32>,
    shared: Arc<Shared>,
    bass: Bass,
    token: u64,
    session: i32,
    ramp: f32,
    /// 断流恢复后的淡入帧数，消掉硬切进来的咔哒。
    fade: usize,
    /// 交融过渡：两路各自的滤波链与音量曲线。
    mix: MixFilters,
}
pub struct Stream {
    raw: *mut c_void,
    callback: Box<Callback>,
}
unsafe impl Send for Stream {} // close() joins native callbacks before dropping their context.
impl Stream {
    pub fn maintain(&self) {
        unsafe { folia_output_maintain(self.raw) }
    }
    pub fn set_power_save(&self, enable: bool) {
        // SAFETY: self.raw is a live FoliaOutput owned by Stream until Drop; only called on the control thread.
        unsafe { folia_output_set_power_save(self.raw, i32::from(enable)) }
    }
    pub fn play(&self) -> Result<(), PlayerError> {
        check(unsafe { folia_output_start(self.raw) })
    }
    pub fn pause(&self) -> Result<(), PlayerError> {
        check(unsafe { folia_output_pause(self.raw) })
    }
}
fn check(code: i32) -> Result<(), PlayerError> {
    if code >= 0 { Ok(()) } else { Err(PlayerError::Output(format!("AAudio {code}"))) }
}
impl Drop for Stream {
    fn drop(&mut self) {
        unsafe { folia_output_close(self.raw) };
        if bass::TOKEN.compare_exchange(self.callback.token, 0, Ordering::AcqRel, Ordering::Relaxed).is_ok() {
            bass::READY.store(0, Ordering::Release);
            bass::SESSION.store(0, Ordering::Release);
        }
    }
}
pub struct Output {
    pub stream: Stream,
    pub rate: u32,
    pub channels: usize,
}
pub fn open(shared: Arc<Shared>, tap: Producer<f32>) -> Result<(Output, Producer<f32>), PlayerError> {
    let (producer, consumer) = RingBuffer::new(48000 * 2 * 4);
    let token = bass::next_token();
    let dsp = Bass::new(48000, 2, bass::HEADROOM).ok_or_else(|| PlayerError::Output("bass initialization".into()))?;
    let mut callback = Box::new(Callback { consumer, tap, shared, bass: dsp, token, session: 0, ramp: 0., fade: 0, mix: MixFilters::new() });
    let mut session = 0;
    let raw = unsafe { folia_output_open((&mut *callback as *mut Callback).cast(), render, on_error, &mut session) };
    if raw.is_null() {
        return Err(PlayerError::Output("shared float session initialization".into()));
    }
    callback.session = session;
    bass::SESSION.store(session, Ordering::Release);
    bass::DEVICE.store(0, Ordering::Relaxed);
    bass::ERROR.store(0, Ordering::Release);
    bass::TOKEN.store(token, Ordering::Release);
    // 流一开就算「就绪」：不再等任何效果器回补，ready 只表示输出通道活着。
    bass::READY.store(token, Ordering::Release);
    Ok((Output { stream: Stream { raw, callback }, rate: 48000, channels: 2 }, producer))
}
unsafe extern "C" fn on_error(owner: *mut c_void, code: i32) {
    bass::ERROR.store(code, Ordering::Release);
    bass::READY.store(0, Ordering::Release);
    // A disconnected AAudio stream may never invoke another data callback.
    let c = unsafe { &*owner.cast::<Callback>() };
    c.shared.set_state(PlayerState::Failed);
}
unsafe extern "C" fn render(owner: *mut c_void, data: *mut f32, frames: i32, device: i32, read_pos: i64) {
    let c = unsafe { &mut *owner.cast::<Callback>() };
    if frames <= 0 {
        return;
    }
    let out = unsafe { std::slice::from_raw_parts_mut(data, frames as usize * 2) };
    out.fill(0.);
    bass::DEVICE.store(device, Ordering::Relaxed);
    if read_pos >= 0 {
        c.shared.set_read_pos(read_pos as u64);
    }
    if c.shared.take_flush() {
        let n = c.consumer.slots();
        if let Ok(chunk) = c.consumer.read_chunk(n) {
            chunk.commit_all();
        }
        c.bass.reset();
        c.ramp = 0.;
        c.fade = 0;
        c.shared.mark_flush();
    }
    // API 26/27 retain dry playback; no unsupported -55 dB/DP contract is claimed there.
    if bass::ERROR.load(Ordering::Acquire) != 0 {
        c.shared.set_state(PlayerState::Failed);
        return;
    }
    // 加密余量契约已取消：这里直接按正常电平输出，不再依赖 DynamicsProcessing 补 +55 dB。
    // 好处是任何旁路（系统录屏、投屏、蓝牙/车机、DP 挂不上的机型）拿到的都是正常音量。
    if c.shared.state() != PlayerState::Playing {
        c.shared.starved.store(false, Ordering::Release);
        c.ramp = 0.;
        return;
    }
    let queued = c.consumer.slots();
    QUEUED_MS.store(((queued as f32) / 96.).to_bits(), Ordering::Release);
    let available = queued.min(out.len()) / 2 * 2;
    let done = c.shared.decoder_done.load(Ordering::Acquire);
    let short = available < out.len() && !done;
    let was_starved = c.shared.starved.swap(short, Ordering::Release);
    if short && c.shared.started() {
        c.shared.add_underrun(((out.len() - available) / 2) as u64);
        // 只在「刚刚断流」那一下垫淡入。持续欠载时若每个回调都重设 fade，整首歌会被压成
        // 8ms 一档的起伏，听感就是发闷 + 嘶啦杂音（老机型解码跟不上时尤其明显）。
        if !was_starved {
            c.fade = 48000 / 1000 * 8;
        }
    }
    if let Ok(chunk) = c.consumer.read_chunk(available) {
        let (a, b) = chunk.as_slices();
        let gain = bass::output_gain();
        for (dst, src) in out[..available].iter_mut().zip(a.iter().chain(b)) {
            *dst = if src.is_finite() { *src * gain } else { 0. };
        }
        chunk.commit_all();
    }
    if available > 0 {
        c.bass.process(&mut out[..available], 2, true);
    }
    if c.fade > 0 {
        let total = 48000 / 1000 * 8;
        let step = 1. / total as f32;
        let mut remaining = c.fade.min(total);
        for frame in out[..available].as_chunks_mut::<2>().0 {
            if remaining == 0 {
                break;
            }
            let gain = 1. - remaining as f32 * step;
            frame[0] *= gain;
            frame[1] *= gain;
            remaining -= 1;
        }
        c.fade = c.fade.saturating_sub(available / 2);
    }
    // 虚拟低音抬低频后峰值常越过 0dBFS，硬削波听起来就是破音；这时才需要软拐点收口。
    // 膝形用 tanh：拐点处一阶导数正好是 1，不会在拐点那里留一个三阶失真点（听感是发毛的沙音）；
    // 高电平平滑收敛到 1.0，而不是被压成一条死平线再硬转回线性。
    //
    // 关键：这一级只在低音合成真的开着时介入。原来不分模式一律从 0.94（≈ −0.54 dBFS）起压，
    // 而母带峰值通常就在 −0.3 ~ 0 dBFS，等于整首歌的鼓点峰一直在被 tanh 压着 —— 听感上就是
    // 发糊、发毛、不通透。那不是解码的问题，是这一级永远在动。关掉低音时输出即解码原样。
    let knee = if bass::enabled() { SOFT_KNEE_BASS } else { SOFT_KNEE_DRY };
    for sample in out[..available].iter_mut() {
        let magnitude = sample.abs();
        if magnitude > knee {
            let over = (magnitude - knee) / (1. - knee);
            let limited = knee + (1. - knee) * over.tanh();
            *sample = limited.copysign(*sample);
        }
    }
    let volume = c.shared.volume();
    let muted = bass::SYSTEM_MUTED.load(Ordering::Acquire);
    // 智能过渡：还差多少秒 / 窗口多长 = 这一块该有的增益。
    // 位置取音频线程自己的播放时钟，跟正在出声音的样本同一条时间轴，
    // 所以淡到 0 的那一帧正好是这首歌的最后一帧，中间不会留空档。
    // 交叉期间叠在上一首结尾的下一首前奏。取不到锁就这一块不叠，不影响主路。
    let ghost = GHOST.try_lock().ok().and_then(|slot| slot.clone());
    // 窗口只在装了下一首前奏时才生效：没准备好就完全不淡，宁可硬切也不留半截静音。
    let window_ms = ghost.as_ref().map_or(0, |g| g.window_ms);
    // 交融进度：剩多少秒 / 窗口多长，取音频线程自己的播放时钟，
    // 所以「进度=1」那一帧正好是这首歌的最后一帧，中间不会留空档。
    let window_secs = window_ms as f64 / 1000.;
    let p = if window_ms == 0 {
        0.
    } else {
        let duration = c.shared.duration.load();
        let position = c.shared.position(48000);
        if duration > 0.5 {
            // 剩余时间不能只看「时长 - 位置」。容器上报的时长常常比真实音频短
            // （VBR MP3 的头估算、FLAC 头里的帧数和实际不符），位置一到时长，
            // 这里就把正在播的这首压到 -60 dB，而缓冲里其实还有几秒没播出去 ——
            // 听感正是「末尾几秒被裁断，直接跳到下一首」。
            // 取两者更小的：只有缓冲也空了，才承认它真的播完。
            let queued = f32::from_bits(QUEUED_MS.load(Ordering::Acquire)) as f64;
            let by_clock = (duration - position).clamp(0., window_secs);
            // 取更大的一边：宁可晚一点让位，也绝不早——容器时长偏小时
            // `duration - position` 会先归零，照它算就会把还有声音的尾巴压掉。
            // 缓冲里有多少音频，就至少还能播多久，这是硬下限。
            let remain = if queued >= 0. {
                by_clock.max(queued.min(window_secs))
            } else {
                by_clock
            };
            1. - remain / window_secs
        } else {
            0.
        }
    };
    // 交接：切歌瞬间主路还没出声，前奏顶着；主路出声后等功率交叉、前奏退场。
    let handoff_left = HANDOFF_LEFT.load(Ordering::Acquire);
    let handoff_total = HANDOFF_MS.load(Ordering::Acquire).max(1);
    let handoff = handoff_left > 0;
    let (handoff_main, handoff_ghost) = if handoff {
        let passed = 1. - handoff_left as f32 / handoff_total as f32;
        if passed <= HANDOFF_HOLD {
            (0., 1.)
        } else {
            let t = ((passed - HANDOFF_HOLD) / (1. - HANDOFF_HOLD)).clamp(0., 1.);
            let angle = t * std::f32::consts::FRAC_PI_2;
            (angle.sin(), angle.cos())
        }
    } else {
        (1., 0.)
    };
    let in_window = p > 0. && !handoff;
    if in_window {
        c.mix.tune(p, window_secs);
    }
    let a_gain = if in_window { am_a_gain(p) } else { 1. };
    let b_gain = if in_window { am_b_gain(p) } else { 0. };
    let mut mono = [0.; 256];
    let mut len = 0;
    let ghost_start = ghost
        .as_ref()
        .and_then(|g| g.samples.get().map(|samples| (samples, g.cursor.load(Ordering::Relaxed))));
    for (index, frame) in out[..available].as_chunks_mut::<2>().0.iter_mut().enumerate() {
        // Ramp strictly to 0.0 when system STREAM_MUSIC is muted so vendor +55 dB DP cannot leak audio.
        c.ramp = if muted { (c.ramp - 1. / 480.).max(0.) } else { (c.ramp + 1. / 480.).min(1.) };
        // A（正在播的这首）：先过低通与低频架，再乘自己的音量曲线。
        // 窗口外整条链旁路，一个采样都不碰。
        let mut left = frame[0] as f64;
        let mut right = frame[1] as f64;
        if in_window {
            left = c.mix.a_lpf.run(0, left);
            right = c.mix.a_lpf.run(1, right);
            left = c.mix.a_bass.run(0, left);
            right = c.mix.a_bass.run(1, right);
        }
        let v = if handoff {
            volume * c.ramp * handoff_main
        } else {
            volume * c.ramp * a_gain as f32
        };
        frame[0] = (left * v as f64) as f32;
        frame[1] = (right * v as f64) as f32;
        // B（下一首前奏）：先过高通与低频架，再乘自己的音量曲线，叠进同一路输出。
        if let Some((samples, cursor)) = ghost_start
            && (in_window || handoff)
        {
            let at = cursor + index * 2;
            if at + 1 < samples.len() {
                let gl = c.mix.b_hpf.run(0, samples[at] as f64);
                let gr = c.mix.b_hpf.run(1, samples[at + 1] as f64);
                let bl = c.mix.b_bass.run(0, gl);
                let br = c.mix.b_bass.run(1, gr);
                let w = if handoff {
                    volume * c.ramp * handoff_ghost
                } else {
                    volume * c.ramp * b_gain as f32
                };
                frame[0] += (bl * w as f64) as f32;
                frame[1] += (br * w as f64) as f32;
                // 两路相加最坏会到 1.1 上下（A 还在 0 dB、B 已到 −18 dB 那一段），
                // 过渡这十秒单独收一次口，跟前面同一档膝形，不留硬削。
                for sample in frame.iter_mut() {
                    let magnitude = sample.abs();
                    if magnitude > SOFT_KNEE_DRY {
                        let over = (magnitude - SOFT_KNEE_DRY) / (1. - SOFT_KNEE_DRY);
                        *sample = (SOFT_KNEE_DRY + (1. - SOFT_KNEE_DRY) * over.tanh()).copysign(*sample);
                    }
                }
            }
        }
        // 送分析器的信号要回到「未加 make-up gain」的尺度，频谱/电平才和以前一致。
        mono[len] = (frame[0] + frame[1]) * 0.5 / (bass::HEADROOM * bass::output_gain());
        len += 1;
        if len == 256 {
            push_samples(&mut c.tap, &mono);
            len = 0;
        }
    }
    if len > 0 {
        push_samples(&mut c.tap, &mono[..len]);
    }
    // 只有真的进入过渡窗口才消耗前奏：提前装好的那几秒不能被静默吃掉。
    if let Some(g) = ghost.as_ref()
        && (in_window || handoff)
    {
        g.cursor.fetch_add(available, Ordering::Relaxed);
    }
    if handoff {
        let spent = ((available as f32 / 2. / 48.) as u32).max(1);
        let left = HANDOFF_LEFT.load(Ordering::Acquire);
        HANDOFF_LEFT.fetch_sub(left.min(spent), Ordering::AcqRel);
    }
    c.shared.add_played((available / 2) as u64);
    if available == 0 && done {
        c.shared.set_state(PlayerState::Ended);
    }
}
