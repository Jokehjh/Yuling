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

/// 过渡淡出后重新抬满用的时长（秒）。切歌瞬间增益是 0，1.4 秒抬回原样。
const CROSSFADE_RISE_SECS: f32 = 1.4;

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
    /// 智能过渡增益：1 = 原样，0 = 静音。收尾沿时间轴往下走，切歌后逐帧抬回。
    xf: f32,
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
    let mut callback = Box::new(Callback { consumer, tap, shared, bass: dsp, token, session: 0, ramp: 0., fade: 0, xf: 1. });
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
    let available = c.consumer.slots().min(out.len()) / 2 * 2;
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
    // 等功率曲线：A = cos(u·π/2)，B = sin(u·π/2)，u 是窗口内走过的比例。
    // 两首歌互不相关（低频互相关 ρ≈0），线性会让中点掉 3 dB —— 听感是过渡里声音突然软一下。
    // 这条规则取自 candy-engine 的 equalPower（两首不同的歌一律 cos/sin）。
    let (xf_end, in_window) = if window_ms == 0 {
        (1., false)
    } else {
        let duration = c.shared.duration.load();
        let position = c.shared.position(48000);
        if duration > 0.5 {
            let window = window_ms as f64 / 1000.;
            let remain = (duration - position).clamp(0., window);
            let u = 1. - remain / window;
            (((u * std::f64::consts::FRAC_PI_2).cos()) as f32, u > 0.)
        } else {
            (1., false)
        }
    };
    let xf_rise = 1. / (48000. * CROSSFADE_RISE_SECS);
    let mut mono = [0.; 256];
    let mut len = 0;
    let ghost_start = ghost
        .as_ref()
        .and_then(|g| g.samples.get().map(|samples| (samples, g.cursor.load(Ordering::Relaxed))));
    for (index, frame) in out[..available].as_chunks_mut::<2>().0.iter_mut().enumerate() {
        // Ramp strictly to 0.0 when system STREAM_MUSIC is muted so vendor +55 dB DP cannot leak audio.
        c.ramp = if muted { (c.ramp - 1. / 480.).max(0.) } else { (c.ramp + 1. / 480.).min(1.) };
        // 往下走贴着时间轴（精确到帧），往上走限速抬，避免切歌那一下突然变响。
        // 下降贴着时间轴走。上升只在「前奏已经装好、但还没进窗口」时慢慢抬；
        // 没有前奏时（window_ms == 0，切歌瞬间就是这种）直接给满，
        // 否则真交叉结束后主路会从 0 又爬 1.4 秒，听感是下一首突然变轻再涨回来。
        c.xf = if xf_end <= c.xf || window_ms == 0 {
            xf_end
        } else {
            (c.xf + xf_rise).min(xf_end)
        };
        let v = volume * c.ramp * c.xf;
        frame[0] *= v;
        frame[1] *= v;
        // 线性交叉：上一首乘 xf、下一首前奏乘 1-xf，两路相加不会越过单曲峰值。
        if let Some((samples, cursor)) = ghost_start {
            let at = cursor + index * 2;
            if at + 1 < samples.len() {
                // sin 由 cos 反算：两路平方和恒为 1，交叉全程响度不掉。
                let w = volume * c.ramp * (1. - c.xf * c.xf).max(0.).sqrt();
                frame[0] += samples[at] * w;
                frame[1] += samples[at + 1] * w;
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
        && in_window
    {
        g.cursor.fetch_add(available, Ordering::Relaxed);
    }
    c.shared.add_played((available / 2) as u64);
    if available == 0 && done {
        c.shared.set_state(PlayerState::Ended);
    }
}
